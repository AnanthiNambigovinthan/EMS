from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.schemas.department_schema import (
    DepartmentCreate,
    DepartmentDetailsResponse,
    DepartmentResponse,
    DepartmentUpdate,
)
from app.services.auth_dependency import get_current_admin
from app.services import department_service


router = APIRouter(
    prefix="/admin/departments",
    tags=["Admin Department Management"],
    dependencies=[Depends(get_current_admin)],
)


@router.get(
    "",
    response_model=list[DepartmentResponse],
)
def get_all_departments(
    db: Session = Depends(get_db),
):
    return department_service.get_all_departments(db)


@router.get(
    "/{department_id}",
    response_model=DepartmentDetailsResponse,
)
def get_department(
    department_id: int,
    db: Session = Depends(get_db),
):
    return department_service.get_department(
        db,
        department_id,
    )


@router.post(
    "",
    response_model=DepartmentResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_department(
    data: DepartmentCreate,
    db: Session = Depends(get_db),
):
    return department_service.create_department(db, data)


@router.put(
    "/{department_id}",
    response_model=DepartmentResponse,
)
def update_department(
    department_id: int,
    data: DepartmentUpdate,
    db: Session = Depends(get_db),
):
    return department_service.update_department(
        db,
        department_id,
        data,
    )


@router.delete("/{department_id}")
def delete_department(
    department_id: int,
    db: Session = Depends(get_db),
):
    return department_service.delete_department(
        db,
        department_id,
    )
