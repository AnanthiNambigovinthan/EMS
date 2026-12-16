from datetime import datetime, timedelta

from fastapi import HTTPException
from sqlalchemy import or_, update

from app.models.notification import Notification
from app.models.notification_setting import NotificationSetting
from app.schemas.communication_schema import NotificationSettings


DEFAULT_NOTIFICATION_SETTINGS = {
    "new_task": True,
    "task_status": True,
    "task_deadline": True,
    "new_leave_request": True,
    "leave_status": True,
    "late_attendance": True,
    "absent_employee": True,
    "announcements": True,
    "new_employee": True,
    "project_status": True,
}


def _settings_row(db, lock=False):
    query = db.query(NotificationSetting).filter(NotificationSetting.id == 1)
    if lock:
        query = query.with_for_update()
    return query.first()


def get_notification_settings(db):
    row = _settings_row(db)
    if row is None:
        return DEFAULT_NOTIFICATION_SETTINGS.copy()
    return {
        key: bool(getattr(row, key))
        for key in DEFAULT_NOTIFICATION_SETTINGS
    }


def update_notification_settings(db, payload: NotificationSettings):
    row = _settings_row(db, lock=True)
    values = payload.model_dump(by_alias=False)
    try:
        if row is None:
            row = NotificationSetting(id=1, **values)
            db.add(row)
        else:
            for key, value in values.items():
                setattr(row, key, value)
        db.commit()
        db.refresh(row)
    except Exception:
        db.rollback()
        raise
    return get_notification_settings(db)


def create_event_notifications(
    db,
    recipient_ids,
    recipient_role,
    notification_type,
    title,
    message,
    setting_key,
):
    unique_recipients = sorted(
        set(recipient_ids),
        key=lambda recipient: -1 if recipient is None else recipient,
    )
    if not unique_recipients:
        return 0

    settings = _settings_row(db, lock=True)
    if settings is not None and not getattr(settings, setting_key):
        return 0

    now = datetime.now()
    created = 0
    for recipient_id in unique_recipients:
        duplicate_query = db.query(Notification.id).filter(
            Notification.recipient_role == recipient_role,
            Notification.notification_type == notification_type,
            Notification.title == title,
            Notification.message == message,
            Notification.created_at >= now - timedelta(seconds=5),
        )
        if recipient_id is None:
            duplicate_query = duplicate_query.filter(
                Notification.recipient_id.is_(None)
            )
        else:
            duplicate_query = duplicate_query.filter(
                Notification.recipient_id == recipient_id
            )

        if duplicate_query.with_for_update().first():
            continue

        db.add(Notification(
            title=title,
            message=message,
            notification_type=notification_type,
            recipient_id=recipient_id,
            recipient_role=recipient_role,
            is_read=False,
            created_at=now,
        ))
        db.flush()
        created += 1
    return created


def _recipient_query(db, recipient_role, recipient_id):
    query = db.query(Notification).filter(
        Notification.recipient_role == recipient_role
    )
    if recipient_role == "admin":
        return query.filter(or_(
            Notification.recipient_id.is_(None),
            Notification.recipient_id == recipient_id,
        ))
    return query.filter(Notification.recipient_id == recipient_id)


def list_notifications(
    db,
    recipient_role,
    recipient_id,
    read=None,
    notification_type=None,
    search=None,
    limit=20,
    offset=0,
):
    base = _recipient_query(db, recipient_role, recipient_id)
    total_count = base.count()
    unread_count = base.filter(Notification.is_read.is_(False)).count()

    query = base
    if read is not None:
        query = query.filter(Notification.is_read.is_(read))
    if notification_type:
        query = query.filter(Notification.notification_type == notification_type)
    if search:
        term = f"%{search.strip()}%"
        query = query.filter(or_(
            Notification.title.ilike(term),
            Notification.message.ilike(term),
            Notification.notification_type.ilike(term),
        ))

    rows = (
        query
        .order_by(Notification.created_at.desc(), Notification.id.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )
    return {
        "notifications": rows,
        "total_count": total_count,
        "unread_count": unread_count,
        "limit": limit,
        "offset": offset,
    }


def _notification_for_recipient(db, notification_id, recipient_role, recipient_id):
    row = (
        _recipient_query(db, recipient_role, recipient_id)
        .filter(Notification.id == notification_id)
        .with_for_update()
        .first()
    )
    if row is None:
        raise HTTPException(status_code=404, detail="Notification not found.")
    return row


def mark_notification_read(
    db,
    notification_id,
    recipient_role,
    recipient_id,
):
    notification = _notification_for_recipient(
        db,
        notification_id,
        recipient_role,
        recipient_id,
    )
    if not notification.is_read:
        notification.is_read = True
        db.commit()
        db.refresh(notification)
    return {
        "notification_id": notification.id,
        "is_read": notification.is_read,
    }


def mark_all_notifications_read(db, recipient_role, recipient_id):
    scope = _recipient_query(db, recipient_role, recipient_id).filter(
        Notification.is_read.is_(False)
    )
    try:
        result = db.execute(
            update(Notification)
            .where(Notification.id.in_(scope.with_entities(Notification.id)))
            .values(is_read=True)
        )
        db.commit()
    except Exception:
        db.rollback()
        raise
    return {"updated_count": result.rowcount or 0}
