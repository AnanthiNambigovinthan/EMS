from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.services.auth_dependency import get_current_admin

from app.schemas.admin_employee_schema import (
    AdminEmployeeCreate,
    AdminEmployeeUpdate,
    AdminEmployeeResponse,
    AdminEmployeeStats,
    AdminDepartmentResponse
)

from app.services import admin_employee_service


router = APIRouter(
    prefix="/admin",
    tags=["Admin Employee Management"],
    dependencies=[Depends(get_current_admin)]
)


# ========================================
# GET ALL EMPLOYEES
# ========================================

@router.get(
    "/employees",
    response_model=list[AdminEmployeeResponse]
)
def get_all_employees(
    db: Session = Depends(get_db)
):
    return admin_employee_service.get_all_employees(db)


# ========================================
# GET EMPLOYEE STATISTICS
# ========================================

@router.get(
    "/employees/stats",
    response_model=AdminEmployeeStats
)
def get_employee_stats(
    db: Session = Depends(get_db)
):
    return admin_employee_service.get_employee_stats(db)


# ========================================
# GET DEPARTMENT DROPDOWN
# ========================================

@router.get(
    "/employees/departments",
    response_model=list[AdminDepartmentResponse]
)
def get_departments(
    db: Session = Depends(get_db)
):
    return admin_employee_service.get_departments(db)


# ========================================
# GET SINGLE EMPLOYEE
# ========================================

@router.get(
    "/employees/{employee_id}",
    response_model=AdminEmployeeResponse
)
def get_employee(
    employee_id: int,
    db: Session = Depends(get_db)
):
    return admin_employee_service.get_employee(
        db,
        employee_id
    )


# ========================================
# CREATE EMPLOYEE
# ========================================

@router.post(
    "/employees",
    response_model=AdminEmployeeResponse,
    status_code=status.HTTP_201_CREATED
)
def create_employee(
    data: AdminEmployeeCreate,
    db: Session = Depends(get_db)
):
    return admin_employee_service.create_employee(
        db,
        data
    )


# ========================================
# UPDATE EMPLOYEE
# ========================================

@router.put(
    "/employees/{employee_id}",
    response_model=AdminEmployeeResponse
)
def update_employee(
    employee_id: int,
    data: AdminEmployeeUpdate,
    db: Session = Depends(get_db)
):
    return admin_employee_service.update_employee(
        db,
        employee_id,
        data
    )


# ========================================
# DEACTIVATE EMPLOYEE
# ========================================

@router.delete("/employees/{employee_id}")
def delete_employee(
    employee_id: int,
    db: Session = Depends(get_db)
):
    return admin_employee_service.delete_employee(
        db,
        employee_id
    )