from sqlalchemy import (
    Column,
    Integer,
    String,
    Numeric,
    Boolean,
    DateTime,
    CheckConstraint,
    func
)

from app.database.connection import Base


class LeaveType(Base):
    __tablename__ = "leave_types"

    id = Column(
        Integer,
        primary_key=True,
        autoincrement=True
    )

    name = Column(
        String(100),
        nullable=False,
        unique=True
    )

    annual_limit = Column(
        Numeric(6, 2),
        nullable=True
    )

    paid = Column(
        Boolean,
        nullable=False,
        default=True,
        server_default="1"
    )

    enabled = Column(
        Boolean,
        nullable=False,
        default=True,
        server_default="1"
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
            "annual_limit >= 0",
            name="ck_leave_annual_limit"
        ),
    )