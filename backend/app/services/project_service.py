from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError, IntegrityError
from fastapi import HTTPException

from app.models.project import Project

from app.schemas.project import (
    ProjectCreate,
    ProjectUpdate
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

def get_project(db: Session, project_id: int):

    project = (
        db.query(Project)
        .filter(Project.id == project_id)
        .first()
    )

    if not project:
        raise HTTPException(
            status_code=404,
            detail="Project not found"
        )

    return project


# ==================================
# CREATE PROJECT
# ==================================

def create_project(
    db: Session,
    project_data: ProjectCreate
):

    new_project = Project(
        name=project_data.name,
        description=project_data.description,
        start_date=project_data.start_date,
        end_date=project_data.end_date,
        status=project_data.status
    )

    try:

        db.add(new_project)
        db.commit()
        db.refresh(new_project)

        return new_project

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

    project = get_project(db, project_id)

    project.name = project_data.name
    project.description = project_data.description
    project.start_date = project_data.start_date
    project.end_date = project_data.end_date
    project.status = project_data.status

    try:

        db.commit()
        db.refresh(project)

        return project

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

    project = get_project(db, project_id)

    try:

        db.delete(project)
        db.commit()

        return {
            "message": "Project deleted successfully",
            "id": project_id
        }

    except IntegrityError:

        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Project has related records and cannot be deleted"
        )

    except SQLAlchemyError:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to delete project"
        )