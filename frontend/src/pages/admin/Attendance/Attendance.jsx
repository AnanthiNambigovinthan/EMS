import { useState, useEffect } from "react";

import {
  Users,
  UserCheck,
  UserX,
  CalendarDays,
  Clock,
  ClipboardList,
  Search,
} from "lucide-react";

import {
  getAttendanceByDate,
  getTodayDate,
  formatTime,
  formatWorkingHours,
} from "../../../data/attendanceStorage";

import "./Attendance.css";

function Attendance() {
  const [selectedDate, setSelectedDate] =
    useState(getTodayDate);

  const [attendance, setAttendance] = useState([]);

  const [searchTerm, setSearchTerm] = useState("");

  const [departmentFilter, setDepartmentFilter] =
    useState("");

  // Automatically refresh attendance
  useEffect(() => {
    const refreshAttendance = () => {
      setAttendance(
        getAttendanceByDate(selectedDate)
      );
    };

    refreshAttendance();

    const interval = setInterval(
      refreshAttendance,
      1000
    );

    window.addEventListener(
      "storage",
      refreshAttendance
    );

    return () => {
      clearInterval(interval);

      window.removeEventListener(
        "storage",
        refreshAttendance
      );
    };
  }, [selectedDate]);

  // Calculate statistics
  const totalEmployees = attendance.length;

  const present = attendance.filter(
    (record) => record.status === "Present"
  ).length;

  const currentlyWorking = attendance.filter(
    (record) => record.isWorking
  ).length;

  const absent = attendance.filter(
    (record) => record.status === "Absent"
  ).length;

  const onLeave = attendance.filter(
    (record) => record.status === "On Leave"
  ).length;

  const notMarked = attendance.filter(
    (record) => record.status === "Not Marked"
  ).length;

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
      title: "Present",
      value: present,
      icon: UserCheck,
      color: "green",
    },
    {
      id: 3,
      title: "Absent",
      value: absent,
      icon: UserX,
      color: "red",
    },
    {
      id: 4,
      title: "Currently Working",
      value: currentlyWorking,
      icon: Clock,
      color: "blue",
    },
    {
      id: 5,
      title: "On Leave",
      value: onLeave,
      icon: CalendarDays,
      color: "orange",
    },
    {
      id: 6,
      title: "Not Marked",
      value: notMarked,
      icon: ClipboardList,
      color: "gray",
    },
  ];

  // Dynamic department list
  const departments = [
    ...new Set(
      attendance.map(
        (record) => record.department
      )
    ),
  ].filter(Boolean);

  // Search and department filter
  const filteredAttendance = attendance.filter(
    (record) => {
      const search = searchTerm.trim().toLowerCase();

      const matchesSearch = [
        record.name,
        record.employeeId,
        record.email,
      ].some((value) =>
        (value || "").toLowerCase().includes(search)
      );

      const matchesDepartment =
        !departmentFilter ||
        record.department === departmentFilter;

      return matchesSearch && matchesDepartment;
    }
  );

  const getInitials = (name) => {
    return name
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
              </tr>
            </thead>

            <tbody>
              {filteredAttendance.length > 0 ? (
                filteredAttendance.map((record) => (
                  <tr key={record.employeeId}>

                    <td>
                      <div className="ws-attendance-employee">

                        <div className="ws-attendance-avatar">
                          {getInitials(record.name)}
                        </div>

                        <div>
                          <h4>{record.name}</h4>
                          <span>{record.employeeId}</span>
                        </div>

                      </div>
                    </td>

                    <td>{record.department}</td>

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
                          record.workingTime
                        )}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`ws-attendance-status ${
                          record.status === "Present"
                            ? "present"
                            : "not-marked"
                        }`}
                      >
                        {record.status}
                      </span>
                    </td>

                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6}>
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
          Showing {filteredAttendance.length} of{" "}
          {totalEmployees} employees
        </div>

      </div>

    </div>
  );
}

export default Attendance;