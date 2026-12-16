from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.admin_attendance_schema import AttendanceStatus


class PerformanceEmployeeSummary(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    employee_id: int = Field(alias="employeeId")
    employee_code: str = Field(alias="employeeCode")
    name: str
    email: str
    designation: str | None
    department_id: int | None = Field(alias="departmentId")
    department: str | None
    total_assigned_tasks: int = Field(alias="totalAssignedTasks")
    completed_tasks: int = Field(alias="completedTasks")
    pending_tasks: int = Field(alias="pendingTasks")
    in_progress_tasks: int = Field(alias="inProgressTasks")
    overdue_tasks: int = Field(alias="overdueTasks")
    task_completion_rate: float | None = Field(alias="taskCompletionRate")
    project_count: int = Field(alias="projectCount")
    present_days: int = Field(alias="presentDays")
    late_days: int = Field(alias="lateDays")
    half_day_days: int = Field(alias="halfDayDays")
    absent_days: int = Field(alias="absentDays")
    on_leave_days: int = Field(alias="onLeaveDays")
    incomplete_days: int = Field(alias="incompleteDays")
    total_working_hours: float = Field(alias="totalWorkingHours")
    average_working_hours: float | None = Field(alias="averageWorkingHours")
    attendance_rate: float | None = Field(alias="attendanceRate")
    attendance_classification: str = Field(alias="attendanceClassification")
    attendance_data_available: bool = Field(alias="attendanceDataAvailable")


class PerformanceDepartmentSummary(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    department_id: int | None = Field(alias="departmentId")
    department: str
    employee_count: int = Field(alias="employeeCount")
    total_assigned_tasks: int = Field(alias="totalAssignedTasks")
    completed_tasks: int = Field(alias="completedTasks")
    average_task_completion_rate: float | None = Field(
        alias="averageTaskCompletionRate"
    )
    average_attendance_rate: float | None = Field(alias="averageAttendanceRate")


class PerformanceStatistics(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    total_employees: int = Field(alias="totalEmployees")
    total_assigned_tasks: int = Field(alias="totalAssignedTasks")
    completed_tasks: int = Field(alias="completedTasks")
    average_task_completion_rate: float | None = Field(
        alias="averageTaskCompletionRate"
    )
    average_attendance_rate: float | None = Field(alias="averageAttendanceRate")


class PerformanceAttendanceRecord(BaseModel):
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


class PerformanceTaskDetail(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    task_id: int = Field(alias="taskId")
    title: str
    deadline: date
    status: str
    project_name: str | None = Field(alias="projectName")


class PerformanceProjectDetail(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    project_id: int = Field(alias="projectId")
    name: str
    status: str
    start_date: date = Field(alias="startDate")
    end_date: date = Field(alias="endDate")


class PerformanceReport(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    from_date: date = Field(alias="fromDate")
    to_date: date = Field(alias="toDate")
    task_status_as_of: date = Field(alias="taskStatusAsOf")
    holiday_calendar_configured: bool = Field(alias="holidayCalendarConfigured")
    notes: list[str]
    statistics: PerformanceStatistics
    employees: list[PerformanceEmployeeSummary]
    departments: list[PerformanceDepartmentSummary]


class PerformanceEmployeeDetails(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    from_date: date = Field(alias="fromDate")
    to_date: date = Field(alias="toDate")
    task_status_as_of: date = Field(alias="taskStatusAsOf")
    holiday_calendar_configured: bool = Field(alias="holidayCalendarConfigured")
    notes: list[str]
    employee: PerformanceEmployeeSummary
    attendance_records: list[PerformanceAttendanceRecord] = Field(
        alias="attendanceRecords"
    )
    tasks: list[PerformanceTaskDetail]
    projects: list[PerformanceProjectDetail]
