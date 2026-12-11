from sqlalchemy import (
    Column,
    Integer,
    String,
    Text,
    Date,
    DateTime,
    Enum,
    ForeignKey,
    Boolean,
    func
)

from app.database.connection import Base


class Task(Base):

    __tablename__ = "tasks"

    # TASK ID

    id = Column(
        Integer,
        primary_key=True,
        autoincrement=True
    )

    # PROJECT ID

    project_id = Column(
        Integer,
        ForeignKey("projects.id"),
        nullable=True,
        index=True
    )

    # ASSIGNED EMPLOYEE

    employee_id = Column(
        Integer,
        ForeignKey("employees.id"),
        nullable=False,
        index=True
    )

    # TASK TITLE

    title = Column(
        String(150),
        nullable=False
    )

    # TASK DESCRIPTION

    description = Column(
        Text,
        nullable=False
    )

    # TASK DEADLINE

    deadline = Column(
        Date,
        nullable=False
    )

    # TASK PRIORITY

    priority = Column(
        Enum(
            "Low",
            "Medium",
            "High"
        ),
        nullable=False,
        default="Medium",
        server_default="Medium"
    )

    # TASK STATUS

    status = Column(
        Enum(
            "Pending",
            "In Progress",
            "Completed"
        ),
        nullable=False,
        default="Pending",
        server_default="Pending"
    )

    # CREATED DATE AND TIME

    created_at = Column(
        DateTime,
        nullable=False,
        server_default=func.now()
    )

    # UPDATED DATE AND TIME

    updated_at = Column(
        DateTime,
        nullable=False,
        server_default=func.now(),
        onupdate=func.now()
    )

    # SOFT DELETE STATUS

    is_deleted = Column(
        Boolean,
        nullable=False,
        default=False,
        server_default="0"
    )

    # DELETED DATE AND TIME

    deleted_at = Column(
        DateTime,
        nullable=True
    )