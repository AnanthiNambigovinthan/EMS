
import { useEffect, useState } from "react";

import {
  applyLeave,
  getEmployeeLeaves,
  cancelLeave,
  calculateLeaveDays,
} from "../../../data/leaveStorage";

import "./Myleave.css";

// Get logged-in employee
const getLoggedInUser = () => {
  try {
    return JSON.parse(localStorage.getItem("loggedInUser"));
  } catch {
    return null;
  }
};

// Get today's date in YYYY-MM-DD format
const getToday = () => {
  const today = new Date();

  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

function MyLeaves() {
  const [user] = useState(getLoggedInUser);

  const [leaves, setLeaves] = useState([]);

  const [leaveType, setLeaveType] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [reason, setReason] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Load employee leave requests
  useEffect(() => {
    if (!user?.employeeId) return;

    const refreshLeaves = () => {
      setLeaves(getEmployeeLeaves(user.employeeId));
    };

    refreshLeaves();

    window.addEventListener("storage", refreshLeaves);
    window.addEventListener("focus", refreshLeaves);

    return () => {
      window.removeEventListener("storage", refreshLeaves);
      window.removeEventListener("focus", refreshLeaves);
    };
  }, [user]);

  // Calculate leave days
  const totalDays =
    fromDate && toDate
      ? calculateLeaveDays(fromDate, toDate)
      : 0;

  // Summary counts
  const totalLeaves = leaves.length;

  const pendingLeaves = leaves.filter(
    (leave) => leave.status === "Pending"
  ).length;

  const approvedLeaves = leaves.filter(
    (leave) => leave.status === "Approved"
  ).length;

  const rejectedLeaves = leaves.filter(
    (leave) => leave.status === "Rejected"
  ).length;

  // Format date
  const formatDate = (date) => {
    if (!date) return "—";

    const value = new Date(`${date.slice(0, 10)}T00:00:00`);

    if (Number.isNaN(value.getTime())) return "—";

    return value.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // Submit leave application
  const handleSubmit = (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!user?.employeeId || !user?.email) {
      setError("Employee login details not found. Please login again.");
      return;
    }

    if (!leaveType || !fromDate || !toDate || !reason.trim()) {
      setError("Please fill in all fields.");
      return;
    }

    if (fromDate < getToday()) {
      setError("You cannot apply for leave on a past date.");
      return;
    }

    if (toDate < fromDate) {
      setError("End date cannot be before start date.");
      return;
    }

    try {
      applyLeave({
        employeeId: user.employeeId,
        employeeEmail: user.email,
        employeeName: user.name || "",
        leaveType,
        fromDate,
        toDate,
        reason: reason.trim(),
      });

      setLeaves(getEmployeeLeaves(user.employeeId));

      setLeaveType("");
      setFromDate("");
      setToDate("");
      setReason("");

      setSuccess("Leave application submitted successfully!");
    } catch (err) {
      setError(err.message || "Unable to submit leave request.");
    }
  };

  // Cancel pending leave
  const handleCancel = (leaveId) => {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this leave request?"
    );

    if (!confirmed) return;

    try {
      cancelLeave(leaveId, user.employeeId);

      setLeaves(getEmployeeLeaves(user.employeeId));
      setSuccess("Leave request cancelled successfully!");
      setError("");
    } catch (err) {
      setError(err.message || "Unable to cancel leave.");
      setSuccess("");
    }
  };

  // Status badge
  const getStatusBadge = (status) => {
    switch (status) {
      case "Approved":
        return "bg-success";

      case "Rejected":
        return "bg-danger";

      case "Cancelled":
        return "bg-secondary";

      default:
        return "bg-warning text-dark";
    }
  };

  if (!user || user.role !== "employee") {
    return (
      <div className="container py-5">
        <div className="alert alert-warning">
          Please login with your employee account to view leaves.
        </div>
      </div>
    );
  }

  return (
    <div className="container-fluid my-leaves-page py-4">

      {/* Page Heading */}
      <div className="mb-4">
        <h2 className="fw-bold">My Leave Management</h2>
        <p className="text-secondary">
          Apply for leave and track your leave applications.
        </p>
      </div>

      {/* Success and Error Messages */}
      {success && (
        <div className="alert alert-success alert-dismissible">
          {success}
          <button
            type="button"
            className="btn-close"
            onClick={() => setSuccess("")}
          />
        </div>
      )}

      {error && (
        <div className="alert alert-danger alert-dismissible">
          {error}
          <button
            type="button"
            className="btn-close"
            onClick={() => setError("")}
          />
        </div>
      )}

      {/* Summary Cards */}
      <div className="row g-3 mb-4">

        <div className="col-12 col-sm-6 col-xl-3">
          <div className="card shadow-sm border-0 h-100">
            <div className="card-body">
              <p className="text-secondary mb-2">Total Requests</p>
              <h3 className="fw-bold">{totalLeaves}</h3>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-xl-3">
          <div className="card shadow-sm border-0 h-100">
            <div className="card-body">
              <p className="text-secondary mb-2">Pending</p>
              <h3 className="fw-bold text-warning">
                {pendingLeaves}
              </h3>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-xl-3">
          <div className="card shadow-sm border-0 h-100">
            <div className="card-body">
              <p className="text-secondary mb-2">Approved</p>
              <h3 className="fw-bold text-success">
                {approvedLeaves}
              </h3>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-xl-3">
          <div className="card shadow-sm border-0 h-100">
            <div className="card-body">
              <p className="text-secondary mb-2">Rejected</p>
              <h3 className="fw-bold text-danger">
                {rejectedLeaves}
              </h3>
            </div>
          </div>
        </div>

      </div>

      {/* Apply Leave Form */}
      <div className="card shadow-sm border-0 mb-4">

        <div className="card-header bg-white py-3">
          <h5 className="fw-bold mb-0">Apply for Leave</h5>
        </div>

        <div className="card-body">

          <form onSubmit={handleSubmit}>

            <div className="row g-3">

              {/* Leave Type */}
              <div className="col-12 col-md-6">
                <label className="form-label fw-semibold">
                  Leave Type
                </label>

                <select
                  className="form-select"
                  value={leaveType}
                  onChange={(e) => setLeaveType(e.target.value)}
                  required
                >
                  <option value="">Select Leave Type</option>
                  <option value="Casual Leave">Casual Leave</option>
                  <option value="Sick Leave">Sick Leave</option>
                  <option value="Earned Leave">Earned Leave</option>
                  <option value="Unpaid Leave">Unpaid Leave</option>
                </select>
              </div>

              {/* From Date */}
              <div className="col-12 col-md-6">
                <label className="form-label fw-semibold">
                  From Date
                </label>

                <input
                  type="date"
                  className="form-control"
                  min={getToday()}
                  value={fromDate}
                  onChange={(e) => {
                    setFromDate(e.target.value);

                    if (toDate && e.target.value > toDate) {
                      setToDate("");
                    }
                  }}
                  required
                />
              </div>

              {/* To Date */}
              <div className="col-12 col-md-6">
                <label className="form-label fw-semibold">
                  To Date
                </label>

                <input
                  type="date"
                  className="form-control"
                  min={fromDate || getToday()}
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  required
                />
              </div>

              {/* Total Days */}
              <div className="col-12 col-md-6">
                <label className="form-label fw-semibold">
                  Total Leave Days
                </label>

                <input
                  type="text"
                  className="form-control bg-light"
                  value={totalDays > 0 ? `${totalDays} Day(s)` : ""}
                  placeholder="Calculated automatically"
                  readOnly
                />
              </div>

              {/* Reason */}
              <div className="col-12">
                <label className="form-label fw-semibold">
                  Reason for Leave
                </label>

                <textarea
                  className="form-control"
                  rows="4"
                  placeholder="Enter your reason for leave..."
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  maxLength={500}
                  required
                />

                <small className="text-secondary">
                  {reason.length}/500 characters
                </small>
              </div>

              {/* Submit */}
              <div className="col-12">
                <button
                  type="submit"
                  className="btn btn-primary px-4"
                >
                  Submit Leave Request
                </button>
              </div>

            </div>

          </form>

        </div>
      </div>

      {/* Leave History */}
      <div className="card shadow-sm border-0">

        <div className="card-header bg-white py-3">
          <h5 className="fw-bold mb-0">My Leave History</h5>
        </div>

        <div className="card-body p-0">

          <div className="table-responsive">

            <table className="table table-hover align-middle mb-0">

              <thead className="table-light">
                <tr>
                  <th>Leave Type</th>
                  <th>From Date</th>
                  <th>To Date</th>
                  <th>Days</th>
                  <th>Applied Date</th>
                  <th>Status</th>
                  <th>Admin Remarks</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>

                {leaves.length > 0 ? (
                  [...leaves]
                    .sort(
                      (a, b) =>
                        new Date(b.appliedDate) -
                        new Date(a.appliedDate)
                    )
                    .map((leave) => (
                      <tr key={leave.id}>

                        <td>{leave.leaveType}</td>

                        <td>{formatDate(leave.fromDate)}</td>

                        <td>{formatDate(leave.toDate)}</td>

                        <td>{leave.totalDays}</td>

                        <td>{formatDate(leave.appliedDate)}</td>

                        <td>
                          <span
                            className={`badge ${getStatusBadge(leave.status)}`}
                          >
                            {leave.status}
                          </span>
                        </td>

                        <td>
                          {leave.adminRemarks || "—"}
                        </td>

                        <td>
                          {leave.status === "Pending" ? (
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger"
                              onClick={() => handleCancel(leave.id)}
                            >
                              Cancel
                            </button>
                          ) : (
                            <span className="text-secondary">—</span>
                          )}
                        </td>

                      </tr>
                    ))
                ) : (
                  <tr>
                    <td colSpan="8" className="text-center py-5">
                      <h6 className="fw-semibold">
                        No Leave Applications Yet
                      </h6>
                      <p className="text-secondary mb-0">
                        Your submitted leave requests will appear here.
                      </p>
                    </td>
                  </tr>
                )}

              </tbody>

            </table>

          </div>

        </div>
      </div>

    </div>
  );
}

export default MyLeaves;
