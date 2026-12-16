from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.employee import Employee
from app.schemas.communication_schema import (
    EmployeeAnnouncementRecord,
    MarkAllReadResult,
    NotificationCountResponse,
    NotificationListResponse,
    NotificationReadResult,
)
from app.services import announcement_service, notification_service
from app.services.auth_dependency import get_current_user


notifications_router = APIRouter(
    prefix="/employee/notifications",
    tags=["Employee Notifications"],
)

announcements_router = APIRouter(
    prefix="/employee/announcements",
    tags=["Employee Announcements"],
)


def _get_employee(db: Session, current_user: dict):
    if current_user.get("role") != "employee":
        raise HTTPException(
            status_code=403,
            detail="Only employees can access these notifications.",
        )
    email = current_user.get("sub")
    employee = (
        db.query(Employee)
        .filter(
            Employee.email == email,
            Employee.is_active.is_(True),
        )
        .first()
    )
    if employee is None:
        raise HTTPException(status_code=404, detail="Employee not found.")
    return employee


@notifications_router.get("", response_model=NotificationListResponse)
def list_employee_notifications(
    read: bool | None = None,
    notification_type: str | None = Query(default=None, max_length=100),
    search: str | None = Query(default=None, max_length=100),
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    employee = _get_employee(db, current_user)
    return notification_service.list_notifications(
        db,
        recipient_role="employee",
        recipient_id=employee.id,
        read=read,
        notification_type=notification_type,
        search=search,
        limit=limit,
        offset=offset,
    )


@notifications_router.get(
    "/unread-count",
    response_model=NotificationCountResponse,
)
def get_employee_unread_count(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    employee = _get_employee(db, current_user)
    result = notification_service.list_notifications(
        db,
        recipient_role="employee",
        recipient_id=employee.id,
        limit=1,
    )
    return {"unread_count": result["unread_count"]}


@notifications_router.patch(
    "/read-all",
    response_model=MarkAllReadResult,
)
def mark_all_employee_notifications_read(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    employee = _get_employee(db, current_user)
    return notification_service.mark_all_notifications_read(
        db,
        recipient_role="employee",
        recipient_id=employee.id,
    )


@notifications_router.patch(
    "/{notification_id}/read",
    response_model=NotificationReadResult,
)
def mark_employee_notification_read(
    notification_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    employee = _get_employee(db, current_user)
    return notification_service.mark_notification_read(
        db,
        notification_id,
        recipient_role="employee",
        recipient_id=employee.id,
    )


@announcements_router.get("", response_model=list[EmployeeAnnouncementRecord])
def list_employee_announcements(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    employee = _get_employee(db, current_user)
    return announcement_service.get_employee_announcements(db, employee)


@announcements_router.patch("/{announcement_id}/read")
def mark_employee_announcement_read(
    announcement_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    employee = _get_employee(db, current_user)
    return announcement_service.mark_announcement_read(
        db,
        announcement_id,
        employee,
    )
