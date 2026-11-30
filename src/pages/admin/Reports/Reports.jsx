import { useState, useEffect, useMemo } from "react";

import {
  Users,
  CalendarCheck,
  Clock,
  Timer,
  Download,
  Search,
  ClipboardList,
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

import ReportCharts from "./ReportCharts";

import {
  exportAttendanceReport,
} from "./ExportReport";

import "./Reports.css";

function Reports() {
  const [period, setPeriod] = useState("Monthly");

  const [department, setDepartment] = useState("");

  const [selectedDate, setSelectedDate] =
    useState(getTodayDate);

  const [fromDate, setFromDate] =
    useState(getTodayDate);

  const [toDate, setToDate] =
    useState(getTodayDate);

  const [departments, setDepartments] = useState([]);

  const [performance, setPerformance] = useState([]);

  const [searchTerm, setSearchTerm] = useState("");

  // Calculate date range
  const dateRange = useMemo(() => {
    const range = getDateRange(
      period,
      selectedDate,
      fromDate,
      toDate
    );

    if (!range || range.fromDate > getTodayDate()) {
      return null;
    }

    return {
      fromDate: range.fromDate,
      toDate:
        range.toDate > getTodayDate()
          ? getTodayDate()
          : range.toDate,
    };
  }, [period, selectedDate, fromDate, toDate]);

  // Retrieve attendance data
  useEffect(() => {
    const refreshData = () => {
      setDepartments(getDepartments());

      if (!dateRange) {
        setPerformance([]);
        return;
      }

      setPerformance(
        getPerformanceData(
          dateRange.fromDate,
          dateRange.toDate,
          department
        )
      );
    };

    refreshData();

    const interval = setInterval(
      refreshData,
      1000
    );

    window.addEventListener(
      "storage",
      refreshData
    );

    window.addEventListener(
      "focus",
      refreshData
    );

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

  // Summary calculations
  const summary = useMemo(() => {
    return getAttendanceSummary(
      filteredPerformance
    );
  }, [filteredPerformance]);

  // Summary cards
  const stats = [
    {
      title: "Total Employees",
      value: summary.totalEmployees,
      icon: Users,
      color: "teal",
    },
    {
      title: "Total Present Days",
      value: summary.presentDays,
      icon: CalendarCheck,
      color: "green",
    },
    {
      title: "Total Working Hours",
      value: formatHours(summary.totalWorkingTime),
      icon: Clock,
      color: "blue",
    },
    {
      title: "Average Working Hours",
      value: summary.presentDays
        ? formatHours(summary.averageWorkingTime)
        : "—",
      icon: Timer,
      color: "orange",
    },
  ];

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

  // Reset filters
  const resetFilters = () => {
    setPeriod("Monthly");
    setDepartment("");
    setSelectedDate(getTodayDate());
    setFromDate(getTodayDate());
    setToDate(getTodayDate());
    setSearchTerm("");
  };

  // Export report
  const handleExport = () => {
    exportAttendanceReport(
      filteredPerformance,
      dateRange,
      period
    );
  };

  return (
    <div className="ws-reports">

      {/* Page Heading */}

      <div className="ws-reports-heading">
        <div>
          <h1>Reports & Analytics</h1>

          <p>
            Monitor workforce attendance and working hours
          </p>
        </div>

        <button
          type="button"
          className="ws-reports-export"
          onClick={handleExport}
          disabled={
            !dateRange ||
            filteredPerformance.length === 0
          }
        >
          <Download size={18} />
          Export CSV
        </button>
      </div>

      {/* Report Filters */}

      <div className="ws-reports-filter-card">

        <div className="ws-reports-filters">

          <div className="ws-reports-field">
            <label htmlFor="report-period">
              Report Period
            </label>

            <select
              id="report-period"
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

          <div className="ws-reports-field">
            <label htmlFor="report-department">
              Department
            </label>

            <select
              id="report-department"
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

          {period === "Custom" ? (
            <>
              <div className="ws-reports-field">
                <label htmlFor="report-from">
                  From Date
                </label>

                <input
                  id="report-from"
                  type="date"
                  value={fromDate}
                  max={getTodayDate()}
                  onChange={(e) =>
                    setFromDate(e.target.value)
                  }
                />
              </div>

              <div className="ws-reports-field">
                <label htmlFor="report-to">
                  To Date
                </label>

                <input
                  id="report-to"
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
            <div className="ws-reports-field">

              <label htmlFor="report-date">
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
                  id="report-date"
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
                  id="report-date"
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
                  id="report-date"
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
            className="ws-reports-reset"
            onClick={resetFilters}
          >
            Reset Filters
          </button>

        </div>

        <div className="ws-reports-range">
          <CalendarCheck size={18} />

          {dateRange ? (
            <span>
              Report Period:{" "}
              <strong>
                {formatDate(dateRange.fromDate)}
              </strong>
              {" "}to{" "}
              <strong>
                {formatDate(dateRange.toDate)}
              </strong>
            </span>
          ) : (
            <span>
              Please select a valid date range.
            </span>
          )}
        </div>

      </div>

      {/* Summary Cards */}

      <div className="ws-reports-stats">

        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.title}
              className={`ws-reports-stat ${stat.color}`}
            >
              <div className="ws-reports-stat-icon">
                <Icon size={25} />
              </div>

              <div>
                <p>{stat.title}</p>

                <h2>
                  {dateRange ? stat.value : "—"}
                </h2>
              </div>
            </div>
          );
        })}

      </div>

      {/* Charts */}

      <ReportCharts
        performance={filteredPerformance}
        summary={summary}
      />

      {/* Employee Attendance Report */}

      <div className="ws-reports-table-card">

        <div className="ws-reports-table-heading">

          <div>
            <h2>Employee Attendance Report</h2>

            <p>
              {period === "Custom"
                ? "Custom date range"
                : period}{" "}
              attendance summary
            </p>
          </div>

          <div className="ws-reports-search">
            <Search size={18} />

            <input
              type="search"
              placeholder="Search employee..."
              aria-label="Search employee"
              value={searchTerm}
              onChange={(e) =>
                setSearchTerm(e.target.value)
              }
            />
          </div>

        </div>

        <div className="ws-reports-table-wrapper">

          <table className="ws-reports-table">

            <thead>
              <tr>
                <th>Employee ID</th>
                <th>Employee Name</th>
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
              </tr>
            </thead>

            <tbody>

              {filteredPerformance.length > 0 ? (

                filteredPerformance.map((employee) => {
                  const record = employee.records[0];

                  return (
                    <tr key={employee.employeeId}>

                      <td>{employee.employeeId}</td>

                      <td className="ws-reports-name">
                        {employee.name}
                      </td>

                      <td>{employee.department}</td>

                      {period === "Daily" ? (
                        <>
                          <td>
                            {formatTime(record?.loginTime)}
                          </td>

                          <td>
                            {record?.isWorking
                              ? "Logged In"
                              : formatTime(
                                  record?.logoutTime
                                )}
                          </td>

                          <td>
                            {formatHours(
                              employee.totalWorkingTime
                            )}
                          </td>

                          <td>
                            <span
                              className={`ws-reports-status ${
                                (record?.status || "Not Marked")
                                  .toLowerCase()
                                  .replace(/\s+/g, "-")
                              }`}
                            >
                              {record?.status || "Not Marked"}
                            </span>
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="ws-reports-present">
                            {employee.presentDays}
                          </td>

                          <td className="ws-reports-absent">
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
                            {formatAttendanceRate(
                              employee.attendanceRate
                            )}
                          </td>
                        </>
                      )}

                    </tr>
                  );
                })

              ) : (
                <tr>
                  <td colSpan={period === "Daily" ? 7 : 8}>

                    <div className="ws-reports-empty">
                      <ClipboardList size={45} />

                      <h3>No Records Found</h3>

                      <p>
                        Try changing the selected filters.
                      </p>
                    </div>

                  </td>
                </tr>
              )}

            </tbody>

          </table>

        </div>

        <div className="ws-reports-footer">
          Showing {filteredPerformance.length} of{" "}
          {performance.length} employees
        </div>

      </div>

      <p className="ws-reports-note">
        Reports are based on recorded attendance only.
        Missing attendance records are not counted as
        absences. Attendance rates remain provisional
        until working-day and absence rules are configured.
      </p>

    </div>
  );
}

export default Reports;