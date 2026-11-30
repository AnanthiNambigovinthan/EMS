import initialEmployees from "../pages/admin/Employees/EmployeeData";

const EMPLOYEES_KEY = "ws_employees";
const ATTENDANCE_KEY = "attendance";

// Get all employees
export const getEmployees = () => {
  try {
    const saved = localStorage.getItem(EMPLOYEES_KEY);

    const employees = saved
      ? JSON.parse(saved)
      : initialEmployees;

    return Array.isArray(employees)
      ? employees
      : initialEmployees;
  } catch (error) {
    console.error("Unable to load employees:", error);
    return initialEmployees;
  }
};

// Get active employees
export const getActiveEmployees = () => {
  return getEmployees().filter(
    (employee) => employee.status === "Active"
  );
};

// Convert timestamp to local date
export const getLocalDate = (value) => {
  const date = new Date(value);

  const year = date.getFullYear();

  const month = String(
    date.getMonth() + 1
  ).padStart(2, "0");

  const day = String(
    date.getDate()
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

// Get today's date
export const getTodayDate = () => {
  return getLocalDate(new Date());
};

// Read employee attendance storage
export const getAttendance = () => {
  try {
    const saved = localStorage.getItem(ATTENDANCE_KEY);

    const data = saved ? JSON.parse(saved) : null;

    return {
      attendanceRecords: Array.isArray(data?.attendanceRecords)
        ? data.attendanceRecords
        : [],
      activeSession: data?.activeSession || null,
    };
  } catch (error) {
    console.error("Unable to load attendance:", error);

    return {
      attendanceRecords: [],
      activeSession: null,
    };
  }
};

// Calculate working time
export const calculateWorkingTime = (
  loginTime,
  logoutTime
) => {
  if (!loginTime) return 0;

  const start = new Date(loginTime).getTime();

  const end = logoutTime
    ? new Date(logoutTime).getTime()
    : Date.now();

  const duration = end - start;

  return Number.isFinite(duration)
    ? Math.max(0, duration)
    : 0;
};

// Format working hours
export const formatWorkingHours = (milliseconds) => {
  const totalMinutes = Math.floor(
    (milliseconds || 0) / 60000
  );

  const hours = Math.floor(totalMinutes / 60);

  const minutes = totalMinutes % 60;

  return `${hours}h ${minutes}m`;
};

// Format login and logout time
export const formatTime = (time) => {
  if (!time) return "—";

  const date = new Date(time);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

// Normalize employee email
const normalizeEmail = (email) => {
  return (email || "").trim().toLowerCase();
};

// Get attendance by selected date
export const getAttendanceByDate = (selectedDate) => {
  const employees = getActiveEmployees();

  const {
    attendanceRecords,
    activeSession,
  } = getAttendance();

  return employees.map((employee) => {
    const email = normalizeEmail(employee.email);

    // Find completed attendance record
    const record = attendanceRecords.find(
      (item) =>
        email &&
        normalizeEmail(item.employeeEmail) === email &&
        getLocalDate(item.loginTime) === selectedDate
    );

    // Find currently active session
    const currentSession =
      activeSession &&
      email &&
      normalizeEmail(activeSession.employeeEmail) === email &&
      getLocalDate(activeSession.loginTime) === selectedDate
        ? activeSession
        : null;

    // Get login time
    const loginTime =
      currentSession?.loginTime ||
      record?.loginTime ||
      null;

    // Get logout time
    const logoutTime = currentSession
      ? null
      : record?.logoutTime || null;

    // Calculate working hours
    const workingTime = calculateWorkingTime(
      loginTime,
      logoutTime
    );

    return {
      employeeId: employee.id,
      name: employee.name,
      email: employee.email,
      department: employee.department,
      loginTime,
      logoutTime,
      workingTime,
      isWorking: Boolean(currentSession),

      // Login means Present
      status: loginTime ? "Present" : "Not Marked",
    };
  });
};

// Get attendance history by employee ID
export const getEmployeeAttendance = (employeeId) => {
  const employee = getEmployees().find(
    (item) => item.id === employeeId
  );

  if (!employee?.email) return [];

  const { attendanceRecords } = getAttendance();

  return attendanceRecords.filter(
    (record) =>
      normalizeEmail(record.employeeEmail) ===
      normalizeEmail(employee.email)
  );
};