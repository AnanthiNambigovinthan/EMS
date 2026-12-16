
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.employee import Employee
from app.services.auth_dependency import get_current_user
from app.schemas.employee_profile import (
    EmployeeProfileResponse,
    EmployeeProfileUpdate
)
from app.services import employee_profile_service


router = APIRouter(
    prefix="/employee/profile",
    tags=["Employee Profile"]
)


def get_logged_in_employee(current_user: dict, db: Session):
    if current_user.get("role") != "employee":
        raise HTTPException(
            status_code=403,
            detail="Only employees can access this profile"
        )

    email = current_user.get("sub")

    employee = db.query(Employee).filter(
        Employee.email == email
    ).first()

    if not employee:
        raise HTTPException(
            status_code=404,
            detail="Employee not found"
        )

    return employee


@router.get("/", response_model=EmployeeProfileResponse)
def get_my_profile(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    employee = get_logged_in_employee(current_user, db)

    return employee_profile_service.get_employee_profile(
        db, employee.id
    )


@router.put("/", response_model=EmployeeProfileResponse)
def update_my_profile(
    profile_data: EmployeeProfileUpdate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    employee = get_logged_in_employee(current_user, db)

    return employee_profile_service.update_employee_profile(
        db, employee.id, profile_data
    )
