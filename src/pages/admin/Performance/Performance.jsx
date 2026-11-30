import { useState, useEffect, useMemo } from "react";

import {
  Users,
  CalendarCheck,
  Clock,
  Timer,
  Search,
  Eye,
  TrendingUp,
  ClipboardList,
  X,
} from "lucide-react";

import {
  getDateRange,
  getDepartments,
  getPerformanceData,
  getAttendanceSummary,
  formatHours,
  formatAttendanceRate,
} from "../../../data/attendanceAnalytics";

import {
  getTodayDate,
  formatTime,
} from "../../../data/attendanceStorage";

import "./Performance.css";

function Performance() {
  const [period, setPeriod] = useState("Monthly");

  const [selectedDate, setSelectedDate] =
    useState(getTodayDate);

  const [fromDate, setFromDate] =
    useState(getTodayDate);

  const [toDate, setToDate] =
    useState(getTodayDate);

  const [department, setDepartment] = useState("");

  const [searchTerm, setSearchTerm] = useState("");

  const [departments, setDepartments] = useState([]);

  const [performance, setPerformance] = useState([]);

  const [selectedEmployeeId, setSelectedEmployeeId] =
    useState(null);

  // Calculate selected date range
  const dateRange = useMemo(() => {
    return getDateRange(
      period,
      selectedDate,
      fromDate,
      toDate
    );
  }, [period, selectedDate, fromDate, toDate]);

  // Load and refresh attendance data
  useEffect(() => {
    const refreshData = () => {
      setDepartments(getDepartments());

      if (!dateRange) {
        setPerformance([]);
        return;
      }

      const data = getPerformanceData(
        dateRange.fromDate,
        dateRange.toDate,
        department
      );

      setPerformance(data);
    };

    refreshData();

    // Update live working hours
    const interval = setInterval(refreshData, 1000);

    window.addEventListener("storage", refreshData);
    window.addEventListener("focus", refreshData);

    return () => {
      clearInterval(interval);

      window.removeEventListener(
        "storage",
        refreshData
      );

      window.removeEventListener(
        "focus",
        refreshData
      );
    };
  }, [dateRange, department]);

  // Summary card calculations
  const summary = useMemo(() => {
    return getAttendanceSummary(performance);
  }, [performance]);

  // Summary cards
  const stats = [
    {
      id: 1,
      title: "Total Employees",
      value: summary.totalEmployees,
      icon: Users,
      color: "teal",
    },
    {
      id: 2,
      title: "Total Present Days",
      value: summary.presentDays,
      icon: CalendarCheck,
      color: "green",
    },
    {
      id: 3,
      title: "Total Working Hours",
      value: formatHours(summary.totalWorkingTime),
      icon: Clock,
      color: "blue",
    },
    {
      id: 4,
      title: "Average Working Hours",
      value: summary.presentDays
        ? formatHours(summary.averageWorkingTime)
        : "—",
      icon: Timer,
      color: "orange",
    },
  ];

  // Search employee
  const filteredPerformance = useMemo(() => {
    const search = searchTerm.trim().toLowerCase();

    return performance.filter((employee) =>
      [
        employee.name,
        employee.employeeId,
        employee.email,
        employee.department,
      ].some((value) =>
        (value || "").toLowerCase().includes(search)
      )
    );
  }, [performance, searchTerm]);

  // Selected employee details
  const selectedEmployee = performance.find(
    (employee) =>
      employee.employeeId === selectedEmployeeId
  );

  // Employee initials
  const getInitials = (name) => {
    return (name || "Employee")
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

    return new Date(
      `${date}T00:00:00`
    ).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // Attendance status
  const getStatusClass = (status) => {
    return (status || "Not Marked")
      .toLowerCase()
      .replace(/\s+/g, "-");
  };

  // Reset all filters
  const resetFilters = () => {
    setPeriod("Monthly");
    setDepartment("");
    setSelectedDate(getTodayDate());
    setFromDate(getTodayDate());
    setToDate(getTodayDate());
    setSearchTerm("");
    setSelectedEmployeeId(null);
  };

  return (
    <div className="ws-performance">

      {/* Page Heading */}

      <div className="ws-performance-heading">
        <div>
          <h1>Performance Management</h1>

          <p>
            Monitor employee attendance and working hours
          </p>
        </div>

        <div className="ws-performance-live">
          <span></span>
          Live Attendance
        </div>
      </div>

      {/* Filters */}

      <div className="ws-performance-filter-card">

        <div className="ws-performance-filters">

          {/* Period Dropdown */}

          <div className="ws-performance-field">
            <label>Report Period</label>

            <select
              value={period}
              onChange={(e) =>
                setPeriod(e.target.value)
              }
            >
              <option value="Daily">Daily</option>
              <option value="Weekly">Weekly</option>
              <option value="Monthly">Monthly</option>
              <option value="Yearly">Yearly</option>
              <option value="Custom">
                Custom Date Range
              </option>
            </select>
          </div>

          {/* Department Dropdown */}

          <div className="ws-performance-field">
            <label>Department</label>

            <select
              value={department}
              onChange={(e) =>
                setDepartment(e.target.value)
              }
            >
              <option value="">
                All Departments
              </option>

              {departments.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          {/* Date Filters */}

          {period === "Custom" ? (
            <>
              <div className="ws-performance-field">
                <label>From Date</label>

                <input
                  type="date"
                  value={fromDate}
                  max={getTodayDate()}
                  onChange={(e) =>
                    setFromDate(e.target.value)
                  }
                />
              </div>

              <div className="ws-performance-field">
                <label>To Date</label>

                <input
                  type="date"
                  value={toDate}
                  min={fromDate}
                  max={getTodayDate()}
                  onChange={(e) =>
                    setToDate(e.target.value)
                  }
                />
              </div>
            </>
          ) : (
            <div className="ws-performance-field">
              <label>
                {period === "Daily"
                  ? "Select Date"
                  : period === "Weekly"
                  ? "Select Week Reference Date"
                  : period === "Monthly"
                  ? "Select Month"
                  : "Select Year"}
              </label>

              {period === "Monthly" ? (
                <input
                  type="month"
                  value={selectedDate.slice(0, 7)}
                  max={getTodayDate().slice(0, 7)}
                  onChange={(e) => {
                    if (e.target.value) {
                      setSelectedDate(
                        `${e.target.value}-01`
                      );
                    }
                  }}
                />
              ) : period === "Yearly" ? (
                <select
                  value={selectedDate.slice(0, 4)}
                  onChange={(e) =>
                    setSelectedDate(
                      `${e.target.value}-01-01`
                    )
                  }
                >
                  {Array.from(
                    { length: 10 },
                    (_, index) =>
                      new Date().getFullYear() - index
                  ).map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="date"
                  value={selectedDate}
                  max={getTodayDate()}
                  onChange={(e) =>
                    setSelectedDate(e.target.value)
                  }
                />
              )}
            </div>
          )}

          <button
            type="button"
            className="ws-performance-reset"
            onClick={resetFilters}
          >
            Reset Filters
          </button>

        </div>

        {/* Selected Date Range */}

        <div className="ws-performance-range">
          <CalendarCheck size={17} />

          {dateRange ? (
            <span>
              Showing attendance from{" "}
              <strong>
                {formatDate(dateRange.fromDate)}
              </strong>
              {" "}to{" "}
              <strong>
                {formatDate(
                  dateRange.toDate > getTodayDate()
                    ? getTodayDate()
                    : dateRange.toDate
                )}
              </strong>
            </span>
          ) : (
            <span>Please select a valid date range.</span>
          )}
        </div>

      </div>

      {/* Summary Cards */}

      <div className="ws-performance-stats">

        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.id}
              className={`ws-performance-stat ${stat.color}`}
            >
              <div className="ws-performance-stat-icon">
                <Icon size={25} />
              </div>

              <div>
                <p>{stat.title}</p>
                <h2>{dateRange ? stat.value : "—"}</h2>
              </div>
            </div>
          );
        })}

      </div>

      {/* Employee Performance Table */}

      <div className="ws-performance-table-card">

        <div className="ws-performance-table-heading">

          <div>
            <h2>Employee Attendance Performance</h2>

            <p>
              {period === "Custom"
                ? "Custom date range"
                : period}{" "}
              attendance overview
            </p>
          </div>

          <div className="ws-performance-search">
            <Search size={18} />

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

        </div>

        <div className="ws-performance-table-wrapper">

          <table className="ws-performance-table">

            <thead>
              <tr>
                <th>Employee</th>
                <th>Department</th>

                {period === "Daily" ? (
                  <>
                    <th>Login Time</th>
                    <th>Logout Time</th>
                    <th>Working Hours</th>
                    <th>Status</th>
                  </>
                ) : (
                  <>
                    <th>Present Days</th>
                    <th>Recorded Absent</th>
                    <th>Total Hours</th>
                    <th>Average Hours</th>
                    <th>Attendance Rate</th>
                  </>
                )}

                <th>Actions</th>
              </tr>
            </thead>

            <tbody>

              {filteredPerformance.length > 0 ? (

                filteredPerformance.map((employee) => {
                  const record = employee.records[0];

                  return (
                    <tr key={employee.employeeId}>

                      <td>
                        <div className="ws-performance-employee">

                          <div className="ws-performance-avatar">
                            {getInitials(employee.name)}
                          </div>

                          <div>
                            <h4>{employee.name}</h4>
                            <span>
                              {employee.employeeId}
                            </span>
                          </div>

                        </div>
                      </td>

                      <td>{employee.department}</td>

                      {period === "Daily" ? (
                        <>
                          <td>
                            {formatTime(record?.loginTime)}
                          </td>

                          <td>
                            {record?.isWorking ? (
                              <span className="ws-performance-working">
                                Logged In
                              </span>
                            ) : (
                              formatTime(record?.logoutTime)
                            )}
                          </td>

                          <td>
                            {formatHours(
                              employee.totalWorkingTime
                            )}
                          </td>

                          <td>
                            <span
                              className={`ws-performance-status ${
                                getStatusClass(record?.status)
                              }`}
                            >
                              {record?.status || "Not Marked"}
                            </span>
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="ws-performance-present">
                            {employee.presentDays}
                          </td>

                          <td className="ws-performance-absent">
                            {employee.absentDays}
                          </td>

                          <td>
                            {formatHours(
                              employee.totalWorkingTime
                            )}
                          </td>

                          <td>
                            {employee.presentDays
                              ? formatHours(
                                  employee.averageWorkingTime
                                )
                              : "—"}
                          </td>

                          <td>
                            <div className="ws-performance-rate">

                              <span>
                                {formatAttendanceRate(
                                  employee.attendanceRate
                                )}
                              </span>

                              {employee.attendanceRate !== null && (
                                <div className="ws-performance-progress">
                                  <div
                                    style={{
                                      width: `${employee.attendanceRate}%`,
                                      background:
                                        employee.attendanceRate >= 85
                                          ? "#16a34a"
                                          : employee.attendanceRate >= 75
                                          ? "#d97706"
                                          : "#dc2626",
                                    }}
                                  />
                                </div>
                              )}

                            </div>
                          </td>
                        </>
                      )}

                      <td>
                        <button
                          type="button"
                          className="ws-performance-view"
                          title="View attendance details"
                          aria-label={`View ${employee.name} attendance`}
                          onClick={() =>
                            setSelectedEmployeeId(
                              employee.employeeId
                            )
                          }
                        >
                          <Eye size={18} />
                        </button>
                      </td>

                    </tr>
                  );
                })

              ) : (
                <tr>
                  <td colSpan={period === "Daily" ? 7 : 8}>

                    <div className="ws-performance-empty">
                      <ClipboardList size={45} />

                      <h3>No Employees Found</h3>

                      <p>
                        Try changing your selected filters.
                      </p>
                    </div>

                  </td>
                </tr>
              )}

            </tbody>

          </table>

        </div>

        <div className="ws-performance-footer">
          Showing {filteredPerformance.length} of{" "}
          {performance.length} employees
        </div>

      </div>

      {/* Individual Employee Attendance Details */}

      {selectedEmployee && (
        <div className="ws-performance-detail-card">

          <div className="ws-performance-detail-heading">

            <div className="ws-performance-detail-title">
              <TrendingUp size={25} />

              <div>
                <h2>{selectedEmployee.name}</h2>

                <p>
                  {selectedEmployee.employeeId} ·{" "}
                  {selectedEmployee.department}
                </p>
              </div>
            </div>

            <button
              type="button"
              className="ws-performance-close"
              aria-label="Close attendance details"
              onClick={() =>
                setSelectedEmployeeId(null)
              }
            >
              <X size={22} />
            </button>

          </div>

          <div className="ws-performance-table-wrapper">

            <table className="ws-performance-table">

              <thead>
                <tr>
                  <th>Date</th>
                  <th>Login Time</th>
                  <th>Logout Time</th>
                  <th>Working Hours</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>

                {selectedEmployee.records.length > 0 ? (

                  selectedEmployee.records.map((record) => (
                    <tr key={record.date}>

                      <td>{formatDate(record.date)}</td>

                      <td>{formatTime(record.loginTime)}</td>

                      <td>
                        {record.isWorking
                          ? "Logged In"
                          : formatTime(record.logoutTime)}
                      </td>

                      <td>
                        {formatHours(record.workingTime)}
                      </td>

                      <td>
                        <span
                          className={`ws-performance-status ${
                            getStatusClass(record.status)
                          }`}
                        >
                          {record.status || "Not Marked"}
                        </span>
                      </td>

                    </tr>
                  ))

                ) : (
                  <tr>
                    <td colSpan={5}>
                      <div className="ws-performance-empty">
                        No attendance records for this period.
                      </div>
                    </td>
                  </tr>
                )}

              </tbody>

            </table>

          </div>

        </div>
      )}

      <p className="ws-performance-note">
        Attendance rates are provisional until working-day
        and absence tracking is configured. Missing records
        are not counted as absences.
      </p>

    </div>
  );
}

export default Performance;