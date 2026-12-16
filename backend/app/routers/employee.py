
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.services.auth_dependency import get_current_admin, get_current_user
from app.database.connection import get_db
from app.models.employee import Employee
from app.models.department import Department
from app.schemas.employee_schema import EmployeeCreate
from app.services.security import hash_password

router = APIRouter(
    prefix="/employees",
    tags=["Employees"]
)


@router.post(
    "/register",
    dependencies=[Depends(get_current_admin)],
)
def register_employee(
    data: EmployeeCreate,
    db: Session = Depends(get_db)
):
    existing_employee = db.query(Employee).filter(
        (Employee.email == data.email) |
        (Employee.username == data.username) |
        (Employee.employee_id == data.employee_id)
    ).first()

    if existing_employee:
        raise HTTPException(
            status_code=400,
            detail="Employee already exists"
        )

    department = db.query(Department).filter(
        Department.department_name == data.department
    ).first()

    if not department:
        raise HTTPException(
            status_code=404,
            detail="Department not found"
        )

    employee = Employee(
        employee_id=data.employee_id,
        full_name=data.full_name,
        email=data.email,
        username=data.username,
        hashed_password=hash_password(data.password),
        phone=data.phone,
        department_id=department.id,
        designation=data.designation,
        joining_date=data.joining_date,
        employment_type=data.employment_type,
        is_active=data.status.lower() == "active"
    )

    db.add(employee)
    db.commit()
    db.refresh(employee)

    return {
        "message": "Employee registered successfully",
        "employee_id": employee.employee_id
    }

@router.get("/me")
def get_employee_profile(
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.get("role") != "employee":
        raise HTTPException(
            status_code=403,
            detail="Employee access only"
        )

    employee = db.query(Employee).filter(
        Employee.email == current_user.get("sub")
    ).first()

    if not employee:
        raise HTTPException(
            status_code=404,
            detail="Employee not found"
        )

    return {
        "employee_id": employee.employee_id,
        "full_name": employee.full_name,
        "email": employee.email,
        "username": employee.username,
        "phone": employee.phone,
        "designation": employee.designation,
        "department": employee.department.department_name,
        "joining_date": employee.joining_date,
        "employment_type": employee.employment_type,
        "is_active": employee.is_active
    }