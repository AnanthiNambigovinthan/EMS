from fastapi import HTTPException
from sqlalchemy import text, bindparam
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError, IntegrityError

from app.models.project_member import ProjectMember
from app.schemas.project_member import ProjectMemberCreate
from app.services.project_service import get_project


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

    get_project(db, project_id)

    employee_ids = member_data.employee_ids

    query = text("""
        SELECT id
        FROM employees
        WHERE id IN :employee_ids
        AND is_active = 1
    """).bindparams(
        bindparam("employee_ids", expanding=True)
    )

    valid_ids = set(
        db.execute(
            query,
            {"employee_ids": employee_ids}
        ).scalars().all()
    )

    invalid_ids = set(employee_ids) - valid_ids

    if invalid_ids:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid or inactive employees: {sorted(invalid_ids)}"
        )

    existing_ids = {
        member.employee_id
        for member in db.query(ProjectMember)
        .filter(ProjectMember.project_id == project_id)
        .all()
    }

    new_ids = [
        employee_id
        for employee_id in employee_ids
        if employee_id not in existing_ids
    ]

    try:

        for employee_id in new_ids:

            member = ProjectMember(
                project_id=project_id,
                employee_id=employee_id
            )

            db.add(member)

        db.commit()

        return {
            "message": "Employee assignment completed",
            "project_id": project_id,
            "assigned_count": len(new_ids),
            "skipped_count": len(employee_ids) - len(new_ids)
        }

    except IntegrityError:

        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Assignment conflict. Refresh and try again."
        )

    except SQLAlchemyError:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to assign employees"
        )


# ========================================
# REMOVE EMPLOYEE FROM PROJECT
# ========================================

def remove_employee(
    db: Session,
    project_id: int,
    employee_id: int
):

    get_project(db, project_id)

    member = (
        db.query(ProjectMember)
        .filter(
            ProjectMember.project_id == project_id,
            ProjectMember.employee_id == employee_id
        )
        .first()
    )

    if not member:
        raise HTTPException(
            status_code=404,
            detail="Employee assignment not found"
        )

    try:

        # Check for active tasks assigned to this employee
        active_tasks_query = text("""
            SELECT COUNT(*)
            FROM tasks
            WHERE project_id = :project_id
            AND employee_id = :employee_id
            AND is_deleted = 0
            AND status IN ('Pending', 'In Progress')
        """)

        active_task_count = db.execute(
            active_tasks_query,
            {
                "project_id": project_id,
                "employee_id": employee_id
            }
        ).scalar_one()

        # Block removal if active tasks exist
        if active_task_count > 0:

            raise HTTPException(
                status_code=409,
                detail=(
                    f"Cannot remove employee. "
                    f"This employee has {active_task_count} "
                    f"active task(s) in this project. "
                    f"Complete or reassign the tasks first."
                )
            )

        # Remove employee if no active tasks exist
        db.delete(member)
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
            detail="Employee assignment has related records"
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