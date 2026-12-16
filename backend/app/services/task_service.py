from fastapi import HTTPException
from sqlalchemy import func, text
from sqlalchemy.orm import Session
from sqlalchemy.exc import (
    IntegrityError,
    SQLAlchemyError,
    OperationalError
)

from app.models.task import Task
from app.models.task_member import TaskMember
from app.models.task_history import TaskHistory
from app.models.project_member import ProjectMember

from app.schemas.task import (
    TaskCreate,
    TaskUpdate,
    TaskStatusUpdate
)

from app.services.transaction_lock import (
    lock_employees,
    lock_projects
)
from app.services.notification_service import create_event_notifications


# ========================================
# HANDLE DATABASE ERRORS
# ========================================

def handle_database_error(db, error, message):

    db.rollback()

    if isinstance(error, IntegrityError):

        raise HTTPException(
            status_code=409,
            detail="Database record conflict. Refresh and try again."
        )

    if isinstance(error, OperationalError):

        args = getattr(error.orig, "args", ())

        if args and args[0] in (1205, 1213):

            raise HTTPException(
                status_code=409,
                detail="Concurrent operation detected. Please try again."
            )

    print("TASK SERVICE ERROR:", type(error).__name__)

    raise HTTPException(
        status_code=500,
        detail=message
    )


# ========================================
# VALIDATE EMPLOYEE
# ========================================

def validate_employee(
    db: Session,
    employee_id: int
):

    employees = lock_employees(
        db,
        [employee_id]
    )

    if not employees[0]["is_active"]:

        raise HTTPException(
            status_code=400,
            detail=f"Employee {employee_id} is inactive"
        )


# ========================================
# VALIDATE PROJECT MEMBERSHIP
# ========================================

def validate_project(
    db: Session,
    project_id: int | None,
    employee_id: int
):

    if project_id is None:
        return

    lock_projects(db, [project_id])

    member = (
        db.query(ProjectMember)
        .filter(
            ProjectMember.project_id == project_id,
            ProjectMember.employee_id == employee_id
        )
        .populate_existing()
        .with_for_update()
        .first()
    )

    if not member:

        raise HTTPException(
            status_code=400,
            detail=(
                f"Employee {employee_id} is not "
                "assigned to this project"
            )
        )


# ========================================
# VALIDATE MULTIPLE EMPLOYEES
# ========================================

def validate_employees(
    db: Session,
    employee_ids: list[int],
    project_id: int | None
):

    if not employee_ids:

        raise HTTPException(
            status_code=400,
            detail="Select at least one employee"
        )

    if len(employee_ids) != len(set(employee_ids)):

        raise HTTPException(
            status_code=400,
            detail="Duplicate employees are not allowed"
        )

    employees = lock_employees(
        db,
        employee_ids
    )

    inactive_ids = [
        employee["id"]
        for employee in employees
        if not employee["is_active"]
    ]

    if inactive_ids:

        raise HTTPException(
            status_code=400,
            detail=f"Inactive employees: {inactive_ids}"
        )

    if project_id is not None:

        lock_projects(db, [project_id])

        for employee_id in sorted(employee_ids):

            validate_project(
                db,
                project_id,
                employee_id
            )


# ========================================
# GET TASK MEMBERS
# ========================================

def get_task_members(
    db: Session,
    task_id: int,
    lock: bool = False
):

    query = (
        db.query(TaskMember)
        .filter(TaskMember.task_id == task_id)
        .order_by(TaskMember.employee_id)
    )

    if lock:

        query = (
            query
            .populate_existing()
            .with_for_update()
        )

    return query.all()


# ========================================
# GET ASSIGNED EMPLOYEE IDS
# ========================================

def get_assigned_employee_ids(
    db: Session,
    task: Task,
    lock: bool = False
):

    members = get_task_members(
        db,
        task.id,
        lock=lock
    )

    employee_ids = [
        member.employee_id
        for member in members
    ]

    # LEGACY SINGLE EMPLOYEE SUPPORT

    if not employee_ids:

        employee_ids = [task.employee_id]

    elif task.employee_id not in employee_ids:

        raise HTTPException(
            status_code=409,
            detail=(
                "Task assignment records are inconsistent. "
                "Contact the administrator."
            )
        )

    return employee_ids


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

    return (
        db.query(Task)
        .filter(Task.is_deleted.is_(False))
        .order_by(Task.id.desc())
        .all()
    )


# ========================================
# GET SINGLE TASK
# ========================================

def get_task(
    db: Session,
    task_id: int,
    lock: bool = False
):

    query = db.query(Task).filter(
        Task.id == task_id,
        Task.is_deleted.is_(False)
    )

    if lock:

        query = (
            query
            .populate_existing()
            .with_for_update()
        )

    task = query.first()

    if not task:

        raise HTTPException(
            status_code=404,
            detail="Task not found"
        )

    return task


# ========================================
# LOCK TASK AND RELATED RECORDS
# ========================================

def lock_task_context(
    db: Session,
    task_id: int,
    new_employee_ids: list[int] | None = None,
    new_project_id: int | None = None
):

    # DISCOVER CURRENT ASSIGNMENTS

    existing_task = get_task(db, task_id)

    old_project_id = existing_task.project_id

    old_primary_id = existing_task.employee_id

    old_employee_ids = set(
        get_assigned_employee_ids(
            db,
            existing_task
        )
    )

    # LOCK OLD AND NEW EMPLOYEES FIRST

    all_employee_ids = (
        old_employee_ids |
        set(new_employee_ids or [])
    )

    lock_employees(
        db,
        sorted(all_employee_ids)
    )

    # LOCK OLD AND NEW PROJECTS SECOND

    project_ids = {
        project_id
        for project_id in [
            old_project_id,
            new_project_id
        ]
        if project_id is not None
    }

    lock_projects(
        db,
        sorted(project_ids)
    )

    # LOCK TASK THIRD

    task = get_task(
        db,
        task_id,
        lock=True
    )

    # READ CURRENT ASSIGNMENTS

    current_employee_ids = set(
        get_assigned_employee_ids(
            db,
            task,
            lock=True
        )
    )

    # DETECT CONCURRENT ASSIGNMENT CHANGES

    if (
        old_employee_ids != current_employee_ids
        or old_project_id != task.project_id
        or old_primary_id != task.employee_id
    ):

        raise HTTPException(
            status_code=409,
            detail=(
                "Task assignments changed during "
                "this operation. Refresh and try again."
            )
        )

    return task, current_employee_ids


# ========================================
# CREATE TASK
# ========================================

def create_task(
    db: Session,
    task_data: TaskCreate
):

    try:

        employee_ids = task_data.employee_ids

        validate_employees(
            db,
            employee_ids,
            task_data.project_id
        )

        task_fields = task_data.model_dump(
            exclude={"employee_ids"}
        )

        task = Task(
            **task_fields,
            status="Pending",
            is_deleted=False
        )

        db.add(task)
        db.flush()

        # ASSIGN ALL SELECTED EMPLOYEES

        for employee_id in sorted(employee_ids):

            db.add(
                TaskMember(
                    task_id=task.id,
                    employee_id=employee_id
                )
            )

            record_history(
                db=db,
                task_id=task.id,
                employee_id=employee_id,
                action="Created",
                new_status="Pending",
                remarks="Task created and assigned"
            )

        create_event_notifications(
            db,
            recipient_ids=employee_ids,
            recipient_role="employee",
            notification_type="task_assigned",
            title="New task assigned",
            message=f"Task #{task.id} ({task.title}) has been assigned to you.",
            setting_key="new_task",
        )

        db.commit()
        db.refresh(task)

        return task

    except HTTPException:

        db.rollback()
        raise

    except SQLAlchemyError as error:

        handle_database_error(
            db,
            error,
            "Unable to create task"
        )


# ========================================
# UPDATE TASK
# ========================================

def update_task(
    db: Session,
    task_id: int,
    task_data: TaskUpdate
):

    try:

        task, old_employee_ids = lock_task_context(
            db,
            task_id,
            new_employee_ids=task_data.employee_ids,
            new_project_id=task_data.project_id
        )

        old_status = task.status
        old_deadline = task.deadline

        new_employee_ids = set(
            task_data.employee_ids
        )

        # PROTECT MULTIPLE ASSIGNMENTS
        # FROM OLD SINGLE EMPLOYEE CLIENTS

        if (
            len(old_employee_ids) > 1
            and "employee_ids"
            not in task_data.model_fields_set
        ):

            raise HTTPException(
                status_code=409,
                detail=(
                    "This task has multiple employees. "
                    "Use the multiple employee "
                    "assignment form to edit it."
                )
            )

        validate_employees(
            db,
            task_data.employee_ids,
            task_data.project_id
        )

        # GET CURRENT MEMBER RECORDS

        existing_members = get_task_members(
            db,
            task.id,
            lock=True
        )

        existing_member_ids = {
            member.employee_id
            for member in existing_members
        }

        # UPDATE COMMON TASK FIELDS

        task_fields = task_data.model_dump(
            exclude={"employee_ids"}
        )

        for key, value in task_fields.items():

            setattr(task, key, value)

        # IDENTIFY ASSIGNMENT CHANGES

        added_employees = (
            new_employee_ids - old_employee_ids
        )

        removed_employees = (
            old_employee_ids - new_employee_ids
        )

        retained_employees = (
            old_employee_ids & new_employee_ids
        )

        # REMOVE UNSELECTED EMPLOYEES

        for member in existing_members:

            if member.employee_id not in new_employee_ids:

                db.delete(member)

        # ADD NEW OR MISSING EMPLOYEES

        for employee_id in sorted(
            new_employee_ids - existing_member_ids
        ):

            db.add(
                TaskMember(
                    task_id=task.id,
                    employee_id=employee_id
                )
            )

        # RECORD REMOVED EMPLOYEES

        for employee_id in sorted(removed_employees):

            record_history(
                db=db,
                task_id=task.id,
                employee_id=employee_id,
                action="Unassigned",
                old_status=old_status,
                remarks="Employee removed from task"
            )

        # RECORD NEW EMPLOYEES

        for employee_id in sorted(added_employees):

            record_history(
                db=db,
                task_id=task.id,
                employee_id=employee_id,
                action="Assigned",
                new_status=task.status,
                remarks="Employee assigned to task"
            )

        # RECORD RETAINED EMPLOYEES

        for employee_id in sorted(retained_employees):

            record_history(
                db=db,
                task_id=task.id,
                employee_id=employee_id,
                action="Updated",
                old_status=old_status,
                new_status=task.status,
                remarks="Task details updated"
            )

        if added_employees:
            create_event_notifications(
                db,
                recipient_ids=added_employees,
                recipient_role="employee",
                notification_type="task_assigned",
                title="New task assigned",
                message=f"Task #{task.id} ({task.title}) has been assigned to you.",
                setting_key="new_task",
            )

        if removed_employees:
            create_event_notifications(
                db,
                recipient_ids=removed_employees,
                recipient_role="employee",
                notification_type="task_reassigned",
                title="Task assignment updated",
                message=(
                    f"Task #{task.id} ({task.title}) is no longer assigned to you."
                ),
                setting_key="new_task",
            )

        if old_status != task.status:
            create_event_notifications(
                db,
                recipient_ids=new_employee_ids,
                recipient_role="employee",
                notification_type="task_status",
                title="Task status updated",
                message=(
                    f"Task #{task.id} ({task.title}) changed from "
                    f"{old_status} to {task.status}."
                ),
                setting_key="task_status",
            )

        if old_deadline != task.deadline:
            create_event_notifications(
                db,
                recipient_ids=new_employee_ids,
                recipient_role="employee",
                notification_type="task_deadline",
                title="Task deadline updated",
                message=(
                    f"Task #{task.id} ({task.title}) is now due "
                    f"{task.deadline.isoformat()}."
                ),
                setting_key="task_deadline",
            )

        db.commit()
        db.refresh(task)

        return task

    except HTTPException:

        db.rollback()
        raise

    except SQLAlchemyError as error:

        handle_database_error(
            db,
            error,
            "Unable to update task"
        )


# ========================================
# UPDATE SHARED TASK STATUS
# ========================================

def update_task_status(
    db: Session,
    task_id: int,
    status_data: TaskStatusUpdate
):

    try:

        task, employee_ids = lock_task_context(
            db,
            task_id
        )

        old_status = task.status

        # PREVENT DUPLICATE STATUS HISTORY

        if old_status == status_data.status:

            db.commit()
            db.refresh(task)

            return task

        # VALIDATE BEFORE REOPENING TASK

        if status_data.status in [
            "Pending",
            "In Progress"
        ]:

            validate_employees(
                db,
                sorted(employee_ids),
                task.project_id
            )

        # UPDATE ONE SHARED STATUS

        task.status = status_data.status

        # RECORD STATUS FOR EVERY EMPLOYEE

        for employee_id in sorted(employee_ids):

            record_history(
                db=db,
                task_id=task.id,
                employee_id=employee_id,
                action="Status Updated",
                old_status=old_status,
                new_status=task.status,
                remarks=status_data.remarks
            )

        create_event_notifications(
            db,
            recipient_ids=employee_ids,
            recipient_role="employee",
            notification_type="task_status",
            title="Task status updated",
            message=(
                f"Task #{task.id} ({task.title}) changed from "
                f"{old_status} to {task.status}."
            ),
            setting_key="task_status",
        )

        db.commit()
        db.refresh(task)

        return task

    except HTTPException:

        db.rollback()
        raise

    except SQLAlchemyError as error:

        handle_database_error(
            db,
            error,
            "Unable to update task status"
        )


# ========================================
# GET EMPLOYEE TASKS
# ========================================

def get_employee_tasks(
    db: Session,
    employee_id: int
):

    return (
        db.query(Task)
        .filter(
            Task.is_deleted.is_(False),
            (
                Task.members.any(
                    TaskMember.employee_id == employee_id
                )
                |
                (
                    ~Task.members.any()
                    &
                    (Task.employee_id == employee_id)
                )
            )
        )
        .order_by(Task.deadline.asc())
        .all()
    )


# ========================================
# GET SINGLE TASK HISTORY
# ========================================

def get_task_history(
    db: Session,
    task_id: int
):

    task = db.query(Task).filter(
        Task.id == task_id
    ).first()

    if not task:

        raise HTTPException(
            status_code=404,
            detail="Task not found"
        )

    return (
        db.query(TaskHistory)
        .filter(TaskHistory.task_id == task_id)
        .order_by(
            TaskHistory.changed_at.desc(),
            TaskHistory.id.desc()
        )
        .all()
    )


# ========================================
# GET EMPLOYEE TASK HISTORY
# ========================================

def get_employee_task_history(
    db: Session,
    employee_id: int,
    include_deleted: bool = True,
):

    query = (
        db.query(TaskHistory)
        .filter(
            TaskHistory.employee_id == employee_id
        )
    )
    if not include_deleted:
        query = query.join(
            Task,
            TaskHistory.task_id == Task.id,
        ).filter(Task.is_deleted.is_(False))

    return query.order_by(
        TaskHistory.changed_at.desc(),
        TaskHistory.id.desc(),
    ).all()


# ========================================
# DELETE TASK - SOFT DELETE
# ========================================

def delete_task(
    db: Session,
    task_id: int
):

    try:

        task, employee_ids = lock_task_context(
            db,
            task_id
        )

        # SOFT DELETE TASK

        task.is_deleted = True
        task.deleted_at = func.now()

        # PRESERVE HISTORY FOR ALL EMPLOYEES

        for employee_id in sorted(employee_ids):

            record_history(
                db=db,
                task_id=task.id,
                employee_id=employee_id,
                action="Deleted",
                old_status=task.status,
                new_status=task.status,
                remarks="Task deleted successfully"
            )

        db.commit()

        return {
            "message": "Task deleted successfully",
            "id": task_id
        }

    except HTTPException:

        db.rollback()
        raise

    except SQLAlchemyError as error:

        handle_database_error(
            db,
            error,
            "Unable to delete task"
        )