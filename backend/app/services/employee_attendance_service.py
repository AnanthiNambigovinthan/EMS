
from datetime import datetime, date
from calendar import monthrange
from decimal import Decimal

from sqlalchemy.orm import Session

from app.models.attendance import Attendance
from app.models.employee import Employee
from app.services.attendance_policy import (
    get_attendance_settings,
    required_working_minutes,
)


def get_employee(db: Session, employee_email: str):
    employee = db.query(Employee).filter(
        Employee.email == employee_email
    ).first()

    if not employee:
        raise ValueError("Employee not found!")

    return employee


def format_attendance(record, employee_email: str):
    today = date.today()

    if record.logout_time is None and record.attendance_date == today:
        display_status = "In Progress"
    elif record.logout_time is None and record.attendance_date < today:
        display_status = "Incomplete"
    else:
        display_status = record.status

    return {
        "employeeEmail": employee_email,
        "date": record.attendance_date,
        "loginTime": record.login_time,
        "logoutTime": record.logout_time,
        "workedHours": (
            float(record.worked_hours)
            if record.worked_hours is not None
            else None
        ),
        "status": display_status
    }


# 1. CHECK IN

def check_in(db: Session, employee_email: str):
    try:
        employee = get_employee(db, employee_email)
        today = date.today()

        # Mark previous unfinished sessions as Incomplete.
        old_sessions = db.query(Attendance).filter(
            Attendance.employee_id == employee.id,
            Attendance.attendance_date < today,
            Attendance.logout_time.is_(None)
        ).all()

        for session in old_sessions:
            session.status = "Incomplete"

        db.flush()

        # Check for existing attendance today.
        existing_record = db.query(Attendance).filter(
            Attendance.employee_id == employee.id,
            Attendance.attendance_date == today
        ).first()

        if existing_record:
            if existing_record.logout_time is None:
                raise ValueError("You have already checked in!")

            raise ValueError("Attendance is already completed for today!")

        record = Attendance(
            employee_id=employee.id,
            attendance_date=today,
            login_time=datetime.now(),
            logout_time=None,
            worked_hours=None,
            status="Incomplete"
        )

        db.add(record)
        db.commit()
        db.refresh(record)

        return format_attendance(record, employee_email)

    except Exception:
        db.rollback()
        raise


# 2. CHECK OUT

def check_out(db: Session, employee_email: str):
    try:
        employee = get_employee(db, employee_email)
        today = date.today()

        active_session = db.query(Attendance).filter(
            Attendance.employee_id == employee.id,
            Attendance.attendance_date == today,
            Attendance.logout_time.is_(None)
        ).first()

        if not active_session:
            old_sessions = db.query(Attendance).filter(
                Attendance.employee_id == employee.id,
                Attendance.attendance_date < today,
                Attendance.logout_time.is_(None)
            ).all()

            for session in old_sessions:
                session.status = "Incomplete"

            if old_sessions:
                db.commit()

            raise ValueError("Please check in before checking out!")

        logout_time = datetime.now()

        worked_hours = (
            logout_time - active_session.login_time
        ).total_seconds() / 3600

        active_session.logout_time = logout_time
        active_session.worked_hours = Decimal(
            str(round(worked_hours, 2))
        )

        settings = get_attendance_settings(db)
        required_hours = required_working_minutes(settings) / 60
        active_session.status = (
            "Present" if worked_hours >= required_hours else "Incomplete"
        )

        db.commit()
        db.refresh(active_session)

        return format_attendance(active_session, employee_email)

    except Exception:
        db.rollback()
        raise


# 3. GET ATTENDANCE BY DATE

def get_attendance_by_date(
    db: Session,
    employee_email: str,
    attendance_date: date
):
    employee = get_employee(db, employee_email)

    records = db.query(Attendance).filter(
        Attendance.employee_id == employee.id,
        Attendance.attendance_date == attendance_date
    ).all()

    return [
        format_attendance(record, employee_email)
        for record in records
    ]


# 4. GET MONTHLY SUMMARY

def get_monthly_summary(
    db: Session,
    employee_email: str,
    year: int,
    month: int
):
    if year < 1 or month < 1 or month > 12:
        raise ValueError("Please provide a valid year and month")

    employee = get_employee(db, employee_email)

    first_day = date(year, month, 1)
    last_day = date(year, month, monthrange(year, month)[1])

    records = db.query(Attendance).filter(
        Attendance.employee_id == employee.id,
        Attendance.attendance_date >= first_day,
        Attendance.attendance_date <= last_day
    ).order_by(
        Attendance.attendance_date.asc()
    ).all()

    formatted_records = [
        format_attendance(record, employee_email)
        for record in records
    ]

    present_days = sum(
        record["status"] == "Present"
        for record in formatted_records
    )

    incomplete_days = sum(
        record["status"] == "Incomplete"
        for record in formatted_records
    )

    in_progress_days = sum(
        record["status"] == "In Progress"
        for record in formatted_records
    )

    return {
        "employeeEmail": employee_email,
        "year": year,
        "month": month,
        "totalDaysInMonth": monthrange(year, month)[1],
        "totalMarkedDays": len(records),
        "presentDays": present_days,
        "incompleteDays": incomplete_days,
        "inProgressDays": in_progress_days,
        "records": formatted_records
    }


# 5. GET MONTHLY CALENDAR

def get_monthly_calendar(
    db: Session,
    employee_email: str,
    year: int,
    month: int
):
    if year < 1 or month < 1 or month > 12:
        raise ValueError("Please provide a valid year and month")

    employee = get_employee(db, employee_email)

    total_days = monthrange(year, month)[1]
    today = date.today()

    first_day = date(year, month, 1)
    last_day = date(year, month, total_days)

    records = db.query(Attendance).filter(
        Attendance.employee_id == employee.id,
        Attendance.attendance_date >= first_day,
        Attendance.attendance_date <= last_day
    ).all()

    records_by_date = {
        record.attendance_date: record
        for record in records
    }

    calendar_days = []

    for day in range(1, total_days + 1):
        current_date = date(year, month, day)
        record = records_by_date.get(current_date)

        if record:
            formatted = format_attendance(
                record,
                employee_email
            )

            calendar_days.append({
                "date": current_date,
                "status": formatted["status"],
                "loginTime": formatted["loginTime"],
                "logoutTime": formatted["logoutTime"],
                "workedHours": formatted["workedHours"]
            })
        else:
            status = (
                "Upcoming"
                if current_date > today
                else "Not Marked"
            )

            calendar_days.append({
                "date": current_date,
                "status": status,
                "loginTime": None,
                "logoutTime": None,
                "workedHours": None
            })

    return {
        "employeeEmail": employee_email,
        "year": year,
        "month": month,
        "totalDays": total_days,
        "calendar": calendar_days
    }
