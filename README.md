# AI-Powered Broccoli Yield Prediction & Fertilizer Recommendation System

**HackWithAditya 2026** | **Team:** Quantum_hack | **Team #:** 106 | **Seat:** 106 | **Hall:** 4.1

## Architecture
```mermaid
flowchart LR
    F[Farmer / Officer / Admin] --> R[React + Vite Frontend]
    R --> API[FastAPI Backend + JWT/RBAC]
    API --> ML[MLPRegressor Yield Model]
    ML --> SHAP[SHAP Explainer]
    API --> FERT[Fertilizer Bag Calculator & Agronomy Rules]
    API --> OM[Open-Meteo Weather API]
    API --> DB[(SQLite / SQLAlchemy)]
    API --> PDF[ReportLab PDF Generator]
```

## Quick Start (Docker)
```bash
docker compose up --build
```
- **Frontend:** http://localhost:5173
- **Backend API Docs:** http://localhost:8000/docs

## Manual Local Setup
1. **Train ML Model:**
   ```bash
   python ml/train.py
   ```
2. **Start Backend:**
   ```bash
   cd backend
   uvicorn app.main:app --reload --port 8000
   ```
3. **Start Frontend:**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

## Automated Testing
- **Backend (Pytest + Coverage):**
  ```bash
  cd backend && pytest tests/ --cov=app --cov-report=term-missing
  ```
- **Frontend (Vitest):**
  ```bash
  cd frontend && npm test
  ```

## Demo Credentials
- **Farmer:** `farmer@demo.com` / `Demo@123`
- **Agri Officer:** `officer@demo.com` / `Demo@123`
- **Admin:** `admin@demo.com` / `Demo@123`

## Dataset & Limitations
- See `ml/data/DATASET_DOCUMENTATION.md` for full dataset provenance. Because no open-access plot-level Broccoli dataset with all 10 agronomic & weather features exists, `ml/train.py` generates a documented, ICAR/TNAU-calibrated synthetic demonstration dataset.
- Financial projections in ₹ are estimates based on user-entered selling prices and indicative fertilizer bag rates.
