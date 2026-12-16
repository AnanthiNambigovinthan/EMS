from sqlalchemy import (
    Column,
    Integer,
    String,
    Boolean,
    DateTime,
    ForeignKey,
    Date,
    Text
)

from sqlalchemy.sql import func
from sqlalchemy.orm import relationship

from app.database.connection import Base


class Employee(Base):

    __tablename__ = "employees"

    id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    employee_id = Column(
        String(50),
        unique=True,
        nullable=False
    )

    full_name = Column(String(100), nullable=False)

    email = Column(
        String(150),
        unique=True,
        nullable=False
    )

    username = Column(
        String(50),
        unique=True,
        nullable=False
    )

    hashed_password = Column(
        String(255),
        nullable=False
    )

    phone = Column(String(10), nullable=True)

    designation = Column(String(100), nullable=True)

    joining_date = Column(Date, nullable=True)

    employment_type = Column(String(30), nullable=True)

    department_id = Column(
        Integer,
        ForeignKey("departments.id"),
        nullable=True
    )

    # Additional employee information

    date_of_birth = Column(Date, nullable=True)

    gender = Column(String(30), nullable=True)

    address = Column(Text, nullable=True)

    # Employee status

    is_active = Column(
        Boolean,
        default=True,
        nullable=True
    )

    created_at = Column(
        DateTime,
        server_default=func.now(),
        nullable=True
    )

    # Department relationship

    department = relationship(
        "Department",
        back_populates="employees",
        foreign_keys=[department_id],
    )