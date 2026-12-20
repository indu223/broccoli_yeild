from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.core.security import (
    create_access_token,
    get_current_user,
    hash_password,
    log_audit,
    verify_password,
)
from app.models.db_models import FarmerProfile, OfficerProfile, User
from app.schemas.schemas import TokenResponse, UserCreate, UserLogin, UserProfileUpdate, UserResponse

router = APIRouter(prefix="/auth", tags=["Authentication"])
settings = get_settings()


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(payload: UserCreate, db: Session = Depends(get_db)):
    if payload.confirm_password is not None and payload.password != payload.confirm_password:
        raise HTTPException(status_code=400, detail="Passwords do not match")

    existing = db.query(User).filter(User.email == payload.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    if payload.role == "agri_officer" and not payload.officer_id:
        raise HTTPException(status_code=400, detail="Officer/Employee ID is required for Agriculture Officer registration.")

    user = User(
        full_name=payload.full_name,
        email=payload.email,
        mobile=payload.mobile,
        hashed_password=hash_password(payload.password),
        role=payload.role,
        language_pref=payload.language_pref,
        district=payload.assigned_district or payload.district,
        state=payload.state,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    if payload.role == "farmer":
        db.add(
            FarmerProfile(
                user_id=user.id,
                village=payload.village,
                district=payload.district,
                state=payload.state,
                farm_location=payload.farm_location,
                land_area=payload.land_area,
            )
        )
        db.commit()
    elif payload.role == "agri_officer":
        db.add(
            OfficerProfile(
                user_id=user.id,
                officer_id=payload.officer_id,
                department=payload.department,
                assigned_district=payload.assigned_district or payload.district,
            )
        )
        db.commit()

    log_audit(db, user.id, user.role, "USER_REGISTER", resource_id=str(user.id))
    token = create_access_token({"sub": str(user.id), "role": user.role})
    return TokenResponse(access_token=token, user=UserResponse.model_validate(user))


@router.post("/login", response_model=TokenResponse)
def login(payload: UserLogin, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email).first()
    if not user or not verify_password(payload.password, user.hashed_password):
        log_audit(db, None, None, "LOGIN_FAILED", details=f"email={payload.email}", status_str="FAILED")
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")

    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is deactivated. Contact Admin.")

    if payload.selected_role and user.role != payload.selected_role:
        log_audit(
            db,
            user.id,
            user.role,
            "LOGIN_ROLE_MISMATCH",
            resource_id=str(user.id),
            status_str="FAILED",
            details=f"selected={payload.selected_role}, actual={user.role}",
        )
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Role mismatch: this account is registered as '{user.role}', not '{payload.selected_role}'.",
        )

    log_audit(db, user.id, user.role, "LOGIN", resource_id=str(user.id))
    token = create_access_token({"sub": str(user.id), "role": user.role})
    return TokenResponse(access_token=token, user=UserResponse.model_validate(user))


@router.post("/logout")
def logout(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    log_audit(db, current_user.id, current_user.role, "LOGOUT", resource_id=str(current_user.id))
    return {"status": "logged_out"}


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    return UserResponse.model_validate(current_user)


@router.put("/me", response_model=UserResponse)
def update_me(
    payload: UserProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.full_name is not None:
        current_user.full_name = payload.full_name
    if payload.language_pref is not None:
        current_user.language_pref = payload.language_pref
    if payload.district is not None:
        current_user.district = payload.district
    if payload.state is not None:
        current_user.state = payload.state
    db.commit()
    db.refresh(current_user)
    log_audit(db, current_user.id, current_user.role, "PROFILE_UPDATE", resource_id=str(current_user.id))
    return UserResponse.model_validate(current_user)
