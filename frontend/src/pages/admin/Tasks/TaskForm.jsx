
import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  X,
  Save,
  Loader2,
} from "lucide-react";

import "./TaskForm.css";

function TaskForm({
  task,
  employees = [],
  onClose,
  onSubmit,
}) {
  const ref = useRef(null);
  const submittingRef = useRef(false);

  const [data, setData] = useState(() => ({
    title: task?.title || "",
    description: task?.description || "",
    employeeId: String(
      task?.employeeId ?? task?.employee_id ?? ""
    ),
    deadline: task?.deadline || "",
    priority: task?.priority || "Medium",
  }));

  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);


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

    const title = data.title.trim();
    const description = data.description.trim();
    const employeeId = Number(data.employeeId);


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


    // VALIDATE EMPLOYEE

    if (
      !Number.isInteger(employeeId) ||
      employeeId <= 0
    ) {
      setError("Please select an employee.");
      return;
    }

    const selectedEmployee = employees.find(
      (employee) =>
        Number(employee.id) === employeeId
    );

    if (!selectedEmployee) {
      setError("Please select an active employee.");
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


    // PREPARE API PAYLOAD

    const payload = {
      title,
      description,
      employeeId,
      deadline: data.deadline,
      priority: data.priority,
    };


    // SAVE TASK

    submittingRef.current = true;
    setSaving(true);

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
        handleClose();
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
          onClick={handleClose}
          disabled={saving}
        >
          <X size={22} />
        </button>

      </header>


      {/* FORM */}

      <form
        onSubmit={submit}
        aria-busy={saving}
      >

        <div className="ws-tf-body">

          {/* ERROR MESSAGE */}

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
              maxLength={150}
              required
              autoFocus
              disabled={saving}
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
              disabled={saving}
            >
              <option value="">
                Select Employee
              </option>

              {employees.map((employee) => (
                <option
                  key={employee.id}
                  value={String(employee.id)}
                >
                  {employee.name} -{" "}
                  {employee.employeeCode ||
                    employee.id}
                </option>
              ))}

            </select>
          </label>


          {/* NO EMPLOYEES MESSAGE */}

          {employees.length === 0 && (
            <p className="ws-tf-error">
              No active employees available.
              Check employee data or add an
              active employee first.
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
              employees.length === 0
            }
          >

            {saving ? (
              <Loader2 size={17} />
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
