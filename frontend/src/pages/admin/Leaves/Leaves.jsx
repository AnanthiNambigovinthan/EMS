import { useState, useEffect } from "react";

import {
  CalendarDays,
  Clock,
  CalendarCheck,
  CalendarX,
  Search,
  Eye,
  CheckCircle,
  XCircle,
  ClipboardList,
} from "lucide-react";

import { getLeaves } from "../../../data/leaveStorage";
import { getEmployees } from "../../../data/attendanceStorage";
import LeaveDetails from "./LeaveDetails";
import LeaveAction from "./LeaveAction";
import "./Leaves.css";

function Leaves() {
  const [leaves, setLeaves] = useState([]);
  const [employees, setEmployees] = useState([]);

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [departmentFilter, setDepartmentFilter] =
    useState("");
const [selectedLeave, setSelectedLeave] =
  useState(null);
  const [leaveAction, setLeaveAction] = useState(null);

const [successMessage, setSuccessMessage] =
  useState("");


  // Load leave requests and employees
  useEffect(() => {
    const refreshData = () => {
      setLeaves(getLeaves());
      setEmployees(getEmployees());
    };

    refreshData();

    window.addEventListener("storage", refreshData);
    window.addEventListener("focus", refreshData);

    return () => {
      window.removeEventListener("storage", refreshData);
      window.removeEventListener("focus", refreshData);
    };
  }, []);

  // Connect leave requests with employee details
  const leaveRequests = leaves.map((leave) => {
    const employee = employees.find(
      (item) => item.id === leave.employeeId
    );

    return {
      ...leave,
      employeeName: employee?.name || "Unknown Employee",
      department: employee?.department || "—",
    };
  });

  // Summary counts
  const totalRequests = leaves.length;

  const pendingRequests = leaves.filter(
    (leave) => leave.status === "Pending"
  ).length;

  const approvedRequests = leaves.filter(
    (leave) => leave.status === "Approved"
  ).length;

  const rejectedRequests = leaves.filter(
    (leave) => leave.status === "Rejected"
  ).length;

  const stats = [
    {
      id: 1,
      title: "Total Requests",
      value: totalRequests,
      icon: CalendarDays,
      color: "teal",
    },
    {
      id: 2,
      title: "Pending Requests",
      value: pendingRequests,
      icon: Clock,
      color: "orange",
    },
    {
      id: 3,
      title: "Approved Leaves",
      value: approvedRequests,
      icon: CalendarCheck,
      color: "green",
    },
    {
      id: 4,
      title: "Rejected Leaves",
      value: rejectedRequests,
      icon: CalendarX,
      color: "red",
    },
  ];

  // Dynamic department list
  const departments = [
    ...new Set(
      employees.map((employee) => employee.department)
    ),
  ].filter(Boolean);

  // Search and filter leave requests
  const filteredLeaves = leaveRequests
    .filter((leave) => {
      const search = searchTerm.trim().toLowerCase();

      const matchesSearch = [
        leave.employeeName,
        leave.employeeId,
        leave.employeeEmail,
        leave.leaveType,
      ].some((value) =>
        (value || "").toLowerCase().includes(search)
      );

      const matchesStatus =
        !statusFilter || leave.status === statusFilter;

      const matchesDepartment =
        !departmentFilter ||
        leave.department === departmentFilter;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesDepartment
      );
    })
    .sort(
      (a, b) =>
        new Date(b.appliedDate) -
        new Date(a.appliedDate)
    );

  // Employee initials
  const getInitials = (name) => {
    return name
      .trim()
      .split(/\s+/)
      .map((word) => word[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  };

  // Format date
  const formatDate = (date) => {
    if (!date) return "—";

    const value = new Date(date);

    if (Number.isNaN(value.getTime())) return "—";

    return value.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };
  // Open approve or reject modal
const handleLeaveAction = (leave, action) => {
  if (leave.status !== "Pending") {
    return;
  }

  setLeaveAction({
    leave,
    action,
  });
};

// Update leave list after successful action
const handleActionSuccess = (
  updatedLeaves,
  action
) => {
  setLeaves(updatedLeaves);

  setSuccessMessage(
    action === "Approved"
      ? "Leave request approved successfully!"
      : "Leave request rejected successfully!"
  );

  setLeaveAction(null);
};

  useEffect(() => {
    if (!successMessage) return;
    const timer = setTimeout(() => setSuccessMessage(""), 3000);
    return () => clearTimeout(timer);
  }, [successMessage]);

  return (
    <div className="ws-leaves">
      {successMessage && (
        <div className="ws-leaves-success-toast" role="status">
          {successMessage}
        </div>
      )}

      {/* Page Heading */}

      <div className="ws-leaves-heading">
        <div>
          <h1>Leave Management</h1>

          <p>
            Manage and monitor employee leave requests
          </p>
        </div>
      </div>

      {/* Summary Cards */}

      <div className="ws-leaves-stats">

        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.id}
              className={`ws-leaves-stat ${stat.color}`}
            >
              <div className="ws-leaves-stat-icon">
                <Icon size={26} />
              </div>

              <div>
                <p>{stat.title}</p>
                <h2>{stat.value}</h2>
              </div>
            </div>
          );
        })}

      </div>

      {/* Leave Requests */}

      <div className="ws-leaves-table-card">

        <div className="ws-leaves-table-heading">
          <h2>Employee Leave Requests</h2>

          <p>
            View, review and manage employee leave applications
          </p>
        </div>

        {/* Search and Filters */}

        <div className="ws-leaves-filters">

          <div className="ws-leaves-search">
            <Search size={19} />

            <input
              type="search"
              placeholder="Search employees..."
              aria-label="Search leave requests"
              value={searchTerm}
              onChange={(e) =>
                setSearchTerm(e.target.value)
              }
            />
          </div>

          <select
            aria-label="Filter by department"
            value={departmentFilter}
            onChange={(e) =>
              setDepartmentFilter(e.target.value)
            }
          >
            <option value="">
              All Departments
            </option>

            {departments.map((department) => (
              <option
                key={department}
                value={department}
              >
                {department}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by leave status"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value)
            }
          >
            <option value="">All Status</option>
            <option value="Pending">Pending</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
            <option value="Cancelled">Cancelled</option>
          </select>

        </div>

        {/* Leave Table */}

        <div className="ws-leaves-table-wrapper">

          <table className="ws-leaves-table">

            <thead>
              <tr>
                <th>Employee</th>
                <th>Department</th>
                <th>Leave Type</th>
                <th>From Date</th>
                <th>To Date</th>
                <th>Days</th>
                <th>Applied Date</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>

              {filteredLeaves.length > 0 ? (

                filteredLeaves.map((leave) => (

                  <tr key={leave.id}>

                    <td>
                      <div className="ws-leaves-employee">

                        <div className="ws-leaves-avatar">
                          {getInitials(leave.employeeName)}
                        </div>

                        <div>
                          <h4>{leave.employeeName}</h4>
                          <span>{leave.employeeId}</span>
                        </div>

                      </div>
                    </td>

                    <td>{leave.department}</td>

                    <td>{leave.leaveType}</td>

                    <td>
                      {formatDate(leave.fromDate)}
                    </td>

                    <td>
                      {formatDate(leave.toDate)}
                    </td>

                    <td>
                      <span className="ws-leaves-days">
                        {leave.totalDays}
                      </span>
                    </td>

                    <td>
                      {formatDate(leave.appliedDate)}
                    </td>

                    <td>
                      <span
                        className={`ws-leaves-status ${
                          leave.status.toLowerCase()
                        }`}
                      >
                        {leave.status}
                      </span>
                    </td>

                    <td>
                      <div className="ws-leaves-actions">

                        <button
  type="button"
  className="ws-leaves-action view"
  title="View leave details"
  aria-label="View leave details"
  onClick={() => setSelectedLeave(leave)}
>
  <Eye size={18} />
</button>

                        {leave.status === "Pending" && (
                          <>
                            <button
                              type="button"
                              className="ws-leaves-action approve"
                              title="Approve leave"
                              aria-label="Approve leave"
                              disabled={leave.status !== "Pending"}
                              onClick={() => handleLeaveAction(leave, "Approved")}
                            >
                              <CheckCircle size={18} />
                            </button>

                            <button
                              type="button"
                              className="ws-leaves-action reject"
                              title="Reject leave"
                              aria-label="Reject leave"
                              disabled={leave.status !== "Pending"}
                              onClick={() => handleLeaveAction(leave, "Rejected")}
                            >
                              <XCircle size={18} />
                            </button>
                          </>
                        )}

                      </div>
                    </td>

                  </tr>
                ))

              ) : (

                <tr>
                  <td colSpan={9}>

                    <div className="ws-leaves-empty">
                      <ClipboardList size={48} />

                      <h3>No Leave Requests Found</h3>

                      <p>
                        {leaves.length === 0
                          ? "Employee leave requests will appear here."
                          : "Try changing your search or filters."}
                      </p>
                    </div>

                  </td>
                </tr>

              )}

            </tbody>

          </table>

        </div>

        {/* Table Footer */}

        <div className="ws-leaves-table-footer">
          Showing {filteredLeaves.length} of{" "}
          {totalRequests} leave requests
        </div>

      </div>

      {/* Leave Details Modal */}
      {selectedLeave && (
        <LeaveDetails
          leave={selectedLeave}
          onClose={() => setSelectedLeave(null)}
        />
      )}

      {/* Leave Action Modal */}
      {leaveAction && (
        <LeaveAction
          key={`${leaveAction.leave.id}-${leaveAction.action}`}
          leave={leaveAction.leave}
          action={leaveAction.action}
          onClose={() => setLeaveAction(null)}
          onSuccess={handleActionSuccess}
        />
      )}
    </div>
  );
}

export default Leaves;