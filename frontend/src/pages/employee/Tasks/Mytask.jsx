
import { useEffect, useMemo, useState } from "react";

const API_BASE_URL = "http://127.0.0.1:8000";

const getLoggedInUser = () => {
  try {
    return JSON.parse(localStorage.getItem("loggedInUser"));
  } catch {
    return null;
  }
};

const getErrorMessage = (data) => {
  if (typeof data.detail === "string") {
    return data.detail;
  }

  if (Array.isArray(data.detail)) {
    return data.detail.map((item) => item.msg).join(", ");
  }

  return "Something went wrong. Please try again.";
};

function MyTasks() {
  const [loggedInUser] = useState(getLoggedInUser);
  const [tasks, setTasks] = useState([]);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [sortOrder, setSortOrder] = useState("nearest");

  const [loading, setLoading] = useState(true);
  const [updatingTaskId, setUpdatingTaskId] = useState(null);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Fetch employee tasks
  const fetchMyTasks = async () => {
    const token = localStorage.getItem("access_token");

    if (!token) {
      throw new Error("Login session expired. Please login again.");
    }

    const response = await fetch(
      `${API_BASE_URL}/employee/tasks/`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(getErrorMessage(data));
    }

    setTasks(Array.isArray(data) ? data : []);
  };

  useEffect(() => {
    const loadTasks = async () => {
      try {
        await fetchMyTasks();
        setError("");
      } catch (err) {
        setError(err.message || "Unable to load your tasks.");
      } finally {
        setLoading(false);
      }
    };

    if (loggedInUser?.role === "employee") {
      loadTasks();
    } else {
      setLoading(false);
    }
  }, [loggedInUser]);

  // Update task status
  const handleStatusChange = async (taskId, newStatus) => {
    const token = localStorage.getItem("access_token");

    if (!token) {
      setError("Login session expired. Please login again.");
      return;
    }

    const currentTask = tasks.find(
      (task) => task.id === taskId
    );

    if (!currentTask || currentTask.status === newStatus) {
      return;
    }

    setUpdatingTaskId(taskId);
    setError("");
    setSuccessMessage("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/employee/tasks/${taskId}/status`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            status: newStatus,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(getErrorMessage(data));
      }

      // Update the task with the latest API response
      setTasks((previousTasks) =>
        previousTasks.map((task) =>
          task.id === taskId ? data : task
        )
      );

      setSuccessMessage(
        `Task "${currentTask.title}" status updated to ${newStatus}.`
      );

    } catch (err) {
      setError(
        err.message || "Unable to update task status."
      );
    } finally {
      setUpdatingTaskId(null);
    }
  };

  // Summary
  const totalTasks = tasks.length;

  const pendingTasks = tasks.filter(
    (task) => task.status === "Pending"
  ).length;

  const inProgressTasks = tasks.filter(
    (task) => task.status === "In Progress"
  ).length;

  const completedTasks = tasks.filter(
    (task) => task.status === "Completed"
  ).length;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const overdueTasks = tasks.filter((task) => {
    if (!task.deadline || task.status === "Completed") {
      return false;
    }

    return new Date(task.deadline + "T00:00:00") < today;
  }).length;

  // Search, filter and sort
  const filteredTasks = useMemo(() => {
    let result = [...tasks];

    if (search.trim()) {
      result = result.filter((task) =>
        task.title.toLowerCase().includes(search.toLowerCase())
      );
    }

    if (statusFilter !== "All") {
      result = result.filter(
        (task) => task.status === statusFilter
      );
    }

    if (priorityFilter !== "All") {
      result = result.filter(
        (task) => task.priority === priorityFilter
      );
    }

    result.sort((a, b) => {
      const dateA = a.deadline
        ? new Date(a.deadline + "T00:00:00").getTime()
        : Infinity;

      const dateB = b.deadline
        ? new Date(b.deadline + "T00:00:00").getTime()
        : Infinity;

      return sortOrder === "nearest"
        ? dateA - dateB
        : dateB - dateA;
    });

    return result;
  }, [tasks, search, statusFilter, priorityFilter, sortOrder]);

  const getPriorityClass = (priority) => {
    switch (priority) {
      case "High":
        return "bg-danger-subtle text-danger";
      case "Medium":
        return "bg-warning-subtle text-warning-emphasis";
      case "Low":
        return "bg-success-subtle text-success";
      default:
        return "bg-secondary-subtle text-secondary";
    }
  };

  const getStatusClass = (status) => {
    switch (status) {
      case "Completed":
        return "bg-success-subtle text-success";
      case "In Progress":
        return "bg-primary-subtle text-primary";
      default:
        return "bg-warning-subtle text-warning-emphasis";
    }
  };

  const formatDate = (date) => {
    if (!date) return "--";

    return new Date(
      date + "T00:00:00"
    ).toLocaleDateString("en-IN");
  };

  if (!loggedInUser || loggedInUser.role !== "employee") {
    return (
      <div className="container py-5">
        <div className="alert alert-warning">
          Please log in with your employee account to view your tasks.
        </div>
      </div>
    );
  }

  return (
    <div className="container-fluid py-4">

      {/* Heading */}
      <div className="mb-4">
        <h2 className="fw-bold">My Tasks</h2>
        <p className="text-muted">
          Welcome, {loggedInUser.name || "Employee"}.
          Manage your assigned tasks here.
        </p>
      </div>

      {/* Error Message */}
      {error && (
        <div className="alert alert-danger alert-dismissible">
          {error}
          <button
            type="button"
            className="btn-close"
            onClick={() => setError("")}
          />
        </div>
      )}

      {/* Success Message */}
      {successMessage && (
        <div className="alert alert-success alert-dismissible">
          {successMessage}
          <button
            type="button"
            className="btn-close"
            onClick={() => setSuccessMessage("")}
          />
        </div>
      )}

      {/* Summary Cards */}
      <div className="row g-3 mb-4">

        <div className="col-xl-3 col-md-4 col-6">
          <div className="card shadow-sm border-0 h-100">
            <div className="card-body">
              <p className="text-muted mb-1">Total Tasks</p>
              <h3 className="fw-bold">{totalTasks}</h3>
            </div>
          </div>
        </div>

        <div className="col-xl-3 col-md-4 col-6">
          <div className="card shadow-sm border-0 h-100">
            <div className="card-body">
              <p className="text-muted mb-1">Pending</p>
              <h3 className="fw-bold text-warning">
                {pendingTasks}
              </h3>
            </div>
          </div>
        </div>

        <div className="col-xl-3 col-md-4 col-6">
          <div className="card shadow-sm border-0 h-100">
            <div className="card-body">
              <p className="text-muted mb-1">In Progress</p>
              <h3 className="fw-bold text-primary">
                {inProgressTasks}
              </h3>
            </div>
          </div>
        </div>

        <div className="col-xl-3 col-md-4 col-6">
          <div className="card shadow-sm border-0 h-100">
            <div className="card-body">
              <p className="text-muted mb-1">Completed</p>
              <h3 className="fw-bold text-success">
                {completedTasks}
              </h3>
            </div>
          </div>
        </div>

      </div>

      {/* Overdue Alert */}
      {overdueTasks > 0 && (
        <div className="alert alert-danger">
          You have {overdueTasks} overdue task(s).
          Please check your deadlines.
        </div>
      )}

      {/* Task Management */}
      <div className="card shadow-sm border-0">
        <div className="card-body">

          <h5 className="fw-bold mb-3">Assigned Tasks</h5>

          {/* Filters */}
          <div className="row g-3 mb-4">

            <div className="col-lg-4 col-md-6">
              <input
                type="text"
                className="form-control"
                placeholder="Search task title..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="col-lg-2 col-md-6">
              <select
                className="form-select"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="All">All Status</option>
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
            </div>

            <div className="col-lg-2 col-md-6">
              <select
                className="form-select"
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
              >
                <option value="All">All Priority</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>

            <div className="col-lg-3 col-md-6">
              <select
                className="form-select"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
              >
                <option value="nearest">Nearest Deadline</option>
                <option value="latest">Latest Deadline</option>
              </select>
            </div>

          </div>

          {/* Task Table */}
          {loading ? (
            <div className="text-center py-5">
              Loading your assigned tasks...
            </div>
          ) : filteredTasks.length === 0 ? (
            <div className="text-center py-5">
              <h5>
                {tasks.length === 0
                  ? "No tasks assigned yet"
                  : "No matching tasks found"}
              </h5>
              <p className="text-muted">
                {tasks.length === 0
                  ? "Tasks assigned by Admin will appear here."
                  : "Try changing your search or filters."}
              </p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle">

                <thead>
                  <tr>
                    <th>Task</th>
                    <th>Description</th>
                    <th>Deadline</th>
                    <th>Priority</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredTasks.map((task) => {
                    const isOverdue =
                      task.deadline &&
                      task.status !== "Completed" &&
                      new Date(task.deadline + "T00:00:00") < today;

                    return (
                      <tr key={task.id}>
                        <td className="fw-semibold">
                          {task.title}
                        </td>

                        <td>{task.description}</td>

                        <td>
                          {formatDate(task.deadline)}

                          {isOverdue && (
                            <div className="text-danger small">
                              Overdue
                            </div>
                          )}
                        </td>

                        <td>
                          <span
                            className={`badge ${getPriorityClass(task.priority)}`}
                          >
                            {task.priority}
                          </span>
                        </td>

                        <td>
                          <select
                            className={`form-select form-select-sm ${getStatusClass(task.status)}`}
                            style={{ minWidth: "140px" }}
                            value={task.status}
                            disabled={updatingTaskId === task.id}
                            onChange={(e) =>
                              handleStatusChange(
                                task.id,
                                e.target.value
                              )
                            }
                          >
                            <option value="Pending">Pending</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Completed">Completed</option>
                          </select>

                          {updatingTaskId === task.id && (
                            <small className="text-muted">
                              Updating...
                            </small>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>

              </table>
            </div>
          )}

          <p className="text-muted small mb-0">
            Showing {filteredTasks.length} of {totalTasks} tasks
          </p>

        </div>
      </div>
    </div>
  );
}

export default MyTasks;
