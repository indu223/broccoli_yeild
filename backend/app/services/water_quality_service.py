"""
Smart Water Quality Analyzer Service
Grounded in FAO Irrigation and Drainage Paper 29 (Ayers & Westcot, Water Quality for Agriculture).
Evaluates Water pH, EC (dS/m), TDS (mg/L), Sodium (meq/L or mg/L), Chloride (meq/L or mg/L),
and farmer/lab-reported SAR (dimensionless) without fabricating missing measurements.
"""

from typing import Any, Dict, List, Optional


def _to_meq_l(value: Optional[float], unit: str, atomic_weight: float) -> Optional[float]:
    if value is None:
        return None
    if unit == "mg/L":
        return round(value / atomic_weight, 3)
    return round(value, 3)


def assess_irrigation_water(
    water_ph: Optional[float] = None,
    ec_ds_m: Optional[float] = None,
    tds_mg_l: Optional[float] = None,
    sodium_val: Optional[float] = None,
    sodium_unit: str = "meq/L",
    chloride_val: Optional[float] = None,
    chloride_unit: str = "meq/L",
    sar: Optional[float] = None,
) -> Dict[str, Any]:
    na_meq = _to_meq_l(sodium_val, sodium_unit, 22.99)
    cl_meq = _to_meq_l(chloride_val, chloride_unit, 35.45)

    parameters: List[Dict[str, Any]] = []
    risks: List[str] = []
    recommendations: List[str] = []
    missing_params: List[str] = []

    # 1. Water pH (FAO 29 normal range: 6.5 - 8.4)
    if water_ph is None:
        missing_params.append("Water pH")
        parameters.append({
            "key": "water_ph",
            "name": "Water pH",
            "value": None,
            "unit": "dimensionless",
            "status": "Not provided",
            "color": "grey",
            "reference_range": "6.5 – 8.4 (FAO Paper 29)",
            "explanation": "Not measured. Water pH influences nutrient solubility and long-term soil pH.",
            "effect": "Cannot assess pH-related nutrient availability without measurement.",
        })
    else:
        if 6.5 <= water_ph <= 8.4:
            st, col = "Suitable", "green"
            exp = "Within FAO Paper 29 normal irrigation-water pH range."
            eff = "Minimal risk of pH-induced nutrient lockup for broccoli."
        elif 6.0 <= water_ph < 6.5 or 8.4 < water_ph <= 8.8:
            st, col = "Needs attention", "yellow"
            exp = "Slightly outside the normal 6.5–8.4 irrigation-water range."
            eff = "May gradually shift root-zone pH and affect micronutrient availability."
            risks.append("Borderline irrigation water pH")
            recommendations.append("Test soil pH separately before adjusting fertilizer or lime/acidifying amendments.")
        else:
            st, col = "Potentially unsuitable", "red"
            exp = "Significantly outside the 6.5–8.4 FAO guideline range."
            eff = "High risk of nutrient unavailability, emitter scaling, or root stress."
            risks.append("Extreme irrigation water pH")
            recommendations.append("Obtain laboratory water & soil pH confirmation and consult an agricultural specialist.")
        parameters.append({
            "key": "water_ph",
            "name": "Water pH",
            "value": round(water_ph, 2),
            "unit": "dimensionless",
            "status": st,
            "color": col,
            "reference_range": "6.5 – 8.4 (FAO Paper 29)",
            "explanation": exp,
            "effect": eff,
        })

    # 2. Electrical Conductivity (EC in dS/m at 25°C)
    if ec_ds_m is None:
        missing_params.append("EC (dS/m)")
        parameters.append({
            "key": "ec_ds_m",
            "name": "Electrical Conductivity (EC)",
            "value": None,
            "unit": "dS/m at 25°C",
            "status": "Not provided",
            "color": "grey",
            "reference_range": "< 0.7 dS/m (No restriction, FAO 29)",
            "explanation": "Not measured. EC is the primary indicator of total salinity hazard.",
            "effect": "Salinity stress cannot be evaluated without EC.",
        })
    else:
        if ec_ds_m < 0.7:
            st, col = "Suitable", "green"
            exp = "Low salinity hazard (< 0.7 dS/m per FAO Paper 29)."
            eff = "No osmotic water-uptake restriction expected for broccoli."
        elif ec_ds_m <= 1.5:
            st, col = "Needs attention", "yellow"
            exp = "Slight to moderate salinity (0.7–1.5 dS/m)."
            eff = "Monitor root-zone salt accumulation; broccoli is moderately sensitive to salinity."
            risks.append("Moderate salinity hazard (EC)")
            recommendations.append("Monitor soil salinity (ECe) and ensure adequate leaching/drainage.")
        elif ec_ds_m <= 3.0:
            st, col = "Elevated concern", "orange"
            exp = "Moderate-high salinity (1.5–3.0 dS/m)."
            eff = "Osmotic stress may reduce water uptake and broccoli curd size."
            risks.append("Elevated salinity hazard (EC)")
            recommendations.append("Obtain laboratory confirmation and consult local agricultural experts on leaching/irrigation scheduling.")
        else:
            st, col = "Potentially unsuitable", "red"
            exp = "Severe salinity (> 3.0 dS/m per FAO Paper 29)."
            eff = "Severe osmotic stress and high risk of broccoli yield loss."
            risks.append("Severe salinity hazard (EC > 3.0 dS/m)")
            recommendations.append("Avoid using undiluted water for broccoli; seek lab analysis and alternative water blending.")
        parameters.append({
            "key": "ec_ds_m",
            "name": "Electrical Conductivity (EC)",
            "value": round(ec_ds_m, 2),
            "unit": "dS/m at 25°C",
            "status": st,
            "color": col,
            "reference_range": "< 0.7 dS/m (Suitable) | 0.7–3.0 (Moderate) | > 3.0 (Severe)",
            "explanation": exp,
            "effect": eff,
        })

    # 3. Total Dissolved Solids (TDS in mg/L) - evaluated independently
    if tds_mg_l is None:
        missing_params.append("TDS (mg/L)")
        parameters.append({
            "key": "tds_mg_l",
            "name": "Total Dissolved Solids (TDS)",
            "value": None,
            "unit": "mg/L",
            "status": "Not provided",
            "color": "grey",
            "reference_range": "< 450 mg/L (FAO Paper 29)",
            "explanation": "Not measured. TDS measures dissolved mineral/salt mass.",
            "effect": "Long-term dissolved salt loading not assessed.",
        })
    else:
        if tds_mg_l < 450:
            st, col = "Suitable", "green"
            exp = "Low dissolved solids (< 450 mg/L per FAO Paper 29)."
            eff = "Low risk of long-term soil salt accumulation."
        elif tds_mg_l <= 2000:
            st, col = "Needs attention", "yellow"
            exp = "Slight to moderate dissolved solids (450–2000 mg/L)."
            eff = "Requires periodic soil salinity checks and good drainage."
            risks.append("Moderate TDS salt loading")
        else:
            st, col = "Potentially unsuitable", "red"
            exp = "High dissolved solids (> 2000 mg/L per FAO Paper 29)."
            eff = "High risk of soil salinization and reduced broccoli growth."
            risks.append("Severe TDS (> 2000 mg/L)")
        parameters.append({
            "key": "tds_mg_l",
            "name": "Total Dissolved Solids (TDS)",
            "value": round(tds_mg_l, 1),
            "unit": "mg/L",
            "status": st,
            "color": col,
            "reference_range": "< 450 mg/L (Suitable) | 450–2000 (Moderate) | > 2000 (Severe)",
            "explanation": exp,
            "effect": eff,
        })

    # 4. Sodium (meq/L)
    if na_meq is None:
        missing_params.append("Sodium")
        parameters.append({
            "key": "sodium",
            "name": "Sodium (Na⁺)",
            "value": None,
            "unit": "meq/L",
            "status": "Not provided",
            "color": "grey",
            "reference_range": "< 3.0 meq/L (Surface irrigation, FAO 29)",
            "explanation": "Not measured.",
            "effect": "Sodium toxicity and infiltration risk not assessed.",
        })
    else:
        if na_meq < 3.0:
            st, col = "Suitable", "green"
            exp = "Low sodium concentration (< 3.0 meq/L)."
            eff = "Low risk of sodium-induced soil crusting."
        elif na_meq <= 9.0:
            st, col = "Needs attention", "yellow"
            exp = "Slight to moderate sodium (3.0–9.0 meq/L)."
            eff = "Monitor soil infiltration and avoid sprinkler foliar wetting."
            risks.append("Moderate sodium concentration")
        else:
            st, col = "Potentially unsuitable", "red"
            exp = "High sodium (> 9.0 meq/L per FAO Paper 29)."
            eff = "Risk of soil dispersion, poor infiltration, and leaf burn."
            risks.append("High sodium concentration (> 9.0 meq/L)")
            recommendations.append("Check soil infiltration/drainage and test soil Ca & Mg before considering any amendments.")
        parameters.append({
            "key": "sodium",
            "name": "Sodium (Na⁺)",
            "value": na_meq,
            "unit": "meq/L",
            "status": st,
            "color": col,
            "reference_range": "< 3.0 meq/L (Suitable) | 3.0–9.0 (Moderate) | > 9.0 (Severe)",
            "explanation": exp,
            "effect": eff,
        })

    # 5. Chloride (meq/L)
    if cl_meq is None:
        missing_params.append("Chloride")
        parameters.append({
            "key": "chloride",
            "name": "Chloride (Cl⁻)",
            "value": None,
            "unit": "meq/L",
            "status": "Not provided",
            "color": "grey",
            "reference_range": "< 4.0 meq/L (Surface irrigation, FAO 29)",
            "explanation": "Not measured.",
            "effect": "Chloride leaf-burn risk not assessed.",
        })
    else:
        if cl_meq < 4.0:
            st, col = "Suitable", "green"
            exp = "Low chloride (< 4.0 meq/L per FAO Paper 29)."
            eff = "No chloride toxicity expected."
        elif cl_meq <= 10.0:
            st, col = "Needs attention", "yellow"
            exp = "Slight to moderate chloride (4.0–10.0 meq/L)."
            eff = "Overhead sprinklers may cause leaf-edge burn; prefer drip/furrow."
            risks.append("Moderate chloride level")
            recommendations.append("Monitor broccoli leaves for marginal scorching; prefer drip or furrow over overhead irrigation.")
        else:
            st, col = "Potentially unsuitable", "red"
            exp = "Severe chloride (> 10.0 meq/L per FAO Paper 29)."
            eff = "High risk of chloride toxicity and leaf injury."
            risks.append("High chloride toxicity risk (> 10.0 meq/L)")
            recommendations.append("Avoid overhead sprinkler irrigation; confirm with laboratory water test.")
        parameters.append({
            "key": "chloride",
            "name": "Chloride (Cl⁻)",
            "value": cl_meq,
            "unit": "meq/L",
            "status": st,
            "color": col,
            "reference_range": "< 4.0 meq/L (Suitable) | 4.0–10.0 (Moderate) | > 10.0 (Severe)",
            "explanation": exp,
            "effect": eff,
        })

    # 6. SAR (dimensionless, farmer-provided or lab-reported) + EC x SAR infiltration interaction
    if sar is None:
        missing_params.append("SAR")
        parameters.append({
            "key": "sar",
            "name": "Sodium Adsorption Ratio (SAR)",
            "value": None,
            "unit": "dimensionless",
            "status": "Not provided",
            "color": "grey",
            "reference_range": "Evaluated with EC (FAO Paper 29 Table 1)",
            "explanation": "Not provided. SAR cannot be calculated from Sodium alone without Ca & Mg.",
            "effect": "Infiltration hazard cannot be fully evaluated without SAR + EC.",
        })
    else:
        # FAO 29 EC x SAR infiltration interaction
        if sar <= 3.0:
            if ec_ds_m is not None and ec_ds_m < 0.2:
                st, col = "Needs attention", "yellow"
                exp = "Low SAR (≤ 3) but very low EC (< 0.2 dS/m) can still reduce soil infiltration."
            else:
                st, col = "Suitable", "green"
                exp = "Low SAR (≤ 3.0, farmer/lab-reported)."
            eff = "Low sodium-related infiltration risk."
        elif sar <= 9.0:
            if ec_ds_m is not None and ec_ds_m < 0.5:
                st, col = "Elevated concern", "orange"
                exp = "Moderate SAR (3–9) combined with low EC (< 0.5 dS/m) increases infiltration risk."
                risks.append("EC × SAR infiltration hazard")
                recommendations.append("Check soil infiltration and test soil Ca & Mg before considering any soil amendment.")
            else:
                st, col = "Needs attention", "yellow"
                exp = "Moderate SAR (3.0–9.0, farmer/lab-reported)."
                risks.append("Moderate SAR")
            eff = "Monitor soil permeability and surface crusting."
        else:
            st, col = "Potentially unsuitable", "red"
            exp = "High SAR (> 9.0, farmer/lab-reported)."
            eff = "Severe risk of soil dispersion and poor water infiltration."
            risks.append("High sodicity/infiltration hazard (SAR > 9.0)")
            recommendations.append("Test soil exchangeable sodium, Ca, and Mg in a lab before applying gypsum or amendments.")
        parameters.append({
            "key": "sar",
            "name": "Sodium Adsorption Ratio (SAR)",
            "value": round(sar, 2),
            "unit": "dimensionless (farmer/lab-reported)",
            "status": st,
            "color": col,
            "reference_range": "≤ 3.0 (Low) | 3.0–9.0 (Moderate, EC-dependent) | > 9.0 (High)",
            "explanation": exp,
            "effect": eff,
        })

    entered_count = sum(1 for p in parameters if p["value"] is not None)
    attention_count = sum(1 for p in parameters if p["color"] in ("yellow", "orange", "red"))

    if entered_count == 0:
        overall = "Incomplete assessment"
    elif any(p["color"] == "red" for p in parameters):
        overall = "Potentially unsuitable"
    elif any(p["color"] == "orange" for p in parameters) or attention_count >= 2:
        overall = "Needs attention"
    elif attention_count == 1:
        overall = "Suitable with precautions"
    elif entered_count < 3:
        overall = "Suitable with precautions (Incomplete)"
    else:
        overall = "Suitable"

    if not recommendations:
        recommendations.append("Water parameters entered are within FAO Paper 29 guidelines. Continue routine soil & water monitoring.")

    return {
        "overall_status": overall,
        "entered_count": entered_count,
        "total_parameters": 6,
        "attention_count": attention_count,
        "missing_parameters": missing_params,
        "identified_risks": risks,
        "recommendations": recommendations,
        "parameters": parameters,
        "source_reference": "FAO Irrigation and Drainage Paper 29 (Ayers & Westcot) — Preliminary assessment only, not laboratory-certified.",
    }
