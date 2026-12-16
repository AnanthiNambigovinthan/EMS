const API_BASE_URL = "http://127.0.0.1:8000";

const request = async (endpoint, method = "GET", body = null) => {
  const token = localStorage.getItem("access_token");
  if (!token) {
    throw new Error("Please login again.");
  }

  const headers = {
    Accept: "application/json",
    Authorization: `Bearer ${token}`,
  };
  const options = { method, headers };

  if (body !== null) {
    headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, options);
  const data = await response.json().catch(() => null);

  if (response.status === 401) {
    throw new Error("Your session is invalid or expired. Please login again.");
  }
  if (response.status === 403) {
    throw new Error(data?.detail || "Admin access only.");
  }
  if (!response.ok) {
    const message = Array.isArray(data?.detail)
      ? data.detail.map((item) => item.msg).join("\n")
      : data?.detail || `Request failed (${response.status}).`;
    throw new Error(message);
  }
  return data;
};

const queryString = (params) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== "" && value !== null && value !== undefined) {
      query.set(key, value);
    }
  });
  const value = query.toString();
  return value ? `?${value}` : "";
};

export const getAdminAttendanceAPI = (filters = {}) =>
  request(`/admin/attendance${queryString({
    date: filters.date,
    department_id: filters.departmentId,
    status: filters.status,
    search: filters.search,
  })}`);

export const getAdminAttendanceHistoryAPI = (employeeId, fromDate, toDate) =>
  request(`/admin/attendance/employees/${employeeId}/history${queryString({
    from_date: fromDate,
    to_date: toDate,
  })}`);

export const getAdminMonthlyAttendanceAPI = (employeeId, year, month) =>
  request(`/admin/attendance/employees/${employeeId}/monthly${queryString({
    year,
    month,
  })}`);

export const getAdminAttendanceSettingsAPI = () =>
  request("/admin/attendance/settings");

export const updateAdminAttendanceSettingsAPI = (settings) =>
  request("/admin/attendance/settings", "PUT", settings);
