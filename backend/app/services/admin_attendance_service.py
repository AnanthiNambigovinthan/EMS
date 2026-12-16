import calendar
from datetime import date, datetime, timedelta

from fastapi import HTTPException

from app.models.attendance import Attendance
from app.models.attendance_setting import AttendanceSetting
from app.models.department import Department
from app.models.employee import Employee
from app.models.leave import Leave
from app.schemas.admin_attendance_schema import AdminAttendanceSettings
from app.services.attendance_policy import (
    get_attendance_settings as load_attendance_settings,
    required_working_minutes,
)


MAX_ATTENDANCE_RANGE_DAYS = 366


def _working_hours(record, now):
    if record.logout_time is not None:
        if record.worked_hours is not None:
            return max(0.0, float(record.worked_hours))
        return max(
            0.0,
            (record.logout_time - record.login_time).total_seconds() / 3600,
        )
    if record.login_time.date() == now.date():
        return max(0.0, (now - record.login_time).total_seconds() / 3600)
    return max(0.0, float(record.worked_hours or 0))


def _classify_record(attendance_date, record, on_leave, settings, now):
    if on_leave:
        return "On Leave", [], False, None
    day_name = attendance_date.strftime("%A")
    if day_name not in settings["working_days"]:
        return "Not Scheduled", [], False, None
    if record is None:
        if attendance_date > now.date():
            return "Upcoming", [], False, None
        if attendance_date == now.date() and now.time() < settings["end_time"]:
            return "Not Marked", [], False, None
        return "Absent", [], False, None

    worked_hours = _working_hours(record, now)
    late_threshold = (
        datetime.combine(attendance_date, settings["start_time"])
        + timedelta(minutes=settings["grace_period"])
    )
    is_late = record.login_time > late_threshold
    if record.logout_time is None and attendance_date < now.date():
        return "Incomplete", [], False, worked_hours

    required_hours = required_working_minutes(settings) / 60
    is_working = record.logout_time is None and attendance_date == now.date()

    if is_working and now.time() >= settings["end_time"]:
        return "Incomplete", ["Late"] if is_late else [], True, worked_hours
    if is_working and worked_hours < required_hours:
        return ("Late" if is_late else "Present"), [], True, worked_hours
    if worked_hours < required_hours * 0.5:
        return "Incomplete", ["Late"] if is_late else [], False, worked_hours
    if worked_hours < required_hours:
        return "Half Day", ["Late"] if is_late else [], False, worked_hours
    return ("Late" if is_late else "Present"), [], is_working, worked_hours


def _load_employees(
    db,
    employee_id=None,
    active_only=True,
    employee_ids=None,
):
    query = (
        db.query(Employee, Department.department_name)
        .outerjoin(Department, Employee.department_id == Department.id)
    )
    if active_only:
        query = query.filter(Employee.is_active.is_(True))
    if employee_id is not None:
        query = query.filter(Employee.id == employee_id)
    if employee_ids is not None:
        query = query.filter(Employee.id.in_(employee_ids))
    return query.order_by(Employee.full_name.asc()).all()


def _load_records(db, employee_ids, from_date, to_date):
    if not employee_ids:
        return {}, {}
    attendance = (
        db.query(Attendance)
        .filter(
            Attendance.employee_id.in_(employee_ids),
            Attendance.attendance_date >= from_date,
            Attendance.attendance_date <= to_date,
        )
        .all()
    )
    attendance_by_day = {
        (record.employee_id, record.attendance_date): record
        for record in attendance
    }
    leave_rows = (
        db.query(Leave.employee_id, Leave.from_date, Leave.to_date)
        .filter(
            Leave.employee_id.in_(employee_ids),
            Leave.status == "Approved",
            Leave.from_date <= to_date,
            Leave.to_date >= from_date,
        )
        .all()
    )
    leave_days = {}
    for employee_id, leave_from, leave_to in leave_rows:
        current = max(from_date, leave_from)
        last = min(to_date, leave_to)
        while current <= last:
            leave_days.setdefault((employee_id, current), True)
            current += timedelta(days=1)
    return attendance_by_day, leave_days


def _attendance_record(employee, department, attendance_date, record, on_leave, settings, now):
    status, additional, is_working, worked_hours = _classify_record(
        attendance_date,
        record,
        on_leave,
        settings,
        now,
    )
    return {
        "employeeId": employee.id,
        "employeeCode": employee.employee_id,
        "employeeName": employee.full_name,
        "departmentId": employee.department_id,
        "department": department,
        "date": attendance_date,
        "loginTime": record.login_time if record else None,
        "logoutTime": record.logout_time if record else None,
        "workedHours": worked_hours,
        "status": status,
        "additionalStatuses": additional,
        "isWorking": is_working,
    }


def _build_records(
    db,
    from_date,
    to_date,
    employee_id=None,
    active_only=True,
    now=None,
    employee_ids=None,
):
    if (to_date - from_date).days + 1 > MAX_ATTENDANCE_RANGE_DAYS:
        raise HTTPException(status_code=422, detail="Attendance range cannot exceed 366 days.")
    if from_date > to_date:
        raise HTTPException(status_code=422, detail="Start date must be on or before end date.")

    employees = _load_employees(
        db,
        employee_id,
        active_only,
        employee_ids,
    )
    employee_ids = [employee.id for employee, _ in employees]
    attendance_by_day, leave_days = _load_records(db, employee_ids, from_date, to_date)
    settings = load_attendance_settings(db)
    current_time = now or datetime.now()
    result = []
    current_date = from_date
    while current_date <= to_date:
        for employee, department in employees:
            record = attendance_by_day.get((employee.id, current_date))
            result.append(
                _attendance_record(
                    employee,
                    department,
                    current_date,
                    record,
                    leave_days.get((employee.id, current_date), False),
                    settings,
                    current_time,
                )
            )
        current_date += timedelta(days=1)
    return result


def _apply_filters(records, department_id=None, status=None, search=None):
    filtered = records
    if department_id is not None:
        filtered = [item for item in filtered if item["departmentId"] == department_id]
    if search:
        term = search.casefold().strip()
        filtered = [
            item for item in filtered
            if term in item["employeeName"].casefold()
            or term in item["employeeCode"].casefold()
        ]
    if status:
        filtered = [
            item for item in filtered
            if item["status"] == status or status in item["additionalStatuses"]
        ]
    return filtered


def _statistics(records):
    return {
        "totalEmployees": len(records),
        "present": sum(item["status"] == "Present" for item in records),
        "absent": sum(item["status"] == "Absent" for item in records),
        "late": sum(
            item["status"] == "Late" or "Late" in item["additionalStatuses"]
            for item in records
        ),
        "halfDay": sum(item["status"] == "Half Day" for item in records),
        "onLeave": sum(item["status"] == "On Leave" for item in records),
        "notMarked": sum(item["status"] == "Not Marked" for item in records),
        "incomplete": sum(item["status"] == "Incomplete" for item in records),
        "notScheduled": sum(item["status"] in {"Not Scheduled", "Upcoming"} for item in records),
        "currentlyWorking": sum(item["isWorking"] for item in records),
    }


def list_daily_attendance(
    db,
    attendance_date=None,
    department_id=None,
    status=None,
    search=None,
):
    selected_date = attendance_date or date.today()
    records = _build_records(db, selected_date, selected_date)
    filtered = _apply_filters(records, department_id, status, search)
    return {
        "date": selected_date,
        "records": filtered,
        "statistics": _statistics(filtered),
    }


def get_employee_history(db, employee_id, from_date, to_date):
    employee_rows = _load_employees(db, employee_id, active_only=False)
    if not employee_rows:
        raise HTTPException(status_code=404, detail="Employee not found.")
    records = _build_records(
        db,
        from_date,
        to_date,
        employee_id=employee_id,
        active_only=False,
    )
    employee, department = employee_rows[0]
    return {
        "employeeId": employee.id,
        "employeeCode": employee.employee_id,
        "employeeName": employee.full_name,
        "department": department,
        "fromDate": from_date,
        "toDate": to_date,
        "records": records,
    }


def get_monthly_summary(db, employee_id, year, month):
    if month < 1 or month > 12:
        raise HTTPException(status_code=422, detail="Month must be between 1 and 12.")
    from_date = date(year, month, 1)
    to_date = date(year, month, calendar.monthrange(year, month)[1])
    history = get_employee_history(db, employee_id, from_date, to_date)
    records = history["records"]
    stats = _statistics(records)
    return {
        "employeeId": history["employeeId"],
        "employeeCode": history["employeeCode"],
        "employeeName": history["employeeName"],
        "department": history["department"],
        "year": year,
        "month": month,
        "totalWorkingDays": sum(
            item["status"] not in {"Not Scheduled", "Upcoming"}
            for item in records
        ),
        "present": stats["present"],
        "absent": stats["absent"],
        "late": stats["late"],
        "halfDay": stats["halfDay"],
        "onLeave": stats["onLeave"],
        "incomplete": stats["incomplete"],
        "notMarked": stats["notMarked"],
        "workedHours": round(sum(item["workedHours"] or 0 for item in records), 2),
        "records": records,
    }


def get_attendance_settings(db):
    settings = load_attendance_settings(db)
    return {
        "startTime": settings["start_time"],
        "endTime": settings["end_time"],
        "breakDuration": settings["break_duration"],
        "gracePeriod": settings["grace_period"],
        "workingDays": settings["working_days"],
    }


def update_attendance_settings(db, payload: AdminAttendanceSettings):
    setting = db.query(AttendanceSetting).filter(AttendanceSetting.id == 1).with_for_update().first()
    values = payload.model_dump(by_alias=False)
    try:
        if setting is None:
            setting = AttendanceSetting(id=1, **values)
            db.add(setting)
        else:
            for key, value in values.items():
                setattr(setting, key, value)
        db.commit()
        db.refresh(setting)
    except Exception:
        db.rollback()
        raise
    return get_attendance_settings(db)
