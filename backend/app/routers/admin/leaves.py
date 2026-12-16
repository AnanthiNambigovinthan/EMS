from datetime import date
from typing import Literal

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.admin import Admin
from app.schemas.admin_leave_schema import (
    AdminEmployeeLeaveBalance,
    AdminLeaveRecord,
    AdminLeaveReview,
    AdminLeaveSettings,
    AdminLeaveStatistics,
)
from app.services.admin_leave_service import (
    get_leave_settings,
    get_leave_statistics,
    list_employee_leave_balances,
    list_leave_requests,
    review_leave_request,
    update_leave_settings,
)
from app.services.auth_dependency import get_current_admin


router = APIRouter(
    prefix="/admin/leaves",
    tags=["Admin Leave Management"],
    dependencies=[Depends(get_current_admin)],
)


@router.get("", response_model=list[AdminLeaveRecord])
def get_leave_requests(
    status: Literal["Pending", "Approved", "Rejected", "Cancelled"] | None = None,
    department_id: int | None = Query(default=None, gt=0),
    employee_id: int | None = Query(default=None, gt=0),
    leave_type_id: int | None = Query(default=None, gt=0),
    from_date: date | None = None,
    to_date: date | None = None,
    search: str | None = Query(default=None, max_length=100),
    db: Session = Depends(get_db),
):
    return list_leave_requests(
        db,
        status=status,
        department_id=department_id,
        employee_id=employee_id,
        leave_type_id=leave_type_id,
        from_date=from_date,
        to_date=to_date,
        search=search,
    )


@router.get("/statistics", response_model=AdminLeaveStatistics)
def get_statistics(db: Session = Depends(get_db)):
    return get_leave_statistics(db)


@router.get("/balances", response_model=list[AdminEmployeeLeaveBalance])
def get_balances(
    year: int | None = Query(default=None, ge=1900, le=2200),
    db: Session = Depends(get_db),
):
    return list_employee_leave_balances(db, year or date.today().year)


@router.get("/settings", response_model=AdminLeaveSettings)
def get_settings(db: Session = Depends(get_db)):
    return get_leave_settings(db)


@router.put("/settings", response_model=AdminLeaveSettings)
def save_settings(
    payload: AdminLeaveSettings,
    db: Session = Depends(get_db),
):
    return update_leave_settings(db, payload)


@router.patch("/{leave_id}/review", response_model=AdminLeaveRecord)
def review_request(
    leave_id: int,
    payload: AdminLeaveReview,
    admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    return review_leave_request(db, leave_id, payload, admin)
