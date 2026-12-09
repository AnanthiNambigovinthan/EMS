
import { useEffect, useRef } from "react";
import { Trash2, X, AlertTriangle } from "lucide-react";

import "./DeleteProject.css";

function DeleteProject({ project, onClose, onConfirm }) {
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

  return (
    <dialog
      ref={dialogRef}
      className="ws-dp-dialog"
      aria-labelledby="ws-dp-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      {/* Header */}

      <div className="ws-dp-header">
        <h2 id="ws-dp-title">Delete Project</h2>

        <button
          type="button"
          className="ws-dp-close"
          aria-label="Close confirmation"
          onClick={onClose}
        >
          <X size={22} />
        </button>
      </div>

      {/* Body */}

      <div className="ws-dp-body">
        <div className="ws-dp-icon">
          <Trash2 size={32} />
        </div>

        <h3>Are you sure?</h3>

        <p>
          Are you sure you want to delete the following
          project?
        </p>

        <div className="ws-dp-project">
          <strong>{project.name}</strong>
          <span>{project.status}</span>
        </div>

        <div className="ws-dp-warning">
          <AlertTriangle size={20} />

          <span>
            This action is permanent and cannot be undone.
          </span>
        </div>
      </div>

      {/* Footer */}

      <div className="ws-dp-footer">
        <button
          type="button"
          className="ws-dp-cancel"
          onClick={onClose}
          autoFocus
        >
          Cancel
        </button>

        <button
          type="button"
          className="ws-dp-confirm"
          onClick={onConfirm}
        >
          <Trash2 size={17} />
          Delete Project
        </button>
      </div>
    </dialog>
  );
}

export default DeleteProject;
