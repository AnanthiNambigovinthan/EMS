
import { useEffect, useRef } from "react";

import {
  Building2,
  X,
  Users,
  UserRound,
  MapPin,
  CalendarDays,
} from "lucide-react";

import "./DepartmentDetails.css";

function DepartmentDetails({
  department,
  employees,
  onClose,
}) {

  const dialogRef = useRef(null);

  // OPEN MODAL

  useEffect(() => {
    if (dialogRef.current && !dialogRef.current.open) {
      dialogRef.current.showModal();
    }
  }, []);

  // GET EMPLOYEES BELONGING TO THIS DEPARTMENT

  const departmentEmployees = employees.filter(
    (employee) =>
      Number(employee.departmentId) === Number(department.id)
  );

  // GET ACTIVE DEPARTMENT HEAD

  const departmentHead = departmentEmployees.find(
    (employee) =>
      Number(employee.id) === Number(department.headId) &&
      employee.status === "Active"
  );

  // GENERATE EMPLOYEE INITIALS

  const getInitials = (name) => {
    return (name || "")
      .trim()
      .split(/\s+/)
      .map((word) => word[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  };

  // DEPARTMENT INFORMATION

  const details = [
    {
      label: "Department Head",
      value: departmentHead?.name || department.headName || "Unassigned",
      icon: UserRound,
    },
    {
      label: "Total Employees",
      value: departmentEmployees.length,
      icon: Users,
    },
    {
      label: "Location",
      value: department.location || "Not specified",
      icon: MapPin,
    },
    {
      label: "Established Date",
      value: department.establishedDate || "Not specified",
      icon: CalendarDays,
    },
  ];

  return (
    <dialog
      ref={dialogRef}
      className="ws-dept-details-modal"
      aria-labelledby="ws-dept-details-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >

      {/* HEADER */}

      <div className="ws-dept-details-header">

        <div className="ws-dept-details-top">

          <h3 id="ws-dept-details-title">
            Department Details
          </h3>

          <button
            type="button"
            className="ws-dept-details-close"
            onClick={onClose}
            aria-label="Close department details"
          >
            <X size={22} />
          </button>

        </div>

        {/* DEPARTMENT PROFILE */}

        <div className="ws-dept-details-profile">

          <div className="ws-dept-details-avatar">
            <Building2 size={36} />
          </div>

          <div>

            <h2>{department.name}</h2>

            <p>{department.code || department.id}</p>

            <span>
              {departmentEmployees.length}{" "}
              {departmentEmployees.length === 1
                ? "Employee"
                : "Employees"}
            </span>

          </div>

        </div>

      </div>

      {/* BODY */}

      <div className="ws-dept-details-body">

        <h3>Department Information</h3>

        <div className="ws-dept-details-grid">

          {details.map((detail) => {

            const Icon = detail.icon;

            return (

              <div
                className="ws-dept-detail-item"
                key={detail.label}
              >

                <div className="ws-dept-detail-icon">
                  <Icon size={21} />
                </div>

                <div>

                  <p>{detail.label}</p>

                  <h4>{detail.value}</h4>

                </div>

              </div>

            );
          })}

        </div>

        {/* DESCRIPTION */}

        <div className="ws-dept-description">

          <h3>Description</h3>

          <p>
            {department.description ||
              "No description available."}
          </p>

        </div>

        {/* EMPLOYEE LIST */}

        <div className="ws-dept-employee-section">

          <h3>
            Department Employees{" "}
            ({departmentEmployees.length})
          </h3>

          <div className="ws-dept-employee-list">

            {departmentEmployees.length > 0 ? (

              departmentEmployees.map((employee) => (

                <div
                  className="ws-dept-employee-card"
                  key={employee.id}
                >

                  {/* EMPLOYEE AVATAR */}

                  <div className="ws-dept-employee-avatar">

                    {getInitials(employee.name)}

                  </div>

                  {/* EMPLOYEE INFORMATION */}

                  <div className="ws-dept-employee-info">

                    <h4>{employee.name}</h4>

                    <p>
                      {employee.employeeCode || employee.id}
                      {employee.designation ? ` · ${employee.designation}` : ""}
                    </p>

                  </div>

                  {/* DEPARTMENT HEAD LABEL */}

                  {departmentHead?.id === employee.id && (

                    <span className="ws-dept-head-label">
                      Head
                    </span>

                  )}

                </div>

              ))

            ) : (

              <div className="ws-dept-no-employees">

                <Users size={35} />

                <p>No employees assigned yet.</p>

              </div>

            )}

          </div>

        </div>

      </div>

      {/* FOOTER */}

      <div className="ws-dept-details-footer">

        <button
          type="button"
          onClick={onClose}
        >
          Close Details
        </button>

      </div>

    </dialog>
  );
}

export default DepartmentDetails;
