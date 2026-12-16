
import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  X,
  Save,
  Loader2,
  ChevronDown,
  Search,
  Users,
} from "lucide-react";

import { getProjectMembersAPI } from "../../../api/projectApi";

import "./TaskForm.css";

function TaskForm({
  task,
  employees = [],
  projects = [],
  onClose,
  onSubmit,
}) {
  const ref = useRef(null);
  const dropdownRef = useRef(null);
  const submittingRef = useRef(false);

  // ======================================
  // INITIAL FORM DATA
  // ======================================

  const [data, setData] = useState(() => {
    const existingIds =
      task?.employeeIds ?? task?.employee_ids;

    const primaryId =
      task?.employeeId ?? task?.employee_id;

    const selectedIds =
      Array.isArray(existingIds) &&
      existingIds.length > 0
        ? existingIds
        : primaryId
          ? [primaryId]
          : [];

    return {
      title: task?.title || "",
      description: task?.description || "",
      employeeIds: [
        ...new Set(
          selectedIds
            .map(Number)
            .filter(
              (id) => Number.isInteger(id) && id > 0
            )
        ),
      ],
      projectId: task?.projectId ?? task?.project_id ?? "",
      deadline: task?.deadline || "",
      priority: task?.priority || "Medium",
    };
  });

  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const [dropdownOpen, setDropdownOpen] =
    useState(false);

  const [employeeSearch, setEmployeeSearch] =
    useState("");

  const [projectMemberIds, setProjectMemberIds] =
    useState([]);
  const [projectMembersLoading, setProjectMembersLoading] =
    useState(Boolean(data.projectId));
  const [projectMembersError, setProjectMembersError] =
    useState("");

  // ======================================
  // ACTIVE EMPLOYEES
  // ======================================

  const activeEmployees = employees.filter(
    (employee) =>
      employee.is_active !== false &&
      employee.is_active !== 0 &&
      employee.isActive !== false &&
      employee.isActive !== 0 &&
      String(employee.status || "")
        .toLowerCase() !== "inactive"
  );

  useEffect(() => {
    if (!data.projectId) {
      return undefined;
    }

    const controller = new AbortController();

    getProjectMembersAPI(data.projectId, {
      signal: controller.signal,
    })
      .then((members) => {
        if (!controller.signal.aborted) {
          setProjectMemberIds(
            members.map((member) => Number(member.employee_id))
          );
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setProjectMemberIds([]);
          setProjectMembersError(
            err.message || "Unable to load project members."
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setProjectMembersLoading(false);
        }
      });

    return () => controller.abort();
  }, [data.projectId]);

  const assignableEmployees = data.projectId
    ? activeEmployees.filter((employee) =>
        projectMemberIds.includes(Number(employee.id))
      )
    : activeEmployees;

  // ======================================
  // SEARCH EMPLOYEES
  // ======================================

  const searchText = employeeSearch
    .trim()
    .toLowerCase();

  const filteredEmployees = assignableEmployees.filter(
    (employee) => {
      const name = String(
        employee.name || employee.full_name || ""
      ).toLowerCase();

      const code = String(
        employee.employeeCode ||
        employee.employee_id ||
        employee.id
      ).toLowerCase();

      return (
        name.includes(searchText) ||
        code.includes(searchText)
      );
    }
  );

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
  // CLOSE DROPDOWN OUTSIDE CLICK
  // ======================================

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target)
      ) {
        setDropdownOpen(false);
      }
    };

    document.addEventListener(
      "mousedown",
      handleOutsideClick
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        handleOutsideClick
      );
    };
  }, []);

  // ======================================
  // HANDLE INPUT CHANGES
  // ======================================

  const change = (e) => {
    const { name, value } = e.target;

    setData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
  };

  const changeProject = (e) => {
    const projectId = e.target.value;
    setProjectMemberIds([]);
    setProjectMembersError("");
    setProjectMembersLoading(Boolean(projectId));

    setData((previous) => ({
      ...previous,
      projectId,
      employeeIds: String(projectId) === String(previous.projectId)
        ? previous.employeeIds
        : [],
    }));

    setError("");
  };

  // ======================================
  // SELECT OR UNSELECT EMPLOYEE
  // ======================================

  const toggleEmployee = (employeeId) => {
    if (submittingRef.current) return;

    const id = Number(employeeId);

    setData((previous) => ({
      ...previous,

      employeeIds: previous.employeeIds.includes(id)
        ? previous.employeeIds.filter(
            (selectedId) => selectedId !== id
          )
        : [...previous.employeeIds, id],
    }));

    setError("");
  };

  // ======================================
  // REMOVE SELECTED EMPLOYEE
  // ======================================

  const removeEmployee = (employeeId) => {
    if (submittingRef.current) return;

    setData((previous) => ({
      ...previous,

      employeeIds: previous.employeeIds.filter(
        (id) => id !== Number(employeeId)
      ),
    }));

    setError("");
  };

  // ======================================
  // SELECT ALL ACTIVE EMPLOYEES
  // ======================================

  const selectAllEmployees = () => {
    if (submittingRef.current) return;

    const allIds = assignableEmployees.map(
      (employee) => Number(employee.id)
    );

    setData((previous) => ({
      ...previous,

      employeeIds: [
        ...new Set([
          ...previous.employeeIds,
          ...allIds,
        ]),
      ],
    }));

    setError("");
  };

  // ======================================
  // CLEAR ALL EMPLOYEES
  // ======================================

  const clearAllEmployees = () => {
    if (submittingRef.current) return;

    setData((previous) => ({
      ...previous,
      employeeIds: [],
    }));

    setError("");
  };

  // ======================================
  // CLOSE FORM
  // ======================================

  const handleClose = () => {
    if (!submittingRef.current) {
      onClose();
    }
  };

  // ======================================
  // HANDLE FORM SUBMISSION
  // ======================================

  const submit = async (e) => {
    e.preventDefault();

    if (submittingRef.current) return;

    setError("");

    if (projectMembersLoading || projectMembersError) {
      setError(
        projectMembersLoading
          ? "Wait for project members to finish loading."
          : projectMembersError
      );
      return;
    }

    const title = data.title.trim();
    const description = data.description.trim();

    const employeeIds = [
      ...new Set(data.employeeIds.map(Number)),
    ];

    // VALIDATE TITLE

    if (!title) {
      setError("Enter a task title.");
      return;
    }

    if (title.length > 150) {
      setError(
        "Task title cannot exceed 150 characters."
      );
      return;
    }

    // VALIDATE DESCRIPTION

    if (!description) {
      setError("Enter a task description.");
      return;
    }

    // VALIDATE EMPLOYEES

    if (employeeIds.length === 0) {
      setError(
        "Please select at least one employee."
      );
      return;
    }

    const invalidEmployees = employeeIds.filter(
      (id) =>
        !Number.isInteger(id) ||
        id <= 0 ||
        !assignableEmployees.some(
          (employee) => Number(employee.id) === id
        )
    );

    if (invalidEmployees.length > 0) {
      setError(
        "Please remove inactive or unavailable employees."
      );
      return;
    }

    // VALIDATE DEADLINE

    if (!data.deadline) {
      setError("Please select a deadline.");
      return;
    }

    // VALIDATE PRIORITY

    if (
      !["Low", "Medium", "High"].includes(
        data.priority
      )
    ) {
      setError("Please select a valid priority.");
      return;
    }

    // PRESERVE PRIMARY EMPLOYEE

    const existingPrimaryId = Number(
      task?.employeeId ?? task?.employee_id
    );

    const primaryEmployeeId =
      employeeIds.includes(existingPrimaryId)
        ? existingPrimaryId
        : employeeIds[0];

    // PREPARE API PAYLOAD

    const payload = {
      title,
      description,
      employeeId: primaryEmployeeId,
      employeeIds,
      projectId: data.projectId ? Number(data.projectId) : null,
      deadline: data.deadline,
      priority: data.priority,
    };

    // SAVE TASK

    submittingRef.current = true;

    setSaving(true);
    setDropdownOpen(false);

    try {
      const result = await onSubmit(payload);

      if (typeof result === "string" && result) {
        setError(result);
      }
    } catch (err) {
      setError(
        typeof err === "string"
          ? err
          : err?.message || "Unable to save task."
      );
    } finally {
      submittingRef.current = false;
      setSaving(false);
    }
  };

  // ======================================
  // USER INTERFACE
  // ======================================

  return (
    <dialog
      ref={ref}
      className="ws-tf-dialog"
      aria-labelledby="ws-tf-title"
      onCancel={(e) => {
        e.preventDefault();

        if (dropdownOpen) {
          setDropdownOpen(false);
        } else {
          handleClose();
        }
      }}
    >
      {/* HEADER */}

      <header className="ws-tf-header">
        <div>
          <h2 id="ws-tf-title">
            {task ? "Edit Task" : "Assign New Task"}
          </h2>

          <p>Enter the task information below</p>
        </div>

        <button
          type="button"
          aria-label="Close"
          onClick={handleClose}
          disabled={saving}
        >
          <X size={22} />
        </button>
      </header>

      {/* FORM */}

      <form onSubmit={submit} aria-busy={saving}>
        <div className="ws-tf-body">
          {/* ERROR MESSAGE */}

          {error && (
            <p className="ws-tf-error" role="alert">
              {error}
            </p>
          )}

          {/* TASK TITLE */}

          <label>
            Task Title *

            <input
              type="text"
              name="title"
              value={data.title}
              onChange={change}
              placeholder="Enter task title"
              maxLength={150}
              required
              autoFocus
              disabled={saving}
            />
          </label>

          {/* PROJECT */}

          <label>
            Project (optional)

            <select
              name="projectId"
              value={data.projectId}
              onChange={changeProject}
              disabled={saving}
            >
              <option value="">Standalone task</option>
              {data.projectId &&
                !projects.some(
                  (project) => String(project.id) === String(data.projectId)
                ) && (
                  <option value={data.projectId}>
                    Project #{data.projectId}
                  </option>
                )}
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
          </label>

          {data.projectId && (
            <small className="ws-tf-project-help">
              Changing the project clears the selected employees. Choose employees assigned to the selected project.
            </small>
          )}

          {/* MULTIPLE EMPLOYEE SELECTION */}

          <div
            className="ws-tf-employee-field"
            ref={dropdownRef}
          >
            <label id="ws-tf-employee-label">
              Assign To *
            </label>

            {/* SELECTED EMPLOYEE CHIPS */}

            {data.employeeIds.length > 0 && (
              <div className="ws-tf-selected-employees">
                {data.employeeIds.map((id) => {
                  const employee = employees.find(
                    (item) => Number(item.id) === id
                  );

                  const name =
                    employee?.name ||
                    employee?.full_name ||
                    `Employee #${id}`;

                  return (
                    <span
                      key={id}
                      className="ws-tf-employee-chip"
                    >
                      {name}

                      <button
                        type="button"
                        aria-label={`Remove ${name}`}
                        onClick={() =>
                          removeEmployee(id)
                        }
                        disabled={saving}
                      >
                        <X size={14} />
                      </button>
                    </span>
                  );
                })}
              </div>
            )}

            {/* DROPDOWN BUTTON */}

            <button
              type="button"
              className="ws-tf-employee-trigger"
              aria-expanded={dropdownOpen}
              aria-controls="ws-tf-employee-dropdown"
              aria-labelledby="ws-tf-employee-label ws-tf-employee-value"
              disabled={
                saving ||
                assignableEmployees.length === 0 ||
                projectMembersLoading ||
                Boolean(projectMembersError)
              }
              onClick={() =>
                setDropdownOpen((previous) => !previous)
              }
            >
              <span className="ws-tf-trigger-content">
                <Users size={18} />

                <span id="ws-tf-employee-value">
                  {data.employeeIds.length === 0
                    ? "Select employees"
                    : `${data.employeeIds.length} employee(s) selected`}
                </span>
              </span>

              <ChevronDown
                size={18}
                className={
                  dropdownOpen
                    ? "ws-tf-chevron-open"
                    : ""
                }
              />
            </button>

            {/* EMPLOYEE DROPDOWN */}

            {dropdownOpen && (
              <div
                className="ws-tf-employee-dropdown"
                id="ws-tf-employee-dropdown"
                role="group"
                aria-labelledby="ws-tf-employee-label"
              >
                {/* SEARCH */}

                <div className="ws-tf-employee-search">
                  <Search size={17} />

                  <input
                    type="text"
                    placeholder="Search name or employee ID"
                    aria-label="Search employees"
                    value={employeeSearch}
                    onChange={(e) =>
                      setEmployeeSearch(e.target.value)
                    }
                    disabled={saving}
                  />
                </div>

                {/* SELECT ALL AND CLEAR ALL */}

                <div className="ws-tf-selection-actions">
                  <button
                    type="button"
                    onClick={selectAllEmployees}
                    disabled={saving}
                  >
                    Select All
                  </button>

                  <button
                    type="button"
                    onClick={clearAllEmployees}
                    disabled={saving}
                  >
                    Clear All
                  </button>
                </div>

                {/* EMPLOYEE LIST */}

                <div className="ws-tf-employee-list">
                  {filteredEmployees.length === 0 ? (
                    <p className="ws-tf-no-results">
                      No employees found.
                    </p>
                  ) : (
                    filteredEmployees.map((employee) => {
                      const id = Number(employee.id);

                      const checked =
                        data.employeeIds.includes(id);

                      return (
                        <label
                          key={id}
                          className={`ws-tf-employee-option ${
                            checked
                              ? "ws-tf-employee-selected"
                              : ""
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              toggleEmployee(id)
                            }
                            disabled={saving}
                          />

                          <div className="ws-tf-employee-info">
                            <strong>
                              {employee.name ||
                                employee.full_name}
                            </strong>

                            <span>
                              {employee.employeeCode ||
                                employee.employee_id ||
                                employee.id}

                              {employee.designation
                                ? ` • ${employee.designation}`
                                : ""}
                            </span>
                          </div>
                        </label>
                      );
                    })
                  )}
                </div>

                {/* SELECTED COUNT */}

                <div className="ws-tf-selection-count">
                  {data.employeeIds.length} employee(s)
                  selected
                </div>
              </div>
            )}

            <small className="ws-tf-employee-help">
              You can assign this task to one or
              multiple employees.
            </small>

            {projectMembersLoading && (
              <small role="status">
                Loading project members...
              </small>
            )}

            {projectMembersError && (
              <p className="ws-tf-error" role="alert">
                {projectMembersError}
              </p>
            )}

          </div>

          {/* NO EMPLOYEES MESSAGE */}

          {assignableEmployees.length === 0 &&
            !projectMembersLoading &&
            !projectMembersError && (
            <p className="ws-tf-error">
              {data.projectId
                ? "No active project members are available for assignment."
                : "No active employees available. Check employee data or add an active employee first."}
            </p>
          )}

          {/* DEADLINE AND PRIORITY */}

          <div className="ws-tf-grid">
            <label>
              Deadline *

              <input
                type="date"
                name="deadline"
                value={data.deadline}
                onChange={change}
                required
                disabled={saving}
              />
            </label>

            <label>
              Priority

              <select
                name="priority"
                value={data.priority}
                onChange={change}
                disabled={saving}
              >
                <option value="Low">Low</option>

                <option value="Medium">
                  Medium
                </option>

                <option value="High">High</option>
              </select>
            </label>
          </div>

          {/* DESCRIPTION */}

          <label>
            Description *

            <textarea
              name="description"
              rows={4}
              value={data.description}
              onChange={change}
              placeholder="Enter task description"
              required
              disabled={saving}
            />
          </label>
        </div>

        {/* FOOTER */}

        <footer className="ws-tf-footer">
          <button
            type="button"
            onClick={handleClose}
            disabled={saving}
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={
              saving ||
              assignableEmployees.length === 0 ||
              projectMembersLoading ||
              Boolean(projectMembersError)
            }
          >
            {saving ? (
              <Loader2
                size={17}
                className="ws-tf-spinner"
              />
            ) : (
              <Save size={17} />
            )}

            {saving
              ? "Saving..."
              : task
                ? "Update Task"
                : "Assign Task"}
          </button>
        </footer>
      </form>
    </dialog>
  );
}

export default TaskForm;
