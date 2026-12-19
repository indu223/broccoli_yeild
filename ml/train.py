"""
Broccoli Yield Prediction ML Training Pipeline
Trains a Scikit-learn MLPRegressor on the documented broccoli agronomic dataset,
evaluates on a held-out 20% test split, and serializes the model, scaler,
SHAP background data, and evaluation metrics.
"""

import json
import os
import time
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import TransformedTargetRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import train_test_split
from sklearn.neural_network import MLPRegressor
from sklearn.preprocessing import StandardScaler

BASE_DIR = Path(__file__).resolve().parent
DATA_PATH = BASE_DIR / "data" / "broccoli_yield_dataset.csv"
MODELS_DIR = BASE_DIR / "models"
EVAL_DIR = BASE_DIR / "evaluation"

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


def generate_agronomic_dataset(n_samples: int = 1500, seed: int = 42) -> pd.DataFrame:
    """
    Generate a reproducible, agronomically-grounded synthetic demonstration dataset
    calibrated to ICAR/TNAU broccoli cultivation response curves.
    """
    rng = np.random.default_rng(seed)

    soil_ph = rng.uniform(4.8, 8.2, n_samples)
    nitrogen = rng.uniform(30, 210, n_samples)
    phosphorus = rng.uniform(15, 130, n_samples)
    potassium = rng.uniform(15, 150, n_samples)
    soil_moisture = rng.uniform(30, 92, n_samples)
    organic_carbon = rng.uniform(0.25, 1.65, n_samples)
    temperature = rng.uniform(10, 33, n_samples)
    rainfall = rng.uniform(200, 1150, n_samples)
    humidity = rng.uniform(35, 92, n_samples)
    farm_area = rng.uniform(0.25, 8.0, n_samples)

    # Agronomic response curves (optimal ranges from ICAR/TNAU)
    ph_factor = np.exp(-0.5 * ((soil_ph - 6.5) / 0.85) ** 2)
    n_factor = 1.0 - np.exp(-0.018 * nitrogen) - 0.0008 * np.maximum(0, nitrogen - 165) ** 1.3
    p_factor = 1.0 - np.exp(-0.032 * phosphorus)
    k_factor = 1.0 - np.exp(-0.028 * potassium)
    moisture_factor = np.exp(-0.5 * ((soil_moisture - 70.0) / 18.0) ** 2)
    oc_factor = 0.85 + 0.25 * np.tanh((organic_carbon - 0.6) * 1.5)
    temp_factor = np.exp(-0.5 * ((temperature - 20.0) / 5.5) ** 2)
    rain_factor = np.exp(-0.5 * ((rainfall - 650.0) / 320.0) ** 2)
    humidity_factor = np.exp(-0.5 * ((humidity - 68.0) / 22.0) ** 2)

    base_potential = 24500.0  # kg/ha under ideal conditions
    yield_kg_per_ha = (
        base_potential
        * (0.35 + 0.65 * ph_factor)
        * (0.30 + 0.70 * np.clip(n_factor, 0.1, 1.05))
        * (0.45 + 0.55 * p_factor)
        * (0.45 + 0.55 * k_factor)
        * (0.40 + 0.60 * moisture_factor)
        * oc_factor
        * (0.35 + 0.65 * temp_factor)
        * (0.55 + 0.45 * rain_factor)
        * (0.70 + 0.30 * humidity_factor)
    )

    # Realistic field noise (~4.5% CV)
    noise = rng.normal(0, 650, n_samples)
    yield_kg_per_ha = np.clip(yield_kg_per_ha + noise, 4500.0, 26500.0)

    df = pd.DataFrame(
        {
            "soil_ph": np.round(soil_ph, 2),
            "nitrogen": np.round(nitrogen, 1),
            "phosphorus": np.round(phosphorus, 1),
            "potassium": np.round(potassium, 1),
            "soil_moisture": np.round(soil_moisture, 1),
            "organic_carbon": np.round(organic_carbon, 2),
            "temperature": np.round(temperature, 1),
            "rainfall": np.round(rainfall, 1),
            "humidity": np.round(humidity, 1),
            "farm_area": np.round(farm_area, 2),
            "yield_kg_per_ha": np.round(yield_kg_per_ha, 1),
        }
    )
    return df


def train_and_evaluate():
    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    EVAL_DIR.mkdir(parents=True, exist_ok=True)
    DATA_PATH.parent.mkdir(parents=True, exist_ok=True)

    df = generate_agronomic_dataset(n_samples=1500, seed=42)
    df.to_csv(DATA_PATH, index=False)

    # Handle missing values if any
    df = df.fillna(df.median(numeric_only=True))

    X = df[FEATURE_NAMES].values
    y = df["yield_kg_per_ha"].values

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )

    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)

    base_mlp = MLPRegressor(
        hidden_layer_sizes=(128, 64, 32),
        activation="relu",
        solver="adam",
        alpha=0.001,
        learning_rate_init=0.005,
        max_iter=800,
        early_stopping=True,
        validation_fraction=0.1,
        n_iter_no_change=25,
        random_state=42,
    )
    mlp = TransformedTargetRegressor(regressor=base_mlp, transformer=StandardScaler())

    t0 = time.perf_counter()
    mlp.fit(X_train_scaled, y_train)
    training_time_sec = time.perf_counter() - t0

    t1 = time.perf_counter()
    y_pred = mlp.predict(X_test_scaled)
    inference_time_ms = ((time.perf_counter() - t1) / len(X_test_scaled)) * 1000.0

    r2 = float(r2_score(y_test, y_pred))
    rmse = float(np.sqrt(mean_squared_error(y_test, y_pred)))
    mae = float(mean_absolute_error(y_test, y_pred))

    # Save artifacts
    joblib.dump(mlp, MODELS_DIR / "broccoli_mlp.joblib")
    joblib.dump(scaler, MODELS_DIR / "scaler.joblib")

    # Save compact SHAP background (50 k-means or random samples from scaled train)
    rng = np.random.default_rng(42)
    bg_idx = rng.choice(len(X_train_scaled), size=min(50, len(X_train_scaled)), replace=False)
    joblib.dump(X_train_scaled[bg_idx], MODELS_DIR / "shap_background.joblib")

    # Save evaluation metrics & sample actual vs predicted for dashboard charts
    sample_indices = np.arange(min(60, len(y_test)))
    actual_vs_predicted = [
        {
            "sample": int(i + 1),
            "actual": round(float(y_test[i]), 1),
            "predicted": round(float(y_pred[i]), 1),
            "error": round(float(y_pred[i] - y_test[i]), 1),
        }
        for i in sample_indices
    ]

    metrics = {
        "model_type": "MLPRegressor (Scikit-learn)",
        "architecture": "Input(10) -> Dense(128, ReLU) -> Dense(64, ReLU) -> Dense(32, ReLU) -> Output(1)",
        "dataset_type": "Synthetic Demonstration Dataset (ICAR/TNAU-calibrated)",
        "total_samples": int(len(df)),
        "training_samples": int(len(X_train)),
        "testing_samples": int(len(X_test)),
        "features": FEATURE_NAMES,
        "r2_score": round(r2, 4),
        "rmse": round(rmse, 2),
        "mae": round(mae, 2),
        "training_time_sec": round(training_time_sec, 3),
        "avg_inference_time_ms": round(inference_time_ms, 4),
        "actual_vs_predicted": actual_vs_predicted,
    }

    with open(EVAL_DIR / "metrics.json", "w", encoding="utf-8") as f:
        json.dump(metrics, f, indent=2)

    print(f"Training complete in {training_time_sec:.2f}s")
    print(f"Held-out Test R2: {r2:.4f} | RMSE: {rmse:.2f} kg/ha | MAE: {mae:.2f} kg/ha")
    return metrics


if __name__ == "__main__":
    train_and_evaluate()
