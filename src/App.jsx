import { BrowserRouter, Routes, Route } from "react-router-dom";

import Login from "./pages/auth/Login.jsx";
import AdminLayout from "./components/layouts/AdminLayout.jsx";
import Dashboard from "./pages/admin/Dashboard/Dashboard.jsx";

function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* Login Page */}
        <Route path="/" element={<Login />} />

        {/* Admin Panel */}
        <Route path="/admin" element={<AdminLayout />}>

          {/* Admin Dashboard */}
          <Route index element={<Dashboard />} />

          {/* Employee Management */}
          <Route
            path="employees"
            element={<h2>Employee Management</h2>}
          />

          {/* Department Management */}
          <Route
            path="departments"
            element={<h2>Department Management</h2>}
          />

          {/* Project Management */}
          <Route
            path="projects"
            element={<h2>Project Management</h2>}
          />

          {/* Task Management */}
          <Route
            path="tasks"
            element={<h2>Task Management</h2>}
          />

          {/* Attendance Management */}
          <Route
            path="attendance"
            element={<h2>Attendance Management</h2>}
          />

          {/* Leave Management */}
          <Route
            path="leaves"
            element={<h2>Leave Management</h2>}
          />

          {/* Performance Management */}
          <Route
            path="performance"
            element={<h2>Performance Management</h2>}
          />

          {/* Reports and Analytics */}
          <Route
            path="reports"
            element={<h2>Reports & Analytics</h2>}
          />

          {/* Announcements */}
          <Route
            path="announcements"
            element={<h2>Announcements</h2>}
          />

          {/* Holiday Calendar */}
          <Route
            path="holidays"
            element={<h2>Holiday Calendar</h2>}
          />

          {/* Settings */}
          <Route
            path="settings"
            element={<h2>Settings</h2>}
          />

        </Route>

        {/* Employee Dashboard */}
        <Route
          path="/employee"
          element={<h2>Employee Dashboard</h2>}
        />

        {/* Page Not Found */}
        <Route
          path="*"
          element={<h2>404 - Page Not Found</h2>}
        />

      </Routes>
    </BrowserRouter>
  );
}

export default App;