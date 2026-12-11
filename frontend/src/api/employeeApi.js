
const API_BASE_URL = "http://127.0.0.1:8000";

export const createEmployee = async (employee) => {
  const response = await fetch(`${API_BASE_URL}/employees/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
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

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.detail || "Employee creation failed");
  }

  return data;
};
