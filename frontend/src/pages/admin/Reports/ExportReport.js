import {
  formatHours,
  formatAttendanceRate,
} from "../../../data/attendanceAnalytics";

import {
  formatTime,
} from "../../../data/attendanceStorage";

// Escape CSV values and prevent formula injection
const escapeCSV = (value) => {
  let text = String(value ?? "");

  if (/^\s*[=+\-@]/.test(text)) {
    text = "'" + text;
  }

  return `"${text.replace(/"/g, '""')}"`;
};

// Export attendance report
export const exportAttendanceReport = (
  performance,
  dateRange,
  period
) => {
  if (!dateRange || performance.length === 0) {
    return false;
  }

  let headers;
  let rows;

  if (period === "Daily") {
    headers = [
      "Employee ID",
      "Employee Name",
      "Department",
      "Date",
      "Login Time",
      "Logout Time",
      "Working Hours",
      "Status",
    ];

    rows = performance.map((employee) => {
      const record = employee.records[0];

      return [
        employee.employeeId,
        employee.name,
        employee.department,
        dateRange.fromDate,
        formatTime(record?.loginTime),
        record?.isWorking
          ? "Logged In"
          : formatTime(record?.logoutTime),
        formatHours(employee.totalWorkingTime),
        record?.status || "Not Marked",
      ];
    });
  } else {
    headers = [
      "Employee ID",
      "Employee Name",
      "Department",
      "From Date",
      "To Date",
      "Present Days",
      "Recorded Absent Days",
      "Recorded Leave Days",
      "Total Working Hours",
      "Average Working Hours",
      "Attendance Rate",
    ];

    rows = performance.map((employee) => [
      employee.employeeId,
      employee.name,
      employee.department,
      dateRange.fromDate,
      dateRange.toDate,
      employee.presentDays,
      employee.absentDays,
      employee.leaveDays,
      formatHours(employee.totalWorkingTime),
      employee.presentDays
        ? formatHours(employee.averageWorkingTime)
        : "—",
      formatAttendanceRate(employee.attendanceRate),
    ]);
  }

  const csvContent = [headers, ...rows]
    .map((row) =>
      row.map(escapeCSV).join(",")
    )
    .join("\r\n");

  const blob = new Blob(
    ["\uFEFF", csvContent],
    {
      type: "text/csv;charset=utf-8;",
    }
  );

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = url;

  link.download =
    `WorkSphere_Attendance_${period}_` +
    `${dateRange.fromDate}_to_${dateRange.toDate}.csv`;

  document.body.appendChild(link);

  link.click();

  document.body.removeChild(link);

  setTimeout(() => URL.revokeObjectURL(url), 1000);

  return true;
};