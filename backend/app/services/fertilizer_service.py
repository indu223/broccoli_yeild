import math
from typing import Any, Dict, List, Optional
from sqlalchemy.orm import Session

from app.models.db_models import AgronomyRule

DEFAULT_AGRONOMY_RULES = {
    "N": {"min": 80.0, "max": 180.0, "opt_min": 120.0, "opt_max": 150.0, "unit": "kg/ha"},
    "P2O5": {"min": 40.0, "max": 100.0, "opt_min": 60.0, "opt_max": 80.0, "unit": "kg/ha"},
    "K2O": {"min": 40.0, "max": 100.0, "opt_min": 60.0, "opt_max": 80.0, "unit": "kg/ha"},
}

# Standard Indian fertilizer bag sizes & indicative prices (INR)
FERTILIZER_SPECS = {
    "DAP": {"n_pct": 0.18, "p_pct": 0.46, "k_pct": 0.0, "bag_kg": 50.0, "bag_price_inr": 1350.0},
    "Urea": {"n_pct": 0.46, "p_pct": 0.0, "k_pct": 0.0, "bag_kg": 45.0, "bag_price_inr": 266.0},
    "MOP": {"n_pct": 0.0, "p_pct": 0.0, "k_pct": 0.60, "bag_kg": 50.0, "bag_price_inr": 1700.0},
}


def compute_npk_recommendation(
    soil_n: float,
    soil_p: float,
    soil_k: float,
    soil_ph: float,
    override_n: Optional[float] = None,
    override_p: Optional[float] = None,
    override_k: Optional[float] = None,
) -> Dict[str, float]:
    """
    Calculate recommended N, P2O5, K2O (kg/ha) for Broccoli based on ICAR/TNAU
    target uptake minus soil available fraction, adjusted for pH availability.
    """
    if override_n is not None and override_p is not None and override_k is not None:
        return {
            "n_kg_ha": round(float(override_n), 2),
            "p2o5_kg_ha": round(float(override_p), 2),
            "k2o_kg_ha": round(float(override_k), 2),
        }

    # Target total nutrient requirement for high-yield broccoli
    target_n = 140.0
    target_p = 75.0
    target_k = 75.0

    # Soil contribution credit (approx. 35% of available soil test value)
    n_req = max(60.0, min(175.0, target_n - 0.35 * soil_n))
    p_req = max(30.0, min(100.0, target_p - 0.35 * soil_p))
    k_req = max(30.0, min(100.0, target_k - 0.30 * soil_k))

    # pH availability adjustment
    if soil_ph < 5.5 or soil_ph > 7.8:
        p_req = min(100.0, p_req * 1.12)

    return {
        "n_kg_ha": round(n_req, 2),
        "p2o5_kg_ha": round(p_req, 2),
        "k2o_kg_ha": round(k_req, 2),
    }


def calculate_fertilizer_bags(
    n_kg_ha: float,
    p2o5_kg_ha: float,
    k2o_kg_ha: float,
    area_ha: float,
) -> Dict[str, Any]:
    """
    Convert N, P2O5, K2O (kg/ha) into DAP, Urea, and MOP for the given farm area (ha).
    Accounts for N supplied by DAP before calculating Urea requirement (no double-counting).
    """
    total_n = n_kg_ha * area_ha
    total_p = p2o5_kg_ha * area_ha
    total_k = k2o_kg_ha * area_ha

    # 1. DAP supplies all P2O5 + 18% N
    dap_kg = total_p / FERTILIZER_SPECS["DAP"]["p_pct"] if total_p > 0 else 0.0
    n_from_dap = dap_kg * FERTILIZER_SPECS["DAP"]["n_pct"]

    # 2. Remaining N supplied by Urea (46% N)
    remaining_n = max(0.0, total_n - n_from_dap)
    urea_kg = remaining_n / FERTILIZER_SPECS["Urea"]["n_pct"] if remaining_n > 0 else 0.0

    # 3. K2O supplied by MOP (60% K2O)
    mop_kg = total_k / FERTILIZER_SPECS["MOP"]["k_pct"] if total_k > 0 else 0.0

    items = []
    total_cost = 0.0
    for name, qty_kg in [("DAP (18-46-0)", dap_kg), ("Urea (46-0-0)", urea_kg), ("MOP (0-0-60)", mop_kg)]:
        key = name.split()[0]
        spec = FERTILIZER_SPECS[key]
        bag_size = spec["bag_kg"]
        bags = round(qty_kg / bag_size, 2)
        cost = round((qty_kg / bag_size) * spec["bag_price_inr"], 2)
        total_cost += cost
        items.append(
            {
                "fertilizer": name,
                "required_kg": round(qty_kg, 2),
                "bag_size_kg": bag_size,
                "bags_exact": bags,
                "bags_recommended": math.ceil(bags) if qty_kg > 0 else 0,
                "estimated_cost_inr": cost,
            }
        )

    return {
        "area_hectares": round(area_ha, 3),
        "n_from_dap_kg": round(n_from_dap, 2),
        "fertilizers": items,
        "total_estimated_cost_inr": round(total_cost, 2),
    }


def generate_application_schedule(
    urea_kg: float,
    dap_kg: float,
    mop_kg: float,
) -> List[Dict[str, Any]]:
    """
    Broccoli split-application schedule (ICAR/TNAU guidelines):
    - Basal (At transplanting): 100% DAP, 100% MOP, 33% Urea
    - 1st Top Dressing (25-30 DAT): 33% Urea
    - 2nd Top Dressing (45-50 DAT, curd initiation): 34% Urea
    """
    return [
        {
            "stage": "Basal Application",
            "timing": "At Transplanting (Day 0)",
            "urea_kg": round(urea_kg * 0.33, 2),
            "dap_kg": round(dap_kg, 2),
            "mop_kg": round(mop_kg, 2),
            "notes": "Incorporate thoroughly into root zone before transplanting seedlings.",
        },
        {
            "stage": "First Top Dressing",
            "timing": "25–30 Days After Transplanting",
            "urea_kg": round(urea_kg * 0.33, 2),
            "dap_kg": 0.0,
            "mop_kg": 0.0,
            "notes": "Apply around plants followed by light irrigation and earthing up.",
        },
        {
            "stage": "Second Top Dressing",
            "timing": "45–50 Days After Transplanting (Curd Initiation)",
            "urea_kg": round(urea_kg * 0.34, 2),
            "dap_kg": 0.0,
            "mop_kg": 0.0,
            "notes": "Supports curd enlargement; avoid foliar contact.",
        },
    ]


def validate_agronomy(
    npk: Dict[str, float],
    db: Optional[Session] = None,
) -> List[Dict[str, Any]]:
    """
    Validate recommended N, P2O5, K2O doses against documented broccoli agronomy rules.
    """
    rules = dict(DEFAULT_AGRONOMY_RULES)
    if db is not None:
        db_rules = db.query(AgronomyRule).all()
        for r in db_rules:
            if r.nutrient in rules:
                rules[r.nutrient] = {
                    "min": r.min_value,
                    "max": r.max_value,
                    "opt_min": r.optimal_min,
                    "opt_max": r.optimal_max,
                    "unit": r.unit,
                }

    mapping = [
        ("N", npk["n_kg_ha"]),
        ("P2O5", npk["p2o5_kg_ha"]),
        ("K2O", npk["k2o_kg_ha"]),
    ]
    results = []
    for nutrient, dose in mapping:
        r = rules[nutrient]
        in_range = r["min"] <= dose <= r["max"]
        in_optimal = r["opt_min"] <= dose <= r["opt_max"]
        warning = None
        if not in_range:
            warning = (
                f"Recommended {nutrient} ({dose} {r['unit']}) is outside safe agronomic "
                f"bounds ({r['min']}–{r['max']} {r['unit']}). Consult an Agri Officer."
            )
        elif not in_optimal:
            warning = (
                f"Recommended {nutrient} ({dose} {r['unit']}) is within safe limits but "
                f"outside optimal range ({r['opt_min']}–{r['opt_max']} {r['unit']})."
            )
        results.append(
            {
                "nutrient": nutrient,
                "recommended_dose": dose,
                "unit": r["unit"],
                "reference_min": r["min"],
                "reference_max": r["max"],
                "optimal_range": f"{r['opt_min']}–{r['opt_max']} {r['unit']}",
                "within_safe_range": in_range,
                "within_optimal_range": in_optimal,
                "warning": warning,
            }
        )
    return results
