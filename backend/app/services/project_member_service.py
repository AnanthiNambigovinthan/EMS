from fastapi import HTTPException
from sqlalchemy import text
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError, IntegrityError

from app.models.project_member import ProjectMember
from app.schemas.project_member import ProjectMemberCreate
from app.services.project_service import get_project

from app.services.transaction_lock import (
    lock_employees,
    lock_projects,
    validate_active_employees,
    get_active_task_ids
)
from app.services.notification_service import create_event_notifications


# ========================================
# GET ALL ACTIVE EMPLOYEES
# ========================================

def get_available_employees(db: Session):

    query = text("""
        SELECT
            id,
            employee_id,
            full_name,
            designation
        FROM employees
        WHERE is_active = 1
        ORDER BY full_name
    """)

    result = db.execute(query).mappings().all()

    return [dict(row) for row in result]


# ========================================
# GET ASSIGNED PROJECT MEMBERS
# ========================================

def get_project_members(
    db: Session,
    project_id: int
):

    get_project(db, project_id)

    query = text("""
        SELECT
            pm.id,
            pm.project_id,
            pm.employee_id,
            pm.assigned_at,
            e.employee_id AS employee_code,
            e.full_name,
            e.designation
        FROM project_members pm
        INNER JOIN employees e
            ON pm.employee_id = e.id
        WHERE pm.project_id = :project_id
        ORDER BY e.full_name
    """)

    result = db.execute(
        query,
        {"project_id": project_id}
    ).mappings().all()

    return [dict(row) for row in result]


# ========================================
# ASSIGN EMPLOYEES TO PROJECT
# ========================================

def assign_employees(
    db: Session,
    project_id: int,
    member_data: ProjectMemberCreate
):

    try:

        employee_ids = member_data.employee_ids

        # VALIDATE EMPLOYEE SELECTION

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

        # LOCK AND VALIDATE EMPLOYEES

        validate_active_employees(
            db,
            employee_ids
        )

        # LOCK PROJECT

        lock_projects(
            db,
            [project_id]
        )

        # GET CURRENT PROJECT MEMBERS

        existing_members = (
            db.query(ProjectMember)
            .filter(
                ProjectMember.project_id == project_id
            )
            .order_by(ProjectMember.employee_id)
            .populate_existing()
            .with_for_update()
            .all()
        )

        existing_ids = {
            member.employee_id
            for member in existing_members
        }

        # FILTER NEW EMPLOYEES

        new_ids = [
            employee_id
            for employee_id in sorted(employee_ids)
            if employee_id not in existing_ids
        ]

        # ASSIGN NEW EMPLOYEES

        for employee_id in new_ids:

            member = ProjectMember(
                project_id=project_id,
                employee_id=employee_id
            )

            db.add(member)

        if new_ids:
            project = get_project(db, project_id)
            create_event_notifications(
                db,
                recipient_ids=new_ids,
                recipient_role="employee",
                notification_type="project_assigned",
                title="Project assignment updated",
                message=(
                    f"You have been assigned to project #{project.id} "
                    f"({project.name})."
                ),
                setting_key="project_status",
            )

        # SAVE AND RELEASE LOCKS

        db.commit()

        return {
            "message": "Employee assignment completed",
            "project_id": project_id,
            "assigned_count": len(new_ids),
            "skipped_count": (
                len(employee_ids) - len(new_ids)
            )
        }

    except HTTPException:

        db.rollback()

        raise

    except IntegrityError:

        db.rollback()

        raise HTTPException(
            status_code=409,
            detail=(
                "Assignment conflict. "
                "Refresh and try again."
            )
        )

    except SQLAlchemyError:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to assign employees"
        )


# ========================================
# REMOVE EMPLOYEE FROM PROJECT
# SUPPORT MULTIPLE TASK ASSIGNMENTS
# ========================================

def remove_employee(
    db: Session,
    project_id: int,
    employee_id: int
):

    try:

        # LOCK EMPLOYEE

        lock_employees(
            db,
            [employee_id]
        )

        # LOCK PROJECT

        lock_projects(
            db,
            [project_id]
        )

        # FIND AND LOCK PROJECT MEMBER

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
                status_code=404,
                detail="Employee assignment not found"
            )

        # CHECK ACTIVE TASKS
        # SUPPORT PRIMARY AND ADDITIONAL EMPLOYEES

        active_task_ids = get_active_task_ids(
            db,
            employee_id,
            project_id
        )

        active_task_count = len(active_task_ids)

        # BLOCK REMOVAL IF ACTIVE TASKS EXIST

        if active_task_count > 0:

            raise HTTPException(
                status_code=409,
                detail=(
                    "Cannot remove employee. "
                    f"This employee has {active_task_count} "
                    "active task(s) in this project. "
                    "Complete or reassign the tasks first."
                )
            )

        # REMOVE PROJECT MEMBER

        db.delete(member)

        # SAVE AND RELEASE LOCKS

        db.commit()

        return {
            "message": "Employee removed successfully",
            "project_id": project_id,
            "employee_id": employee_id
        }

    except HTTPException:

        db.rollback()

        raise

    except IntegrityError:

        db.rollback()

        raise HTTPException(
            status_code=409,
            detail=(
                "Employee assignment has related records"
            )
        )

    except SQLAlchemyError:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to remove employee"
        )


# ========================================
# GET PROJECTS ASSIGNED TO EMPLOYEE
# ========================================

def get_employee_projects(
    db: Session,
    employee_id: int
):

    query = text("""
        SELECT
            p.id,
            p.name,
            p.description,
            p.start_date AS startDate,
            p.end_date AS endDate,
            p.status,
            pm.assigned_at
        FROM projects p
        INNER JOIN project_members pm
            ON p.id = pm.project_id
        WHERE pm.employee_id = :employee_id
        ORDER BY p.id DESC
    """)

    result = db.execute(
        query,
        {"employee_id": employee_id}
    ).mappings().all()

    return [dict(row) for row in result]