import { ShieldCheck } from "lucide-react";
import "./Navbar.css";

function Navbar() {
  return (
    <header className="admin-navbar">

      <div className="navbar-title">
        <h2>Admin Panel</h2>
        <p>Employee Management System</p>
      </div>

      <div className="navbar-right">

        <div className="admin-avatar">
          <ShieldCheck size={22} />
        </div>

        <div className="admin-info">
          <h4>Administrator</h4>
          <span>Admin</span>
        </div>

      </div>

    </header>
  );
}

export default Navbar;