
from datetime import datetime, date
from typing import Optional

from pydantic import BaseModel, ConfigDict


class EmployeeNotificationResponse(BaseModel):

    id: int
    title: str
    message: str
    notification_type: Optional[str] = None
    is_read: bool
    created_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class AnnouncementResponse(BaseModel):

    id: int
    title: str
    category: str
    description: str
    announcement_date: date
    event_date: date
    priority: str
    is_read: bool
