from datetime import date, datetime
from typing import Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    model_validator
)


# Allowed project statuses
ProjectStatus = Literal[
    "Pending",
    "In Progress",
    "Completed"
]


# Common project fields
class ProjectBase(BaseModel):

    model_config = ConfigDict(
        str_strip_whitespace=True,
        populate_by_name=True
    )

    name: str = Field(
        min_length=1,
        max_length=100
    )

    description: str = Field(
        min_length=1,
        max_length=500
    )

    start_date: date = Field(
        alias="startDate"
    )

    end_date: date = Field(
        alias="endDate"
    )

    status: ProjectStatus = "Pending"

    # Validate project dates
    @model_validator(mode="after")
    def validate_dates(self):

        if self.end_date < self.start_date:
            raise ValueError(
                "End date cannot be before start date."
            )

        return self


# Create project request
class ProjectCreate(ProjectBase):
    pass


# Update project request
class ProjectUpdate(ProjectBase):
    pass


# Project response
class ProjectResponse(ProjectBase):

    id: int

    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(
        from_attributes=True,
        populate_by_name=True,
        str_strip_whitespace=True
    )