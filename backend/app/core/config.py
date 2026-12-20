from functools import lru_cache
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    APP_NAME: str = "Broccoli AI - Yield Prediction & Fertilizer Recommendation"
    ENVIRONMENT: str = "development"
    SECRET_KEY: str = "quantum-hack-106-broccoli-ai-dev-secret-key-change-in-prod"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440
    DATABASE_URL: str = "sqlite:///./broccoli_ai.db"
    CORS_ORIGINS: str = "http://localhost:5173,http://localhost:3000,http://127.0.0.1:5173"

    RATE_LIMIT_PREDICT: str = "60/minute"
    RATE_LIMIT_AUTH: str = "30/minute"
    ADMIN_INVITE_CODE: str = "QUANTUM-ADMIN-2026"

    ML_DIR: Path = Path(__file__).resolve().parents[3] / "ml"

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


@lru_cache
def get_settings() -> Settings:
    return Settings()
