from sqlalchemy import (
    Column,
    Integer,
    DateTime,
    ForeignKey,
    UniqueConstraint,
    func
)

from app.database.connection import Base


class ProjectMember(Base):

    __tablename__ = "project_members"

    __table_args__ = (
        UniqueConstraint(
            "project_id",
            "employee_id",
            name="uq_project_employee"
        ),
    )

    id = Column(
        Integer,
        primary_key=True,
        autoincrement=True
    )

    project_id = Column(
        Integer,
        ForeignKey("projects.id"),
        nullable=False,
        index=True
    )

    employee_id = Column(
        Integer,
        ForeignKey("employees.id"),
        nullable=False,
        index=True
    )

    assigned_at = Column(
        DateTime,
        nullable=False,
        server_default=func.now()
    )