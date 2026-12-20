import sys
import uuid
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))

from app.core.config import get_settings  # noqa: E402
from app.core.database import SessionLocal  # noqa: E402
from app.main import app  # noqa: E402
from app.models.db_models import AuditLog, User  # noqa: E402

settings = get_settings()


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c


def _uniq(prefix: str) -> str:
    return f"{prefix}_{uuid.uuid4().hex[:8]}@test.example.com"


def test_01_farmer_register_and_profile_saved(client):
    email = _uniq("farmer")
    res = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Sec Farmer",
            "email": email,
            "mobile": "9876543210",
            "password": "Password123",
            "confirm_password": "Password123",
            "role": "farmer",
            "village": "Tenali",
            "district": "Guntur",
            "state": "Andhra Pradesh",
            "land_area": 3.5,
        },
    )
    assert res.status_code == 201, res.text
    body = res.json()
    assert body["user"]["role"] == "farmer"
    # Password hash never exposed
    assert "hashed_password" not in body["user"]
    assert "password" not in body["user"]

    # Password is hashed in DB
    db = SessionLocal()
    try:
        u = db.query(User).filter(User.email == email).first()
        assert u is not None
        assert u.hashed_password != "Password123"
        assert u.hashed_password.startswith("$2")
    finally:
        db.close()

    # Duplicate email rejected
    dup = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Dup Farmer",
            "email": email,
            "password": "Password123",
            "confirm_password": "Password123",
            "role": "farmer",
        },
    )
    assert dup.status_code == 400


def test_02_officer_register_requires_officer_id(client):
    bad = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "NoID Officer",
            "email": _uniq("officer_bad"),
            "password": "Password123",
            "confirm_password": "Password123",
            "role": "agri_officer",
        },
    )
    assert bad.status_code == 400

    email = _uniq("officer")
    ok = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Sec Officer",
            "email": email,
            "password": "Password123",
            "confirm_password": "Password123",
            "role": "agri_officer",
            "officer_id": "AGRI-2026-01",
            "department": "Horticulture",
            "assigned_district": "Guntur",
        },
    )
    assert ok.status_code == 201, ok.text
    assert ok.json()["user"]["role"] == "agri_officer"


def test_03_admin_register_requires_invite_code(client):
    denied = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Rogue Admin",
            "email": _uniq("admin_bad"),
            "password": "Password123",
            "confirm_password": "Password123",
            "role": "admin",
            "admin_invite_code": "WRONG-CODE",
        },
    )
    assert denied.status_code == 403

    email = _uniq("admin")
    ok = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Sec Admin",
            "email": email,
            "password": "Password123",
            "confirm_password": "Password123",
            "role": "admin",
            "admin_invite_code": settings.ADMIN_INVITE_CODE,
        },
    )
    assert ok.status_code == 201, ok.text
    assert ok.json()["user"]["role"] == "admin"


def test_04_login_validation_role_mismatch_and_401(client):
    # Wrong credentials -> 401
    bad = client.post(
        "/api/v1/auth/login",
        json={"email": "farmer@demo.com", "password": "WrongPassword", "selected_role": "farmer"},
    )
    assert bad.status_code == 401

    # Valid credentials with mismatched selected_role -> 403
    mismatch = client.post(
        "/api/v1/auth/login",
        json={"email": "farmer@demo.com", "password": "Demo@123", "selected_role": "admin"},
    )
    assert mismatch.status_code == 403

    # Missing token -> 401
    assert client.get("/api/v1/admin/audit-logs").status_code == 401


def test_05_rbac_and_audit_logs(client):
    f_login = client.post("/api/v1/auth/login", json={"email": "farmer@demo.com", "password": "Demo@123", "selected_role": "farmer"})
    o_login = client.post("/api/v1/auth/login", json={"email": "officer@demo.com", "password": "Demo@123", "selected_role": "agri_officer"})
    a_login = client.post("/api/v1/auth/login", json={"email": "admin@demo.com", "password": "Demo@123", "selected_role": "admin"})

    f_hdr = {"Authorization": f"Bearer {f_login.json()['access_token']}"}
    o_hdr = {"Authorization": f"Bearer {o_login.json()['access_token']}"}
    a_hdr = {"Authorization": f"Bearer {a_login.json()['access_token']}"}

    # Farmer & Officer blocked from Admin endpoints -> 403
    assert client.get("/api/v1/admin/audit-logs", headers=f_hdr).status_code == 403
    assert client.get("/api/v1/admin/audit-logs", headers=o_hdr).status_code == 403
    assert client.get("/api/v1/admin/stats", headers=f_hdr).status_code == 403
    assert client.get("/api/v1/admin/stats", headers=o_hdr).status_code == 403

    # Admin allowed
    stats = client.get("/api/v1/admin/stats", headers=a_hdr)
    assert stats.status_code == 200
    assert "total_farmers" in stats.json()
    assert "total_officers" in stats.json()

    logs = client.get("/api/v1/admin/audit-logs?status=DENIED", headers=a_hdr)
    assert logs.status_code == 200
    assert any(l["action"] == "UNAUTHORIZED_ACCESS" for l in logs.json())

    # Secrets never exposed in audit logs
    raw_logs = str(logs.json())
    assert "Demo@123" not in raw_logs
    assert settings.SECRET_KEY not in raw_logs


def test_06_farmer_data_ownership(client):
    f1_email = _uniq("owner1")
    f2_email = _uniq("owner2")
    r1 = client.post("/api/v1/auth/register", json={"full_name": "Owner One", "email": f1_email, "password": "Password123", "confirm_password": "Password123", "role": "farmer"})
    r2 = client.post("/api/v1/auth/register", json={"full_name": "Owner Two", "email": f2_email, "password": "Password123", "confirm_password": "Password123", "role": "farmer"})

    h1 = {"Authorization": f"Bearer {r1.json()['access_token']}"}
    h2 = {"Authorization": f"Bearer {r2.json()['access_token']}"}

    f_create = client.post(
        "/api/v1/fields",
        headers=h1,
        json={"name": "Private Plot", "area_value": 1.5, "area_unit": "hectare", "district": "Guntur", "state": "Andhra Pradesh"},
    )
    assert f_create.status_code == 201
    fid = f_create.json()["id"]

    # Farmer 2 cannot read, update, or delete Farmer 1's field
    assert client.get(f"/api/v1/fields/{fid}", headers=h2).status_code == 403
    assert client.put(f"/api/v1/fields/{fid}", headers=h2, json={"name": "Hacked", "area_value": 1.5, "area_unit": "hectare", "district": "Guntur", "state": "Andhra Pradesh"}).status_code == 403
    assert client.delete(f"/api/v1/fields/{fid}", headers=h2).status_code == 403

    # Farmer 1 can logout -> audit log recorded
    out = client.post("/api/v1/auth/logout", headers=h1)
    assert out.status_code == 200
