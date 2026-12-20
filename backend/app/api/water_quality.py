from typing import Literal, Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field as PydField
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, log_audit
from app.models.db_models import User
from app.services.water_quality_service import assess_irrigation_water

router = APIRouter(prefix="/water-quality", tags=["Water Quality Analyzer"])


class WaterQualityInput(BaseModel):
    water_ph: Optional[float] = PydField(None, ge=0.0, le=14.0)
    ec_ds_m: Optional[float] = PydField(None, ge=0.0, le=30.0)
    tds_mg_l: Optional[float] = PydField(None, ge=0.0, le=20000.0)
    sodium_val: Optional[float] = PydField(None, ge=0.0, le=5000.0)
    sodium_unit: Literal["mg/L", "meq/L"] = "meq/L"
    chloride_val: Optional[float] = PydField(None, ge=0.0, le=5000.0)
    chloride_unit: Literal["mg/L", "meq/L"] = "meq/L"
    sar: Optional[float] = PydField(None, ge=0.0, le=100.0)


@router.post("/analyze")
def analyze_water_quality(
    payload: WaterQualityInput,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if all(
        v is None
        for v in (
            payload.water_ph,
            payload.ec_ds_m,
            payload.tds_mg_l,
            payload.sodium_val,
            payload.chloride_val,
            payload.sar,
        )
    ):
        raise HTTPException(status_code=400, detail="Please enter at least one water quality parameter.")

    result = assess_irrigation_water(**payload.model_dump())
    log_audit(
        db,
        current_user.id,
        current_user.role,
        "WATER_QUALITY_ANALYZE",
        details=f"status={result['overall_status']}, entered={result['entered_count']}",
    )
    return result
