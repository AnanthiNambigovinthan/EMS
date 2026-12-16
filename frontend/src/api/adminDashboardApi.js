const API_BASE_URL = "http://127.0.0.1:8000";

export const getAdminDashboardAPI = async () => {
  const token = localStorage.getItem("access_token");
  if (!token) {
    throw new Error("Please login again.");
  }

  const response = await fetch(`${API_BASE_URL}/admin/dashboard`, {
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
  });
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
