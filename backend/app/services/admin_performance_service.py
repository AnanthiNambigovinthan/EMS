from collections import defaultdict
from datetime import date, datetime, time

from fastapi import HTTPException
from sqlalchemy import or_

from app.models.department import Department
from app.models.employee import Employee
from app.models.project import Project
from app.models.project_member import ProjectMember
from app.models.task import Task
from app.models.task_history import TaskHistory
from app.models.task_member import TaskMember
from app.services.admin_attendance_service import _build_records


HOLIDAY_CALENDAR_CONFIGURED = False
HOLIDAY_CALENDAR_NOTE = (
    "No holiday calendar is configured. Scheduled weekdays are evaluated "
    "using the existing attendance settings."
)
TASK_PERIOD_NOTE = (
    "Task totals include non-deleted tasks due in the selected date range. "
    "Their status is reconstructed as of the selected range end (or today "
    "for the current range); tasks without usable history fall back to their "
    "current status."
)
PROJECT_PERIOD_NOTE = (
    "Project participation uses current project memberships and project dates; "
    "the database does not retain membership removal history."
)

_ASSIGNMENT_ACTIONS = {"Created", "Assigned", "Unassigned"}


def _validate_range(from_date: date, to_date: date) -> None:
    if from_date > to_date:
        raise HTTPException(
            status_code=422,
            detail="Start date must be on or before end date.",
        )
    if (to_date - from_date).days + 1 > 366:
        raise HTTPException(
            status_code=422,
            detail="Performance date range cannot exceed 366 days.",
        )


def _date_of(value):
    return value.date() if isinstance(value, datetime) else value


def _average(values):
    available = [value for value in values if value is not None]
    if not available:
        return None
    return round(sum(available) / len(available), 2)


def _attendance_classification(rate):
    if rate is None:
        return "Not Available"
    if rate >= 95:
        return "Excellent"
    if rate >= 85:
        return "Good"
    if rate >= 75:
        return "Average"
    return "Needs Improvement"


def _task_assignments_as_of(task, histories, members, as_of):
    events_by_employee = defaultdict(list)
    for event in histories:
        if event.action in _ASSIGNMENT_ACTIONS:
            events_by_employee[event.employee_id].append(event)

    member_by_employee = {
        member.employee_id: member for member in members
    }
    candidates = set(member_by_employee) | set(events_by_employee)
    if not members and not events_by_employee:
        candidates.add(task.employee_id)

    assigned = set()
    for employee_id in candidates:
        events = events_by_employee.get(employee_id, [])
        if events:
            past_events = [
                event for event in events
                if _date_of(event.changed_at) <= as_of
            ]
            if past_events:
                latest = max(
                    past_events,
                    key=lambda event: (event.changed_at, event.id),
                )
                is_assigned = latest.action != "Unassigned"
            else:
                future_events = sorted(
                    events,
                    key=lambda event: (event.changed_at, event.id),
                )
                is_assigned = future_events[0].action == "Unassigned"
            if is_assigned:
                assigned.add(employee_id)
            continue

        member = member_by_employee.get(employee_id)
        if member is not None and _date_of(member.assigned_at) <= as_of:
            assigned.add(employee_id)
        elif not members and employee_id == task.employee_id:
            assigned.add(employee_id)

    return assigned


def _task_status_as_of(task, employee_id, histories, as_of):
    employee_events = [
        item
        for item in histories
        if item.employee_id == employee_id
        and item.new_status is not None
    ]
    past_events = [
        item for item in employee_events
        if _date_of(item.changed_at) <= as_of
    ]
    if past_events:
        latest = max(past_events, key=lambda event: (event.changed_at, event.id))
        return latest.new_status

    future_events = sorted(
        employee_events,
        key=lambda event: (event.changed_at, event.id),
    )
    if future_events and future_events[0].old_status is not None:
        return future_events[0].old_status
    return task.status


def _load_tasks(db, employee_ids, from_date, to_date, task_status_as_of):
    if not employee_ids:
        return {}
    task_end = datetime.combine(task_status_as_of, time.max)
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
        return {employee_id: [] for employee_id in employee_ids}

    tasks = [task for task, _ in rows]
    task_ids = [task.id for task in tasks]
    members_by_task = defaultdict(list)
    for member in (
        db.query(TaskMember)
        .filter(TaskMember.task_id.in_(task_ids))
        .all()
    ):
        members_by_task[member.task_id].append(member)

    histories_by_task = defaultdict(list)
    for history in (
        db.query(TaskHistory)
        .filter(TaskHistory.task_id.in_(task_ids))
        .order_by(TaskHistory.changed_at.asc(), TaskHistory.id.asc())
        .all()
    ):
        histories_by_task[history.task_id].append(history)

    allowed_employees = set(employee_ids)
    result = {employee_id: [] for employee_id in employee_ids}
    for task, project_name in rows:
        histories = histories_by_task[task.id]
        assigned_employee_ids = _task_assignments_as_of(
            task,
            histories,
            members_by_task[task.id],
            task_status_as_of,
        )
        for employee_id in assigned_employee_ids & allowed_employees:
            result[employee_id].append({
                "task_id": task.id,
                "title": task.title,
                "deadline": task.deadline,
                "status": _task_status_as_of(
                    task,
                    employee_id,
                    histories,
                    task_status_as_of,
                ),
                "project_name": project_name,
            })
    return result


def _load_projects(db, employee_ids, from_date, to_date, task_status_as_of):
    result = {employee_id: [] for employee_id in employee_ids}
    if not employee_ids:
        return result

    rows = (
        db.query(ProjectMember, Project)
        .join(Project, Project.id == ProjectMember.project_id)
        .filter(
            ProjectMember.employee_id.in_(employee_ids),
            ProjectMember.assigned_at <= datetime.combine(
                task_status_as_of,
                time.max,
            ),
            Project.start_date <= to_date,
            Project.end_date >= from_date,
        )
        .order_by(Project.name.asc(), Project.id.asc())
        .all()
    )
    for membership, project in rows:
        result[membership.employee_id].append({
            "project_id": project.id,
            "name": project.name,
            "status": project.status,
            "start_date": project.start_date,
            "end_date": project.end_date,
        })
    return result


def _summarize_tasks(tasks, as_of):
    counts = {
        "total_assigned_tasks": len(tasks),
        "completed_tasks": 0,
        "pending_tasks": 0,
        "in_progress_tasks": 0,
        "overdue_tasks": 0,
    }
    for task in tasks:
        if task["status"] == "Completed":
            counts["completed_tasks"] += 1
        elif task["status"] == "In Progress":
            counts["in_progress_tasks"] += 1
        else:
            counts["pending_tasks"] += 1
        if task["deadline"] < as_of and task["status"] != "Completed":
            counts["overdue_tasks"] += 1

    total = counts["total_assigned_tasks"]
    counts["task_completion_rate"] = (
        round(counts["completed_tasks"] * 100 / total, 2)
        if total
        else None
    )
    return counts


def _summarize_attendance(employee, records):
    joined = employee.joining_date
    records = [
        record
        for record in records
        if joined is None or record["date"] >= joined
    ]

    present = sum(record["status"] == "Present" for record in records)
    late = sum(record["status"] == "Late" for record in records)
    half_day = sum(record["status"] == "Half Day" for record in records)
    absent = sum(record["status"] == "Absent" for record in records)
    on_leave = sum(record["status"] == "On Leave" for record in records)
    incomplete = sum(record["status"] == "Incomplete" for record in records)
    attendance_data_available = any(
        record["loginTime"] is not None for record in records
    )
    denominator = present + late + half_day + absent
    attendance_rate = None
    if attendance_data_available and denominator:
        attendance_rate = round(
            (present + late + half_day * 0.5) * 100 / denominator,
            2,
        )

    total_hours = round(
        sum(float(record["workedHours"] or 0) for record in records),
        2,
    )
    attended_days = present + late + half_day
    return {
        "present_days": present,
        "late_days": late,
        "half_day_days": half_day,
        "absent_days": absent,
        "on_leave_days": on_leave,
        "incomplete_days": incomplete,
        "total_working_hours": total_hours,
        "average_working_hours": (
            round(total_hours / attended_days, 2)
            if attended_days
            else None
        ),
        "attendance_rate": attendance_rate,
        "attendance_classification": _attendance_classification(
            attendance_rate
        ),
        "attendance_data_available": attendance_data_available,
        "attendance_records": records,
    }


def _load_attendance(db, employee_rows, from_date, to_date, now):
    employee_ids = [employee.id for employee, _ in employee_rows]
    records_by_employee = {employee_id: [] for employee_id in employee_ids}
    if not employee_ids:
        return records_by_employee

    records = _build_records(
        db,
        from_date,
        to_date,
        active_only=False,
        now=now,
        employee_ids=employee_ids,
    )
    for record in records:
        records_by_employee[record["employeeId"]].append(record)
    return records_by_employee


def _load_employee_rows(db, department_id=None, search=None, employee_id=None):
    query = (
        db.query(Employee, Department.department_name)
        .outerjoin(Department, Employee.department_id == Department.id)
    )
    if employee_id is not None:
        query = query.filter(Employee.id == employee_id)
    else:
        query = query.filter(Employee.is_active.is_(True))
        if department_id is not None:
            query = query.filter(Employee.department_id == department_id)
        if search:
            term = f"%{search.strip()}%"
            query = query.filter(or_(
                Employee.full_name.ilike(term),
                Employee.employee_id.ilike(term),
            ))
    return query.order_by(Employee.full_name.asc()).all()


def _build_metrics(
    db,
    employee_rows,
    from_date,
    to_date,
    now,
):
    task_status_as_of = min(to_date, now.date())
    employee_ids = [employee.id for employee, _ in employee_rows]
    task_data = _load_tasks(
        db,
        employee_ids,
        from_date,
        to_date,
        task_status_as_of,
    )
    project_data = _load_projects(
        db,
        employee_ids,
        from_date,
        to_date,
        task_status_as_of,
    )
    attendance_data = _load_attendance(
        db,
        employee_rows,
        from_date,
        to_date,
        now,
    )

    metrics = {}
    for employee, department_name in employee_rows:
        tasks = task_data[employee.id]
        task_summary = _summarize_tasks(tasks, task_status_as_of)
        attendance_summary = _summarize_attendance(
            employee,
            attendance_data[employee.id],
        )
        metrics[employee.id] = {
            "employee_id": employee.id,
            "employee_code": employee.employee_id,
            "name": employee.full_name,
            "email": employee.email,
            "designation": employee.designation,
            "department_id": employee.department_id,
            "department": department_name,
            **task_summary,
            "project_count": len(project_data[employee.id]),
            **{
                key: value
                for key, value in attendance_summary.items()
                if key != "attendance_records"
            },
            "attendance_records": attendance_summary["attendance_records"],
            "tasks": tasks,
            "projects": project_data[employee.id],
        }
    return metrics, task_status_as_of


def _department_summaries(metrics):
    groups = defaultdict(list)
    for employee in metrics.values():
        key = employee["department_id"]
        groups[key].append(employee)

    summaries = []
    for department_id, employees in groups.items():
        department_name = employees[0]["department"] or "Unassigned"
        summaries.append({
            "department_id": department_id,
            "department": department_name,
            "employee_count": len(employees),
            "total_assigned_tasks": sum(
                employee["total_assigned_tasks"] for employee in employees
            ),
            "completed_tasks": sum(
                employee["completed_tasks"] for employee in employees
            ),
            "average_task_completion_rate": _average(
                employee["task_completion_rate"] for employee in employees
            ),
            "average_attendance_rate": _average(
                employee["attendance_rate"] for employee in employees
            ),
        })
    return sorted(summaries, key=lambda item: item["department"].casefold())


def get_performance_report(
    db,
    from_date: date,
    to_date: date,
    department_id: int | None = None,
    search: str | None = None,
    now: datetime | None = None,
):
    _validate_range(from_date, to_date)
    current_time = now or datetime.now()
    employee_rows = _load_employee_rows(
        db,
        department_id=department_id,
        search=search,
    )
    metrics, task_status_as_of = _build_metrics(
        db,
        employee_rows,
        from_date,
        to_date,
        current_time,
    )
    employees = [
        {
            key: value
            for key, value in metric.items()
            if key not in {"attendance_records", "tasks", "projects"}
        }
        for metric in metrics.values()
    ]
    summary = {
        "total_employees": len(employees),
        "total_assigned_tasks": sum(
            employee["total_assigned_tasks"] for employee in employees
        ),
        "completed_tasks": sum(
            employee["completed_tasks"] for employee in employees
        ),
        "average_task_completion_rate": _average(
            employee["task_completion_rate"] for employee in employees
        ),
        "average_attendance_rate": _average(
            employee["attendance_rate"] for employee in employees
        ),
    }
    return {
        "from_date": from_date,
        "to_date": to_date,
        "task_status_as_of": task_status_as_of,
        "holiday_calendar_configured": HOLIDAY_CALENDAR_CONFIGURED,
        "notes": [
            TASK_PERIOD_NOTE,
            PROJECT_PERIOD_NOTE,
            HOLIDAY_CALENDAR_NOTE,
        ],
        "statistics": summary,
        "employees": employees,
        "departments": _department_summaries(metrics),
    }


def get_employee_performance_details(
    db,
    employee_id: int,
    from_date: date,
    to_date: date,
    now: datetime | None = None,
):
    _validate_range(from_date, to_date)
    current_time = now or datetime.now()
    employee_rows = _load_employee_rows(db, employee_id=employee_id)
    if not employee_rows:
        raise HTTPException(status_code=404, detail="Employee not found.")

    metrics, task_status_as_of = _build_metrics(
        db,
        employee_rows,
        from_date,
        to_date,
        current_time,
    )
    employee = metrics[employee_id]
    return {
        "from_date": from_date,
        "to_date": to_date,
        "task_status_as_of": task_status_as_of,
        "holiday_calendar_configured": HOLIDAY_CALENDAR_CONFIGURED,
        "notes": [
            TASK_PERIOD_NOTE,
            PROJECT_PERIOD_NOTE,
            HOLIDAY_CALENDAR_NOTE,
        ],
        "employee": {
            key: value
            for key, value in employee.items()
            if key not in {"attendance_records", "tasks", "projects"}
        },
        "attendance_records": employee["attendance_records"],
        "tasks": employee["tasks"],
        "projects": employee["projects"],
    }
