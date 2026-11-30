
import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  addProject,
  updateProject,
  deleteProject,
} from "../../../../redux/features/projects/projectSlice";
import "./Projects.css";

function Projects() {
  const dispatch = useDispatch();

  const projects = useSelector(
    (state) => state.projects.projects
  );

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    startDate: "",
    endDate: "",
    status: "Pending",
  });

  const [editId, setEditId] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData({
      ...formData,
      [name]: value,
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (editId) {
      dispatch(
        updateProject({
          id: editId,
          ...formData,
        })
      );
    } else {
      dispatch(addProject(formData));
    }

    resetForm();
  };

  const handleEdit = (project) => {
    setFormData({
      name: project.name,
      description: project.description,
      startDate: project.startDate,
      endDate: project.endDate,
      status: project.status,
    });

    setEditId(project.id);
  };

  const handleDelete = (id) => {
    if (window.confirm("Are you sure you want to delete this project?")) {
      dispatch(deleteProject(id));

      if (editId === id) {
        resetForm();
      }
    }
  };

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      startDate: "",
      endDate: "",
      status: "Pending",
    });

    setEditId(null);
  };

  return (
    <div className="projects-page">

      <div className="projects-header">
        <div>
          <h1>Projects Management</h1>
          <p>Add, manage and track company projects.</p>
        </div>

        <div className="projects-count">
          Total Projects: {projects.length}
        </div>
      </div>

      {/* Project Form */}
      <div className="project-form-card">
        <h2>{editId ? "Edit Project" : "Add New Project"}</h2>

        <form onSubmit={handleSubmit}>
          <div className="project-form-grid">

            <div className="project-form-group">
              <label>Project Name</label>
              <input
                type="text"
                name="name"
                placeholder="Enter project name"
                value={formData.name}
                onChange={handleChange}
                required
              />
            </div>

            <div className="project-form-group">
              <label>Start Date</label>
              <input
                type="date"
                name="startDate"
                value={formData.startDate}
                onChange={handleChange}
                required
              />
            </div>

            <div className="project-form-group">
              <label>End Date</label>
              <input
                type="date"
                name="endDate"
                value={formData.endDate}
                onChange={handleChange}
                min={formData.startDate || undefined}
                required
              />
            </div>

            <div className="project-form-group">
              <label>Project Status</label>
              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
              >
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
            </div>

            <div className="project-form-group project-description">
              <label>Description</label>
              <textarea
                name="description"
                placeholder="Enter project description"
                value={formData.description}
                onChange={handleChange}
                rows="3"
                required
              />
            </div>

          </div>

          <div className="project-form-buttons">
            <button type="submit" className="project-submit-btn">
              {editId ? "Update Project" : "Add Project"}
            </button>

            {editId && (
              <button
                type="button"
                className="project-cancel-btn"
                onClick={resetForm}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Project List */}
      <div className="project-list-card">
        <h2>Project List</h2>

        {projects.length === 0 ? (
          <div className="no-projects">
            <p>No projects added yet.</p>
          </div>
        ) : (
          <div className="project-table-wrapper">
            <table className="project-table">
              <thead>
                <tr>
                  <th>Project Name</th>
                  <th>Description</th>
                  <th>Start Date</th>
                  <th>End Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {projects.map((project) => (
                  <tr key={project.id}>
                    <td>{project.name}</td>
                    <td>{project.description}</td>
                    <td>{project.startDate}</td>
                    <td>{project.endDate}</td>

                    <td>
                      <span
                        className={`project-status ${project.status
                          .toLowerCase()
                          .replace(" ", "-")}`}
                      >
                        {project.status}
                      </span>
                    </td>

                    <td>
                      <div className="project-actions">
                        <button
                          type="button"
                          className="project-edit-btn"
                          onClick={() => handleEdit(project)}
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          className="project-delete-btn"
                          onClick={() => handleDelete(project.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
}

export default Projects;
