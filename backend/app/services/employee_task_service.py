
from sqlalchemy import and_, or_
from sqlalchemy.orm import Session
from fastapi import HTTPException

from app.models.task import Task
from app.models.task_member import TaskMember
from app.models.employee import Employee
from app.services.task_service import (
    get_assigned_employee_ids,
    record_history,
)
from app.services.notification_service import create_event_notifications


def _employee_task_query(db: Session, employee: Employee):
    return db.query(Task).filter(
        Task.is_deleted.is_(False),
        or_(
            Task.members.any(
                TaskMember.employee_id == employee.id
            ),
            and_(
                ~Task.members.any(),
                Task.employee_id == employee.id,
            ),
        ),
    )


def get_employee_tasks(db: Session, employee: Employee):
    """Get active tasks assigned to the logged-in employee."""

    return (
        _employee_task_query(db, employee)
        .order_by(Task.created_at.desc())
        .all()
    )


def get_employee_task_by_id(
    db: Session,
    employee: Employee,
    task_id: int
):
    """Get one active task belonging to the employee."""

    task = (
        _employee_task_query(db, employee)
        .filter(Task.id == task_id)
        .first()
    )

    if not task:
        raise HTTPException(
            status_code=404,
            detail="Task not found"
        )

    return task


def update_employee_task_status(
    db: Session,
    employee: Employee,
    task_id: int,
    status: str
):
    """Update employee task status and record task history."""

    allowed_statuses = [
        "Pending",
        "In Progress",
        "Completed"
    ]

    if status not in allowed_statuses:
        raise HTTPException(
            status_code=400,
            detail="Invalid task status"
        )

    task = get_employee_task_by_id(
        db,
        employee,
        task_id
    )

    old_status = task.status

    if old_status == status:
        return task

    try:
        task.status = status

        record_history(
            db=db,
            task_id=task.id,
            employee_id=employee.id,
            action="Status Updated",
            old_status=old_status,
            new_status=status,
            remarks="Employee updated task status"
        )

        create_event_notifications(
            db,
            recipient_ids=get_assigned_employee_ids(db, task),
            recipient_role="employee",
            notification_type="task_status",
            title="Task status updated",
            message=(
                f"Task #{task.id} ({task.title}) changed from "
                f"{old_status} to {status}."
            ),
            setting_key="task_status",
        )

        db.commit()
        db.refresh(task)

        return task

    except Exception:
        db.rollback()
        raise
