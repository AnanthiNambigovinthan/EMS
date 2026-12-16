import { Outlet } from "react-router-dom";
import Sidebar from "../Sidebar";
import Navbar from "../Navbar";
import "./AdminLayout.css";

function AdminLayout() {
  return (
    <div className="admin-layout">

      <Sidebar />

      <main className="admin-main-content">
        <Navbar />
        <Outlet />
      </main>

    </div>
  );
}

export default AdminLayout;