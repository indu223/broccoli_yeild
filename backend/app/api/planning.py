from datetime import datetime, timedelta
from typing import Literal
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field as PydField
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, log_audit
from app.models.db_models import CalendarTask, ChecklistProgress, User

router = APIRouter(prefix="/planning", tags=["Farmer Planning"])


class ChecklistToggleInput(BaseModel):
    stage_number: int = PydField(..., ge=1, le=7)
    item_key: str = PydField(..., min_length=2, max_length=120)
    completed: bool


class CalendarGenerateInput(BaseModel):
    planting_date: str
    transplanting_date: str
    season: Literal["Summer", "Winter"] = "Winter"
    land_area_ha: float = PydField(..., gt=0, le=5000)


class CalendarStatusUpdate(BaseModel):
    status: Literal["pending", "completed", "skipped", "postponed"]


@router.get("/checklist")
def get_checklist(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = db.query(ChecklistProgress).filter(ChecklistProgress.user_id == current_user.id).all()
    return {
        f"{r.stage_number}:{r.item_key}": r.completed
        for r in rows
    }


@router.post("/checklist/toggle")
def toggle_checklist_item(
    payload: ChecklistToggleInput,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    row = (
        db.query(ChecklistProgress)
        .filter(
            ChecklistProgress.user_id == current_user.id,
            ChecklistProgress.stage_number == payload.stage_number,
            ChecklistProgress.item_key == payload.item_key,
        )
        .first()
    )
    if row:
        row.completed = payload.completed
    else:
        row = ChecklistProgress(
            user_id=current_user.id,
            stage_number=payload.stage_number,
            item_key=payload.item_key,
            completed=payload.completed,
        )
        db.add(row)
    db.commit()
    log_audit(db, current_user.id, current_user.role, "CHECKLIST_UPDATE", resource_id=f"{payload.stage_number}:{payload.item_key}")
    return {"status": "ok", "completed": payload.completed}


@router.get("/calendar")
def get_calendar(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    tasks = (
        db.query(CalendarTask)
        .filter(CalendarTask.user_id == current_user.id)
        .order_by(CalendarTask.due_date.asc())
        .all()
    )
    return [
        {
            "id": t.id,
            "title": t.title,
            "category": t.category,
            "due_date": t.due_date,
            "status": t.status,
            "notes": t.notes,
        }
        for t in tasks
    ]


@router.post("/calendar/generate")
def generate_calendar(
    payload: CalendarGenerateInput,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        plant_dt = datetime.strptime(payload.planting_date, "%Y-%m-%d").date()
        trans_dt = datetime.strptime(payload.transplanting_date, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(status_code=400, detail="Dates must be in YYYY-MM-DD format")

    # Clear previous tasks for this user
    db.query(CalendarTask).filter(CalendarTask.user_id == current_user.id).delete()

    # Guideline-referenced top-dressing days
    td_days = [7, 14, 28] if payload.season == "Summer" else [14, 28, 45]

    plan = [
        ("Nursery Tray Preparation & Sowing", "nursery", plant_dt, "Prepare aerated growing medium and sow seeds."),
        ("Seedling Health & Moisture Check", "nursery", plant_dt + timedelta(days=14), "Avoid oversized or leggy seedlings."),
        ("Transplanting to Main Field", "transplanting", trans_dt, f"Target 20,000–40,000 plants/ha for {payload.land_area_ha} ha. Irrigate immediately."),
        (f"1st Top Dressing ({payload.season} Guideline: {td_days[0]} DAT)", "fertilizer", trans_dt + timedelta(days=td_days[0]), "Reference: 5 g/plant (validate with soil test)."),
        ("Crop Growth & Pest Inspection", "inspection", trans_dt + timedelta(days=20), "Check leaf colour, aphids/caterpillars, and moisture."),
        (f"2nd Top Dressing ({payload.season} Guideline: {td_days[1]} DAT)", "fertilizer", trans_dt + timedelta(days=td_days[1]), "Reference: 5 g/plant (validate with soil test)."),
        (f"3rd Top Dressing ({payload.season} Guideline: {td_days[2]} DAT)", "fertilizer", trans_dt + timedelta(days=td_days[2]), "Reference: 5 g/plant; support curd initiation."),
        ("Irrigation & Soil Moisture Check", "irrigation", trans_dt + timedelta(days=35), "Avoid soil drying out; reference ~440 mm total season water."),
        ("Expected Harvesting Window (Estimated)", "harvest", trans_dt + timedelta(days=65), "Estimated 60–75 DAT depending on variety; harvest firm dark-green heads."),
    ]

    for title, cat, dt, notes in plan:
        db.add(
            CalendarTask(
                user_id=current_user.id,
                title=title,
                category=cat,
                due_date=dt.isoformat(),
                status="pending",
                notes=notes,
            )
        )
    db.commit()
    log_audit(db, current_user.id, current_user.role, "CALENDAR_GENERATE", details=f"season={payload.season}")
    return get_calendar(current_user=current_user, db=db)


@router.put("/calendar/{task_id}")
def update_calendar_task(
    task_id: int,
    payload: CalendarStatusUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    task = db.query(CalendarTask).filter(CalendarTask.id == task_id, CalendarTask.user_id == current_user.id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    task.status = payload.status
    db.commit()
    return {"status": "ok", "id": task.id, "task_status": task.status}
