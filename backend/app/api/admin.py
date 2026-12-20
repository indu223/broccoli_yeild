from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import log_audit, require_roles
from app.models.db_models import AgronomyRule, AuditLog, Field, PredictionRecord, User
from app.schemas.schemas import AgronomyRuleUpdate, UserResponse, UserRoleUpdate

router = APIRouter(prefix="/admin", tags=["Admin"])


@router.get("/users", response_model=List[UserResponse])
def list_users(
    current_user: User = Depends(require_roles(["admin"])),
    db: Session = Depends(get_db),
):
    return [UserResponse.model_validate(u) for u in db.query(User).order_by(User.id.asc()).all()]


@router.put("/users/{user_id}/role", response_model=UserResponse)
def update_user_role(
    user_id: int,
    payload: UserRoleUpdate,
    current_user: User = Depends(require_roles(["admin"])),
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.role = payload.role
    if payload.is_active is not None:
        user.is_active = payload.is_active
    db.commit()
    db.refresh(user)
    log_audit(db, current_user.id, current_user.role, "ROLE_MODIFY", resource_id=str(user_id), details=f"new_role={payload.role}")
    return UserResponse.model_validate(user)


@router.get("/stats")
def system_stats(
    current_user: User = Depends(require_roles(["admin"])),
    db: Session = Depends(get_db),
):
    return {
        "total_users": db.query(User).count(),
        "total_farmers": db.query(User).filter(User.role == "farmer").count(),
        "total_officers": db.query(User).filter(User.role == "agri_officer").count(),
        "total_fields": db.query(Field).count(),
        "total_predictions": db.query(PredictionRecord).count(),
        "total_audit_logs": db.query(AuditLog).count(),
    }


@router.get("/audit-logs")
def get_audit_logs(
    limit: int = 100,
    role: str = None,
    action: str = None,
    status: str = None,
    user_id: int = None,
    current_user: User = Depends(require_roles(["admin"])),
    db: Session = Depends(get_db),
):
    q = db.query(AuditLog)
    if role:
        q = q.filter(AuditLog.user_role == role)
    if action:
        q = q.filter(AuditLog.action.ilike(f"%{action}%"))
    if status:
        q = q.filter(AuditLog.status == status)
    if user_id is not None:
        q = q.filter(AuditLog.user_id == user_id)
    logs = q.order_by(AuditLog.timestamp.desc()).limit(limit).all()
    return [
        {
            "id": l.id,
            "user_id": l.user_id,
            "user_role": l.user_role,
            "action": l.action,
            "resource_id": l.resource_id,
            "status": l.status,
            "details": l.details,
            "timestamp": l.timestamp.isoformat() if l.timestamp else None,
        }
        for l in logs
    ]


@router.get("/agronomy-rules")
def list_agronomy_rules(
    current_user: User = Depends(require_roles(["admin", "agri_officer"])),
    db: Session = Depends(get_db),
):
    rules = db.query(AgronomyRule).all()
    return [
        {
            "id": r.id,
            "nutrient": r.nutrient,
            "min_value": r.min_value,
            "max_value": r.max_value,
            "optimal_min": r.optimal_min,
            "optimal_max": r.optimal_max,
            "unit": r.unit,
            "source": r.source,
        }
        for r in rules
    ]


@router.put("/agronomy-rules/{nutrient}")
def update_agronomy_rule(
    nutrient: str,
    payload: AgronomyRuleUpdate,
    current_user: User = Depends(require_roles(["admin"])),
    db: Session = Depends(get_db),
):
    rule = db.query(AgronomyRule).filter(AgronomyRule.nutrient == nutrient).first()
    if not rule:
        raise HTTPException(status_code=404, detail="Agronomy rule not found")
    rule.min_value = payload.min_value
    rule.max_value = payload.max_value
    rule.optimal_min = payload.optimal_min
    rule.optimal_max = payload.optimal_max
    if payload.source:
        rule.source = payload.source
    db.commit()
    log_audit(db, current_user.id, current_user.role, "AGRONOMY_RULE_UPDATE", resource_id=nutrient)
    return {"status": "updated", "nutrient": nutrient}
