
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.employee import Employee
from app.schemas.employee_task import (
    EmployeeTaskResponse,
    EmployeeTaskStatusUpdate
)
import app.services.employee_task_service as employee_task_service
from app.services.auth_dependency import get_current_user


router = APIRouter(
    prefix="/employee/tasks",
    tags=["Employee My Tasks"]
)


def get_logged_in_employee(
    current_user: dict,
    db: Session
):
    if current_user.get("role") != "employee":
        raise HTTPException(
            status_code=403,
            detail="Only employees can access these tasks"
        )

    email = current_user.get("sub")

    employee = (
        db.query(Employee)
        .filter(Employee.email == email)
        .first()
    )

    if not employee:
        raise HTTPException(
            status_code=404,
            detail="Employee not found"
        )

    return employee


@router.get(
    "/",
    response_model=list[EmployeeTaskResponse]
)
def get_my_tasks(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    employee = get_logged_in_employee(current_user, db)

    return employee_task_service.get_employee_tasks(
        db=db,
        employee=employee
    )


@router.get(
    "/{task_id}",
    response_model=EmployeeTaskResponse
)
def get_my_task_by_id(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    employee = get_logged_in_employee(current_user, db)

    return employee_task_service.get_employee_task_by_id(
        db=db,
        employee=employee,
        task_id=task_id
    )


@router.patch(
    "/{task_id}/status",
    response_model=EmployeeTaskResponse
)
def update_my_task_status(
    task_id: int,
    status_data: EmployeeTaskStatusUpdate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    employee = get_logged_in_employee(current_user, db)

    return employee_task_service.update_employee_task_status(
        db=db,
        employee=employee,
        task_id=task_id,
        status=status_data.status
    )
