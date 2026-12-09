import {
  useEffect,
  useRef,
} from "react";

import {
  ClipboardList,
  X,
} from "lucide-react";

import "./TaskDetails.css";

function TaskDetails({
  task,
  employeeName,
  overdue,
  onClose,
}) {
  const ref = useRef(null);

  // OPEN DIALOG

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

  // FORMAT DEADLINE

  const date = task.deadline
    ? new Date(
        `${task.deadline}T00:00:00`
      ).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      })
    : "—";

  // TASK INFORMATION

  const details = [
    {
      label: "Assigned To",
      value: employeeName,
    },
    {
      label: "Employee ID",
      value: task.employeeId,
    },
    {
      label: "Deadline",
      value: date + (overdue ? " (Overdue)" : ""),
    },
    {
      label: "Priority",
      value: task.priority,
    },
  ];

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

              <small>
                {item.label}
              </small>

              <p>
                {item.value}
              </p>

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