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
    throw new Error(
      "Your session is invalid or expired. Please login again."
    );
  }

  if (response.status === 403) {
    throw new Error(data?.detail || "Admin access only.");
  }

  if (!response.ok) {
    const message = Array.isArray(data?.detail)
      ? data.detail
        .map((error) => {
          const field = error.loc?.slice(1).join(".");
          return field ? `${field}: ${error.msg}` : error.msg;
        })
        .join("\n")
      : data?.detail || `Request failed (${response.status}).`;

    throw new Error(message);
  }

  return data;
};

export const getDepartmentsAPI = () =>
  request("/admin/departments");

export const getDepartmentAPI = (departmentId) =>
  request(`/admin/departments/${departmentId}`);

export const createDepartmentAPI = (department) =>
  request("/admin/departments", "POST", department);

export const updateDepartmentAPI = (departmentId, department) =>
  request(`/admin/departments/${departmentId}`, "PUT", department);

export const deleteDepartmentAPI = (departmentId) =>
  request(`/admin/departments/${departmentId}`, "DELETE");
