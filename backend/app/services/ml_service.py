import json
import time
from pathlib import Path
from typing import Any, Dict, List

import joblib
import numpy as np
import shap

from app.core.config import get_settings

settings = get_settings()

FEATURE_NAMES = [
    "soil_ph",
    "nitrogen",
    "phosphorus",
    "potassium",
    "soil_moisture",
    "organic_carbon",
    "temperature",
    "rainfall",
    "humidity",
    "farm_area",
]

FEATURE_LABELS = {
    "soil_ph": "Soil pH",
    "nitrogen": "Nitrogen (N)",
    "phosphorus": "Phosphorus (P)",
    "potassium": "Potassium (K)",
    "soil_moisture": "Soil Moisture",
    "organic_carbon": "Organic Carbon",
    "temperature": "Temperature",
    "rainfall": "Rainfall",
    "humidity": "Humidity",
    "farm_area": "Farm Area",
}


class MLService:
    def __init__(self):
        self.model = None
        self.scaler = None
        self.background = None
        self.explainer = None
        self.metrics: Dict[str, Any] = {}
        self._loaded = False

    def load_artifacts(self):
        if self._loaded:
            return
        models_dir = settings.ML_DIR / "models"
        eval_path = settings.ML_DIR / "evaluation" / "metrics.json"

        model_path = models_dir / "broccoli_mlp.joblib"
        scaler_path = models_dir / "scaler.joblib"
        bg_path = models_dir / "shap_background.joblib"

        if not model_path.exists() or not scaler_path.exists():
            raise FileNotFoundError(
                f"Trained model artifacts not found in {models_dir}. Run ml/train.py first."
            )

        self.model = joblib.load(model_path)
        self.scaler = joblib.load(scaler_path)
        self.background = joblib.load(bg_path) if bg_path.exists() else np.zeros((10, len(FEATURE_NAMES)))

        # Model-agnostic SHAP PermutationExplainer for MLPRegressor.predict (fast <200ms)
        bg_sample = self.background[:15] if len(self.background) > 15 else self.background
        self.explainer = shap.PermutationExplainer(self.model.predict, bg_sample, feature_names=FEATURE_NAMES)

        if eval_path.exists():
            with open(eval_path, "r", encoding="utf-8") as f:
                self.metrics = json.load(f)

        self._loaded = True

    def _to_feature_array(self, data: Dict[str, Any]) -> np.ndarray:
        area_ha = float(data.get("farm_area", 1.0))
        if data.get("area_unit", "hectare") == "acre":
            area_ha = area_ha * 0.404686

        row = [
            float(data["soil_ph"]),
            float(data["nitrogen"]),
            float(data["phosphorus"]),
            float(data["potassium"]),
            float(data["soil_moisture"]),
            float(data.get("organic_carbon", 0.65)),
            float(data["temperature"]),
            float(data["rainfall"]),
            float(data["humidity"]),
            area_ha,
        ]
        return np.array([row], dtype=np.float64)

    def predict(self, data: Dict[str, Any]) -> Dict[str, Any]:
        self.load_artifacts()
        t0 = time.perf_counter()
        X_raw = self._to_feature_array(data)
        X_scaled = self.scaler.transform(X_raw)
        pred = float(self.model.predict(X_scaled)[0])
        pred = max(2000.0, min(30000.0, pred))
        inference_ms = (time.perf_counter() - t0) * 1000.0
        return {
            "predicted_yield_kg_ha": round(pred, 2),
            "inference_time_ms": round(inference_ms, 3),
        }

    def explain(self, data: Dict[str, Any]) -> Dict[str, Any]:
        self.load_artifacts()
        X_raw = self._to_feature_array(data)
        X_scaled = self.scaler.transform(X_raw)

        shap_values = self.explainer(X_scaled, max_evals=250)
        vals = shap_values.values[0]
        base_value = float(np.mean(shap_values.base_values))

        contributions: List[Dict[str, Any]] = []
        for idx, fname in enumerate(FEATURE_NAMES):
            sv = float(vals[idx])
            contributions.append(
                {
                    "feature": fname,
                    "label": FEATURE_LABELS[fname],
                    "value": round(float(X_raw[0][idx]), 2),
                    "shap_value": round(sv, 2),
                    "impact": "positive" if sv >= 0 else "negative",
                }
            )

        contributions.sort(key=lambda x: abs(x["shap_value"]), reverse=True)
        positive_factors = [c for c in contributions if c["shap_value"] > 0][:4]
        negative_factors = [c for c in contributions if c["shap_value"] < 0][:4]

        top_names = [c["label"].lower() for c in contributions[:4]]
        summary = (
            f"Your predicted yield is primarily influenced by {', '.join(top_names[:-1])}, and {top_names[-1]}."
            if len(top_names) >= 2
            else "Prediction explained by soil and weather features."
        )

        return {
            "base_value_kg_ha": round(base_value, 2),
            "contributions": contributions,
            "positive_factors": positive_factors,
            "negative_factors": negative_factors,
            "summary": summary,
            "explainer_type": "SHAP Model-Agnostic Permutation Explainer (MLPRegressor)",
        }


ml_service = MLService()
