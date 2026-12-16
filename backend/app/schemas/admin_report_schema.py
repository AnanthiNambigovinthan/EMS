from datetime import date, datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field


ReportType = Literal[
    "employee_summary",
    "employee_joining",
    "employee_details",
    "attendance_daily",
    "attendance_monthly",
    "attendance_employee",
    "attendance_department",
    "leave_summary",
    "leave_employee",
    "leave_department",
    "leave_type",
    "leave_balance",
    "project_summary",
    "task_summary",
    "task_monthly",
    "task_employee",
    "task_project",
    "performance_summary",
    "performance_department",
]


class ReportColumn(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    key: str
    label: str
    data_type: Literal["string", "number", "date", "boolean"] = Field(
        alias="dataType"
    )


class ReportChartItem(BaseModel):
    label: str
    value: int | float


class ReportChart(BaseModel):
    title: str
    items: list[ReportChartItem]


class AdminReportResponse(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    report_type: ReportType = Field(alias="reportType")
    title: str
    generated_at: datetime = Field(alias="generatedAt")
    from_date: date = Field(alias="fromDate")
    to_date: date = Field(alias="toDate")
    summary: dict[str, Any]
    columns: list[ReportColumn]
    rows: list[dict[str, Any]]
    charts: list[ReportChart] = Field(default_factory=list)
    notes: list[str] = Field(default_factory=list)
    total_count: int = Field(alias="totalCount")
    limit: int
    offset: int
