const API_BASE_URL = "http://127.0.0.1:8000";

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

const request = async (endpoint) => {
  const token = localStorage.getItem("access_token");
  if (!token) {
    throw new Error("Please login again.");
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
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

export const getAdminPerformanceAPI = (filters) =>
  request(`/admin/performance${queryString({
    from_date: filters.fromDate,
    to_date: filters.toDate,
    department_id: filters.departmentId,
    search: filters.search,
  })}`);

export const getAdminEmployeePerformanceAPI = (
  employeeId,
  fromDate,
  toDate
) =>
  request(
    `/admin/performance/employees/${employeeId}${queryString({
      from_date: fromDate,
      to_date: toDate,
    })}`
  );
