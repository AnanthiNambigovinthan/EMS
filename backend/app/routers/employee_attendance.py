
from fastapi import APIRouter, HTTPException, Depends
from datetime import date
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.attendance import Attendance
from app.models.employee import Employee

from app.schemas.employee_attendance import (
    EmployeeAttendanceResponse,
    EmployeeActiveSessionResponse
)

from app.services.auth_dependency import get_current_user
from app.services import employee_attendance_service


router = APIRouter(
    prefix="/attendance",
    tags=["Employee Attendance"]
)


def get_logged_in_employee(current_user, db):
    if current_user.get("role") != "employee":
        raise HTTPException(
            status_code=403,
            detail="Only employees can access this endpoint"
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


@router.get("/")
def attendance_home():
    return {"message": "Employee Attendance API is working!"}


@router.post("/check-in", response_model=EmployeeActiveSessionResponse)
def employee_check_in(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    employee = get_logged_in_employee(current_user, db)

    try:
        return employee_attendance_service.check_in(
            db,
            employee.email
        )
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))


@router.post("/check-out", response_model=EmployeeAttendanceResponse)
def employee_check_out(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    employee = get_logged_in_employee(current_user, db)

    try:
        return employee_attendance_service.check_out(
            db,
            employee.email
        )
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))


@router.get("/current", response_model=EmployeeActiveSessionResponse)
def get_current_session(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    employee = get_logged_in_employee(current_user, db)

    session = db.query(Attendance).filter(
        Attendance.employee_id == employee.id,
        Attendance.logout_time.is_(None),
        Attendance.attendance_date == date.today()
    ).first()

    if not session:
        raise HTTPException(
            status_code=404,
            detail="No active attendance session found"
        )

    return employee_attendance_service.format_attendance(
        session,
        employee.email
    )


@router.get("/history", response_model=list[EmployeeAttendanceResponse])
def get_attendance_history(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    employee = get_logged_in_employee(current_user, db)

    records = db.query(Attendance).filter(
        Attendance.employee_id == employee.id
    ).order_by(
        Attendance.attendance_date.desc()
    ).all()

    return [
        employee_attendance_service.format_attendance(
            record,
            employee.email
        )
        for record in records
    ]


@router.get("/date")
def get_attendance_by_date(
    attendanceDate: date,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    employee = get_logged_in_employee(current_user, db)

    records = employee_attendance_service.get_attendance_by_date(
        db,
        employee.email,
        attendanceDate
    )

    return {
        "employeeEmail": employee.email,
        "date": attendanceDate,
        "records": records
    }


@router.get("/monthly")
def get_monthly_attendance(
    year: int,
    month: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    employee = get_logged_in_employee(current_user, db)

    try:
        return employee_attendance_service.get_monthly_summary(
            db,
            employee.email,
            year,
            month
        )
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))


@router.get("/calendar")
def get_attendance_calendar(
    year: int,
    month: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    employee = get_logged_in_employee(current_user, db)

    try:
        return employee_attendance_service.get_monthly_calendar(
            db,
            employee.email,
            year,
            month
        )
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))
