
from datetime import date, datetime

from pydantic import BaseModel, Field, ConfigDict


class LeaveCreateRequest(BaseModel):
    leaveType: str
    fromDate: date
    toDate: date
    reason: str = Field(min_length=5, max_length=500)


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
