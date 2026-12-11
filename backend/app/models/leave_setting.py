from sqlalchemy import (
    Column,
    Integer,
    Boolean,
    DateTime,
    CheckConstraint,
    func
)

from app.database.connection import Base


class LeaveSetting(Base):
    __tablename__ = "leave_settings"

    id = Column(
        Integer,
        primary_key=True,
        default=1
    )

    max_consecutive_days = Column(
        Integer,
        nullable=False,
        default=15,
        server_default="15"
    )

    advance_notice_days = Column(
        Integer,
        nullable=False,
        default=2,
        server_default="2"
    )

    allow_half_day = Column(
        Boolean,
        nullable=False,
        default=True,
        server_default="1"
    )

    require_reason = Column(
        Boolean,
        nullable=False,
        default=True,
        server_default="1"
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
            name="ck_leave_settings_single_row"
        ),

        CheckConstraint(
            "max_consecutive_days > 0",
            name="ck_max_consecutive_days"
        ),

        CheckConstraint(
            "advance_notice_days >= 0",
            name="ck_advance_notice_days"
        ),
    )