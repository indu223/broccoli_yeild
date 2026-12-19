import json
from typing import Optional
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, log_audit
from app.models.db_models import CropPhotoDiary, PredictionRecord, User
from app.services.camera_service import analyze_broccoli_image

router = APIRouter(prefix="/camera", tags=["AI Camera Assistant"])


class DiarySaveInput(BaseModel):
    field_id: Optional[int] = None
    capture_type: str = "whole_plant"
    image_data_url: str
    condition_label: str
    growth_stage: str
    confidence: float
    analysis_json: str
    notes: Optional[str] = None


@router.post("/analyze")
async def analyze_plant_photo(
    file: UploadFile = File(...),
    capture_type: str = Form("whole_plant"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Uploaded file must be an image.")

    image_bytes = await file.read()
    if len(image_bytes) > 8 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Image size must be under 8 MB.")

    # Pull latest soil context from farmer's prediction history if available
    latest_pred = (
        db.query(PredictionRecord)
        .filter(PredictionRecord.user_id == current_user.id)
        .order_by(PredictionRecord.created_at.desc())
        .first()
    )
    latest_soil = json.loads(latest_pred.input_json) if latest_pred else None

    try:
        analysis = analyze_broccoli_image(
            image_bytes=image_bytes,
            capture_type=capture_type,
            latest_soil=latest_soil,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    log_audit(db, current_user.id, current_user.role, "CAMERA_ANALYZE", details=f"condition={analysis['condition']}")
    return analysis


@router.post("/diary", status_code=status.HTTP_201_CREATED)
def save_to_diary(
    payload: DiarySaveInput,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    entry = CropPhotoDiary(
        user_id=current_user.id,
        field_id=payload.field_id,
        capture_type=payload.capture_type,
        image_data_url=payload.image_data_url,
        condition_label=payload.condition_label,
        growth_stage=payload.growth_stage,
        confidence=payload.confidence,
        analysis_json=payload.analysis_json,
        notes=payload.notes,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    log_audit(db, current_user.id, current_user.role, "DIARY_SAVE", resource_id=str(entry.id))
    return {"id": entry.id, "status": "saved"}


@router.get("/diary")
def list_diary(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    entries = (
        db.query(CropPhotoDiary)
        .filter(CropPhotoDiary.user_id == current_user.id)
        .order_by(CropPhotoDiary.created_at.desc())
        .limit(30)
        .all()
    )
    return [
        {
            "id": e.id,
            "field_id": e.field_id,
            "capture_type": e.capture_type,
            "image_data_url": e.image_data_url,
            "condition_label": e.condition_label,
            "growth_stage": e.growth_stage,
            "confidence": e.confidence,
            "analysis": json.loads(e.analysis_json),
            "notes": e.notes,
            "created_at": e.created_at.isoformat() if e.created_at else None,
        }
        for e in entries
    ]


@router.delete("/diary/{entry_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_diary_entry(
    entry_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    entry = db.query(CropPhotoDiary).filter(CropPhotoDiary.id == entry_id, CropPhotoDiary.user_id == current_user.id).first()
    if not entry:
        raise HTTPException(status_code=404, detail="Diary entry not found")
    db.delete(entry)
    db.commit()
