# Broccoli Yield Prediction Dataset Documentation

## 1. Dataset Provenance & Transparency
- **Dataset Name:** `broccoli_yield_dataset.csv`
- **Type:** Agronomically-grounded Synthetic Demonstration Dataset (explicitly labeled as synthetic demonstration data).
- **Why Synthetic Demonstration Data?**
  Publicly available open agricultural datasets (e.g., FAOSTAT, Kaggle Crop Yield Prediction, ICRISAT) were surveyed. While aggregate national/district-level statistics exist for general vegetables, no open-access dataset provides plot-level Broccoli (*Brassica oleracea* var. *italica*) yield paired with all 10 required agronomic and weather features (Soil pH, N, P, K, Soil Moisture, Organic Carbon, Temperature, Rainfall, Humidity, Farm Area).
  In accordance with strict scientific integrity guidelines, other crop records are **not** silently relabeled as broccoli, and measured broccoli yields are **not** fabricated. Instead, this dataset is generated using a documented, reproducible agronomic response model calibrated to published **ICAR (Indian Council of Agricultural Research)** and **TNAU (Tamil Nadu Agricultural University)** broccoli cultivation guidelines.

## 2. Dataset Specifications
- **Total Samples:** 1,500 records
- **Number of Input Features:** 10
  1. `soil_ph` (4.5 – 8.5)
  2. `nitrogen` (kg/ha, 20 – 220)
  3. `phosphorus` (kg/ha, 10 – 140)
  4. `potassium` (kg/ha, 10 – 160)
  5. `soil_moisture` (%, 25 – 95)
  6. `organic_carbon` (%, 0.2 – 1.8)
  7. `temperature` (°C, 8 – 35)
  8. `rainfall` (mm, 150 – 1200)
  9. `humidity` (%, 30 – 95)
  10. `farm_area` (hectares, 0.2 – 10.0)
- **Target Variable:** `yield_kg_per_ha` (Broccoli curd yield in kg/hectare, typical range 6,000 – 26,000 kg/ha)

## 3. Preprocessing & Split
- **Missing-Value Handling:** Median imputation for numerical features (verified zero missing values in generated dataset).
- **Train/Test Split:** 80% training (1,200 samples) / 20% held-out testing (300 samples) with `random_state=42`.
- **Feature Scaling:** `StandardScaler` fit exclusively on the training set to prevent data leakage.

## 4. Reference Agronomy Guidelines (Broccoli)
- **Optimal Soil pH:** 6.0 – 7.0
- **Recommended N-P-K Dose:** N: 120–150 kg/ha, P₂O₅: 60–80 kg/ha, K₂O: 60–80 kg/ha
- **Optimal Temperature:** 15°C – 24°C
- **Optimal Soil Moisture:** 60% – 80%
