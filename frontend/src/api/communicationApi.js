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
      ? data.detail
        .map((item) => {
          const field = item.loc?.slice(1).join(".");
          return field ? `${field}: ${item.msg}` : item.msg;
        })
        .join("\n")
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

export const getAdminAnnouncementsAPI = (filters = {}) =>
  request(`/admin/announcements${queryString(filters)}`);

export const createAnnouncementAPI = (data) =>
  request("/admin/announcements", "POST", data);

export const updateAnnouncementAPI = (id, data) =>
  request(`/admin/announcements/${id}`, "PUT", data);

export const deleteAnnouncementAPI = (id) =>
  request(`/admin/announcements/${id}`, "DELETE");

export const getAdminNotificationsAPI = (filters = {}) =>
  request(`/admin/notifications${queryString(filters)}`);

export const markAdminNotificationReadAPI = (id) =>
  request(`/admin/notifications/${id}/read`, "PATCH");

export const markAllAdminNotificationsReadAPI = () =>
  request("/admin/notifications/read-all", "PATCH");

export const getAdminNotificationSettingsAPI = () =>
  request("/admin/notifications/settings");

export const updateAdminNotificationSettingsAPI = (settings) =>
  request("/admin/notifications/settings", "PUT", settings);
