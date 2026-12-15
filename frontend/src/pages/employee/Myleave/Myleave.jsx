
import { useEffect, useState } from "react";
import "./Myleave.css";

const API_BASE_URL = "http://127.0.0.1:8000";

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

// Calculate working days, excluding weekends
const calculateWorkingDays = (startDate, endDate) => {
  if (!startDate || !endDate || endDate < startDate) return 0;

  let totalDays = 0;
  const currentDate = new Date(`${startDate}T00:00:00`);
  const lastDate = new Date(`${endDate}T00:00:00`);

  while (currentDate <= lastDate) {
    if (currentDate.getDay() !== 0 && currentDate.getDay() !== 6) {
      totalDays++;
    }

    currentDate.setDate(currentDate.getDate() + 1);
  }

  return totalDays;
};

// Read API error response
const getErrorMessage = (data) => {
  if (typeof data.detail === "string") return data.detail;

  if (Array.isArray(data.detail)) {
    return data.detail.map((item) => item.msg).join(", ");
  }

  return "Something went wrong. Please try again.";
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

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Get JWT token
  const getAuthHeaders = () => {
    const token = localStorage.getItem("access_token");

    if (!token) {
      throw new Error("Login session expired. Please login again.");
    }

    return {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    };
  };

  // Load employee leave requests from MySQL
  const refreshLeaves = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/leaves/`, {
        method: "GET",
        headers: getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(getErrorMessage(data));
      }

      setLeaves(data);
      setError("");
    } catch (err) {
      setError(err.message || "Unable to load leave requests.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user || user.role !== "employee") {
      setLoading(false);
      return;
    }

    refreshLeaves();
  }, [user]);

  // Calculate leave days
  const totalDays = calculateWorkingDays(fromDate, toDate);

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

  // Submit leave application through FastAPI
  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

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

    if (reason.trim().length < 5) {
      setError("Reason must contain at least 5 characters.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch(`${API_BASE_URL}/leaves/`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          leaveType,
          fromDate,
          toDate,
          reason: reason.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(getErrorMessage(data));
      }

      setLeaveType("");
      setFromDate("");
      setToDate("");
      setReason("");

      await refreshLeaves();

      setSuccess("Leave application submitted successfully!");
    } catch (err) {
      setError(err.message || "Unable to submit leave request.");
    } finally {
      setSubmitting(false);
    }
  };

  // Cancel pending leave through FastAPI
  const handleCancel = async (leaveId) => {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this leave request?"
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/leaves/${leaveId}/cancel`,
        {
          method: "PATCH",
          headers: getAuthHeaders(),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(getErrorMessage(data));
      }

      await refreshLeaves();

      setSuccess("Leave request cancelled successfully!");
    } catch (err) {
      setError(err.message || "Unable to cancel leave.");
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
                  <option value="Emergency Leave">Emergency Leave</option>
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
                  disabled={submitting}
                >
                  {submitting ? "Submitting..." : "Submit Leave Request"}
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

                {loading ? (
                  <tr>
                    <td colSpan="8" className="text-center py-5">
                      Loading leave requests...
                    </td>
                  </tr>
                ) : leaves.length > 0 ? (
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
