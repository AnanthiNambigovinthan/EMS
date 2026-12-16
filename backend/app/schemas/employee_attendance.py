
from datetime import date, datetime
from pydantic import BaseModel, ConfigDict


class EmployeeAttendanceResponse(BaseModel):
    employeeEmail: str
    date: date
    loginTime: datetime
    logoutTime: datetime | None = None
    workedHours: float | None = None
    status: str

    model_config = ConfigDict(from_attributes=True)


class EmployeeActiveSessionResponse(BaseModel):
    employeeEmail: str
    loginTime: datetime

    model_config = ConfigDict(from_attributes=True)
