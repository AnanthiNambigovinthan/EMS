
from fastapi import HTTPException
from sqlalchemy import text, func
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from app.models.task import Task
from app.models.task_history import TaskHistory
from app.models.project import Project
from app.models.project_member import ProjectMember

from app.schemas.task import (
    TaskCreate,
    TaskUpdate,
    TaskStatusUpdate
)


# ========================================
# VALIDATE EMPLOYEE
# ========================================

def validate_employee(db: Session, employee_id: int):

    query = text("""
        SELECT id
        FROM employees
        WHERE id = :employee_id
        AND is_active = 1
    """)

    employee = db.execute(
        query,
        {"employee_id": employee_id}
    ).first()

    if not employee:
        raise HTTPException(
            status_code=400,
            detail="Employee does not exist or is inactive"
        )


# ========================================
# VALIDATE PROJECT AND MEMBERSHIP
# ========================================

def validate_project(
    db: Session,
    project_id: int | None,
    employee_id: int
):

    if project_id is None:
        return

    project = db.query(Project).filter(
        Project.id == project_id
    ).first()

    if not project:
        raise HTTPException(
            status_code=404,
            detail="Project not found"
        )

    member = db.query(ProjectMember).filter(
        ProjectMember.project_id == project_id,
        ProjectMember.employee_id == employee_id
    ).first()

    if not member:
        raise HTTPException(
            status_code=400,
            detail="Employee is not assigned to this project"
        )


# ========================================
# RECORD TASK HISTORY
# ========================================

def record_history(
    db: Session,
    task_id: int,
    employee_id: int,
    action: str,
    old_status: str | None = None,
    new_status: str | None = None,
    remarks: str | None = None
):

    history = TaskHistory(
        task_id=task_id,
        employee_id=employee_id,
        action=action,
        old_status=old_status,
        new_status=new_status,
        remarks=remarks
    )

    db.add(history)


# ========================================
# GET ALL TASKS
# ========================================

def get_all_tasks(db: Session):

    return db.query(Task).filter(
        Task.is_deleted.is_(False)
    ).order_by(
        Task.id.desc()
    ).all()


# ========================================
# GET SINGLE TASK
# ========================================

def get_task(db: Session, task_id: int):

    task = db.query(Task).filter(
        Task.id == task_id,
        Task.is_deleted.is_(False)
    ).first()

    if not task:
        raise HTTPException(
            status_code=404,
            detail="Task not found"
        )

    return task


# ========================================
# CREATE TASK
# ========================================

def create_task(
    db: Session,
    task_data: TaskCreate
):

    validate_employee(
        db,
        task_data.employee_id
    )

    validate_project(
        db,
        task_data.project_id,
        task_data.employee_id
    )

    try:

        task = Task(
            **task_data.model_dump(),
            status="Pending",
            is_deleted=False
        )

        db.add(task)

        # Generate task ID before recording history
        db.flush()

        record_history(
            db=db,
            task_id=task.id,
            employee_id=task.employee_id,
            action="Created",
            new_status="Pending",
            remarks="Task created and assigned"
        )

        db.commit()
        db.refresh(task)

        return task

    except IntegrityError:

        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Task creation conflict"
        )

    except SQLAlchemyError as e:

        db.rollback()

        print("TASK CREATION ERROR:", type(e).__name__)
        print("ERROR DETAILS:", getattr(e, "orig", e))

        raise HTTPException(
            status_code=500,
            detail="Unable to create task"
        )


# ========================================
# UPDATE TASK
# ========================================

def update_task(
    db: Session,
    task_id: int,
    task_data: TaskUpdate
):

    task = get_task(db, task_id)

    validate_employee(
        db,
        task_data.employee_id
    )

    validate_project(
        db,
        task_data.project_id,
        task_data.employee_id
    )

    old_status = task.status
    old_employee_id = task.employee_id

    try:

        for key, value in task_data.model_dump().items():

            setattr(task, key, value)

        record_history(
            db=db,
            task_id=task.id,
            employee_id=task.employee_id,
            action="Updated",
            old_status=old_status,
            new_status=task.status,
            remarks="Task details updated"
        )

        # Record employee reassignment

        if old_employee_id != task.employee_id:

            record_history(
                db=db,
                task_id=task.id,
                employee_id=old_employee_id,
                action="Unassigned",
                old_status=old_status,
                remarks="Task reassigned to another employee"
            )

            record_history(
                db=db,
                task_id=task.id,
                employee_id=task.employee_id,
                action="Reassigned",
                new_status=task.status,
                remarks=(
                    f"Task reassigned from employee "
                    f"{old_employee_id}"
                )
            )

        db.commit()
        db.refresh(task)

        return task

    except IntegrityError:

        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Task update conflict"
        )

    except SQLAlchemyError as e:

        db.rollback()

        print("TASK UPDATE ERROR:", str(e))

        raise HTTPException(
            status_code=500,
            detail="Unable to update task"
        )


# ========================================
# UPDATE TASK STATUS
# ========================================

def update_task_status(
    db: Session,
    task_id: int,
    status_data: TaskStatusUpdate
):

    task = get_task(db, task_id)

    old_status = task.status

    if old_status == status_data.status:
        return task

    try:

        task.status = status_data.status

        record_history(
            db=db,
            task_id=task.id,
            employee_id=task.employee_id,
            action="Status Updated",
            old_status=old_status,
            new_status=task.status,
            remarks=status_data.remarks
        )

        db.commit()
        db.refresh(task)

        return task

    except SQLAlchemyError as e:

        db.rollback()

        print("TASK STATUS UPDATE ERROR:", str(e))

        raise HTTPException(
            status_code=500,
            detail="Unable to update task status"
        )


# ========================================
# GET EMPLOYEE TASKS
# ========================================

def get_employee_tasks(
    db: Session,
    employee_id: int
):

    return db.query(Task).filter(
        Task.employee_id == employee_id,
        Task.is_deleted.is_(False)
    ).order_by(
        Task.deadline.asc()
    ).all()


# ========================================
# GET SINGLE TASK HISTORY
# ========================================

def get_task_history(
    db: Session,
    task_id: int
):

    # Include deleted tasks when checking history

    task = db.query(Task).filter(
        Task.id == task_id
    ).first()

    if not task:
        raise HTTPException(
            status_code=404,
            detail="Task not found"
        )

    return db.query(TaskHistory).filter(
        TaskHistory.task_id == task_id
    ).order_by(
        TaskHistory.changed_at.desc(),
        TaskHistory.id.desc()
    ).all()


# ========================================
# GET EMPLOYEE TASK HISTORY
# ========================================

def get_employee_task_history(
    db: Session,
    employee_id: int
):

    return db.query(TaskHistory).filter(
        TaskHistory.employee_id == employee_id
    ).order_by(
        TaskHistory.changed_at.desc(),
        TaskHistory.id.desc()
    ).all()


# ========================================
# DELETE TASK - SOFT DELETE
# ========================================

def delete_task(
    db: Session,
    task_id: int
):

    try:

        # Find an active task and lock the row

        task = db.query(Task).filter(
            Task.id == task_id,
            Task.is_deleted.is_(False)
        ).with_for_update().first()

        if not task:
            raise HTTPException(
                status_code=404,
                detail="Task not found or already deleted"
            )

        # Mark task as deleted

        task.is_deleted = True
        task.deleted_at = func.now()

        # Record deletion history

        record_history(
            db=db,
            task_id=task.id,
            employee_id=task.employee_id,
            action="Deleted",
            old_status=task.status,
            new_status=task.status,
            remarks="Task deleted successfully"
        )

        # Save task and history together

        db.commit()

        return {
            "message": "Task deleted successfully",
            "id": task_id
        }

    except HTTPException:

        db.rollback()
        raise

    except SQLAlchemyError as e:

        db.rollback()

        print("TASK DELETE ERROR:", type(e).__name__)
        print("ERROR DETAILS:", getattr(e, "orig", e))

        raise HTTPException(
            status_code=500,
            detail="Unable to delete task"
        )
