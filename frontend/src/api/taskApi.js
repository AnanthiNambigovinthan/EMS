
const API_URL = "http://127.0.0.1:8000/tasks";

// ========================================
// COMMON API REQUEST
// ========================================

const request = async (url, options = {}) => {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    let message = "Something went wrong";

    if (typeof data?.detail === "string") {
      message = data.detail;
    } else if (Array.isArray(data?.detail)) {
      message = data.detail
        .map((error) => error.msg)
        .join(", ");
    } else {
      message = `Request failed (${response.status})`;
    }

    throw new Error(message);
  }

  return data;
};


// ========================================
// GET ALL TASKS
// ========================================

export const getTasksAPI = () => {
  return request(`${API_URL}/`);
};


// ========================================
// GET SINGLE TASK
// ========================================

export const getTaskAPI = (taskId) => {
  return request(`${API_URL}/${taskId}`);
};


// ========================================
// CREATE TASK
// ========================================

export const createTaskAPI = (taskData) => {
  return request(`${API_URL}/`, {
    method: "POST",
    body: JSON.stringify(taskData),
  });
};


// ========================================
// UPDATE TASK
// ========================================

export const updateTaskAPI = (taskId, taskData) => {
  return request(`${API_URL}/${taskId}`, {
    method: "PUT",
    body: JSON.stringify(taskData),
  });
};


// ========================================
// UPDATE TASK STATUS
// ========================================

export const updateTaskStatusAPI = (
  taskId,
  statusData
) => {
  return request(`${API_URL}/${taskId}/status`, {
    method: "PATCH",
    body: JSON.stringify(statusData),
  });
};


// ========================================
// DELETE TASK
// ========================================

export const deleteTaskAPI = (taskId) => {
  return request(`${API_URL}/${taskId}`, {
    method: "DELETE",
  });
};


// ========================================
// GET EMPLOYEE TASKS
// ========================================

export const getEmployeeTasksAPI = (employeeId) => {
  return request(
    `${API_URL}/employee/${employeeId}`
  );
};


// ========================================
// GET SINGLE TASK HISTORY
// ========================================

export const getTaskHistoryAPI = (taskId) => {
  return request(`${API_URL}/${taskId}/history`);
};


// ========================================
// GET EMPLOYEE TASK HISTORY
// ========================================

export const getEmployeeTaskHistoryAPI = (
  employeeId
) => {
  return request(
    `${API_URL}/employee/${employeeId}/history`
  );
};
