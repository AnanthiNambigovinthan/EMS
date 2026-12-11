from sqlalchemy import (
    Column,
    Integer,
    Date,
    DateTime,
    Numeric,
    Enum,
    ForeignKey,
    UniqueConstraint,
    CheckConstraint,
    func
)

from app.database.connection import Base


class Attendance(Base):
    __tablename__ = "attendance"

    id = Column(
        Integer,
        primary_key=True,
        autoincrement=True
    )

    employee_id = Column(
        Integer,
        ForeignKey("employees.id"),
        nullable=False,
        index=True
    )

    attendance_date = Column(
        Date,
        nullable=False,
        index=True
    )

    login_time = Column(
        DateTime,
        nullable=False
    )

    logout_time = Column(
        DateTime,
        nullable=True
    )

    worked_hours = Column(
        Numeric(6, 2),
        nullable=True
    )

    status = Column(
        Enum("Present", "Incomplete"),
        nullable=False,
        default="Present",
        server_default="Present"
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
        UniqueConstraint(
            "employee_id",
            "attendance_date",
            name="uq_employee_attendance_date"
        ),

        CheckConstraint(
            "logout_time IS NULL OR logout_time >= login_time",
            name="ck_attendance_logout_time"
        ),

        CheckConstraint(
            "worked_hours >= 0",
            name="ck_attendance_worked_hours"
        ),
    )