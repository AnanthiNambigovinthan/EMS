
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.employee import Employee
from app.models.admin import Admin
from app.schemas.auth import LoginRequest
from app.services.security import verify_password, create_access_token

router = APIRouter(
    prefix="/auth",
    tags=["Authentication"]
)


@router.post("/login")
def login(data: LoginRequest, db: Session = Depends(get_db)):

    # ADMIN LOGIN
    admin = db.query(Admin).filter(
        Admin.email == data.identifier
    ).first()

    if admin:
        if not verify_password(data.password, admin.hashed_password):
            raise HTTPException(
                status_code=401,
                detail="Invalid email or password"
            )

        if not admin.is_active:
            raise HTTPException(
                status_code=403,
                detail="Admin account is inactive"
            )

        token = create_access_token({
            "sub": admin.email,
            "role": "admin"
        })

        return {
            "access_token": token,
            "token_type": "bearer",
            "role": "admin",
            "email": admin.email
        }

    # EMPLOYEE LOGIN
    employee = db.query(Employee).filter(
        (Employee.username == data.identifier) |
        (Employee.email == data.identifier)
    ).first()

    if not employee:
        raise HTTPException(
            status_code=401,
            detail="Invalid username or password"
        )

    if not verify_password(data.password, employee.hashed_password):
        raise HTTPException(
            status_code=401,
            detail="Invalid username or password"
        )

    if not employee.is_active:
        raise HTTPException(
            status_code=403,
            detail="Account is inactive"
        )

    token = create_access_token({
        "sub": employee.email,
        "role": "employee"
    })

    return {
        "access_token": token,
        "token_type": "bearer",
        "role": "employee",
        "email": employee.email,
        "username": employee.username
    }
