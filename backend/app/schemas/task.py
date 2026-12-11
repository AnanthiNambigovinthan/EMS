from datetime import date, datetime
from typing import Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    Field
)


# ========================================
# TASK PRIORITY AND STATUS
# ========================================

TaskPriority = Literal[
    "Low",
    "Medium",
    "High"
]

TaskStatus = Literal[
    "Pending",
    "In Progress",
    "Completed"
]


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

    description: str = Field(
        min_length=1
    )

    employee_id: int = Field(
        gt=0,
        alias="employeeId"
    )

    project_id: int | None = Field(
        default=None,
        gt=0,
        alias="projectId"
    )

    deadline: date

    priority: TaskPriority = "Medium"


# ========================================
# CREATE TASK
# ========================================

class TaskCreate(TaskBase):

    pass


# ========================================
# UPDATE TASK
# ========================================

class TaskUpdate(TaskBase):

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