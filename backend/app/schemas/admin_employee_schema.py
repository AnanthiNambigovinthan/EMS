from datetime import date, datetime
from typing import Optional

from pydantic import (
    BaseModel,
    EmailStr,
    Field,
    ConfigDict,
    field_validator
)


# ========================================
# COMMON EMPLOYEE FIELDS
# ========================================

class AdminEmployeeBase(BaseModel):

    model_config = ConfigDict(
        str_strip_whitespace=True,
        extra="forbid"
    )

    employee_id: str = Field(
        min_length=1,
        max_length=50
    )

    full_name: str = Field(
        min_length=1,
        max_length=100
    )

    email: EmailStr = Field(max_length=150)

    username: str = Field(
        min_length=3,
        max_length=50
    )

    phone: str = Field(
        pattern=r"^[0-9]{10}$"
    )

    department_id: int = Field(gt=0)

    designation: str = Field(
        min_length=1,
        max_length=100
    )

    joining_date: date

    employment_type: str = Field(
        min_length=1,
        max_length=30
    )

    date_of_birth: Optional[date] = None

    gender: Optional[str] = Field(
        default=None,
        max_length=30
    )

    address: Optional[str] = Field(
        default=None,
        max_length=1000
    )

    is_active: bool = True

    @field_validator("date_of_birth")
    @classmethod
    def validate_date_of_birth(cls, value):
        if value and value >= date.today():
            raise ValueError(
                "Date of birth must be in the past"
            )

        return value


# ========================================
# CREATE EMPLOYEE
# ========================================

class AdminEmployeeCreate(AdminEmployeeBase):

    password: str = Field(
        min_length=8,
        max_length=72
    )

    @field_validator("password", mode="before")
    @classmethod
    def validate_password(cls, value):
        if isinstance(value, str):
            if value != value.strip():
                raise ValueError(
                    "Password cannot start or end with spaces"
                )

            if len(value.encode("utf-8")) > 72:
                raise ValueError(
                    "Password must not exceed 72 bytes"
                )

        return value


# ========================================
# UPDATE EMPLOYEE
# ========================================

class AdminEmployeeUpdate(AdminEmployeeBase):
    pass


# ========================================
# EMPLOYEE RESPONSE
# ========================================

class AdminEmployeeResponse(BaseModel):

    model_config = ConfigDict(
        from_attributes=True
    )

    id: int

    employee_id: str

    full_name: str

    email: str

    username: str

    phone: Optional[str] = None

    department_id: Optional[int] = None

    department_name: Optional[str] = None

    designation: Optional[str] = None

    joining_date: Optional[date] = None

    employment_type: Optional[str] = None

    date_of_birth: Optional[date] = None

    gender: Optional[str] = None

    address: Optional[str] = None

    is_active: Optional[bool] = None

    created_at: Optional[datetime] = None


# ========================================
# EMPLOYEE STATISTICS
# ========================================

class AdminEmployeeStats(BaseModel):

    total_employees: int

    active_employees: int

    inactive_employees: int

    total_departments: int


# ========================================
# DEPARTMENT DROPDOWN RESPONSE
# ========================================

class AdminDepartmentResponse(BaseModel):

    model_config = ConfigDict(
        from_attributes=True
    )

    id: int

    department_name: str