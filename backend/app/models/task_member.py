from sqlalchemy import (
    Column,
    Integer,
    DateTime,
    ForeignKey,
    UniqueConstraint,
    Index,
    func,
)

from app.database.connection import Base


class TaskMember(Base):
    __tablename__ = "task_members"

    id = Column(
        Integer,
        primary_key=True,
        autoincrement=True
    )

    task_id = Column(
        Integer,
        ForeignKey("tasks.id"),
        nullable=False
    )

    employee_id = Column(
        Integer,
        ForeignKey("employees.id"),
        nullable=False
    )

    assigned_at = Column(
        DateTime,
        nullable=False,
        server_default=func.now()
    )

    __table_args__ = (
        UniqueConstraint(
            "task_id",
            "employee_id",
            name="uq_task_employee"
        ),

        Index(
            "idx_task_member_employee",
            "employee_id"
        ),
    )