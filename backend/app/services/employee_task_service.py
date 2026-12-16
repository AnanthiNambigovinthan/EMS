
from sqlalchemy.orm import Session
from fastapi import HTTPException

from app.models.task import Task
from app.models.employee import Employee
from app.services.task_service import record_history


def get_employee_tasks(db: Session, employee: Employee):
    """Get active tasks assigned to the logged-in employee."""

    return (
        db.query(Task)
        .filter(
            Task.employee_id == employee.id,
            Task.is_deleted.is_(False)
        )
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
        db.query(Task)
        .filter(
            Task.id == task_id,
            Task.employee_id == employee.id,
            Task.is_deleted.is_(False)
        )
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

        db.commit()
        db.refresh(task)

        return task

    except Exception:
        db.rollback()
        raise
