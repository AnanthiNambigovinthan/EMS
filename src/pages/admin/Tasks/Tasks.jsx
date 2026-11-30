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
  addTask,
  updateTask,
  deleteTask,
} from "../../../redux/features/Task/taskSlice";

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
// LOAD EMPLOYEES FROM LOCAL STORAGE
// ======================================

function loadEmployees() {
  try {
    const data = JSON.parse(
      localStorage.getItem("ws_employees") || "[]"
    );

    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

// ======================================
// FORMAT DATE
// ======================================

export function formatDate(value) {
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

const slug = (value) =>
  String(value || "")
    .toLowerCase()
    .replace(/\s+/g, "-");

// ======================================
// MAIN COMPONENT
// ======================================

function Tasks() {
  const dispatch = useDispatch();

  const tasks = useSelector(
    (state) => state.tasks.tasks
  );

  const [employees, setEmployees] =
    useState(loadEmployees);

  const [search, setSearch] = useState("");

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
    const refresh = () => {
      setEmployees(loadEmployees());
    };

    window.addEventListener("storage", refresh);
    window.addEventListener("focus", refresh);

    return () => {
      window.removeEventListener(
        "storage",
        refresh
      );

      window.removeEventListener(
        "focus",
        refresh
      );
    };
  }, []);

  // ======================================
  // ACTIVE EMPLOYEES
  // ======================================

  const activeEmployees = employees.filter(
    (employee) => employee.status === "Active"
  );

  const employeeName = (task) => {
    return (
      employees.find(
        (employee) =>
          String(employee.id) ===
          String(task.employeeId)
      )?.name ||
      task.employeeName ||
      "Unassigned"
    );
  };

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
      `${task.title} ${task.description || ""} ${employeeName(task)}`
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
      matchesPriority
    );
  });

  // ======================================
  // OPEN ADD OR EDIT FORM
  // ======================================

  const openForm = (task = null) => {
    setEmployees(loadEmployees());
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

  const saveTask = (data) => {
    const employee = loadEmployees().find(
      (employee) =>
        String(employee.id) ===
          String(data.employeeId) &&
        employee.status === "Active"
    );

    if (!employee) {
      return "Please select an active employee.";
    }

    const payload = {
      ...data,
      employeeId: employee.id,
      employeeName: employee.name,
    };

    if (editingTask) {
      const current = tasks.find(
        (task) => task.id === editingTask.id
      );

      if (!current) {
        return "This task no longer exists.";
      }

      dispatch(
        updateTask({
          ...current,
          ...payload,
          id: current.id,
          status: current.status,
        })
      );
    } else {
      dispatch(
        addTask({
          ...payload,
          status: "Pending",
        })
      );
    }

    closeForm();
  };

  // ======================================
  // DELETE TASK
  // ======================================

  const handleDelete = () => {
    if (!deleteItem) return;

    dispatch(deleteTask(deleteItem.id));

    setDeleteItem(null);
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
          onClick={() => openForm()}
        >
          <Plus size={19} />
          Add Task
        </button>
      </div>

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
                placeholder="Search tasks..."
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

          </div>
        </div>

        {/* TABLE */}

        <div className="ws-task-table-wrap">

          <table className="ws-task-table">

            <thead>
              <tr>
                <th>Task Name</th>
                <th>Assigned To</th>
                <th>Deadline</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>

              {filtered.length === 0 ? (

                <tr>
                  <td colSpan={6}>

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
                      {employeeName(task)}
                    </td>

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
                        onChange={(e) =>
                          dispatch(
                            updateTask({
                              ...task,
                              status: e.target.value,
                            })
                          )
                        }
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
          task={editingTask}
          employees={activeEmployees}
          onClose={closeForm}
          onSubmit={saveTask}
        />
      )}

      {/* VIEW TASK MODAL */}

      {selectedTask && (
        <TaskDetails
          task={selectedTask}
          employeeName={employeeName(selectedTask)}
          overdue={isOverdue(selectedTask)}
          onClose={() => setSelectedTask(null)}
        />
      )}

      {/* DELETE TASK MODAL */}

      {deleteItem && (
        <DeleteTask
          task={deleteItem}
          onClose={() => setDeleteItem(null)}
          onConfirm={handleDelete}
        />
      )}

    </div>
  );
}

export default Tasks;