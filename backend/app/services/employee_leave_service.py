
from datetime import date, datetime, timedelta

from sqlalchemy.orm import Session

from app.models.employee import Employee
from app.models.leave import Leave
from app.models.leave_balance import LeaveBalance
from app.models.leave_type import LeaveType


def calculate_working_days(start_date: date, end_date: date) -> int:
    """Count weekdays, excluding Saturdays and Sundays."""
    total_days = 0
    current_date = start_date

    while current_date <= end_date:
        if current_date.weekday() < 5:
            total_days += 1
        current_date += timedelta(days=1)

    return total_days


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
            start = max(leave.from_date, year_start)
            end = min(leave.to_date, year_end)

            if start <= end:
                used_days += calculate_working_days(start, end)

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
    reason: str
):
    """Save a new employee leave request in MySQL."""

    if start_date < date.today():
        raise ValueError("Leave start date cannot be in the past!")

    if end_date < start_date:
        raise ValueError("End date cannot be before start date!")

    if not reason or len(reason.strip()) < 5:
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

    total_days = calculate_working_days(start_date, end_date)

    if total_days == 0:
        raise ValueError("Leave must include at least one working day!")

    annual_limit = selected_type.annual_limit

    if annual_limit is not None:
        for year in range(start_date.year, end_date.year + 1):
            requested_start = max(start_date, date(year, 1, 1))
            requested_end = min(end_date, date(year, 12, 31))

            requested_days = calculate_working_days(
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
        reason=reason.strip(),
        status="Pending"
    )

    db.add(new_leave)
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
