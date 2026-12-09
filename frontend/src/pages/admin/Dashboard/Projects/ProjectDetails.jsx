
import { useEffect, useRef } from "react";

import {
  FolderKanban,
  CalendarDays,
  FileText,
  Clock,
  X,
} from "lucide-react";

import "./ProjectDetails.css";

function ProjectDetails({ project, onClose }) {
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

  const formatDate = (date) => {
    if (!date) return "Not specified";

    return new Date(
      `${date}T00:00:00`
    ).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  const statusClass = project.status
    .toLowerCase()
    .replace(/\s+/g, "-");

  const duration =
    project.startDate && project.endDate
      ? Math.round(
          (Date.parse(project.endDate) -
            Date.parse(project.startDate)) /
            86400000
        ) + 1
      : null;

  return (
    <dialog
      ref={dialogRef}
      className="ws-pd-dialog"
      aria-labelledby="ws-pd-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      {/* Header */}

      <div className="ws-pd-header">
        <div>
          <h2 id="ws-pd-title">Project Details</h2>
          <p>View complete project information</p>
        </div>

        <button
          type="button"
          className="ws-pd-close"
          aria-label="Close project details"
          onClick={onClose}
        >
          <X size={23} />
        </button>
      </div>

      {/* Body */}

      <div className="ws-pd-body">

        {/* Project Overview */}

        <div className="ws-pd-banner">
          <div className="ws-pd-avatar">
            <FolderKanban size={32} />
          </div>

          <div className="ws-pd-project-name">
            <h3>{project.name}</h3>

            <span className={`ws-pd-status ${statusClass}`}>
              {project.status}
            </span>
          </div>
        </div>

        <h3 className="ws-pd-section-title">
          Project Information
        </h3>

        <div className="ws-pd-grid">

          {/* Start Date */}

          <div className="ws-pd-info">
            <div className="ws-pd-info-label">
              <CalendarDays size={17} />
              Start Date
            </div>

            <p>{formatDate(project.startDate)}</p>
          </div>

          {/* End Date */}

          <div className="ws-pd-info">
            <div className="ws-pd-info-label">
              <CalendarDays size={17} />
              End Date
            </div>

            <p>{formatDate(project.endDate)}</p>
          </div>

          {/* Duration */}

          <div className="ws-pd-info">
            <div className="ws-pd-info-label">
              <Clock size={17} />
              Planned Duration
            </div>

            <p>
              {duration !== null &&
              Number.isFinite(duration) &&
              duration > 0
                ? `${duration} Days`
                : "Not specified"}
            </p>
          </div>

          {/* Status */}

          <div className="ws-pd-info">
            <div className="ws-pd-info-label">
              <FolderKanban size={17} />
              Project Status
            </div>

            <p>{project.status}</p>
          </div>

        </div>

        {/* Description */}

        <div className="ws-pd-description">
          <div className="ws-pd-info-label">
            <FileText size={18} />
            Project Description
          </div>

          <p>
            {project.description || "No description available."}
          </p>
        </div>

      </div>

      {/* Footer */}

      <div className="ws-pd-footer">
        <button
          type="button"
          className="ws-pd-close-btn"
          onClick={onClose}
        >
          Close
        </button>
      </div>

    </dialog>
  );
}

export default ProjectDetails;
