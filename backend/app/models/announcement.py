from sqlalchemy import (
    Column,
    Integer,
    String,
    Date,
    DateTime,
    Enum,
    ForeignKey,
    CheckConstraint,
    func,
)

from app.database.connection import Base


class Announcement(Base):

    __tablename__ = "announcements"

    id = Column(
        Integer,
        primary_key=True,
        autoincrement=True
    )

    title = Column(
        String(150),
        nullable=False
    )

    category = Column(
        Enum(
            "Holiday",
            "Dress Code",
            "Celebration",
            "Events",
            "Important Notice",
            "Training",
            "Birthday"
        ),
        nullable=False
    )

    description = Column(
        String(2000),
        nullable=False
    )

    announcement_date = Column(
        Date,
        nullable=False,
        index=True
    )

    event_date = Column(
        Date,
        nullable=False,
        index=True
    )

    priority = Column(
        Enum("Low", "Medium", "High"),
        nullable=False,
        default="Medium",
        server_default="Medium"
    )

    created_by = Column(
        Integer,
        ForeignKey("admins.id"),
        nullable=False,
        index=True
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
            "event_date >= announcement_date",
            name="ck_announcement_dates"
        ),
    )