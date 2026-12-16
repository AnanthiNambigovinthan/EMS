from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


LeaveStatus = Literal["Pending", "Approved", "Rejected", "Cancelled"]


class AdminLeaveRecord(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    id: str
    employee_id: str = Field(alias="employeeId")
    employee_email: str = Field(alias="employeeEmail")
    employee_name: str = Field(alias="employeeName")
    department_id: int | None = Field(default=None, alias="departmentId")
    department: str | None = None
    leave_type_id: int = Field(alias="leaveTypeId")
    leave_type: str = Field(alias="leaveType")
    from_date: date = Field(alias="fromDate")
    to_date: date = Field(alias="toDate")
    total_days: float = Field(alias="totalDays")
    reason: str
    status: LeaveStatus
    applied_date: datetime = Field(alias="appliedDate")
    admin_remarks: str = Field(alias="adminRemarks")
    reviewed_date: datetime | None = Field(default=None, alias="reviewedDate")


class AdminLeaveStatistics(BaseModel):
    total_requests: int = Field(alias="totalRequests")
    pending: int
    approved: int
    rejected: int
    cancelled: int


class AdminLeaveBalanceItem(BaseModel):
    annual_limit: float | None = Field(alias="annualLimit")
    used_days: float = Field(alias="usedDays")
    remaining_days: float | None = Field(alias="remainingDays")


class AdminEmployeeLeaveBalance(BaseModel):
    employee_id: str = Field(alias="employeeId")
    employee_name: str = Field(alias="employeeName")
    department: str | None = None
    year: int
    leave_balance: dict[str, AdminLeaveBalanceItem] = Field(alias="leaveBalance")


class AdminLeaveTypeSetting(BaseModel):
    id: int = Field(gt=0)
    name: str = Field(min_length=1, max_length=100)
    annual_limit: float | None = Field(
        default=None,
        alias="annualLimit",
        ge=0,
        le=365,
    )
    paid: bool
    enabled: bool

    @field_validator("name")
    @classmethod
    def normalize_name(cls, value):
        normalized = value.strip()
        if not normalized:
            raise ValueError("Leave type name is required.")
        return normalized


class AdminLeaveSettings(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    max_consecutive_days: int = Field(alias="maxConsecutiveDays", gt=0, le=365)
    advance_notice_days: int = Field(alias="advanceNoticeDays", ge=0, le=365)
    allow_half_day: bool = Field(alias="allowHalfDay")
    require_reason: bool = Field(alias="requireReason")
    leave_types: list[AdminLeaveTypeSetting] = Field(alias="leaveTypes")

    @model_validator(mode="after")
    def validate_unique_leave_types(self):
        ids = [leave_type.id for leave_type in self.leave_types]
        names = [leave_type.name.strip().casefold() for leave_type in self.leave_types]
        if len(ids) != len(set(ids)) or len(names) != len(set(names)):
            raise ValueError("Leave types must have unique IDs and names.")
        return self


class AdminLeaveReview(BaseModel):
    status: Literal["Approved", "Rejected"]
    remarks: str | None = Field(default=None, max_length=500)

    @field_validator("remarks")
    @classmethod
    def normalize_remarks(cls, value):
        return value.strip() if value else None
