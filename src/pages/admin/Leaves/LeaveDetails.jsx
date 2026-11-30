import { useEffect, useRef } from "react";

import {
  X,
  ClipboardList,
} from "lucide-react";

import "./LeaveDetails.css";

function LeaveDetails({ leave, onClose }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog?.open) {
        dialog.close();
      }
    };
  }, []);

  if (!leave) return null;

  // Format date
  const formatDate = (date) => {
    if (!date) return "—";

    const value = new Date(date);

    if (Number.isNaN(value.getTime())) return "—";

    return value.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // Employee initials
  const getInitials = (name) => {
    return (name || "Unknown Employee")
      .trim()
      .split(/\s+/)
      .map((word) => word[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  };

  const details = [
    {
      label: "Employee Email",
      value: leave.employeeEmail || "—",
    },
    {
      label: "Leave Type",
      value: leave.leaveType,
    },
    {
      label: "From Date",
      value: formatDate(leave.fromDate),
    },
    {
      label: "To Date",
      value: formatDate(leave.toDate),
    },
    {
      label: "Total Days",
      value: `${leave.totalDays} ${
        leave.totalDays === 1 ? "Day" : "Days"
      }`,
    },
    {
      label: "Applied Date",
      value: formatDate(leave.appliedDate),
    },
    {
      label: "Reviewed Date",
      value: formatDate(leave.reviewedDate),
    },
    {
      label: "Request ID",
      value: leave.id,
    },
  ];

  return (
    <dialog
      ref={dialogRef}
      className="ws-leave-details-dialog"
      aria-labelledby="leave-details-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >

      {/* Modal Header */}

      <div className="ws-leave-details-header">

        <div className="ws-leave-details-heading">

          <div className="ws-leave-details-icon">
            <ClipboardList size={25} />
          </div>

          <div>
            <h2 id="leave-details-title">
              Leave Request Details
            </h2>

            <p>View complete leave application</p>
          </div>

        </div>

        <button
          type="button"
          className="ws-leave-details-close"
          aria-label="Close leave details"
          onClick={onClose}
        >
          <X size={22} />
        </button>

      </div>

      {/* Modal Body */}

      <div className="ws-leave-details-body">

        {/* Employee Information */}

        <div className="ws-leave-details-employee">

          <div className="ws-leave-details-avatar">
            {getInitials(leave.employeeName)}
          </div>

          <div className="ws-leave-details-employee-info">

            <h3>{leave.employeeName}</h3>

            <p>
              {leave.employeeId} · {leave.department}
            </p>

          </div>

          <span
            className={`ws-leaves-status ${
              leave.status.toLowerCase()
            }`}
          >
            {leave.status}
          </span>

        </div>

        {/* Leave Information */}

        <div className="ws-leave-details-grid">

          {details.map((detail) => (
            <div
              key={detail.label}
              className="ws-leave-details-field"
            >
              <span>{detail.label}</span>

              <p>{detail.value}</p>
            </div>
          ))}

        </div>

        {/* Leave Reason */}

        <div className="ws-leave-details-section">

          <h4>Leave Reason</h4>

          <div className="ws-leave-details-message">
            {leave.reason || "No reason provided."}
          </div>

        </div>

        {/* Admin Remarks */}

        <div className="ws-leave-details-section">

          <h4>Admin Remarks</h4>

          <div className="ws-leave-details-message">
            {leave.adminRemarks || "No remarks yet."}
          </div>

        </div>

      </div>

      {/* Modal Footer */}

      <div className="ws-leave-details-footer">

        <button
          type="button"
          className="ws-leave-details-btn"
          onClick={onClose}
        >
          Close
        </button>

      </div>

    </dialog>
  );
}

export default LeaveDetails;