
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

function Dashboard() {
  const stats = [
    {
      id: 1,
      title: "Total Employees",
      value: 120,
      description: "Registered employees",
      icon: Users,
      color: "teal",
    },
    {
      id: 2,
      title: "Present Today",
      value: 108,
      description: "90% attendance",
      icon: UserCheck,
      color: "green",
    },
    {
      id: 3,
      title: "Absent Today",
      value: 4,
      description: "Absent employees",
      icon: UserX,
      color: "red",
    },
    {
      id: 4,
      title: "On Leave",
      value: 8,
      description: "Employees on leave",
      icon: CalendarDays,
      color: "orange",
    },
    {
      id: 5,
      title: "Active Projects",
      value: 12,
      description: "Projects in progress",
      icon: FolderKanban,
      color: "blue",
    },
    {
      id: 6,
      title: "Pending Tasks",
      value: 24,
      description: "Tasks to complete",
      icon: ClipboardList,
      color: "purple",
    },
  ];

  const today = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="ws-dashboard">

      {/* Welcome Section */}
      <div className="ws-dashboard-heading">
        <div>
          <h1>Welcome, Admin!</h1>
          <p>
            Here's what's happening in your workspace today.
          </p>
        </div>

        <div className="ws-dashboard-date">
          <CalendarDays size={18} />
          <span>{today}</span>
        </div>
      </div>

      {/* Welcome Banner */}
      <div className="ws-dashboard-banner">
        <div>
          <span className="ws-banner-label">
            WORKSPACE OVERVIEW
          </span>

          <h2>Employee Management Dashboard</h2>

          <p>
            Manage your workforce, projects and daily
            operations in one place.
          </p>
        </div>

        <Users
          size={90}
          strokeWidth={1}
          className="ws-banner-icon"
        />
      </div>

      {/* Overview Heading */}
      <div className="ws-overview-heading">
        <h2>Overview</h2>
        <p>Key workforce and operational statistics</p>
      </div>

  
{/* Statistics Cards */}

<div className="ws-stats-grid">
  {stats.map((stat) => {
    const Icon = stat.icon;

    return (
      <div
        className={`ws-stat-card ${stat.color}`}
        key={stat.id}
      >
        <div className="ws-stat-top">

          <div className={`ws-stat-icon ${stat.color}`}>
            <Icon size={26} strokeWidth={1.8} />
          </div>

          <ArrowUpRight
            size={20}
            className="ws-stat-arrow"
          />

        </div>

        <h3>{stat.title}</h3>

        <h2>{stat.value}</h2>

        <div className="ws-stat-description">
          <span className="ws-stat-dot"></span>
          <p>{stat.description}</p>
        </div>

      </div>
    );
  })}
</div>


      {/* Dashboard Analytics */}
      <DashboardCharts />

    </div>
  );
}

export default Dashboard;
