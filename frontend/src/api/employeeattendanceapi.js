
const API_BASE_URL = "http://127.0.0.1:8000";

// Common API request function
async function request(url, options = {}) {
  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Please log in again. Access token not found.");
  }

  const response = await fetch(`${API_BASE_URL}${url}`, {
    ...options,
    headers: {
      ...options.headers,
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message =
      typeof data.detail === "string"
        ? data.detail
        : Array.isArray(data.detail)
        ? data.detail.map((item) => item.msg).join(", ")
        : "Attendance API request failed";

    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  return data;
}

// Employee Check-in
export function employeeCheckIn() {
  return request("/attendance/check-in", {
    method: "POST",
  });
}

// Employee Check-out
export function employeeCheckOut() {
  return request("/attendance/check-out", {
    method: "POST",
  });
}

// Get current active session
export function getEmployeeCurrentSession() {
  return request("/attendance/current");
}

// Get attendance history
export function getEmployeeAttendanceHistory() {
  return request("/attendance/history");
}

// Get monthly attendance summary
export function getEmployeeMonthlySummary(year, month) {
  return request(
    `/attendance/monthly?year=${year}&month=${month}`
  );
}

// Get attendance calendar
export function getEmployeeAttendanceCalendar(year, month) {
  return request(
    `/attendance/calendar?year=${year}&month=${month}`
  );
}
