from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.admin import Admin
from app.schemas.communication_schema import (
    MarkAllReadResult,
    NotificationCountResponse,
    NotificationListResponse,
    NotificationReadResult,
    NotificationSettings,
)
from app.services import notification_service
from app.services.auth_dependency import get_current_admin


router = APIRouter(
    prefix="/admin/notifications",
    tags=["Admin Notifications"],
    dependencies=[Depends(get_current_admin)],
)


@router.get("", response_model=NotificationListResponse)
def list_admin_notifications(
    read: bool | None = None,
    notification_type: str | None = Query(default=None, max_length=100),
    search: str | None = Query(default=None, max_length=100),
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    return notification_service.list_notifications(
        db,
        recipient_role="admin",
        recipient_id=admin.id,
        read=read,
        notification_type=notification_type,
        search=search,
        limit=limit,
        offset=offset,
    )


@router.get("/unread-count", response_model=NotificationCountResponse)
def get_admin_unread_count(
    admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    result = notification_service.list_notifications(
        db,
        recipient_role="admin",
        recipient_id=admin.id,
        limit=1,
    )
    return {"unread_count": result["unread_count"]}


@router.get("/settings", response_model=NotificationSettings)
def get_settings(db: Session = Depends(get_db)):
    return notification_service.get_notification_settings(db)


@router.put("/settings", response_model=NotificationSettings)
def save_settings(
    payload: NotificationSettings,
    db: Session = Depends(get_db),
):
    return notification_service.update_notification_settings(db, payload)


@router.patch("/read-all", response_model=MarkAllReadResult)
def mark_all_as_read(
    admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    return notification_service.mark_all_notifications_read(
        db,
        recipient_role="admin",
        recipient_id=admin.id,
    )


@router.patch("/{notification_id}/read", response_model=NotificationReadResult)
def mark_as_read(
    notification_id: int,
    admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    return notification_service.mark_notification_read(
        db,
        notification_id,
        recipient_role="admin",
        recipient_id=admin.id,
    )
