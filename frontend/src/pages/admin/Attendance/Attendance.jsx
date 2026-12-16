import { useState, useEffect } from "react";

import {
  Users,
  UserCheck,
  UserX,
  CalendarDays,
  Clock,
  ClipboardList,
  Search,
  Eye,
} from "lucide-react";

import { getAdminAttendanceAPI } from "../../../api/adminAttendanceApi";
import AttendanceHistory from "./AttendanceHistory";

import "./Attendance.css";

const getTodayDate = () => {
  const today = new Date();
  const offset = today.getTimezoneOffset();
  return new Date(today.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 10);
};

const formatTime = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });
};

const formatWorkingHours = (hours) => {
  const minutes = Math.floor((hours || 0) * 60);
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
};

const emptyStatistics = {
  totalEmployees: 0,
  present: 0,
  absent: 0,
  late: 0,
  halfDay: 0,
  onLeave: 0,
  notMarked: 0,
  incomplete: 0,
  currentlyWorking: 0,
};

function Attendance() {
  const [selectedDate, setSelectedDate] = useState(getTodayDate);
  const [attendance, setAttendance] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [statistics, setStatistics] = useState(emptyStatistics);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedEmployee, setSelectedEmployee] = useState(null);

  useEffect(() => {
    let active = true;

    const refreshAttendance = async () => {
      try {
        const response = await getAdminAttendanceAPI({
          date: selectedDate,
          departmentId: departmentFilter,
          status: statusFilter,
          search: searchTerm.trim(),
        });
        if (!active) return;
        setAttendance(response.records || []);
        setStatistics(response.statistics || emptyStatistics);
        setError("");
      } catch (requestError) {
        if (active) {
          setError(requestError.message || "Unable to load attendance.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    refreshAttendance();
    const interval = setInterval(refreshAttendance, 30000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [selectedDate, departmentFilter, statusFilter, searchTerm]);

  const stats = [
    {
      id: 1,
      title: "Total Employees",
      value: statistics.totalEmployees,
      icon: Users,
      color: "teal",
    },
    {
      id: 2,
      title: "Present",
      value: statistics.present,
      icon: UserCheck,
      color: "green",
    },
    {
      id: 3,
      title: "Absent",
      value: statistics.absent,
      icon: UserX,
      color: "red",
    },
    {
      id: 4,
      title: "Currently Working",
      value: statistics.currentlyWorking,
      icon: Clock,
      color: "blue",
    },
    {
      id: 5,
      title: "On Leave",
      value: statistics.onLeave,
      icon: CalendarDays,
      color: "orange",
    },
    {
      id: 6,
      title: "Not Marked",
      value: statistics.notMarked,
      icon: ClipboardList,
      color: "gray",
    },
    {
      id: 7,
      title: "Late",
      value: statistics.late,
      icon: Clock,
      color: "orange",
    },
    {
      id: 8,
      title: "Half Day",
      value: statistics.halfDay,
      icon: CalendarDays,
      color: "blue",
    },
  ];

  const departments = Array.from(
    new Map(
      attendance
        .filter((record) => record.departmentId && record.department)
        .map((record) => [record.departmentId, record.department])
    ),
    ([id, name]) => ({ id, name })
  );

  const getInitials = (name) => {
    return (name || "Employee")
      .trim()
      .split(/\s+/)
      .map((word) => word[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  };

  return (
    <div className="ws-attendance">

      {/* Page Heading */}

      <div className="ws-attendance-heading">
        <div>
          <h1>Attendance Management</h1>

          <p>
            Monitor employee attendance and working hours
          </p>
        </div>

        <div className="ws-attendance-date">
          <CalendarDays size={20} />

          <input
            type="date"
            value={selectedDate}
            max={getTodayDate()}
            aria-label="Attendance date"
            onChange={(e) => {
              if (
                e.target.value &&
                e.target.value <= getTodayDate()
              ) {
                setLoading(true);
                setSelectedDate(e.target.value);
              }
            }}
          />
        </div>
      </div>

      {/* Summary Cards */}

      <div className="ws-attendance-stats">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.id}
              className={`ws-attendance-stat ${stat.color}`}
            >
              <div className="ws-attendance-stat-icon">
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

      {/* Daily Attendance */}

      <div className="ws-attendance-table-card">

        <div className="ws-attendance-table-heading">
          <div>
            <h2>Daily Attendance</h2>

            <p>
              Automatically updated employee attendance
            </p>
          </div>

          <div className="ws-attendance-live">
            <span></span>
            Live Attendance
          </div>
        </div>

        {/* Search and Filters */}

        <div className="ws-attendance-filters">

          <div className="ws-attendance-search">
            <Search size={19} />

            <input
              type="search"
              placeholder="Search employees..."
              aria-label="Search employees"
              value={searchTerm}
              onChange={(e) => {
                setLoading(true);
                setSearchTerm(e.target.value);
              }}
            />
          </div>

          <select
            aria-label="Filter by department"
            value={departmentFilter}
            onChange={(e) => {
              setLoading(true);
              setDepartmentFilter(e.target.value);
            }}
          >
            <option value="">
              All Departments
            </option>

            {departments.map((department) => (
              <option
                key={department.id}
                value={department.id}
              >
                {department.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by attendance status"
            value={statusFilter}
            onChange={(e) => {
              setLoading(true);
              setStatusFilter(e.target.value);
            }}
          >
            <option value="">All Statuses</option>
            {[
              "Present",
              "Absent",
              "Late",
              "Half Day",
              "On Leave",
              "Incomplete",
              "Not Marked",
              "Not Scheduled",
            ].map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>

        </div>

        {/* Attendance Table */}

        <div className="ws-attendance-table-wrapper">

          <table className="ws-attendance-table">

            <thead>
              <tr>
                <th>Employee</th>
                <th>Department</th>
                <th>Login Time</th>
                <th>Logout Time</th>
                <th>Working Hours</th>
                <th>Status</th>
                <th>History</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="ws-attendance-message">
                    Loading attendance...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={7}>
                    <div className="ws-attendance-error" role="alert">
                      {error}
                    </div>
                  </td>
                </tr>
              ) : attendance.length > 0 ? (
                attendance.map((record) => (
                  <tr key={record.employeeId}>

                    <td>
                      <div className="ws-attendance-employee">

                        <div className="ws-attendance-avatar">
                          {getInitials(record.employeeName)}
                        </div>

                        <div>
                          <h4>{record.employeeName}</h4>
                          <span>{record.employeeCode}</span>
                        </div>

                      </div>
                    </td>

                    <td>{record.department || "—"}</td>

                    <td>
                      {formatTime(record.loginTime)}
                    </td>

                    <td>
                      {record.isWorking ? (
                        <span className="ws-attendance-working">
                          <span></span>
                          Logged In
                        </span>
                      ) : (
                        formatTime(record.logoutTime)
                      )}
                    </td>

                    <td>
                      <span className="ws-attendance-hours">
                        {formatWorkingHours(
                          record.workedHours
                        )}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`ws-attendance-status ${
                          record.status.toLowerCase().replaceAll(" ", "-")
                        }`}
                      >
                        {record.status}
                        {record.additionalStatuses?.length > 0 &&
                          ` · ${record.additionalStatuses.join(", ")}`}
                      </span>
                    </td>

                    <td>
                      <button
                        type="button"
                        className="ws-attendance-history-button"
                        aria-label={`View ${record.employeeName} attendance history`}
                        onClick={() => setSelectedEmployee(record)}
                      >
                        <Eye size={17} />
                        History
                      </button>
                    </td>

                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7}>
                    <div className="ws-attendance-placeholder">
                      <ClipboardList size={40} />
                      <h3>No employees found</h3>
                      <p>Try changing your filters.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>

          </table>

        </div>

        <div className="ws-attendance-table-footer">
          Showing {attendance.length} of{" "}
          {statistics.totalEmployees} employees
        </div>

        {selectedEmployee && (
          <AttendanceHistory
            employee={selectedEmployee}
            onClose={() => setSelectedEmployee(null)}
          />
        )}

      </div>

    </div>
  );
}

export default Attendance;