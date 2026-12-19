import os
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

# Ensure backend/app is importable
BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))

from app.main import app  # noqa: E402


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c


def test_health(client):
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "healthy"


def test_unauthenticated_returns_401(client):
    res = client.get("/api/v1/fields")
    assert res.status_code == 401


def test_e2e_farmer_flow_and_pdf(client):
    # 1. Register new farmer
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Test Farmer",
            "email": "testfarmer_e2e@example.com",
            "password": "Password123",
            "district": "Guntur",
            "state": "Andhra Pradesh",
        },
    )
    assert reg.status_code in (201, 400)
    if reg.status_code == 201:
        token = reg.json()["access_token"]
    else:
        login = client.post(
            "/api/v1/auth/login",
            json={"email": "testfarmer_e2e@example.com", "password": "Password123"},
        )
        assert login.status_code == 200
        token = login.json()["access_token"]

    headers = {"Authorization": f"Bearer {token}"}

    # 2. RBAC: Farmer cannot access admin stats (403)
    admin_res = client.get("/api/v1/admin/stats", headers=headers)
    assert admin_res.status_code == 403

    # 3. Add Field
    field_res = client.post(
        "/api/v1/fields",
        headers=headers,
        json={
            "name": "E2E Plot",
            "area_value": 2.0,
            "area_unit": "hectare",
            "district": "Guntur",
            "state": "Andhra Pradesh",
        },
    )
    assert field_res.status_code == 201
    field_id = field_res.json()["id"]

    # 4. Input validation (invalid pH)
    bad_pred = client.post(
        "/api/v1/predictions/predict",
        headers=headers,
        json={
            "soil_ph": 15.0,
            "nitrogen": 80,
            "phosphorus": 40,
            "potassium": 50,
            "soil_moisture": 65,
            "temperature": 21,
            "rainfall": 600,
            "humidity": 68,
            "farm_area": 2.0,
        },
    )
    assert bad_pred.status_code == 422

    # 5. Generate Prediction + SHAP + Bag Calculator
    pred_res = client.post(
        "/api/v1/predictions/predict",
        headers=headers,
        json={
            "field_id": field_id,
            "soil_ph": 6.5,
            "nitrogen": 85,
            "phosphorus": 45,
            "potassium": 55,
            "soil_moisture": 68,
            "organic_carbon": 0.75,
            "temperature": 21.5,
            "rainfall": 620,
            "humidity": 68,
            "farm_area": 2.0,
            "area_unit": "hectare",
            "expected_price_per_kg": 35,
        },
    )
    assert pred_res.status_code == 200
    data = pred_res.json()
    assert data["predicted_yield_kg_ha"] > 0
    assert len(data["fertilizer_plan"]["fertilizers"]) == 3
    assert len(data["shap_explanation"]["contributions"]) == 10
    assert data["execution_time_ms"] < 2000  # fast local inference

    pred_id = data["prediction_id"]

    # 6. What-If Simulation
    whatif_res = client.post(
        "/api/v1/predictions/what-if",
        headers=headers,
        json={
            "base_input": {
                "soil_ph": 6.5,
                "nitrogen": 85,
                "phosphorus": 45,
                "potassium": 55,
                "soil_moisture": 68,
                "temperature": 21.5,
                "rainfall": 620,
                "humidity": 68,
                "farm_area": 2.0,
            },
            "nitrogen_dose": 135,
            "phosphorus_dose": 75,
            "potassium_dose": 75,
            "irrigation_mm": 30,
            "expected_rainfall": 650,
            "expected_price_per_kg": 35,
        },
    )
    assert whatif_res.status_code == 200
    assert "comparison" in whatif_res.json()

    # 7. Download PDF
    pdf_res = client.get(f"/api/v1/predictions/history/{pred_id}/pdf", headers=headers)
    assert pdf_res.status_code == 200
    assert pdf_res.headers["content-type"] == "application/pdf"
    assert len(pdf_res.content) > 500


def test_admin_audit_logs_and_metrics(client):
    login = client.post(
        "/api/v1/auth/login",
        json={"email": "admin@demo.com", "password": "Demo@123"},
    )
    assert login.status_code == 200
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

    logs = client.get("/api/v1/admin/audit-logs", headers=headers)
    assert logs.status_code == 200
    assert len(logs.json()) > 0

    metrics = client.get("/api/v1/predictions/model-metrics")
    assert metrics.status_code == 200
    assert metrics.json()["r2_score"] >= 0.70


def test_camera_analyze_and_diary(client):
    import io
    from PIL import Image

    login = client.post(
        "/api/v1/auth/login",
        json={"email": "farmer@demo.com", "password": "Demo@123"},
    )
    assert login.status_code == 200
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

    # Invalid file check
    bad = client.post(
        "/api/v1/camera/analyze",
        headers=headers,
        files={"file": ("bad.txt", b"not-an-image", "text/plain")},
    )
    assert bad.status_code == 400

    # Valid green leaf image
    img = Image.new("RGB", (320, 320), color=(34, 139, 34))
    buf = io.BytesIO()
    img.save(buf, format="JPEG")
    buf.seek(0)

    res = client.post(
        "/api/v1/camera/analyze",
        headers=headers,
        files={"file": ("leaf.jpg", buf.getvalue(), "image/jpeg")},
        data={"capture_type": "leaf"},
    )
    assert res.status_code == 200
    data = res.json()
    assert "condition" in data
    assert "quality" in data
    assert "recommendations" in data

    # Save to diary & list
    diary_res = client.post(
        "/api/v1/camera/diary",
        headers=headers,
        json={
            "capture_type": "leaf",
            "image_data_url": "data:image/jpeg;base64,/9j/4AAQSkZJRg==",
            "condition_label": data["condition"],
            "growth_stage": data["growth_stage"],
            "confidence": data["confidence"],
            "analysis_json": "{}",
        },
    )
    assert diary_res.status_code == 201
    list_res = client.get("/api/v1/camera/diary", headers=headers)
    assert list_res.status_code == 200
    assert len(list_res.json()) > 0
