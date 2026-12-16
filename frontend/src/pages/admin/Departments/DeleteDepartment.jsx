
import { useEffect, useRef, useState } from "react";

import {
  Trash2,
  X,
  ShieldAlert,
  Loader2,
} from "lucide-react";

import "./DeleteDepartment.css";

function DeleteDepartment({
  department,
  employeeCount,
  saving = false,
  onClose,
  onConfirm,
}) {

  const dialogRef = useRef(null);

  const canDelete = employeeCount === 0;
  const [actionError, setActionError] = useState("");

  const handleConfirm = async () => {
    setActionError("");
    try {
      await onConfirm(department.id);
    } catch (error) {
      setActionError(error.message || "Unable to delete department.");
    }
  };

  // OPEN MODAL

  useEffect(() => {
    if (dialogRef.current && !dialogRef.current.open) {
      dialogRef.current.showModal();
    }
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="ws-delete-department-modal"
      aria-labelledby="ws-delete-department-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!saving) onClose();
      }}
    >

      {/* CLOSE BUTTON */}

      <button
        type="button"
        className="ws-delete-department-close"
        onClick={onClose}
        disabled={saving}
        aria-label="Close delete department popup"
      >
        <X size={21} />
      </button>

      {/* ICON */}

      <div
        className={`ws-delete-department-icon ${
          canDelete ? "danger" : "warning"
        }`}
      >
        {canDelete ? (
          <Trash2 size={34} />
        ) : (
          <ShieldAlert size={34} />
        )}
      </div>

      {/* TITLE */}

      <h2 id="ws-delete-department-title">
        {canDelete
          ? "Delete Department?"
          : "Cannot Delete Department"}
      </h2>

      {/* DESCRIPTION */}

      <p className="ws-delete-department-description">
        {canDelete
          ? "Are you sure you want to delete this department?"
          : "This department contains employees."}
      </p>

      {/* DEPARTMENT INFORMATION */}

      <div className="ws-delete-department-info">

        <h3>{department.name}</h3>

        <span>
          {department.code || department.id} · {employeeCount}{" "}
          {employeeCount === 1
            ? "Employee"
            : "Employees"}
        </span>

      </div>

      {/* WARNING MESSAGE */}

      <p
        className={`ws-delete-department-warning ${
          canDelete ? "danger" : "warning"
        }`}
      >
        {canDelete
          ? "This action cannot be undone."
          : "Please reassign all employees to another department before deleting this department."}
      </p>

      {actionError && (
        <p className="ws-delete-department-error" role="alert">
          {actionError}
        </p>
      )}

      {/* ACTION BUTTONS */}

      <div className="ws-delete-department-actions">

        {canDelete ? (

          <>

            <button
              type="button"
              className="ws-delete-department-cancel"
              onClick={onClose}
              disabled={saving}
              autoFocus
            >
              Cancel
            </button>

            <button
              type="button"
              className="ws-delete-department-confirm"
              onClick={handleConfirm}
              disabled={saving}
            >
              {saving ? (
                <Loader2 size={17} className="ws-department-spinner" />
              ) : (
                <Trash2 size={17} />
              )}
              {saving ? "Deleting..." : "Delete Department"}
            </button>

          </>

        ) : (

          <button
            type="button"
            className="ws-delete-department-blocked"
            onClick={onClose}
            disabled={saving}
            autoFocus
          >
            Close
          </button>

        )}

      </div>

    </dialog>
  );
}

export default DeleteDepartment;
