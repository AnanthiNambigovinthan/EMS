
const API_URL = "http://127.0.0.1:8000/projects";

// Common API request function
const request = async (url, options = {}) => {
  const token = localStorage.getItem("access_token");
  if (!token) {
    throw new Error("Please login again.");
  }

  const headers = {
    Accept: "application/json",
    ...options.headers,
    Authorization: `Bearer ${token}`,
  };
  if (options.body !== undefined && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => null);

  if (response.status === 401) {
    throw new Error(
      data?.detail || "Your session is invalid or expired. Please login again."
    );
  }
  if (response.status === 403) {
    throw new Error(
      data?.detail || "You do not have permission to access this resource."
    );
  }
  if (!response.ok) {
    const message =
      typeof data?.detail === "string"
        ? data.detail
        : Array.isArray(data?.detail)
        ? data.detail.map((error) => error.msg).join(", ")
        : `Request failed (${response.status})`;

    throw new Error(message);
  }

  return data;
};

// ========================================
// PROJECT CRUD APIs
// ========================================

// Get all projects
export const getProjectsAPI = () => {
  return request(`${API_URL}/`);
};

// Get single project
export const getProjectAPI = (id) => {
  return request(`${API_URL}/${id}`);
};

// Create project
export const createProjectAPI = (projectData) => {
  return request(`${API_URL}/`, {
    method: "POST",
    body: JSON.stringify(projectData),
  });
};

// Update project
export const updateProjectAPI = (id, projectData) => {
  return request(`${API_URL}/${id}`, {
    method: "PUT",
    body: JSON.stringify(projectData),
  });
};

// Delete project
export const deleteProjectAPI = (id) => {
  return request(`${API_URL}/${id}`, {
    method: "DELETE",
  });
};

// ========================================
// PROJECT EMPLOYEE ASSIGNMENT APIs
// ========================================

// Get all available active employees
export const getAvailableEmployeesAPI = () => {
  return request(`${API_URL}/available-employees`);
};

// Get employees assigned to a project
export const getProjectMembersAPI = (projectId, options = {}) => {
  return request(`${API_URL}/${projectId}/members`, options);
};

// Assign employees to a project
export const assignEmployeesAPI = (projectId, employeeIds) => {
  return request(`${API_URL}/${projectId}/members`, {
    method: "POST",
    body: JSON.stringify({
      employee_ids: employeeIds,
    }),
  });
};

// Remove an employee from a project
export const removeProjectMemberAPI = (projectId, employeeId) => {
  return request(
    `${API_URL}/${projectId}/members/${employeeId}`,
    {
      method: "DELETE",
    }
  );
};

// Get all projects assigned to an employee
export const getEmployeeProjectsAPI = (employeeId) => {
  return request(`${API_URL}/employee/${employeeId}`);
};
