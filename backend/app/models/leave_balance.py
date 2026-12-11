from sqlalchemy import (
    Column,
    Integer,
    Numeric,
    DateTime,
    ForeignKey,
    UniqueConstraint,
    CheckConstraint,
    func
)

from app.database.connection import Base


class LeaveBalance(Base):
    __tablename__ = "leave_balances"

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

    leave_type_id = Column(
        Integer,
        ForeignKey("leave_types.id"),
        nullable=False,
        index=True
    )

    year = Column(
        Integer,
        nullable=False
    )

    allocated_days = Column(
        Numeric(6, 2),
        nullable=True
    )

    used_days = Column(
        Numeric(6, 2),
        nullable=False,
        default=0,
        server_default="0"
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
            "leave_type_id",
            "year",
            name="uq_employee_leave_year"
        ),

        CheckConstraint(
            "allocated_days >= 0",
            name="ck_leave_allocated_days"
        ),

        CheckConstraint(
            "used_days >= 0",
            name="ck_leave_used_days"
        ),

        CheckConstraint(
            "allocated_days IS NULL OR "
            "used_days <= allocated_days",
            name="ck_leave_balance_limit"
        ),

        CheckConstraint(
            "year >= 1900",
            name="ck_leave_balance_year"
        ),
    )