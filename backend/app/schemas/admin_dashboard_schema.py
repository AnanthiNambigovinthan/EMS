from datetime import date, datetime

from pydantic import BaseModel


class CountItem(BaseModel):
    name: str
    value: int


class DashboardEmployee(BaseModel):
    employeeId: str
    employeeName: str
    designation: str | None = None
    department: str
    joiningDate: date | None = None


class DashboardAttendancePoint(BaseModel):
    date: date
    label: str
    present: int
    absent: int
    late: int
    halfDay: int
    onLeave: int
    notMarked: int
    incomplete: int
    attendancePercentage: float | None = None


class DashboardAttendanceToday(DashboardAttendancePoint):
    activeEmployees: int
    notScheduled: int
    presentToday: int
    attendanceDataAvailable: bool


class EmployeeOverview(BaseModel):
    activeEmployees: int
    inactiveEmployees: int
    departmentDistribution: list[CountItem]
    employmentTypeDistribution: list[CountItem]
    recentlyJoined: list[DashboardEmployee]


class AttendanceOverview(BaseModel):
    today: DashboardAttendanceToday
    weeklyTrend: list[DashboardAttendancePoint]
    monthlyTrend: list[DashboardAttendancePoint]
    provisional: bool
    attendanceNote: str
    presentTodayRule: str


class RecentLeaveRequest(BaseModel):
    id: int
    employeeId: str
    employeeName: str
    leaveType: str
    status: str
    fromDate: date
    toDate: date
    appliedDate: datetime


class LeaveOverview(BaseModel):
    totalRequests: int
    pending: int
    approved: int
    rejected: int
    onLeaveToday: int
    recentRequests: list[RecentLeaveRequest]


class ProjectDeadline(BaseModel):
    id: int
    name: str
    status: str
    endDate: date


class ProjectCompletion(BaseModel):
    id: int
    name: str
    totalTasks: int
    completedTasks: int
    completionPercentage: float | None = None


class ProjectOverview(BaseModel):
    totalProjects: int
    activeProjects: int
    completedProjects: int
    statusDistribution: list[CountItem]
    upcomingDeadlines: list[ProjectDeadline]
    taskCompletionPercentage: float | None = None
    taskCompletionByProject: list[ProjectCompletion]


class TaskDeadline(BaseModel):
    id: int
    title: str
    status: str
    priority: str
    deadline: date


class TaskOverview(BaseModel):
    totalTasks: int
    pendingTasks: int
    inProgressTasks: int
    completedTasks: int
    overdueTasks: int
    tasksDueToday: int
    upcomingDeadlines: list[TaskDeadline]
    priorityDistribution: list[CountItem]
    completionPercentage: float | None = None


class RecentAnnouncement(BaseModel):
    id: int
    title: str
    category: str
    priority: str
    announcementDate: date
    eventDate: date
    createdAt: datetime


class RecentTaskAssignment(BaseModel):
    taskId: int
    taskTitle: str
    employeeId: str
    employeeName: str
    action: str
    occurredAt: datetime


class RecentProjectActivity(BaseModel):
    projectId: int
    projectName: str
    employeeId: str
    employeeName: str
    occurredAt: datetime


class RecentActivity(BaseModel):
    announcements: list[RecentAnnouncement]
    taskAssignments: list[RecentTaskAssignment]
    projectMemberships: list[RecentProjectActivity]
    leaveRequests: list[RecentLeaveRequest]


class DashboardSummary(BaseModel):
    totalEmployees: int
    presentToday: int
    absentToday: int
    onLeaveToday: int
    activeProjects: int
    tasksDueToday: int


class AdminDashboardResponse(BaseModel):
    generatedAt: datetime
    currentDate: date
    summary: DashboardSummary
    employeeOverview: EmployeeOverview
    attendanceOverview: AttendanceOverview
    leaveOverview: LeaveOverview
    projectOverview: ProjectOverview
    taskOverview: TaskOverview
    recentActivity: RecentActivity
    unreadNotificationCount: int
