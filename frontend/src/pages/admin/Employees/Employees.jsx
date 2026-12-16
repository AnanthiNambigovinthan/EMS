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

import {
  getAllEmployeesAPI,
  getEmployeeStatsAPI,
  getEmployeeByIdAPI,
  createEmployeeAPI,
  updateEmployeeAPI,
  deactivateEmployeeAPI,
} from "../../../api/adminEmployeeApi";

import EmployeeForm from "./EmployeeForm.jsx";
import EmployeeDetails from "./EmployeeDetails.jsx";
import DeleteEmployee from "./DeleteEmployee.jsx";

import "./Employees.css";

// ========================================
// FORMAT BACKEND EMPLOYEE DATA
// ========================================

const formatEmployee = (employee) => ({
  dbId: employee.id,
  id: employee.employee_id,
  name: employee.full_name,
  email: employee.email,
  username: employee.username,
  phone: employee.phone || "",
  departmentId: employee.department_id,
  department: employee.department_name || "Unassigned",
  designation: employee.designation || "",
  joiningDate: employee.joining_date || "",
  employmentType: employee.employment_type || "",
  dateOfBirth: employee.date_of_birth || "",
  gender: employee.gender || "",
  address: employee.address || "",
  status: employee.is_active ? "Active" : "Inactive",
});

function Employees() {

  // ========================================
  // EMPLOYEE STATES
  // ========================================

  const [employees, setEmployees] = useState([]);

  const [employeeStats, setEmployeeStats] = useState({
    total_employees: 0,
    active_employees: 0,
    inactive_employees: 0,
    total_departments: 0,
  });

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [actionLoading, setActionLoading] =
    useState(false);

  const [successMessage, setSuccessMessage] =
    useState("");

  // ========================================
  // MODAL STATES
  // ========================================

  const [showAddForm, setShowAddForm] =
    useState(false);

  const [selectedEmployee, setSelectedEmployee] =
    useState(null);

  const [editingEmployee, setEditingEmployee] =
    useState(null);

  const [deactivatingEmployee, setDeactivatingEmployee] =
    useState(null);

  // ========================================
  // LOAD EMPLOYEES AND STATISTICS
  // ========================================

  useEffect(() => {

    let cancelled = false;

    const loadEmployees = async () => {

      try {

        setLoading(true);

        setError("");

        const [employeeData, statsData] =
          await Promise.all([
            getAllEmployeesAPI(),
            getEmployeeStatsAPI(),
          ]);

        if (!cancelled) {

          setEmployees(
            employeeData.map(formatEmployee)
          );

          setEmployeeStats(statsData);
        }

      } catch (error) {

        if (!cancelled) {

          setError(
            error.message ||
            "Unable to load employees"
          );
        }

      } finally {

        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadEmployees();

    return () => {
      cancelled = true;
    };

  }, []);

  // ========================================
  // REFRESH EMPLOYEES AND STATISTICS
  // ========================================

  const refreshEmployees = async () => {

    try {

      setLoading(true);

      setError("");

      const [employeeData, statsData] =
        await Promise.all([
          getAllEmployeesAPI(),
          getEmployeeStatsAPI(),
        ]);

      setEmployees(
        employeeData.map(formatEmployee)
      );

      setEmployeeStats(statsData);

    } catch (error) {

      setError(
        error.message ||
        "Unable to refresh employees"
      );

    } finally {

      setLoading(false);
    }
  };

  // ========================================
  // SUCCESS MESSAGE TIMER
  // ========================================

  useEffect(() => {

    if (!successMessage) return;

    const timer = setTimeout(() => {
      setSuccessMessage("");
    }, 4000);

    return () => clearTimeout(timer);

  }, [successMessage]);

  // ========================================
  // SUMMARY CARDS
  // ========================================

  const stats = [
    {
      id: 1,
      title: "Total Employees",
      value: employeeStats.total_employees,
      icon: Users,
      color: "teal",
    },
    {
      id: 2,
      title: "Active Employees",
      value: employeeStats.active_employees,
      icon: UserCheck,
      color: "green",
    },
    {
      id: 3,
      title: "Inactive Employees",
      value: employeeStats.inactive_employees,
      icon: UserX,
      color: "red",
    },
    {
      id: 4,
      title: "Departments",
      value: employeeStats.total_departments,
      icon: Building2,
      color: "blue",
    },
  ];

  // ========================================
  // AVATAR INITIALS
  // ========================================

  const getInitials = (name = "") => {

    return name
      .trim()
      .split(/\s+/)
      .map((word) => word[0] || "")
      .join("")
      .slice(0, 2)
      .toUpperCase();
  };

  // ========================================
  // GENERATE EMPLOYEE ID
  // ========================================

  const generateEmployeeId = () => {

    const maxId = employees.reduce(
      (max, employee) => {

        const match =
          employee.id.match(/^EMP(\d+)$/i);

        if (!match) {
          return max;
        }

        const number = Number(match[1]);

        return Math.max(max, number);

      }, 0
    );

    return `EMP${String(maxId + 1).padStart(3, "0")}`;
  };

  // ========================================
  // ADD EMPLOYEE
  // ========================================

  const handleAddEmployee = async (payload) => {

    await createEmployeeAPI(payload);

    setShowAddForm(false);

    setSuccessMessage(
      "Employee created successfully"
    );

    await refreshEmployees();
  };

  // ========================================
  // VIEW EMPLOYEE
  // ========================================

  const handleViewEmployee = async (employee) => {

    try {

      setActionLoading(true);

      const data = await getEmployeeByIdAPI(
        employee.dbId
      );

      setSelectedEmployee(
        formatEmployee(data)
      );

    } catch (error) {

      alert(
        error.message ||
        "Unable to load employee details"
      );

    } finally {

      setActionLoading(false);
    }
  };

  // ========================================
  // OPEN EDIT EMPLOYEE FORM
  // ========================================

  const handleEditEmployee = async (employee) => {

    try {

      setActionLoading(true);

      setSuccessMessage("");

      const data = await getEmployeeByIdAPI(
        employee.dbId
      );

      setEditingEmployee(
        formatEmployee(data)
      );

    } catch (error) {

      alert(
        error.message ||
        "Unable to load employee for editing"
      );

    } finally {

      setActionLoading(false);
    }
  };

  // ========================================
  // UPDATE EMPLOYEE
  // ========================================

  const handleUpdateEmployee = async (payload) => {

    if (!editingEmployee?.dbId) {

      throw new Error("Employee ID is missing");
    }

    await updateEmployeeAPI(
      editingEmployee.dbId,
      payload
    );

    setEditingEmployee(null);

    setSuccessMessage(
      "Employee updated successfully"
    );

    await refreshEmployees();
  };

  // ========================================
  // OPEN DEACTIVATION CONFIRMATION
  // ========================================

  const handleDeactivateClick = (employee) => {

    if (employee.status === "Inactive") {
      return;
    }

    setSuccessMessage("");

    setDeactivatingEmployee(employee);
  };

  // ========================================
  // DEACTIVATE EMPLOYEE
  // ========================================

  const handleDeactivateEmployee = async (
    employeeDbId
  ) => {

    if (
      !employeeDbId ||
      employeeDbId !== deactivatingEmployee?.dbId
    ) {

      throw new Error("Invalid employee ID");
    }

    // Backend checks active tasks and projects.
    // If validation fails, the API throws an error.
    // The confirmation modal remains open.

    await deactivateEmployeeAPI(employeeDbId);

    // Close modal only after successful response.

    setDeactivatingEmployee(null);

    setSuccessMessage(
      "Employee deactivated successfully"
    );

    // Reload employee list and summary cards.

    await refreshEmployees();
  };

  // ========================================
  // PAGE UI
  // ========================================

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
          onClick={() => {

            setSuccessMessage("");

            setShowAddForm(true);
          }}
          disabled={
            loading ||
            actionLoading ||
            Boolean(error)
          }
        >

          <Plus size={19} />

          Add Employee

        </button>

      </div>

      {/* SUCCESS MESSAGE */}

      {successMessage && (
        <div
          role="status"
          style={{
            padding: "15px",
            marginBottom: "20px",
            background: "#f0fdf4",
            color: "#15803d",
            border: "1px solid #bbf7d0",
            borderRadius: "8px",
          }}
        >
          {successMessage}
        </div>
      )}

      {/* ERROR MESSAGE */}

      {error && (
        <div
          role="alert"
          style={{
            padding: "15px",
            marginBottom: "20px",
            background: "#fef2f2",
            color: "#b91c1c",
            border: "1px solid #fecaca",
            borderRadius: "8px",
          }}
        >

          {error}

          <button
            type="button"
            onClick={refreshEmployees}
            disabled={loading}
            style={{
              marginLeft: "15px",
              cursor: "pointer",
            }}
          >
            Retry
          </button>

        </div>
      )}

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

                <h2>
                  {loading || error
                    ? "--"
                    : stat.value}
                </h2>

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

              {loading ? (

                <tr>

                  <td
                    colSpan={6}
                    style={{
                      textAlign: "center",
                      padding: "30px",
                    }}
                  >
                    Loading employees...
                  </td>

                </tr>

              ) : error ? (

                <tr>

                  <td
                    colSpan={6}
                    style={{
                      textAlign: "center",
                      padding: "30px",
                      color: "#b91c1c",
                    }}
                  >
                    Unable to load employee records
                  </td>

                </tr>

              ) : employees.length > 0 ? (

                employees.map((employee) => (

                  <tr key={employee.dbId}>

                    {/* EMPLOYEE INFORMATION */}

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

                    {/* DEPARTMENT */}

                    <td>
                      {employee.department}
                    </td>

                    {/* DESIGNATION */}

                    <td>
                      {employee.designation || "--"}
                    </td>

                    {/* EMPLOYMENT TYPE */}

                    <td>
                      {employee.employmentType || "--"}
                    </td>

                    {/* STATUS */}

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

                        {/* VIEW EMPLOYEE */}

                        <button
                          type="button"
                          className="ws-view-btn"
                          title="View Employee"
                          aria-label="View employee"
                          disabled={actionLoading}
                          onClick={() =>
                            handleViewEmployee(employee)
                          }
                        >

                          <Eye size={17} />

                        </button>

                        {/* EDIT EMPLOYEE */}

                        <button
                          type="button"
                          className="ws-edit-btn"
                          title="Edit Employee"
                          aria-label="Edit employee"
                          disabled={actionLoading}
                          onClick={() =>
                            handleEditEmployee(employee)
                          }
                        >

                          <Pencil size={17} />

                        </button>

                        {/* DEACTIVATE EMPLOYEE */}

                        <button
                          type="button"
                          className="ws-delete-btn"
                          title={
                            employee.status === "Inactive"
                              ? "Employee is already inactive"
                              : "Deactivate Employee"
                          }
                          aria-label="Deactivate employee"
                          disabled={
                            actionLoading ||
                            employee.status === "Inactive"
                          }
                          onClick={() =>
                            handleDeactivateClick(employee)
                          }
                          style={
                            employee.status === "Inactive"
                              ? {
                                  opacity: 0.4,
                                  cursor: "not-allowed",
                                }
                              : undefined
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

        {/* TABLE FOOTER */}

        <div className="ws-employee-table-footer">

          {loading
            ? "Loading employees..."
            : error
              ? "Employee records unavailable"
              : `Showing ${employees.length} employees`}

        </div>

      </div>

      {/* ADD EMPLOYEE MODAL */}

      {showAddForm && (

        <EmployeeForm
          employeeId={generateEmployeeId()}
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
          key={editingEmployee.dbId}
          employeeId={editingEmployee.id}
          editingEmployee={editingEmployee}
          onClose={() => setEditingEmployee(null)}
          onSave={handleUpdateEmployee}
        />

      )}

      {/* DEACTIVATE EMPLOYEE MODAL */}

      {deactivatingEmployee && (

        <DeleteEmployee
          key={deactivatingEmployee.dbId}
          employee={deactivatingEmployee}
          onClose={() =>
            setDeactivatingEmployee(null)
          }
          onConfirm={handleDeactivateEmployee}
        />

      )}

    </div>
  );
}

export default Employees;