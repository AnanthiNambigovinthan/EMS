import {
  getActiveEmployees,
  getAttendance,
  getLocalDate,
  getTodayDate,
  calculateWorkingTime,
} from "./attendanceStorage";

// Convert date string into local date
const parseDate = (date) => {
  return new Date(`${date}T00:00:00`);
};

// Normalize employee email
const normalizeEmail = (email) => {
  return (email || "").trim().toLowerCase();
};

// Get date range based on selected period
export const getDateRange = (
  period,
  selectedDate = getTodayDate(),
  customFrom = "",
  customTo = ""
) => {
  const date = parseDate(selectedDate);

  let start = new Date(date);
  let end = new Date(date);

  switch (period) {
    case "Daily":
      break;

    case "Weekly": {
      // Monday to Sunday
      const day = date.getDay();
      const difference = (day + 6) % 7;

      start.setDate(date.getDate() - difference);

      end = new Date(start);
      end.setDate(start.getDate() + 6);

      break;
    }

    case "Monthly":
      start = new Date(
        date.getFullYear(),
        date.getMonth(),
        1
      );

      end = new Date(
        date.getFullYear(),
        date.getMonth() + 1,
        0
      );

      break;

    case "Yearly":
      start = new Date(date.getFullYear(), 0, 1);
      end = new Date(date.getFullYear(), 11, 31);

      break;

    case "Custom":
      start = parseDate(customFrom);
      end = parseDate(customTo);

      break;

    default:
      break;
  }

  if (
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime()) ||
    start > end
  ) {
    return null;
  }

  return {
    fromDate: getLocalDate(start),
    toDate: getLocalDate(end),
  };
};

// Get dynamic department names
export const getDepartments = () => {
  const employees = getActiveEmployees();

  return [
    ...new Set(
      employees.map((employee) => employee.department)
    ),
  ]
    .filter(Boolean)
    .sort();
};

// Check whether date is inside selected range
export const isDateInRange = (
  date,
  fromDate,
  toDate
) => {
  return date >= fromDate && date <= toDate;
};

// Calculate attendance percentage
export const calculateAttendanceRate = (
  presentDays,
  absentDays
) => {
  const totalDays = presentDays + absentDays;

  if (totalDays === 0) return null;

  return Number(
    ((presentDays / totalDays) * 100).toFixed(2)
  );
};

// Format attendance percentage
export const formatAttendanceRate = (rate) => {
  return rate === null ? "—" : `${rate}%`;
};

// Format working hours
export const formatHours = (milliseconds) => {
  const totalMinutes = Math.floor(
    Math.max(0, milliseconds) / 60000
  );

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return `${hours}h ${minutes}m`;
};

// Get attendance classification
export const getPerformanceStatus = (rate) => {
  if (rate === null) return "Not Evaluated";

  if (rate >= 95) return "Excellent";

  if (rate >= 85) return "Good";

  if (rate >= 75) return "Average";

  return "Needs Improvement";
};

// Get attendance records for an employee
export const getEmployeeRecords = (
  employee,
  fromDate,
  toDate
) => {
  const {
    attendanceRecords = [],
    activeSession = null,
  } = getAttendance();

  const email = normalizeEmail(employee.email);

  const today = getTodayDate();

  const records = attendanceRecords
    .filter((record) => {
      const recordDate = record.loginTime
        ? getLocalDate(record.loginTime)
        : record.date;

      return (
        normalizeEmail(record.employeeEmail) === email &&
        recordDate <= today &&
        isDateInRange(recordDate, fromDate, toDate)
      );
    })
    .map((record) => ({
      ...record,

      date: record.loginTime
        ? getLocalDate(record.loginTime)
        : record.date,

      // Any recorded login is considered Present
      status: record.loginTime
        ? "Present"
        : record.status,

      workingTime: record.loginTime && record.logoutTime
        ? calculateWorkingTime(
            record.loginTime,
            record.logoutTime
          )
        : 0,

      isWorking: false,
    }));

  // Include currently logged-in employee
  if (
    activeSession?.loginTime &&
    normalizeEmail(activeSession.employeeEmail) === email
  ) {
    const sessionDate = getLocalDate(
      activeSession.loginTime
    );

    if (
      sessionDate <= today &&
      isDateInRange(sessionDate, fromDate, toDate)
    ) {
      records.push({
        employeeEmail: email,
        date: sessionDate,
        loginTime: activeSession.loginTime,
        logoutTime: null,
        workingTime: calculateWorkingTime(
          activeSession.loginTime,
          null
        ),
        status: "Present",
        isWorking: true,
      });
    }
  }

  return records.sort(
    (a, b) => a.date.localeCompare(b.date)
  );
};

// Calculate individual employee performance
export const getEmployeePerformance = (
  employee,
  fromDate,
  toDate
) => {
  const records = getEmployeeRecords(
    employee,
    fromDate,
    toDate
  );

  // Group records by attendance date
  const dailyRecords = new Map();

  records.forEach((record) => {
    const existing = dailyRecords.get(record.date);

    // Prefer a live session or a record containing login
    if (
      !existing ||
      record.isWorking ||
      (!existing.loginTime && record.loginTime)
    ) {
      dailyRecords.set(record.date, record);
    }
  });

  const uniqueRecords = [...dailyRecords.values()];

  const presentDays = uniqueRecords.filter(
    (record) => record.status === "Present"
  ).length;

  const absentDays = uniqueRecords.filter(
    (record) => record.status === "Absent"
  ).length;

  const leaveDays = uniqueRecords.filter(
    (record) => record.status === "On Leave"
  ).length;

  const totalWorkingTime = uniqueRecords.reduce(
    (total, record) => total + record.workingTime,
    0
  );

  const averageWorkingTime =
    presentDays > 0
      ? totalWorkingTime / presentDays
      : 0;

  // Avoid misleading percentages until absence
  // tracking and working-day policies are configured.
  const attendanceRate =
    absentDays > 0
      ? calculateAttendanceRate(
          presentDays,
          absentDays
        )
      : null;

  return {
    employeeId: employee.id,
    name: employee.name,
    email: employee.email,
    department: employee.department,
    designation: employee.designation,

    presentDays,
    absentDays,
    leaveDays,

    totalWorkingTime,
    averageWorkingTime,

    attendanceRate,

    performanceStatus:
      getPerformanceStatus(attendanceRate),

    isWorking: uniqueRecords.some(
      (record) => record.isWorking
    ),

    records: uniqueRecords,
  };
};

// Get all employees' performance
export const getPerformanceData = (
  fromDate,
  toDate,
  department = ""
) => {
  let employees = getActiveEmployees();

  if (department && department !== "All Departments") {
    employees = employees.filter(
      (employee) => employee.department === department
    );
  }

  return employees.map((employee) =>
    getEmployeePerformance(
      employee,
      fromDate,
      toDate
    )
  );
};

// Calculate overall attendance summary
export const getAttendanceSummary = (
  performanceData
) => {
  const totalEmployees = performanceData.length;

  const presentDays = performanceData.reduce(
    (total, employee) =>
      total + employee.presentDays,
    0
  );

  const absentDays = performanceData.reduce(
    (total, employee) =>
      total + employee.absentDays,
    0
  );

  const leaveDays = performanceData.reduce(
    (total, employee) =>
      total + employee.leaveDays,
    0
  );

  const totalWorkingTime = performanceData.reduce(
    (total, employee) =>
      total + employee.totalWorkingTime,
    0
  );

  const averageWorkingTime =
    presentDays > 0
      ? totalWorkingTime / presentDays
      : 0;

  const attendanceRate =
    absentDays > 0
      ? calculateAttendanceRate(
          presentDays,
          absentDays
        )
      : null;

  const currentlyWorking = performanceData.filter(
    (employee) => employee.isWorking
  ).length;

  return {
    totalEmployees,
    presentDays,
    absentDays,
    leaveDays,
    totalWorkingTime,
    averageWorkingTime,
    attendanceRate,
    currentlyWorking,
  };
};

// Department-wise attendance summary
export const getDepartmentAnalytics = (
  performanceData
) => {
  const departments = [
    ...new Set(
      performanceData.map(
        (employee) => employee.department
      )
    ),
  ].filter(Boolean);

  return departments.map((department) => {
    const employees = performanceData.filter(
      (employee) => employee.department === department
    );

    const summary = getAttendanceSummary(employees);

    return {
      department,
      ...summary,

      workingHours: Number(
        (summary.totalWorkingTime / 3600000)
          .toFixed(2)
      ),
    };
  });
};

// Daily attendance trend for charts
export const getAttendanceTrend = (
  performanceData
) => {
  const trend = {};

  performanceData.forEach((employee) => {
    employee.records.forEach((record) => {
      if (!trend[record.date]) {
        trend[record.date] = {
          date: record.date,
          present: 0,
          absent: 0,
          onLeave: 0,
          workingHours: 0,
        };
      }

      if (record.status === "Present") {
        trend[record.date].present++;
      }

      if (record.status === "Absent") {
        trend[record.date].absent++;
      }

      if (record.status === "On Leave") {
        trend[record.date].onLeave++;
      }

      trend[record.date].workingHours +=
        record.workingTime / 3600000;
    });
  });

  return Object.values(trend)
    .map((record) => ({
      ...record,

      workingHours: Number(
        record.workingHours.toFixed(2)
      ),
    }))
    .sort(
      (a, b) => a.date.localeCompare(b.date)
    );
};