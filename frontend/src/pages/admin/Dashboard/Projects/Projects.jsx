import ProjectForm from "./ProjectForm";
import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import ProjectDetails from "./ProjectDetails";
import DeleteProject from "./DeleteProject";
import {
  FolderKanban,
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
  fetchProjects,
  addProject,
  updateProject,
  deleteProject,
  clearProjectError,
} from "../../../../redux/features/projects/projectSlice";

import "./Projects.css";

function Projects() {
  const dispatch = useDispatch();

  const { projects, loading, saving, error } =
  useSelector((state) => state.projects);

useEffect(() => {
  dispatch(fetchProjects());
}, [dispatch]);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [editingProject, setEditingProject] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [selectedProject, setSelectedProject] = useState(null);
  const [deleteItem, setDeleteItem] = useState(null);

  // =========================
  // STATISTICS
  // =========================

  const stats = [
    {
      title: "Total Projects",
      value: projects.length,
      icon: FolderKanban,
      color: "teal",
    },
    {
      title: "In Progress",
      value: projects.filter(
        (project) => project.status === "In Progress"
      ).length,
      icon: Loader,
      color: "blue",
    },
    {
      title: "Completed",
      value: projects.filter(
        (project) => project.status === "Completed"
      ).length,
      icon: CircleCheck,
      color: "green",
    },
    {
      title: "Pending",
      value: projects.filter(
        (project) => project.status === "Pending"
      ).length,
      icon: Clock,
      color: "orange",
    },
  ];

  // =========================
  // SEARCH AND FILTER
  // =========================

  const filteredProjects = projects.filter((project) => {
    const searchValue = search.trim().toLowerCase();

    const matchesSearch =
      project.name.toLowerCase().includes(searchValue) ||
      (project.description || "")
        .toLowerCase()
        .includes(searchValue);

    const matchesStatus =
      !statusFilter || project.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // =========================
  // ADD PROJECT
  // =========================
// Open Add Project popup
const handleAdd = () => {
  setEditingProject(null);
  setShowForm(true);
};

// Open Edit Project popup
const handleEdit = (project) => {
  setEditingProject(project);
  setShowForm(true);
};

// Close popup
const closeForm = () => {
  setShowForm(false);
  setEditingProject(null);
};

// Save project using Redux
const handleSubmit = async (projectData) => {
  if (saving) return;

  try {
    if (editingProject) {
      await dispatch(
        updateProject({
          id: editingProject.id,
          ...projectData,
        })
      ).unwrap();
    } else {
      await dispatch(
        addProject(projectData)
      ).unwrap();
    }

    closeForm();

  } catch (error) {
    alert(error || "Unable to save project");
  }
};

  // =========================
  // DELETE PROJECT
  // =========================
const handleDelete = async () => {
  if (!deleteItem || saving) return;

  try {
    await dispatch(
      deleteProject(deleteItem.id)
    ).unwrap();

    setDeleteItem(null);

  } catch (error) {
    alert(error || "Unable to delete project");
  }
};
 

  const formatDate = (date) => {
    if (!date) return "—";

    return new Date(
      `${date}T00:00:00`
    ).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const getStatusClass = (status) =>
    status.toLowerCase().replace(/\s+/g, "-");

  return (
    <div className="ws-projects">
      {loading && (
  <p role="status">
    Loading projects from database...
  </p>
)}

{saving && (
  <p role="status">
    Saving changes...
  </p>
)}

{error && (
  <div role="alert">
    <p style={{ color: "red" }}>
      {error}
    </p>

    <button
      onClick={() => dispatch(clearProjectError())}
    >
      Dismiss
    </button>
  </div>
)}

      {/* PAGE HEADER */}

      <div className="ws-projects-heading">
        <div>
          <h1>Project Management</h1>
          <p>
            Organize, manage and track company projects
          </p>
        </div>

        <button
          className="ws-project-add-btn"
          onClick={handleAdd}
        >
          <Plus size={19} />
          Add Project
        </button>
      </div>

      {/* STATISTICS CARDS */}

      <div className="ws-project-stats">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              className={`ws-project-stat ${stat.color}`}
              key={stat.title}
            >
              <div className="ws-project-stat-icon">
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

      {/* PROJECT TABLE */}

      <div className="ws-project-table-card">

        <div className="ws-project-table-heading">

          <div>
            <h2>All Projects</h2>
            <p>View and manage project information</p>
          </div>

          <div className="ws-project-filters">

            <div className="ws-project-search">
              <Search size={18} />

              <input
                type="text"
                placeholder="Search projects..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              aria-label="Filter project status"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value)
              }
            >
              <option value="">All Status</option>
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
            </select>

          </div>
        </div>

        <div className="ws-project-table-wrapper">

          <table className="ws-project-table">

            <thead>
              <tr>
                <th>Project Name</th>
                <th>Start Date</th>
                <th>End Date</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>

              {filteredProjects.length === 0 ? (

                <tr>
                  <td colSpan={5}>
                    <div className="ws-project-empty">

                      <div className="ws-project-empty-icon">
                        <FolderKanban size={35} />
                      </div>

                      <h3>No Projects Found</h3>

                      <p>
                        {projects.length === 0
                          ? "Add your first project to get started."
                          : "No projects match your search."}
                      </p>

                      {projects.length === 0 && (
                        <button
                          className="ws-project-add-btn"
                          onClick={handleAdd}
                        >
                          <Plus size={17} />
                          Add Project
                        </button>
                      )}

                    </div>
                  </td>
                </tr>

              ) : (

                filteredProjects.map((project) => (

                  <tr key={project.id}>

                    <td>
                      <div className="ws-project-name">

                        <div className="ws-project-avatar">
                          <FolderKanban size={21} />
                        </div>

                        <div>
                          <strong>{project.name}</strong>

                          <small>
                            {project.description}
                          </small>
                        </div>

                      </div>
                    </td>

                    <td>{formatDate(project.startDate)}</td>

                    <td>{formatDate(project.endDate)}</td>

                    <td>
                      <span
                        className={`ws-project-status ${getStatusClass(
                          project.status
                        )}`}
                      >
                        {project.status}
                      </span>
                    </td>

                    <td>
                      <div className="ws-project-actions">

                        <button
                          className="ws-project-view"
                          title="View Project"
                          aria-label="View Project"
                          onClick={() =>
                            setSelectedProject(project)
                          }
                        >
                          <Eye size={17} />
                        </button>

                        <button
                          className="ws-project-edit"
                          title="Edit Project"
                          aria-label="Edit Project"
                          onClick={() => handleEdit(project)}
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          className="ws-project-delete"
                          title="Delete Project"
                          aria-label="Delete Project"
                          onClick={() =>
                            setDeleteItem(project)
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

        <div className="ws-project-table-footer">
          Showing {filteredProjects.length} of{" "}
          {projects.length} projects
        </div>

      </div>

      {/* ADD AND EDIT PROJECT MODAL */}
      {showForm && (
        <ProjectForm
          project={editingProject}
          onClose={closeForm}
          onSubmit={handleSubmit}
        />
      )}

      {/* VIEW PROJECT MODAL */}
      {selectedProject && (
        <ProjectDetails
          project={selectedProject}
          onClose={() => setSelectedProject(null)}
        />
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deleteItem && (
        <DeleteProject
          project={deleteItem}
          onClose={() => setDeleteItem(null)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
}

export default Projects;
