
from datetime import date, datetime

from pydantic import BaseModel, Field, ConfigDict


class LeaveCreateRequest(BaseModel):
    leaveType: str
    fromDate: date
    toDate: date
    reason: str = Field(default="", max_length=500)
    halfDay: bool = False


class LeaveResponse(BaseModel):
    id: str
    employeeId: str
    employeeEmail: str
    employeeName: str
    leaveType: str
    fromDate: date
    toDate: date
    totalDays: float
    reason: str
    status: str
    appliedDate: datetime
    adminRemarks: str = ""
    reviewedDate: datetime | None = None

    model_config = ConfigDict(from_attributes=True)
