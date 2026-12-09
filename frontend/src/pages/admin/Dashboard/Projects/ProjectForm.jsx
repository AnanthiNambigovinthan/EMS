
import { useState, useEffect, useRef } from "react";

import {
  FolderPlus,
  Pencil,
  X,
  Save,
  Plus,
} from "lucide-react";

import "./ProjectForm.css";

const initialForm = {
  name: "",
  description: "",
  startDate: "",
  endDate: "",
  status: "Pending",
};

function ProjectForm({ project, onClose, onSubmit }) {
  const dialogRef = useRef(null);

  const isEditing = Boolean(project);

  const [formData, setFormData] = useState(() =>
    project
      ? {
          name: project.name,
          description: project.description,
          startDate: project.startDate,
          endDate: project.endDate,
          status: project.status,
        }
      : { ...initialForm }
  );

  const [error, setError] = useState("");

  // Open popup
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

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
  };

  // Validate and submit
  const handleSubmit = (e) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      setError("Project name is required.");
      return;
    }

    if (!formData.description.trim()) {
      setError("Project description is required.");
      return;
    }

    if (!formData.startDate || !formData.endDate) {
      setError("Please select the start and end dates.");
      return;
    }

    if (formData.endDate < formData.startDate) {
      setError("End date cannot be before start date.");
      return;
    }

    onSubmit({
      ...formData,
      name: formData.name.trim(),
      description: formData.description.trim(),
    });
  };

  return (
    <dialog
      ref={dialogRef}
      className="ws-project-form-dialog"
      aria-labelledby="ws-project-form-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      {/* Header */}

      <div className="ws-pf-header">

        <div className="ws-pf-header-content">

          <div className="ws-pf-header-icon">
            {isEditing ? (
              <Pencil size={25} />
            ) : (
              <FolderPlus size={25} />
            )}
          </div>

          <div>
            <h2 id="ws-project-form-title">
              {isEditing
                ? "Edit Project"
                : "Add New Project"}
            </h2>

            <p>
              {isEditing
                ? "Update existing project information"
                : "Enter the project information below"}
            </p>
          </div>

        </div>

        <button
          type="button"
          className="ws-pf-close"
          aria-label="Close project form"
          onClick={onClose}
        >
          <X size={23} />
        </button>

      </div>

      {/* Project Form */}

      <form onSubmit={handleSubmit}>

        <div className="ws-pf-body">

          {error && (
            <div className="ws-pf-error" role="alert">
              {error}
            </div>
          )}

          <div className="ws-pf-section-heading">
            <h3>Project Information</h3>
            <p>Provide the basic details of the project.</p>
          </div>

          <div className="ws-pf-grid">

            {/* Project Name */}

            <div className="ws-pf-field ws-pf-full">
              <label htmlFor="project-name">
                Project Name <span>*</span>
              </label>

              <input
                id="project-name"
                type="text"
                name="name"
                placeholder="Enter project name"
                value={formData.name}
                onChange={handleChange}
                maxLength={100}
                required
                autoFocus
              />
            </div>

            {/* Start Date */}

            <div className="ws-pf-field">
              <label htmlFor="project-start-date">
                Start Date <span>*</span>
              </label>

              <input
                id="project-start-date"
                type="date"
                name="startDate"
                value={formData.startDate}
                onChange={handleChange}
                required
              />
            </div>

            {/* End Date */}

            <div className="ws-pf-field">
              <label htmlFor="project-end-date">
                End Date <span>*</span>
              </label>

              <input
                id="project-end-date"
                type="date"
                name="endDate"
                min={formData.startDate || undefined}
                value={formData.endDate}
                onChange={handleChange}
                required
              />
            </div>

            {/* Project Status */}

            <div className="ws-pf-field ws-pf-full">
              <label htmlFor="project-status">
                Project Status <span>*</span>
              </label>

              <select
                id="project-status"
                name="status"
                value={formData.status}
                onChange={handleChange}
                required
              >
                <option value="Pending">
                  Pending
                </option>

                <option value="In Progress">
                  In Progress
                </option>

                <option value="Completed">
                  Completed
                </option>
              </select>
            </div>

            {/* Description */}

            <div className="ws-pf-field ws-pf-full">

              <label htmlFor="project-description">
                Project Description <span>*</span>
              </label>

              <textarea
                id="project-description"
                name="description"
                placeholder="Enter project description..."
                value={formData.description}
                onChange={handleChange}
                rows={4}
                maxLength={500}
                required
              />

              <small className="ws-pf-character-count">
                {formData.description.length}/500 characters
              </small>

            </div>

          </div>

        </div>

        {/* Footer */}

        <div className="ws-pf-footer">

          <button
            type="button"
            className="ws-pf-cancel"
            onClick={onClose}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="ws-pf-submit"
          >
            {isEditing ? (
              <Save size={18} />
            ) : (
              <Plus size={18} />
            )}

            {isEditing
              ? "Update Project"
              : "Add Project"}
          </button>

        </div>

      </form>
    </dialog>
  );
}

export default ProjectForm;
