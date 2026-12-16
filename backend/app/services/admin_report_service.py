import calendar
from collections import Counter, defaultdict
from datetime import date, datetime, time

from fastapi import HTTPException
from sqlalchemy import or_

from app.models.department import Department
from app.models.employee import Employee
from app.models.leave import Leave
from app.models.leave_type import LeaveType
from app.models.project import Project
from app.models.project_member import ProjectMember
from app.models.task import Task
from app.models.task_history import TaskHistory
from app.models.task_member import TaskMember
from app.schemas.admin_report_schema import ReportType
from app.services import admin_attendance_service, admin_performance_service
from app.services.employee_leave_service import calculate_leave_days_for_year


ATTENDANCE_NOTE = (
    "Attendance percentages are provisional until a holiday calendar is "
    "supported. They reuse the Phase 5 formula: (Present + Late + "
    "0.5 × Half Day) / (Present + Late + Half Day + Absent); approved "
    "leave, non-working days, incomplete days, and not-marked days are "
    "excluded from that denominator."
)
DATE_RANGE_NOTE = (
    "Date ranges are inclusive and limited to 366 days. A month/year filter "
    "selects its full calendar period; without a date filter, the report uses "
    "the current month through today."
)
TASK_NOTE = (
    "Task date ranges use task deadline dates. Status is reconstructed at "
    "the selected end date, clipped to today, from task history; when usable "
    "history is unavailable, the current task status is used. Soft-deleted "
    "tasks are excluded. Shared tasks count once in organization/project "
    "totals and once per assigned employee in employee-wise rows. Completion "
    "percentage is completed tasks divided by total tasks; monthly rows group "
    "by deadline month and use status as of the selected report end date."
)
PROJECT_NOTE = (
    "Project memberships are current snapshots because membership-removal "
    "history is not stored. Task participants are employees assigned to "
    "non-deleted project tasks due in the selected period, reconstructed as "
    "of its end date."
)
LEAVE_BALANCE_NOTE = (
    "Leave utilization follows existing EMS rules: pending and approved "
    "requests count as used; days are counted using the existing weekday and "
    "half-day calculation. Request reports include requests whose leave "
    "dates overlap the selected period."
)

_TASK_ASSIGNMENT_ACTIONS = {"Created", "Assigned", "Unassigned"}


def _column(key, label, data_type="string"):
    return {"key": key, "label": label, "data_type": data_type}


def _chart(title, pairs):
    return {
        "title": title,
        "items": [
            {"label": str(label), "value": value}
            for label, value in pairs
        ],
    }


def _page(rows, limit, offset):
    return rows[offset:offset + limit], len(rows)


def _average(values):
    available = [value for value in values if value is not None]
    return round(sum(available) / len(available), 2) if available else None


def _finish(
    report_type,
    title,
    from_date,
    to_date,
    summary,
    columns,
    rows,
    charts,
    notes,
    limit,
    offset,
):
    page_rows, total_count = _page(rows, limit, offset)
    return {
        "report_type": report_type,
        "title": title,
        "generated_at": datetime.now(),
        "from_date": from_date,
        "to_date": to_date,
        "summary": summary,
        "columns": columns,
        "rows": page_rows,
        "charts": charts,
        "notes": [DATE_RANGE_NOTE, *notes],
        "total_count": total_count,
        "limit": limit,
        "offset": offset,
    }


def resolve_date_range(
    from_date=None,
    to_date=None,
    month=None,
    year=None,
    today=None,
):
    current_date = today or date.today()
    if month is not None or year is not None:
        if from_date is not None or to_date is not None:
            raise HTTPException(
                status_code=422,
                detail="Use either a date range or month/year filters, not both.",
            )
        selected_year = year or current_date.year
        if month is not None:
            from_date = date(selected_year, month, 1)
            to_date = date(
                selected_year,
                month,
                calendar.monthrange(selected_year, month)[1],
            )
        else:
            from_date = date(selected_year, 1, 1)
            to_date = date(selected_year, 12, 31)
    elif from_date is None and to_date is None:
        from_date = current_date.replace(day=1)
        to_date = current_date
    elif from_date is None or to_date is None:
        raise HTTPException(
            status_code=422,
            detail="Both fromDate and toDate must be provided.",
        )

    if from_date > to_date:
        raise HTTPException(
            status_code=422,
            detail="Start date must be on or before end date.",
        )
    if (to_date - from_date).days + 1 > 366:
        raise HTTPException(
            status_code=422,
            detail="Report date range cannot exceed 366 days.",
        )
    return from_date, to_date


def _validate_ids(db, department_id, employee_id):
    if department_id is not None and not db.query(Department.id).filter(
        Department.id == department_id
    ).first():
        raise HTTPException(status_code=404, detail="Department not found.")
    if employee_id is not None and not db.query(Employee.id).filter(
        Employee.id == employee_id
    ).first():
        raise HTTPException(status_code=404, detail="Employee not found.")


def _employee_rows(
    db,
    department_id=None,
    employee_id=None,
    search=None,
    joining_from=None,
    joining_to=None,
    active_only=False,
):
    query = (
        db.query(Employee, Department.department_name)
        .outerjoin(Department, Department.id == Employee.department_id)
    )
    if active_only:
        query = query.filter(Employee.is_active.is_(True))
    if department_id is not None:
        query = query.filter(Employee.department_id == department_id)
    if employee_id is not None:
        query = query.filter(Employee.id == employee_id)
    if joining_from is not None:
        query = query.filter(Employee.joining_date >= joining_from)
    if joining_to is not None:
        query = query.filter(Employee.joining_date <= joining_to)
    if search:
        term = f"%{search.strip()}%"
        query = query.filter(or_(
            Employee.full_name.ilike(term),
            Employee.employee_id.ilike(term),
            Employee.designation.ilike(term),
        ))
    return query.order_by(Employee.full_name.asc(), Employee.id.asc()).all()


def _employee_report_row(employee, department):
    return {
        "employeeId": employee.employee_id,
        "employeeName": employee.full_name,
        "designation": employee.designation,
        "department": department or "Unassigned",
        "employmentType": employee.employment_type or "Unspecified",
        "joiningDate": employee.joining_date,
        "isActive": bool(employee.is_active),
    }


def _employee_report(
    db,
    report_type,
    from_date,
    to_date,
    department_id,
    employee_id,
    search,
    limit,
    offset,
):
    joining_from = from_date if report_type == "employee_joining" else None
    joining_to = to_date if report_type == "employee_joining" else None
    employees = _employee_rows(
        db,
        department_id=department_id,
        employee_id=employee_id,
        search=search,
        joining_from=joining_from,
        joining_to=joining_to,
    )
    rows = [_employee_report_row(employee, department) for employee, department in employees]
    by_department = Counter(item["department"] for item in rows)
    by_employment_type = Counter(item["employmentType"] for item in rows)
    active_count = sum(item["isActive"] for item in rows)
    summary = {
        "totalEmployees": len(rows),
        "activeEmployees": active_count,
        "inactiveEmployees": len(rows) - active_count,
    }

    if report_type == "employee_summary":
        columns = [
            _column("department", "Department"),
            _column("employeeCount", "Employees", "number"),
            _column("activeCount", "Active", "number"),
            _column("inactiveCount", "Inactive", "number"),
        ]
        department_counts = defaultdict(lambda: {"active": 0, "inactive": 0})
        for item in rows:
            key = item["department"]
            department_counts[key]["active" if item["isActive"] else "inactive"] += 1
        report_rows = [
            {
                "department": department,
                "employeeCount": counts["active"] + counts["inactive"],
                "activeCount": counts["active"],
                "inactiveCount": counts["inactive"],
            }
            for department, counts in sorted(department_counts.items())
        ]
        charts = [
            _chart("Employees by department", sorted(by_department.items())),
            _chart("Employees by employment type", sorted(by_employment_type.items())),
        ]
    else:
        columns = [
            _column("employeeId", "Employee ID"),
            _column("employeeName", "Employee Name"),
            _column("designation", "Designation"),
            _column("department", "Department"),
            _column("employmentType", "Employment Type"),
            _column("joiningDate", "Joining Date", "date"),
            _column("isActive", "Active", "boolean"),
        ]
        report_rows = rows
        charts = []
        if report_type == "employee_joining":
            summary["joinersInRange"] = len(rows)

    return _finish(
        report_type,
        {
            "employee_summary": "Employee Summary",
            "employee_joining": "Employee Joining Report",
            "employee_details": "Employee Details",
        }[report_type],
        from_date,
        to_date,
        summary,
        columns,
        report_rows,
        charts,
        [],
        limit,
        offset,
    )


def _attendance_status_counts(records):
    return {
        "present": sum(item["status"] == "Present" for item in records),
        "absent": sum(item["status"] == "Absent" for item in records),
        "late": sum(
            item["status"] == "Late"
            or "Late" in item["additionalStatuses"]
            for item in records
        ),
        "halfDay": sum(item["status"] == "Half Day" for item in records),
        "onLeave": sum(item["status"] == "On Leave" for item in records),
        "notMarked": sum(item["status"] == "Not Marked" for item in records),
        "incomplete": sum(item["status"] == "Incomplete" for item in records),
        "notScheduled": sum(item["status"] == "Not Scheduled" for item in records),
        "upcoming": sum(item["status"] == "Upcoming" for item in records),
    }


def _attendance_report(
    db,
    report_type,
    from_date,
    to_date,
    department_id,
    employee_id,
    search,
    limit,
    offset,
):
    employee_rows = _employee_rows(
        db,
        department_id=department_id,
        employee_id=employee_id,
        search=search,
        active_only=True,
    )
    employees_by_id = {
        employee.id: (employee, department)
        for employee, department in employee_rows
    }
    if employee_rows:
        records = admin_attendance_service._build_records(
            db,
            from_date,
            to_date,
            active_only=True,
            employee_ids=list(employees_by_id),
        )
    else:
        records = []

    records = [
        item for item in records
        if (
            employees_by_id[item["employeeId"]][0].joining_date is None
            or item["date"] >= employees_by_id[item["employeeId"]][0].joining_date
        )
    ]
    records_by_employee = defaultdict(list)
    for record in records:
        records_by_employee[record["employeeId"]].append(record)

    employee_summaries = {}
    for employee_id_value, (employee, department) in employees_by_id.items():
        employee_records = records_by_employee[employee_id_value]
        attendance_summary = admin_performance_service._summarize_attendance(
            employee,
            employee_records,
        )
        employee_summaries[employee_id_value] = {
            "employeeId": employee.employee_id,
            "employeeName": employee.full_name,
            "department": department or "Unassigned",
            "records": employee_records,
            "metrics": attendance_summary,
        }

    status_counts = _attendance_status_counts(records)
    total_hours = round(
        sum(float(item["workedHours"] or 0) for item in records),
        2,
    )
    percentages = [
        value["metrics"]["attendance_rate"]
        for value in employee_summaries.values()
        if value["metrics"]["attendance_rate"] is not None
    ]
    summary = {
        "employeeCount": len(employee_summaries),
        "recordCount": len(records),
        "totalWorkingHours": total_hours,
        "averageAttendancePercentage": (
            round(sum(percentages) / len(percentages), 2)
            if percentages
            else None
        ),
        **status_counts,
    }
    status_chart = [
        (label, status_counts[key])
        for key, label in [
            ("present", "Present"),
            ("absent", "Absent"),
            ("late", "Late"),
            ("halfDay", "Half Day"),
            ("onLeave", "On Leave"),
            ("notMarked", "Not Marked"),
        ]
    ]
    department_hours = defaultdict(float)
    for value in employee_summaries.values():
        department_hours[value["department"]] += value["metrics"]["total_working_hours"]
    charts = [
        _chart("Attendance statuses", status_chart),
        _chart("Working hours by department", sorted(department_hours.items())),
    ]
    notes = [ATTENDANCE_NOTE]

    if report_type == "attendance_daily":
        rows = [
            {
                "date": item["date"],
                "employeeId": item["employeeCode"],
                "employeeName": item["employeeName"],
                "department": item["department"] or "Unassigned",
                "checkIn": item["loginTime"],
                "checkOut": item["logoutTime"],
                "workingHours": item["workedHours"],
                "status": item["status"],
                "additionalStatuses": ", ".join(item["additionalStatuses"]),
            }
            for item in records
        ]
        columns = [
            _column("date", "Date", "date"),
            _column("employeeId", "Employee ID"),
            _column("employeeName", "Employee Name"),
            _column("department", "Department"),
            _column("checkIn", "Check In"),
            _column("checkOut", "Check Out"),
            _column("workingHours", "Working Hours", "number"),
            _column("status", "Status"),
            _column("additionalStatuses", "Additional Statuses"),
        ]
        title = "Daily Attendance Report"
    else:
        if report_type == "attendance_monthly":
            grouped = defaultdict(list)
            for item in records:
                grouped[(item["employeeId"], item["date"].year, item["date"].month)].append(item)
            rows = []
            for (employee_pk, selected_year, selected_month), group in sorted(
                grouped.items(),
                key=lambda pair: (
                    pair[0][1],
                    pair[0][2],
                    employee_summaries[pair[0][0]]["employeeName"].casefold(),
                ),
            ):
                employee_summary = employee_summaries[employee_pk]
                metrics = admin_performance_service._summarize_attendance(
                    employees_by_id[employee_pk][0],
                    group,
                )
                counts = _attendance_status_counts(group)
                rows.append({
                    "employeeId": employee_summary["employeeId"],
                    "employeeName": employee_summary["employeeName"],
                    "department": employee_summary["department"],
                    "year": selected_year,
                    "month": calendar.month_name[selected_month],
                    **counts,
                    "totalWorkingHours": metrics["total_working_hours"],
                    "attendancePercentage": metrics["attendance_rate"],
                })
            title = "Monthly Attendance Report"
        elif report_type == "attendance_employee":
            rows = []
            for employee_pk, employee_summary in employee_summaries.items():
                metrics = employee_summary["metrics"]
                rows.append({
                    "employeeId": employee_summary["employeeId"],
                    "employeeName": employee_summary["employeeName"],
                    "department": employee_summary["department"],
                    **_attendance_status_counts(employee_summary["records"]),
                    "totalWorkingHours": metrics["total_working_hours"],
                    "attendancePercentage": metrics["attendance_rate"],
                })
            rows.sort(key=lambda item: item["employeeName"].casefold())
            title = "Employee-wise Attendance Report"
        else:
            grouped = defaultdict(list)
            for employee_summary in employee_summaries.values():
                grouped[employee_summary["department"]].extend(
                    employee_summary["records"]
                )
            rows = []
            for department, group in sorted(grouped.items()):
                employee_rates = [
                    employee["metrics"]["attendance_rate"]
                    for employee in employee_summaries.values()
                    if employee["department"] == department
                    and employee["metrics"]["attendance_rate"] is not None
                ]
                rows.append({
                    "department": department,
                    "employeeCount": sum(
                        employee["department"] == department
                        for employee in employee_summaries.values()
                    ),
                    **_attendance_status_counts(group),
                    "totalWorkingHours": round(
                        sum(float(item["workedHours"] or 0) for item in group),
                        2,
                    ),
                    "attendancePercentage": (
                        round(sum(employee_rates) / len(employee_rates), 2)
                        if employee_rates
                        else None
                    ),
                })
            title = "Department-wise Attendance Report"

        columns = [
            _column("employeeId", "Employee ID"),
            _column("employeeName", "Employee Name"),
            _column("department", "Department"),
            _column("present", "Present", "number"),
            _column("absent", "Absent", "number"),
            _column("late", "Late", "number"),
            _column("halfDay", "Half Day", "number"),
            _column("onLeave", "On Leave", "number"),
            _column("notMarked", "Not Marked", "number"),
            _column("totalWorkingHours", "Working Hours", "number"),
            _column("attendancePercentage", "Attendance %", "number"),
        ]
        if report_type == "attendance_monthly":
            columns.insert(3, _column("year", "Year", "number"))
            columns.insert(4, _column("month", "Month"))
        elif report_type == "attendance_department":
            columns = [
                _column("department", "Department"),
                _column("employeeCount", "Employees", "number"),
                *columns[3:],
            ]

    return _finish(
        report_type,
        title,
        from_date,
        to_date,
        summary,
        columns,
        rows,
        charts,
        notes,
        limit,
        offset,
    )


def _leave_rows(
    db,
    from_date,
    to_date,
    department_id=None,
    employee_id=None,
    search=None,
):
    query = (
        db.query(Leave, Employee, Department.department_name, LeaveType)
        .join(Employee, Employee.id == Leave.employee_id)
        .outerjoin(Department, Department.id == Employee.department_id)
        .join(LeaveType, LeaveType.id == Leave.leave_type_id)
        .filter(
            Leave.from_date <= to_date,
            Leave.to_date >= from_date,
        )
    )
    if department_id is not None:
        query = query.filter(Employee.department_id == department_id)
    if employee_id is not None:
        query = query.filter(Employee.id == employee_id)
    if search:
        term = f"%{search.strip()}%"
        query = query.filter(or_(
            Employee.full_name.ilike(term),
            Employee.employee_id.ilike(term),
            LeaveType.name.ilike(term),
        ))
    return query.order_by(Leave.from_date.desc(), Leave.id.desc()).all()


def _leave_report(
    db,
    report_type,
    from_date,
    to_date,
    department_id,
    employee_id,
    search,
    limit,
    offset,
):
    if report_type == "leave_balance":
        selected_year = to_date.year
        employees = _employee_rows(
            db,
            department_id=department_id,
            employee_id=employee_id,
            search=search,
            active_only=True,
        )
        leave_types = (
            db.query(LeaveType)
            .filter(LeaveType.enabled.is_(True))
            .order_by(LeaveType.name.asc())
            .all()
        )
        employee_ids = [employee.id for employee, _ in employees]
        year_start = date(selected_year, 1, 1)
        year_end = date(selected_year, 12, 31)
        leaves = (
            db.query(Leave)
            .filter(
                Leave.employee_id.in_(employee_ids),
                Leave.leave_type_id.in_([item.id for item in leave_types]),
                Leave.status.in_(["Pending", "Approved"]),
                Leave.from_date <= year_end,
                Leave.to_date >= year_start,
            )
            .all()
            if employee_ids and leave_types
            else []
        )
        used = defaultdict(float)
        for leave in leaves:
            used[(leave.employee_id, leave.leave_type_id)] += (
                calculate_leave_days_for_year(leave, selected_year)
            )
        rows = []
        for employee, department in employees:
            for leave_type in leave_types:
                used_days = round(used[(employee.id, leave_type.id)], 2)
                annual_limit = (
                    float(leave_type.annual_limit)
                    if leave_type.annual_limit is not None
                    else None
                )
                rows.append({
                    "employeeId": employee.employee_id,
                    "employeeName": employee.full_name,
                    "department": department or "Unassigned",
                    "leaveType": leave_type.name,
                    "annualLimit": annual_limit,
                    "usedDays": used_days,
                    "remainingDays": (
                        None
                        if annual_limit is None
                        else max(annual_limit - used_days, 0)
                    ),
                    "utilizationPercentage": (
                        round(used_days * 100 / annual_limit, 2)
                        if annual_limit
                        else None
                    ),
                })
        summary = {
            "year": selected_year,
            "employees": len(employees),
            "leaveTypes": len(leave_types),
            "totalUsedDays": round(sum(item["usedDays"] for item in rows), 2),
        }
        columns = [
            _column("employeeId", "Employee ID"),
            _column("employeeName", "Employee Name"),
            _column("department", "Department"),
            _column("leaveType", "Leave Type"),
            _column("annualLimit", "Annual Limit", "number"),
            _column("usedDays", "Used Days", "number"),
            _column("remainingDays", "Remaining Days", "number"),
            _column("utilizationPercentage", "Utilization %", "number"),
        ]
        return _finish(
            report_type,
            "Leave Balance and Utilization",
            from_date,
            to_date,
            summary,
            columns,
            rows,
            [],
            [LEAVE_BALANCE_NOTE],
            limit,
            offset,
        )

    records = _leave_rows(
        db,
        from_date,
        to_date,
        department_id=department_id,
        employee_id=employee_id,
        search=search,
    )
    status_counts = Counter(leave.status for leave, _, _, _ in records)
    type_counts = Counter(leave_type.name for _, _, _, leave_type in records)
    summary = {
        "totalRequests": len(records),
        "pending": status_counts.get("Pending", 0),
        "approved": status_counts.get("Approved", 0),
        "rejected": status_counts.get("Rejected", 0),
        "cancelled": status_counts.get("Cancelled", 0),
    }
    charts = [_chart("Leave requests by status", sorted(status_counts.items()))]

    if report_type == "leave_summary":
        rows = [
            {
                "employeeId": employee.employee_id,
                "employeeName": employee.full_name,
                "department": department or "Unassigned",
                "leaveType": leave_type.name,
                "fromDate": leave.from_date,
                "toDate": leave.to_date,
                "totalDays": float(leave.total_days),
                "status": leave.status,
            }
            for leave, employee, department, leave_type in records
        ]
        columns = [
            _column("employeeId", "Employee ID"),
            _column("employeeName", "Employee Name"),
            _column("department", "Department"),
            _column("leaveType", "Leave Type"),
            _column("fromDate", "From Date", "date"),
            _column("toDate", "To Date", "date"),
            _column("totalDays", "Days", "number"),
            _column("status", "Status"),
        ]
        title = "Leave Requests Report"
    else:
        grouped = defaultdict(list)
        for leave, employee, department, leave_type in records:
            if report_type == "leave_employee":
                key = (employee.employee_id, employee.full_name, department or "Unassigned")
            elif report_type == "leave_department":
                key = (department or "Unassigned",)
            else:
                key = (leave_type.name,)
            grouped[key].append((leave, employee, leave_type))

        rows = []
        for key, group in sorted(grouped.items(), key=lambda item: str(item[0]).casefold()):
            row = {
                "requestCount": len(group),
                "totalDays": round(sum(float(item[0].total_days) for item in group), 2),
                "pending": sum(item[0].status == "Pending" for item in group),
                "approved": sum(item[0].status == "Approved" for item in group),
                "rejected": sum(item[0].status == "Rejected" for item in group),
            }
            if report_type == "leave_employee":
                row.update({
                    "employeeId": key[0],
                    "employeeName": key[1],
                    "department": key[2],
                })
            elif report_type == "leave_department":
                row["department"] = key[0]
            else:
                row["leaveType"] = key[0]
            rows.append(row)
        columns = [
            _column("employeeId", "Employee ID"),
            _column("employeeName", "Employee Name"),
            _column("department", "Department"),
            _column("leaveType", "Leave Type"),
            _column("requestCount", "Requests", "number"),
            _column("totalDays", "Total Days", "number"),
            _column("pending", "Pending", "number"),
            _column("approved", "Approved", "number"),
            _column("rejected", "Rejected", "number"),
        ]
        if report_type == "leave_employee":
            columns = [item for item in columns if item["key"] != "leaveType"]
        elif report_type == "leave_department":
            columns = [item for item in columns if item["key"] not in {"employeeId", "employeeName", "leaveType"}]
        else:
            columns = [item for item in columns if item["key"] not in {"employeeId", "employeeName", "department"}]
        title = {
            "leave_employee": "Employee-wise Leave Report",
            "leave_department": "Department-wise Leave Report",
            "leave_type": "Leave Type Distribution",
        }[report_type]
        charts.append(_chart("Leave requests by type", sorted(type_counts.items())))

    return _finish(
        report_type,
        title,
        from_date,
        to_date,
        summary,
        columns,
        rows,
        charts,
        [],
        limit,
        offset,
    )


def _task_status_for_org(task, histories, as_of):
    status_events = [
        item for item in histories if item.new_status is not None
    ]
    past = [
        item for item in status_events
        if item.changed_at.date() <= as_of
    ]
    if past:
        return max(past, key=lambda item: (item.changed_at, item.id)).new_status
    future = sorted(status_events, key=lambda item: (item.changed_at, item.id))
    if future and future[0].old_status:
        return future[0].old_status
    return task.status


def _task_facts(db, from_date, to_date, department_id=None, employee_id=None, search=None):
    as_of = min(to_date, date.today())
    task_end = datetime.combine(as_of, time.max)
    rows = (
        db.query(Task, Project.name)
        .outerjoin(Project, Project.id == Task.project_id)
        .filter(
            Task.is_deleted.is_(False),
            Task.deadline >= from_date,
            Task.deadline <= to_date,
            Task.created_at <= task_end,
        )
        .order_by(Task.deadline.asc(), Task.id.asc())
        .all()
    )
    if not rows:
        return [], as_of

    tasks = [task for task, _ in rows]
    task_ids = [task.id for task in tasks]
    members_by_task = defaultdict(list)
    for member in db.query(TaskMember).filter(TaskMember.task_id.in_(task_ids)).all():
        members_by_task[member.task_id].append(member)
    histories_by_task = defaultdict(list)
    for history in (
        db.query(TaskHistory)
        .filter(TaskHistory.task_id.in_(task_ids))
        .order_by(TaskHistory.changed_at.asc(), TaskHistory.id.asc())
        .all()
    ):
        histories_by_task[history.task_id].append(history)

    assigned_ids = set()
    for members in members_by_task.values():
        assigned_ids.update(member.employee_id for member in members)
    for histories in histories_by_task.values():
        assigned_ids.update(
            item.employee_id
            for item in histories
            if item.action in _TASK_ASSIGNMENT_ACTIONS
        )
    assigned_ids.update(task.employee_id for task in tasks)
    employees = (
        db.query(Employee, Department.department_name)
        .outerjoin(Department, Department.id == Employee.department_id)
        .filter(Employee.id.in_(assigned_ids))
        .all()
        if assigned_ids
        else []
    )
    employee_info = {
        employee.id: {
            "employeeId": employee.employee_id,
            "employeeName": employee.full_name,
            "department": department or "Unassigned",
            "departmentId": employee.department_id,
        }
        for employee, department in employees
    }
    filtered_employee_ids = {
        employee_id_value
        for employee_id_value, info in employee_info.items()
        if (
            (department_id is None or info["departmentId"] == department_id)
            and (employee_id is None or employee_id_value == employee_id)
            and (
                not search
                or search.casefold() in info["employeeId"].casefold()
                or search.casefold() in info["employeeName"].casefold()
            )
        )
    }
    facts = []
    for task, project_name in rows:
        histories = histories_by_task[task.id]
        assigned = admin_performance_service._task_assignments_as_of(
            task,
            histories,
            members_by_task[task.id],
            as_of,
        )
        assigned &= filtered_employee_ids
        if not assigned and (employee_id is not None or department_id is not None):
            continue
        if search and not (
            search.casefold() in task.title.casefold()
            or search.casefold() in (project_name or "").casefold()
            or any(
                search.casefold() in employee_info[item]["employeeName"].casefold()
                or search.casefold() in employee_info[item]["employeeId"].casefold()
                for item in assigned
            )
        ):
            continue
        assigned_list = []
        for assigned_employee_id in sorted(assigned):
            info = employee_info.get(assigned_employee_id)
            if info is None:
                continue
            assigned_list.append({
                **info,
                "status": admin_performance_service._task_status_as_of(
                    task,
                    assigned_employee_id,
                    histories,
                    as_of,
                ),
            })
        status = _task_status_for_org(task, histories, as_of)
        facts.append({
            "taskId": task.id,
            "title": task.title,
            "projectId": task.project_id,
            "project": project_name or "Unassigned",
            "deadline": task.deadline,
            "priority": task.priority,
            "status": status,
            "overdue": task.deadline < as_of and status != "Completed",
            "assignedEmployees": assigned_list,
        })
    return facts, as_of


def _task_counts(tasks):
    total = len(tasks)
    completed = sum(item["status"] == "Completed" for item in tasks)
    pending = sum(item["status"] == "Pending" for item in tasks)
    in_progress = sum(item["status"] == "In Progress" for item in tasks)
    overdue = sum(item["overdue"] for item in tasks)
    return {
        "totalTasks": total,
        "completedTasks": completed,
        "pendingTasks": pending,
        "inProgressTasks": in_progress,
        "overdueTasks": overdue,
        "taskCompletionPercentage": (
            round(completed * 100 / total, 2) if total else None
        ),
    }


def _task_report(
    db,
    report_type,
    from_date,
    to_date,
    department_id,
    employee_id,
    search,
    limit,
    offset,
):
    facts, as_of = _task_facts(
        db,
        from_date,
        to_date,
        department_id=department_id,
        employee_id=employee_id,
        search=search,
    )
    summary = _task_counts(facts)
    priority_counts = Counter(item["priority"] for item in facts)
    charts = [
        _chart("Tasks by status", [
            ("Completed", summary["completedTasks"]),
            ("Pending", summary["pendingTasks"]),
            ("In Progress", summary["inProgressTasks"]),
            ("Overdue", summary["overdueTasks"]),
        ]),
        _chart("Tasks by priority", sorted(priority_counts.items())),
    ]

    if report_type == "task_summary":
        rows = [
            {
                "taskId": item["taskId"],
                "title": item["title"],
                "project": item["project"],
                "deadline": item["deadline"],
                "priority": item["priority"],
                "status": item["status"],
                "overdue": item["overdue"],
                "assignedEmployeeCount": len(item["assignedEmployees"]),
                "assignedEmployees": ", ".join(
                    person["employeeName"] for person in item["assignedEmployees"]
                ),
            }
            for item in facts
        ]
        columns = [
            _column("taskId", "Task ID", "number"),
            _column("title", "Task"),
            _column("project", "Project"),
            _column("deadline", "Deadline", "date"),
            _column("priority", "Priority"),
            _column("status", "Status"),
            _column("overdue", "Overdue", "boolean"),
            _column("assignedEmployeeCount", "Assignees", "number"),
            _column("assignedEmployees", "Assigned Employees"),
        ]
        title = "Task Report"
    elif report_type == "task_monthly":
        grouped = defaultdict(list)
        for task in facts:
            grouped[(task["deadline"].year, task["deadline"].month)].append(task)
        rows = []
        for (selected_year, selected_month), monthly_tasks in sorted(grouped.items()):
            rows.append({
                "year": selected_year,
                "month": calendar.month_name[selected_month],
                **_task_counts(monthly_tasks),
            })
        columns = [
            _column("year", "Year", "number"),
            _column("month", "Month"),
            _column("totalTasks", "Tasks Due", "number"),
            _column("completedTasks", "Completed", "number"),
            _column("pendingTasks", "Pending", "number"),
            _column("inProgressTasks", "In Progress", "number"),
            _column("overdueTasks", "Overdue", "number"),
            _column("taskCompletionPercentage", "Completion %", "number"),
        ]
        title = "Monthly Task Completion Statistics"
    else:
        grouped = defaultdict(list)
        if report_type == "task_employee":
            for task in facts:
                for employee in task["assignedEmployees"]:
                    grouped[(
                        employee["employeeId"],
                        employee["employeeName"],
                        employee["department"],
                    )].append({
                        **task,
                        "status": employee["status"],
                        "overdue": (
                            task["deadline"] < as_of
                            and employee["status"] != "Completed"
                        ),
                    })
        else:
            for task in facts:
                grouped[(task["projectId"], task["project"])].append(task)
        rows = []
        for key, tasks in sorted(grouped.items(), key=lambda item: str(item[0]).casefold()):
            row = _task_counts(tasks)
            row["priorityCounts"] = ", ".join(
                f"{priority}: {count}"
                for priority, count in sorted(
                    Counter(item["priority"] for item in tasks).items()
                )
            )
            if report_type == "task_employee":
                row.update({
                    "employeeId": key[0],
                    "employeeName": key[1],
                    "department": key[2],
                })
            else:
                row["project"] = key[1]
            rows.append(row)
        columns = [
            _column("employeeId", "Employee ID"),
            _column("employeeName", "Employee Name"),
            _column("department", "Department"),
            _column("project", "Project"),
            _column("totalTasks", "Assigned Tasks", "number"),
            _column("completedTasks", "Completed", "number"),
            _column("pendingTasks", "Pending", "number"),
            _column("inProgressTasks", "In Progress", "number"),
            _column("overdueTasks", "Overdue", "number"),
            _column("taskCompletionPercentage", "Completion %", "number"),
            _column("priorityCounts", "Priority Distribution"),
        ]
        if report_type == "task_employee":
            columns = [item for item in columns if item["key"] != "project"]
            title = "Employee-wise Task Report"
        else:
            columns = [item for item in columns if item["key"] not in {"employeeId", "employeeName", "department"}]
            title = "Project-wise Task Report"

    return _finish(
        report_type,
        title,
        from_date,
        to_date,
        summary,
        columns,
        rows,
        charts,
        [TASK_NOTE, f"Task statuses are evaluated as of {as_of.isoformat()}."],
        limit,
        offset,
    )


def _project_report(
    db,
    from_date,
    to_date,
    department_id,
    employee_id,
    search,
    limit,
    offset,
):
    task_facts, as_of = _task_facts(
        db,
        from_date,
        to_date,
        department_id=department_id,
        employee_id=employee_id,
        search=None,
    )
    task_facts_by_project = defaultdict(list)
    task_participants_by_project = defaultdict(set)
    for task in task_facts:
        task_facts_by_project[task["projectId"]].append(task)
        task_participants_by_project[task["projectId"]].update(
            item["employeeId"] for item in task["assignedEmployees"]
        )

    query = db.query(Project).filter(
        Project.start_date <= to_date,
        Project.end_date >= from_date,
    )
    if search:
        query = query.filter(Project.name.ilike(f"%{search.strip()}%"))
    projects = query.order_by(Project.name.asc(), Project.id.asc()).all()
    project_ids = [project.id for project in projects]
    memberships = (
        db.query(ProjectMember, Employee)
        .join(Employee, Employee.id == ProjectMember.employee_id)
        .filter(ProjectMember.project_id.in_(project_ids))
        .all()
        if project_ids
        else []
    )
    members_by_project = defaultdict(list)
    for membership, employee in memberships:
        if (
            (employee_id is None or employee.id == employee_id)
            and (department_id is None or employee.department_id == department_id)
        ):
            members_by_project[membership.project_id].append(employee)
    if department_id is not None:
        department_employee_ids = {
            item.id
            for item in db.query(Employee.id).filter(
                Employee.department_id == department_id
            ).all()
        }
    else:
        department_employee_ids = set()

    rows = []
    for project in projects:
        current_members = members_by_project[project.id]
        project_tasks = task_facts_by_project[project.id]
        task_participants = task_participants_by_project[project.id]
        participant_ids = set(task_participants)
        if employee_id is not None:
            participant_ids.intersection_update({employee_id})
        if department_id is not None:
            participant_ids.intersection_update(department_employee_ids)
        if (
            (employee_id is not None or department_id is not None)
            and not current_members
            and not participant_ids
        ):
            continue
        counts = _task_counts(project_tasks)
        rows.append({
            "projectId": project.id,
            "project": project.name,
            "status": project.status,
            "startDate": project.start_date,
            "deadline": project.end_date,
            "deadlinePassed": (
                project.end_date < date.today()
                and project.status != "Completed"
            ),
            "currentMemberCount": len(current_members),
            "currentMembers": ", ".join(
                employee.full_name for employee in current_members
            ),
            "taskParticipantCount": len(participant_ids),
            **counts,
        })

    status_counts = Counter(item["status"] for item in rows)
    summary = {
        "totalProjects": len(rows),
        "activeProjects": sum(item["status"] == "In Progress" for item in rows),
        "completedProjects": sum(item["status"] == "Completed" for item in rows),
        "pendingProjects": sum(item["status"] == "Pending" for item in rows),
        "deadlinesPassed": sum(item["deadlinePassed"] for item in rows),
        "totalTasks": sum(item["totalTasks"] for item in rows),
        "completedTasks": sum(item["completedTasks"] for item in rows),
    }
    charts = [
        _chart("Projects by status", sorted(status_counts.items())),
        _chart("Project tasks", [
            ("Completed", summary["completedTasks"]),
            ("Other", max(summary["totalTasks"] - summary["completedTasks"], 0)),
        ]),
    ]
    return _finish(
        "project_summary",
        "Project Report",
        from_date,
        to_date,
        summary,
        [
            _column("projectId", "Project ID", "number"),
            _column("project", "Project"),
            _column("status", "Status"),
            _column("startDate", "Start Date", "date"),
            _column("deadline", "Deadline", "date"),
            _column("deadlinePassed", "Deadline Passed", "boolean"),
            _column("currentMemberCount", "Current Members", "number"),
            _column("currentMembers", "Current Members"),
            _column("taskParticipantCount", "Task Participants in Period", "number"),
            _column("totalTasks", "Tasks Due in Period", "number"),
            _column("completedTasks", "Completed Tasks", "number"),
            _column("taskCompletionPercentage", "Task Completion %", "number"),
        ],
        rows,
        charts,
        [
            PROJECT_NOTE,
            TASK_NOTE,
            f"Task statuses are evaluated as of {as_of.isoformat()}.",
        ],
        limit,
        offset,
    )


def _performance_report(
    db,
    report_type,
    from_date,
    to_date,
    department_id,
    employee_id,
    search,
    limit,
    offset,
):
    report = admin_performance_service.get_performance_report(
        db,
        from_date,
        to_date,
        department_id=department_id,
        search=search,
    )
    rows = [
        {
            "employeeId": item["employee_code"],
            "employeeName": item["name"],
            "designation": item["designation"],
            "department": item["department"] or "Unassigned",
            "totalAssignedTasks": item["total_assigned_tasks"],
            "completedTasks": item["completed_tasks"],
            "pendingTasks": item["pending_tasks"],
            "inProgressTasks": item["in_progress_tasks"],
            "overdueTasks": item["overdue_tasks"],
            "taskCompletionPercentage": item["task_completion_rate"],
            "projectCount": item["project_count"],
            "attendancePercentage": item["attendance_rate"],
            "attendanceAvailable": item["attendance_data_available"],
        }
        for item in report["employees"]
        if employee_id is None or item["employee_id"] == employee_id
    ]
    if report_type == "performance_department":
        department_rows = [
            {
                "department": item["department"],
                "employeeCount": item["employee_count"],
                "totalAssignedTasks": item["total_assigned_tasks"],
                "completedTasks": item["completed_tasks"],
                "averageTaskCompletionPercentage": item[
                    "average_task_completion_rate"
                ],
                "averageAttendancePercentage": item[
                    "average_attendance_rate"
                ],
            }
            for item in report["departments"]
        ]
        if employee_id is not None:
            grouped = defaultdict(list)
            for item in rows:
                grouped[item["department"]].append(item)
            department_rows = [
                {
                    "department": department,
                    "employeeCount": len(group),
                    "totalAssignedTasks": sum(
                        item["totalAssignedTasks"] for item in group
                    ),
                    "completedTasks": sum(
                        item["completedTasks"] for item in group
                    ),
                    "averageTaskCompletionPercentage": _average(
                        item["taskCompletionPercentage"] for item in group
                    ),
                    "averageAttendancePercentage": _average(
                        item["attendancePercentage"] for item in group
                    ),
                }
                for department, group in sorted(grouped.items())
            ]
        summary = {
            "totalDepartments": len(department_rows),
            "totalEmployees": sum(
                item["employeeCount"] for item in department_rows
            ),
            "totalAssignedTasks": sum(
                item["totalAssignedTasks"] for item in department_rows
            ),
            "completedTasks": sum(
                item["completedTasks"] for item in department_rows
            ),
        }
        charts = [
            _chart(
                "Average task completion by department",
                [
                    (
                        item["department"],
                        item["averageTaskCompletionPercentage"],
                    )
                    for item in department_rows
                    if item["averageTaskCompletionPercentage"] is not None
                ],
            ),
            _chart(
                "Average attendance by department",
                [
                    (
                        item["department"],
                        item["averageAttendancePercentage"],
                    )
                    for item in department_rows
                    if item["averageAttendancePercentage"] is not None
                ],
            ),
        ]
        notes = list(report["notes"])
        notes.append(
            "Performance uses the existing Phase 5 calculations. No employee "
            "ratings or rankings are calculated; unavailable metrics remain blank."
        )
        return _finish(
            report_type,
            "Department-wise Performance Summary",
            from_date,
            to_date,
            summary,
            [
                _column("department", "Department"),
                _column("employeeCount", "Employees", "number"),
                _column("totalAssignedTasks", "Assigned Tasks", "number"),
                _column("completedTasks", "Completed Tasks", "number"),
                _column(
                    "averageTaskCompletionPercentage",
                    "Average Task Completion %",
                    "number",
                ),
                _column(
                    "averageAttendancePercentage",
                    "Average Attendance %",
                    "number",
                ),
            ],
            department_rows,
            charts,
            notes,
            limit,
            offset,
        )
    summary = {
        "totalEmployees": len(rows),
        "totalAssignedTasks": sum(item["totalAssignedTasks"] for item in rows),
        "completedTasks": sum(item["completedTasks"] for item in rows),
        "averageTaskCompletionPercentage": _average(
            item["taskCompletionPercentage"] for item in rows
        ),
        "averageAttendancePercentage": _average(
            item["attendancePercentage"] for item in rows
        ),
    }
    department_rows = report["departments"]
    charts = [
        _chart(
            "Average task completion by department",
            [
                (
                    item["department"],
                    item["average_task_completion_rate"],
                )
                for item in department_rows
                if item["average_task_completion_rate"] is not None
            ],
        ),
        _chart(
            "Average attendance by department",
            [
                (
                    item["department"],
                    item["average_attendance_rate"],
                )
                for item in department_rows
                if item["average_attendance_rate"] is not None
            ],
        ),
    ]
    if department_id is not None or employee_id is not None:
        grouped = defaultdict(list)
        for item in rows:
            grouped[item["department"]].append(item)
        department_rows = [
            {
                "department": name,
                "employeeCount": len(group),
                "totalAssignedTasks": sum(item["totalAssignedTasks"] for item in group),
                "completedTasks": sum(item["completedTasks"] for item in group),
                "averageTaskCompletionPercentage": _average(
                    item["taskCompletionPercentage"] for item in group
                ),
                "averageAttendancePercentage": _average(
                    item["attendancePercentage"] for item in group
                ),
            }
            for name, group in sorted(grouped.items())
        ]
        charts = [
            _chart(
                "Average task completion by department",
                [
                    (
                        item["department"],
                        item["averageTaskCompletionPercentage"],
                    )
                    for item in department_rows
                    if item["averageTaskCompletionPercentage"] is not None
                ],
            ),
            _chart(
                "Average attendance by department",
                [
                    (
                        item["department"],
                        item["averageAttendancePercentage"],
                    )
                    for item in department_rows
                    if item["averageAttendancePercentage"] is not None
                ],
            ),
        ]
    columns = [
        _column("employeeId", "Employee ID"),
        _column("employeeName", "Employee Name"),
        _column("designation", "Designation"),
        _column("department", "Department"),
        _column("totalAssignedTasks", "Assigned Tasks", "number"),
        _column("completedTasks", "Completed", "number"),
        _column("pendingTasks", "Pending", "number"),
        _column("inProgressTasks", "In Progress", "number"),
        _column("overdueTasks", "Overdue", "number"),
        _column("taskCompletionPercentage", "Task Completion %", "number"),
        _column("projectCount", "Projects", "number"),
        _column("attendancePercentage", "Attendance %", "number"),
    ]
    notes = list(report["notes"])
    notes.append(
        "Performance uses the existing Phase 5 calculations. No employee "
        "ratings or rankings are calculated; unavailable metrics remain blank."
    )
    return _finish(
        "performance_summary",
        "Performance Summary",
        from_date,
        to_date,
        summary,
        columns,
        rows,
        charts,
        notes,
        limit,
        offset,
    )


def get_admin_report(
    db,
    report_type: ReportType,
    from_date=None,
    to_date=None,
    month=None,
    year=None,
    department_id=None,
    employee_id=None,
    search=None,
    limit=100,
    offset=0,
):
    selected_from, selected_to = resolve_date_range(
        from_date=from_date,
        to_date=to_date,
        month=month,
        year=year,
    )
    _validate_ids(db, department_id, employee_id)
    normalized_search = search.strip() if search and search.strip() else None

    if report_type.startswith("employee_"):
        return _employee_report(
            db,
            report_type,
            selected_from,
            selected_to,
            department_id,
            employee_id,
            normalized_search,
            limit,
            offset,
        )
    if report_type.startswith("attendance_"):
        return _attendance_report(
            db,
            report_type,
            selected_from,
            selected_to,
            department_id,
            employee_id,
            normalized_search,
            limit,
            offset,
        )
    if report_type.startswith("leave_"):
        return _leave_report(
            db,
            report_type,
            selected_from,
            selected_to,
            department_id,
            employee_id,
            normalized_search,
            limit,
            offset,
        )
    if report_type == "project_summary":
        return _project_report(
            db,
            selected_from,
            selected_to,
            department_id,
            employee_id,
            normalized_search,
            limit,
            offset,
        )
    if report_type.startswith("task_"):
        return _task_report(
            db,
            report_type,
            selected_from,
            selected_to,
            department_id,
            employee_id,
            normalized_search,
            limit,
            offset,
        )
    return _performance_report(
        db,
        report_type,
        selected_from,
        selected_to,
        department_id,
        employee_id,
        normalized_search,
        limit,
        offset,
    )
