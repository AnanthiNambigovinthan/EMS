import { useState, useEffect, useCallback } from "react";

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

import {
  getAdminLeavesAPI,
  getAdminLeaveStatisticsAPI,
  getAdminLeaveBalancesAPI,
} from "../../../api/adminLeaveApi";
import LeaveDetails from "./LeaveDetails";
import LeaveAction from "./LeaveAction";
import "./Leaves.css";

const fetchLeavePageData = () =>
  Promise.all([
    getAdminLeavesAPI(),
    getAdminLeaveStatisticsAPI(),
    getAdminLeaveBalancesAPI(),
  ]);

function Leaves() {
  const [leaves, setLeaves] = useState([]);
  const [balances, setBalances] = useState([]);
  const [statistics, setStatistics] = useState({
    totalRequests: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [departmentFilter, setDepartmentFilter] =
    useState("");
const [selectedLeave, setSelectedLeave] =
  useState(null);
  const [leaveAction, setLeaveAction] = useState(null);

  const [successMessage, setSuccessMessage] = useState("");

  const refreshData = useCallback(async () => {
    try {
      const [requests, summary, employeeBalances] = await fetchLeavePageData();
      setLeaves(requests || []);
      setStatistics(summary);
      setBalances(employeeBalances || []);
      setError("");
    } catch (requestError) {
      setError(requestError.message || "Unable to load leave management data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchLeavePageData()
      .then(([requests, summary, employeeBalances]) => {
        if (!active) return;
        setLeaves(requests || []);
        setStatistics(summary);
        setBalances(employeeBalances || []);
        setError("");
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.message || "Unable to load leave management data.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const stats = [
    {
      id: 1,
      title: "Total Requests",
      value: statistics.totalRequests,
      icon: CalendarDays,
      color: "teal",
    },
    {
      id: 2,
      title: "Pending Requests",
      value: statistics.pending,
      icon: Clock,
      color: "orange",
    },
    {
      id: 3,
      title: "Approved Leaves",
      value: statistics.approved,
      icon: CalendarCheck,
      color: "green",
    },
    {
      id: 4,
      title: "Rejected Leaves",
      value: statistics.rejected,
      icon: CalendarX,
      color: "red",
    },
  ];

  // Dynamic department list
  const departments = [
    ...new Set(
      leaves.map((leave) => leave.department)
    ),
  ].filter(Boolean);

  // Search and filter leave requests
  const filteredLeaves = leaves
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
  const handleActionSuccess = async (updatedLeave, action) => {
    setLeaves((previous) =>
      previous.map((leave) =>
        leave.id === updatedLeave.id ? updatedLeave : leave
      )
    );
    setLeaveAction(null);
    setSuccessMessage(
      action === "Approved"
        ? "Leave request approved successfully!"
        : "Leave request rejected successfully!"
    );
    await refreshData();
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

              {loading ? (
                <tr>
                  <td colSpan={9} className="ws-leaves-message">
                    Loading leave requests...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={9}>
                    <div className="ws-leaves-error" role="alert">
                      {error}
                    </div>
                  </td>
                </tr>
              ) : filteredLeaves.length > 0 ? (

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
          {statistics.totalRequests} leave requests
        </div>

      </div>

      <div className="ws-leaves-table-card ws-leave-balances-card">
        <div className="ws-leaves-table-heading">
          <h2>Employee Leave Balances</h2>
          <p>Current-year balances include pending requests.</p>
        </div>

        <div className="ws-leaves-table-wrapper">
          <table className="ws-leaves-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Department</th>
                {balances[0] &&
                  Object.keys(balances[0].leaveBalance).map((leaveType) => (
                    <th key={leaveType}>{leaveType}</th>
                  ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={2} className="ws-leaves-message">
                    Loading employee balances...
                  </td>
                </tr>
              ) : balances.length ? (
                balances.map((employee) => (
                  <tr key={employee.employeeId}>
                    <td>
                      <strong>{employee.employeeName}</strong>
                      <br />
                      <small>{employee.employeeId}</small>
                    </td>
                    <td>{employee.department || "—"}</td>
                    {Object.entries(employee.leaveBalance).map(([name, item]) => (
                      <td key={name}>
                        {item.remainingDays === null
                          ? `${item.usedDays} used · Unlimited`
                          : `${item.remainingDays} remaining of ${item.annualLimit}`}
                      </td>
                    ))}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={2} className="ws-leaves-message">
                    No active employees or enabled leave types found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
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