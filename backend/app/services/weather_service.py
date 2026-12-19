from typing import Any, Dict, Optional
import httpx

DISTRICT_COORDS = {
    "Guntur": (16.3067, 80.4365),
    "Vijayawada": (16.5062, 80.6480),
    "Visakhapatnam": (17.6868, 83.2185),
    "Tirupati": (13.6288, 79.4192),
    "Hyderabad": (17.3850, 78.4867),
    "Warangal": (17.9689, 79.5941),
    "Bengaluru": (12.9716, 77.5946),
    "Pune": (18.5204, 73.8567),
    "Nashik": (19.9975, 73.7898),
    "Ludhiana": (30.9010, 75.8573),
    "Patna": (25.5941, 85.1376),
    "Varanasi": (25.3176, 82.9739),
    "Coimbatore": (11.0168, 76.9558),
}


async def fetch_open_meteo_weather(
    lat: Optional[float] = None,
    lon: Optional[float] = None,
    district: Optional[str] = None,
) -> Dict[str, Any]:
    if (lat is None or lon is None) and district:
        lat, lon = DISTRICT_COORDS.get(district, (16.3067, 80.4365))
    elif lat is None or lon is None:
        lat, lon = 16.3067, 80.4365

    url = "https://api.open-meteo.com/v1/forecast"
    params = {
        "latitude": lat,
        "longitude": lon,
        "current": "temperature_2m,relative_humidity_2m,rain,wind_speed_10m",
        "daily": "temperature_2m_max,temperature_2m_min,precipitation_sum,relative_humidity_2m_mean",
        "timezone": "Asia/Kolkata",
        "forecast_days": 7,
    }

    try:
        async with httpx.AsyncClient(timeout=6.0) as client:
            resp = await client.get(url, params=params)
            resp.raise_for_status()
            data = resp.json()

        current = data.get("current", {})
        daily = data.get("daily", {})

        forecast = []
        dates = daily.get("time", [])
        tmax = daily.get("temperature_2m_max", [])
        tmin = daily.get("temperature_2m_min", [])
        rain = daily.get("precipitation_sum", [])
        hum = daily.get("relative_humidity_2m_mean", [])

        for i in range(len(dates)):
            forecast.append(
                {
                    "date": dates[i],
                    "temp_max": tmax[i] if i < len(tmax) else None,
                    "temp_min": tmin[i] if i < len(tmin) else None,
                    "precipitation_mm": rain[i] if i < len(rain) else 0.0,
                    "humidity": hum[i] if i < len(hum) else None,
                }
            )

        temp_c = current.get("temperature_2m")
        humidity_pct = current.get("relative_humidity_2m")
        rain_mm = current.get("rain", 0.0)
        wind_kmh = current.get("wind_speed_10m")

        alerts = []
        if temp_c is not None and temp_c > 30:
            alerts.append("High temperature (>30°C): May cause premature bolting or loose broccoli curds. Increase mulching and light irrigation.")
        if temp_c is not None and temp_c < 10:
            alerts.append("Low temperature (<10°C): Frost risk; protect young seedlings.")
        if sum(r or 0 for r in rain[:3]) > 60:
            alerts.append("Heavy 3-day rainfall forecast: Ensure field drainage to prevent root rot and delay top-dressing.")

        return {
            "available": True,
            "source": "Open-Meteo API",
            "latitude": lat,
            "longitude": lon,
            "district": district,
            "current": {
                "temperature_c": temp_c,
                "humidity_pct": humidity_pct,
                "rain_mm": rain_mm,
                "wind_speed_kmh": wind_kmh,
            },
            "forecast": forecast,
            "alerts": alerts,
        }
    except Exception as exc:
        return {
            "available": False,
            "source": "Open-Meteo API (Unavailable)",
            "latitude": lat,
            "longitude": lon,
            "district": district,
            "error": f"Live weather service unavailable: {str(exc)}. Please enter weather values manually.",
            "current": None,
            "forecast": [],
            "alerts": [],
        }
