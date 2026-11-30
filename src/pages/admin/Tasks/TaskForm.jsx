import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  X,
  Save,
} from "lucide-react";

import "./TaskForm.css";

function TaskForm({
  task,
  employees,
  onClose,
  onSubmit,
}) {
  const ref = useRef(null);

  const [data, setData] = useState(() => ({
    title: task?.title || "",
    description: task?.description || "",
    employeeId: String(task?.employeeId ?? ""),
    deadline: task?.deadline || "",
    priority: task?.priority || "Medium",
  }));

  const [error, setError] = useState("");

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

  // HANDLE INPUT CHANGES

  const change = (e) => {
    const { name, value } = e.target;

    setData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
  };

  // HANDLE FORM SUBMISSION

  const submit = (e) => {
    e.preventDefault();

    if (
      !data.title.trim() ||
      !data.description.trim()
    ) {
      setError("Enter a title and description.");
      return;
    }

    const result = onSubmit({
      ...data,
      title: data.title.trim(),
      description: data.description.trim(),
    });

    if (result) {
      setError(result);
    }
  };

  return (
    <dialog
      ref={ref}
      className="ws-tf-dialog"
      aria-labelledby="ws-tf-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >

      {/* HEADER */}

      <header className="ws-tf-header">

        <div>
          <h2 id="ws-tf-title">
            {task ? "Edit Task" : "Assign New Task"}
          </h2>

          <p>
            Enter the task information below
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

      {/* FORM */}

      <form onSubmit={submit}>

        <div className="ws-tf-body">

          {error && (
            <p
              className="ws-tf-error"
              role="alert"
            >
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
              required
              autoFocus
            />
          </label>

          {/* ASSIGN EMPLOYEE */}

          <label>
            Assign To *

            <select
              name="employeeId"
              value={data.employeeId}
              onChange={change}
              required
            >
              <option value="">
                Select Employee
              </option>

              {employees.map((employee) => (
                <option
                  key={employee.id}
                  value={String(employee.id)}
                >
                  {employee.name} - {employee.id}
                </option>
              ))}

            </select>
          </label>

          {employees.length === 0 && (
            <p className="ws-tf-error">
              No active employees available.
              Add or activate an employee first.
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
              />
            </label>

            <label>
              Priority

              <select
                name="priority"
                value={data.priority}
                onChange={change}
              >
                <option value="Low">
                  Low
                </option>

                <option value="Medium">
                  Medium
                </option>

                <option value="High">
                  High
                </option>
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
            />

          </label>

        </div>

        {/* FOOTER */}

        <footer className="ws-tf-footer">

          <button
            type="button"
            onClick={onClose}
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={employees.length === 0}
          >
            <Save size={17} />

            {task ? "Update Task" : "Assign Task"}
          </button>

        </footer>

      </form>

    </dialog>
  );
}

export default TaskForm;