
from datetime import date

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.employee import Employee
from app.services.auth_dependency import get_current_user

from app.schemas.employee_leaves import (
    LeaveCreateRequest,
    LeaveResponse
)

from app.services import employee_leave_service


router = APIRouter(
    prefix="/leaves",
    tags=["Employee Leave Management"]
)


def get_logged_in_employee(
    current_user: dict,
    db: Session
):
    if current_user.get("role") != "employee":
        raise HTTPException(
            status_code=403,
            detail="Only employees can access this endpoint"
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


@router.post("/", response_model=LeaveResponse)
def apply_for_leave(
    request: LeaveCreateRequest,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    employee = get_logged_in_employee(current_user, db)

    try:
        return employee_leave_service.apply_leave(
            db=db,
            employee=employee,
            leave_type=request.leaveType,
            start_date=request.fromDate,
            end_date=request.toDate,
            reason=request.reason,
            half_day=request.halfDay,
        )

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


@router.get("/", response_model=list[LeaveResponse])
def get_my_leaves(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    employee = get_logged_in_employee(current_user, db)

    return employee_leave_service.get_employee_leaves(
        db=db,
        employee=employee
    )


@router.get("/balance")
def get_my_leave_balance(
    year: int = date.today().year,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    employee = get_logged_in_employee(current_user, db)

    try:
        return employee_leave_service.get_leave_balance(
            db=db,
            employee=employee,
            year=year
        )

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


@router.patch("/{leave_id}/cancel", response_model=LeaveResponse)
def cancel_leave(
    leave_id: str,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    employee = get_logged_in_employee(current_user, db)

    try:
        return employee_leave_service.cancel_leave(
            db=db,
            leave_id=leave_id,
            employee=employee
        )

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )
