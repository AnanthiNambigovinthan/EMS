import {
  useEffect,
  useRef,
} from "react";

import {
  Trash2,
  X,
  AlertTriangle,
} from "lucide-react";

import "./DeleteTask.css";

function DeleteTask({
  task,
  onClose,
  onConfirm,
}) {
  const ref = useRef(null);

  // OPEN DIALOG

  useEffect(() => {
    const dialog = ref.current;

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
      ref={ref}
      className="ws-dt-dialog"
      aria-labelledby="ws-dt-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >

      {/* HEADER */}

      <header className="ws-dt-header">

        <h2 id="ws-dt-title">
          Delete Task
        </h2>

        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
        >
          <X size={22} />
        </button>

      </header>

      {/* BODY */}

      <div className="ws-dt-body">

        <div className="ws-dt-icon">
          <Trash2 size={32} />
        </div>

        <h3>Are you sure?</h3>

        <p>
          Do you want to delete the following task?
        </p>

        {/* SELECTED TASK */}

        <div className="ws-dt-item">

          <strong>
            {task.title}
          </strong>

          <small>
            {task.status}
          </small>

        </div>

        {/* WARNING */}

        <div className="ws-dt-warning">

          <AlertTriangle size={20} />

          <span>
            This action cannot be undone.
          </span>

        </div>

      </div>

      {/* FOOTER */}

      <footer className="ws-dt-footer">

        <button
          type="button"
          onClick={onClose}
          autoFocus
        >
          Cancel
        </button>

        <button
          type="button"
          onClick={onConfirm}
        >
          <Trash2 size={17} />

          Delete Task
        </button>

      </footer>

    </dialog>
  );
}

export default DeleteTask;