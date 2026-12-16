from datetime import date

from fastapi import HTTPException
from sqlalchemy import func, or_
from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from app.models.announcement import Announcement
from app.models.announcement_read import AnnouncementRead
from app.models.employee import Employee
from app.services.notification_service import create_event_notifications


def _read_counts(db, announcement_ids):
    if not announcement_ids:
        return {}
    rows = (
        db.query(
            AnnouncementRead.announcement_id,
            func.count(AnnouncementRead.id),
        )
        .join(Employee, Employee.id == AnnouncementRead.employee_id)
        .filter(
            AnnouncementRead.announcement_id.in_(announcement_ids),
            Employee.is_active.is_(True),
        )
        .group_by(AnnouncementRead.announcement_id)
        .all()
    )
    return {announcement_id: count for announcement_id, count in rows}


def _serialize_many(db, announcements, today=None):
    selected_date = today or date.today()
    employee_count = (
        db.query(func.count(Employee.id))
        .filter(Employee.is_active.is_(True))
        .scalar()
        or 0
    )
    read_counts = _read_counts(
        db,
        [item.id for item in announcements],
    )
    result = []
    for item in announcements:
        read_count = min(read_counts.get(item.id, 0), employee_count)
        result.append({
            "id": item.id,
            "title": item.title,
            "category": item.category,
            "description": item.description,
            "announcement_date": item.announcement_date,
            "event_date": item.event_date,
            "priority": item.priority,
            "created_by": item.created_by,
            "created_at": item.created_at,
            "updated_at": item.updated_at,
            "audience": "All Employees",
            "total_recipients": employee_count,
            "read_count": read_count,
            "unread_count": max(employee_count - read_count, 0),
            "active": (
                item.announcement_date <= selected_date
                and item.event_date >= selected_date
            ),
            "expired": item.event_date < selected_date,
            "upcoming": item.announcement_date > selected_date,
        })
    return result


def _base_query(db):
    return db.query(Announcement)


def get_announcement_list(
    db,
    search=None,
    category=None,
    priority=None,
    status=None,
    today=None,
):
    selected_date = today or date.today()
    all_announcements = (
        _base_query(db)
        .order_by(Announcement.announcement_date.desc(), Announcement.id.desc())
        .all()
    )
    all_payloads = _serialize_many(db, all_announcements, selected_date)
    stats = {
        "total_announcements": len(all_payloads),
        "active_announcements": sum(item["active"] for item in all_payloads),
        "expired_announcements": sum(item["expired"] for item in all_payloads),
        "upcoming_announcements": sum(item["upcoming"] for item in all_payloads),
        "total_reads": sum(item["read_count"] for item in all_payloads),
        "total_unread": sum(item["unread_count"] for item in all_payloads),
    }

    query = _base_query(db)
    if category:
        query = query.filter(Announcement.category == category)
    if priority:
        query = query.filter(Announcement.priority == priority)
    if status == "active":
        query = query.filter(Announcement.event_date >= selected_date)
        query = query.filter(Announcement.announcement_date <= selected_date)
    elif status == "expired":
        query = query.filter(Announcement.event_date < selected_date)
    elif status == "upcoming":
        query = query.filter(Announcement.announcement_date > selected_date)
    if search:
        term = f"%{search.strip()}%"
        query = query.filter(or_(
            Announcement.title.ilike(term),
            Announcement.description.ilike(term),
            Announcement.category.ilike(term),
        ))
    announcements = (
        query
        .order_by(Announcement.announcement_date.desc(), Announcement.id.desc())
        .all()
    )
    return {
        "announcements": _serialize_many(db, announcements, selected_date),
        "statistics": stats,
    }


def get_announcement(db, announcement_id, today=None):
    announcement = (
        _base_query(db)
        .filter(Announcement.id == announcement_id)
        .first()
    )
    if announcement is None:
        raise HTTPException(status_code=404, detail="Announcement not found.")
    return _serialize_many(db, [announcement], today)[0]


def _validate_publication_date(announcement_date):
    if announcement_date > date.today():
        raise HTTPException(
            status_code=422,
            detail=(
                "Future-scheduled announcements are not supported. "
                "Choose a publish date on or before today."
            ),
        )


def create_announcement(db, payload, admin):
    _validate_publication_date(payload.announcement_date)
    try:
        announcement = Announcement(
            **payload.model_dump(by_alias=False),
            created_by=admin.id,
        )
        db.add(announcement)
        db.flush()

        if announcement.event_date >= date.today():
            employee_ids = (
                db.query(Employee.id)
                .filter(Employee.is_active.is_(True))
                .order_by(Employee.id)
                .all()
            )
            create_event_notifications(
                db,
                recipient_ids=[employee_id for (employee_id,) in employee_ids],
                recipient_role="employee",
                notification_type="announcement_published",
                title="New company announcement",
                message=(
                    f"Announcement #{announcement.id}: "
                    f"{announcement.title}: {announcement.description}"
                ),
                setting_key="announcements",
            )

        db.commit()
        db.refresh(announcement)
        return get_announcement(db, announcement.id)
    except HTTPException:
        db.rollback()
        raise
    except SQLAlchemyError:
        db.rollback()
        raise


def update_announcement(db, announcement_id, payload):
    _validate_publication_date(payload.announcement_date)
    announcement = (
        _base_query(db)
        .filter(Announcement.id == announcement_id)
        .with_for_update()
        .first()
    )
    if announcement is None:
        raise HTTPException(status_code=404, detail="Announcement not found.")

    try:
        for key, value in payload.model_dump(by_alias=False).items():
            setattr(announcement, key, value)
        db.commit()
        db.refresh(announcement)
        return get_announcement(db, announcement.id)
    except SQLAlchemyError:
        db.rollback()
        raise


def delete_announcement(db, announcement_id):
    announcement = (
        _base_query(db)
        .filter(Announcement.id == announcement_id)
        .with_for_update()
        .first()
    )
    if announcement is None:
        raise HTTPException(status_code=404, detail="Announcement not found.")
    try:
        db.query(AnnouncementRead).filter(
            AnnouncementRead.announcement_id == announcement_id
        ).delete(synchronize_session=False)
        db.delete(announcement)
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        raise
    return {"message": "Announcement deleted successfully.", "id": announcement_id}


def get_employee_announcements(db, employee, today=None):
    selected_date = today or date.today()
    announcements = (
        _base_query(db)
        .filter(
            Announcement.announcement_date <= selected_date,
            Announcement.event_date >= selected_date,
        )
        .order_by(Announcement.announcement_date.desc(), Announcement.id.desc())
        .all()
    )
    reads = {
        announcement_id
        for (announcement_id,) in (
            db.query(AnnouncementRead.announcement_id)
            .filter(
                AnnouncementRead.employee_id == employee.id,
                AnnouncementRead.announcement_id.in_(
                    [item.id for item in announcements]
                ),
            )
            .all()
        )
    } if announcements else set()
    payloads = _serialize_many(db, announcements, selected_date)
    for payload in payloads:
        payload["is_read"] = payload["id"] in reads
    return payloads


def mark_announcement_read(db, announcement_id, employee):
    announcement = (
        _base_query(db)
        .filter(
            Announcement.id == announcement_id,
            Announcement.announcement_date <= date.today(),
            Announcement.event_date >= date.today(),
        )
        .first()
    )
    if announcement is None:
        raise HTTPException(status_code=404, detail="Active announcement not found.")

    existing = (
        db.query(AnnouncementRead)
        .filter(
            AnnouncementRead.announcement_id == announcement_id,
            AnnouncementRead.employee_id == employee.id,
        )
        .first()
    )
    if existing is None:
        try:
            db.add(AnnouncementRead(
                announcement_id=announcement_id,
                employee_id=employee.id,
            ))
            db.commit()
        except IntegrityError:
            db.rollback()
            existing = (
                db.query(AnnouncementRead)
                .filter(
                    AnnouncementRead.announcement_id == announcement_id,
                    AnnouncementRead.employee_id == employee.id,
                )
                .first()
            )
            if existing is None:
                raise
        except SQLAlchemyError:
            db.rollback()
            raise
    return {"announcement_id": announcement_id, "is_read": True}
