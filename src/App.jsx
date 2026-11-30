
import { BrowserRouter, Routes, Route } from "react-router-dom";

// Authentication
import Login from "./pages/auth/Login.jsx";

// Admin Components
import AdminLayout from "./components/layouts/AdminLayout.jsx";
import Dashboard from "./pages/admin/Dashboard/Dashboard.jsx";
import Employees from "./pages/admin/Employees/Employees.jsx";
import Departments from "./pages/admin/Departments/Departments.jsx";
import Projects from "./pages/admin/Dashboard/Projects/Projects.jsx";
import Tasks from "./pages/admin/Tasks/Tasks.jsx";
import AdminAttendance from "./pages/admin/Attendance/Attendance.jsx";
import AdminLeaves from "./pages/admin/Leaves/Leaves.jsx";
import AdminPerformance from "./pages/admin/Performance/Performance.jsx";
import AdminReports from "./pages/admin/Reports/Reports.jsx";
import Announcements from "./pages/admin/Announcements/Announcements.jsx";

// Employee Components
import EmployeeLayout from "./components/employee/EmployeeLayout.jsx";
import EmployeeDashboard from "./pages/employee/Dashboard/Dashboard.jsx";
import EmployeeProfile from "./pages/employee/Profile/Profile.jsx";
import Attendance from "./pages/employee/attendance/attendance.jsx";
import MyTasks from "./pages/employee/Tasks/Mytask.jsx";
import MyLeaves from "./pages/employee/Myleave/Myleave.jsx";
import Notifications from "./pages/employee/notifications/notifications.jsx";

function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* Login */}
        <Route path="/" element={<Login />} />

        {/* Admin Panel */}
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="employees" element={<Employees />} />
          <Route path="departments" element={<Departments />} />
          <Route path="projects" element={<Projects />} />
          <Route path="tasks" element={<Tasks />} />
          <Route path="attendance" element={<AdminAttendance />} />
          <Route path="leaves" element={<AdminLeaves />} />
          <Route path="performance" element={<AdminPerformance />} />
          <Route path="reports" element={<AdminReports />} />
          <Route path="announcements" element={<Announcements />} />
          <Route path="holidays" element={<h2>Holiday Calendar</h2>} />
          <Route path="settings" element={<h2>Settings</h2>} />
        </Route>

        {/* Employee Panel */}
        <Route path="/employee" element={<EmployeeLayout />}>
          <Route index element={<EmployeeDashboard />} />
          <Route path="profile" element={<EmployeeProfile />} />
          <Route path="attendance" element={<Attendance />} />
          <Route path="tasks" element={<MyTasks />} />
          <Route path="leaves" element={<MyLeaves />} />
          <Route path="notifications" element={<Notifications />} />
        </Route>

        {/* Page Not Found */}
        <Route path="*" element={<h2>404 - Page Not Found</h2>} />

      </Routes>
    </BrowserRouter>
  );
}

export default App;
