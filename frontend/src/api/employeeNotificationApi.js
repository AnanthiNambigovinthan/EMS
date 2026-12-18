
const API_BASE_URL = "http://127.0.0.1:8000";

const request = async (path, options = {}) => {
  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Please login again.");
  }

  const headers = {
    Accept: "application/json",
    ...options.headers,
    Authorization: `Bearer ${token}`,
  };

  if (options.body && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => null);

  if (response.status === 401) {
    throw new Error(data?.detail || "Please login again.");
  }

  if (response.status === 403) {
    throw new Error(data?.detail || "Access denied.");
  }

  if (!response.ok) {
    throw new Error(data?.detail || `Request failed (${response.status})`);
  }

  return data;
};

export const getEmployeeNotificationsAPI = () =>
  request("/employee/notifications?limit=100");

export const getEmployeeAnnouncementsAPI = () =>
  request("/employee/announcements");

export const markEmployeeNotificationReadAPI = (id) =>
  request(`/employee/notifications/${id}/read`, {
    method: "PATCH",
  });

export const markAllEmployeeNotificationsReadAPI = () =>
  request("/employee/notifications/read-all", {
    method: "PATCH",
  });

export const markEmployeeAnnouncementReadAPI = (id) =>
  request(`/employee/announcements/${id}/read`, {
    method: "PATCH",
  });
