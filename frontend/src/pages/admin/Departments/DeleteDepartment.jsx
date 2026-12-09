
import { useEffect, useRef } from "react";

import {
  Trash2,
  X,
  ShieldAlert,
} from "lucide-react";

import "./DeleteDepartment.css";

function DeleteDepartment({
  department,
  employeeCount,
  onClose,
  onConfirm,
}) {

  const dialogRef = useRef(null);

  const canDelete = employeeCount === 0;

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
        onClose();
      }}
    >

      {/* CLOSE BUTTON */}

      <button
        type="button"
        className="ws-delete-department-close"
        onClick={onClose}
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
          {department.id} · {employeeCount}{" "}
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

      {/* ACTION BUTTONS */}

      <div className="ws-delete-department-actions">

        {canDelete ? (

          <>

            <button
              type="button"
              className="ws-delete-department-cancel"
              onClick={onClose}
              autoFocus
            >
              Cancel
            </button>

            <button
              type="button"
              className="ws-delete-department-confirm"
              onClick={() => onConfirm(department.id)}
            >
              <Trash2 size={17} />
              Delete Department
            </button>

          </>

        ) : (

          <button
            type="button"
            className="ws-delete-department-blocked"
            onClick={onClose}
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
