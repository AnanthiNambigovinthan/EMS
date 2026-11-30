
import { useDispatch, useSelector } from "react-redux";
import { useEffect, useState } from "react";
import {
  addTask,
  updateTask,
  deleteTask,
} from "../../../redux/features/Task/taskSlice";
import "./Tasks.css";

function Tasks() {
    const [employees, setEmployees] = useState(() => {
  const savedEmployees = localStorage.getItem("ws_employees");

  return savedEmployees ? JSON.parse(savedEmployees) : [];
});
  const dispatch = useDispatch();

  const tasks = useSelector((state) => state.tasks.tasks);

  // Show only active employees
  const activeEmployees = employees.filter(
    (employee) => employee.status === "Active"
    
  );
  useEffect(() => {
  const loadEmployees = () => {
    const savedEmployees = localStorage.getItem("ws_employees");

    if (savedEmployees) {
      setEmployees(JSON.parse(savedEmployees));
    }
  };

  window.addEventListener("storage", loadEmployees);

  return () => {
    window.removeEventListener("storage", loadEmployees);
  };
}, []);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [employeeId, setEmployeeId] = useState("");
  const [deadline, setDeadline] = useState("");
  const [priority, setPriority] = useState("Medium");
  const [editingId, setEditingId] = useState(null);

  const handleSubmit = (e) => {
    e.preventDefault();

    const selectedEmployee = activeEmployees.find(
      (employee) => employee.id === employeeId
    );

    if (!selectedEmployee) {
      alert("Please select an employee");
      return;
    }

    const taskData = {
      title,
      description,
      employeeId,
      employeeName: selectedEmployee.name,
      deadline,
      priority,
      status: editingId
        ? tasks.find((task) => task.id === editingId).status
        : "Pending",
    };

    if (editingId) {
      dispatch(updateTask({ id: editingId, ...taskData }));
      setEditingId(null);
    } else {
      dispatch(addTask(taskData));
    }

    resetForm();
  };

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setEmployeeId("");
    setDeadline("");
    setPriority("Medium");
    setEditingId(null);
  };

  const handleEdit = (task) => {
    setTitle(task.title);
    setDescription(task.description);
    setEmployeeId(task.employeeId);
    setDeadline(task.deadline);
    setPriority(task.priority);
    setEditingId(task.id);
  };

  const handleStatusChange = (id, status) => {
    const task = tasks.find((item) => item.id === id);
    dispatch(updateTask({ ...task, status }));
  };

  return (
    <div className="tasks-page">
      <h2>Task Management</h2>
      <p>Assign and manage employee tasks</p>

      <form className="task-form" onSubmit={handleSubmit}>
        <h3>{editingId ? "Edit Task" : "Assign New Task"}</h3>

        <label>Task Title</label>
        <input
          type="text"
          placeholder="Enter task title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />

        <label>Description</label>
        <textarea
          placeholder="Enter task description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
        />

        <label>Assign To</label>
        <select
          value={employeeId}
          onChange={(e) => setEmployeeId(e.target.value)}
          required
        >
          <option value="">Select Employee</option>
          {activeEmployees.map((employee) => (
            <option key={employee.id} value={employee.id}>
              {employee.name} - {employee.id}
            </option>
          ))}
        </select>

        <label>Deadline</label>
        <input
          type="date"
          value={deadline}
          onChange={(e) => setDeadline(e.target.value)}
          required
        />

        <label>Priority</label>
        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
        >
          <option value="Low">Low</option>
          <option value="Medium">Medium</option>
          <option value="High">High</option>
        </select>

        <button type="submit">
          {editingId ? "Update Task" : "Assign Task"}
        </button>

        {editingId && (
          <button type="button" onClick={resetForm}>
            Cancel
          </button>
        )}
      </form>

      <div className="task-list">
        <h3>Assigned Tasks ({tasks.length})</h3>

        {tasks.length === 0 ? (
          <p>No tasks assigned yet.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Task</th>
                <th>Employee</th>
                <th>Deadline</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {tasks.map((task) => (
                <tr key={task.id}>
                  <td>{task.title}</td>
                  <td>
  {employees.find(
    (employee) => employee.id === task.employeeId
  )?.name || task.employeeName}
</td>
                  <td>{task.deadline}</td>
                  <td>{task.priority}</td>
                  <td>
                    <select
                      value={task.status}
                      onChange={(e) =>
                        handleStatusChange(task.id, e.target.value)
                      }
                    >
                      <option value="Pending">Pending</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </td>
                  <td>
                    <button onClick={() => handleEdit(task)}>
                      Edit
                    </button>
                    <button
                      onClick={() => {
                        if (window.confirm("Delete this task?")) {
                          dispatch(deleteTask(task.id));
                        }
                      }}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default Tasks;
