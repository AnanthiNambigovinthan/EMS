import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  BarChart3,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Download,
  Printer,
  Search,
  Users,
} from "lucide-react";

import { getAllEmployeesAPI } from "../../../api/adminEmployeeApi";
import { getDepartmentsAPI } from "../../../api/departmentApi";
import {
  clearReportData,
  clearReportError,
  fetchAdminReport,
} from "../../../redux/features/reports/reportSlice";
import ReportCharts from "./ReportCharts";
import {
  exportReportCSV,
  exportReportExcel,
} from "./ExportReport";
import "./Reports.css";

const REPORT_GROUPS = [
  {
    label: "Employee Reports",
    types: [
      ["employee_summary", "Employee Summary"],
      ["employee_joining", "Employee Joining"],
      ["employee_details", "Employee Details"],
    ],
  },
  {
    label: "Attendance Reports",
    types: [
      ["attendance_daily", "Daily Attendance"],
      ["attendance_monthly", "Monthly Attendance"],
      ["attendance_employee", "Employee Attendance"],
      ["attendance_department", "Department Attendance"],
    ],
  },
  {
    label: "Leave Reports",
    types: [
      ["leave_summary", "Leave Requests"],
      ["leave_employee", "Employee Leave"],
      ["leave_department", "Department Leave"],
      ["leave_type", "Leave Type Distribution"],
      ["leave_balance", "Leave Balance and Utilization"],
    ],
  },
  {
    label: "Project Reports",
    types: [["project_summary", "Project Summary"]],
  },
  {
    label: "Task Reports",
    types: [
      ["task_summary", "Task Summary"],
      ["task_monthly", "Monthly Task Completion"],
      ["task_employee", "Employee Tasks"],
      ["task_project", "Project Tasks"],
    ],
  },
  {
    label: "Performance Reports",
    types: [
      ["performance_summary", "Employee Performance"],
      ["performance_department", "Department Performance"],
    ],
  },
];

const PAGE_SIZE = 50;

const todayString = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};

const currentMonth = () => todayString().slice(0, 7);

const initialDateFilters = () => ({
  dateMode: "range",
  fromDate: `${currentMonth()}-01`,
  toDate: todayString(),
  month: currentMonth(),
  year: todayString().slice(0, 4),
});

const displayValue = (value) => {
  if (value === null || value === undefined) return "Not Available";
  if (value === "") return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (Array.isArray(value)) return value.join(", ") || "—";
  if (typeof value === "number") return value.toLocaleString();
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(`${value}T00:00:00`).toLocaleDateString();
  }
  return String(value);
};

const humanize = (value) =>
  value
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/^./, (letter) => letter.toUpperCase());

const optionId = (item) => item?.id ?? item?.department_id ?? item?.employee_id;

function Reports() {
  const dispatch = useDispatch();
  const { report, loading, error } = useSelector((state) => state.reports);
  const [reportType, setReportType] = useState("employee_summary");
  const [dateFilters, setDateFilters] = useState(initialDateFilters);
  const [departmentId, setDepartmentId] = useState("");
  const [employeeId, setEmployeeId] = useState("");
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");
  const [offset, setOffset] = useState(0);
  const [departments, setDepartments] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [optionsError, setOptionsError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.allSettled([getDepartmentsAPI(), getAllEmployeesAPI()])
      .then(([departmentResult, employeeResult]) => {
        if (!active) return;
        const failures = [];
        if (departmentResult.status === "fulfilled") {
          setDepartments(Array.isArray(departmentResult.value) ? departmentResult.value : []);
        } else {
          failures.push(`Departments: ${departmentResult.reason.message}`);
        }
        if (employeeResult.status === "fulfilled") {
          setEmployees(Array.isArray(employeeResult.value) ? employeeResult.value : []);
        } else {
          failures.push(`Employees: ${employeeResult.reason.message}`);
        }
        setOptionsError(failures.join(" "));
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchText.trim());
      setOffset(0);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchText]);

  const query = useMemo(() => {
    const filters = {
      reportType,
      departmentId,
      employeeId,
      search,
      limit: PAGE_SIZE,
      offset,
    };
    if (dateFilters.dateMode === "range") {
      filters.fromDate = dateFilters.fromDate;
      filters.toDate = dateFilters.toDate;
    } else if (dateFilters.dateMode === "month") {
      const [year, month] = dateFilters.month.split("-");
      filters.year = year;
      filters.month = month;
    } else {
      filters.year = dateFilters.year;
    }
    return filters;
  }, [dateFilters, departmentId, employeeId, offset, reportType, search]);

  const filterError = useMemo(() => {
    if (dateFilters.dateMode === "range") {
      if (!dateFilters.fromDate || !dateFilters.toDate) {
        return "Select both a start date and an end date.";
      }
      if (dateFilters.fromDate > dateFilters.toDate) {
        return "Start date must be on or before end date.";
      }
    } else if (dateFilters.dateMode === "month") {
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(dateFilters.month)) {
        return "Select a valid month.";
      }
    } else if (!/^(19\d{2}|20\d{2}|21\d{2}|2200)$/.test(dateFilters.year)) {
      return "Select a year between 1900 and 2200.";
    }
    return "";
  }, [dateFilters]);

  useEffect(() => {
    if (filterError) {
      dispatch(clearReportData());
      return;
    }
    dispatch(fetchAdminReport(query));
  }, [dispatch, filterError, query]);

  const updateDateFilter = (key, value) => {
    setDateFilters((current) => ({ ...current, [key]: value }));
    setOffset(0);
  };

  const resetFilters = () => {
    setDateFilters(initialDateFilters());
    setDepartmentId("");
    setEmployeeId("");
    setSearchText("");
    setSearch("");
    setOffset(0);
    dispatch(clearReportError());
  };

  const selectedReportTitle =
    REPORT_GROUPS.flatMap((group) => group.types)
      .find(([value]) => value === reportType)?.[1] || "Report";
  const summaryEntries = Object.entries(report?.summary || {});
  const pageNumber = Math.floor(offset / PAGE_SIZE) + 1;
  const pageCount = Math.max(1, Math.ceil((report?.totalCount || 0) / PAGE_SIZE));
  const hasRows = Boolean(report?.rows?.length);

  const exportCurrentPage = (exporter) => {
    if (!report || !hasRows) return;
    exporter(report);
  };

  return (
    <div className="ws-reports">
      <div className="ws-reports-heading">
        <div>
          <h1>Reports &amp; Analytics</h1>
          <p>Review workforce, attendance, leave, project, task and performance data</p>
        </div>
        <div className="ws-reports-actions">
          <button
            type="button"
            className="ws-reports-export"
            onClick={() => exportCurrentPage(exportReportCSV)}
            disabled={!hasRows || loading}
          >
            <Download size={18} />
            Export CSV
          </button>
          <button
            type="button"
            className="ws-reports-export secondary"
            onClick={() => exportCurrentPage(exportReportExcel)}
            disabled={!hasRows || loading}
          >
            <Download size={18} />
            Export Excel
          </button>
          <button
            type="button"
            className="ws-reports-export secondary"
            onClick={() => window.print()}
            disabled={!report}
          >
            <Printer size={18} />
            Print / PDF
          </button>
        </div>
      </div>

      <section className="ws-reports-filter-card" aria-label="Report filters">
        <div className="ws-reports-filters">
          <div className="ws-reports-field">
            <label htmlFor="report-type">Report Type</label>
            <select
              id="report-type"
              value={reportType}
              onChange={(event) => {
                setReportType(event.target.value);
                setOffset(0);
              }}
            >
              {REPORT_GROUPS.map((group) => (
                <optgroup key={group.label} label={group.label}>
                  {group.types.map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>

          <div className="ws-reports-field">
            <label htmlFor="report-date-mode">Date Filter</label>
            <select
              id="report-date-mode"
              value={dateFilters.dateMode}
              onChange={(event) => updateDateFilter("dateMode", event.target.value)}
            >
              <option value="range">Date range</option>
              <option value="month">Month</option>
              <option value="year">Year</option>
            </select>
          </div>

          {dateFilters.dateMode === "range" ? (
            <>
              <div className="ws-reports-field">
                <label htmlFor="report-from">From Date</label>
                <input
                  id="report-from"
                  type="date"
                  value={dateFilters.fromDate}
                  max={dateFilters.toDate || undefined}
                  onChange={(event) => updateDateFilter("fromDate", event.target.value)}
                />
              </div>
              <div className="ws-reports-field">
                <label htmlFor="report-to">To Date</label>
                <input
                  id="report-to"
                  type="date"
                  value={dateFilters.toDate}
                  min={dateFilters.fromDate || undefined}
                  onChange={(event) => updateDateFilter("toDate", event.target.value)}
                />
              </div>
            </>
          ) : dateFilters.dateMode === "month" ? (
            <div className="ws-reports-field">
              <label htmlFor="report-month">Month</label>
              <input
                id="report-month"
                type="month"
                value={dateFilters.month}
                onChange={(event) => updateDateFilter("month", event.target.value)}
              />
            </div>
          ) : (
            <div className="ws-reports-field">
              <label htmlFor="report-year">Year</label>
              <input
                id="report-year"
                type="number"
                min="1900"
                max="2200"
                value={dateFilters.year}
                onChange={(event) => updateDateFilter("year", event.target.value)}
              />
            </div>
          )}

          <div className="ws-reports-field">
            <label htmlFor="report-department">Department</label>
            <select
              id="report-department"
              value={departmentId}
              onChange={(event) => {
                setDepartmentId(event.target.value);
                setOffset(0);
              }}
            >
              <option value="">All Departments</option>
              {departments.map((item) => (
                <option key={optionId(item)} value={optionId(item)}>
                  {item.department_name || item.name || `Department ${optionId(item)}`}
                </option>
              ))}
            </select>
          </div>

          <div className="ws-reports-field">
            <label htmlFor="report-employee">Employee</label>
            <select
              id="report-employee"
              value={employeeId}
              onChange={(event) => {
                setEmployeeId(event.target.value);
                setOffset(0);
              }}
            >
              <option value="">All Employees</option>
              {employees.map((item) => (
                <option key={optionId(item)} value={optionId(item)}>
                  {item.full_name || item.name || item.employee_id || `Employee ${optionId(item)}`}
                </option>
              ))}
            </select>
          </div>

          <button type="button" className="ws-reports-reset" onClick={resetFilters}>
            Reset Filters
          </button>
        </div>

        <div className="ws-reports-secondary-filters">
          <label className="ws-reports-search" htmlFor="report-search">
            <Search size={18} />
            <input
              id="report-search"
              type="search"
              placeholder="Search report data..."
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
            />
          </label>
          {report && (
            <div className="ws-reports-range">
              <CalendarCheck size={18} />
              <span>
                {report.fromDate} to {report.toDate}
              </span>
            </div>
          )}
        </div>
      </section>

      {optionsError && (
        <div className="ws-reports-alert" role="status">{optionsError}</div>
      )}
      {filterError && (
        <div className="ws-reports-alert error" role="alert">{filterError}</div>
      )}
      {error && (
        <div className="ws-reports-alert error" role="alert">
          <span>{error}</span>
          <button type="button" onClick={() => dispatch(fetchAdminReport(query))}>
            Retry
          </button>
        </div>
      )}

      {report && (
        <>
          <section className="ws-reports-stats" aria-label="Report statistics">
            {summaryEntries.map(([key, value], index) => {
              const Icon = index % 2 === 0 ? Users : BarChart3;
              return (
                <div
                  key={key}
                  className={`ws-reports-stat ${["teal", "green", "blue", "orange"][index % 4]}`}
                >
                  <div className="ws-reports-stat-icon"><Icon size={24} /></div>
                  <div>
                    <p>{humanize(key)}</p>
                    <h2>{displayValue(value)}</h2>
                  </div>
                </div>
              );
            })}
          </section>

          <ReportCharts charts={report.charts || []} />

          <section className="ws-reports-table-card">
            <div className="ws-reports-table-heading">
              <div>
                <h2>{report.title || selectedReportTitle}</h2>
                <p>
                  {report.totalCount.toLocaleString()} matching rows
                  {search ? ` for “${search}”` : ""}
                </p>
              </div>
              <span className="ws-reports-page-size">
                Page {pageNumber} of {pageCount}
              </span>
            </div>

            {loading ? (
              <div className="ws-reports-loading" role="status">Loading report…</div>
            ) : hasRows ? (
              <div className="ws-reports-table-wrapper">
                <table className="ws-reports-table">
                  <thead>
                    <tr>
                      {report.columns.map((column) => (
                        <th key={column.key}>{column.label}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {report.rows.map((row, rowIndex) => (
                      <tr key={`${reportType}-${offset}-${rowIndex}`}>
                        {report.columns.map((column) => {
                          const value = row[column.key];
                          return (
                            <td
                              key={column.key}
                              className={column.key.toLowerCase().includes("name") ? "ws-reports-name" : ""}
                            >
                              {column.key.toLowerCase().includes("status") && value ? (
                                <span className={`ws-reports-status ${String(value).toLowerCase().replace(/\s+/g, "-")}`}>
                                  {displayValue(value)}
                                </span>
                              ) : displayValue(value)}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="ws-reports-empty">
                <BarChart3 size={44} />
                <h3>No Records Found</h3>
                <p>Try changing the selected report or filters.</p>
              </div>
            )}

            <div className="ws-reports-footer">
              <span>
                Showing {hasRows ? offset + 1 : 0}–
                {Math.min(offset + (report.rows?.length || 0), report.totalCount)} of {report.totalCount}
              </span>
              <div className="ws-reports-pagination">
                <button
                  type="button"
                  aria-label="Previous page"
                  disabled={offset === 0 || loading}
                  onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  type="button"
                  aria-label="Next page"
                  disabled={offset + PAGE_SIZE >= report.totalCount || loading}
                  onClick={() => setOffset(offset + PAGE_SIZE)}
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          </section>

          {report.notes?.map((note) => (
            <p className="ws-reports-note" key={note}>{note}</p>
          ))}
          <p className="ws-reports-note">
            Exports and print include the rows on the current page and the report summary.
          </p>
        </>
      )}

      {!report && loading && <div className="ws-reports-loading" role="status">Loading report…</div>}
    </div>
  );
}

export default Reports;
