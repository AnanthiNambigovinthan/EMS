import "./EmployeeNavbar.css";

function EmployeeNavbar() {
  return (
    <header className="employee-navbar">
      <div className="employee-navbar-left">
        <h2>Employee Portal</h2>
        <span>Welcome back!</span>
      </div>

      <div className="employee-navbar-right">
        <button className="employee-notification">🔔</button>

        <div className="employee-navbar-profile">
          <div className="employee-avatar">E</div>
          <div>
            <h4>Employee</h4>
            <p>Team Member</p>
          </div>
        </div>
      </div>
    </header>
  );
}

export default EmployeeNavbar;
