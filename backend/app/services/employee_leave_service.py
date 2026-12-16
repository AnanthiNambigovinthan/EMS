
from datetime import date, timedelta

from sqlalchemy.orm import Session

from app.models.employee import Employee
from app.models.leave import Leave
from app.models.leave_balance import LeaveBalance
from app.models.leave_setting import LeaveSetting
from app.models.leave_type import LeaveType
from app.services.notification_service import create_event_notifications


def calculate_working_days(start_date: date, end_date: date) -> int:
    """Count weekdays, excluding Saturdays and Sundays."""
    total_days = 0
    current_date = start_date

    while current_date <= end_date:
        if current_date.weekday() < 5:
            total_days += 1
        current_date += timedelta(days=1)

    return total_days


def calculate_leave_days_for_year(leave: Leave, year: int) -> float:
    year_start = date(year, 1, 1)
    year_end = date(year, 12, 31)
    start = max(leave.from_date, year_start)
    end = min(leave.to_date, year_end)
    if start > end:
        return 0
    if float(leave.total_days) == 0.5 and leave.from_date == leave.to_date:
        return 0.5
    return calculate_working_days(start, end)


def ensure_employee_balances(
    db: Session,
    employee: Employee,
    year: int
):
    """Create missing annual balance records for enabled leave types."""

    leave_types = (
        db.query(LeaveType)
        .filter(LeaveType.enabled == True)
        .all()
    )

    for leave_type in leave_types:
        existing_balance = (
            db.query(LeaveBalance)
            .filter(
                LeaveBalance.employee_id == employee.id,
                LeaveBalance.leave_type_id == leave_type.id,
                LeaveBalance.year == year
            )
            .first()
        )

        if not existing_balance:
            balance = LeaveBalance(
                employee_id=employee.id,
                leave_type_id=leave_type.id,
                year=year,
                allocated_days=leave_type.annual_limit,
                used_days=0
            )
            db.add(balance)

    db.commit()


def get_leave_balance(
    db: Session,
    employee: Employee,
    year: int
):
    """Return the employee's leave balance from MySQL."""

    ensure_employee_balances(db, employee, year)

    leave_types = (
        db.query(LeaveType)
        .filter(LeaveType.enabled == True)
        .all()
    )

    year_start = date(year, 1, 1)
    year_end = date(year, 12, 31)

    balance = {}

    for leave_type in leave_types:
        allocated_days = leave_type.annual_limit
        used_days = 0

        leaves = (
            db.query(Leave)
            .filter(
                Leave.employee_id == employee.id,
                Leave.leave_type_id == leave_type.id,
                Leave.status.in_(["Pending", "Approved"]),
                Leave.from_date <= year_end,
                Leave.to_date >= year_start
            )
            .all()
        )

        for leave in leaves:
            used_days += calculate_leave_days_for_year(leave, year)

        limit = (
            float(allocated_days)
            if allocated_days is not None
            else None
        )

        remaining_days = (
            None
            if limit is None
            else max(limit - used_days, 0)
        )

        balance[leave_type.name] = {
            "annualLimit": limit,
            "usedDays": used_days,
            "remainingDays": remaining_days
        }

    return {
        "employeeId": employee.employee_id,
        "year": year,
        "leaveBalance": balance
    }


def format_leave_response(db: Session, leave: Leave):
    """Convert the database record into the existing frontend format."""

    employee = (
        db.query(Employee)
        .filter(Employee.id == leave.employee_id)
        .first()
    )

    leave_type = (
        db.query(LeaveType)
        .filter(LeaveType.id == leave.leave_type_id)
        .first()
    )

    return {
        "id": str(leave.id),
        "employeeId": employee.employee_id,
        "employeeEmail": employee.email,
        "employeeName": employee.full_name,
        "leaveType": leave_type.name,
        "fromDate": leave.from_date,
        "toDate": leave.to_date,
        "totalDays": float(leave.total_days),
        "reason": leave.reason,
        "status": leave.status,
        "appliedDate": leave.applied_date,
        "adminRemarks": leave.admin_remarks or "",
        "reviewedDate": leave.reviewed_date
    }


def apply_leave(
    db: Session,
    employee: Employee,
    leave_type: str,
    start_date: date,
    end_date: date,
    reason: str,
    half_day: bool = False,
):
    """Save a new employee leave request in MySQL."""

    if end_date < start_date:
        raise ValueError("End date cannot be before start date!")

    settings = db.query(LeaveSetting).filter(LeaveSetting.id == 1).first()
    max_consecutive_days = settings.max_consecutive_days if settings else 15
    advance_notice_days = settings.advance_notice_days if settings else 2
    require_reason = settings.require_reason if settings else True
    allow_half_day = settings.allow_half_day if settings else True

    if start_date < date.today() + timedelta(days=advance_notice_days):
        raise ValueError(
            f"Leave must be requested at least {advance_notice_days} day(s) in advance."
        )

    if (end_date - start_date).days + 1 > max_consecutive_days:
        raise ValueError(
            f"Leave requests cannot exceed {max_consecutive_days} consecutive days."
        )

    if half_day:
        if not allow_half_day:
            raise ValueError("Half-day leave is not allowed by the current policy.")
        if start_date != end_date:
            raise ValueError("Half-day leave must be requested for a single date.")
        if start_date.weekday() >= 5:
            raise ValueError("Half-day leave must be on a working day.")

    normalized_reason = (reason or "").strip()
    if require_reason and len(normalized_reason) < 5:
        raise ValueError("Reason must contain at least 5 characters!")

    selected_type = (
        db.query(LeaveType)
        .filter(
            LeaveType.name == leave_type,
            LeaveType.enabled == True
        )
        .first()
    )

    if not selected_type:
        raise ValueError("Invalid or disabled leave type!")

    overlapping_leave = (
        db.query(Leave)
        .filter(
            Leave.employee_id == employee.id,
            Leave.status.in_(["Pending", "Approved"]),
            Leave.from_date <= end_date,
            Leave.to_date >= start_date
        )
        .first()
    )

    if overlapping_leave:
        raise ValueError(
            "You already have a leave request for these dates!"
        )

    total_days = (
        0.5 if half_day else calculate_working_days(start_date, end_date)
    )

    if total_days == 0:
        raise ValueError("Leave must include at least one working day!")

    annual_limit = selected_type.annual_limit

    if annual_limit is not None:
        for year in range(start_date.year, end_date.year + 1):
            requested_start = max(start_date, date(year, 1, 1))
            requested_end = min(end_date, date(year, 12, 31))

            requested_days = 0.5 if half_day else calculate_working_days(
                requested_start,
                requested_end
            )

            balance = get_leave_balance(db, employee, year)

            remaining_days = balance["leaveBalance"][leave_type][
                "remainingDays"
            ]

            if requested_days > remaining_days:
                raise ValueError(
                    f"Insufficient {leave_type} balance for {year}. "
                    f"Only {remaining_days} day(s) remaining."
                )

    new_leave = Leave(
        employee_id=employee.id,
        leave_type_id=selected_type.id,
        from_date=start_date,
        to_date=end_date,
        total_days=total_days,
        reason=normalized_reason,
        status="Pending"
    )

    db.add(new_leave)
    db.flush()
    create_event_notifications(
        db,
        recipient_ids=[None],
        recipient_role="admin",
        notification_type="leave_request_submitted",
        title="New leave request",
        message=(
            f"{employee.full_name} ({employee.employee_id}) requested "
            f"{leave_type} leave from {start_date.isoformat()} to "
            f"{end_date.isoformat()} (request #{new_leave.id})."
        ),
        setting_key="new_leave_request",
    )
    db.commit()
    db.refresh(new_leave)

    return format_leave_response(db, new_leave)


def get_employee_leaves(db: Session, employee: Employee):
    """Get only the logged-in employee's leave requests."""

    leaves = (
        db.query(Leave)
        .filter(Leave.employee_id == employee.id)
        .order_by(Leave.applied_date.desc())
        .all()
    )

    return [
        format_leave_response(db, leave)
        for leave in leaves
    ]


def cancel_leave(
    db: Session,
    leave_id: str,
    employee: Employee
):
    """Cancel only the logged-in employee's pending leave request."""

    try:
        numeric_leave_id = int(leave_id)
    except (TypeError, ValueError):
        raise ValueError("Invalid leave request ID!")

    leave = (
        db.query(Leave)
        .filter(
            Leave.id == numeric_leave_id,
            Leave.employee_id == employee.id
        )
        .first()
    )

    if not leave:
        raise ValueError("Leave request not found!")

    if leave.status != "Pending":
        raise ValueError("Only pending leave requests can be cancelled!")

    leave.status = "Cancelled"

    db.commit()
    db.refresh(leave)

    return format_leave_response(db, leave)
