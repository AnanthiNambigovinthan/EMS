from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database.connection import get_db

from app.schemas.project import (
    ProjectCreate,
    ProjectUpdate,
    ProjectResponse
)

from app.schemas.project_member import (
    ProjectMemberCreate,
    EmployeeOption
)

from app.services import (
    project_service,
    project_member_service
)
from app.services.auth_dependency import (
    authorize_employee_id,
    get_current_admin,
    get_current_user,
)


router = APIRouter(
    prefix="/projects",
    tags=["Projects"]
)


# ========================================
# GET ALL PROJECTS
# ========================================

@router.get(
    "/",
    response_model=list[ProjectResponse],
    dependencies=[Depends(get_current_admin)],
)
def get_all_projects(
    db: Session = Depends(get_db)
):
    return project_service.get_all_projects(db)


# ========================================
# GET AVAILABLE EMPLOYEES
# ========================================

@router.get(
    "/available-employees",
    response_model=list[EmployeeOption],
    dependencies=[Depends(get_current_admin)],
)
def get_available_employees(
    db: Session = Depends(get_db)
):
    return project_member_service.get_available_employees(db)


# ========================================
# GET EMPLOYEE'S ASSIGNED PROJECTS
# ========================================

@router.get("/employee/{employee_id}")
def get_employee_projects(
    employee_id: int,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    authorize_employee_id(employee_id, current_user, db)
    return project_member_service.get_employee_projects(
        db,
        employee_id
    )


# ========================================
# GET SINGLE PROJECT
# ========================================

@router.get(
    "/{project_id}",
    response_model=ProjectResponse,
    dependencies=[Depends(get_current_admin)],
)
def get_project(
    project_id: int,
    db: Session = Depends(get_db)
):
    return project_service.get_project(
        db,
        project_id
    )


# ========================================
# CREATE PROJECT
# ========================================

@router.post(
    "/",
    response_model=ProjectResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(get_current_admin)],
)
def create_project(
    project_data: ProjectCreate,
    db: Session = Depends(get_db)
):
    return project_service.create_project(
        db,
        project_data
    )


# ========================================
# UPDATE PROJECT
# ========================================

@router.put(
    "/{project_id}",
    response_model=ProjectResponse,
    dependencies=[Depends(get_current_admin)],
)
def update_project(
    project_id: int,
    project_data: ProjectUpdate,
    db: Session = Depends(get_db)
):
    return project_service.update_project(
        db,
        project_id,
        project_data
    )


# ========================================
# DELETE PROJECT
# ========================================

@router.delete(
    "/{project_id}",
    dependencies=[Depends(get_current_admin)],
)
def delete_project(
    project_id: int,
    db: Session = Depends(get_db)
):
    return project_service.delete_project(
        db,
        project_id
    )


# ========================================
# GET ASSIGNED PROJECT MEMBERS
# ========================================

@router.get(
    "/{project_id}/members",
    dependencies=[Depends(get_current_admin)],
)
def get_project_members(
    project_id: int,
    db: Session = Depends(get_db)
):
    return project_member_service.get_project_members(
        db,
        project_id
    )


# ========================================
# ASSIGN EMPLOYEES TO PROJECT
# ========================================

@router.post(
    "/{project_id}/members",
    dependencies=[Depends(get_current_admin)],
)
def assign_employees(
    project_id: int,
    member_data: ProjectMemberCreate,
    db: Session = Depends(get_db)
):
    return project_member_service.assign_employees(
        db,
        project_id,
        member_data
    )


# ========================================
# REMOVE EMPLOYEE FROM PROJECT
# ========================================

@router.delete(
    "/{project_id}/members/{employee_id}",
    dependencies=[Depends(get_current_admin)],
)
def remove_employee(
    project_id: int,
    employee_id: int,
    db: Session = Depends(get_db)
):
    return project_member_service.remove_employee(
        db,
        project_id,
        employee_id
    )