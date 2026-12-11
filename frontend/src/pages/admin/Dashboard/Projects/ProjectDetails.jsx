
import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";

import {
  FolderKanban,
  CalendarDays,
  FileText,
  Clock,
  X,
  Users,
  UserPlus,
  Trash2,
  Loader2,
  AlertCircle,
  RefreshCw,
} from "lucide-react";

import {
  fetchProjectMembers,
  removeProjectMember,
  clearProjectMembers,
  clearAssignmentError,
} from "../../../../redux/features/projects/projectSlice";

import AssignEmployees from "./AssignEmployees";

import "./ProjectDetails.css";

function ProjectDetails({ project, onClose }) {
  const dispatch = useDispatch();

  const dialogRef = useRef(null);
  const removingRef = useRef(false);

  const [showAssignModal, setShowAssignModal] =
    useState(false);

  const [removingId, setRemovingId] = useState(null);
  const [localError, setLocalError] = useState("");

  // Redux state
  const {
    projectMembers = [],
    selectedProjectId,
    membersLoading,
    membersError,
    assignmentSaving,
    assignmentError,
  } = useSelector((state) => state.projects);

  // Load project members
  useEffect(() => {
    dispatch(clearAssignmentError());
    dispatch(fetchProjectMembers(project.id));

    return () => {
      dispatch(clearProjectMembers());
      dispatch(clearAssignmentError());
    };
  }, [dispatch, project.id]);

  // Open project details modal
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

  // Format project dates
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

  // Format employee assignment date
  const formatDateTime = (date) => {
    if (!date) return "Not specified";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Not specified";
    }

    return parsedDate.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Project status class
  const statusClass = (project.status || "")
    .toLowerCase()
    .replace(/\s+/g, "-");

  // Calculate project duration
  const duration =
    project.startDate && project.endDate
      ? Math.round(
          (Date.parse(project.endDate) -
            Date.parse(project.startDate)) /
            86400000
        ) + 1
      : null;

  // Verify members belong to the current project
  const isCurrentProject =
    Number(selectedProjectId) === Number(project.id);

  const currentMembers = isCurrentProject
    ? projectMembers.filter(
        (member) =>
          Number(member.project_id) === Number(project.id)
      )
    : [];

  const membersReady =
    isCurrentProject &&
    !membersLoading &&
    !membersError;

  // Employee initials
  const getInitials = (name) => {
    return (
      (name || "")
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((word) => word[0].toUpperCase())
        .join("") || "E"
    );
  };

  // Open assignment modal
  const handleOpenAssign = () => {
    if (!membersReady || assignmentSaving) {
      return;
    }

    setLocalError("");
    dispatch(clearAssignmentError());
    setShowAssignModal(true);
  };

  // Close assignment modal
  const handleCloseAssign = () => {
    setShowAssignModal(false);
  };

  // Close project details
  const handleClose = () => {
    if (
      assignmentSaving ||
      removingRef.current ||
      showAssignModal
    ) {
      return;
    }

    onClose();
  };

  // Retry loading project members
  const handleRetry = () => {
    setLocalError("");
    dispatch(clearAssignmentError());
    dispatch(fetchProjectMembers(project.id));
  };

  // Remove employee from project
  const handleRemoveEmployee = async (member) => {
    if (
      assignmentSaving ||
      removingRef.current ||
      !membersReady
    ) {
      return;
    }

    const confirmed = window.confirm(
      `Remove ${member.full_name} from this project?\n\n` +
      "Make sure no active tasks depend on this assignment. " +
      "This will not delete the employee account."
    );

    if (!confirmed) return;

    removingRef.current = true;

    setRemovingId(member.employee_id);
    setLocalError("");
    dispatch(clearAssignmentError());

    try {
      await dispatch(
        removeProjectMember({
          projectId: project.id,
          employeeId: member.employee_id,
        })
      ).unwrap();
    } catch (error) {
      setLocalError(
        typeof error === "string"
          ? error
          : error?.message ||
              "Unable to remove employee."
      );
    } finally {
      setRemovingId(null);
      removingRef.current = false;
    }
  };

  const errorMessage = localError || assignmentError;

  return (
    <>
      <dialog
        ref={dialogRef}
        className="ws-pd-dialog"
        aria-labelledby="ws-pd-title"
        aria-busy={assignmentSaving || membersLoading}
        onCancel={(e) => {
          e.preventDefault();
          handleClose();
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
            onClick={handleClose}
            disabled={assignmentSaving}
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

              <span
                className={`ws-pd-status ${statusClass}`}
              >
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

          {/* Project Description */}

          <div className="ws-pd-description">
            <div className="ws-pd-info-label">
              <FileText size={18} />
              Project Description
            </div>

            <p>
              {project.description ||
                "No description available."}
            </p>
          </div>

          {/* ==================================
              ASSIGNED EMPLOYEES SECTION
          ================================== */}

          <section className="ws-pd-members">
            {/* Section Header */}

            <div className="ws-pd-members-header">
              <div className="ws-pd-members-heading">
                <div className="ws-pd-members-icon">
                  <Users size={21} />
                </div>

                <div>
                  <h3>Assigned Employees</h3>

                  <p>
                    {membersReady
                      ? `${currentMembers.length} employee(s) assigned`
                      : "Manage project team members"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                className="ws-pd-assign-btn"
                onClick={handleOpenAssign}
                disabled={
                  !membersReady || assignmentSaving
                }
              >
                <UserPlus size={17} />
                Assign Employees
              </button>
            </div>

            {/* Assignment Error */}

            {errorMessage && !showAssignModal && (
              <div
                className="ws-pd-members-error"
                role="alert"
              >
                <AlertCircle size={18} />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Loading State */}

            {membersLoading || !isCurrentProject ? (
              <div
                className="ws-pd-members-loading"
                role="status"
              >
                <Loader2
                  size={28}
                  className="ws-pd-spinner"
                />

                <p>Loading assigned employees...</p>
              </div>
            ) : membersError ? (
              /* Loading Error */

              <div className="ws-pd-members-load-error">
                <AlertCircle size={28} />

                <p role="alert">{membersError}</p>

                <button
                  type="button"
                  className="ws-pd-retry-btn"
                  onClick={handleRetry}
                  disabled={assignmentSaving}
                >
                  <RefreshCw size={16} />
                  Try Again
                </button>
              </div>
            ) : currentMembers.length === 0 ? (
              /* Empty State */

              <div className="ws-pd-members-empty">
                <Users size={36} />

                <h4>No Employees Assigned</h4>

                <p>
                  Assign employees to start building
                  your project team.
                </p>

                <button
                  type="button"
                  className="ws-pd-empty-assign"
                  onClick={handleOpenAssign}
                  disabled={assignmentSaving}
                >
                  <UserPlus size={17} />
                  Assign First Employee
                </button>
              </div>
            ) : (
              /* Assigned Employee List */

              <div className="ws-pd-members-list">
                {currentMembers.map((member) => (
                  <div
                    className="ws-pd-member-card"
                    key={member.id}
                  >
                    <div className="ws-pd-member-avatar">
                      {getInitials(member.full_name)}
                    </div>

                    <div className="ws-pd-member-info">
                      <h4>{member.full_name}</h4>

                      <div className="ws-pd-member-meta">
                        <span>{member.employee_code}</span>

                        <span>•</span>

                        <span>
                          {member.designation ||
                            "Not specified"}
                        </span>
                      </div>

                      <div className="ws-pd-member-date">
                        <CalendarDays size={13} />

                        Assigned:{" "}
                        {formatDateTime(member.assigned_at)}
                      </div>
                    </div>

                    {/* Remove Employee Button */}

                    <button
                      type="button"
                      className="ws-pd-remove-btn"
                      title="Remove employee from project"
                      aria-label={`Remove ${member.full_name} from project`}
                      disabled={assignmentSaving}
                      onClick={() =>
                        handleRemoveEmployee(member)
                      }
                    >
                      {removingId === member.employee_id ? (
                        <Loader2
                          size={18}
                          className="ws-pd-spinner"
                        />
                      ) : (
                        <Trash2 size={18} />
                      )}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Footer */}

        <div className="ws-pd-footer">
          <button
            type="button"
            className="ws-pd-close-btn"
            onClick={handleClose}
            disabled={assignmentSaving}
          >
            Close
          </button>
        </div>
      </dialog>

      {/* Assign Employees Modal */}

      {showAssignModal && (
        <AssignEmployees
          project={project}
          onClose={handleCloseAssign}
        />
      )}
    </>
  );
}

export default ProjectDetails;
