
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";

import "./Dashboard.css";
import DashboardCharts from "./DashboardCharts";

import {
  Users,
  UserCheck,
  UserX,
  CalendarDays,
  FolderKanban,
  ClipboardList,
  ArrowUpRight,
} from "lucide-react";

import {
  getDashboardData,
} from "../../../data/dashboardAnalytics";

function Dashboard() {
  const navigate = useNavigate();

  // =====================================
  // PROJECT AND TASK DATA FROM REDUX
  // =====================================

  const projects = useSelector(
    (state) => state.projects.projects
  );

  const tasks = useSelector(
    (state) => state.tasks.tasks
  );

  // Remove duplicate project IDs
  const uniqueProjects = [
    ...new Map(
      projects.map((project) => [
        project.id,
        project,
      ])
    ).values(),
  ];

  // Remove duplicate task IDs
  const uniqueTasks = [
    ...new Map(
      tasks.map((task) => [
        task.id,
        task,
      ])
    ).values(),
  ];

  // Calculate active projects
  const activeProjects = uniqueProjects.filter(
    (project) => project.status === "In Progress"
  ).length;

  // Calculate pending tasks
  const pendingTasks = uniqueTasks.filter(
    (task) => task.status === "Pending"
  ).length;

  // =====================================
  // EMPLOYEE AND ATTENDANCE DATA
  // =====================================

  const [dashboardData, setDashboardData] =
    useState(getDashboardData);

  // Automatically refresh dashboard data
  useEffect(() => {
    const refreshDashboard = () => {
      setDashboardData(getDashboardData());
    };

    refreshDashboard();

    const interval = setInterval(
      refreshDashboard,
      1000
    );

    window.addEventListener(
      "storage",
      refreshDashboard
    );

    window.addEventListener(
      "focus",
      refreshDashboard
    );

    return () => {
      clearInterval(interval);

      window.removeEventListener(
        "storage",
        refreshDashboard
      );

      window.removeEventListener(
        "focus",
        refreshDashboard
      );
    };
  }, []);

  const {
    summary,
    attendanceData,
    departmentData,
  } = dashboardData;

  // =====================================
  // DYNAMIC STATISTICS CARDS
  // =====================================

  const stats = [
    {
      id: 1,
      title: "Total Employees",
      value: summary.totalEmployees,
      description: "Registered employees",
      icon: Users,
      color: "teal",
      path: "/admin/employees",
    },
    {
      id: 2,
      title: "Present Today",
      value: summary.presentToday,
      description:
        `${summary.attendancePercentage}% of active employees`,
      icon: UserCheck,
      color: "green",
      path: "/admin/attendance",
    },
    {
      id: 3,
      title: "Absent Today",
      value: summary.absentToday,
      description: "Recorded absences",
      icon: UserX,
      color: "red",
      path: "/admin/attendance",
    },
    {
      id: 4,
      title: "On Leave",
      value: summary.onLeave,
      description: "Approved leaves today",
      icon: CalendarDays,
      color: "orange",
      path: "/admin/leaves",
    },
    {
      id: 5,
      title: "Active Projects",
      value: activeProjects,
      description: "Projects in progress",
      icon: FolderKanban,
      color: "blue",
      path: "/admin/projects",
    },
    {
      id: 6,
      title: "Pending Tasks",
      value: pendingTasks,
      description: "Tasks awaiting progress",
      icon: ClipboardList,
      color: "purple",
      path: "/admin/tasks",
    },
  ];

  // =====================================
  // CURRENT DATE
  // =====================================

  const today = new Date().toLocaleDateString(
    "en-IN",
    {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }
  );

  return (
    <div className="ws-dashboard">

      {/* ============================= */}
      {/* WELCOME SECTION */}
      {/* ============================= */}

      <div className="ws-dashboard-heading">

        <div>
          <h1>Welcome, Admin!</h1>

          <p>
            Here's what's happening in your
            workspace today.
          </p>
        </div>

        <div className="ws-dashboard-date">

          <CalendarDays size={18} />

          <span>{today}</span>

        </div>

      </div>

      {/* ============================= */}
      {/* WELCOME BANNER */}
      {/* ============================= */}

      <div className="ws-dashboard-banner">

        <div>

          <span className="ws-banner-label">
            WORKSPACE OVERVIEW
          </span>

          <h2>
            Employee Management Dashboard
          </h2>

          <p>
            Manage your workforce, projects and
            daily operations in one place.
          </p>

        </div>

        <Users
          size={90}
          strokeWidth={1}
          className="ws-banner-icon"
        />

      </div>

      {/* ============================= */}
      {/* OVERVIEW HEADING */}
      {/* ============================= */}

      <div className="ws-overview-heading">

        <h2>Overview</h2>

        <p>
          Key workforce and operational statistics
        </p>

        <div className="ws-dashboard-live">

          <span className="ws-dashboard-live-dot" />

          Live Dashboard

        </div>

      </div>

      {/* ============================= */}
      {/* STATISTICS CARDS */}
      {/* ============================= */}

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
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" ||
                  e.key === " "
                ) {
                  e.preventDefault();
                  navigate(stat.path);
                }
              }}
            >

              <div className="ws-stat-top">

                <div
                  className={`ws-stat-icon ${stat.color}`}
                >

                  <Icon
                    size={26}
                    strokeWidth={1.8}
                  />

                </div>

                <ArrowUpRight
                  size={20}
                  className="ws-stat-arrow"
                />

              </div>

              <h3>{stat.title}</h3>

              <h2>{stat.value}</h2>

              <div className="ws-stat-description">

                <span className="ws-stat-dot" />

                <p>{stat.description}</p>

              </div>

            </div>
          );
        })}

      </div>

      {/* ============================= */}
      {/* ATTENDANCE INFORMATION */}
      {/* ============================= */}

      <div className="ws-dashboard-attendance-note">

        <strong>{summary.notMarked}</strong>

        {" "}active employees have not marked
        attendance today.

      </div>

      {/* ============================= */}
      {/* DASHBOARD ANALYTICS */}
      {/* ============================= */}

      <DashboardCharts
        attendanceData={attendanceData}
        departmentData={departmentData}
      />

    </div>
  );
}

export default Dashboard;
