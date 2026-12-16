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
    const detail = Array.isArray(data?.detail)
      ? data.detail
        .map((item) => {
          const field = item.loc?.slice(1).join(".");
          return field ? `${field}: ${item.msg}` : item.msg;
        })
        .join("\n")
      : data?.detail;
    throw new Error(detail || `Request failed (${response.status}).`);
  }
  return data;
};

export const getAdminProfileAPI = () =>
  request("/admin/profile");

export const updateAdminProfileAPI = async (profile) => {
  const response = await request("/admin/profile", "PUT", profile);
  if (!response.accessToken) {
    throw new Error("Profile was saved, but the refreshed session token was not returned.");
  }
  localStorage.setItem("access_token", response.accessToken);
  const { accessToken, ...updatedProfile } = response;
  return updatedProfile;
};

export const getCompanySettingsAPI = () =>
  request("/admin/settings/company");

export const updateCompanySettingsAPI = (settings) =>
  request("/admin/settings/company", "PUT", settings);
