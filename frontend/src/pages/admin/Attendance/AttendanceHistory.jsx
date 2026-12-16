import { useEffect, useState } from "react";
import { X } from "lucide-react";

import { getAdminMonthlyAttendanceAPI } from "../../../api/adminAttendanceApi";
import "./AttendanceHistory.css";

const currentMonth = () => {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
};

function AttendanceHistory({ employee, onClose }) {
  const [month, setMonth] = useState(currentMonth);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const [year, selectedMonth] = month.split("-").map(Number);
    getAdminMonthlyAttendanceAPI(employee.employeeId, year, selectedMonth)
      .then((response) => {
        if (active) {
          setSummary(response);
          setError("");
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.message || "Unable to load attendance history.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [employee.employeeId, month]);

  return (
    <div className="ws-attendance-history-backdrop" role="presentation">
      <section
        className="ws-attendance-history"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ws-attendance-history-title"
      >
        <header className="ws-attendance-history-heading">
          <div>
            <h2 id="ws-attendance-history-title">Attendance History</h2>
            <p>{employee.employeeName} · {employee.employeeCode}</p>
          </div>
          <button type="button" aria-label="Close history" onClick={onClose}>
            <X size={20} />
          </button>
        </header>

        <label className="ws-attendance-history-month">
          Select month
          <input
            type="month"
            value={month}
            max={currentMonth()}
            onChange={(event) => {
              setLoading(true);
              setMonth(event.target.value);
            }}
          />
        </label>

        {loading ? (
          <p role="status">Loading attendance history...</p>
        ) : error ? (
          <p className="ws-attendance-history-error" role="alert">{error}</p>
        ) : summary ? (
          <>
            <div className="ws-attendance-history-summary">
              <span>Working days <strong>{summary.totalWorkingDays}</strong></span>
              <span>Present <strong>{summary.present}</strong></span>
              <span>Absent <strong>{summary.absent}</strong></span>
              <span>Late <strong>{summary.late}</strong></span>
              <span>Half day <strong>{summary.halfDay}</strong></span>
              <span>On leave <strong>{summary.onLeave}</strong></span>
              <span>Hours <strong>{summary.workedHours}</strong></span>
            </div>
            <div className="ws-attendance-history-table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Check in</th>
                    <th>Check out</th>
                    <th>Hours</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.records.map((record) => (
                    <tr key={record.date}>
                      <td>{record.date}</td>
                      <td>{record.loginTime ? new Date(record.loginTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—"}</td>
                      <td>{record.logoutTime ? new Date(record.logoutTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—"}</td>
                      <td>{record.workedHours ?? "—"}</td>
                      <td>{[record.status, ...(record.additionalStatuses || [])].join(" · ")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : null}
      </section>
    </div>
  );
}

export default AttendanceHistory;