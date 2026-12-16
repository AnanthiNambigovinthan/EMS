import {
  useState,
  useEffect,
  useRef,
} from "react";

import {
  X,
  Save,
  Megaphone,
} from "lucide-react";

import "./AnnouncementForm.css";

const categories = [
  "Holiday",
  "Dress Code",
  "Celebration",
  "Events",
  "Important Notice",
  "Training",
  "Birthday",
];

function AnnouncementForm({
  announcement,
  onClose,
  onSubmit,
  isSaving = false,
  submissionError = "",
}) {
  const dialogRef = useRef(null);

  // GET TODAY'S DATE

  const getToday = () => {
    const date = new Date();

    const year = date.getFullYear();

    const month = String(
      date.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
      date.getDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  // FORM STATE

  const [formData, setFormData] = useState({
    title: announcement?.title || "",
    category: announcement?.category || "Holiday",
    description: announcement?.description || "",
    announcementDate:
      announcement?.announcementDate || getToday(),
    eventDate: announcement?.eventDate || "",
    priority: announcement?.priority || "Medium",
  });

  const [error, setError] = useState("");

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

  // HANDLE INPUT CHANGES

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
  };

  // HANDLE SUBMISSION

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!formData.title.trim()) {
      setError("Please enter an announcement title.");
      return;
    }

    if (!formData.description.trim()) {
      setError("Please enter a description.");
      return;
    }

    if (!formData.announcementDate) {
      setError("Please select an announcement date.");
      return;
    }

    if (!formData.eventDate) {
      setError("Please select an event date.");
      return;
    }

    if (
      formData.eventDate <
      formData.announcementDate
    ) {
      setError(
        "Event date cannot be before the announcement date."
      );

      return;
    }

    onSubmit({
      ...formData,
      title: formData.title.trim(),
      description: formData.description.trim(),
    });
  };

  return (
    <dialog
      ref={dialogRef}
      className="ws-af-dialog"
      aria-labelledby="ws-af-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >

      {/* FORM HEADER */}

      <header className="ws-af-header">

        <div>

          <h2 id="ws-af-title">

            {announcement
              ? "Edit Announcement"
              : "Add Announcement"}

          </h2>

          <p>
            Enter the announcement information below
          </p>

        </div>

        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
        >
          <X size={22} />
        </button>

      </header>

      {/* ANNOUNCEMENT FORM */}

      <form onSubmit={handleSubmit}>

        <div className="ws-af-body">

          {/* ERROR MESSAGE */}

          {error && (

            <div
              className="ws-af-error"
              role="alert"
            >
              {error}
            </div>

          )}
          {submissionError && (
            <div className="ws-af-error" role="alert">
              {submissionError}
            </div>
          )}

          {/* ANNOUNCEMENT TITLE */}

          <label>

            Announcement Title *

            <input
              type="text"
              name="title"
              placeholder="Enter announcement title"
              value={formData.title}
              onChange={handleChange}
              maxLength={150}
              required
              autoFocus
            />

          </label>

          {/* CATEGORY AND PRIORITY */}

          <div className="ws-af-grid">

            <label>

              Category *

              <select
                name="category"
                value={formData.category}
                onChange={handleChange}
                required
              >

                {categories.map((category) => (

                  <option
                    key={category}
                    value={category}
                  >
                    {category}
                  </option>

                ))}

              </select>

            </label>

            <label>

              Priority

              <select
                name="priority"
                value={formData.priority}
                onChange={handleChange}
              >

                <option value="Low">
                  Low
                </option>

                <option value="Medium">
                  Medium
                </option>

                <option value="High">
                  High
                </option>

              </select>

            </label>

          </div>

          {/* ANNOUNCEMENT AND EVENT DATES */}

          <div className="ws-af-grid">

            <label>

              Announcement Date *

              <input
                type="date"
                name="announcementDate"
                value={formData.announcementDate}
                max={getToday()}
                onChange={handleChange}
                required
              />

            </label>

            <label>

              Event Date *

              <input
                type="date"
                name="eventDate"
                value={formData.eventDate}
                min={formData.announcementDate}
                onChange={handleChange}
                required
              />

            </label>

          </div>

          {/* DESCRIPTION */}

          <label>

            Description *

            <textarea
              name="description"
              rows={5}
              placeholder="Enter announcement details..."
              value={formData.description}
              onChange={handleChange}
              maxLength={2000}
              required
            />

          </label>

          {/* CHARACTER COUNT */}

          <div className="ws-af-count">

            {formData.description.length}/2000 characters

          </div>

          {/* AUDIENCE INFORMATION */}

          <div className="ws-af-info">

            <Megaphone size={20} />

            <span>
              This announcement is intended for all employees.
            </span>

          </div>

        </div>

        {/* FORM FOOTER */}

        <footer className="ws-af-footer">

          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
          >
            Cancel
          </button>

          <button type="submit" disabled={isSaving}>

            {isSaving ? <span className="ws-af-spinner" /> : <Save size={17} />}

            {isSaving
              ? "Saving..."
              : announcement
              ? "Update Announcement"
              : "Publish Announcement"}

          </button>

        </footer>

      </form>

    </dialog>
  );
}

export default AnnouncementForm;