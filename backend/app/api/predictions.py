import json
import time
from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, log_audit, require_roles
from app.models.db_models import PredictionRecord, User
from app.schemas.schemas import OfficerCommentInput, PredictionInput, WhatIfInput
from app.services.fertilizer_service import (
    calculate_fertilizer_bags,
    compute_npk_recommendation,
    generate_application_schedule,
    validate_agronomy,
)
from app.services.ml_service import ml_service
from app.services.pdf_service import generate_prediction_pdf

router = APIRouter(prefix="/predictions", tags=["Predictions"])


def _area_in_ha(area: float, unit: str) -> float:
    return area * 0.404686 if unit == "acre" else area


@router.post("/predict")
def predict_yield_and_fertilizer(
    payload: PredictionInput,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    t_start = time.perf_counter()
    data_dict = payload.model_dump()
    area_ha = _area_in_ha(payload.farm_area, payload.area_unit)

    # 1. ML Prediction
    pred_res = ml_service.predict(data_dict)
    yield_kg_ha = pred_res["predicted_yield_kg_ha"]
    total_prod_kg = round(yield_kg_ha * area_ha, 2)

    # 2. N-P-K & Fertilizer Bag Calculator
    npk = compute_npk_recommendation(
        payload.nitrogen, payload.phosphorus, payload.potassium, payload.soil_ph
    )
    fert_plan = calculate_fertilizer_bags(
        npk["n_kg_ha"], npk["p2o5_kg_ha"], npk["k2o_kg_ha"], area_ha
    )

    dap_kg = fert_plan["fertilizers"][0]["required_kg"]
    urea_kg = fert_plan["fertilizers"][1]["required_kg"]
    mop_kg = fert_plan["fertilizers"][2]["required_kg"]
    schedule = generate_application_schedule(urea_kg, dap_kg, mop_kg)

    # 3. Agronomy Validation
    agronomy_validation = validate_agronomy(npk, db=db)

    # 4. SHAP Explanation
    shap_explanation = ml_service.explain(data_dict)

    # 5. Cost-Benefit in INR
    est_revenue_inr = round(total_prod_kg * payload.expected_price_per_kg, 2)
    fert_cost_inr = fert_plan["total_estimated_cost_inr"]
    est_net_return_inr = round(est_revenue_inr - fert_cost_inr, 2)

    total_exec_ms = round((time.perf_counter() - t_start) * 1000.0, 2)

    # Persist record
    record = PredictionRecord(
        user_id=current_user.id,
        field_id=payload.field_id,
        input_json=json.dumps(data_dict),
        predicted_yield_kg_ha=yield_kg_ha,
        total_production_kg=total_prod_kg,
        npk_json=json.dumps(npk),
        fertilizer_plan_json=json.dumps(fert_plan),
        shap_json=json.dumps(shap_explanation),
        agronomy_validation_json=json.dumps(agronomy_validation),
        execution_time_ms=total_exec_ms,
        season=payload.current_season,
    )
    db.add(record)
    db.commit()
    db.refresh(record)

    log_audit(db, current_user.id, current_user.role, "PREDICTION_GENERATE", resource_id=str(record.id))

    return {
        "prediction_id": record.id,
        "predicted_yield_kg_ha": yield_kg_ha,
        "total_production_kg": total_prod_kg,
        "area_hectares": round(area_ha, 3),
        "npk_recommendation": npk,
        "fertilizer_plan": fert_plan,
        "application_schedule": schedule,
        "agronomy_validation": agronomy_validation,
        "shap_explanation": shap_explanation,
        "cost_benefit": {
            "expected_price_per_kg_inr": payload.expected_price_per_kg,
            "estimated_revenue_inr": est_revenue_inr,
            "fertilizer_cost_inr": fert_cost_inr,
            "estimated_net_return_inr": est_net_return_inr,
            "disclaimer": "Financial values are estimates based on user-entered price and indicative fertilizer rates, not guaranteed market returns.",
        },
        "execution_time_ms": total_exec_ms,
        "inference_time_ms": pred_res["inference_time_ms"],
    }


@router.post("/what-if")
def what_if_simulation(
    payload: WhatIfInput,
    current_user: User = Depends(get_current_user),
):
    base_dict = payload.base_input.model_dump()
    area_ha = _area_in_ha(payload.base_input.farm_area, payload.base_input.area_unit)

    # Baseline
    base_pred = ml_service.predict(base_dict)["predicted_yield_kg_ha"]
    base_npk = compute_npk_recommendation(
        payload.base_input.nitrogen,
        payload.base_input.phosphorus,
        payload.base_input.potassium,
        payload.base_input.soil_ph,
    )
    base_fert = calculate_fertilizer_bags(
        base_npk["n_kg_ha"], base_npk["p2o5_kg_ha"], base_npk["k2o_kg_ha"], area_ha
    )
    base_cost = base_fert["total_estimated_cost_inr"]
    base_rev = round(base_pred * area_ha * payload.expected_price_per_kg, 2)

    # Simulated
    sim_dict = dict(base_dict)
    sim_dict["nitrogen"] = payload.nitrogen_dose
    sim_dict["phosphorus"] = payload.phosphorus_dose
    sim_dict["potassium"] = payload.potassium_dose
    sim_dict["rainfall"] = payload.expected_rainfall + payload.irrigation_mm
    sim_dict["soil_moisture"] = min(95.0, base_dict["soil_moisture"] + payload.irrigation_mm * 0.08)

    sim_pred = ml_service.predict(sim_dict)["predicted_yield_kg_ha"]
    sim_fert = calculate_fertilizer_bags(
        payload.nitrogen_dose, payload.phosphorus_dose, payload.potassium_dose, area_ha
    )
    sim_cost = sim_fert["total_estimated_cost_inr"]
    sim_rev = round(sim_pred * area_ha * payload.expected_price_per_kg, 2)

    yield_diff = round(sim_pred - base_pred, 2)
    yield_pct = round((yield_diff / base_pred) * 100.0, 2) if base_pred > 0 else 0.0
    cost_diff = round(sim_cost - base_cost, 2)
    add_rev = round(sim_rev - base_rev, 2)
    profit_diff = round(add_rev - cost_diff, 2)

    return {
        "baseline": {
            "npk_kg_ha": base_npk,
            "predicted_yield_kg_ha": base_pred,
            "fertilizer_cost_inr": base_cost,
            "estimated_revenue_inr": base_rev,
        },
        "simulated": {
            "npk_kg_ha": {
                "n_kg_ha": payload.nitrogen_dose,
                "p2o5_kg_ha": payload.phosphorus_dose,
                "k2o_kg_ha": payload.potassium_dose,
            },
            "predicted_yield_kg_ha": sim_pred,
            "fertilizer_cost_inr": sim_cost,
            "estimated_revenue_inr": sim_rev,
        },
        "comparison": {
            "yield_difference_kg_ha": yield_diff,
            "yield_change_percent": yield_pct,
            "cost_difference_inr": cost_diff,
            "additional_revenue_inr": add_rev,
            "estimated_profit_difference_inr": profit_diff,
        },
        "disclaimer": "Simulated financial values are estimates and not guaranteed market returns.",
    }


@router.get("/history")
def get_prediction_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(PredictionRecord)
    if current_user.role == "farmer":
        query = query.filter(PredictionRecord.user_id == current_user.id)
    records = query.order_by(PredictionRecord.created_at.desc()).limit(50).all()

    return [
        {
            "id": r.id,
            "user_id": r.user_id,
            "field_id": r.field_id,
            "season": r.season,
            "predicted_yield_kg_ha": r.predicted_yield_kg_ha,
            "total_production_kg": r.total_production_kg,
            "execution_time_ms": r.execution_time_ms,
            "officer_comment": r.officer_comment,
            "input": json.loads(r.input_json),
            "npk": json.loads(r.npk_json),
            "fertilizer_plan": json.loads(r.fertilizer_plan_json),
            "shap": json.loads(r.shap_json),
            "agronomy_validation": json.loads(r.agronomy_validation_json),
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in records
    ]


@router.get("/history/{prediction_id}/pdf")
def download_prediction_pdf(
    prediction_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    record = db.query(PredictionRecord).filter(PredictionRecord.id == prediction_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Prediction record not found")
    if current_user.role == "farmer" and record.user_id != current_user.id:
        log_audit(db, current_user.id, current_user.role, "UNAUTHORIZED_ACCESS", resource_id=str(prediction_id), status_str="DENIED", resource_type="prediction_pdf")
        raise HTTPException(status_code=403, detail="Not authorized to access this report")

    fert_plan = json.loads(record.fertilizer_plan_json)
    dap_kg = fert_plan["fertilizers"][0]["required_kg"]
    urea_kg = fert_plan["fertilizers"][1]["required_kg"]
    mop_kg = fert_plan["fertilizers"][2]["required_kg"]

    pdf_bytes = generate_prediction_pdf(
        {
            "farmer_name": current_user.full_name,
            "created_at": record.created_at.strftime("%Y-%m-%d %H:%M") if record.created_at else "",
            "input": json.loads(record.input_json),
            "predicted_yield_kg_ha": record.predicted_yield_kg_ha,
            "total_production_kg": record.total_production_kg,
            "npk": json.loads(record.npk_json),
            "fertilizer_plan": fert_plan,
            "schedule": generate_application_schedule(urea_kg, dap_kg, mop_kg),
            "shap": json.loads(record.shap_json),
        }
    )

    log_audit(db, current_user.id, current_user.role, "REPORT_GENERATE", resource_id=str(record.id))
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=broccoli_report_{record.id}.pdf"},
    )


@router.post("/history/{prediction_id}/comment")
def add_officer_comment(
    prediction_id: int,
    payload: OfficerCommentInput,
    current_user: User = Depends(require_roles(["agri_officer", "admin"])),
    db: Session = Depends(get_db),
):
    record = db.query(PredictionRecord).filter(PredictionRecord.id == prediction_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Prediction record not found")
    record.officer_comment = payload.comment
    db.commit()
    log_audit(db, current_user.id, current_user.role, "OFFICER_COMMENT", resource_id=str(record.id))
    return {"status": "ok", "prediction_id": record.id, "officer_comment": record.officer_comment}


@router.get("/model-metrics")
def get_model_metrics():
    ml_service.load_artifacts()
    return ml_service.metrics
