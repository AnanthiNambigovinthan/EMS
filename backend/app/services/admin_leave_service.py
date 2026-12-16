from datetime import date, datetime

from fastapi import HTTPException
from sqlalchemy import func

from app.models.admin import Admin
from app.models.department import Department
from app.models.employee import Employee
from app.models.leave import Leave
from app.models.leave_setting import LeaveSetting
from app.models.leave_type import LeaveType
from app.schemas.admin_leave_schema import AdminLeaveReview, AdminLeaveSettings
from app.services.employee_leave_service import calculate_leave_days_for_year
from app.services.notification_service import create_event_notifications


def _leave_payload(leave, employee, department, leave_type):
    return {
        "id": str(leave.id),
        "employeeId": employee.employee_id,
        "employeeEmail": employee.email,
        "employeeName": employee.full_name,
        "departmentId": employee.department_id,
        "department": department,
        "leaveTypeId": leave_type.id,
        "leaveType": leave_type.name,
        "fromDate": leave.from_date,
        "toDate": leave.to_date,
        "totalDays": float(leave.total_days),
        "reason": leave.reason,
        "status": leave.status,
        "appliedDate": leave.applied_date,
        "adminRemarks": leave.admin_remarks or "",
        "reviewedDate": leave.reviewed_date,
    }


def list_leave_requests(
    db,
    status=None,
    department_id=None,
    employee_id=None,
    leave_type_id=None,
    from_date=None,
    to_date=None,
    search=None,
):
    query = (
        db.query(Leave, Employee, Department.department_name, LeaveType)
        .join(Employee, Leave.employee_id == Employee.id)
        .outerjoin(Department, Employee.department_id == Department.id)
        .join(LeaveType, Leave.leave_type_id == LeaveType.id)
    )
    if status:
        query = query.filter(Leave.status == status)
    if department_id is not None:
        query = query.filter(Employee.department_id == department_id)
    if employee_id is not None:
        query = query.filter(Employee.id == employee_id)
    if leave_type_id is not None:
        query = query.filter(Leave.leave_type_id == leave_type_id)
    if from_date is not None:
        query = query.filter(Leave.to_date >= from_date)
    if to_date is not None:
        query = query.filter(Leave.from_date <= to_date)
    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            (Employee.full_name.ilike(term))
            | (Employee.employee_id.ilike(term))
            | (Employee.email.ilike(term))
            | (Leave.reason.ilike(term))
        )

    rows = query.order_by(Leave.applied_date.desc(), Leave.id.desc()).all()
    return [
        _leave_payload(leave, employee, department, leave_type)
        for leave, employee, department, leave_type in rows
    ]


def get_leave_statistics(db):
    rows = (
        db.query(Leave.status, func.count(Leave.id))
        .group_by(Leave.status)
        .all()
    )
    counts = {status: count for status, count in rows}
    return {
        "totalRequests": sum(counts.values()),
        "pending": counts.get("Pending", 0),
        "approved": counts.get("Approved", 0),
        "rejected": counts.get("Rejected", 0),
        "cancelled": counts.get("Cancelled", 0),
    }


def _used_leave_days(db, employee_id, leave_type_id, year):
    year_start = date(year, 1, 1)
    year_end = date(year, 12, 31)
    leaves = (
        db.query(Leave)
        .filter(
            Leave.employee_id == employee_id,
            Leave.leave_type_id == leave_type_id,
            Leave.status.in_(["Pending", "Approved"]),
            Leave.from_date <= year_end,
            Leave.to_date >= year_start,
        )
        .all()
    )
    return sum(calculate_leave_days_for_year(leave, year) for leave in leaves)


def list_employee_leave_balances(db, year=None):
    selected_year = year or date.today().year
    employees = (
        db.query(Employee, Department.department_name)
        .outerjoin(Department, Employee.department_id == Department.id)
        .filter(Employee.is_active.is_(True))
        .order_by(Employee.full_name.asc())
        .all()
    )
    leave_types = (
        db.query(LeaveType)
        .filter(LeaveType.enabled.is_(True))
        .order_by(LeaveType.name.asc())
        .all()
    )
    result = []
    for employee, department in employees:
        balance = {}
        for leave_type in leave_types:
            limit = (
                float(leave_type.annual_limit)
                if leave_type.annual_limit is not None
                else None
            )
            used = _used_leave_days(db, employee.id, leave_type.id, selected_year)
            balance[leave_type.name] = {
                "annualLimit": limit,
                "usedDays": used,
                "remainingDays": None if limit is None else max(limit - used, 0),
            }
        result.append({
            "employeeId": employee.employee_id,
            "employeeName": employee.full_name,
            "department": department,
            "year": selected_year,
            "leaveBalance": balance,
        })
    return result


def _validate_balance(db, leave):
    leave_type = db.query(LeaveType).filter(LeaveType.id == leave.leave_type_id).first()
    if leave_type is None:
        raise HTTPException(status_code=409, detail="The leave type no longer exists.")
    if leave_type.annual_limit is None:
        return

    first_year = leave.from_date.year
    last_year = leave.to_date.year
    limit = float(leave_type.annual_limit)
    for year in range(first_year, last_year + 1):
        used_days = _used_leave_days(db, leave.employee_id, leave.leave_type_id, year)
        if used_days > limit:
            raise HTTPException(
                status_code=409,
                detail=f"Insufficient {leave_type.name} leave balance for {year}.",
            )


def review_leave_request(db, leave_id, payload: AdminLeaveReview, admin: Admin):
    leave = db.query(Leave).filter(Leave.id == leave_id).with_for_update().first()
    if leave is None:
        raise HTTPException(status_code=404, detail="Leave request not found.")
    if leave.status != "Pending":
        raise HTTPException(
            status_code=409,
            detail=f"Only pending requests can be reviewed; current status is {leave.status}.",
        )
    if payload.status == "Rejected" and not payload.remarks:
        raise HTTPException(
            status_code=422,
            detail="Rejection remarks are required.",
        )

    employee = (
        db.query(Employee)
        .filter(Employee.id == leave.employee_id)
        .with_for_update()
        .first()
    )
    if employee is None:
        raise HTTPException(status_code=404, detail="Employee not found.")
    if payload.status == "Approved":
        _validate_balance(db, leave)

    try:
        leave.status = payload.status
        leave.admin_remarks = payload.remarks or ""
        leave.reviewed_by = admin.id
        leave.reviewed_date = datetime.now()
        leave_type = (
            db.query(LeaveType)
            .filter(LeaveType.id == leave.leave_type_id)
            .first()
        )
        create_event_notifications(
            db,
            recipient_ids=[employee.id],
            recipient_role="employee",
            notification_type="leave_status",
            title=f"Leave request {payload.status.lower()}",
            message=(
                f"Your {leave_type.name if leave_type else 'leave'} request "
                f"#{leave.id} was {payload.status.lower()}."
                + (
                    f" Admin remarks: {leave.admin_remarks}"
                    if leave.admin_remarks
                    else ""
                )
            ),
            setting_key="leave_status",
        )
        db.commit()
        db.refresh(leave)
    except Exception:
        db.rollback()
        raise

    employee, department = (
        db.query(Employee, Department.department_name)
        .outerjoin(Department, Employee.department_id == Department.id)
        .filter(Employee.id == leave.employee_id)
        .first()
    )
    leave_type = db.query(LeaveType).filter(LeaveType.id == leave.leave_type_id).first()
    return _leave_payload(leave, employee, department, leave_type)


def get_leave_settings(db):
    settings = db.query(LeaveSetting).filter(LeaveSetting.id == 1).first()
    if settings is None:
        raise HTTPException(status_code=404, detail="Leave settings are not configured.")
    leave_types = db.query(LeaveType).order_by(LeaveType.id.asc()).all()
    return {
        "maxConsecutiveDays": settings.max_consecutive_days,
        "advanceNoticeDays": settings.advance_notice_days,
        "allowHalfDay": settings.allow_half_day,
        "requireReason": settings.require_reason,
        "leaveTypes": [
            {
                "id": leave_type.id,
                "name": leave_type.name,
                "annualLimit": (
                    float(leave_type.annual_limit)
                    if leave_type.annual_limit is not None
                    else None
                ),
                "paid": leave_type.paid,
                "enabled": leave_type.enabled,
            }
            for leave_type in leave_types
        ],
    }


def update_leave_settings(db, payload: AdminLeaveSettings):
    settings = (
        db.query(LeaveSetting)
        .filter(LeaveSetting.id == 1)
        .with_for_update()
        .first()
    )
    leave_types = db.query(LeaveType).with_for_update().all()
    existing_ids = {leave_type.id for leave_type in leave_types}
    provided_ids = {item.id for item in payload.leave_types}
    if existing_ids != provided_ids:
        raise HTTPException(
            status_code=422,
            detail="Leave type IDs must match the existing configured leave types.",
        )

    try:
        if settings is None:
            settings = LeaveSetting(id=1)
            db.add(settings)
        settings.max_consecutive_days = payload.max_consecutive_days
        settings.advance_notice_days = payload.advance_notice_days
        settings.allow_half_day = payload.allow_half_day
        settings.require_reason = payload.require_reason
        types_by_id = {leave_type.id: leave_type for leave_type in leave_types}
        for item in payload.leave_types:
            leave_type = types_by_id[item.id]
            leave_type.name = item.name.strip()
            leave_type.annual_limit = item.annual_limit
            leave_type.paid = item.paid
            leave_type.enabled = item.enabled
        db.commit()
    except Exception:
        db.rollback()
        raise
    return get_leave_settings(db)
