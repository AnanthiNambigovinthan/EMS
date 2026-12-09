
import { useEffect, useRef } from "react";
import { X, User, Mail, Phone, Building2, Briefcase,
  CalendarDays, Clock, IdCard } from "lucide-react";

import "./EmployeeDetails.css";

function EmployeeDetails({ employee, onClose }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    if (dialogRef.current && !dialogRef.current.open) {
      dialogRef.current.showModal();
    }
  }, []);

  const getInitials = (name) => {
    return name
      .trim()
      .split(/\s+/)
      .map((word) => word[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  };

  const details = [
    { label: "Full Name", value: employee.name, icon: User },
    { label: "Employee ID", value: employee.id, icon: IdCard },
    { label: "Email Address", value: employee.email, icon: Mail },
    { label: "Phone Number", value: employee.phone, icon: Phone },
    { label: "Department", value: employee.department, icon: Building2 },
    { label: "Designation", value: employee.designation, icon: Briefcase },
    { label: "Joining Date", value: employee.joiningDate, icon: CalendarDays },
    { label: "Employment Type", value: employee.employmentType, icon: Clock },
  ];

  return (
    <dialog
      ref={dialogRef}
      className="ws-details-modal"
      aria-labelledby="employee-details-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >

      <div className="ws-details-header">

        <div className="ws-details-top">
          <h3 id="employee-details-title">
            Employee Details
          </h3>

          <button
            type="button"
            className="ws-details-close"
            onClick={onClose}
            aria-label="Close employee details"
          >
            <X size={22} />
          </button>
        </div>

        <div className="ws-details-profile">

          <div className="ws-details-avatar">
            {getInitials(employee.name)}
          </div>

          <div className="ws-details-profile-info">
            <h2>{employee.name}</h2>
            <p>{employee.designation}</p>
            <span>{employee.id}</span>
          </div>

          <span
            className={`ws-details-status ${
              employee.status.toLowerCase()
            }`}
          >
            {employee.status}
          </span>

        </div>

      </div>

      <div className="ws-details-body">

        <h3>Employee Information</h3>

        <div className="ws-details-grid">

          {details.map((item) => {
            const Icon = item.icon;

            return (
              <div
                className="ws-detail-item"
                key={item.label}
              >
                <div className="ws-detail-icon">
                  <Icon size={20} />
                </div>

                <div className="ws-detail-text">
                  <span>{item.label}</span>
                  <h4>{item.value || "Not available"}</h4>
                </div>
              </div>
            );
          })}

        </div>

      </div>

      <div className="ws-details-footer">
        <button
          type="button"
          className="ws-details-close-btn"
          onClick={onClose}
        >
          Close Details
        </button>
      </div>

    </dialog>
  );
}

export default EmployeeDetails;
