
import { useEffect, useRef } from "react";
import { Trash2, X } from "lucide-react";

import "./DeleteEmployee.css";

function DeleteEmployee({
  employee,
  onClose,
  onConfirm,
}) {

  const dialogRef = useRef(null);

  useEffect(() => {
    if (dialogRef.current && !dialogRef.current.open) {
      dialogRef.current.showModal();
    }
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="ws-delete-modal"
      aria-labelledby="ws-delete-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >

      <button
        type="button"
        className="ws-delete-modal-close"
        onClick={onClose}
        aria-label="Close delete confirmation"
      >
        <X size={21} />
      </button>

      <div className="ws-delete-modal-icon">
        <Trash2 size={32} />
      </div>

      <h2 id="ws-delete-title">
        Delete Employee?
      </h2>

      <p className="ws-delete-description">
        Are you sure you want to delete
        this employee?
      </p>

      <div className="ws-delete-employee-info">

        <h3>{employee.name}</h3>

        <span>
          {employee.id} · {employee.department}
        </span>

      </div>

      <p className="ws-delete-warning">
        This action cannot be undone.
      </p>

      <div className="ws-delete-modal-actions">

        <button
          type="button"
          className="ws-delete-cancel"
          onClick={onClose}
          autoFocus
        >
          Cancel
        </button>

        <button
          type="button"
          className="ws-delete-confirm"
          onClick={() => onConfirm(employee.id)}
        >
          <Trash2 size={17} />
          Delete Employee
        </button>

      </div>

    </dialog>
  );
}

export default DeleteEmployee;
