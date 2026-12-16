from typing import Literal

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.admin import Admin
from app.schemas.communication_schema import (
    AnnouncementListResponse,
    AnnouncementRecord,
    AnnouncementWrite,
)
from app.services import announcement_service
from app.services.auth_dependency import get_current_admin


router = APIRouter(
    prefix="/admin/announcements",
    tags=["Admin Announcements"],
    dependencies=[Depends(get_current_admin)],
)


@router.get("", response_model=AnnouncementListResponse)
def list_announcements(
    search: str | None = Query(default=None, max_length=100),
    category: Literal[
        "Holiday", "Dress Code", "Celebration", "Events",
        "Important Notice", "Training", "Birthday",
    ] | None = None,
    priority: Literal["Low", "Medium", "High"] | None = None,
    status_filter: Literal["active", "expired", "upcoming"] | None = Query(
        default=None,
        alias="status",
    ),
    db: Session = Depends(get_db),
):
    return announcement_service.get_announcement_list(
        db,
        search=search,
        category=category,
        priority=priority,
        status=status_filter,
    )


@router.get("/{announcement_id}", response_model=AnnouncementRecord)
def get_announcement(
    announcement_id: int,
    db: Session = Depends(get_db),
):
    return announcement_service.get_announcement(db, announcement_id)


@router.post(
    "",
    response_model=AnnouncementRecord,
    status_code=status.HTTP_201_CREATED,
)
def create_announcement(
    payload: AnnouncementWrite,
    admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    return announcement_service.create_announcement(db, payload, admin)


@router.put("/{announcement_id}", response_model=AnnouncementRecord)
def update_announcement(
    announcement_id: int,
    payload: AnnouncementWrite,
    db: Session = Depends(get_db),
):
    return announcement_service.update_announcement(
        db,
        announcement_id,
        payload,
    )


@router.delete("/{announcement_id}")
def delete_announcement(
    announcement_id: int,
    db: Session = Depends(get_db),
):
    return announcement_service.delete_announcement(db, announcement_id)
