from collections import Counter
from datetime import date, datetime, timedelta

from sqlalchemy import and_, case, func, or_

from app.models.announcement import Announcement
from app.models.department import Department
from app.models.employee import Employee
from app.models.leave import Leave
from app.models.leave_type import LeaveType
from app.models.notification import Notification
from app.models.project import Project
from app.models.project_member import ProjectMember
from app.models.task import Task
from app.models.task_history import TaskHistory
from app.services import admin_attendance_service, admin_leave_service
from app.services.attendance_policy import get_attendance_settings


_ATTENDANCE_KEYS = (
    "present",
    "absent",
    "late",
    "halfDay",
    "onLeave",
    "notMarked",
    "incomplete",
    "notScheduled",
)
_ATTENDANCE_STATUS_KEYS = {
    "Present": "present",
    "Absent": "absent",
    "Late": "late",
    "Half Day": "halfDay",
    "On Leave": "onLeave",
    "Not Marked": "notMarked",
    "Incomplete": "incomplete",
    "Not Scheduled": "notScheduled",
    "Upcoming": "notScheduled",
}

ATTENDANCE_NOTE = (
    "Attendance percentage is provisional until holiday-calendar support is "
    "available. It uses the Phase 5 formula: (Present + Late + 0.5 × "
    "Half Day) / (Present + Late + Half Day + Absent); approved leave, "
    "non-working days, incomplete days, and not-marked days are excluded."
)
PRESENT_TODAY_RULE = (
    "Present Today counts employees classified Present, Late, Half Day, or "
    "Incomplete. Late, Half Day, and Incomplete remain separately visible; "
    "approved leave is excluded."
)


def _zero_attendance_counts():
    return {
        **{key: 0 for key in _ATTENDANCE_KEYS},
        "_rateLate": 0,
    }


def _attendance_rate(counts, data_available):
    denominator = (
        counts["present"]
        + counts["_rateLate"]
        + counts["halfDay"]
        + counts["absent"]
    )
    if not data_available or denominator == 0:
        return None
    return round(
        (
            counts["present"]
            + counts["late"]
            + counts["halfDay"] * 0.5
        )
        * 100
        / denominator,
        2,
    )


def _month_start(today):
    month_index = today.year * 12 + today.month - 1 - 5
    year, month_offset = divmod(month_index, 12)
    return date(year, month_offset + 1, 1)


def _attendance_overview(db, today, now):
    first_month = _month_start(today)
    weekly_start = today - timedelta(days=6)
    employees = admin_attendance_service._load_employees(
        db,
        active_only=True,
    )
    employee_rows = [employee for employee, _ in employees]
    employee_ids = [employee.id for employee in employee_rows]
    attendance_by_day, leave_days = admin_attendance_service._load_records(
        db,
        employee_ids,
        first_month,
        today,
    )
    settings = get_attendance_settings(db)

    daily = {}
    monthly = {}
    for day_offset in range((today - first_month).days + 1):
        current_date = first_month + timedelta(days=day_offset)
        counts = _zero_attendance_counts()
        data_available = False

        for employee in employee_rows:
            if (
                employee.joining_date is not None
                and current_date < employee.joining_date
            ):
                continue
            record = attendance_by_day.get((employee.id, current_date))
            if record is not None and record.login_time is not None:
                data_available = True
            status, additional, _, _ = admin_attendance_service._classify_record(
                current_date,
                record,
                leave_days.get((employee.id, current_date), False),
                settings,
                now,
            )
            status_key = _ATTENDANCE_STATUS_KEYS.get(status)
            if status_key is not None:
                counts[status_key] += 1
            if status != "Late" and "Late" in additional:
                counts["late"] += 1
            if status == "Late":
                counts["_rateLate"] += 1

        current_month = (current_date.year, current_date.month)
        month_counts = monthly.setdefault(
            current_month,
            {"counts": _zero_attendance_counts(), "dataAvailable": False},
        )
        for key in (*_ATTENDANCE_KEYS, "_rateLate"):
            month_counts["counts"][key] += counts[key]
        month_counts["dataAvailable"] = (
            month_counts["dataAvailable"] or data_available
        )
        if current_date >= weekly_start:
            daily[current_date] = {
                "counts": counts,
                "dataAvailable": data_available,
            }

    def trend_point(day, counts, data_available, label):
        return {
            "date": day,
            "label": label,
            **{
                key: counts[key]
                for key in _ATTENDANCE_KEYS
            },
            "attendancePercentage": _attendance_rate(
                counts,
                data_available,
            ),
        }

    weekly = [
        trend_point(
            day,
            values["counts"],
            values["dataAvailable"],
            day.strftime("%a"),
        )
        for day, values in sorted(daily.items())
    ]
    monthly_trend = []
    for (year, month), values in sorted(monthly.items()):
        month_date = date(year, month, 1)
        monthly_trend.append(
            trend_point(
                month_date,
                values["counts"],
                values["dataAvailable"],
                month_date.strftime("%b %y"),
            )
        )

    today_counts = daily.get(
        today,
        {"counts": _zero_attendance_counts(), "dataAvailable": False},
    )
    counts = today_counts["counts"]
    present_today = (
        counts["present"]
        + counts["late"]
        + counts["halfDay"]
        + counts["incomplete"]
    )
    today_payload = {
        **trend_point(
            today,
            counts,
            today_counts["dataAvailable"],
            today.strftime("%a"),
        ),
        "activeEmployees": len(employee_rows),
        "presentToday": present_today,
        "attendanceDataAvailable": today_counts["dataAvailable"],
    }

    return {
        "today": today_payload,
        "weeklyTrend": weekly,
        "monthlyTrend": monthly_trend,
        "provisional": True,
        "attendanceNote": ATTENDANCE_NOTE,
        "presentTodayRule": PRESENT_TODAY_RULE,
    }


def _employee_overview(db, today):
    status_rows = (
        db.query(Employee.is_active, func.count(Employee.id))
        .group_by(Employee.is_active)
        .all()
    )
    total = sum(count for _, count in status_rows)
    active = sum(count for is_active, count in status_rows if is_active is True)

    department_rows = (
        db.query(
            func.coalesce(Department.department_name, "Unassigned"),
            func.count(Employee.id),
        )
        .outerjoin(Department, Employee.department_id == Department.id)
        .group_by(Department.department_name)
        .order_by(Department.department_name.asc())
        .all()
    )
    employment_type = case(
        (
            or_(
                Employee.employment_type.is_(None),
                Employee.employment_type == "",
            ),
            "Unspecified",
        ),
        else_=Employee.employment_type,
    )
    employment_rows = (
        db.query(employment_type, func.count(Employee.id))
        .group_by(employment_type)
        .order_by(employment_type.asc())
        .all()
    )
    recent_rows = (
        db.query(Employee, Department.department_name)
        .outerjoin(Department, Employee.department_id == Department.id)
        .filter(
            Employee.joining_date.is_not(None),
            Employee.joining_date <= today,
        )
        .order_by(Employee.joining_date.desc(), Employee.id.desc())
        .limit(5)
        .all()
    )
    return {
        "total": total,
        "active": active,
        "inactive": total - active,
        "departmentDistribution": [
            {"name": name or "Unassigned", "value": count}
            for name, count in department_rows
        ],
        "employmentTypeDistribution": [
            {"name": name or "Unspecified", "value": count}
            for name, count in employment_rows
        ],
        "recentlyJoined": [
            {
                "employeeId": employee.employee_id,
                "employeeName": employee.full_name,
                "designation": employee.designation,
                "department": department or "Unassigned",
                "joiningDate": employee.joining_date,
            }
            for employee, department in recent_rows
        ],
    }


def _recent_leave_requests(db, limit=5):
    rows = (
        db.query(Leave, Employee, LeaveType)
        .join(Employee, Employee.id == Leave.employee_id)
        .join(LeaveType, LeaveType.id == Leave.leave_type_id)
        .order_by(Leave.applied_date.desc(), Leave.id.desc())
        .limit(limit)
        .all()
    )
    return [
        {
            "id": leave.id,
            "employeeId": employee.employee_id,
            "employeeName": employee.full_name,
            "leaveType": leave_type.name,
            "status": leave.status,
            "fromDate": leave.from_date,
            "toDate": leave.to_date,
            "appliedDate": leave.applied_date,
        }
        for leave, employee, leave_type in rows
    ]


def _leave_overview(db, on_leave_today):
    statistics = admin_leave_service.get_leave_statistics(db)
    return {
        "totalRequests": statistics["totalRequests"],
        "pending": statistics["pending"],
        "approved": statistics["approved"],
        "rejected": statistics["rejected"],
        "onLeaveToday": on_leave_today,
        "recentRequests": _recent_leave_requests(db),
    }


def _project_overview(db, today):
    project_rows = (
        db.query(
            Project,
            func.count(Task.id),
            func.sum(
                case((Task.status == "Completed", 1), else_=0)
            ),
        )
        .outerjoin(
            Task,
            and_(
                Task.project_id == Project.id,
                Task.is_deleted.is_(False),
            ),
        )
        .group_by(Project.id)
        .order_by(Project.end_date.asc(), Project.id.asc())
        .all()
    )
    statuses = Counter(project.status for project, _, _ in project_rows)
    project_task_rows = []
    total_project_tasks = 0
    total_completed_project_tasks = 0
    for project, task_count, completed_count in project_rows:
        total_tasks = task_count or 0
        completed_tasks = completed_count or 0
        total_project_tasks += total_tasks
        total_completed_project_tasks += completed_tasks
        project_task_rows.append({
            "id": project.id,
            "name": project.name,
            "totalTasks": total_tasks,
            "completedTasks": completed_tasks,
            "completionPercentage": (
                round(completed_tasks * 100 / total_tasks, 2)
                if total_tasks
                else None
            ),
        })

    upcoming = (
        db.query(Project)
        .filter(
            Project.status != "Completed",
            Project.end_date >= today,
            Project.end_date <= today + timedelta(days=30),
        )
        .order_by(Project.end_date.asc(), Project.id.asc())
        .limit(5)
        .all()
    )
    return {
        "totalProjects": len(project_rows),
        "activeProjects": statuses.get("In Progress", 0),
        "completedProjects": statuses.get("Completed", 0),
        "statusDistribution": [
            {"name": status, "value": count}
            for status, count in sorted(statuses.items())
        ],
        "upcomingDeadlines": [
            {
                "id": project.id,
                "name": project.name,
                "status": project.status,
                "endDate": project.end_date,
            }
            for project in upcoming
        ],
        "taskCompletionPercentage": (
            round(
                total_completed_project_tasks * 100 / total_project_tasks,
                2,
            )
            if total_project_tasks
            else None
        ),
        "taskCompletionByProject": project_task_rows,
    }


def _task_overview(db, today):
    non_deleted = Task.is_deleted.is_(False)
    aggregate = (
        db.query(
            func.count(Task.id),
            func.sum(case((Task.status == "Pending", 1), else_=0)),
            func.sum(case((Task.status == "In Progress", 1), else_=0)),
            func.sum(case((Task.status == "Completed", 1), else_=0)),
            func.sum(
                case(
                    (
                        and_(
                            Task.deadline < today,
                            Task.status != "Completed",
                        ),
                        1,
                    ),
                    else_=0,
                )
            ),
            func.sum(
                case(
                    (
                        and_(
                            Task.deadline == today,
                            Task.status != "Completed",
                        ),
                        1,
                    ),
                    else_=0,
                )
            ),
        )
        .filter(non_deleted)
        .one()
    )
    total, pending, in_progress, completed, overdue, due_today = (
        int(value or 0) for value in aggregate
    )
    priorities = (
        db.query(Task.priority, func.count(Task.id))
        .filter(non_deleted)
        .group_by(Task.priority)
        .order_by(Task.priority.asc())
        .all()
    )
    upcoming = (
        db.query(Task)
        .filter(
            non_deleted,
            Task.status != "Completed",
            Task.deadline > today,
            Task.deadline <= today + timedelta(days=7),
        )
        .order_by(Task.deadline.asc(), Task.id.asc())
        .limit(5)
        .all()
    )
    return {
        "totalTasks": total,
        "pendingTasks": pending,
        "inProgressTasks": in_progress,
        "completedTasks": completed,
        "overdueTasks": overdue,
        "tasksDueToday": due_today,
        "upcomingDeadlines": [
            {
                "id": task.id,
                "title": task.title,
                "status": task.status,
                "priority": task.priority,
                "deadline": task.deadline,
            }
            for task in upcoming
        ],
        "priorityDistribution": [
            {"name": priority, "value": count}
            for priority, count in priorities
        ],
        "completionPercentage": (
            round(completed * 100 / total, 2) if total else None
        ),
    }


def _recent_announcements(db, today, limit=5):
    rows = (
        db.query(Announcement)
        .filter(
            Announcement.announcement_date <= today,
            Announcement.event_date >= today,
        )
        .order_by(Announcement.created_at.desc(), Announcement.id.desc())
        .limit(limit)
        .all()
    )
    return [
        {
            "id": item.id,
            "title": item.title,
            "category": item.category,
            "priority": item.priority,
            "announcementDate": item.announcement_date,
            "eventDate": item.event_date,
            "createdAt": item.created_at,
        }
        for item in rows
    ]


def _recent_task_assignments(db, limit=5):
    rows = (
        db.query(TaskHistory, Task, Employee)
        .join(Task, Task.id == TaskHistory.task_id)
        .join(Employee, Employee.id == TaskHistory.employee_id)
        .filter(
            Task.is_deleted.is_(False),
            TaskHistory.action.in_(("Created", "Assigned")),
        )
        .order_by(TaskHistory.changed_at.desc(), TaskHistory.id.desc())
        .limit(limit)
        .all()
    )
    return [
        {
            "taskId": task.id,
            "taskTitle": task.title,
            "employeeId": employee.employee_id,
            "employeeName": employee.full_name,
            "action": history.action,
            "occurredAt": history.changed_at,
        }
        for history, task, employee in rows
    ]


def _recent_project_memberships(db, limit=5):
    rows = (
        db.query(ProjectMember, Project, Employee)
        .join(Project, Project.id == ProjectMember.project_id)
        .join(Employee, Employee.id == ProjectMember.employee_id)
        .order_by(ProjectMember.assigned_at.desc(), ProjectMember.id.desc())
        .limit(limit)
        .all()
    )
    return [
        {
            "projectId": project.id,
            "projectName": project.name,
            "employeeId": employee.employee_id,
            "employeeName": employee.full_name,
            "occurredAt": member.assigned_at,
        }
        for member, project, employee in rows
    ]


def get_admin_dashboard(db, admin_id, now=None):
    current_time = now or datetime.now()
    today = current_time.date()
    employee = _employee_overview(db, today)
    attendance = _attendance_overview(db, today, current_time)
    leave = _leave_overview(
        db,
        attendance["today"]["onLeave"],
    )
    projects = _project_overview(db, today)
    tasks = _task_overview(db, today)
    activity = {
        "announcements": _recent_announcements(db, today),
        "taskAssignments": _recent_task_assignments(db),
        "projectMemberships": _recent_project_memberships(db),
        "leaveRequests": leave["recentRequests"],
    }
    unread_count = (
        db.query(func.count(Notification.id))
        .filter(
            Notification.recipient_role == "admin",
            Notification.is_read.is_(False),
            or_(
                Notification.recipient_id.is_(None),
                Notification.recipient_id == admin_id,
            ),
        )
        .scalar()
        or 0
    )

    return {
        "generatedAt": current_time,
        "currentDate": today,
        "summary": {
            "totalEmployees": employee["total"],
            "presentToday": attendance["today"]["presentToday"],
            "absentToday": attendance["today"]["absent"],
            "onLeaveToday": attendance["today"]["onLeave"],
            "activeProjects": projects["activeProjects"],
            "tasksDueToday": tasks["tasksDueToday"],
        },
        "employeeOverview": {
            "activeEmployees": employee["active"],
            "inactiveEmployees": employee["inactive"],
            "departmentDistribution": employee["departmentDistribution"],
            "employmentTypeDistribution": employee["employmentTypeDistribution"],
            "recentlyJoined": employee["recentlyJoined"],
        },
        "attendanceOverview": attendance,
        "leaveOverview": leave,
        "projectOverview": projects,
        "taskOverview": tasks,
        "recentActivity": activity,
        "unreadNotificationCount": unread_count,
    }
