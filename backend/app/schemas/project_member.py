from datetime import datetime

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_validator
)


# Assign employees to a project
class ProjectMemberCreate(BaseModel):

    employee_ids: list[int] = Field(
        min_length=1
    )

    @field_validator("employee_ids")
    @classmethod
    def validate_employee_ids(cls, value):

        if any(employee_id <= 0 for employee_id in value):
            raise ValueError(
                "Employee IDs must be positive"
            )

        if len(value) != len(set(value)):
            raise ValueError(
                "Duplicate employee IDs are not allowed"
            )

        return value


# Project member response
class ProjectMemberResponse(BaseModel):

    model_config = ConfigDict(
        from_attributes=True
    )

    id: int

    project_id: int

    employee_id: int

    assigned_at: datetime


# Employee information for assignment dropdown
class EmployeeOption(BaseModel):

    id: int

    employee_id: str

    full_name: str

    designation: str | None = None