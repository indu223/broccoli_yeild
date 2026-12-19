"""
Computer Vision Image Quality, Symptom Region & Growth-Stage Analysis Service.
Uses Pillow + NumPy for real pixel-level HSV/RGB analysis and connected-region
bounding boxes. Clearly discloses that no fine-tuned broccoli CNN/YOLO weights
are bundled, so findings are visual symptom cues requiring soil/field verification.
"""

import io
from typing import Any, Dict, List, Optional, Tuple

import numpy as np
from PIL import Image, ImageOps


def _rgb_to_hsv_arrays(arr: np.ndarray) -> Tuple[np.ndarray, np.ndarray, np.ndarray]:
    rgb = arr.astype(np.float32) / 255.0
    r, g, b = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
    cmax = np.max(rgb, axis=2)
    cmin = np.min(rgb, axis=2)
    diff = cmax - cmin

    h = np.zeros_like(cmax)
    mask = diff > 1e-5
    rm = mask & (cmax == r)
    gm = mask & (cmax == g)
    bm = mask & (cmax == b)

    h[rm] = (60 * ((g[rm] - b[rm]) / diff[rm]) + 360) % 360
    h[gm] = (60 * ((b[gm] - r[gm]) / diff[gm]) + 120) % 360
    h[bm] = (60 * ((r[bm] - g[bm]) / diff[bm]) + 240) % 360

    s = np.where(cmax > 1e-5, diff / cmax, 0.0)
    v = cmax
    return h, s, v


def _find_grid_regions(mask: np.ndarray, label: str, min_density: float = 0.18) -> List[Dict[str, Any]]:
    """Divide image into a 6x6 grid to locate real bounding boxes of symptom pixels."""
    h, w = mask.shape
    rows, cols = 6, 6
    cell_h, cell_w = max(1, h // rows), max(1, w // cols)
    regions: List[Dict[str, Any]] = []

    for r in range(rows):
        for c in range(cols):
            y0, y1 = r * cell_h, (r + 1) * cell_h if r < rows - 1 else h
            x0, x1 = c * cell_w, (c + 1) * cell_w if c < cols - 1 else w
            patch = mask[y0:y1, x0:x1]
            density = float(np.mean(patch))
            if density >= min_density:
                regions.append(
                    {
                        "label": label,
                        "confidence": round(min(0.95, 0.45 + density), 2),
                        "bbox_norm": {
                            "x": round(x0 / w, 3),
                            "y": round(y0 / h, 3),
                            "w": round((x1 - x0) / w, 3),
                            "h": round((y1 - y0) / h, 3),
                        },
                        "pixel_share_pct": round(density * 100, 1),
                    }
                )
    regions.sort(key=lambda x: x["pixel_share_pct"], reverse=True)
    return regions[:4]


def analyze_broccoli_image(
    image_bytes: bytes,
    capture_type: str = "whole_plant",
    latest_soil: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    try:
        img = Image.open(io.BytesIO(image_bytes))
        img = ImageOps.exif_transpose(img).convert("RGB")
    except Exception as exc:
        raise ValueError(f"Invalid or corrupted image file: {exc}")

    orig_w, orig_h = img.size
    # Resize for fast, consistent CV analysis
    img_small = img.copy()
    img_small.thumbnail((480, 480))
    arr = np.asarray(img_small)

    # 1. Image Quality Metrics
    gray = np.mean(arr, axis=2)
    brightness = float(np.mean(gray))
    # Sharpness proxy via gradient energy
    gx = np.abs(np.diff(gray, axis=1))
    gy = np.abs(np.diff(gray, axis=0))
    sharpness = float(np.mean(gx) + np.mean(gy))

    quality_warnings: List[str] = []
    if orig_w < 200 or orig_h < 200:
        quality_warnings.append("Low image resolution (<200px). Capture closer in good light.")
    if brightness < 45:
        quality_warnings.append("Image is too dark. Move to brighter natural daylight.")
    elif brightness > 230:
        quality_warnings.append("Image is overexposed. Avoid harsh direct glare.")
    if sharpness < 6.0:
        quality_warnings.append("Image appears blurry. Hold camera steady and tap to focus.")

    # 2. HSV Color & Vegetation Analysis
    h, s, v = _rgb_to_hsv_arrays(arr)

    healthy_green_mask = (h >= 70) & (h <= 165) & (s >= 0.20) & (v >= 0.18)
    yellow_mask = (h >= 32) & (h < 70) & (s >= 0.22) & (v >= 0.25)
    dark_spot_mask = (s >= 0.15) & (v >= 0.05) & (v <= 0.24) & ((h < 70) | (h > 165))

    green_pct = float(np.mean(healthy_green_mask)) * 100.0
    yellow_pct = float(np.mean(yellow_mask)) * 100.0
    spot_pct = float(np.mean(dark_spot_mask)) * 100.0
    veg_total_pct = green_pct + yellow_pct

    # Bounding boxes for visible symptom regions
    detections: List[Dict[str, Any]] = []
    detections.extend(_find_grid_regions(yellow_mask, "Yellowing / Chlorotic Region", min_density=0.22))
    detections.extend(_find_grid_regions(dark_spot_mask, "Dark Spot / Damaged Region", min_density=0.22))

    # 3. Condition Classification (honest, thresholded)
    if veg_total_pct < 8.0:
        condition = "Unknown or Unsupported Subject"
        confidence = 0.35
        symptoms = ["Insufficient green/plant foliage detected in frame."]
        quality_warnings.append("Ensure the broccoli plant or leaf fills the center of the frame.")
    elif spot_pct > 12.0:
        condition = "Visible Leaf Spot / Damaged Tissue"
        confidence = round(min(0.88, 0.55 + spot_pct / 100.0), 2)
        symptoms = [f"Dark/necrotic regions cover {spot_pct:.1f}% of the analyzed frame."]
    elif yellow_pct > 14.0 and yellow_pct > green_pct * 0.35:
        condition = "Yellowing Leaf (Possible Chlorosis)"
        confidence = round(min(0.86, 0.52 + yellow_pct / 100.0), 2)
        symptoms = [
            f"Yellow-toned foliage covers {yellow_pct:.1f}% of the frame.",
            "Note: Yellowing alone does not confirm a disease—it can result from nitrogen deficiency, water stress, or natural lower-leaf aging.",
        ]
    else:
        condition = "Healthy Broccoli Foliage"
        confidence = round(min(0.92, 0.60 + green_pct / 150.0), 2)
        symptoms = [f"Vibrant green foliage covers {green_pct:.1f}% of the frame with low yellowing ({yellow_pct:.1f}%)."]

    # 4. Growth Stage & Harvest Readiness Cue
    if capture_type == "head":
        growth_stage = "Head Development / Harvest Assessment (Verify Physically)"
        harvest_assessment = {
            "status": "Physical Check Required",
            "indicators": [
                f"Green canopy/head coverage: {green_pct:.1f}%",
                "Check physically: A harvest-ready broccoli head is 10–15 cm wide, firm, compact, with tight dark-green florets (before yellow flowers open).",
            ],
        }
    elif veg_total_pct < 20.0:
        growth_stage = "Seedling / Early Establishment (Visual Estimate)"
        harvest_assessment = None
    elif veg_total_pct < 45.0:
        growth_stage = "Vegetative Growth (Visual Estimate)"
        harvest_assessment = None
    else:
        growth_stage = "Mature Canopy / Crown Formation (Visual Estimate)"
        harvest_assessment = {
            "status": "Inspect Central Crown",
            "indicators": [
                "Dense foliage detected. Part central leaves gently to inspect curd diameter and compactness physically.",
            ],
        }

    # 5. Evidence-Based Recommendations (combining camera + soil data)
    recommendations: List[str] = []
    if condition == "Yellowing Leaf (Possible Chlorosis)":
        recommendations.append("Check soil moisture and drainage before applying any fertilizer.")
        if latest_soil:
            recommendations.append(
                f"Your latest soil record shows N={latest_soil.get('nitrogen')} kg/ha, pH={latest_soil.get('soil_ph')}, moisture={latest_soil.get('soil_moisture')}%."
            )
        else:
            recommendations.append("Enter or test your soil NPK, pH, and moisture in the Yield Prediction module before adjusting Nitrogen.")
        recommendations.append("Do not apply pesticides or urea solely from a photograph; verify whether lower leaves are naturally aging.")
    elif condition == "Visible Leaf Spot / Damaged Tissue":
        recommendations.append("Inspect leaf undersides for caterpillars, aphids, or fungal lesions.")
        recommendations.append("Avoid overhead irrigation late in the evening to reduce leaf wetness.")
        recommendations.append("Consult an Agri Officer via the platform before spraying any fungicide or pesticide.")
    elif condition == "Unknown or Unsupported Subject":
        recommendations.append("Retake the photo in daylight with the broccoli leaf or crown centered.")
    else:
        recommendations.append("Continue routine soil moisture checks and scheduled nutrient monitoring.")

    return {
        "image_dimensions": {"width": orig_w, "height": orig_h},
        "quality": {
            "brightness": round(brightness, 1),
            "sharpness": round(sharpness, 1),
            "warnings": quality_warnings,
            "is_suitable": len(quality_warnings) == 0,
        },
        "vegetation_metrics": {
            "healthy_green_pct": round(green_pct, 1),
            "yellowing_pct": round(yellow_pct, 1),
            "dark_spot_pct": round(spot_pct, 1),
        },
        "condition": condition,
        "confidence": confidence,
        "growth_stage": growth_stage,
        "symptoms": symptoms,
        "detections": detections,
        "harvest_assessment": harvest_assessment,
        "recommendations": recommendations,
        "model_disclosure": "Computer Vision HSV/Morphological Symptom Analyzer (No fine-tuned broccoli CNN/YOLO dataset weights bundled; use as visual decision support alongside soil testing).",
    }
