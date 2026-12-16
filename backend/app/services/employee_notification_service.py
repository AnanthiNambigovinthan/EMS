
from sqlalchemy.orm import Session

from app.models.employee_notifications import EmployeeNotification
from app.models.announcement import Announcement
from app.models.announcement_read import AnnouncementRead


# Get notifications for one employee
def get_employee_notifications(db: Session, employee_id: int):

    return (
        db.query(EmployeeNotification)
        .filter(
            EmployeeNotification.recipient_id == employee_id,
            EmployeeNotification.recipient_role == "employee"
        )
        .order_by(EmployeeNotification.created_at.desc())
        .all()
    )


# Get unread notification count
def get_unread_count(db: Session, employee_id: int):

    return (
        db.query(EmployeeNotification)
        .filter(
            EmployeeNotification.recipient_id == employee_id,
            EmployeeNotification.recipient_role == "employee",
            EmployeeNotification.is_read == False
        )
        .count()
    )


# Mark one notification as read
def mark_notification_as_read(
    db: Session,
    employee_id: int,
    notification_id: int
):

    notification = (
        db.query(EmployeeNotification)
        .filter(
            EmployeeNotification.id == notification_id,
            EmployeeNotification.recipient_id == employee_id,
            EmployeeNotification.recipient_role == "employee"
        )
        .first()
    )

    if not notification:
        return None

    notification.is_read = True
    db.commit()
    db.refresh(notification)

    return notification


# Mark all employee notifications as read
def mark_all_notifications_as_read(db: Session, employee_id: int):

    (
        db.query(EmployeeNotification)
        .filter(
            EmployeeNotification.recipient_id == employee_id,
            EmployeeNotification.recipient_role == "employee",
            EmployeeNotification.is_read == False
        )
        .update(
            {"is_read": True},
            synchronize_session=False
        )
    )

    db.commit()


# Get announcements with employee-specific read status
def get_employee_announcements(db: Session, employee_id: int):

    results = (
        db.query(
            Announcement,
            AnnouncementRead.id.label("read_record_id")
        )
        .outerjoin(
            AnnouncementRead,
            (
                Announcement.id == AnnouncementRead.announcement_id
            ) &
            (
                AnnouncementRead.employee_id == employee_id
            )
        )
        .order_by(Announcement.announcement_date.desc())
        .all()
    )

    return results


# Mark announcement as read
def mark_announcement_as_read(
    db: Session,
    employee_id: int,
    announcement_id: int
):

    announcement = db.query(Announcement).filter(
        Announcement.id == announcement_id
    ).first()

    if not announcement:
        return None

    existing_read = db.query(AnnouncementRead).filter(
        AnnouncementRead.announcement_id == announcement_id,
        AnnouncementRead.employee_id == employee_id
    ).first()

    if not existing_read:
        read_record = AnnouncementRead(
            announcement_id=announcement_id,
            employee_id=employee_id
        )

        db.add(read_record)
        db.commit()

    return announcement
