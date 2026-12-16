from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.schemas.admin_report_schema import AdminReportResponse, ReportType
from app.services.admin_report_service import get_admin_report
from app.services.auth_dependency import get_current_admin


router = APIRouter(
    prefix="/admin/reports",
    tags=["Admin Reports"],
    dependencies=[Depends(get_current_admin)],
)


@router.get("", response_model=AdminReportResponse)
def get_report(
    report_type: ReportType = Query(alias="reportType"),
    from_date: date | None = Query(default=None, alias="fromDate"),
    to_date: date | None = Query(default=None, alias="toDate"),
    month: Annotated[int | None, Query(ge=1, le=12)] = None,
    year: Annotated[int | None, Query(ge=1900, le=2200)] = None,
    department_id: int | None = Query(default=None, gt=0, alias="departmentId"),
    employee_id: int | None = Query(default=None, gt=0, alias="employeeId"),
    search: str | None = Query(default=None, max_length=100),
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
):
    return get_admin_report(
        db,
        report_type=report_type,
        from_date=from_date,
        to_date=to_date,
        month=month,
        year=year,
        department_id=department_id,
        employee_id=employee_id,
        search=search,
        limit=limit,
        offset=offset,
    )
