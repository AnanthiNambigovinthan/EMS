from sqlalchemy import (
    Column,
    Integer,
    DateTime,
    ForeignKey,
    UniqueConstraint,
    func,
)

from app.database.connection import Base


class AnnouncementRead(Base):

    __tablename__ = "announcement_reads"

    id = Column(
        Integer,
        primary_key=True,
        autoincrement=True
    )

    announcement_id = Column(
        Integer,
        ForeignKey(
            "announcements.id",
            ondelete="CASCADE"
        ),
        nullable=False,
        index=True
    )

    employee_id = Column(
        Integer,
        ForeignKey("employees.id"),
        nullable=False,
        index=True
    )

    read_at = Column(
        DateTime,
        nullable=False,
        server_default=func.now()
    )

    __table_args__ = (
        UniqueConstraint(
            "announcement_id",
            "employee_id",
            name="uq_announcement_employee"
        ),
    )