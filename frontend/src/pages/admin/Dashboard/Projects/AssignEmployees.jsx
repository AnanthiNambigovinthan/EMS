
import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";

import {
  X,
  Search,
  Users,
  UserPlus,
  Loader2,
  AlertCircle,
  RefreshCw,
  UserRound,
} from "lucide-react";

import {
  fetchAvailableEmployees,
  assignEmployees,
  clearAssignmentError,
} from "../../../../redux/features/projects/projectSlice";

import "./AssignEmployees.css";

function AssignEmployees({ project, onClose }) {
  const dispatch = useDispatch();

  const dialogRef = useRef(null);
  const submittingRef = useRef(false);

  const {
    availableEmployees = [],
    employeesLoading,
    employeesError,
    projectMembers = [],
    selectedProjectId,
    membersLoading,
    membersError,
    assignmentSaving,
    assignmentError,
  } = useSelector((state) => state.projects);

  const [search, setSearch] = useState("");
  const [selectedEmployees, setSelectedEmployees] =
    useState([]);
  const [localError, setLocalError] = useState("");

  // Load available employees
  useEffect(() => {
    dispatch(clearAssignmentError());
    dispatch(fetchAvailableEmployees());
  }, [dispatch]);

  // Open modal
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

  // Check whether project members are loaded
  const membersReady =
    Number(selectedProjectId) === Number(project.id) &&
    !membersLoading &&
    !membersError;

  // Hide already assigned employees
  const assignedEmployeeIds = new Set(
    projectMembers.map((member) =>
      Number(member.employee_id)
    )
  );

  const unassignedEmployees = membersReady
    ? availableEmployees.filter(
        (employee) =>
          !assignedEmployeeIds.has(Number(employee.id))
      )
    : [];

  // Search employees
  const searchValue = search.trim().toLowerCase();

  const filteredEmployees = unassignedEmployees.filter(
    (employee) =>
      [
        employee.full_name,
        employee.employee_id,
        employee.designation,
      ].some((value) =>
        String(value || "")
          .toLowerCase()
          .includes(searchValue)
      )
  );

  const eligibleIds = new Set(
    unassignedEmployees.map((employee) =>
      Number(employee.id)
    )
  );

  const validSelectedEmployees = selectedEmployees.filter(
    (id) => eligibleIds.has(id)
  );

  // Select individual employee
  const handleSelectEmployee = (employeeId) => {
    if (assignmentSaving || submittingRef.current) {
      return;
    }

    const id = Number(employeeId);

    setSelectedEmployees((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );

    setLocalError("");
    dispatch(clearAssignmentError());
  };

  // Select all filtered employees
  const allSelected =
    filteredEmployees.length > 0 &&
    filteredEmployees.every((employee) =>
      selectedEmployees.includes(Number(employee.id))
    );

  const handleSelectAll = () => {
    if (assignmentSaving || submittingRef.current) {
      return;
    }

    const filteredIds = filteredEmployees.map(
      (employee) => Number(employee.id)
    );

    setSelectedEmployees((previous) => {
      if (allSelected) {
        return previous.filter(
          (id) => !filteredIds.includes(id)
        );
      }

      return [...new Set([...previous, ...filteredIds])];
    });

    setLocalError("");
    dispatch(clearAssignmentError());
  };

  // Employee avatar initials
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

  // Close modal
  const handleClose = () => {
    if (assignmentSaving || submittingRef.current) {
      return;
    }

    dispatch(clearAssignmentError());
    onClose();
  };

  // Assign selected employees
  const handleAssign = async (event) => {
    event.preventDefault();

    if (assignmentSaving || submittingRef.current) {
      return;
    }

    setLocalError("");
    dispatch(clearAssignmentError());

    if (!membersReady || employeesLoading || employeesError) {
      setLocalError(
        "Employee information is not ready. Please try again."
      );
      return;
    }

    if (validSelectedEmployees.length === 0) {
      setLocalError("Please select at least one employee.");
      return;
    }

    submittingRef.current = true;

    try {
      await dispatch(
        assignEmployees({
          projectId: project.id,
          employeeIds: validSelectedEmployees,
        })
      ).unwrap();

      setSelectedEmployees([]);
      onClose();
    } catch (error) {
      setLocalError(
        typeof error === "string"
          ? error
          : error?.message || "Unable to assign employees."
      );
    } finally {
      submittingRef.current = false;
    }
  };

  // Retry loading employees
  const handleRetry = () => {
    setSelectedEmployees([]);
    setLocalError("");
    dispatch(fetchAvailableEmployees());
  };

  const isLoading = employeesLoading || membersLoading;
  const errorMessage = localError || assignmentError;

  return (
    <dialog
      ref={dialogRef}
      className="ws-ae-dialog"
      aria-labelledby="ws-ae-title"
      aria-busy={assignmentSaving || isLoading}
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
    >
      {/* Header */}

      <div className="ws-ae-header">
        <div className="ws-ae-header-content">
          <div className="ws-ae-header-icon">
            <UserPlus size={24} />
          </div>

          <div>
            <h2 id="ws-ae-title">Assign Employees</h2>
            <p>{project.name}</p>
          </div>
        </div>

        <button
          type="button"
          className="ws-ae-close"
          onClick={handleClose}
          disabled={assignmentSaving}
          aria-label="Close assign employees"
        >
          <X size={22} />
        </button>
      </div>

      <form onSubmit={handleAssign}>
        <div className="ws-ae-body">
          <p className="ws-ae-description">
            Select one or more employees to assign to
            this project.
          </p>

          {/* Error message */}

          {errorMessage && (
            <div className="ws-ae-error" role="alert">
              <AlertCircle size={18} />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Search */}

          <div className="ws-ae-search">
            <Search size={19} />

            <input
              type="text"
              value={search}
              placeholder="Search name, ID or designation..."
              aria-label="Search employees"
              onChange={(event) =>
                setSearch(event.target.value)
              }
              disabled={assignmentSaving || isLoading}
            />

            {search && (
              <button
                type="button"
                className="ws-ae-search-clear"
                onClick={() => setSearch("")}
                disabled={assignmentSaving}
                aria-label="Clear search"
              >
                <X size={16} />
              </button>
            )}
          </div>

          {/* Employee count */}

          <div className="ws-ae-summary">
            <div className="ws-ae-available-count">
              <Users size={17} />

              <span>
                {unassignedEmployees.length} Available
              </span>
            </div>

            <span className="ws-ae-selected-count">
              {validSelectedEmployees.length} Selected
            </span>
          </div>

          {/* Loading and employee list */}

          {isLoading ? (
            <div className="ws-ae-loading" role="status">
              <Loader2
                size={28}
                className="ws-ae-spinner"
              />

              <p>Loading employees...</p>
            </div>
          ) : employeesError ? (
            <div className="ws-ae-load-error">
              <AlertCircle size={28} />

              <p role="alert">{employeesError}</p>

              <button
                type="button"
                className="ws-ae-retry"
                onClick={handleRetry}
                disabled={assignmentSaving}
              >
                <RefreshCw size={16} />
                Try Again
              </button>
            </div>
          ) : !membersReady ? (
            <div className="ws-ae-load-error">
              <AlertCircle size={28} />

              <p role="alert">
                {membersError ||
                  "Project members could not be verified."}
              </p>

              <p>
                Close this window and reload project
                members before assigning employees.
              </p>
            </div>
          ) : unassignedEmployees.length === 0 ? (
            <div className="ws-ae-empty">
              <Users size={36} />

              <h3>No Available Employees</h3>

              <p>
                All active employees may already be
                assigned to this project.
              </p>
            </div>
          ) : (
            <>
              {/* Select all */}

              <div className="ws-ae-select-all">
                <label>
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={handleSelectAll}
                    disabled={
                      assignmentSaving ||
                      filteredEmployees.length === 0
                    }
                  />

                  <span>Select All Results</span>
                </label>

                <span>
                  {filteredEmployees.length} employees
                </span>
              </div>

              {/* Employee cards */}

              <div className="ws-ae-list">
                {filteredEmployees.length === 0 ? (
                  <div className="ws-ae-empty">
                    <Search size={32} />
                    <h3>No Employees Found</h3>
                    <p>Try a different search.</p>
                  </div>
                ) : (
                  filteredEmployees.map((employee) => {
                    const isSelected =
                      selectedEmployees.includes(
                        Number(employee.id)
                      );

                    return (
                      <label
                        key={employee.id}
                        className={`ws-ae-employee ${
                          isSelected ? "selected" : ""
                        }`}
                      >
                        <div className="ws-ae-avatar">
                          {getInitials(employee.full_name)}
                        </div>

                        <div className="ws-ae-employee-info">
                          <h4>{employee.full_name}</h4>

                          <div className="ws-ae-employee-meta">
                            <span>
                              {employee.employee_id}
                            </span>

                            <span className="ws-ae-dot">
                              •
                            </span>

                            <span>
                              {employee.designation ||
                                "Not specified"}
                            </span>
                          </div>
                        </div>

                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() =>
                            handleSelectEmployee(employee.id)
                          }
                          disabled={assignmentSaving}
                          aria-label={`Select ${employee.full_name}`}
                        />
                      </label>
                    );
                  })
                )}
              </div>
            </>
          )}

          {/* Selected employee information */}

          {validSelectedEmployees.length > 0 && (
            <div className="ws-ae-selection-info">
              <UserRound size={18} />

              <span>
                {validSelectedEmployees.length} employee(s)
                selected for this project.
              </span>

              <button
                type="button"
                onClick={() => setSelectedEmployees([])}
                disabled={assignmentSaving}
              >
                Clear
              </button>
            </div>
          )}
        </div>

        {/* Footer */}

        <div className="ws-ae-footer">
          <button
            type="button"
            className="ws-ae-cancel"
            onClick={handleClose}
            disabled={assignmentSaving}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="ws-ae-submit"
            disabled={
              assignmentSaving ||
              isLoading ||
              Boolean(employeesError) ||
              !membersReady ||
              validSelectedEmployees.length === 0
            }
          >
            {assignmentSaving ? (
              <>
                <Loader2
                  size={18}
                  className="ws-ae-spinner"
                />
                Assigning...
              </>
            ) : (
              <>
                <UserPlus size={18} />
                Assign ({validSelectedEmployees.length})
              </>
            )}
          </button>
        </div>
      </form>
    </dialog>
  );
}

export default AssignEmployees;
