
const API_BASE_URL = "http://127.0.0.1:8000";

export const createEmployee = async (employee) => {
  const token = localStorage.getItem("access_token");
  if (!token) {
    throw new Error("Please login again.");
  }

  const response = await fetch(`${API_BASE_URL}/employees/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      employee_id: employee.id,
      full_name: employee.name,
      email: employee.email,
      username: employee.username,
      password: employee.password,
      phone: employee.phone,
      department: employee.department,
      designation: employee.designation,
      joining_date: employee.joiningDate,
      employment_type: employee.employmentType,
      status: employee.status,
    }),
  });

  const data = await response.json().catch(() => null);

  if (response.status === 401) {
    throw new Error(
      data?.detail || "Your session is invalid or expired. Please login again."
    );
  }
  if (response.status === 403) {
    throw new Error(data?.detail || "Admin access only.");
  }
  if (!response.ok) {
    const detail = Array.isArray(data?.detail)
      ? data.detail.map((error) => error.msg).join(", ")
      : data?.detail;
    throw new Error(detail || "Employee creation failed");
  }

  return data;
};
