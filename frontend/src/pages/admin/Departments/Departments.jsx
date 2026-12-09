
import { useState, useEffect } from "react";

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
} from "lucide-react";

import DepartmentForm from "./DepartmentForm.jsx";
import DepartmentDetails from "./DepartmentDetails.jsx";
import DeleteDepartment from "./DeleteDepartment.jsx";

import initialDepartments from "./DepartmentData";
import initialEmployees from "../Employees/EmployeeData";

import "./Departments.css";

function Departments() {

  // LOAD DEPARTMENTS

  const [departments, setDepartments] = useState(() => {
    try {
      const saved = localStorage.getItem("ws_departments");

      if (saved) {
        const parsed = JSON.parse(saved);

        if (Array.isArray(parsed)) {
          return parsed;
        }
      }

      return initialDepartments;

    } catch (error) {
      console.error(error);
      return initialDepartments;
    }
  });

  // LOAD EMPLOYEES

  const [employees, setEmployees] = useState(() => {
    try {
      const saved = localStorage.getItem("ws_employees");

      if (saved) {
        const parsed = JSON.parse(saved);

        if (Array.isArray(parsed)) {
          return parsed;
        }
      }

      return initialEmployees;

    } catch (error) {
      console.error(error);
      return initialEmployees;
    }
  });

  // STATES

  const [searchTerm, setSearchTerm] = useState("");

  const [showAddForm, setShowAddForm] = useState(false);

  const [selectedDepartment, setSelectedDepartment] =
    useState(null);

  const [editingDepartment, setEditingDepartment] =
    useState(null);

  const [deletingDepartment, setDeletingDepartment] =
    useState(null);

  // SAVE DEPARTMENTS IN LOCAL STORAGE

  useEffect(() => {
    try {
      localStorage.setItem(
        "ws_departments",
        JSON.stringify(departments)
      );

    } catch (error) {
      console.error("Unable to save departments:", error);
    }
  }, [departments]);

  // GENERATE DEPARTMENT ID

  const generateDepartmentId = () => {

    const maxId = departments.reduce(
      (max, department) => {

        const number = Number(
          department.id.replace("DEP", "")
        );

        return Number.isFinite(number)
          ? Math.max(max, number)
          : max;
      },
      0
    );

    return `DEP${String(maxId + 1).padStart(3, "0")}`;
  };

  // ADD DEPARTMENT

  const handleAddDepartment = (newDepartment) => {

    setDepartments((prev) => [
      ...prev,
      newDepartment,
    ]);

    setShowAddForm(false);
  };

  // VIEW DEPARTMENT

  const handleViewDepartment = (department) => {

    setSelectedDepartment(department);
  };

  // EDIT DEPARTMENT

  const handleEditDepartment = (department) => {

    setEditingDepartment(department);
  };

  // UPDATE DEPARTMENT

  const handleUpdateDepartment = (updatedDepartment) => {

    const oldDepartment = departments.find(
      (department) =>
        department.id === updatedDepartment.id
    );

    if (!oldDepartment) return;

    // UPDATE EMPLOYEES WHEN DEPARTMENT NAME CHANGES

    if (oldDepartment.name !== updatedDepartment.name) {

      const updatedEmployees = employees.map(
        (employee) =>
          employee.department === oldDepartment.name
            ? {
                ...employee,
                department: updatedDepartment.name,
              }
            : employee
      );

      try {

        localStorage.setItem(
          "ws_employees",
          JSON.stringify(updatedEmployees)
        );

        setEmployees(updatedEmployees);

      } catch (error) {

        console.error(error);

        alert("Unable to update employee records");

        return;
      }
    }

    // UPDATE DEPARTMENT RECORD

    setDepartments((prev) =>
      prev.map((department) =>
        department.id === updatedDepartment.id
          ? updatedDepartment
          : department
      )
    );

    // CLOSE EDIT MODAL

    setEditingDepartment(null);
  };

  // OPEN DELETE DEPARTMENT MODAL

  const handleDeleteDepartment = (department) => {

    setDeletingDepartment(department);
  };

  // CONFIRM DELETE DEPARTMENT

  const confirmDeleteDepartment = (departmentId) => {

    const department = departments.find(
      (item) => item.id === departmentId
    );

    if (!department) return;

    try {

      // GET LATEST EMPLOYEE RECORDS

      const savedEmployees =
        localStorage.getItem("ws_employees");

      const latestEmployees = savedEmployees
        ? JSON.parse(savedEmployees)
        : employees;

      if (!Array.isArray(latestEmployees)) {
        throw new Error("Invalid employee records");
      }

      // CHECK IF DEPARTMENT CONTAINS EMPLOYEES

      const hasEmployees = latestEmployees.some(
        (employee) =>
          employee.department === department.name
      );

      // PREVENT DELETION IF EMPLOYEES EXIST

      if (hasEmployees) {

        setEmployees(latestEmployees);

        return;
      }

      // REMOVE SELECTED DEPARTMENT

      const updatedDepartments = departments.filter(
        (item) => item.id !== departmentId
      );

      // SAVE UPDATED DEPARTMENTS

      localStorage.setItem(
        "ws_departments",
        JSON.stringify(updatedDepartments)
      );

      // UPDATE STATE

      setDepartments(updatedDepartments);

      // CLOSE DELETE MODAL

      setDeletingDepartment(null);

    } catch (error) {

      console.error("Delete department error:", error);

      alert("Unable to delete department");
    }
  };

  // GET EMPLOYEE COUNT

  const getEmployeeCount = (departmentName) => {

    return employees.filter(
      (employee) =>
        employee.department === departmentName
    ).length;
  };

  // GET VALID DEPARTMENT HEAD

  const getDepartmentHead = (headId, departmentName) => {

    return employees.find(
      (employee) =>
        employee.id === headId &&
        employee.department === departmentName &&
        employee.status === "Active"
    );
  };

  // SUMMARY CARD CALCULATIONS

  const totalDepartments = departments.length;

  const totalEmployees = employees.length;

  const assignedHeads = departments.filter(
    (department) =>
      Boolean(
        getDepartmentHead(
          department.headId,
          department.name
        )
      )
  ).length;

  const unassignedHeads =
    totalDepartments - assignedHeads;

  // SUMMARY CARD DATA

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

      const head = getDepartmentHead(
        department.headId,
        department.name
      );

      return (

        department.name
          .toLowerCase()
          .includes(search) ||

        department.id
          .toLowerCase()
          .includes(search) ||

        (head?.name || "Unassigned")
          .toLowerCase()
          .includes(search) ||

        (department.location || "")
          .toLowerCase()
          .includes(search)
      );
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
          onClick={() => setShowAddForm(true)}
        >
          <Plus size={19} />

          Add Department

        </button>

      </div>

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

                <h2>{stat.value}</h2>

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
                    getEmployeeCount(department.name);

                  const head = getDepartmentHead(
                    department.headId,
                    department.name
                  );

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

                            <span>{department.id}</span>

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
                            onClick={() =>
                              handleViewDepartment(department)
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
                            onClick={() =>
                              handleEditDepartment(department)
                            }
                          >

                            <Pencil size={17} />

                          </button>

                          {/* DELETE BUTTON */}

                          <button
                            type="button"
                            className="ws-dept-delete-btn"
                            title="Delete Department"
                            aria-label="Delete Department"
                            onClick={() =>
                              handleDeleteDepartment(department)
                            }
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

          Showing {filteredDepartments.length} of{" "}
          {totalDepartments} departments

        </div>

      </div>

      {/* ADD DEPARTMENT MODAL */}

      {showAddForm && (

        <DepartmentForm
          departmentId={generateDepartmentId()}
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
          departmentId={editingDepartment.id}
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
          employeeCount={getEmployeeCount(
            deletingDepartment.name
          )}
          onClose={() => setDeletingDepartment(null)}
          onConfirm={confirmDeleteDepartment}
        />

      )}

    </div>

  );
}

export default Departments;
