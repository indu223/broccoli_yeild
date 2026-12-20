from datetime import datetime, timezone
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from app.core.database import Base


def utcnow():
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(120), nullable=False)
    email = Column(String(160), unique=True, index=True, nullable=False)
    mobile = Column(String(20), nullable=True)
    hashed_password = Column(String(255), nullable=False)
    role = Column(String(30), default="farmer", nullable=False)  # farmer, agri_officer, admin
    language_pref = Column(String(10), default="en", nullable=False)  # en, te, hi
    district = Column(String(100), default="Guntur", nullable=True)
    state = Column(String(100), default="Andhra Pradesh", nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow)

    fields = relationship("Field", back_populates="owner", cascade="all, delete-orphan")
    predictions = relationship("PredictionRecord", back_populates="user", cascade="all, delete-orphan")


class Field(Base):
    __tablename__ = "fields"

    id = Column(Integer, primary_key=True, index=True)
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    name = Column(String(120), nullable=False)
    area_value = Column(Float, nullable=False)
    area_unit = Column(String(20), default="hectare", nullable=False)  # acre, hectare
    district = Column(String(100), nullable=False)
    state = Column(String(100), nullable=False)
    soil_type = Column(String(60), default="Loamy", nullable=False)
    previous_crop = Column(String(80), default="Rice", nullable=True)
    current_season = Column(String(40), default="Rabi", nullable=True)
    sowing_date = Column(String(30), nullable=True)
    latitude = Column(Float, default=16.3067, nullable=True)
    longitude = Column(Float, default=80.4365, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)

    owner = relationship("User", back_populates="fields")
    predictions = relationship("PredictionRecord", back_populates="field")


class PredictionRecord(Base):
    __tablename__ = "prediction_records"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    field_id = Column(Integer, ForeignKey("fields.id"), nullable=True, index=True)
    input_json = Column(Text, nullable=False)
    predicted_yield_kg_ha = Column(Float, nullable=False)
    total_production_kg = Column(Float, nullable=False)
    npk_json = Column(Text, nullable=False)
    fertilizer_plan_json = Column(Text, nullable=False)
    shap_json = Column(Text, nullable=False)
    agronomy_validation_json = Column(Text, nullable=False)
    execution_time_ms = Column(Float, nullable=False)
    season = Column(String(40), default="Rabi", nullable=True)
    officer_comment = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)

    user = relationship("User", back_populates="predictions")
    field = relationship("Field", back_populates="predictions")


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=True, index=True)
    user_role = Column(String(30), nullable=True)
    action = Column(String(80), nullable=False, index=True)
    resource_type = Column(String(60), nullable=True)
    resource_id = Column(String(80), nullable=True)
    status = Column(String(30), default="SUCCESS", nullable=False)
    details = Column(Text, nullable=True)
    timestamp = Column(DateTime(timezone=True), default=utcnow, index=True)


class AgronomyRule(Base):
    __tablename__ = "agronomy_rules"

    id = Column(Integer, primary_key=True, index=True)
    nutrient = Column(String(40), unique=True, nullable=False)  # N, P2O5, K2O, pH
    min_value = Column(Float, nullable=False)
    max_value = Column(Float, nullable=False)
    optimal_min = Column(Float, nullable=False)
    optimal_max = Column(Float, nullable=False)
    unit = Column(String(20), default="kg/ha", nullable=False)
    source = Column(String(120), default="ICAR / TNAU Broccoli Guidelines", nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)


class ChecklistProgress(Base):
    __tablename__ = "checklist_progress"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    stage_number = Column(Integer, nullable=False)
    item_key = Column(String(120), nullable=False)
    completed = Column(Boolean, default=False, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)


class CalendarTask(Base):
    __tablename__ = "calendar_tasks"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    title = Column(String(160), nullable=False)
    category = Column(String(60), nullable=False)  # nursery, transplanting, fertilizer, irrigation, inspection, harvest
    due_date = Column(String(30), nullable=False)
    status = Column(String(30), default="pending", nullable=False)  # pending, completed, skipped, postponed
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)


class FarmerProfile(Base):
    __tablename__ = "farmer_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False, index=True)
    village = Column(String(100), nullable=True)
    district = Column(String(100), nullable=True)
    state = Column(String(100), nullable=True)
    farm_location = Column(String(160), nullable=True)
    land_area = Column(Float, nullable=True)


class OfficerProfile(Base):
    __tablename__ = "officer_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False, index=True)
    officer_id = Column(String(60), nullable=False)
    department = Column(String(120), nullable=True)
    assigned_district = Column(String(100), nullable=True)


class CropPhotoDiary(Base):
    __tablename__ = "crop_photo_diary"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    field_id = Column(Integer, ForeignKey("fields.id"), nullable=True, index=True)
    capture_type = Column(String(30), default="whole_plant", nullable=False)  # leaf, whole_plant, head
    image_data_url = Column(Text, nullable=False)
    condition_label = Column(String(80), nullable=False)
    growth_stage = Column(String(80), nullable=False)
    confidence = Column(Float, nullable=False)
    analysis_json = Column(Text, nullable=False)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)
