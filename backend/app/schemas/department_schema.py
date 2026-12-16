from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator


class DepartmentWrite(BaseModel):
    model_config = ConfigDict(
        str_strip_whitespace=True,
        extra="forbid",
    )

    department_name: str = Field(min_length=1, max_length=100)
    description: str | None = Field(default=None, max_length=255)
    location: str | None = Field(default=None, max_length=255)
    established_date: date | None = None
    head_employee_id: int | None = Field(default=None, gt=0)

    @field_validator("description", "location")
    @classmethod
    def normalize_optional_text(cls, value):
        return value or None


class DepartmentCreate(DepartmentWrite):
    pass


class DepartmentUpdate(DepartmentWrite):
    pass


class DepartmentEmployeeResponse(BaseModel):
    id: int
    employee_id: str
    full_name: str
    designation: str | None = None
    is_active: bool | None = None


class DepartmentResponse(BaseModel):
    id: int
    department_name: str
    description: str | None = None
    location: str | None = None
    established_date: date | None = None
    head_employee_id: int | None = None
    head_employee_name: str | None = None
    employee_count: int
    created_at: datetime | None = None


class DepartmentDetailsResponse(DepartmentResponse):
    employees: list[DepartmentEmployeeResponse] = Field(
        default_factory=list
    )
