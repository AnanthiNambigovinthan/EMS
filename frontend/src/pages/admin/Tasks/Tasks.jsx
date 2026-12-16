import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";

import {
  ClipboardList,
  Plus,
  Clock,
  CircleCheck,
  Loader,
  Search,
  Eye,
  Pencil,
  Trash2,
} from "lucide-react";

import {
  fetchTasks,
  updateTaskStatus,
  addTask,
  updateTask,
  deleteTask,
} from "../../../redux/features/Task/taskSlice";
import { fetchProjects } from "../../../redux/features/projects/projectSlice";

import TaskForm from "./TaskForm";
import TaskDetails from "./TaskDetails";
import DeleteTask from "./DeleteTask";

import "./Tasks.css";

const statuses = [
  "Pending",
  "In Progress",
  "Completed",
];

const priorities = [
  "Low",
  "Medium",
  "High",
];

// ======================================
// LOAD ACTIVE EMPLOYEES FROM API
// ======================================

async function loadEmployees(signal) {
  const token = localStorage.getItem("access_token");
  if (!token) throw new Error("Please login again.");
  const response = await fetch("http://127.0.0.1:8000/admin/employees", {
    signal,
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) throw new Error(response.status === 401 ? "Session expired. Please login again." : "Unable to load employees");
  const data = await response.json();
  return data.map((employee) => ({
    id: employee.id,
    name: employee.full_name,
    employeeCode: employee.employee_id,
    designation: employee.designation,
    department: employee.department_name,
    isActive: employee.is_active === true,
  }));
}

// ======================================
// FORMAT DATE
// ======================================

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(`${value}T00:00:00`);

  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
}

// ======================================
// CHECK OVERDUE TASK
// ======================================

function isOverdue(task) {
  const now = new Date();

  const year = now.getFullYear();

  const month = String(
    now.getMonth() + 1
  ).padStart(2, "0");

  const day = String(
    now.getDate()
  ).padStart(2, "0");

  const today = `${year}-${month}-${day}`;

  return (
    task.status !== "Completed" &&
    Boolean(task.deadline) &&
    task.deadline < today
  );
}

function taskEmployeeIds(task) {
  const assignedIds = task.employeeIds ?? task.employee_ids;
  const ids = Array.isArray(assignedIds)
    ? assignedIds.map(Number).filter((id) => Number.isInteger(id) && id > 0)
    : [];
  const primaryId = Number(task.employeeId ?? task.employee_id);

  return ids.length > 0
    ? [...new Set(ids)]
    : Number.isInteger(primaryId) && primaryId > 0
      ? [primaryId]
      : [];
}

const slug = (value) =>
  String(value || "")
    .toLowerCase()
    .replace(/\s+/g, "-");

// ======================================
// MAIN COMPONENT
// ======================================

function Tasks() {
  const dispatch = useDispatch();

  const { tasks, loading, saving, error } = useSelector(
    (state) => state.tasks
  );
  const {
    projects,
    loading: projectsLoading,
    error: projectsError,
  } = useSelector((state) => state.projects);

  const [employees, setEmployees] =
    useState([]);
  const [employeeLoading, setEmployeeLoading] = useState(true);
  const [employeeError, setEmployeeError] = useState(null);

  const [search, setSearch] = useState("");
  const [employeeFilter, setEmployeeFilter] = useState("");

  const [statusFilter, setStatusFilter] =
    useState("");

  const [priorityFilter, setPriorityFilter] =
    useState("");

  const [showForm, setShowForm] =
    useState(false);

  const [editingTask, setEditingTask] =
    useState(null);

  const [selectedTask, setSelectedTask] =
    useState(null);

  const [deleteItem, setDeleteItem] =
    useState(null);

  // ======================================
  // REFRESH EMPLOYEE DATA
  // ======================================

  useEffect(() => {
    dispatch(fetchTasks());
    dispatch(fetchProjects());
    const controller = new AbortController();
    loadEmployees(controller.signal)
      .then((data) => { if (!controller.signal.aborted) setEmployees(data); })
      .catch((err) => {
        if (!controller.signal.aborted) setEmployeeError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setEmployeeLoading(false);
      });
    return () => controller.abort();
  }, [dispatch]);

  const activeEmployees = employees.filter((employee) => employee.isActive);
  const assignedEmployees = (task) =>
    taskEmployeeIds(task).map((id) =>
      employees.find((employee) => Number(employee.id) === id)
    );
  const employeeNames = (task) => {
    const ids = taskEmployeeIds(task);
    const assigned = assignedEmployees(task);

    return ids.map((id, index) =>
      assigned[index]?.name ||
      (ids.length === 1 ? task.employeeName : null) ||
      `Employee #${id}`
    );
  };
  const employeeName = (task) => employeeNames(task).join(", ");
  const employeeCode = (task) =>
    assignedEmployees(task)
      .map((employee) => employee?.employeeCode)
      .filter(Boolean)
      .join(", ");
  const projectName = (task) => {
    const projectId = task.projectId ?? task.project_id;
    return projects.find(
      (project) => Number(project.id) === Number(projectId)
    )?.name || (projectId ? `Project #${projectId}` : "Standalone");
  };
  const formEmployees = editingTask
    ? employees.filter(
        (employee) =>
          employee.isActive ||
          taskEmployeeIds(editingTask).includes(Number(employee.id))
      )
    : activeEmployees;

  // ======================================
  // STATISTICS
  // ======================================

  const stats = [
    {
      title: "Total Tasks",
      value: tasks.length,
      icon: ClipboardList,
      color: "teal",
    },
    {
      title: "In Progress",
      value: tasks.filter(
        (task) => task.status === "In Progress"
      ).length,
      icon: Loader,
      color: "blue",
    },
    {
      title: "Completed",
      value: tasks.filter(
        (task) => task.status === "Completed"
      ).length,
      icon: CircleCheck,
      color: "green",
    },
    {
      title: "Pending",
      value: tasks.filter(
        (task) => task.status === "Pending"
      ).length,
      icon: Clock,
      color: "orange",
    },
  ];

  // ======================================
  // SEARCH AND FILTER
  // ======================================

  const filtered = tasks.filter((task) => {
    const searchValue = search
      .trim()
      .toLowerCase();

    const matchesSearch =
      `${task.title} ${task.description || ""} ${employeeName(task)} ${employeeCode(task)} ${projectName(task)}`
        .toLowerCase()
        .includes(searchValue);

    const matchesStatus =
      !statusFilter ||
      task.status === statusFilter;

    const matchesPriority =
      !priorityFilter ||
      task.priority === priorityFilter;

    return (
      matchesSearch &&
      matchesStatus &&
      matchesPriority &&
      (!employeeFilter ||
        taskEmployeeIds(task).some((id) => String(id) === employeeFilter))
    );
  });

  // ======================================
  // OPEN ADD OR EDIT FORM
  // ======================================

  const openForm = (task = null) => {
    setEditingTask(task);
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingTask(null);
  };

  // ======================================
  // ADD AND UPDATE TASK
  // ======================================

  const saveTask = async (data) => {
    if (saving) return "Please wait for the current request.";
    const employeeIds = [...new Set((data.employeeIds || []).map(Number))];
    if (employeeIds.length === 0) return "Please select at least one employee.";
    const invalidEmployee = employeeIds.find(
      (id) => !employees.some(
        (employee) => Number(employee.id) === id && employee.isActive
      )
    );
    if (invalidEmployee) return "Please select only active employees.";
    const employeeId = employeeIds.includes(Number(data.employeeId))
      ? Number(data.employeeId)
      : employeeIds[0];

    const payload = {
      title: data.title.trim(),
      description: data.description.trim(),
      employeeId,
      employeeIds,
      projectId: data.projectId ? Number(data.projectId) : null,
      deadline: data.deadline,
      priority: data.priority,
    };

    try {
      if (editingTask) {
        const current = tasks.find((task) => task.id === editingTask.id);
        if (!current) return "This task no longer exists.";
        await dispatch(updateTask({
          ...payload, id: current.id, status: current.status,
        })).unwrap();
      } else {
        await dispatch(addTask(payload)).unwrap();
      }
      closeForm();
      return null;
    } catch (err) {
      return typeof err === "string" ? err : err.message || "Unable to save task";
    }
  };

  const handleDelete = async () => {
    if (!deleteItem || saving) return;
    try {
      await dispatch(deleteTask(deleteItem.id)).unwrap();
      setDeleteItem(null);
    } catch (err) {
      window.alert(typeof err === "string" ? err : err.message || "Unable to delete task");
    }
  };

  const handleStatusChange = async (task, status) => {
    if (saving || task.status === status) return;
    try {
      await dispatch(updateTaskStatus({ id: task.id, status })).unwrap();
    } catch (err) {
      window.alert(typeof err === "string" ? err : err.message || "Unable to update status");
    }
  };

  return (
    <div className="ws-tasks">

      {/* PAGE HEADER */}

      <div className="ws-task-heading">
        <div>
          <h1>Task Management</h1>

          <p>
            Assign, manage and track employee tasks
          </p>
        </div>

        <button
          className="ws-task-add"
          disabled={loading || saving || employeeLoading || !!employeeError || projectsLoading}
          onClick={() => openForm()}
        >
          <Plus size={19} />
          Add Task
        </button>
      </div>

      {loading && <p role="status">Loading tasks...</p>}
      {saving && <p role="status">Saving changes...</p>}
      {error && <p role="alert">{error}</p>}
      {employeeLoading && <p role="status">Loading employees...</p>}
      {employeeError && <p role="alert">{employeeError}</p>}
      {projectsError && <p role="alert">{projectsError}</p>}

      {/* STATISTICS CARDS */}

      <div className="ws-task-stats">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              className={`ws-task-stat ${stat.color}`}
              key={stat.title}
            >
              <div className="ws-task-stat-icon">
                <Icon size={25} />
              </div>

              <div>
                <p>{stat.title}</p>
                <h2>{stat.value}</h2>
              </div>
            </div>
          );
        })}
      </div>

      {/* TASK TABLE CARD */}

      <div className="ws-task-card">

        <div className="ws-task-card-heading">

          <div>
            <h2>All Tasks</h2>
            <p>View and manage assigned tasks</p>
          </div>

          {/* SEARCH AND FILTERS */}

          <div className="ws-task-filters">

            <div className="ws-task-search">
              <Search size={18} />

              <input
                type="text"
                aria-label="Search tasks"
                placeholder="Search tasks or employees..."
                value={search}
                onChange={(e) =>
                  setSearch(e.target.value)
                }
              />
            </div>

            <select
              aria-label="Filter status"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value)
              }
            >
              <option value="">
                All Status
              </option>

              {statuses.map((status) => (
                <option
                  key={status}
                  value={status}
                >
                  {status}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter priority"
              value={priorityFilter}
              onChange={(e) =>
                setPriorityFilter(e.target.value)
              }
            >
              <option value="">
                All Priority
              </option>

              {priorities.map((priority) => (
                <option
                  key={priority}
                  value={priority}
                >
                  {priority}
                </option>
              ))}
            </select>

            <select aria-label="Filter employee" value={employeeFilter}
              onChange={(e) => setEmployeeFilter(e.target.value)}>
              <option value="">All Employees</option>
              {employees.map((employee) => (
                <option key={employee.id} value={String(employee.id)}>
                  {employee.name} ({employee.employeeCode}){employee.isActive ? "" : " — Inactive"}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* TABLE */}

        <div className="ws-task-table-wrap">

          <table className="ws-task-table">

            <thead>
              <tr>
                <th>Task Name</th>
                <th>Assigned To</th>
                <th>Project</th>
                <th>Deadline</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>

              {loading ? (
                <tr><td colSpan={7}>Loading tasks...</td></tr>
              ) : filtered.length === 0 ? (

                <tr>
                  <td colSpan={7}>

                    <div className="ws-task-empty">

                      <ClipboardList size={40} />

                      <h3>No Tasks Found</h3>

                      <p>
                        {tasks.length
                          ? "No tasks match your filters."
                          : "Add your first task to get started."}
                      </p>

                      {tasks.length === 0 && (
                        <button
                          className="ws-task-add"
                          disabled={loading || saving || employeeLoading || !!employeeError || projectsLoading}
                          onClick={() => openForm()}
                        >
                          <Plus size={17} />
                          Add Task
                        </button>
                      )}

                    </div>

                  </td>
                </tr>

              ) : (

                filtered.map((task) => (

                  <tr key={task.id}>

                    {/* TASK NAME */}

                    <td>
                      <div className="ws-task-name">

                        <div className="ws-task-avatar">
                          <ClipboardList size={21} />
                        </div>

                        <div>
                          <strong>
                            {task.title}
                          </strong>

                          <small>
                            {task.description}
                          </small>
                        </div>

                      </div>
                    </td>

                    {/* ASSIGNED EMPLOYEE */}

                    <td>
                      <div>
                        <strong>{employeeName(task)}</strong>
                        <small style={{ display: "block", color: "#64748b" }}>
                          {employeeCode(task)}
                        </small>
                      </div>
                    </td>

                    <td>{projectName(task)}</td>

                    {/* DEADLINE */}

                    <td>
                      {formatDate(task.deadline)}

                      {isOverdue(task) && (
                        <small className="ws-task-overdue">
                          Overdue
                        </small>
                      )}
                    </td>

                    {/* PRIORITY */}

                    <td>
                      <span
                        className={`ws-task-badge ${slug(
                          task.priority
                        )}`}
                      >
                        {task.priority}
                      </span>
                    </td>

                    {/* STATUS */}

                    <td>
                      <select
                        aria-label={`Status of ${task.title}`}
                        className={`ws-task-status ${slug(
                          task.status
                        )}`}
                        value={task.status}
                        disabled={saving}
                        onChange={(e) => handleStatusChange(task, e.target.value)}
                      >
                        {statuses.map((status) => (
                          <option
                            key={status}
                            value={status}
                          >
                            {status}
                          </option>
                        ))}
                      </select>
                    </td>

                    {/* ACTION BUTTONS */}

                    <td>
                      <div className="ws-task-actions">

                        <button
                          className="view"
                          title="View Task"
                          aria-label="View Task"
                          onClick={() =>
                            setSelectedTask(task)
                          }
                        >
                          <Eye size={17} />
                        </button>

                        <button
                          className="edit"
                          disabled={saving || employeeLoading || !!employeeError || projectsLoading}
                          title="Edit Task"
                          aria-label="Edit Task"
                          onClick={() =>
                            openForm(task)
                          }
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          className="delete"
                          disabled={saving}
                          title="Delete Task"
                          aria-label="Delete Task"
                          onClick={() =>
                            setDeleteItem(task)
                          }
                        >
                          <Trash2 size={17} />
                        </button>

                      </div>
                    </td>

                  </tr>

                ))
              )}

            </tbody>

          </table>

        </div>

        {/* TABLE FOOTER */}

        <div className="ws-task-footer">
          Showing {filtered.length} of{" "}
          {tasks.length} tasks
        </div>

      </div>

      {/* ADD AND EDIT TASK MODAL */}

      {showForm && (
        <TaskForm
          task={editingTask ? {
            ...editingTask,
            employeeId: editingTask.employeeId ?? editingTask.employee_id,
            employeeIds: editingTask.employeeIds ?? editingTask.employee_ids,
            projectId: editingTask.projectId ?? editingTask.project_id,
          } : null}
          saving={saving}
          employees={formEmployees}
          projects={projects}
          onClose={closeForm}
          onSubmit={saveTask}
        />
      )}

      {/* VIEW TASK MODAL */}

      {selectedTask && (
        <TaskDetails
          task={selectedTask}
          employeeName={employeeName(selectedTask)}
          employeeNames={employeeNames(selectedTask)}
          employeeCode={employeeCode(selectedTask)}
          projectName={projectName(selectedTask)}
          overdue={isOverdue(selectedTask)}
          onClose={() => setSelectedTask(null)}
        />
      )}

      {/* DELETE TASK MODAL */}

      {deleteItem && (
        <DeleteTask
          task={deleteItem}
          saving={saving}
          onClose={() => setDeleteItem(null)}
          onConfirm={handleDelete}
        />
      )}

    </div>
  );
}

export default Tasks;