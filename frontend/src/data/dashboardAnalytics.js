import {
  getEmployees,
  getAttendance,
  getLocalDate,
  getTodayDate,
} from "./attendanceStorage";

import { getLeaves } from "./leaveStorage";

// Normalize email
const normalizeEmail = (email) =>
  (email || "").trim().toLowerCase();

// Get employees without duplicate IDs
export const getUniqueEmployees = () => {
  const employees = getEmployees();

  return [
    ...new Map(
      employees.map((employee) => [
        employee.id,
        employee,
      ])
    ).values(),
  ];
};

// Calculate attendance for a selected date
export const getDailyAttendanceSummary = (date) => {
  const employees = getUniqueEmployees().filter(
    (employee) => employee.status === "Active"
  );

  const {
    attendanceRecords = [],
    activeSession = null,
  } = getAttendance();

  const leaves = getLeaves();

  let present = 0;
  let absent = 0;
  let onLeave = 0;
  let notMarked = 0;

  employees.forEach((employee) => {
    const email = normalizeEmail(employee.email);

    const records = attendanceRecords.filter(
      (record) =>
        normalizeEmail(record.employeeEmail) === email &&
        (
          record.loginTime
            ? getLocalDate(record.loginTime)
            : record.date
        ) === date
    );

    // Check completed attendance
    const hasLoggedIn = records.some(
      (record) => Boolean(record.loginTime)
    );

    // Check currently logged-in employee
    const isCurrentlyWorking =
      activeSession?.loginTime &&
      normalizeEmail(activeSession.employeeEmail) === email &&
      getLocalDate(activeSession.loginTime) === date;

    // Check approved leave
    const hasApprovedLeave = leaves.some(
      (leave) =>
        leave.employeeId === employee.id &&
        leave.status === "Approved" &&
        date >= leave.fromDate &&
        date <= leave.toDate
    );

    // Check explicitly recorded absence
    const isAbsent = records.some(
      (record) => record.status === "Absent"
    );

    // Count each employee only once
    if (hasLoggedIn || isCurrentlyWorking) {
      present++;
    } else if (hasApprovedLeave) {
      onLeave++;
    } else if (isAbsent) {
      absent++;
    } else {
      notMarked++;
    }
  });

  return {
    totalActiveEmployees: employees.length,
    present,
    absent,
    onLeave,
    notMarked,
  };
};

// Dashboard summary
export const getDashboardSummary = () => {
  const employees = getUniqueEmployees();

  const attendance = getDailyAttendanceSummary(
    getTodayDate()
  );

  const attendancePercentage =
    attendance.totalActiveEmployees > 0
      ? Math.round(
          (attendance.present /
            attendance.totalActiveEmployees) *
            100
        )
      : 0;

  return {
    totalEmployees: employees.length,
    presentToday: attendance.present,
    absentToday: attendance.absent,
    onLeave: attendance.onLeave,
    notMarked: attendance.notMarked,
    attendancePercentage,
  };
};

// Current week attendance chart
export const getWeeklyAttendance = () => {
  const today = new Date();

  const monday = new Date(today);

  const difference = (today.getDay() + 6) % 7;

  monday.setDate(today.getDate() - difference);

  const weeklyData = [];

  for (let i = 0; i < 7; i++) {
    const date = new Date(monday);

    date.setDate(monday.getDate() + i);

    const formattedDate = getLocalDate(date);

    const day = date.toLocaleDateString("en-IN", {
      weekday: "short",
    });

    // Do not calculate future attendance
    if (formattedDate > getTodayDate()) {
      weeklyData.push({
        day,
        date: formattedDate,
        present: null,
        absent: null,
        onLeave: null,
      });

      continue;
    }

    const summary =
      getDailyAttendanceSummary(formattedDate);

    weeklyData.push({
      day,
      date: formattedDate,
      present: summary.present,
      absent: summary.absent,
      onLeave: summary.onLeave,
    });
  }

  return weeklyData;
};

// Department distribution chart
export const getDepartmentDistribution = () => {
  const employees = getUniqueEmployees();

  const departmentCounts = new Map();

  employees.forEach((employee) => {
    const department =
      employee.department?.trim() || "Unassigned";

    departmentCounts.set(
      department,
      (departmentCounts.get(department) || 0) + 1
    );
  });

  return Array.from(
    departmentCounts,
    ([name, value]) => ({
      name,
      value,
    })
  );
};

// Return all dashboard data
export const getDashboardData = () => {
  return {
    summary: getDashboardSummary(),
    attendanceData: getWeeklyAttendance(),
    departmentData: getDepartmentDistribution(),
  };
};