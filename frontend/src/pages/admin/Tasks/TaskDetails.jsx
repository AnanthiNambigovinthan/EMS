
import {
  useEffect,
  useRef,
} from "react";

import {
  useDispatch,
  useSelector,
} from "react-redux";

import {
  ClipboardList,
  X,
  History,
  PlusCircle,
  Pencil,
  RefreshCw,
  Trash2,
  UserRound,
  Clock,
  Loader2,
  AlertCircle,
  ArrowRight,
} from "lucide-react";

import {
  fetchTaskHistory,
  clearTaskHistory,
} from "../../../redux/features/Task/taskSlice";

import "./TaskDetails.css";


// ======================================
// FORMAT DATE
// ======================================

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(`${value}T00:00:00`);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}


// ======================================
// FORMAT DATE AND TIME
// ======================================

function formatDateTime(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}


// ======================================
// HISTORY ICON
// ======================================

function getHistoryIcon(action) {
  switch (action) {
    case "Created":
      return PlusCircle;

    case "Updated":
      return Pencil;

    case "Status Updated":
      return RefreshCw;

    case "Deleted":
      return Trash2;

    case "Reassigned":
    case "Unassigned":
      return UserRound;

    default:
      return Clock;
  }
}


// ======================================
// STATUS CLASS
// ======================================

function statusClass(status) {
  return String(status || "")
    .toLowerCase()
    .replace(/\s+/g, "-");
}


// ======================================
// TASK DETAILS COMPONENT
// ======================================

function TaskDetails({
  task,
  employeeName,
  employeeNames = [],
  projectName,
  overdue,
  onClose,
}) {
  const ref = useRef(null);
  const dispatch = useDispatch();

  const {
    taskHistory = [],
    historyLoading,
    historyError,
  } = useSelector((state) => state.tasks);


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
  // FETCH TASK HISTORY
  // ======================================

  useEffect(() => {
    if (!task.id) return;

    dispatch(fetchTaskHistory(task.id));

    return () => {
      dispatch(clearTaskHistory());
    };
  }, [dispatch, task.id]);


  // ======================================
  // RETRY HISTORY
  // ======================================

  const handleRetry = () => {
    dispatch(fetchTaskHistory(task.id));
  };


  // ======================================
  // TASK INFORMATION
  // ======================================

  const employeeId =
    task.employeeId ?? task.employee_id;

  const projectId =
    task.projectId ?? task.project_id;

  const createdAt =
    task.created_at ?? task.createdAt;

  const updatedAt =
    task.updated_at ?? task.updatedAt;

  const date = formatDate(task.deadline);
  const assignedNames = employeeNames.length
    ? employeeNames
    : [employeeName || task.employeeName || `Employee #${employeeId ?? "—"}`];

  const details = [
    {
      label: "Task ID",
      value: task.id,
    },
    {
      label: "Assigned Employees",
      value: assignedNames.join(", "),
    },
    {
      label: "Primary Employee ID",
      value: employeeId ?? "—",
    },
    {
      label: "Project",
      value: projectName || (projectId ? `Project #${projectId}` : "Standalone"),
    },
    {
      label: "Deadline",
      value:
        date + (overdue ? " (Overdue)" : ""),
    },
    {
      label: "Priority",
      value: task.priority || "—",
    },
    {
      label: "Created At",
      value: formatDateTime(createdAt),
    },
    {
      label: "Last Updated",
      value: formatDateTime(updatedAt),
    },
  ];

  const currentHistory = taskHistory.filter(
    (item) =>
      Number(item.task_id) === Number(task.id)
  );


  // ======================================
  // USER INTERFACE
  // ======================================

  return (
    <dialog
      ref={ref}
      className="ws-td-dialog"
      aria-labelledby="ws-td-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >

      {/* HEADER */}

      <header className="ws-td-header">

        <div>
          <h2 id="ws-td-title">
            Task Details
          </h2>

          <p>
            View complete task information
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


      {/* BODY */}

      <div className="ws-td-body">

        {/* TASK BANNER */}

        <div className="ws-td-banner">

          <ClipboardList size={32} />

          <div>
            <h3>{task.title}</h3>
            <span>{task.status}</span>
          </div>

        </div>


        {/* TASK INFORMATION */}

        <div className="ws-td-grid">

          {details.map((item) => (
            <div key={item.label}>

              <small>{item.label}</small>

              <p>{item.value}</p>

            </div>
          ))}

        </div>


        {/* DESCRIPTION */}

        <div className="ws-td-description">

          <small>Description</small>

          <p>
            {task.description ||
              "No description available."}
          </p>

        </div>


        {/* TASK HISTORY */}

        <section
          className="ws-td-history"
          aria-busy={historyLoading}
        >

          <div className="ws-td-history-heading">

            <div>
              <History size={22} />

              <h3>Task History</h3>
            </div>

            <span>
              {currentHistory.length} Activities
            </span>

          </div>

          <p className="ws-td-history-subtitle">
            Track task activities and status changes.
          </p>


          {/* LOADING */}

          {historyLoading && (
            <div
              className="ws-td-history-loading"
              role="status"
            >

              <Loader2
                size={22}
                className="ws-td-spinner"
              />

              Loading task history...

            </div>
          )}


          {/* ERROR */}

          {!historyLoading && historyError && (
            <div
              className="ws-td-history-error"
              role="alert"
            >

              <AlertCircle size={20} />

              <span>{historyError}</span>

              <button
                type="button"
                onClick={handleRetry}
              >
                Retry
              </button>

            </div>
          )}


          {/* EMPTY HISTORY */}

          {!historyLoading &&
            !historyError &&
            currentHistory.length === 0 && (

              <div className="ws-td-history-empty">

                <History size={30} />

                <p>No task history available.</p>

              </div>
          )}


          {/* HISTORY TIMELINE */}

          {!historyLoading &&
            !historyError &&
            currentHistory.length > 0 && (

              <div className="ws-td-timeline">

                {currentHistory.map((item) => {

                  const Icon =
                    getHistoryIcon(item.action);

                  const actionClass =
                    statusClass(item.action);

                  return (

                    <div
                      key={item.id}
                      className="ws-td-timeline-item"
                    >

                      {/* ACTIVITY ICON */}

                      <div
                        className={
                          `ws-td-timeline-icon ${actionClass}`
                        }
                      >
                        <Icon size={18} />
                      </div>


                      {/* ACTIVITY CONTENT */}

                      <div className="ws-td-timeline-content">

                        <div className="ws-td-timeline-header">

                          <strong>
                            {item.action}
                          </strong>

                          <small>
                            {formatDateTime(
                              item.changed_at
                            )}
                          </small>

                        </div>


                        {/* STATUS CHANGES */}

                        {(item.old_status ||
                          item.new_status) && (

                          <div className="ws-td-status-change">

                            {item.old_status && (

                              <span
                                className={
                                  `ws-td-status-badge ${statusClass(item.old_status)}`
                                }
                              >
                                {item.old_status}
                              </span>

                            )}

                            {item.old_status &&
                              item.new_status &&
                              item.old_status !==
                                item.new_status && (

                                <ArrowRight size={15} />

                            )}

                            {item.new_status &&
                              item.new_status !==
                                item.old_status && (

                                <span
                                  className={
                                    `ws-td-status-badge ${statusClass(item.new_status)}`
                                  }
                                >
                                  {item.new_status}
                                </span>

                            )}

                          </div>
                        )}


                        {/* REMARKS */}

                        {item.remarks && (
                          <p>{item.remarks}</p>
                        )}


                        {/* EMPLOYEE ID */}

                        {item.employee_id != null && (

                          <small className="ws-td-history-employee">

                            Employee ID: {item.employee_id}

                          </small>

                        )}

                      </div>

                    </div>
                  );
                })}

              </div>
          )}

        </section>

      </div>


      {/* FOOTER */}

      <footer className="ws-td-footer">

        <button
          type="button"
          onClick={onClose}
        >
          Close
        </button>

      </footer>

    </dialog>
  );
}

export default TaskDetails;
