import { useState, useEffect, useRef } from "react";

import {
  CheckCircle,
  XCircle,
  X,
  CalendarDays,
  MessageSquare,
  AlertCircle,
} from "lucide-react";

import { reviewAdminLeaveAPI } from "../../../api/adminLeaveApi";

import "./LeaveAction.css";

function LeaveAction({
  leave,
  action,
  onClose,
  onSuccess,
}) {
  const dialogRef = useRef(null);

  const [remarks, setRemarks] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const isApprove = action === "Approved";

  // Open modal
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

  // Format employee initials
  const getInitials = (name) => {
    return (name || "Employee")
      .trim()
      .split(/\s+/)
      .map((word) => word[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  };

  // Format date
  const formatDate = (date) => {
    if (!date) return "—";

    return new Date(
      `${date}T00:00:00`
    ).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // Approve or reject leave
  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");

    if (
      !["Approved", "Rejected"].includes(action)
    ) {
      setError("Invalid leave action.");
      return;
    }

    if (!isApprove && !remarks.trim()) {
      setError("Please enter a rejection reason.");
      return;
    }

    if (leave.status !== "Pending") {
      setError("This leave request is already processed.");
      return;
    }

    setSubmitting(true);

    try {
      const updatedLeave = await reviewAdminLeaveAPI(
        leave.id,
        action,
        remarks.trim()
      );

      await onSuccess(updatedLeave, action);
      onClose();

    } catch (requestError) {
      setError(requestError.message || "Unable to update leave request.");

    } finally {
      setSubmitting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="ws-leave-action-dialog"
      aria-labelledby="leave-action-title"
      onCancel={(e) => {
        e.preventDefault();

        if (!submitting) {
          onClose();
        }
      }}
    >
      <form
        className="ws-leave-action-form"
        onSubmit={handleSubmit}
      >

        {/* Modal Header */}

        <div className="ws-leave-action-header">

          <div
            className={`ws-leave-action-icon ${
              isApprove ? "approve" : "reject"
            }`}
          >
            {isApprove ? (
              <CheckCircle size={28} />
            ) : (
              <XCircle size={28} />
            )}
          </div>

          <div className="ws-leave-action-title">

            <h2 id="leave-action-title">
              {isApprove
                ? "Approve Leave Request"
                : "Reject Leave Request"}
            </h2>

            <p>
              Review and confirm your decision
            </p>

          </div>

          <button
            type="button"
            className="ws-leave-action-close"
            aria-label="Close leave action"
            onClick={onClose}
            disabled={submitting}
          >
            <X size={21} />
          </button>

        </div>

        {/* Modal Body */}

        <div className="ws-leave-action-body">

          {/* Employee Information */}

          <div className="ws-leave-action-summary">

            <div className="ws-leave-action-employee">

              <div className="ws-leave-action-avatar">
                {getInitials(leave.employeeName)}
              </div>

              <div className="ws-leave-action-info">

                <h3>
                  {leave.employeeName || "Employee"}
                </h3>

                <p>
                  {leave.employeeId} ·{" "}
                  {leave.department || "—"}
                </p>

              </div>

              <span className="ws-leave-action-pending">
                {leave.status}
              </span>

            </div>

            {/* Leave Details */}

            <div className="ws-leave-action-grid">

              <div>
                <label>Leave Type</label>
                <p>{leave.leaveType}</p>
              </div>

              <div>
                <label>Total Days</label>

                <p>
                  {leave.totalDays}{" "}
                  {leave.totalDays === 1
                    ? "Day"
                    : "Days"}
                </p>
              </div>

              <div>
                <label>From Date</label>

                <p>
                  <CalendarDays size={15} />
                  {formatDate(leave.fromDate)}
                </p>
              </div>

              <div>
                <label>To Date</label>

                <p>
                  <CalendarDays size={15} />
                  {formatDate(leave.toDate)}
                </p>
              </div>

            </div>

            {/* Employee Reason */}

            <div className="ws-leave-action-reason">

              <label>
                <MessageSquare size={16} />
                Employee Reason
              </label>

              <p>{leave.reason || "No reason provided"}</p>

            </div>

          </div>

          {/* Admin Remarks */}

          <div className="ws-leave-action-field">

            <label htmlFor="leave-action-remarks">
              {isApprove
                ? "Admin Remarks (Optional)"
                : "Rejection Reason"}

              {!isApprove && <span> *</span>}
            </label>

            <textarea
              id="leave-action-remarks"
              rows={4}
              maxLength={500}
              value={remarks}
              required={!isApprove}
              disabled={submitting}
              placeholder={
                isApprove
                  ? "Enter approval remarks..."
                  : "Enter reason for rejecting this leave..."
              }
              onChange={(e) => {
                setRemarks(e.target.value);
                setError("");
              }}
            />

            <small>
              {remarks.length}/500 characters
            </small>

          </div>

          {/* Error Message */}

          {error && (
            <div
              className="ws-leave-action-error"
              role="alert"
            >
              <AlertCircle size={18} />
              {error}
            </div>
          )}

          {/* Confirmation Note */}

          <div
            className={`ws-leave-action-notice ${
              isApprove ? "approve" : "reject"
            }`}
          >
            <AlertCircle size={18} />

            <p>
              {isApprove
                ? "This leave request will be marked as Approved."
                : "This leave request will be marked as Rejected with your reason."}
              {" "}This decision cannot be changed here.
            </p>
          </div>

        </div>

        {/* Modal Footer */}

        <div className="ws-leave-action-footer">

          <button
            type="button"
            className="ws-leave-action-cancel"
            onClick={onClose}
            disabled={submitting}
          >
            Cancel
          </button>

          <button
            type="submit"
            className={`ws-leave-action-submit ${
              isApprove ? "approve" : "reject"
            }`}
            disabled={
              submitting ||
              leave.status !== "Pending" ||
              (!isApprove && !remarks.trim())
            }
          >
            {isApprove ? (
              <CheckCircle size={18} />
            ) : (
              <XCircle size={18} />
            )}

            {submitting
              ? "Processing..."
              : isApprove
              ? "Confirm Approval"
              : "Confirm Rejection"}
          </button>

        </div>

      </form>
    </dialog>
  );
}

export default LeaveAction;