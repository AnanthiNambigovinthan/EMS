from datetime import date, datetime, time
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator


AttendanceStatus = Literal[
    "Present",
    "Absent",
    "Late",
    "Half Day",
    "On Leave",
    "Incomplete",
    "Not Marked",
    "Not Scheduled",
    "Upcoming",
]


class AdminAttendanceSettings(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    start_time: time = Field(alias="startTime")
    end_time: time = Field(alias="endTime")
    break_duration: int = Field(alias="breakDuration", ge=0, le=1439)
    grace_period: int = Field(alias="gracePeriod", ge=0, le=120)
    working_days: list[str] = Field(alias="workingDays", min_length=1)

    @model_validator(mode="after")
    def validate_policy(self):
        days = {
            "Monday", "Tuesday", "Wednesday", "Thursday",
            "Friday", "Saturday", "Sunday",
        }
        duration_minutes = (
            self.end_time.hour * 60 + self.end_time.minute
            - self.start_time.hour * 60 - self.start_time.minute
        )
        if self.end_time <= self.start_time:
            raise ValueError("Office end time must be after start time.")
        if self.break_duration >= duration_minutes:
            raise ValueError("Break must be shorter than the workday.")
        if self.grace_period >= duration_minutes:
            raise ValueError("Grace period must be shorter than the workday.")
        if len(self.working_days) != len(set(self.working_days)):
            raise ValueError("Working days cannot contain duplicates.")
        if any(day not in days for day in self.working_days):
            raise ValueError("Working days contains an invalid weekday.")
        return self


class AdminAttendanceRecord(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    employee_id: int = Field(alias="employeeId")
    employee_code: str = Field(alias="employeeCode")
    employee_name: str = Field(alias="employeeName")
    department_id: int | None = Field(default=None, alias="departmentId")
    department: str | None = None
    attendance_date: date = Field(alias="date")
    login_time: datetime | None = Field(default=None, alias="loginTime")
    logout_time: datetime | None = Field(default=None, alias="logoutTime")
    worked_hours: float | None = Field(default=None, alias="workedHours")
    status: AttendanceStatus
    additional_statuses: list[AttendanceStatus] = Field(
        default_factory=list,
        alias="additionalStatuses",
    )
    is_working: bool = Field(default=False, alias="isWorking")


class AdminAttendanceStatistics(BaseModel):
    total_employees: int = Field(alias="totalEmployees")
    present: int
    absent: int
    late: int
    half_day: int = Field(alias="halfDay")
    on_leave: int = Field(alias="onLeave")
    not_marked: int = Field(alias="notMarked")
    incomplete: int
    not_scheduled: int = Field(alias="notScheduled")
    currently_working: int = Field(alias="currentlyWorking")


class AdminAttendanceListResponse(BaseModel):
    attendance_date: date = Field(alias="date")
    records: list[AdminAttendanceRecord]
    statistics: AdminAttendanceStatistics


class AdminEmployeeAttendanceHistory(BaseModel):
    employee_id: int = Field(alias="employeeId")
    employee_code: str = Field(alias="employeeCode")
    employee_name: str = Field(alias="employeeName")
    department: str | None = None
    from_date: date = Field(alias="fromDate")
    to_date: date = Field(alias="toDate")
    records: list[AdminAttendanceRecord]


class AdminMonthlyAttendanceSummary(BaseModel):
    employee_id: int = Field(alias="employeeId")
    employee_code: str = Field(alias="employeeCode")
    employee_name: str = Field(alias="employeeName")
    department: str | None = None
    year: int
    month: int
    total_working_days: int = Field(alias="totalWorkingDays")
    present: int
    absent: int
    late: int
    half_day: int = Field(alias="halfDay")
    on_leave: int = Field(alias="onLeave")
    incomplete: int
    not_marked: int = Field(alias="notMarked")
    worked_hours: float = Field(alias="workedHours")
    records: list[AdminAttendanceRecord]
