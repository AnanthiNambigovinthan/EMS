import "./Dashboard.css";

function Dashboard() {
  const statistics = [
    { title: "Total Working Days", value: "22", icon: "📅", color: "blue" },
    { title: "Present Days", value: "18", icon: "✓", color: "green" },
    { title: "Pending Tasks", value: "05", icon: "📋", color: "orange" },
    { title: "Leave Balance", value: "12", icon: "🏖️", color: "purple" },
  ];

  const tasks = [
    { name: "Complete React Dashboard", priority: "High", status: "In Progress" },
    { name: "Update Employee Profile", priority: "Medium", status: "Pending" },
    { name: "Submit Weekly Report", priority: "Low", status: "Completed" },
  ];

  return (
    <div className="employee-dashboard">

      {/* Welcome Section */}
      <div className="employee-welcome">
        <div>
          <h1>Dashboard Overview</h1>
          <p>Welcome back! Here's your work summary.</p>
        </div>

        <span className="employee-today">Employee Portal</span>
      </div>

      {/* Statistics */}
      <div className="employee-statistics">
        {statistics.map((item, index) => (
          <div className="employee-stat-card" key={index}>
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

        {/* Attendance */}
        <div className="employee-dashboard-card">
          <h3>Today's Attendance</h3>

          <div className="employee-attendance-info">
            <div>
              <p>Check In</p>
              <h2>09:15 AM</h2>
            </div>

            <div>
              <p>Check Out</p>
              <h2>--:--</h2>
            </div>
          </div>

          <span className="attendance-status">
            ● Present Today
          </span>
        </div>

        {/* Profile */}
        <div className="employee-dashboard-card">
          <h3>My Profile</h3>

          <div className="employee-profile-info">
            <div className="employee-profile-avatar">E</div>

            <div>
              <h3>Employee Name</h3>
              <p>Software Developer</p>
              <p>Employee ID: EMP001</p>
            </div>
          </div>
        </div>

        {/* Tasks */}
        <div className="employee-dashboard-card employee-task-card">
          <div className="employee-card-heading">
            <h3>My Recent Tasks</h3>
            <span>3 Tasks</span>
          </div>

          <div className="employee-task-list">
            {tasks.map((task, index) => (
              <div className="employee-task-item" key={index}>
                <div>
                  <h4>{task.name}</h4>
                  <p>Priority: {task.priority}</p>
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
            ))}
          </div>
        </div>

        {/* Announcements */}
        <div className="employee-dashboard-card">
          <h3>Announcements</h3>

          <div className="employee-announcement">
            <h4>Welcome to Employee Portal</h4>
            <p>Check your attendance, assigned tasks and leave information here.</p>
          </div>

          <div className="employee-announcement">
            <h4>Weekly Meeting</h4>
            <p>Please check with your team for this week's meeting schedule.</p>
          </div>
        </div>

      </div>
    </div>
  );
}

export default Dashboard;
