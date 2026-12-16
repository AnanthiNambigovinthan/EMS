import { NavLink, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import {
  LayoutDashboard,
  Users,
  Building2,
  FolderKanban,
  ClipboardList,
  CalendarCheck,
  CalendarDays,
  TrendingUp,
  BarChart3,
  Megaphone,
  Bell,
  Settings,
  LogOut,
} from "lucide-react";

import "./Sidebar.css";
import { clearAdminSession } from "../utils/adminSession";
import { clearAdminSettings } from "../redux/features/settings/settingsSlice";
import { clearAdminDashboard } from "../redux/features/dashboard/dashboardSlice";

const menuItems = [
  { name: "Dashboard", path: "/admin", icon: LayoutDashboard },
  { name: "Employee Management", path: "/admin/employees", icon: Users },
  { name: "Department Management", path: "/admin/departments", icon: Building2 },
  { name: "Project Management", path: "/admin/projects", icon: FolderKanban },
  { name: "Task Management", path: "/admin/tasks", icon: ClipboardList },
  { name: "Attendance Management", path: "/admin/attendance", icon: CalendarCheck },
  { name: "Leave Management", path: "/admin/leaves", icon: CalendarDays },
  { name: "Performance", path: "/admin/performance", icon: TrendingUp },
  { name: "Reports & Analytics", path: "/admin/reports", icon: BarChart3 },
  { name: "Announcements", path: "/admin/announcements", icon: Megaphone },
  { name: "Notifications", path: "/admin/notifications", icon: Bell },

  { name: "Settings", path: "/admin/settings", icon: Settings },
];

function Sidebar() {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const handleLogout = () => {
    clearAdminSession();
    dispatch(clearAdminSettings());
    dispatch(clearAdminDashboard());
    navigate("/", { replace: true });
  };

  return (
    <aside className="admin-sidebar">

      <div className="sidebar-brand">
        <h2>WorkSphere</h2>
        <p>Employee Management System</p>
      </div>

      <div className="sidebar-menu">
        <p className="menu-heading">WORKSPACE</p>

        {menuItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === "/admin"}
            className={({ isActive }) =>
              `sidebar-link ${isActive ? "active" : ""}`
            }
          >
            <item.icon size={19} />
            <span>{item.name}</span>
          </NavLink>
        ))}
      </div>

      <div className="sidebar-footer">
        <button
          className="sidebar-logout"
          onClick={handleLogout}
        >
          <LogOut size={19} />
          <span>Logout</span>
        </button>
      </div>

    </aside>
  );
}

export default Sidebar;