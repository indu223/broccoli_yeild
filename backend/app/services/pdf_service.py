import io
import os
from typing import Any, Dict
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle


def _get_font_name() -> str:
    """Register Nirmala UI (supports English + Telugu Unicode) if available."""
    if "Nirmala" in pdfmetrics.getRegisteredFontNames():
        return "Nirmala"
    nirmala_path = "C:/Windows/Fonts/Nirmala.ttc"
    if os.path.exists(nirmala_path):
        try:
            pdfmetrics.registerFont(TTFont("Nirmala", nirmala_path, subfontIndex=0))
            return "Nirmala"
        except Exception:
            pass
    return "Helvetica"


def generate_prediction_pdf(report_data: Dict[str, Any]) -> bytes:
    font_name = _get_font_name()
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, rightMargin=36, leftMargin=36, topMargin=36, bottomMargin=36)
    styles = getSampleStyleSheet()

    title_style = ParagraphStyle(
        "TitleGreen",
        parent=styles["Heading1"],
        fontName=font_name,
        fontSize=15,
        textColor=colors.HexColor("#14532D"),
        spaceAfter=6,
    )
    h2_style = ParagraphStyle(
        "H2Green",
        parent=styles["Heading2"],
        fontName=font_name,
        fontSize=11,
        textColor=colors.HexColor("#14532D"),
        spaceBefore=10,
        spaceAfter=5,
    )
    normal = ParagraphStyle(
        "NormalUnicode",
        parent=styles["Normal"],
        fontName=font_name,
        fontSize=9.5,
        leading=13,
    )

    elements = []
    elements.append(
        Paragraph(
            "Broccoli AI - Yield Prediction & Fertilizer Report / బ్రోకలీ AI - దిగుబడి అంచనా & ఎరువుల నివేదిక",
            title_style,
        )
    )
    elements.append(
        Paragraph(
            f"Farmer / రైతు: <b>{report_data.get('farmer_name', 'Farmer')}</b> | Date / తేదీ: {report_data.get('created_at', '')}",
            normal,
        )
    )
    elements.append(Spacer(1, 8))

    # 1. Field & Soil & Weather Summary
    inp = report_data.get("input", {})
    elements.append(Paragraph("1. Field, Soil & Weather Summary / పొలం, నేల & వాతావరణ వివరాలు", h2_style))
    summary_data = [
        ["District / జిల్లా", f"{inp.get('district', '-')}, {inp.get('state', '-')}", "Farm Area / విస్తీర్ణం", f"{inp.get('farm_area', '-')} {inp.get('area_unit', 'ha')}"],
        ["Soil pH / నేల pH", f"{inp.get('soil_ph', '-')}", "Moisture / నేల తేమ", f"{inp.get('soil_moisture', '-')}%"],
        ["Soil N / P / K", f"{inp.get('nitrogen', '-')} / {inp.get('phosphorus', '-')} / {inp.get('potassium', '-')}", "Soil Type / నేల రకం", f"{inp.get('soil_type', 'Loamy')}"],
        ["Temp / ఉష్ణోగ్రత", f"{inp.get('temperature', '-')} °C / {inp.get('humidity', '-')}%", "Rainfall / వర్షపాతం", f"{inp.get('rainfall', '-')} mm"],
    ]
    t1 = Table(summary_data, colWidths=[115, 145, 115, 145])
    t1.setStyle(TableStyle([
        ("FONTNAME", (0, 0), (-1, -1), font_name),
        ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#F0FDF4")),
        ("BACKGROUND", (2, 0), (2, -1), colors.HexColor("#F0FDF4")),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
        ("FONTSIZE", (0, 0), (-1, -1), 8.5),
        ("PADDING", (0, 0), (-1, -1), 5),
    ]))
    elements.append(t1)

    # 2. Yield Prediction
    elements.append(Paragraph("2. AI Yield Prediction / AI దిగుబడి అంచనా", h2_style))
    elements.append(
        Paragraph(
            f"Predicted Yield / అంచనా దిగుబడి: <b>{report_data.get('predicted_yield_kg_ha', 0):,.1f} kg/ha</b> | "
            f"Total Production / మొత్తం ఉత్పత్తి: <b>{report_data.get('total_production_kg', 0):,.1f} kg</b>",
            normal,
        )
    )

    # 3. N-P-K & Fertilizer Bag Plan
    npk = report_data.get("npk", {})
    fert_plan = report_data.get("fertilizer_plan", {})
    elements.append(Paragraph("3. N-P-K & Fertilizer Bag Calculator / ఎరువుల సిఫార్సు & బస్తాలు", h2_style))
    elements.append(
        Paragraph(
            f"Recommended Dose / సిఫార్సు మోతాదు: <b>N: {npk.get('n_kg_ha', 0)} kg/ha</b> | "
            f"<b>P2O5: {npk.get('p2o5_kg_ha', 0)} kg/ha</b> | "
            f"<b>K2O: {npk.get('k2o_kg_ha', 0)} kg/ha</b>",
            normal,
        )
    )
    elements.append(Spacer(1, 6))

    fert_rows = [["Fertilizer / ఎరువు", "Qty (kg) / కిలోలు", "Bag (kg)", "Bags / బస్తాలు", "Cost (INR) / ఖర్చు"]]
    for f in fert_plan.get("fertilizers", []):
        fert_rows.append([
            f["fertilizer"],
            f"{f['required_kg']}",
            f"{f['bag_size_kg']}",
            f"{f['bags_exact']} / {f['bags_recommended']}",
            f"INR {f['estimated_cost_inr']:,.2f}",
        ])
    fert_rows.append(["Total Cost / మొత్తం ఖర్చు", "", "", "", f"INR {fert_plan.get('total_estimated_cost_inr', 0):,.2f}"])
    t2 = Table(fert_rows, colWidths=[130, 90, 65, 115, 120])
    t2.setStyle(TableStyle([
        ("FONTNAME", (0, 0), (-1, -1), font_name),
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#14532D")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
        ("FONTSIZE", (0, 0), (-1, -1), 8.5),
        ("PADDING", (0, 0), (-1, -1), 5),
        ("BACKGROUND", (0, -1), (-1, -1), colors.HexColor("#F0FDF4")),
    ]))
    elements.append(t2)

    # 4. Application Schedule
    elements.append(Paragraph("4. Application Schedule / ఎరువుల వినియోగ సమయం", h2_style))
    stage_te = {
        "Basal Application": "బేసల్ అప్లికేషన్",
        "First Top Dressing": "మొదటి టాప్ డ్రెస్సింగ్",
        "Second Top Dressing": "రెండవ టాప్ డ్రెస్సింగ్",
    }
    sched_rows = [["Stage / దశ", "Timing / సమయం", "Urea (kg)", "DAP (kg)", "MOP (kg)"]]
    for s in report_data.get("schedule", []):
        s_label = f"{s['stage']} / {stage_te.get(s['stage'], '')}"
        sched_rows.append([s_label, s["timing"], str(s["urea_kg"]), str(s["dap_kg"]), str(s["mop_kg"])])
    t3 = Table(sched_rows, colWidths=[145, 165, 70, 70, 70])
    t3.setStyle(TableStyle([
        ("FONTNAME", (0, 0), (-1, -1), font_name),
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#14532D")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
        ("FONTSIZE", (0, 0), (-1, -1), 8),
        ("PADDING", (0, 0), (-1, -1), 5),
    ]))
    elements.append(t3)

    # 5. AI Explainability (SHAP)
    shap_data = report_data.get("shap", {})
    elements.append(Paragraph("5. AI Explainability (SHAP) / AI వివరణ", h2_style))
    elements.append(Paragraph(shap_data.get("summary", "Explanation generated from model features."), normal))

    doc.build(elements)
    buffer.seek(0)
    return buffer.read()
