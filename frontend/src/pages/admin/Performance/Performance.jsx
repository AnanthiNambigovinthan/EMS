import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CalendarCheck,
  CircleCheck,
  ClipboardList,
  Clock,
  Eye,
  FolderKanban,
  ListChecks,
  Search,
  TrendingUp,
  Users,
  X,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";

import { getDepartmentsAPI } from "../../../api/departmentApi";
import {
  clearEmployeePerformance,
  fetchEmployeePerformance,
  fetchPerformanceReport,
} from "../../../redux/features/performance/performanceSlice";
import "./Performance.css";


const EMPTY_EMPLOYEES = [];

const parseDate = (value) => new Date(`${value}T00:00:00`);

const toISODate = (value) => {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const getTodayDate = () => toISODate(new Date());

const getDateRange = (period, selectedDate, customFrom, customTo) => {
  const date = parseDate(selectedDate);
  if (Number.isNaN(date.getTime())) return null;

  let start = new Date(date);
  let end = new Date(date);

  if (period === "Weekly") {
    const difference = (date.getDay() + 6) % 7;
    start.setDate(date.getDate() - difference);
    end = new Date(start);
    end.setDate(start.getDate() + 6);
  } else if (period === "Monthly") {
    start = new Date(date.getFullYear(), date.getMonth(), 1);
    end = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  } else if (period === "Yearly") {
    start = new Date(date.getFullYear(), 0, 1);
    end = new Date(date.getFullYear(), 11, 31);
  } else if (period === "Custom") {
    start = parseDate(customFrom);
    end = parseDate(customTo);
  }

  if (
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime()) ||
    start > end
  ) {
    return null;
  }

  return { fromDate: toISODate(start), toDate: toISODate(end) };
};

const formatDate = (value) => {
  if (!value) return "—";
  return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatHours = (hours) => {
  const minutes = Math.floor(Math.max(0, hours || 0) * 60);
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
};

const formatRate = (rate) =>
  rate === null || rate === undefined ? "Not Available" : `${rate}%`;

const statusClass = (status) =>
  (status || "not-available").toLowerCase().replace(/\s+/g, "-");

function Performance() {
  const dispatch = useDispatch();
  const {
    report,
    reportLoading,
    reportError,
    employeeDetails,
    employeeLoading,
    employeeError,
  } = useSelector((state) => state.performance);

  const [period, setPeriod] = useState("Monthly");
  const [selectedDate, setSelectedDate] = useState(getTodayDate);
  const [fromDate, setFromDate] = useState(getTodayDate);
  const [toDate, setToDate] = useState(getTodayDate);
  const [departmentId, setDepartmentId] = useState("");
  const [departments, setDepartments] = useState([]);
  const [departmentError, setDepartmentError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedEmployeeId, setSelectedEmployeeId] = useState(null);

  const dateRange = useMemo(
    () => getDateRange(period, selectedDate, fromDate, toDate),
    [period, selectedDate, fromDate, toDate]
  );

  useEffect(() => {
    let active = true;
    getDepartmentsAPI()
      .then((items) => {
        if (active) setDepartments(items);
      })
      .catch((error) => {
        if (active) setDepartmentError(error.message);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!dateRange) return;
    dispatch(fetchPerformanceReport({
      ...dateRange,
      departmentId,
    }));
  }, [dispatch, dateRange, departmentId]);

  useEffect(() => {
    if (!selectedEmployeeId || !dateRange) {
      dispatch(clearEmployeePerformance());
      return;
    }

    dispatch(fetchEmployeePerformance({
      employeeId: selectedEmployeeId,
      ...dateRange,
    }));
  }, [dispatch, selectedEmployeeId, dateRange]);

  const employees = report?.employees || EMPTY_EMPLOYEES;
  const visibleEmployees = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return employees;
    return employees.filter((employee) =>
      [
        employee.name,
        employee.employeeCode,
        employee.email,
        employee.designation,
        employee.department,
      ].some((value) => (value || "").toLowerCase().includes(term))
    );
  }, [employees, searchTerm]);

  const statistics = report?.statistics || {};
  const departmentSummaries = report?.departments || [];
  const selectedEmployee = employeeDetails?.employee;

  const resetFilters = () => {
    setPeriod("Monthly");
    setSelectedDate(getTodayDate());
    setFromDate(getTodayDate());
    setToDate(getTodayDate());
    setDepartmentId("");
    setSearchTerm("");
    setSelectedEmployeeId(null);
  };

  const closeDetails = () => {
    setSelectedEmployeeId(null);
    dispatch(clearEmployeePerformance());
  };

  const dateInputMax = getTodayDate();

  return (
    <div className="ws-performance">
      <div className="ws-performance-heading">
        <div>
          <h1>Performance Management</h1>
          <p>Review employee tasks, attendance and project participation</p>
        </div>
        <div className="ws-performance-live">
          <span />
          Database Performance Data
        </div>
      </div>

      <div className="ws-performance-filter-card">
        <div className="ws-performance-filters">
          <div className="ws-performance-field">
            <label htmlFor="performance-period">Report Period</label>
            <select
              id="performance-period"
              value={period}
              onChange={(event) => setPeriod(event.target.value)}
            >
              <option value="Daily">Daily</option>
              <option value="Weekly">Weekly</option>
              <option value="Monthly">Monthly</option>
              <option value="Yearly">Yearly</option>
              <option value="Custom">Custom Date Range</option>
            </select>
          </div>

          <div className="ws-performance-field">
            <label htmlFor="performance-department">Department</label>
            <select
              id="performance-department"
              value={departmentId}
              onChange={(event) => setDepartmentId(event.target.value)}
            >
              <option value="">All Departments</option>
              {departments.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.department_name}
                </option>
              ))}
            </select>
          </div>

          {period === "Custom" ? (
            <>
              <div className="ws-performance-field">
                <label htmlFor="performance-from-date">From Date</label>
                <input
                  id="performance-from-date"
                  type="date"
                  value={fromDate}
                  max={dateInputMax}
                  onChange={(event) => setFromDate(event.target.value)}
                />
              </div>
              <div className="ws-performance-field">
                <label htmlFor="performance-to-date">To Date</label>
                <input
                  id="performance-to-date"
                  type="date"
                  value={toDate}
                  min={fromDate}
                  max={dateInputMax}
                  onChange={(event) => setToDate(event.target.value)}
                />
              </div>
            </>
          ) : (
            <div className="ws-performance-field">
              <label htmlFor="performance-date">
                {period === "Monthly"
                  ? "Select Month"
                  : period === "Yearly"
                    ? "Select Year"
                    : period === "Weekly"
                      ? "Select Week Reference Date"
                      : "Select Date"}
              </label>
              {period === "Monthly" ? (
                <input
                  id="performance-date"
                  type="month"
                  value={selectedDate.slice(0, 7)}
                  max={dateInputMax.slice(0, 7)}
                  onChange={(event) => {
                    if (event.target.value) {
                      setSelectedDate(`${event.target.value}-01`);
                    }
                  }}
                />
              ) : period === "Yearly" ? (
                <select
                  id="performance-date"
                  value={selectedDate.slice(0, 4)}
                  onChange={(event) => setSelectedDate(`${event.target.value}-01-01`)}
                >
                  {Array.from(
                    { length: 10 },
                    (_, index) => new Date().getFullYear() - index
                  ).map((year) => (
                    <option key={year} value={year}>{year}</option>
                  ))}
                </select>
              ) : (
                <input
                  id="performance-date"
                  type="date"
                  value={selectedDate}
                  max={dateInputMax}
                  onChange={(event) => setSelectedDate(event.target.value)}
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

        <div className="ws-performance-range">
          <CalendarCheck size={17} />
          {dateRange ? (
            <span>
              Reporting from <strong>{formatDate(dateRange.fromDate)}</strong>
              {" "}to <strong>{formatDate(dateRange.toDate)}</strong>
            </span>
          ) : (
            <span>Please select a valid date range.</span>
          )}
        </div>
        {(departmentError || report?.notes?.length > 0) && (
          <div className="ws-performance-notices">
            {departmentError && (
              <p className="ws-performance-error" role="alert">
                Unable to load departments: {departmentError}
              </p>
            )}
            {report?.notes?.map((note) => (
              <p key={note} className="ws-performance-note">{note}</p>
            ))}
          </div>
        )}
      </div>

      {reportError && (
        <div className="ws-performance-error" role="alert">
          {reportError}
        </div>
      )}

      <div className="ws-performance-stats">
        {[
          {
            title: "Active Employees",
            value: statistics.totalEmployees ?? "—",
            icon: Users,
            color: "teal",
          },
          {
            title: "Tasks Assigned",
            value: statistics.totalAssignedTasks ?? "—",
            icon: ListChecks,
            color: "blue",
          },
          {
            title: "Tasks Completed",
            value: statistics.completedTasks ?? "—",
            icon: CircleCheck,
            color: "green",
          },
          {
            title: "Average Attendance",
            value: formatRate(statistics.averageAttendanceRate),
            icon: CalendarCheck,
            color: "orange",
          },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.title} className={`ws-performance-stat ${stat.color}`}>
              <div className="ws-performance-stat-icon">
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

      <section className="ws-performance-chart-card">
        <div className="ws-performance-table-heading">
          <div>
            <h2>Department Performance</h2>
            <p>Task completion and attendance rates</p>
          </div>
        </div>
        {departmentSummaries.length ? (
          <div className="ws-performance-chart-list">
            {departmentSummaries.map((item) => (
              <div className="ws-performance-chart-row" key={item.departmentId ?? "unassigned"}>
                <strong>{item.department}</strong>
                <div className="ws-performance-chart-metric">
                  <span>Tasks</span>
                  <div className="ws-performance-chart-track">
                    <div
                      className="ws-performance-chart-fill task"
                      style={{ width: `${item.averageTaskCompletionRate ?? 0}%` }}
                    />
                  </div>
                  <b>{formatRate(item.averageTaskCompletionRate)}</b>
                </div>
                <div className="ws-performance-chart-metric">
                  <span>Attendance</span>
                  <div className="ws-performance-chart-track">
                    <div
                      className="ws-performance-chart-fill attendance"
                      style={{ width: `${item.averageAttendanceRate ?? 0}%` }}
                    />
                  </div>
                  <b>{formatRate(item.averageAttendanceRate)}</b>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="ws-performance-chart-empty">
            Department statistics will appear when employee data is available.
          </p>
        )}
      </section>

      <div className="ws-performance-table-card">
        <div className="ws-performance-table-heading">
          <div>
            <h2>Employee Performance</h2>
            <p>
              {visibleEmployees.length} employees for the selected period
            </p>
          </div>
          <div className="ws-performance-search">
            <Search size={18} />
            <input
              type="search"
              placeholder="Search employees..."
              aria-label="Search employees"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </div>
        </div>

        {reportLoading && (
          <p className="ws-performance-loading" role="status">
            Loading performance data…
          </p>
        )}

        <div className="ws-performance-table-wrapper">
          <table className="ws-performance-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Department</th>
                <th>Assigned</th>
                <th>Completed</th>
                <th>Pending</th>
                <th>In Progress</th>
                <th>Overdue</th>
                <th>Task Completion</th>
                <th>Attendance</th>
                <th>Projects</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleEmployees.length ? visibleEmployees.map((employee) => (
                <tr key={employee.employeeId}>
                  <td>
                    <div className="ws-performance-employee">
                      <div className="ws-performance-avatar">
                        {(employee.name || "Employee")
                          .trim()
                          .split(/\s+/)
                          .map((word) => word[0])
                          .join("")
                          .slice(0, 2)
                          .toUpperCase()}
                      </div>
                      <div>
                        <h4>{employee.name}</h4>
                        <span>{employee.employeeCode}</span>
                        <small>{employee.designation || "Designation not set"}</small>
                      </div>
                    </div>
                  </td>
                  <td>{employee.department || "Unassigned"}</td>
                  <td>{employee.totalAssignedTasks}</td>
                  <td className="ws-performance-present">{employee.completedTasks}</td>
                  <td>{employee.pendingTasks}</td>
                  <td>{employee.inProgressTasks}</td>
                  <td className="ws-performance-absent">{employee.overdueTasks}</td>
                  <td>{formatRate(employee.taskCompletionRate)}</td>
                  <td>
                    <div className="ws-performance-rate">
                      <span>{formatRate(employee.attendanceRate)}</span>
                      {employee.attendanceRate !== null && (
                        <div className="ws-performance-progress">
                          <div
                            style={{
                              width: `${employee.attendanceRate}%`,
                              background: employee.attendanceRate >= 85
                                ? "#16a34a"
                                : employee.attendanceRate >= 75
                                  ? "#d97706"
                                  : "#dc2626",
                            }}
                          />
                        </div>
                      )}
                      <small>{employee.attendanceClassification}</small>
                    </div>
                  </td>
                  <td>{employee.projectCount}</td>
                  <td>
                    <button
                      type="button"
                      className="ws-performance-view"
                      title="View employee performance details"
                      aria-label={`View ${employee.name} performance`}
                      onClick={() => setSelectedEmployeeId(employee.employeeId)}
                    >
                      <Eye size={18} />
                    </button>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={11}>
                    <div className="ws-performance-empty">
                      <ClipboardList size={45} />
                      <h3>{reportLoading ? "Loading" : "No Employees Found"}</h3>
                      <p>
                        {searchTerm
                          ? "Try changing your search or filters."
                          : "No performance data is available for this period."}
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="ws-performance-footer">
          Showing {visibleEmployees.length} of {employees.length} employees
        </div>
      </div>

      {selectedEmployeeId && (
        <section className="ws-performance-detail-card">
          {employeeLoading ? (
            <p className="ws-performance-loading" role="status">
              Loading employee performance…
            </p>
          ) : employeeError ? (
            <p className="ws-performance-error" role="alert">{employeeError}</p>
          ) : selectedEmployee ? (
            <>
              <div className="ws-performance-detail-heading">
                <div className="ws-performance-detail-title">
                  <TrendingUp size={25} />
                  <div>
                    <h2>{selectedEmployee.name}</h2>
                    <p>
                      {selectedEmployee.employeeCode} ·{" "}
                      {selectedEmployee.designation || "Designation not set"} ·{" "}
                      {selectedEmployee.department || "Unassigned"}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  className="ws-performance-close"
                  aria-label="Close employee details"
                  onClick={closeDetails}
                >
                  <X size={22} />
                </button>
              </div>

              <div className="ws-performance-detail-stats">
                <div><strong>{selectedEmployee.totalAssignedTasks}</strong><span>Assigned</span></div>
                <div><strong>{selectedEmployee.completedTasks}</strong><span>Completed</span></div>
                <div><strong>{selectedEmployee.pendingTasks}</strong><span>Pending</span></div>
                <div><strong>{selectedEmployee.inProgressTasks}</strong><span>In Progress</span></div>
                <div><strong>{selectedEmployee.overdueTasks}</strong><span>Overdue</span></div>
                <div><strong>{formatRate(selectedEmployee.taskCompletionRate)}</strong><span>Completion</span></div>
                <div><strong>{formatRate(selectedEmployee.attendanceRate)}</strong><span>Attendance</span></div>
                <div><strong>{formatHours(selectedEmployee.totalWorkingHours)}</strong><span>Working Hours</span></div>
              </div>

              <div className="ws-performance-detail-section">
                <h3><ListChecks size={18} /> Tasks due in period</h3>
                <div className="ws-performance-table-wrapper">
                  <table className="ws-performance-table">
                    <thead>
                      <tr><th>Task</th><th>Project</th><th>Deadline</th><th>Status</th></tr>
                    </thead>
                    <tbody>
                      {employeeDetails.tasks.length ? employeeDetails.tasks.map((task) => (
                        <tr key={task.taskId}>
                          <td>{task.title}</td>
                          <td>{task.projectName || "—"}</td>
                          <td>{formatDate(task.deadline)}</td>
                          <td>
                            <span className={`ws-performance-status ${statusClass(task.status)}`}>
                              {task.status}
                            </span>
                          </td>
                        </tr>
                      )) : (
                        <tr><td colSpan={4}>No assigned tasks due in this period.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="ws-performance-detail-section">
                <h3><FolderKanban size={18} /> Project participation</h3>
                <div className="ws-performance-project-list">
                  {employeeDetails.projects.length ? employeeDetails.projects.map((project) => (
                    <div key={project.projectId} className="ws-performance-project">
                      <strong>{project.name}</strong>
                      <span>{project.status}</span>
                      <small>
                        {formatDate(project.startDate)} – {formatDate(project.endDate)}
                      </small>
                    </div>
                  )) : (
                    <p>No project participation is recorded for this period.</p>
                  )}
                </div>
              </div>

              <div className="ws-performance-detail-section">
                <h3><Clock size={18} /> Attendance history</h3>
                <div className="ws-performance-table-wrapper">
                  <table className="ws-performance-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Check In</th>
                        <th>Check Out</th>
                        <th>Hours</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {employeeDetails.attendanceRecords.length ? (
                        employeeDetails.attendanceRecords.map((record) => (
                          <tr key={record.date}>
                            <td>{formatDate(record.date)}</td>
                            <td>{record.loginTime ? new Date(record.loginTime).toLocaleTimeString() : "—"}</td>
                            <td>{record.logoutTime ? new Date(record.logoutTime).toLocaleTimeString() : "—"}</td>
                            <td>{record.workedHours === null ? "—" : formatHours(record.workedHours)}</td>
                            <td>
                              <span className={`ws-performance-status ${statusClass(record.status)}`}>
                                {record.status}
                              </span>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr><td colSpan={5}>No attendance entries in this period.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : (
            <div className="ws-performance-empty">
              <AlertTriangle size={32} />
              <p>Employee performance details are unavailable.</p>
            </div>
          )}
        </section>
      )}

      <p className="ws-performance-note">
        Attendance rates use Present/Late = 1, Half Day = 0.5 and Absent = 0;
        approved leave and unscheduled or unfinalized days are excluded.
        No overall employee rating or ranking is calculated.
      </p>
    </div>
  );
}

export default Performance;
