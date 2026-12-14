import {
  saveEmployeeAccount,
  deleteEmployeeAccount,
} from "../../../data/authStorage";
import { useState, useEffect } from "react";

import {
  Users,
  UserCheck,
  UserX,
  Building2,
  Plus,
  Eye,
  Pencil,
  Trash2,
} from "lucide-react";

import initialEmployees from "./EmployeeData";
import EmployeeForm from "./EmployeeForm.jsx";
import EmployeeDetails from "./EmployeeDetails.jsx";
import DeleteEmployee from "./DeleteEmployee.jsx";

import "./Employees.css";
import { createEmployee } from "../../../api/employeeApi";
function Employees() {

  // ========================================
  // LOAD EMPLOYEES FROM LOCAL STORAGE
  // ========================================

  const [employees, setEmployees] = useState(() => {
    try {
      const savedEmployees = localStorage.getItem(
        "ws_employees"
      );

      if (savedEmployees) {
        const parsed = JSON.parse(savedEmployees);

        if (Array.isArray(parsed)) {
          return parsed;
        }
      }
    } catch (error) {
      console.error("Error loading employees:", error);
    }

    return initialEmployees;
  });

  // ========================================
  // MODAL STATES
  // ========================================

  const [showAddForm, setShowAddForm] = useState(false);

  const [selectedEmployee, setSelectedEmployee] =
    useState(null);

  const [editingEmployee, setEditingEmployee] =
    useState(null);

  const [deletingEmployee, setDeletingEmployee] =
    useState(null);

  // ========================================
  // SAVE EMPLOYEES TO LOCAL STORAGE
  // ========================================

  useEffect(() => {
    try {
      localStorage.setItem(
        "ws_employees",
        JSON.stringify(employees)
      );
    } catch (error) {
      console.error("Error saving employees:", error);
    }
  }, [employees]);

  // ========================================
  // EMPLOYEE STATISTICS
  // ========================================

  const totalEmployees = employees.length;

  const activeEmployees = employees.filter(
    (employee) => employee.status === "Active"
  ).length;

  const inactiveEmployees = employees.filter(
    (employee) => employee.status === "Inactive"
  ).length;

  const totalDepartments = new Set(
    employees.map((employee) => employee.department)
  ).size;

  // ========================================
  // SUMMARY CARDS
  // ========================================

  const stats = [
    {
      id: 1,
      title: "Total Employees",
      value: totalEmployees,
      icon: Users,
      color: "teal",
    },
    {
      id: 2,
      title: "Active Employees",
      value: activeEmployees,
      icon: UserCheck,
      color: "green",
    },
    {
      id: 3,
      title: "Inactive Employees",
      value: inactiveEmployees,
      icon: UserX,
      color: "red",
    },
    {
      id: 4,
      title: "Departments",
      value: totalDepartments,
      icon: Building2,
      color: "blue",
    },
  ];

  // ========================================
  // AVATAR INITIALS
  // ========================================

  const getInitials = (name) => {
    return name
      .trim()
      .split(/\s+/)
      .map((word) => word[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  };

  // ========================================
  // GENERATE EMPLOYEE ID
  // ========================================

  const generateEmployeeId = () => {
    const maxId = employees.reduce((max, employee) => {
      const number = Number(
        employee.id.replace("EMP", "")
      );

      return Number.isFinite(number)
        ? Math.max(max, number)
        : max;
    }, 0);

    return `EMP${String(maxId + 1).padStart(3, "0")}`;
  };
const handleAddEmployee = async (newEmployee) => {
  try {
    // Save employee details in MySQL through backend
    const response = await createEmployee(newEmployee);

    const {
      password,
      confirmPassword,
      ...employeeDetails
    } = newEmployee;

    setEmployees((prev) => [
      ...prev,
      employeeDetails,
    ]);

    setShowAddForm(false);

    alert(response.message);

  } catch (error) {
    console.error("Employee creation error:", error);
    alert(error.message || "Unable to create employee account");
  }
};

  // ========================================
  // VIEW EMPLOYEE
  // ========================================

  const handleViewEmployee = (employee) => {
    setSelectedEmployee(employee);
  };

  // ========================================
  // EDIT EMPLOYEE
  // ========================================

  const handleEditEmployee = (employee) => {
    setEditingEmployee(employee);
  };

  // ========================================
  // UPDATE EMPLOYEE
  // ========================================

 const handleUpdateEmployee = (updatedEmployee) => {
  try {
    saveEmployeeAccount(updatedEmployee);

    const {
      password,
      confirmPassword,
      ...employeeDetails
    } = updatedEmployee;

    setEmployees((prev) =>
      prev.map((employee) =>
        employee.id === employeeDetails.id
          ? employeeDetails
          : employee
      )
    );

    setEditingEmployee(null);

  } catch (error) {
    console.error(error);
    alert("Unable to update employee account");
  }
};
  // ========================================
  // OPEN DELETE CONFIRMATION
  // ========================================

  const handleDeleteEmployee = (employee) => {
    setDeletingEmployee(employee);
  };

  // ========================================
  // CONFIRM DELETE EMPLOYEE
  // ========================================
const confirmDeleteEmployee = (employeeId) => {
  try {
    deleteEmployeeAccount(employeeId);

    setEmployees((prev) =>
      prev.filter(
        (employee) => employee.id !== employeeId
      )
    );

    setDeletingEmployee(null);

  } catch (error) {
    console.error(error);
    alert("Unable to delete employee account");
  }
};
 

  return (
    <div className="ws-employees">

      {/* PAGE HEADING */}

      <div className="ws-employees-heading">

        <div>
          <h1>Employee Management</h1>
          <p>Manage and monitor your workforce</p>
        </div>

        <button
          className="ws-add-employee"
          onClick={() => setShowAddForm(true)}
        >
          <Plus size={19} />
          Add Employee
        </button>

      </div>

      {/* SUMMARY CARDS */}

      <div className="ws-employee-stats">

        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.id}
              className={`ws-employee-stat ${stat.color}`}
            >

              <div className="ws-employee-stat-icon">
                <Icon size={24} />
              </div>

              <div>
                <p>{stat.title}</p>
                <h2>{stat.value}</h2>
              </div>

            </div>
          );
        })}

      </div>

      {/* EMPLOYEE TABLE */}

      <div className="ws-employee-table-card">

        <div className="ws-employee-table-heading">
          <h2>All Employees</h2>
          <p>View and manage employee information</p>
        </div>

        <div className="ws-employee-table-wrapper">

          <table className="ws-employee-table">

            <thead>
              <tr>
                <th>Employee</th>
                <th>Department</th>
                <th>Designation</th>
                <th>Employment Type</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>

              {employees.length > 0 ? (

                employees.map((employee) => (
                  <tr key={employee.id}>

                    <td>
                      <div className="ws-employee-info">

                        <div className="ws-employee-avatar">
                          {getInitials(employee.name)}
                        </div>

                        <div className="ws-employee-name">
                          <h4>{employee.name}</h4>
                          <span>{employee.id}</span>
                        </div>

                      </div>
                    </td>

                    <td>{employee.department}</td>

                    <td>{employee.designation}</td>

                    <td>{employee.employmentType}</td>

                    <td>
                      <span
                        className={`ws-employee-status ${
                          employee.status.toLowerCase()
                        }`}
                      >
                        <span className="ws-employee-status-dot" />

                        {employee.status}
                      </span>
                    </td>

                    {/* ACTION BUTTONS */}

                    <td>
                      <div className="ws-employee-actions">

                        {/* VIEW */}

                        <button
                          className="ws-view-btn"
                          title="View Employee"
                          aria-label="View employee"
                          onClick={() =>
                            handleViewEmployee(employee)
                          }
                        >
                          <Eye size={17} />
                        </button>

                        {/* EDIT */}

                        <button
                          className="ws-edit-btn"
                          title="Edit Employee"
                          aria-label="Edit employee"
                          onClick={() =>
                            handleEditEmployee(employee)
                          }
                        >
                          <Pencil size={17} />
                        </button>

                        {/* DELETE */}

                        <button
                          className="ws-delete-btn"
                          title="Delete Employee"
                          aria-label="Delete employee"
                          onClick={() =>
                            handleDeleteEmployee(employee)
                          }
                        >
                          <Trash2 size={17} />
                        </button>

                      </div>
                    </td>

                  </tr>
                ))

              ) : (

                <tr>
                  <td
                    colSpan={6}
                    style={{
                      textAlign: "center",
                      padding: "30px",
                      color: "#64748b",
                    }}
                  >
                    No employees found
                  </td>
                </tr>

              )}

            </tbody>

          </table>

        </div>

        <div className="ws-employee-table-footer">
          Showing {employees.length} employees
        </div>

      </div>

      {/* ADD EMPLOYEE MODAL */}

      {showAddForm && (
        <EmployeeForm
          employeeId={generateEmployeeId()}
          employees={employees}
          onClose={() => setShowAddForm(false)}
          onSave={handleAddEmployee}
        />
      )}

      {/* VIEW EMPLOYEE MODAL */}

      {selectedEmployee && (
        <EmployeeDetails
          employee={selectedEmployee}
          onClose={() => setSelectedEmployee(null)}
        />
      )}

      {/* EDIT EMPLOYEE MODAL */}

      {editingEmployee && (
        <EmployeeForm
          key={editingEmployee.id}
          employeeId={editingEmployee.id}
          employees={employees}
          editingEmployee={editingEmployee}
          onClose={() => setEditingEmployee(null)}
          onSave={handleUpdateEmployee}
        />
      )}

      {/* DELETE EMPLOYEE MODAL */}

      {deletingEmployee && (
        <DeleteEmployee
          employee={deletingEmployee}
          onClose={() => setDeletingEmployee(null)}
          onConfirm={confirmDeleteEmployee}
        />
      )}

    </div>
  );
}

export default Employees;
