import {
  useEffect,
  useRef,
} from "react";

import {
  Trash2,
  X,
  AlertTriangle,
} from "lucide-react";

import "./DeleteAnnouncement.css";

function DeleteAnnouncement({
  announcement,
  onClose,
  onConfirm,
  isSaving = false,
  error = "",
}) {
  const dialogRef = useRef(null);

  // OPEN DIALOG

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
      className="ws-da-dialog"
      aria-labelledby="ws-da-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >

      {/* HEADER */}

      <header className="ws-da-header">

        <h2 id="ws-da-title">
          Delete Announcement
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

      <div className="ws-da-body">

        {/* DELETE ICON */}

        <div className="ws-da-icon">

          <Trash2 size={32} />

        </div>

        <h3>Are you sure?</h3>

        <p>
          Do you want to delete the following announcement?
        </p>

        {/* ANNOUNCEMENT INFORMATION */}

        <div className="ws-da-item">

          <strong>
            {announcement.title}
          </strong>

          <small>
            {announcement.category}
          </small>

        </div>

        {/* WARNING */}

        <div className="ws-da-warning">

          <AlertTriangle size={20} />

          <span>
            This action cannot be undone.
          </span>

        </div>
        {error && (
          <div className="ws-da-error" role="alert">
            {error}
          </div>
        )}

      </div>

      {/* FOOTER */}

      <footer className="ws-da-footer">

        <button
          type="button"
          onClick={onClose}
          autoFocus
          disabled={isSaving}
        >
          Cancel
        </button>

        <button
          type="button"
          onClick={onConfirm}
          disabled={isSaving}
        >

          <Trash2 size={17} />

          {isSaving ? "Deleting..." : "Delete Announcement"}

        </button>

      </footer>

    </dialog>
  );
}

export default DeleteAnnouncement;