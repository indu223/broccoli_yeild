from datetime import datetime
from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, EmailStr, Field as PydField, field_validator


# --- Auth & User ---
class UserCreate(BaseModel):
    full_name: str = PydField(..., min_length=2, max_length=120)
    email: EmailStr
    mobile: Optional[str] = PydField(None, max_length=20)
    password: str = PydField(..., min_length=6, max_length=128)
    confirm_password: Optional[str] = None
    role: Literal["farmer", "agri_officer", "admin"] = "farmer"
    language_pref: Literal["en", "te", "hi"] = "en"
    district: Optional[str] = "Guntur"
    state: Optional[str] = "Andhra Pradesh"
    # Farmer profile fields
    village: Optional[str] = None
    farm_location: Optional[str] = None
    land_area: Optional[float] = PydField(None, gt=0, le=5000)
    # Officer profile fields
    officer_id: Optional[str] = None
    department: Optional[str] = "Horticulture / Agriculture"
    assigned_district: Optional[str] = None
    # Admin invite code
    admin_invite_code: Optional[str] = None


class UserLogin(BaseModel):
    email: EmailStr
    password: str
    selected_role: Optional[Literal["farmer", "agri_officer", "admin"]] = None


class UserResponse(BaseModel):
    id: int
    full_name: str
    email: str
    role: str
    language_pref: str
    district: Optional[str] = None
    state: Optional[str] = None
    is_active: bool
    created_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


class UserRoleUpdate(BaseModel):
    role: Literal["farmer", "agri_officer", "admin"]
    is_active: Optional[bool] = None


class UserProfileUpdate(BaseModel):
    full_name: Optional[str] = PydField(None, min_length=2, max_length=120)
    language_pref: Optional[Literal["en", "te", "hi"]] = None
    district: Optional[str] = None
    state: Optional[str] = None


# --- Field ---
class FieldCreate(BaseModel):
    name: str = PydField(..., min_length=2, max_length=120)
    area_value: float = PydField(..., gt=0, le=5000)
    area_unit: Literal["acre", "hectare"] = "hectare"
    district: str = PydField(..., min_length=2, max_length=100)
    state: str = PydField(..., min_length=2, max_length=100)
    soil_type: str = "Loamy"
    previous_crop: Optional[str] = "Rice"
    current_season: Optional[str] = "Rabi"
    sowing_date: Optional[str] = None
    latitude: Optional[float] = PydField(16.3067, ge=-90, le=90)
    longitude: Optional[float] = PydField(80.4365, ge=-180, le=180)


class FieldResponse(FieldCreate):
    id: int
    owner_id: int
    created_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


# --- Prediction & Fertilizer ---
class PredictionInput(BaseModel):
    field_id: Optional[int] = None
    soil_ph: float = PydField(..., ge=3.5, le=9.5)
    nitrogen: float = PydField(..., ge=0, le=400)
    phosphorus: float = PydField(..., ge=0, le=300)
    potassium: float = PydField(..., ge=0, le=400)
    soil_moisture: float = PydField(..., ge=5, le=100)
    organic_carbon: float = PydField(0.65, ge=0.05, le=5.0)
    soil_type: str = "Loamy"
    temperature: float = PydField(..., ge=-5, le=50)
    rainfall: float = PydField(..., ge=0, le=3000)
    humidity: float = PydField(..., ge=5, le=100)
    farm_area: float = PydField(..., gt=0, le=5000)
    area_unit: Literal["acre", "hectare"] = "hectare"
    district: str = "Guntur"
    state: str = "Andhra Pradesh"
    previous_crop: Optional[str] = "Rice"
    current_season: Optional[str] = "Rabi"
    sowing_date: Optional[str] = None
    expected_price_per_kg: float = PydField(35.0, gt=0, le=500)


class WhatIfInput(BaseModel):
    base_input: PredictionInput
    nitrogen_dose: float = PydField(..., ge=0, le=350)
    phosphorus_dose: float = PydField(..., ge=0, le=250)
    potassium_dose: float = PydField(..., ge=0, le=250)
    irrigation_mm: float = PydField(0.0, ge=0, le=500)
    expected_rainfall: float = PydField(..., ge=0, le=3000)
    expected_price_per_kg: float = PydField(35.0, gt=0, le=500)


class OfficerCommentInput(BaseModel):
    comment: str = PydField(..., min_length=2, max_length=1000)


class AgronomyRuleUpdate(BaseModel):
    min_value: float = PydField(..., ge=0)
    max_value: float = PydField(..., ge=0)
    optimal_min: float = PydField(..., ge=0)
    optimal_max: float = PydField(..., ge=0)
    source: Optional[str] = None

    @field_validator("max_value")
    @classmethod
    def check_max(cls, v, info):
        if "min_value" in info.data and v < info.data["min_value"]:
            raise ValueError("max_value must be >= min_value")
        return v
