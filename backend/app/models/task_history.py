from sqlalchemy import (
    Column,
    Integer,
    String,
    Text,
    DateTime,
    ForeignKey,
    func
)

from app.database.connection import Base


class TaskHistory(Base):

    __tablename__ = "task_history"

    id = Column(
        Integer,
        primary_key=True,
        autoincrement=True
    )

    task_id = Column(
        Integer,
        ForeignKey("tasks.id"),
        nullable=False,
        index=True
    )

    employee_id = Column(
        Integer,
        ForeignKey("employees.id"),
        nullable=False,
        index=True
    )

    action = Column(
        String(50),
        nullable=False
    )

    old_status = Column(
        String(30),
        nullable=True
    )

    new_status = Column(
        String(30),
        nullable=True
    )

    remarks = Column(
        Text,
        nullable=True
    )

    changed_at = Column(
        DateTime,
        nullable=False,
        server_default=func.now()
    )