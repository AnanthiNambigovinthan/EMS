from sqlalchemy import (
    Column,
    Integer,
    Date,
    DateTime,
    Numeric,
    Text,
    Enum,
    ForeignKey,
    CheckConstraint,
    func
)

from app.database.connection import Base


class Leave(Base):
    __tablename__ = "leaves"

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

    from_date = Column(
        Date,
        nullable=False
    )

    to_date = Column(
        Date,
        nullable=False
    )

    total_days = Column(
        Numeric(6, 2),
        nullable=False
    )

    reason = Column(
        Text,
        nullable=False
    )

    status = Column(
        Enum(
            "Pending",
            "Approved",
            "Rejected",
            "Cancelled"
        ),
        nullable=False,
        default="Pending",
        server_default="Pending"
    )

    applied_date = Column(
        DateTime,
        nullable=False,
        server_default=func.now()
    )

    admin_remarks = Column(
        Text,
        nullable=True
    )

    reviewed_date = Column(
        DateTime,
        nullable=True
    )

    reviewed_by = Column(
        Integer,
        ForeignKey("admins.id"),
        nullable=True
    )

    updated_at = Column(
        DateTime,
        nullable=False,
        server_default=func.now(),
        onupdate=func.now()
    )

    __table_args__ = (
        CheckConstraint(
            "to_date >= from_date",
            name="ck_leave_dates"
        ),

        CheckConstraint(
            "total_days > 0",
            name="ck_leave_total_days"
        ),
    )