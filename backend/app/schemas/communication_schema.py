from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator


AnnouncementCategory = Literal[
    "Holiday",
    "Dress Code",
    "Celebration",
    "Events",
    "Important Notice",
    "Training",
    "Birthday",
]
AnnouncementPriority = Literal["Low", "Medium", "High"]


class AnnouncementWrite(BaseModel):
    model_config = ConfigDict(
        populate_by_name=True,
        str_strip_whitespace=True,
    )

    title: str = Field(min_length=1, max_length=150)
    category: AnnouncementCategory
    description: str = Field(min_length=1, max_length=2000)
    announcement_date: date = Field(alias="announcementDate")
    event_date: date = Field(alias="eventDate")
    priority: AnnouncementPriority = "Medium"

    @model_validator(mode="after")
    def validate_dates(self):
        if self.event_date < self.announcement_date:
            raise ValueError("Event date cannot be before announcement date.")
        return self


class AnnouncementRecord(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    id: int
    title: str
    category: AnnouncementCategory
    description: str
    announcement_date: date = Field(alias="announcementDate")
    event_date: date = Field(alias="eventDate")
    priority: AnnouncementPriority
    created_by: int = Field(alias="createdBy")
    created_at: datetime = Field(alias="createdAt")
    updated_at: datetime = Field(alias="updatedAt")
    audience: str = "All Employees"
    total_recipients: int = Field(alias="totalRecipients")
    read_count: int = Field(alias="readCount")
    unread_count: int = Field(alias="unreadCount")
    active: bool
    expired: bool
    upcoming: bool


class AnnouncementStatistics(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    total_announcements: int = Field(alias="totalAnnouncements")
    active_announcements: int = Field(alias="activeAnnouncements")
    expired_announcements: int = Field(alias="expiredAnnouncements")
    upcoming_announcements: int = Field(alias="upcomingAnnouncements")
    total_reads: int = Field(alias="totalReads")
    total_unread: int = Field(alias="totalUnread")


class AnnouncementListResponse(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    announcements: list[AnnouncementRecord]
    statistics: AnnouncementStatistics


class EmployeeAnnouncementRecord(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    id: int
    title: str
    category: AnnouncementCategory
    description: str
    announcement_date: date = Field(alias="announcementDate")
    event_date: date = Field(alias="eventDate")
    priority: AnnouncementPriority
    is_read: bool = Field(alias="isRead")


class NotificationRecord(BaseModel):
    model_config = ConfigDict(
        from_attributes=True,
        populate_by_name=True,
    )

    id: int
    title: str
    message: str
    notification_type: str | None = Field(default=None, alias="notificationType")
    recipient_id: int | None = Field(default=None, alias="recipientId")
    recipient_role: str = Field(alias="recipientRole")
    is_read: bool = Field(alias="isRead")
    created_at: datetime | None = Field(default=None, alias="createdAt")


class NotificationListResponse(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    notifications: list[NotificationRecord]
    total_count: int = Field(alias="totalCount")
    unread_count: int = Field(alias="unreadCount")
    limit: int
    offset: int


class NotificationSettings(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    new_task: bool = Field(alias="newTask")
    task_status: bool = Field(alias="taskStatus")
    task_deadline: bool = Field(alias="taskDeadline")
    new_leave_request: bool = Field(alias="newLeaveRequest")
    leave_status: bool = Field(alias="leaveStatus")
    late_attendance: bool = Field(alias="lateAttendance")
    absent_employee: bool = Field(alias="absentEmployee")
    announcements: bool
    new_employee: bool = Field(alias="newEmployee")
    project_status: bool = Field(alias="projectStatus")


class NotificationReadResult(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    notification_id: int = Field(alias="notificationId")
    is_read: bool = Field(alias="isRead")


class MarkAllReadResult(BaseModel):
    updated_count: int = Field(alias="updatedCount")


class NotificationCountResponse(BaseModel):
    unread_count: int = Field(alias="unreadCount")
