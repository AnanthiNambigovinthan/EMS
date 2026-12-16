from datetime import date

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.schemas.admin_performance_schema import (
    PerformanceEmployeeDetails,
    PerformanceReport,
)
from app.services.admin_performance_service import (
    get_employee_performance_details,
    get_performance_report,
)
from app.services.auth_dependency import get_current_admin


router = APIRouter(
    prefix="/admin/performance",
    tags=["Admin Performance"],
    dependencies=[Depends(get_current_admin)],
)


@router.get("", response_model=PerformanceReport)
def get_admin_performance(
    from_date: date,
    to_date: date,
    department_id: int | None = Query(default=None, gt=0),
    search: str | None = Query(default=None, max_length=100),
    db: Session = Depends(get_db),
):
    return get_performance_report(
        db,
        from_date=from_date,
        to_date=to_date,
        department_id=department_id,
        search=search,
    )


@router.get(
    "/employees/{employee_id}",
    response_model=PerformanceEmployeeDetails,
)
def get_admin_employee_performance(
    employee_id: int,
    from_date: date,
    to_date: date,
    db: Session = Depends(get_db),
):
    return get_employee_performance_details(
        db,
        employee_id=employee_id,
        from_date=from_date,
        to_date=to_date,
    )
