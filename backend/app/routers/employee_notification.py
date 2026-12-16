
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.employee import Employee
from app.services.auth_dependency import get_current_user
from app.services import employee_notification_service

from app.schemas.employee_notification import (
    EmployeeNotificationResponse,
    AnnouncementResponse
)


router = APIRouter(
    prefix="/employee/notifications",
    tags=["Employee Notifications"]
)


# Identify the logged-in employee
def get_logged_in_employee(current_user: dict, db: Session):

    if current_user.get("role") != "employee":
        raise HTTPException(
            status_code=403,
            detail="Only employees can access notifications"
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


# 1. Get all notifications
@router.get("/", response_model=list[EmployeeNotificationResponse])
def get_my_notifications(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):

    employee = get_logged_in_employee(current_user, db)

    return employee_notification_service.get_employee_notifications(
        db, employee.id
    )


# 2. Get unread notification count
@router.get("/unread-count")
def get_unread_notification_count(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):

    employee = get_logged_in_employee(current_user, db)

    count = employee_notification_service.get_unread_count(
        db, employee.id
    )

    return {"unread_count": count}


# 3. Mark one notification as read
@router.patch("/{notification_id}/read")
def mark_one_notification_read(
    notification_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):

    employee = get_logged_in_employee(current_user, db)

    notification = employee_notification_service.mark_notification_as_read(
        db, employee.id, notification_id
    )

    if not notification:
        raise HTTPException(
            status_code=404,
            detail="Notification not found"
        )

    return {
        "message": "Notification marked as read",
        "notification_id": notification.id
    }


# 4. Mark all notifications as read
@router.patch("/read-all")
def mark_all_notifications_read(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):

    employee = get_logged_in_employee(current_user, db)

    employee_notification_service.mark_all_notifications_as_read(
        db, employee.id
    )

    return {
        "message": "All notifications marked as read"
    }


# 5. Get announcements with read status
@router.get("/announcements", response_model=list[AnnouncementResponse])
def get_my_announcements(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):

    employee = get_logged_in_employee(current_user, db)

    results = employee_notification_service.get_employee_announcements(
        db, employee.id
    )

    return [
        {
            "id": announcement.id,
            "title": announcement.title,
            "category": announcement.category,
            "description": announcement.description,
            "announcement_date": announcement.announcement_date,
            "event_date": announcement.event_date,
            "priority": announcement.priority,
            "is_read": read_record_id is not None
        }
        for announcement, read_record_id in results
    ]


# 6. Mark one announcement as read
@router.patch("/announcements/{announcement_id}/read")
def mark_one_announcement_read(
    announcement_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):

    employee = get_logged_in_employee(current_user, db)

    announcement = employee_notification_service.mark_announcement_as_read(
        db, employee.id, announcement_id
    )

    if not announcement:
        raise HTTPException(
            status_code=404,
            detail="Announcement not found"
        )

    return {
        "message": "Announcement marked as read",
        "announcement_id": announcement.id
    }
