from sqlalchemy import text
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError, IntegrityError
from fastapi import HTTPException

from app.models.project import Project

from app.schemas.project import (
    ProjectCreate,
    ProjectUpdate
)

from app.services.transaction_lock import (
    lock_employees,
    lock_projects
)


# ==================================
# GET ALL PROJECTS
# ==================================

def get_all_projects(db: Session):

    return (
        db.query(Project)
        .order_by(Project.id.desc())
        .all()
    )


# ==================================
# GET SINGLE PROJECT
# ==================================

def get_project(
    db: Session,
    project_id: int,
    lock: bool = False
):

    query = db.query(Project).filter(
        Project.id == project_id
    )

    if lock:

        query = (
            query
            .populate_existing()
            .with_for_update()
        )

    project = query.first()

    if not project:

        raise HTTPException(
            status_code=404,
            detail="Project not found"
        )

    return project


# ==================================
# GET PROJECT EMPLOYEE IDS
# ==================================

def get_project_employee_ids(
    db: Session,
    project_id: int,
    lock: bool = False
):

    query = """
        SELECT employee_id
        FROM project_members
        WHERE project_id = :project_id
        ORDER BY employee_id
    """

    if lock:

        query += " FOR UPDATE"

    return db.execute(
        text(query),
        {"project_id": project_id}
    ).scalars().all()


# ==================================
# LOCK PROJECT AND EMPLOYEES
# ==================================

def lock_project_with_employees(
    db: Session,
    project_id: int
):

    # DISCOVER EXISTING PROJECT MEMBERS

    employee_ids = get_project_employee_ids(
        db,
        project_id
    )

    # LOCK EMPLOYEES FIRST

    employees = lock_employees(
        db,
        employee_ids
    )

    # LOCK PROJECT SECOND

    lock_projects(
        db,
        [project_id]
    )

    # READ CURRENT PROJECT MEMBERS

    current_employee_ids = get_project_employee_ids(
        db,
        project_id,
        lock=True
    )

    # CHECK WHETHER MEMBERSHIP CHANGED
    # WHILE ACQUIRING LOCKS

    if set(employee_ids) != set(current_employee_ids):

        raise HTTPException(
            status_code=409,
            detail=(
                "Project members changed during "
                "this operation. Refresh and try again."
            )
        )

    project = get_project(
        db,
        project_id,
        lock=True
    )

    return project, employees


# ==================================
# VALIDATE PROJECT EMPLOYEES
# ==================================

def validate_project_employees(
    db: Session,
    project_id: int
):

    query = text("""
        SELECT e.id
        FROM project_members pm
        INNER JOIN employees e
            ON e.id = pm.employee_id
        WHERE pm.project_id = :project_id
        AND (
            e.is_active = 0
            OR e.is_active IS NULL
        )
        ORDER BY e.id
        FOR UPDATE
    """)

    inactive_employee_ids = db.execute(
        query,
        {"project_id": project_id}
    ).scalars().all()

    if inactive_employee_ids:

        raise HTTPException(
            status_code=409,
            detail=(
                "Cannot activate project. "
                "This project contains inactive "
                "employees. Remove or reactivate "
                "those employees first."
            )
        )


# ==================================
# CREATE PROJECT
# ==================================

def create_project(
    db: Session,
    project_data: ProjectCreate
):

    try:

        new_project = Project(
            name=project_data.name,
            description=project_data.description,
            start_date=project_data.start_date,
            end_date=project_data.end_date,
            status=project_data.status
        )

        db.add(new_project)

        db.commit()

        db.refresh(new_project)

        return new_project

    except IntegrityError:

        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Project creation conflict"
        )

    except SQLAlchemyError:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to create project"
        )


# ==================================
# UPDATE PROJECT
# ==================================

def update_project(
    db: Session,
    project_id: int,
    project_data: ProjectUpdate
):

    try:

        # LOCK EMPLOYEES AND PROJECT

        project, employees = lock_project_with_employees(
            db,
            project_id
        )

        # VALIDATE ACTIVE PROJECT MEMBERS

        if project_data.status in [
            "Pending",
            "In Progress"
        ]:

            validate_project_employees(
                db,
                project_id
            )

        # UPDATE PROJECT DETAILS

        project.name = project_data.name

        project.description = (
            project_data.description
        )

        project.start_date = (
            project_data.start_date
        )

        project.end_date = (
            project_data.end_date
        )

        project.status = project_data.status

        # SAVE AND RELEASE LOCKS

        db.commit()

        db.refresh(project)

        return project

    except HTTPException:

        db.rollback()

        raise

    except IntegrityError:

        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Project update conflict"
        )

    except SQLAlchemyError:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to update project"
        )


# ==================================
# DELETE PROJECT
# ==================================

def delete_project(
    db: Session,
    project_id: int
):

    try:

        # LOCK EMPLOYEES AND PROJECT

        project, employees = lock_project_with_employees(
            db,
            project_id
        )

        # DELETE PROJECT

        db.delete(project)

        # SAVE AND RELEASE LOCKS

        db.commit()

        return {
            "message": "Project deleted successfully",
            "id": project_id
        }

    except HTTPException:

        db.rollback()

        raise

    except IntegrityError:

        db.rollback()

        raise HTTPException(
            status_code=409,
            detail=(
                "Project has related records "
                "and cannot be deleted"
            )
        )

    except SQLAlchemyError:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to delete project"
        )