import initialUsers from "./users.json";

const USERS_KEY = "ws_users";

// Get all users
export const getUsers = () => {
  try {
    const savedUsers = localStorage.getItem(USERS_KEY);

    const users = savedUsers
      ? JSON.parse(savedUsers)
      : initialUsers;

    return Array.isArray(users)
      ? users
      : initialUsers;
  } catch (error) {
    console.error("Unable to load users:", error);
    return initialUsers;
  }
};

// Save users to localStorage
export const saveUsers = (users) => {
  localStorage.setItem(
    USERS_KEY,
    JSON.stringify(users)
  );
};

// Normalize username or email
const normalize = (value) => {
  return (value || "").trim().toLowerCase();
};

// Check username and email availability
export const isLoginAvailable = (
  username,
  email,
  employeeId
) => {
  const identifiers = [
    normalize(username),
    normalize(email),
  ].filter(Boolean);

  return !getUsers().some((user) => {
    // Ignore current employee while editing
    if (
      employeeId &&
      user.employeeId === employeeId
    ) {
      return false;
    }

    return [user.username, user.email].some(
      (value) =>
        value &&
        identifiers.includes(normalize(value))
    );
  });
};

// Create or update employee login account
export const saveEmployeeAccount = (employee) => {
  const users = getUsers();

  const existingUser = users.find(
    (user) => user.employeeId === employee.id
  );

  // Check duplicate username or email
  if (
    !isLoginAvailable(
      employee.username,
      employee.email,
      employee.id
    )
  ) {
    throw new Error(
      "Username or email already exists"
    );
  }

  const account = {
    employeeId: employee.id,
    name: employee.name,
    username: employee.username,
    email: employee.email,

    password:
      employee.password ||
      existingUser?.password,

    role: "employee",
    status: employee.status,
  };

  // Validate password
  if (!account.password) {
    throw new Error("Password is required");
  }

  // Update existing account or create new account
  const updatedUsers = existingUser
    ? users.map((user) =>
        user.employeeId === employee.id
          ? account
          : user
      )
    : [...users, account];

  saveUsers(updatedUsers);

  return account;
};

// Delete employee login account
export const deleteEmployeeAccount = (
  employeeId
) => {
  const updatedUsers = getUsers().filter(
    (user) => user.employeeId !== employeeId
  );

  saveUsers(updatedUsers);
};

// Authenticate user using username or email
export const authenticateUser = (
  identifier,
  password
) => {
  const loginValue = normalize(identifier);

  if (!loginValue || !password) {
    return undefined;
  }

  return getUsers().find(
    (user) =>
      (
        normalize(user.email) === loginValue ||
        normalize(user.username) === loginValue
      ) &&
      user.password === password
  );
};
// ======================================
// CHANGE ADMIN PASSWORD
// ======================================

export const changeAdminPassword = (
  currentPassword,
  newPassword
) => {
  // Get currently logged-in user
  const loggedInUser = JSON.parse(
    localStorage.getItem("loggedInUser") || "null"
  );

  // Validate admin session
  if (
    !loggedInUser ||
    loggedInUser.role !== "admin"
  ) {
    throw new Error(
      "Please login as administrator."
    );
  }

  // Get all existing users
  const users = getUsers();

  // Find the current admin account
  const adminIndex = users.findIndex(
    (user) =>
      user.role === "admin" &&
      (
        (
          loggedInUser.email &&
          normalize(user.email) ===
            normalize(loggedInUser.email)
        ) ||
        (
          loggedInUser.username &&
          normalize(user.username) ===
            normalize(loggedInUser.username)
        )
      )
  );

  // Check admin account
  if (adminIndex === -1) {
    throw new Error(
      "Administrator account not found."
    );
  }

  const admin = users[adminIndex];

  // Check account status
  if (admin.status === "Inactive") {
    throw new Error(
      "Administrator account is inactive."
    );
  }

  // Verify current password
  if (admin.password !== currentPassword) {
    throw new Error(
      "Current password is incorrect."
    );
  }

  // Prevent using the same password
  if (currentPassword === newPassword) {
    throw new Error(
      "New password must be different from current password."
    );
  }

  // Validate new password
  const passwordPattern =
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s])\S{8,128}$/;

  if (!passwordPattern.test(newPassword)) {
    throw new Error(
      "New password does not meet the password requirements."
    );
  }

  // Update only the current admin account
  const updatedUsers = users.map(
    (user, index) =>
      index === adminIndex
        ? {
            ...user,
            password: newPassword,
          }
        : user
  );

  // Save updated users
  saveUsers(updatedUsers);

  return true;
};