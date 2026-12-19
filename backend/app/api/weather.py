from typing import Optional
from fastapi import APIRouter, Depends, Query

from app.core.security import get_current_user
from app.models.db_models import User
from app.services.weather_service import DISTRICT_COORDS, fetch_open_meteo_weather

router = APIRouter(prefix="/weather", tags=["Weather"])


@router.get("")
async def get_weather(
    lat: Optional[float] = Query(None, ge=-90, le=90),
    lon: Optional[float] = Query(None, ge=-180, le=180),
    district: Optional[str] = Query(None),
    current_user: User = Depends(get_current_user),
):
    return await fetch_open_meteo_weather(lat=lat, lon=lon, district=district or current_user.district)


@router.get("/districts")
def list_districts():
    return {"districts": list(DISTRICT_COORDS.keys())}
