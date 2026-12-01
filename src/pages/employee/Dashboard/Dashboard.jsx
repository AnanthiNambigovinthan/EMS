
import { useSelector } from "react-redux";
import "./Dashboard.css";

function Dashboard() {
  // Get logged-in employee
  const loggedInUser = JSON.parse(
    localStorage.getItem("loggedInUser") || "null"
  );

  // Get Redux data
  const { attendanceRecords = [], activeSession } = useSelector(
    (state) => state.attendance
  );

  const allTasks = useSelector(
    (state) => state.tasks.tasks || []
  );

  const announcements = useSelector(
    (state) => state.announcements.announcements || []
  );

  // Employee details
  const employeeId = loggedInUser?.employeeId;
  const employeeEmail = loggedInUser?.email;

  // Today's date in YYYY-MM-DD format
  const now = new Date();

  const today = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");

  const currentMonth = today.slice(0, 7);

  // Employee attendance only
  const myAttendance = attendanceRecords.filter(
    (record) => record.employeeEmail === employeeEmail
  );

  // Today's attendance
  const todayAttendance = myAttendance.find(
    (record) => record.date === today
  );

  // Check active attendance session
  const isCheckedIn =
    activeSession?.employeeEmail === employeeEmail;

  // Current month attendance
  const monthlyAttendance = myAttendance.filter(
    (record) => record.date.startsWith(currentMonth)
  );

  const presentDays = monthlyAttendance.filter(
    (record) => record.status === "Present"
  ).length;

  // Employee tasks only
  const myTasks = allTasks.filter(
    (task) =>
      employeeId != null &&
      String(task.employeeId) === String(employeeId)
  );

  const pendingTasks = myTasks.filter(
    (task) => task.status === "Pending"
  ).length;

  const completedTasks = myTasks.filter(
    (task) => task.status === "Completed"
  ).length;

  const latestTasks = [...myTasks].slice(-5).reverse();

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

    return new Date(time).toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  // Actual check-in and check-out times
  const checkInTime =
    todayAttendance?.loginTime ||
    (isCheckedIn ? activeSession?.loginTime : null);

  const checkOutTime = todayAttendance?.logoutTime;

  // Attendance status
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

      {/* Statistics */}
      <div className="employee-statistics">
        {statistics.map((item) => (
          <div className="employee-stat-card" key={item.title}>
            <div className={`employee-stat-icon ${item.color}`}>
              {item.icon}
            </div>

            <div>
              <p>{item.title}</p>
              <h2>{item.value}</h2>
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
              ● {attendanceStatus}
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
                Employee ID: {employeeId || "Not Available"}
              </p>

              <p>{employeeEmail || ""}</p>
            </div>
          </div>
        </div>

        {/* My Recent Tasks */}
        <div className="employee-dashboard-card employee-task-card">
          <div className="employee-card-heading">
            <h3>My Recent Tasks</h3>
            <span>{myTasks.length} Tasks</span>
          </div>

          <div className="employee-task-list">
            {latestTasks.length === 0 ? (
              <p>No tasks assigned to you yet.</p>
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

        {/* Announcements */}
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
