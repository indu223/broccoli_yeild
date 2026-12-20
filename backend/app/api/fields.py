from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, log_audit
from app.models.db_models import Field, User
from app.schemas.schemas import FieldCreate, FieldResponse

router = APIRouter(prefix="/fields", tags=["Fields"])


@router.get("", response_model=List[FieldResponse])
def list_fields(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.role in ("agri_officer", "admin"):
        fields = db.query(Field).order_by(Field.created_at.desc()).all()
    else:
        fields = db.query(Field).filter(Field.owner_id == current_user.id).order_by(Field.created_at.desc()).all()
    return [FieldResponse.model_validate(f) for f in fields]


@router.post("", response_model=FieldResponse, status_code=status.HTTP_201_CREATED)
def create_field(
    payload: FieldCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    field = Field(owner_id=current_user.id, **payload.model_dump())
    db.add(field)
    db.commit()
    db.refresh(field)
    log_audit(db, current_user.id, current_user.role, "FIELD_CREATE", resource_id=str(field.id))
    return FieldResponse.model_validate(field)


@router.get("/{field_id}", response_model=FieldResponse)
def get_field(
    field_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    field = db.query(Field).filter(Field.id == field_id).first()
    if not field:
        raise HTTPException(status_code=404, detail="Field not found")
    if current_user.role == "farmer" and field.owner_id != current_user.id:
        log_audit(db, current_user.id, current_user.role, "UNAUTHORIZED_ACCESS", resource_id=str(field_id), status_str="DENIED", resource_type="field")
        raise HTTPException(status_code=403, detail="Not authorized to access this field")
    return FieldResponse.model_validate(field)


@router.put("/{field_id}", response_model=FieldResponse)
def update_field(
    field_id: int,
    payload: FieldCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    field = db.query(Field).filter(Field.id == field_id).first()
    if not field:
        raise HTTPException(status_code=404, detail="Field not found")
    if field.owner_id != current_user.id and current_user.role != "admin":
        log_audit(db, current_user.id, current_user.role, "UNAUTHORIZED_ACCESS", resource_id=str(field_id), status_str="DENIED", resource_type="field")
        raise HTTPException(status_code=403, detail="Not authorized to modify this field")
    for k, v in payload.model_dump().items():
        setattr(field, k, v)
    db.commit()
    db.refresh(field)
    log_audit(db, current_user.id, current_user.role, "FIELD_UPDATE", resource_id=str(field.id), resource_type="field")
    return FieldResponse.model_validate(field)


@router.delete("/{field_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_field(
    field_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    field = db.query(Field).filter(Field.id == field_id).first()
    if not field:
        raise HTTPException(status_code=404, detail="Field not found")
    if field.owner_id != current_user.id and current_user.role != "admin":
        log_audit(db, current_user.id, current_user.role, "UNAUTHORIZED_ACCESS", resource_id=str(field_id), status_str="DENIED", resource_type="field")
        raise HTTPException(status_code=403, detail="Not authorized to delete this field")
    db.delete(field)
    db.commit()
    log_audit(db, current_user.id, current_user.role, "FIELD_DELETE", resource_id=str(field_id), resource_type="field")
