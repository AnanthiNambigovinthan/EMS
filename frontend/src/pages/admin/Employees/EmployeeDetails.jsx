import { useEffect, useRef } from "react";

import {
  X,
  User,
  Mail,
  Phone,
  Building2,
  Briefcase,
  CalendarDays,
  Clock,
  IdCard,
  MapPin,
  AtSign,
  Users,
} from "lucide-react";

import "./Employees.css";

function EmployeeDetails({ employee, onClose }) {

  const dialogRef = useRef(null);

  // ========================================
  // OPEN EMPLOYEE DETAILS MODAL
  // ========================================

  useEffect(() => {

    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }

  }, []);

  // ========================================
  // GENERATE EMPLOYEE INITIALS
  // ========================================

  const getInitials = (name = "") => {

    return name
      .trim()
      .split(/\s+/)
      .map((word) => word[0] || "")
      .join("")
      .slice(0, 2)
      .toUpperCase();
  };

  // ========================================
  // FORMAT DATE
  // ========================================

  const formatDate = (date) => {

    if (!date) {
      return "Not available";
    }

    const match = String(date).match(
      /^(\d{4})-(\d{2})-(\d{2})$/
    );

    if (match) {

      const [, year, month, day] = match;

      return `${day}-${month}-${year}`;
    }

    return date;
  };

  // ========================================
  // EMPLOYEE INFORMATION
  // ========================================

  const details = [

    {
      label: "Full Name",
      value: employee.name,
      icon: User,
    },

    {
      label: "Employee ID",
      value: employee.id,
      icon: IdCard,
    },

    {
      label: "Email Address",
      value: employee.email,
      icon: Mail,
    },

    {
      label: "Phone Number",
      value: employee.phone,
      icon: Phone,
    },

    {
      label: "Date of Birth",
      value: formatDate(employee.dateOfBirth),
      icon: CalendarDays,
    },

    {
      label: "Gender",
      value: employee.gender,
      icon: Users,
    },

    {
      label: "Department",
      value: employee.department,
      icon: Building2,
    },

    {
      label: "Designation",
      value: employee.designation,
      icon: Briefcase,
    },

    {
      label: "Joining Date",
      value: formatDate(employee.joiningDate),
      icon: CalendarDays,
    },

    {
      label: "Employment Type",
      value: employee.employmentType,
      icon: Clock,
    },

    {
      label: "Username",
      value: employee.username,
      icon: AtSign,
    },

    {
      label: "Address",
      value: employee.address,
      icon: MapPin,
    },

  ];

  // ========================================
  // EMPLOYEE DETAILS UI
  // ========================================

  return (
    <dialog
      ref={dialogRef}
      className="ws-details-modal"
      aria-labelledby="employee-details-title"
      onCancel={(event) => {

        event.preventDefault();

        onClose();
      }}
    >

      {/* MODAL HEADER */}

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

        {/* EMPLOYEE PROFILE */}

        <div className="ws-details-profile">

          <div className="ws-details-avatar">

            {getInitials(employee.name)}

          </div>

          <div className="ws-details-profile-info">

            <h2>
              {employee.name || "Not available"}
            </h2>

            <p>
              {employee.designation || "Not available"}
            </p>

            <span>
              {employee.id}
            </span>

          </div>

          {/* EMPLOYEE STATUS */}

          <span
            className={`ws-details-status ${
              employee.status.toLowerCase()
            }`}
          >

            {employee.status}

          </span>

        </div>

      </div>

      {/* EMPLOYEE INFORMATION BODY */}

      <div className="ws-details-body">

        <h3>Employee Information</h3>

        <div className="ws-details-grid">

          {details.map((detail) => {

            const Icon = detail.icon;

            return (

              <div
                className="ws-detail-item"
                key={detail.label}
                style={
                  detail.label === "Address"
                    ? { gridColumn: "1 / -1" }
                    : undefined
                }
              >

                {/* INFORMATION ICON */}

                <div className="ws-detail-icon">

                  <Icon size={20} />

                </div>

                {/* INFORMATION TEXT */}

                <div
                  className="ws-detail-text"
                  style={{ minWidth: 0 }}
                >

                  <span>
                    {detail.label}
                  </span>

                  <h4
                    style={{
                      overflowWrap: "anywhere",
                      whiteSpace: "pre-wrap",
                    }}
                  >

                    {detail.value || "Not available"}

                  </h4>

                </div>

              </div>

            );
          })}

        </div>

      </div>

      {/* MODAL FOOTER */}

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