from datetime import date, datetime
from typing import Literal, Annotated

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    model_validator
)


TaskPriority = Literal["Low", "Medium", "High"]

TaskStatus = Literal[
    "Pending",
    "In Progress",
    "Completed"
]

EmployeeId = Annotated[int, Field(gt=0)]


# ========================================
# COMMON TASK FIELDS
# ========================================

class TaskBase(BaseModel):

    model_config = ConfigDict(
        populate_by_name=True,
        str_strip_whitespace=True
    )

    title: str = Field(
        min_length=1,
        max_length=150
    )

    description: str = Field(min_length=1)

    project_id: int | None = Field(
        default=None,
        gt=0,
        alias="projectId"
    )

    deadline: date

    priority: TaskPriority = "Medium"


# ========================================
# TASK ASSIGNMENT REQUEST
# ========================================

class TaskAssignmentRequest(TaskBase):

    employee_id: EmployeeId | None = Field(
        default=None,
        alias="employeeId"
    )

    employee_ids: list[EmployeeId] = Field(
        default_factory=list,
        alias="employeeIds"
    )

    @model_validator(mode="after")
    def validate_employees(self):

        # VALIDATE EXPLICIT MULTIPLE SELECTION

        if "employee_ids" in self.model_fields_set:

            if not self.employee_ids:
                raise ValueError(
                    "Select at least one employee."
                )

        # SUPPORT OLD SINGLE EMPLOYEE REQUESTS

        else:

            if self.employee_id is None:
                raise ValueError(
                    "Select at least one employee."
                )

            self.employee_ids = [self.employee_id]

            # Preserve whether the client supplied
            # the multiple employee field.
            self.model_fields_set.discard("employee_ids")

        # PREVENT DUPLICATE EMPLOYEES

        if len(self.employee_ids) != len(
            set(self.employee_ids)
        ):
            raise ValueError(
                "Duplicate employee IDs are not allowed."
            )

        # VALIDATE PRIMARY EMPLOYEE

        if (
            self.employee_id is not None
            and self.employee_id not in self.employee_ids
        ):
            raise ValueError(
                "Primary employee must belong "
                "to the selected employee list."
            )

        # SET PRIMARY EMPLOYEE

        if self.employee_id is None:
            self.employee_id = self.employee_ids[0]

        return self


# ========================================
# CREATE TASK
# ========================================

class TaskCreate(TaskAssignmentRequest):

    pass


# ========================================
# UPDATE TASK
# ========================================

class TaskUpdate(TaskAssignmentRequest):

    status: TaskStatus


# ========================================
# UPDATE TASK STATUS
# ========================================

class TaskStatusUpdate(BaseModel):

    status: TaskStatus

    remarks: str | None = Field(
        default=None,
        max_length=1000
    )


# ========================================
# TASK RESPONSE
# ========================================

class TaskResponse(TaskBase):

    model_config = ConfigDict(
        from_attributes=True,
        populate_by_name=True
    )

    id: int

    employee_id: EmployeeId = Field(
        alias="employeeId"
    )

    employee_ids: list[EmployeeId] = Field(
        default_factory=list,
        alias="employeeIds"
    )

    status: TaskStatus

    created_at: datetime

    updated_at: datetime


# ========================================
# TASK HISTORY RESPONSE
# ========================================

class TaskHistoryResponse(BaseModel):

    model_config = ConfigDict(
        from_attributes=True
    )

    id: int

    task_id: int

    employee_id: int

    action: str

    old_status: str | None = None

    new_status: str | None = None

    remarks: str | None = None

    changed_at: datetime