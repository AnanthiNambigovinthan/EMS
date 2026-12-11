from sqlalchemy import (
    Column,
    Integer,
    Boolean,
    DateTime,
    CheckConstraint,
    func,
)

from app.database.connection import Base


class NotificationSetting(Base):

    __tablename__ = "notification_settings"

    id = Column(
        Integer,
        primary_key=True,
        default=1,
        autoincrement=False
    )

    # Task Notifications

    new_task = Column(
        Boolean,
        nullable=False,
        default=True,
        server_default="1"
    )

    task_status = Column(
        Boolean,
        nullable=False,
        default=True,
        server_default="1"
    )

    task_deadline = Column(
        Boolean,
        nullable=False,
        default=True,
        server_default="1"
    )

    # Leave Notifications

    new_leave_request = Column(
        Boolean,
        nullable=False,
        default=True,
        server_default="1"
    )

    leave_status = Column(
        Boolean,
        nullable=False,
        default=True,
        server_default="1"
    )

    # Attendance Notifications

    late_attendance = Column(
        Boolean,
        nullable=False,
        default=True,
        server_default="1"
    )

    absent_employee = Column(
        Boolean,
        nullable=False,
        default=True,
        server_default="1"
    )

    # General Notifications

    announcements = Column(
        Boolean,
        nullable=False,
        default=True,
        server_default="1"
    )

    new_employee = Column(
        Boolean,
        nullable=False,
        default=True,
        server_default="1"
    )

    project_status = Column(
        Boolean,
        nullable=False,
        default=True,
        server_default="1"
    )

    # Timestamps

    created_at = Column(
        DateTime,
        nullable=False,
        server_default=func.now()
    )

    updated_at = Column(
        DateTime,
        nullable=False,
        server_default=func.now(),
        onupdate=func.now()
    )

    # Constraints

    __table_args__ = (

        CheckConstraint(
            "id = 1",
            name="ck_notification_settings_single_row"
        ),

        CheckConstraint(
            """
            new_task IN (0, 1)
            AND task_status IN (0, 1)
            AND task_deadline IN (0, 1)
            AND new_leave_request IN (0, 1)
            AND leave_status IN (0, 1)
            AND late_attendance IN (0, 1)
            AND absent_employee IN (0, 1)
            AND announcements IN (0, 1)
            AND new_employee IN (0, 1)
            AND project_status IN (0, 1)
            """,
            name="ck_notification_settings_boolean"
        ),
    )