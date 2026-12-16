import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

import {
  ArrowUpRight,
  CalendarDays,
  ClipboardList,
  Clock3,
  FolderKanban,
  RefreshCw,
  UserCheck,
  UserX,
  Users,
} from "lucide-react";

import { fetchAdminDashboard } from "../../../redux/features/dashboard/dashboardSlice";
import DashboardCharts from "./DashboardCharts";
import "./Dashboard.css";

const formatDate = (value) => {
  if (!value) return "Date unavailable";
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const formatDateTime = (value) => {
  if (!value) return "Time unavailable";
  return new Date(value).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const displayPercent = (value) =>
  value === null || value === undefined
    ? "Not Available"
    : `${value}%`;

function DashboardList({ items, emptyMessage }) {
  if (!items?.length) {
    return <p className="ws-dashboard-empty">{emptyMessage}</p>;
  }

  return (
    <ul className="ws-dashboard-list">
      {items.map((item) => (
        <li key={item.key}>
          <div className="ws-dashboard-list-main">
            <strong>{item.title}</strong>
            <span>{item.details}</span>
          </div>
          <div className="ws-dashboard-list-meta">
            {item.status && (
              <span className="ws-dashboard-status">{item.status}</span>
            )}
            <time>{item.date}</time>
          </div>
        </li>
      ))}
    </ul>
  );
}

function Dashboard() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const dashboard = useSelector((state) => state.adminDashboard.data);
  const loading = useSelector((state) => state.adminDashboard.loading);
  const error = useSelector((state) => state.adminDashboard.error);
  const adminProfile = useSelector(
    (state) => state.adminSettings.adminProfile
  );
  const companySettings = useSelector(
    (state) => state.adminSettings.companySettings
  );

  useEffect(() => {
    dispatch(fetchAdminDashboard());
  }, [dispatch]);

  const summary = dashboard?.summary;
  const attendance = dashboard?.attendanceOverview;
  const employees = dashboard?.employeeOverview;
  const leaves = dashboard?.leaveOverview;
  const projects = dashboard?.projectOverview;
  const tasks = dashboard?.taskOverview;
  const activity = dashboard?.recentActivity;
  const stats = [
    {
      id: "employees",
      title: "Total Employees",
      value: summary?.totalEmployees,
      description: "Active and inactive employees",
      icon: Users,
      color: "teal",
      path: "/admin/employees",
    },
    {
      id: "present",
      title: "Present Today",
      value: summary?.presentToday,
      description: "Includes Late, Half Day and Incomplete",
      icon: UserCheck,
      color: "green",
      path: "/admin/attendance",
    },
    {
      id: "absent",
      title: "Absent Today",
      value: summary?.absentToday,
      description: "After scheduled hours; not-marked is separate",
      icon: UserX,
      color: "red",
      path: "/admin/attendance",
    },
    {
      id: "leave",
      title: "On Leave",
      value: summary?.onLeaveToday,
      description: "Approved leave today",
      icon: CalendarDays,
      color: "orange",
      path: "/admin/leaves",
    },
    {
      id: "projects",
      title: "Active Projects",
      value: summary?.activeProjects,
      description: "Projects marked In Progress",
      icon: FolderKanban,
      color: "blue",
      path: "/admin/projects",
    },
    {
      id: "tasks",
      title: "Tasks Due Today",
      value: summary?.tasksDueToday,
      description: "Open tasks with today's deadline",
      icon: ClipboardList,
      color: "purple",
      path: "/admin/tasks",
    },
  ];

  const attendanceStatuses = [
    ["Present", attendance?.today?.present],
    ["Late", attendance?.today?.late],
    ["Half Day", attendance?.today?.halfDay],
    ["Absent", attendance?.today?.absent],
    ["On Leave", attendance?.today?.onLeave],
    ["Not Marked", attendance?.today?.notMarked],
    ["Incomplete", attendance?.today?.incomplete],
  ];

  const recentlyJoined = (employees?.recentlyJoined || []).map((employee) => ({
    key: employee.employeeId,
    title: employee.employeeName,
    details: [
      employee.employeeId,
      employee.designation || "No designation",
      employee.department,
    ].join(" · "),
    date: formatDate(employee.joiningDate),
  }));
  const recentLeaves = (leaves?.recentRequests || []).map((leave) => ({
    key: leave.id,
    title: `${leave.employeeName} · ${leave.leaveType}`,
    details: `${leave.employeeId} · ${formatDate(leave.fromDate)} – ${formatDate(leave.toDate)}`,
    status: leave.status,
    date: formatDateTime(leave.appliedDate),
  }));
  const projectDeadlines = (projects?.upcomingDeadlines || []).map((project) => ({
    key: project.id,
    title: project.name,
    details: `Project · ${project.status}`,
    status: project.status,
    date: formatDate(project.endDate),
  }));
  const taskDeadlines = (tasks?.upcomingDeadlines || []).map((task) => ({
    key: task.id,
    title: task.title,
    details: `Task · ${task.priority} priority`,
    status: task.status,
    date: formatDate(task.deadline),
  }));
  const announcementItems = (activity?.announcements || []).map((item) => ({
    key: item.id,
    title: item.title,
    details: `${item.category} · ${item.priority} priority`,
    date: formatDateTime(item.createdAt),
  }));
  const taskActivityItems = (activity?.taskAssignments || []).map((item, index) => ({
    key: `${item.taskId}-${item.employeeId}-${item.occurredAt}-${index}`,
    title: item.taskTitle,
    details: `${item.action === "Created" ? "Assigned to" : "Reassigned to"} ${item.employeeName} (${item.employeeId})`,
    date: formatDateTime(item.occurredAt),
  }));
  const projectActivityItems = (activity?.projectMemberships || []).map((item) => ({
    key: `${item.projectId}-${item.employeeId}-${item.occurredAt}`,
    title: item.projectName,
    details: `${item.employeeName} (${item.employeeId}) · current project membership`,
    date: formatDateTime(item.occurredAt),
  }));

  const adminName =
    adminProfile?.fullName || "Administrator";
  const companyName =
    companySettings?.name || "Employee Management System";
  const dashboardTime = dashboard?.generatedAt
    ? formatDateTime(dashboard.generatedAt)
    : "Loading dashboard time...";

  return (
    <div className="ws-dashboard">
      <div className="ws-dashboard-heading">
        <div>
          <h1>Welcome, {adminName}!</h1>
          <p>
            {companyName} · Here's what's happening in your workspace.
          </p>
        </div>
        <div className="ws-dashboard-heading-actions">
          <div className="ws-dashboard-date">
            <CalendarDays size={18} />
            <span>{dashboardTime}</span>
          </div>
          <button
            type="button"
            className="ws-dashboard-refresh"
            onClick={() => dispatch(fetchAdminDashboard())}
            disabled={loading}
            aria-label="Refresh dashboard data"
          >
            <RefreshCw size={17} className={loading ? "is-spinning" : ""} />
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>
      </div>

      <div className="ws-dashboard-banner">
        <div>
          <span className="ws-banner-label">WORKSPACE OVERVIEW</span>
          <h2>Employee Management Dashboard</h2>
          <p>
            Live workforce and operations data from the connected system.
          </p>
        </div>
        <Users
          size={90}
          strokeWidth={1}
          className="ws-banner-icon"
        />
      </div>

      {error && (
        <div className="ws-dashboard-error" role="alert">
          <strong>Dashboard data unavailable.</strong> {error}
          {dashboard && (
            <span> Showing the last successfully loaded snapshot.</span>
          )}
        </div>
      )}
      {loading && !dashboard && (
        <div className="ws-dashboard-loading" role="status">
          Loading dashboard data...
        </div>
      )}

      <div className="ws-overview-heading">
        <h2>Overview</h2>
        <p>Key workforce and operational statistics</p>
        <div className="ws-dashboard-live">
          <span className="ws-dashboard-live-dot" />
          {loading ? "Refreshing Dashboard" : "Database Dashboard"}
        </div>
      </div>

      <div className="ws-stats-grid">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              className={`ws-stat-card ${stat.color}`}
              key={stat.id}
              role="link"
              tabIndex={0}
              aria-label={`Open ${stat.title}`}
              onClick={() => navigate(stat.path)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  navigate(stat.path);
                }
              }}
            >
              <div className="ws-stat-top">
                <div className={`ws-stat-icon ${stat.color}`}>
                  <Icon size={26} strokeWidth={1.8} />
                </div>
                <ArrowUpRight size={20} className="ws-stat-arrow" />
              </div>
              <h3>{stat.title}</h3>
              <h2>{stat.value ?? "—"}</h2>
              <div className="ws-stat-description">
                <span className="ws-stat-dot" />
                <p>{stat.description}</p>
              </div>
            </div>
          );
        })}
      </div>

      {dashboard && (
        <>
          <div className="ws-dashboard-attendance-note">
            <strong>{attendance.today.notMarked}</strong>
            {" "}active employees have not marked attendance today.
            {" "}{attendance.presentTodayRule}
          </div>

          <section className="ws-dashboard-section">
            <div className="ws-dashboard-section-heading">
              <div>
                <h2>Attendance Overview</h2>
                <p>Today's classification follows configured attendance policies.</p>
              </div>
              <div className="ws-dashboard-rate">
                <span>Today's Attendance Rate</span>
                <strong>
                  {displayPercent(attendance.today.attendancePercentage)}
                </strong>
                <small>Provisional · holiday calendar not supported</small>
              </div>
            </div>
            <p className="ws-dashboard-policy-note">
              {attendance.attendanceNote}
            </p>
            <div className="ws-dashboard-status-grid">
              {attendanceStatuses.map(([label, value]) => (
                <div className="ws-dashboard-status-card" key={label}>
                  <span>{label}</span>
                  <strong>{value ?? 0}</strong>
                </div>
              ))}
            </div>
          </section>

          <DashboardCharts
            attendanceWeekly={attendance.weeklyTrend}
            attendanceMonthly={attendance.monthlyTrend}
            departmentData={employees.departmentDistribution}
            employmentTypeData={employees.employmentTypeDistribution}
            projectStatusData={projects.statusDistribution}
            projectCompletionData={projects.taskCompletionByProject}
            taskPriorityData={tasks.priorityDistribution}
          />

          <section className="ws-dashboard-overview-grid">
            <div className="ws-dashboard-panel">
              <div className="ws-dashboard-section-heading">
                <div>
                  <h2>Employee Overview</h2>
                  <p>{employees.activeEmployees} active · {employees.inactiveEmployees} inactive</p>
                </div>
                <button type="button" onClick={() => navigate("/admin/employees")}>
                  Employees
                </button>
              </div>
              <div className="ws-dashboard-inline-metrics">
                <span>Total <strong>{summary.totalEmployees}</strong></span>
                <span>Active <strong>{employees.activeEmployees}</strong></span>
                <span>Inactive <strong>{employees.inactiveEmployees}</strong></span>
              </div>
              <h3>Recently Joined</h3>
              <DashboardList
                items={recentlyJoined}
                emptyMessage="No joining records are available."
              />
            </div>

            <div className="ws-dashboard-panel">
              <div className="ws-dashboard-section-heading">
                <div>
                  <h2>Leave Overview</h2>
                  <p>Request statuses and employees on approved leave today</p>
                </div>
                <button type="button" onClick={() => navigate("/admin/leaves")}>
                  Leave Management
                </button>
              </div>
              <div className="ws-dashboard-inline-metrics">
                <span>Pending <strong>{leaves.pending}</strong></span>
                <span>Approved <strong>{leaves.approved}</strong></span>
                <span>Rejected <strong>{leaves.rejected}</strong></span>
                <span>On leave today <strong>{leaves.onLeaveToday}</strong></span>
              </div>
              <h3>Recent Leave Requests</h3>
              <DashboardList
                items={recentLeaves}
                emptyMessage="No leave requests are recorded."
              />
            </div>

            <div className="ws-dashboard-panel">
              <div className="ws-dashboard-section-heading">
                <div>
                  <h2>Project Overview</h2>
                  <p>Completion is calculated from current non-deleted task status.</p>
                </div>
                <button type="button" onClick={() => navigate("/admin/projects")}>
                  Projects
                </button>
              </div>
              <div className="ws-dashboard-inline-metrics">
                <span>Total <strong>{projects.totalProjects}</strong></span>
                <span>Active <strong>{projects.activeProjects}</strong></span>
                <span>Completed <strong>{projects.completedProjects}</strong></span>
                <span>Task completion <strong>{displayPercent(projects.taskCompletionPercentage)}</strong></span>
              </div>
              <h3>Upcoming Project Deadlines</h3>
              <DashboardList
                items={projectDeadlines}
                emptyMessage="No upcoming project deadlines in the next 30 days."
              />
            </div>

            <div className="ws-dashboard-panel">
              <div className="ws-dashboard-section-heading">
                <div>
                  <h2>Task Overview</h2>
                  <p>Shared tasks are counted once; deleted tasks are excluded.</p>
                </div>
                <button type="button" onClick={() => navigate("/admin/tasks")}>
                  Tasks
                </button>
              </div>
              <div className="ws-dashboard-inline-metrics">
                <span>Total <strong>{tasks.totalTasks}</strong></span>
                <span>Pending <strong>{tasks.pendingTasks}</strong></span>
                <span>In progress <strong>{tasks.inProgressTasks}</strong></span>
                <span>Completed <strong>{tasks.completedTasks}</strong></span>
                <span>Overdue <strong>{tasks.overdueTasks}</strong></span>
                <span>Completion <strong>{displayPercent(tasks.completionPercentage)}</strong></span>
              </div>
              <h3>Upcoming Task Deadlines</h3>
              <DashboardList
                items={taskDeadlines}
                emptyMessage="No open task deadlines in the next 7 days."
              />
            </div>
          </section>

          <section className="ws-dashboard-section">
            <div className="ws-dashboard-section-heading">
              <div>
                <h2>Recent Activity</h2>
                <p>Only persisted events and timestamps are shown.</p>
              </div>
              <button
                type="button"
                className="ws-dashboard-notification-link"
                onClick={() => navigate("/admin/notifications")}
              >
                <Clock3 size={17} />
                {dashboard.unreadNotificationCount} unread notifications
              </button>
            </div>
            <div className="ws-dashboard-activity-grid">
              <div className="ws-dashboard-panel">
                <h3>Recent Announcements</h3>
                <DashboardList
                  items={announcementItems}
                  emptyMessage="No active announcements are available."
                />
              </div>
              <div className="ws-dashboard-panel">
                <h3>Recent Task Assignments</h3>
                <DashboardList
                  items={taskActivityItems}
                  emptyMessage="No assignment history is recorded."
                />
              </div>
              <div className="ws-dashboard-panel">
                <h3>Recent Project Memberships</h3>
                <p className="ws-dashboard-policy-note">
                  Current membership additions are timestamped; membership removals and project status history are not recorded.
                </p>
                <DashboardList
                  items={projectActivityItems}
                  emptyMessage="No project membership records are available."
                />
              </div>
              <div className="ws-dashboard-panel">
                <h3>Recent Leave Requests</h3>
                <DashboardList
                  items={recentLeaves}
                  emptyMessage="No leave request activity is recorded."
                />
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

export default Dashboard;
