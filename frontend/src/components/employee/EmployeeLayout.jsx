import { Outlet } from "react-router-dom";
import EmployeeNavbar from "./EmployeeNavbar";
import EmployeeSidebar from "./EmployeeSidebar";
import "./EmployeeLayout.css";

function EmployeeLayout() {
  return (
    <div className="employee-layout">
      <EmployeeSidebar />

      <div className="employee-main">
        <EmployeeNavbar />

        <main className="employee-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default EmployeeLayout;
