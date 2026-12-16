const API_BASE_URL = "http://127.0.0.1:8000";


// ========================================
// COMMON AUTHENTICATED API REQUEST
// ========================================

const apiRequest = async (
  endpoint,
  method = "GET",
  body = null
) => {
  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Please login again.");
  }

  const headers = {
    Accept: "application/json",
    Authorization: `Bearer ${token}`,
  };

  const options = {
    method,
    headers,
  };

  if (body !== null) {
    headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }

  const response = await fetch(
    `${API_BASE_URL}${endpoint}`,
    options
  );

  const data = await response.json().catch(() => null);

  // Authentication error
  if (response.status === 401) {
    throw new Error(
      "Your session is invalid or expired. Please login again."
    );
  }

  // Permission error
  if (response.status === 403) {
    throw new Error(
      data?.detail || "Admin access only."
    );
  }

  // Backend validation errors
  if (!response.ok) {
    if (Array.isArray(data?.detail)) {
      const message = data.detail
        .map((error) => {
          const field = error.loc?.slice(1).join(".");
          return field
            ? `${field}: ${error.msg}`
            : error.msg;
        })
        .join("\n");

      throw new Error(message);
    }

    throw new Error(
      data?.detail || "Something went wrong."
    );
  }

  return data;
};


// ========================================
// 1. GET ALL EMPLOYEES
// ========================================

export const getAllEmployeesAPI = async () => {
  return apiRequest("/admin/employees");
};


// ========================================
// 2. GET EMPLOYEE STATISTICS
// ========================================

export const getEmployeeStatsAPI = async () => {
  return apiRequest("/admin/employees/stats");
};


// ========================================
// 3. GET DEPARTMENT DROPDOWN
// ========================================

export const getEmployeeDepartmentsAPI = async () => {
  return apiRequest("/admin/employees/departments");
};


// ========================================
// 4. GET SINGLE EMPLOYEE
// ========================================

export const getEmployeeByIdAPI = async (employeeId) => {
  return apiRequest(
    `/admin/employees/${employeeId}`
  );
};


// ========================================
// 5. CREATE EMPLOYEE
// ========================================

export const createEmployeeAPI = async (employee) => {
  return apiRequest(
    "/admin/employees",
    "POST",
    employee
  );
};


// ========================================
// 6. UPDATE EMPLOYEE
// ========================================

export const updateEmployeeAPI = async (
  employeeId,
  employee
) => {
  return apiRequest(
    `/admin/employees/${employeeId}`,
    "PUT",
    employee
  );
};


// ========================================
// 7. DEACTIVATE EMPLOYEE
// ========================================

export const deactivateEmployeeAPI = async (
  employeeId
) => {
  return apiRequest(
    `/admin/employees/${employeeId}`,
    "DELETE"
  );
};