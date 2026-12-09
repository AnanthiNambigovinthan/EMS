import { NavLink } from "react-router-dom";
import "./EmployeeSidebar.css";

function EmployeeSidebar() {
  const menuItems = [
    { name: "Dashboard", path: "/employee", icon: "▦", end: true },
    { name: "My Profile", path: "/employee/profile", icon: "♙" },
    { name: "Attendance", path: "/employee/attendance", icon: "◷" },
    { name: "My Tasks", path: "/employee/tasks", icon: "✓" },
    { name: "Leave Management", path: "/employee/leaves", icon: "▤" },
    { name: "Notifications", path: "/employee/notifications", icon: "♧" },
  ];

  return (
    <aside className="employee-sidebar">
      <div className="employee-sidebar-logo">
        <h2>EMS</h2>
        <p>Employee Management</p>
      </div>

      <div className="employee-sidebar-menu">
        <p className="employee-menu-heading">MAIN MENU</p>

        {menuItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.end}
            className={({ isActive }) =>
              isActive ? "employee-menu-link active" : "employee-menu-link"
            }
          >
            <span className="employee-menu-icon">{item.icon}</span>
            <span>{item.name}</span>
          </NavLink>
        ))}
      </div>

      <div className="employee-sidebar-footer">
        <p>Employee Portal</p>
        <span>Version 1.0</span>
      </div>
    </aside>
  );
}

export default EmployeeSidebar;
