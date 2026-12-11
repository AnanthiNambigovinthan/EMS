from datetime import time

from sqlalchemy import (
    Column,
    Integer,
    Time,
    JSON,
    DateTime,
    CheckConstraint,
    func,
)

from app.database.connection import Base


class AttendanceSetting(Base):

    __tablename__ = "attendance_settings"

    id = Column(
        Integer,
        primary_key=True,
        default=1,
        autoincrement=False
    )

    start_time = Column(
        Time,
        nullable=False,
        default=time(9, 0),
        server_default="09:00:00"
    )

    end_time = Column(
        Time,
        nullable=False,
        default=time(18, 0),
        server_default="18:00:00"
    )

    break_duration = Column(
        Integer,
        nullable=False,
        default=60,
        server_default="60"
    )

    grace_period = Column(
        Integer,
        nullable=False,
        default=15,
        server_default="15"
    )

    working_days = Column(
        JSON,
        nullable=False,
        default=lambda: [
            "Monday",
            "Tuesday",
            "Wednesday",
            "Thursday",
            "Friday"
        ]
    )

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

    __table_args__ = (

        CheckConstraint(
            "id = 1",
            name="ck_attendance_settings_single_row"
        ),

        CheckConstraint(
            "end_time > start_time",
            name="ck_attendance_office_times"
        ),

        CheckConstraint(
            "break_duration >= 0 AND "
            "break_duration * 60 < "
            "TIME_TO_SEC(end_time) - TIME_TO_SEC(start_time)",
            name="ck_attendance_break_duration"
        ),

        CheckConstraint(
            "grace_period BETWEEN 0 AND 120 AND "
            "grace_period * 60 < "
            "TIME_TO_SEC(end_time) - TIME_TO_SEC(start_time)",
            name="ck_attendance_grace_period"
        ),

        CheckConstraint(
            "JSON_TYPE(working_days) = 'ARRAY' AND "
            "JSON_LENGTH(working_days) BETWEEN 1 AND 7",
            name="ck_attendance_working_days"
        ),
    )