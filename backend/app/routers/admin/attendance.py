from datetime import date, timedelta
from typing import Literal

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.schemas.admin_attendance_schema import (
    AdminAttendanceListResponse,
    AdminAttendanceSettings,
    AdminEmployeeAttendanceHistory,
    AdminMonthlyAttendanceSummary,
)
from app.services.admin_attendance_service import (
    get_attendance_settings,
    get_employee_history,
    get_monthly_summary,
    list_daily_attendance,
    update_attendance_settings,
)
from app.services.auth_dependency import get_current_admin


router = APIRouter(
    prefix="/admin/attendance",
    tags=["Admin Attendance"],
    dependencies=[Depends(get_current_admin)],
)


@router.get("", response_model=AdminAttendanceListResponse)
def get_daily_attendance(
    attendance_date: date | None = Query(default=None, alias="date"),
    department_id: int | None = Query(default=None, gt=0),
    status: Literal[
        "Present", "Absent", "Late", "Half Day", "On Leave",
        "Incomplete", "Not Marked", "Not Scheduled", "Upcoming",
    ] | None = None,
    search: str | None = Query(default=None, max_length=100),
    db: Session = Depends(get_db),
):
    return list_daily_attendance(
        db,
        attendance_date=attendance_date,
        department_id=department_id,
        status=status,
        search=search,
    )


@router.get("/settings", response_model=AdminAttendanceSettings)
def get_settings(db: Session = Depends(get_db)):
    return get_attendance_settings(db)


@router.put("/settings", response_model=AdminAttendanceSettings)
def save_settings(
    payload: AdminAttendanceSettings,
    db: Session = Depends(get_db),
):
    return update_attendance_settings(db, payload)


@router.get(
    "/employees/{employee_id}/history",
    response_model=AdminEmployeeAttendanceHistory,
)
def get_attendance_history(
    employee_id: int,
    from_date: date | None = None,
    to_date: date | None = None,
    db: Session = Depends(get_db),
):
    end = to_date or date.today()
    start = from_date or end - timedelta(days=29)
    return get_employee_history(db, employee_id, start, end)


@router.get(
    "/employees/{employee_id}/monthly",
    response_model=AdminMonthlyAttendanceSummary,
)
def get_monthly_attendance(
    employee_id: int,
    year: int | None = Query(default=None, ge=1900, le=2200),
    month: int | None = Query(default=None, ge=1, le=12),
    db: Session = Depends(get_db),
):
    today = date.today()
    return get_monthly_summary(db, employee_id, year or today.year, month or today.month)
