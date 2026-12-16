
from datetime import date
from pydantic import BaseModel, ConfigDict, EmailStr


class EmployeeProfileResponse(BaseModel):
    employee_id: str
    full_name: str
    email: EmailStr
    phone: str | None = None
    designation: str | None = None
    joining_date: date | None = None
    employment_type: str | None = None
    department_name: str | None = None
    is_active: bool
    date_of_birth: date | None = None
    gender: str | None = None
    address: str | None = None

    model_config = ConfigDict(from_attributes=True)


class EmployeeProfileUpdate(BaseModel):
    full_name: str
    phone: str | None = None
    date_of_birth: date | None = None
    gender: str | None = None
    address: str | None = None
