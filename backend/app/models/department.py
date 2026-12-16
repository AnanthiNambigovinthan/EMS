
from sqlalchemy import (
    Column,
    Integer,
    String,
    Boolean,
    Date,
    DateTime,
    ForeignKey,
)
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship

from app.database.connection import Base


class Department(Base):
    __tablename__ = "departments"

    id = Column(Integer, primary_key=True, index=True)
    department_name = Column(String(100), unique=True, nullable=False)
    description = Column(String(255), nullable=True)
    location = Column(String(255), nullable=True)
    established_date = Column(Date, nullable=True)
    head_employee_id = Column(
        Integer,
        ForeignKey(
            "employees.id",
            ondelete="SET NULL",
            name="fk_departments_head_employee",
            use_alter=True,
        ),
        nullable=True,
        index=True,
    )
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    employees = relationship(
        "Employee",
        back_populates="department",
        foreign_keys="Employee.department_id",
    )
    department_head = relationship(
        "Employee",
        foreign_keys=[head_employee_id],
        uselist=False,
    )
