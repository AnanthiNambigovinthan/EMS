
from sqlalchemy import (
    Column,
    Integer,
    String,
    Text,
    Boolean,
    DateTime,
)

from app.database.connection import Base


class EmployeeNotification(Base):

    __tablename__ = "notifications"

    id = Column(
        Integer,
        primary_key=True,
        autoincrement=True
    )

    title = Column(
        String(255),
        nullable=False
    )

    message = Column(
        Text,
        nullable=False
    )

    notification_type = Column(
        String(100),
        nullable=True
    )

    recipient_id = Column(
        Integer,
        nullable=True,
        index=True
    )

    recipient_role = Column(
        String(50),
        nullable=False
    )

    is_read = Column(
        Boolean,
        nullable=False
    )

    created_at = Column(
        DateTime,
        nullable=True
    )
