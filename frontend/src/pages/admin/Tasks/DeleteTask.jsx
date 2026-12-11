
import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Trash2,
  X,
  AlertTriangle,
  Loader2,
} from "lucide-react";

import "./DeleteTask.css";

function DeleteTask({
  task,
  onClose,
  onConfirm,
}) {
  const ref = useRef(null);
  const deletingRef = useRef(false);

  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");


  // ======================================
  // OPEN DIALOG
  // ======================================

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


  // ======================================
  // CLOSE DIALOG
  // ======================================

  const handleClose = () => {
    if (!deletingRef.current) {
      onClose();
    }
  };


  // ======================================
  // DELETE TASK
  // ======================================

  const handleConfirm = async () => {
    if (deletingRef.current) return;

    deletingRef.current = true;

    setDeleting(true);
    setError("");

    try {
      const result = await onConfirm();

      if (typeof result === "string" && result) {
        setError(result);
      }

    } catch (err) {
      setError(
        typeof err === "string"
          ? err
          : err?.message ||
            "Unable to delete task. Please try again."
      );

    } finally {
      deletingRef.current = false;
      setDeleting(false);
    }
  };


  // ======================================
  // USER INTERFACE
  // ======================================

  return (
    <dialog
      ref={ref}
      className="ws-dt-dialog"
      aria-labelledby="ws-dt-title"
      aria-busy={deleting}
      onCancel={(e) => {
        e.preventDefault();
        handleClose();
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
          onClick={handleClose}
          disabled={deleting}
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


        {/* API ERROR MESSAGE */}

        {error && (
          <div
            className="ws-dt-warning"
            role="alert"
          >
            <AlertTriangle size={20} />

            <span>{error}</span>
          </div>
        )}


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
            This task will be removed from the
            active task list. Its history will
            be preserved.
          </span>

        </div>

      </div>


      {/* FOOTER */}

      <footer className="ws-dt-footer">

        <button
          type="button"
          onClick={handleClose}
          disabled={deleting}
          autoFocus
        >
          Cancel
        </button>

        <button
          type="button"
          onClick={handleConfirm}
          disabled={deleting}
        >

          {deleting ? (
            <Loader2 size={17} />
          ) : (
            <Trash2 size={17} />
          )}

          {deleting
            ? "Deleting..."
            : "Delete Task"}

        </button>

      </footer>

    </dialog>
  );
}

export default DeleteTask;
