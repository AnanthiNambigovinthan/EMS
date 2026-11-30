
import initialUsers from "./users.json";

const USERS_KEY = "ws_users";

export const getUsers = () => {
  const savedUsers = localStorage.getItem(USERS_KEY);

  return savedUsers
    ? JSON.parse(savedUsers)
    : initialUsers;
};

export const saveUsers = (users) => {
  localStorage.setItem(
    USERS_KEY,
    JSON.stringify(users)
  );
};

// Check username and email availability

export const isLoginAvailable = (
  username,
  email,
  employeeId
) => {
  const identifiers = [
    username.trim().toLowerCase(),
    email.trim().toLowerCase(),
  ];

  return !getUsers().some((user) => {
    if (employeeId && user.employeeId === employeeId) {
      return false;
    }

    return [user.username, user.email].some(
      (value) =>
        value &&
        identifiers.includes(value.toLowerCase())
    );
  });
};

// Create or update employee account

export const saveEmployeeAccount = (employee) => {
  const users = getUsers();

  const existingUser = users.find(
    (user) => user.employeeId === employee.id
  );

  const account = {
    employeeId: employee.id,
    name: employee.name,
    username: employee.username,
    email: employee.email,
    password:
      employee.password || existingUser?.password,
    role: "employee",
    status: employee.status,
  };

  if (!account.password) {
    throw new Error("Password is required");
  }

  const updatedUsers = existingUser
    ? users.map((user) =>
        user.employeeId === employee.id
          ? account
          : user
      )
    : [...users, account];

  saveUsers(updatedUsers);
};

// Delete employee login account

export const deleteEmployeeAccount = (employeeId) => {
  const updatedUsers = getUsers().filter(
    (user) => user.employeeId !== employeeId
  );

  saveUsers(updatedUsers);
};

// Validate login credentials

export const authenticateUser = (identifier, password) => {
  const loginValue = identifier.trim().toLowerCase();

  return getUsers().find(
    (user) =>
      (
        user.email?.toLowerCase() === loginValue ||
        user.username?.toLowerCase() === loginValue
      ) &&
      user.password === password
  );
};
