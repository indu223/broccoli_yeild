from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware
from slowapi.util import get_remote_address
from sqlalchemy import text

from app.api import admin, auth, camera, fields, planning, predictions, weather, water_quality
from app.core.config import get_settings
from app.core.database import Base, SessionLocal, engine
from app.core.security import hash_password
from app.models.db_models import AgronomyRule, Field, User
from app.services.fertilizer_service import DEFAULT_AGRONOMY_RULES
from app.services.ml_service import ml_service

settings = get_settings()
limiter = Limiter(key_func=get_remote_address, default_limits=["120/minute"])


def seed_initial_data():
    db = SessionLocal()
    try:
        # Seed demo users if not present
        demo_users = [
            ("Demo Farmer (Ramesh)", "farmer@demo.com", "Demo@123", "farmer", "te", "Guntur", "Andhra Pradesh"),
            ("Demo Agri Officer (Dr. Rao)", "officer@demo.com", "Demo@123", "agri_officer", "en", "Guntur", "Andhra Pradesh"),
            ("Demo Admin (Quantum_hack)", "admin@demo.com", "Demo@123", "admin", "en", "Vijayawada", "Andhra Pradesh"),
        ]
        for name, email, pwd, role, lang, dist, state in demo_users:
            if not db.query(User).filter(User.email == email).first():
                db.add(
                    User(
                        full_name=name,
                        email=email,
                        hashed_password=hash_password(pwd),
                        role=role,
                        language_pref=lang,
                        district=dist,
                        state=state,
                    )
                )
        db.commit()

        # Seed demo field for farmer@demo.com
        farmer = db.query(User).filter(User.email == "farmer@demo.com").first()
        if farmer and db.query(Field).filter(Field.owner_id == farmer.id).count() == 0:
            db.add(
                Field(
                    owner_id=farmer.id,
                    name="North Block - Broccoli Plot 1",
                    area_value=2.0,
                    area_unit="hectare",
                    district="Guntur",
                    state="Andhra Pradesh",
                    soil_type="Loamy",
                    previous_crop="Rice",
                    current_season="Rabi",
                    sowing_date="2026-11-15",
                    latitude=16.3067,
                    longitude=80.4365,
                )
            )
            db.commit()

        # Seed Agronomy Rules
        for nutrient, vals in DEFAULT_AGRONOMY_RULES.items():
            if not db.query(AgronomyRule).filter(AgronomyRule.nutrient == nutrient).first():
                db.add(
                    AgronomyRule(
                        nutrient=nutrient,
                        min_value=vals["min"],
                        max_value=vals["max"],
                        optimal_min=vals["opt_min"],
                        optimal_max=vals["opt_max"],
                        unit=vals["unit"],
                    )
                )
        db.commit()
    finally:
        db.close()


def migrate_sqlite_columns():
    """Safely add newly introduced columns to existing SQLite tables without losing data."""
    if not settings.DATABASE_URL.startswith("sqlite"):
        return
    with engine.connect() as conn:
        user_cols = {row[1] for row in conn.execute(text("PRAGMA table_info(users)")).fetchall()}
        if "mobile" not in user_cols:
            conn.execute(text("ALTER TABLE users ADD COLUMN mobile VARCHAR(20)"))
        audit_cols = {row[1] for row in conn.execute(text("PRAGMA table_info(audit_logs)")).fetchall()}
        if "resource_type" not in audit_cols:
            conn.execute(text("ALTER TABLE audit_logs ADD COLUMN resource_type VARCHAR(60)"))
        conn.commit()


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    migrate_sqlite_columns()
    seed_initial_data()
    try:
        ml_service.load_artifacts()
    except FileNotFoundError:
        pass
    yield


app = FastAPI(title=settings.APP_NAME, version="1.0.0", lifespan=lifespan)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
app.add_middleware(SlowAPIMiddleware)

origins = [o.strip() for o in settings.CORS_ORIGINS.split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_origin_regex=".*",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=500,
        content={"detail": "An unexpected internal error occurred. Please try again."},
    )


app.include_router(auth.router, prefix="/api/v1")
app.include_router(fields.router, prefix="/api/v1")
app.include_router(predictions.router, prefix="/api/v1")
app.include_router(weather.router, prefix="/api/v1")
app.include_router(admin.router, prefix="/api/v1")
app.include_router(planning.router, prefix="/api/v1")
app.include_router(camera.router, prefix="/api/v1")
app.include_router(water_quality.router, prefix="/api/v1")


@app.get("/health")
def health_check():
    return {"status": "healthy", "service": "broccoli-ai-backend"}
