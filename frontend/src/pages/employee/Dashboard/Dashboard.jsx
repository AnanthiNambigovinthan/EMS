
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import "./Dashboard.css";

const API_BASE_URL = "http://127.0.0.1:8000";

// Common API request function
async function apiRequest(url) {
  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Please log in again. Access token not found.");
  }

  const response = await fetch(`${API_BASE_URL}${url}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(
      typeof data.detail === "string"
        ? data.detail
        : `API request failed (${response.status})`
    );

    error.status = response.status;
    throw error;
  }

  return data;
}

// Handle different possible API response formats
function getAttendanceRecords(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.records)) return data.records;
  if (Array.isArray(data?.attendance)) return data.attendance;
  if (Array.isArray(data?.items)) return data.items;

  return [];
}

function Dashboard() {
  const loggedInUser = JSON.parse(
    localStorage.getItem("loggedInUser") || "null"
  );

  // Keep existing announcements from Redux
  const announcements = useSelector(
    (state) => state.announcements?.announcements || []
  );

  // API data
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [activeSession, setActiveSession] = useState(null);
  const [myTasks, setMyTasks] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Current date
  const now = new Date();

  const today = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");

  const currentMonth = today.slice(0, 7);

  // Fetch Attendance and Tasks from FastAPI
  useEffect(() => {
    let isMounted = true;

    async function loadDashboardData() {
      try {
        setLoading(true);
        setError("");

        const year = now.getFullYear();
        const month = now.getMonth() + 1;

        const [monthlyResult, tasksResult, sessionResult] =
          await Promise.allSettled([
            apiRequest(
              `/attendance/monthly?year=${year}&month=${month}`
            ),
            apiRequest("/employee/tasks/"),
            apiRequest("/attendance/current"),
          ]);

        if (!isMounted) return;

        // Attendance records
        if (monthlyResult.status === "fulfilled") {
          setAttendanceRecords(
            getAttendanceRecords(monthlyResult.value)
          );
        } else {
          setError(
            "Unable to load attendance: " +
              monthlyResult.reason.message
          );
        }

        // Employee tasks
        if (tasksResult.status === "fulfilled") {
          setMyTasks(
            Array.isArray(tasksResult.value)
              ? tasksResult.value
              : []
          );
        } else {
          setError(
            (previous) =>
              previous ||
              "Unable to load tasks: " +
                tasksResult.reason.message
          );
        }

        // Active attendance session
        if (sessionResult.status === "fulfilled") {
          setActiveSession(sessionResult.value);
        } else if (sessionResult.reason.status === 404) {
          // No active session is normal after check-out
          setActiveSession(null);
        } else {
          setError(
            (previous) =>
              previous ||
              "Unable to load current attendance."
          );
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || "Unable to load dashboard data.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadDashboardData();

    return () => {
      isMounted = false;
    };
  }, []);

  // Today's attendance
  const todayAttendance = attendanceRecords.find((record) => {
    const recordDate =
      record.attendance_date || record.date;

    return recordDate === today;
  });

  const isCheckedIn = Boolean(activeSession);

  // Monthly attendance
  const monthlyAttendance = attendanceRecords.filter((record) => {
    const recordDate =
      record.attendance_date || record.date || "";

    return recordDate.startsWith(currentMonth);
  });

  const presentDays = monthlyAttendance.filter(
    (record) => record.status === "Present"
  ).length;

  // Task statistics
  const pendingTasks = myTasks.filter(
    (task) => task.status === "Pending"
  ).length;

  const completedTasks = myTasks.filter(
    (task) => task.status === "Completed"
  ).length;

  // Latest tasks
  const latestTasks = [...myTasks]
    .sort(
      (a, b) =>
        new Date(b.created_at || b.createdAt || 0) -
        new Date(a.created_at || a.createdAt || 0)
    )
    .slice(0, 5);

  // Latest announcements
  const latestAnnouncements = [...announcements]
    .sort(
      (a, b) =>
        new Date(b.announcementDate) -
        new Date(a.announcementDate)
    )
    .slice(0, 5);

  // Statistics
  const statistics = [
    {
      title: "Days Recorded",
      value: monthlyAttendance.length,
      icon: "📅",
      color: "blue",
    },
    {
      title: "Present Days",
      value: presentDays,
      icon: "✓",
      color: "green",
    },
    {
      title: "Pending Tasks",
      value: pendingTasks,
      icon: "📋",
      color: "orange",
    },
    {
      title: "Completed Tasks",
      value: completedTasks,
      icon: "🏆",
      color: "purple",
    },
  ];

  // Format attendance time
  const formatTime = (time) => {
    if (!time) return "--:--";

    // Handle MySQL TIME values such as 09:30:00
    if (/^\d{2}:\d{2}(:\d{2})?$/.test(time)) {
      const [hours, minutes] = time.split(":");

      return new Date(
        2000, 0, 1, Number(hours), Number(minutes)
      ).toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });
    }

    return new Date(time).toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  const checkInTime =
    todayAttendance?.login_time ||
    todayAttendance?.loginTime ||
    activeSession?.login_time ||
    activeSession?.loginTime;

  const checkOutTime =
    todayAttendance?.logout_time ||
    todayAttendance?.logoutTime;

  const attendanceStatus = isCheckedIn
    ? "Checked In"
    : todayAttendance
    ? todayAttendance.status
    : "Not Marked";

  const statusClass = isCheckedIn
    ? "checked-in"
    : todayAttendance
    ? "checked-out"
    : "not-marked";

  return (
    <div className="employee-dashboard">

      {/* Welcome Section */}
      <div className="employee-welcome">
        <div>
          <h1>Dashboard Overview</h1>
          <p>
            Welcome back, {loggedInUser?.name || "Employee"}!
            Here's your work summary.
          </p>
        </div>

        <span className="employee-today">
          Employee Portal
        </span>
      </div>

      {/* Loading and Error Messages */}
      {loading && (
        <p>Loading your dashboard...</p>
      )}

      {error && (
        <div className="alert alert-warning">
          {error}
        </div>
      )}

      {/* Statistics */}
      <div className="employee-statistics">
        {statistics.map((item) => (
          <div className="employee-stat-card" key={item.title}>
            <div className={`employee-stat-icon ${item.color}`}>
              {item.icon}
            </div>

            <div>
              <p>{item.title}</p>
              <h2>{loading ? "--" : item.value}</h2>
            </div>
          </div>
        ))}
      </div>

      {/* Dashboard Content */}
      <div className="employee-dashboard-grid">

        {/* Today's Attendance */}
        <div className="employee-dashboard-card attendance-card">
          <div className="attendance-card-header">
            <div>
              <h3>NEW ATTENDANCE DESIGN</h3>
              <p>Track your daily working hours</p>
            </div>

            <span className={`attendance-status ${statusClass}`}>
              ● {loading ? "Loading..." : attendanceStatus}
            </span>
          </div>

          <div className="attendance-time-container">
            <div className="attendance-time-box">
              <span className="attendance-icon checkin-icon">
                ↗
              </span>

              <p>Check In</p>
              <h2>{formatTime(checkInTime)}</h2>
            </div>

            <div className="attendance-time-box">
              <span className="attendance-icon checkout-icon">
                ↙
              </span>

              <p>Check Out</p>
              <h2>{formatTime(checkOutTime)}</h2>
            </div>
          </div>

          <div className="attendance-footer">
            <span>Today's Date</span>

            <strong>
              {now.toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "long",
                year: "numeric",
              })}
            </strong>
          </div>
        </div>

        {/* My Profile */}
        <div className="employee-dashboard-card">
          <h3>My Profile</h3>

          <div className="employee-profile-info">
            <div className="employee-profile-avatar">
              {loggedInUser?.name?.charAt(0)?.toUpperCase() || "E"}
            </div>

            <div>
              <h3>{loggedInUser?.name || "Employee"}</h3>

              <p>
                {loggedInUser?.designation || "Employee"}
              </p>

              <p>
                Employee ID: {loggedInUser?.employeeId || "Not Available"}
              </p>

              <p>{loggedInUser?.email || ""}</p>
            </div>
          </div>
        </div>

        {/* My Recent Tasks */}
        <div className="employee-dashboard-card employee-task-card">
          <div className="employee-card-heading">
            <h3>My Recent Tasks</h3>
            <span>{loading ? "--" : myTasks.length} Tasks</span>
          </div>

          <div className="employee-task-list">
            {latestTasks.length === 0 ? (
              <p>
                {loading
                  ? "Loading tasks..."
                  : "No tasks assigned to you yet."}
              </p>
            ) : (
              latestTasks.map((task) => (
                <div className="employee-task-item" key={task.id}>
                  <div>
                    <h4>{task.title}</h4>

                    <p>
                      Priority: {task.priority || "Not specified"}
                    </p>

                    <p>
                      Deadline: {task.deadline || "Not specified"}
                    </p>
                  </div>

                  <span
                    className={`task-status ${
                      task.status === "Completed"
                        ? "completed"
                        : task.status === "In Progress"
                        ? "progress"
                        : "pending"
                    }`}
                  >
                    {task.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Announcements - Existing Redux Data */}
        <div className="employee-dashboard-card">
          <h3>Announcements</h3>

          {latestAnnouncements.length === 0 ? (
            <p>No announcements available right now.</p>
          ) : (
            latestAnnouncements.map((item) => (
              <div
                className="employee-announcement"
                key={item.id}
              >
                <h4>{item.title}</h4>

                <p>{item.description}</p>

                <p>
                  <strong>Category:</strong> {item.category}
                </p>

                <p>
                  <strong>Priority:</strong> {item.priority}
                </p>

                <p>
                  <strong>Published:</strong> {item.announcementDate}
                </p>

                {item.eventDate && (
                  <p>
                    <strong>Event Date:</strong> {item.eventDate}
                  </p>
                )}
              </div>
            ))
          )}
        </div>

      </div>
    </div>
  );
}

export default Dashboard;
