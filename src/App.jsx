import AdminAttendance from "./pages/admin/Attendance/Attendance.jsx";import { BrowserRouter, Routes, Route } from "react-router-dom";
import Projects from "./pages/admin/Dashboard/Projects/Projects.jsx";
import Tasks from "./pages/admin/Tasks/Tasks.jsx";
import AdminLeaves from "./pages/admin/Leaves/Leaves.jsx";

import Login from "./pages/auth/Login.jsx";
import Departments from "./pages/admin/Departments/Departments.jsx";
// Admin Components
import AdminLayout from "./components/layouts/AdminLayout.jsx";
import Dashboard from "./pages/admin/Dashboard/Dashboard.jsx";
import Employees from "./pages/admin/Employees/Employees.jsx";

// Notification Components
import Notifications from "./pages/employee/notifications/notifications.jsx";

// Employee Components
import EmployeeLayout from "./components/employee/EmployeeLayout.jsx";
import EmployeeDashboard from "./pages/employee/Dashboard/Dashboard.jsx";
import EmployeeProfile from "./pages/employee/Profile/Profile.jsx";
import Attendance from "./pages/employee/attendance/attendance.jsx";function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* ============================= */}
        {/* LOGIN PAGE */}
        {/* ============================= */}

        <Route path="/" element={<Login />} />


        {/* ============================= */}
        {/* ADMIN PANEL - EXISTING ROUTES */}
        {/* ============================= */}

        <Route path="/admin" element={<AdminLayout />}>

          <Route index element={<Dashboard />} />

          <Route
  path="employees"
  element={<Employees />}
/>

        <Route
  path="departments"
  element={<Departments />}
/>

          <Route
            path="projects"
            element={<Projects />}
          />

          <Route
            path="tasks"
            element={<Tasks />}
          />

          <Route
  path="attendance"
  element={<AdminAttendance />}
/>

          <Route path="leaves" element={<AdminLeaves />} />

          <Route
            path="performance"
            element={<h2>Performance Management</h2>}
          />

          <Route
            path="reports"
            element={<h2>Reports & Analytics</h2>}
          />

          <Route
            path="announcements"
            element={<h2>Announcements</h2>}
          />

          <Route
            path="holidays"
            element={<h2>Holiday Calendar</h2>}
          />

          <Route
            path="settings"
            element={<h2>Settings</h2>}
          />

        </Route>


        {/* ============================= */}
        {/* EMPLOYEE PANEL - NEW ROUTES */}
        {/* ============================= */}

        <Route path="/employee" element={<EmployeeLayout />}>

          {/* Employee Dashboard */}
          <Route
            index
            element={<EmployeeDashboard />}
          />

          {/* Employee Profile */}
          <Route
            path="profile"
            element={<EmployeeProfile />}
          />

          {/* Employee Attendance */}
<Route
  path="attendance"
  element={<Attendance />}
/>
          {/* Employee Tasks */}
          <Route
            path="tasks"
            element={<h2>My Tasks</h2>}
          />

          {/* Employee Leave Management */}
          <Route
            path="leaves"
            element={<h2>Leave Management</h2>}
          />

          {/* Employee Notifications */}
          <Route
            path="notifications"
            element={<Notifications />}
          />

        </Route>


        {/* ============================= */}
        {/* PAGE NOT FOUND */}
        {/* ============================= */}

        <Route
          path="*"
          element={<h2>404 - Page Not Found</h2>}
        />

      </Routes>
    </BrowserRouter>
  );
}

export default App;
