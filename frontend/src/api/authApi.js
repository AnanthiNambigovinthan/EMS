
const API_BASE_URL = "http://127.0.0.1:8000";

export const loginUser = async (identifier, password) => {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      identifier,
      password,
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.detail || "Login failed");
  }

  return data;
};
export const changeAdminPassword = async (
  currentPassword,
  newPassword
) => {
  const token = localStorage.getItem("access_token");

  const response = await fetch(
    `${API_BASE_URL}/admin/change-password`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        current_password: currentPassword,
        new_password: newPassword,
      }),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.detail || "Password update failed");
  }

  return data;
};