
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";

import {
  Building2,
  Users,
  UserCheck,
  UserRound,
  Plus,
  Eye,
  Pencil,
  Trash2,
  Search,
  Loader2,
  RefreshCw,
} from "lucide-react";

import {
  addDepartment,
  clearDepartmentFeedback,
  editDepartment,
  fetchDepartments,
  removeDepartment,
} from "../../../redux/features/departments/departmentSlice";

import DepartmentForm from "./DepartmentForm.jsx";
import DepartmentDetails from "./DepartmentDetails.jsx";
import DeleteDepartment from "./DeleteDepartment.jsx";

import "./Departments.css";

const departmentCode = (id) =>
  `DEP${String(id).padStart(3, "0")}`;

const formatDepartment = (department) => ({
  ...department,
  code: departmentCode(department.id),
  name: department.department_name,
  headId: department.head_employee_id ?? "",
  headName: department.head_employee_name || "",
  establishedDate: department.established_date || "",
  location: department.location || "",
  description: department.description || "",
  employeeCount: department.employee_count || 0,
});

const formatEmployee = (employee) => ({
  id: employee.id,
  employeeCode: employee.employee_id,
  name: employee.full_name,
  departmentId: employee.department_id,
  department: employee.department_name || "",
  designation: employee.designation || "",
  status: employee.is_active ? "Active" : "Inactive",
});

const toDepartmentPayload = (department) => ({
  department_name: department.name.trim(),
  description: department.description.trim() || null,
  location: department.location.trim() || null,
  established_date: department.establishedDate || null,
  head_employee_id: department.headId
    ? Number(department.headId)
    : null,
});

function Departments() {
  const dispatch = useDispatch();
  const {
    departments: departmentRecords,
    employees: employeeRecords,
    loading,
    saving,
    error,
    successMessage,
  } = useSelector((state) => state.departments);

  const departments = departmentRecords.map(formatDepartment);
  const employees = employeeRecords.map(formatEmployee);
  const [searchTerm, setSearchTerm] = useState("");
  const [headFilter, setHeadFilter] = useState("all");
  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedDepartment, setSelectedDepartment] =
    useState(null);
  const [editingDepartment, setEditingDepartment] =
    useState(null);
  const [deletingDepartment, setDeletingDepartment] =
    useState(null);

  useEffect(() => {
    dispatch(fetchDepartments());
  }, [dispatch]);

  useEffect(() => {
    if (!successMessage) return undefined;
    const timer = setTimeout(
      () => dispatch(clearDepartmentFeedback()),
      4000
    );
    return () => clearTimeout(timer);
  }, [dispatch, successMessage]);

  const clearFeedback = () =>
    dispatch(clearDepartmentFeedback());
  const handleAddDepartment = async (department) => {
    await dispatch(
      addDepartment(toDepartmentPayload(department))
    ).unwrap();
    setShowAddForm(false);
  };
  const handleUpdateDepartment = async (department) => {
    if (!editingDepartment?.id) {
      throw new Error("Department ID is missing.");
    }
    await dispatch(
      editDepartment({
        id: editingDepartment.id,
        data: toDepartmentPayload(department),
      })
    ).unwrap();
    setEditingDepartment(null);
  };
  const confirmDeleteDepartment = async (departmentId) => {
    await dispatch(removeDepartment(departmentId)).unwrap();
    setDeletingDepartment(null);
  };
  const getEmployeeCount = (department) =>
    department.employeeCount;
  const getDepartmentHead = (department) =>
    department.headName
      ? { name: department.headName }
      : null;

  const totalDepartments = departments.length;
  const totalEmployees = employees.length;
  const assignedHeads = departments.filter(
    (department) => Boolean(department.headName)
  ).length;
  const unassignedHeads = totalDepartments - assignedHeads;
  const stats = [
    {
      id: 1,
      title: "Total Departments",
      value: totalDepartments,
      icon: Building2,
      color: "teal",
    },
    {
      id: 2,
      title: "Total Employees",
      value: totalEmployees,
      icon: Users,
      color: "blue",
    },
    {
      id: 3,
      title: "Assigned Heads",
      value: assignedHeads,
      icon: UserCheck,
      color: "green",
    },
    {
      id: 4,
      title: "Unassigned Heads",
      value: unassignedHeads,
      icon: UserRound,
      color: "orange",
    },
  ];

  // SEARCH DEPARTMENTS

  const filteredDepartments = departments.filter(
    (department) => {
      const search = searchTerm.trim().toLowerCase();
      const matchesSearch = (
        department.name
          .toLowerCase()
          .includes(search)
        || department.code
          .toLowerCase()
          .includes(search)
        || department.headName
          .toLowerCase()
          .includes(search)
        || (department.location || "")
          .toLowerCase()
          .includes(search)
        || department.description
          .toLowerCase()
          .includes(search)
      );
      const matchesHead = headFilter === "all" ||
        (headFilter === "assigned" && Boolean(department.headName)) ||
        (headFilter === "unassigned" && !department.headName);
      return matchesSearch && matchesHead;
    }
  );

  return (

    <div className="ws-departments">

      {/* PAGE HEADING */}

      <div className="ws-departments-heading">

        <div>

          <h1>Department Management</h1>

          <p>
            Organize and manage your departments
          </p>

        </div>

        <button
          type="button"
          className="ws-add-department"
          onClick={() => {
            clearFeedback();
            setShowAddForm(true);
          }}
          disabled={loading || saving}
        >
          <Plus size={19} />

          Add Department

        </button>

      </div>

      {loading && (
        <p role="status" className="ws-department-feedback">
          <Loader2 size={17} className="ws-department-spinner" />
          Loading departments and employees...
        </p>
      )}

      {saving && (
        <p role="status" className="ws-department-feedback">
          <Loader2 size={17} className="ws-department-spinner" />
          Saving department changes...
        </p>
      )}

      {successMessage && (
        <p role="status" className="ws-department-success">
          {successMessage}
        </p>
      )}

      {error && (
        <div role="alert" className="ws-department-error">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => dispatch(fetchDepartments())}
            disabled={loading}
          >
            <RefreshCw size={15} />
            Retry
          </button>
        </div>
      )}

      {/* SUMMARY CARDS */}

      <div className="ws-department-stats">

        {stats.map((stat) => {

          const Icon = stat.icon;

          return (

            <div
              key={stat.id}
              className={`ws-department-stat ${stat.color}`}
            >

              <div className="ws-department-stat-icon">

                <Icon size={25} />

              </div>

              <div>

                <p>{stat.title}</p>

                <h2>{loading || error ? "--" : stat.value}</h2>

              </div>

            </div>

          );
        })}

      </div>

      {/* DEPARTMENT TABLE */}

      <div className="ws-department-table-card">

        {/* TABLE HEADING */}

        <div className="ws-department-table-heading">

          <div>

            <h2>All Departments</h2>

            <p>
              View and manage department information
            </p>

          </div>

          {/* SEARCH BOX */}

          <div className="ws-department-filters">
            <div className="ws-department-search">

              <Search size={19} />

              <input
                type="search"
                placeholder="Search departments..."
                aria-label="Search departments"
                value={searchTerm}
                onChange={(e) =>
                  setSearchTerm(e.target.value)
                }
              />

            </div>
            <select
              aria-label="Filter by department head"
              value={headFilter}
              onChange={(event) => setHeadFilter(event.target.value)}
            >
              <option value="all">All Departments</option>
              <option value="assigned">Head Assigned</option>
              <option value="unassigned">Head Unassigned</option>
            </select>
          </div>

        </div>

        {/* TABLE CONTENT */}

        <div className="ws-department-table-wrapper">

          <table className="ws-department-table">

            <thead>

              <tr>

                <th>Department</th>

                <th>Department Head</th>

                <th>Employees</th>

                <th>Location</th>

                <th>Actions</th>

              </tr>

            </thead>

            <tbody>

              {filteredDepartments.length > 0 ? (

                filteredDepartments.map((department) => {

                  const employeeCount =
                    getEmployeeCount(department);

                  const head = getDepartmentHead(department);

                  return (

                    <tr key={department.id}>

                      {/* DEPARTMENT NAME */}

                      <td>

                        <div className="ws-department-info">

                          <div className="ws-department-avatar">

                            <Building2 size={21} />

                          </div>

                          <div className="ws-department-name">

                            <h4>{department.name}</h4>

                            <span>{department.code}</span>

                          </div>

                        </div>

                      </td>

                      {/* DEPARTMENT HEAD */}

                      <td>

                        <span
                          className={`ws-department-head ${
                            head ? "assigned" : "unassigned"
                          }`}
                        >

                          <UserRound size={15} />

                          {head ? head.name : "Unassigned"}

                        </span>

                      </td>

                      {/* EMPLOYEE COUNT */}

                      <td>

                        <span className="ws-department-count">

                          <Users size={16} />

                          {employeeCount}

                        </span>

                      </td>

                      {/* LOCATION */}

                      <td>

                        {department.location ||
                          "Not specified"}

                      </td>

                      {/* ACTION BUTTONS */}

                      <td>

                        <div className="ws-department-actions">

                          {/* VIEW BUTTON */}

                          <button
                            type="button"
                            className="ws-dept-view-btn"
                            title="View Department"
                            aria-label="View Department"
                            disabled={loading || saving}
                            onClick={() =>
                              setSelectedDepartment(department)
                            }
                          >

                            <Eye size={17} />

                          </button>

                          {/* EDIT BUTTON */}

                          <button
                            type="button"
                            className="ws-dept-edit-btn"
                            title="Edit Department"
                            aria-label="Edit Department"
                            disabled={loading || saving}
                            onClick={() => {
                              clearFeedback();
                              setEditingDepartment(department);
                            }}
                          >

                            <Pencil size={17} />

                          </button>

                          {/* DELETE BUTTON */}

                          <button
                            type="button"
                            className="ws-dept-delete-btn"
                            title="Delete Department"
                            aria-label="Delete Department"
                            disabled={loading || saving}
                            onClick={() => {
                              clearFeedback();
                              setDeletingDepartment(department);
                            }}
                          >

                            <Trash2 size={17} />

                          </button>

                        </div>

                      </td>

                    </tr>

                  );
                })

              ) : (

                <tr>

                  <td colSpan={5}>

                    <div className="ws-department-empty">

                      <Building2 size={40} />

                      <h3>No departments found</h3>

                      <p>

                        {searchTerm.trim()
                          ? "Try searching with a different keyword."
                          : "Add a department to get started."}

                      </p>

                    </div>

                  </td>

                </tr>

              )}

            </tbody>

          </table>

        </div>

        {/* TABLE FOOTER */}

        <div className="ws-department-table-footer">

          {loading
            ? "Loading departments..."
            : `Showing ${filteredDepartments.length} of ${totalDepartments} departments`}

        </div>

      </div>

      {/* ADD DEPARTMENT MODAL */}

      {showAddForm && (

        <DepartmentForm
          departmentId="Assigned on save"
          departments={departments}
          employees={employees}
          onClose={() => setShowAddForm(false)}
          onSave={handleAddDepartment}
        />

      )}

      {/* VIEW DEPARTMENT MODAL */}

      {selectedDepartment && (

        <DepartmentDetails
          department={selectedDepartment}
          employees={employees}
          onClose={() => setSelectedDepartment(null)}
        />

      )}

      {/* EDIT DEPARTMENT MODAL */}

      {editingDepartment && (

        <DepartmentForm
          key={editingDepartment.id}
          departmentId={editingDepartment.code}
          departments={departments}
          employees={employees}
          editingDepartment={editingDepartment}
          onClose={() => setEditingDepartment(null)}
          onSave={handleUpdateDepartment}
        />

      )}

      {/* DELETE DEPARTMENT MODAL */}

      {deletingDepartment && (

        <DeleteDepartment
          department={deletingDepartment}
          employeeCount={getEmployeeCount(deletingDepartment)}
          onClose={() => setDeletingDepartment(null)}
          onConfirm={confirmDeleteDepartment}
          saving={saving}
        />

      )}

    </div>

  );
}

export default Departments;
