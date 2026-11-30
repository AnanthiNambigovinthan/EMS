
import "./EmployeeNavbar.css";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { endAttendance } from "../../redux/features/attendance/attendanceSlice";

function EmployeeNavbar() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleLogout = () => {
    dispatch(endAttendance());
    navigate("/");
  };

  return (
    <header className="employee-navbar">
      <div className="employee-navbar-left">
        <h2>Employee Portal</h2>
        <span>Welcome back!</span>
      </div>

      <div className="employee-navbar-right">
        <button className="employee-notification">
          🔔
        </button>

        <div className="employee-navbar-profile">
          <div className="employee-avatar">E</div>
          <div>
            <h4>Employee</h4>
            <p>Team Member</p>
          </div>
        </div>

        <button
          className="btn btn-danger"
          onClick={handleLogout}
        >
          Logout
        </button>
      </div>
    </header>
  );
}

export default EmployeeNavbar;
