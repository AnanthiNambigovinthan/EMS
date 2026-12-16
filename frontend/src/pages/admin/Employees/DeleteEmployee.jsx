import { useEffect, useRef, useState } from "react";

import { Trash2, X } from "lucide-react";

import "./Employees.css";

function DeleteEmployee({
  employee,
  onClose,
  onConfirm,
}) {

  const dialogRef = useRef(null);

  const submittingRef = useRef(false);

  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");

  // ========================================
  // OPEN CONFIRMATION MODAL
  // ========================================

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  }, []);

  // ========================================
  // CLOSE MODAL
  // ========================================

  const handleClose = () => {

    if (submittingRef.current) {
      return;
    }

    onClose();
  };

  // ========================================
  // DEACTIVATE EMPLOYEE
  // ========================================

  const handleConfirm = async () => {

    if (submittingRef.current) {
      return;
    }

    if (!employee.dbId) {
      setError("Employee ID is missing.");
      return;
    }

    try {

      submittingRef.current = true;

      setSaving(true);

      setError("");

      await onConfirm(employee.dbId);

    } catch (error) {

      setError(
        error.message ||
        "Unable to deactivate employee."
      );

    } finally {

      submittingRef.current = false;

      setSaving(false);
    }
  };

  // ========================================
  // MODAL UI
  // ========================================

  return (
    <dialog
      ref={dialogRef}
      className="ws-delete-modal"
      aria-labelledby="ws-delete-title"
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
    >

      {/* CLOSE BUTTON */}

      <button
        type="button"
        className="ws-delete-modal-close"
        onClick={handleClose}
        disabled={saving}
        aria-label="Close confirmation"
      >
        <X size={20} />
      </button>

      {/* MODAL ICON */}

      <div className="ws-delete-modal-icon">
        <Trash2 size={28} />
      </div>

      {/* TITLE */}

      <h2 id="ws-delete-title">
        Deactivate Employee?
      </h2>

      {/* DESCRIPTION */}

      <p className="ws-delete-description">
        Are you sure you want to deactivate
        this employee?
      </p>

      {/* EMPLOYEE INFORMATION */}

      <div className="ws-delete-employee-info">

        <h4>{employee.name}</h4>

        <p>
          {employee.id} · {employee.department}
        </p>

      </div>

      {/* WARNING */}

      <p className="ws-delete-warning">
        This employee will become inactive and
        cannot log in again until reactivated.
        Existing employee records will be preserved.
      </p>

      <p
        style={{
          fontSize: "13px",
          color: "#64748b",
          marginBottom: "15px",
          lineHeight: "1.6",
        }}
      >
        Employees with active tasks or active
        project assignments cannot be deactivated.
        You can reactivate this employee through
        Edit Employee.
      </p>

      {/* BACKEND ERROR MESSAGE */}

      {error && (
        <div
          role="alert"
          style={{
            padding: "12px",
            marginBottom: "15px",
            background: "#fef2f2",
            color: "#b91c1c",
            border: "1px solid #fecaca",
            borderRadius: "8px",
            fontSize: "13px",
            lineHeight: "1.6",
            textAlign: "left",
            whiteSpace: "pre-line",
          }}
        >
          {error}
        </div>
      )}

      {/* ACTION BUTTONS */}

      <div className="ws-delete-modal-actions">

        <button
          type="button"
          className="ws-delete-cancel"
          onClick={handleClose}
          disabled={saving}
          autoFocus
        >
          Cancel
        </button>

        <button
          type="button"
          className="ws-delete-confirm"
          onClick={handleConfirm}
          disabled={saving}
        >

          <Trash2 size={17} />

          {saving
            ? "Deactivating..."
            : "Deactivate Employee"}

        </button>

      </div>

    </dialog>
  );
}

export default DeleteEmployee;