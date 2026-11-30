const LEAVES_KEY = "ws_leaves";

// Get all leave requests
export const getLeaves = () => {
  try {
    const saved = localStorage.getItem(LEAVES_KEY);

    const leaves = saved ? JSON.parse(saved) : [];

    return Array.isArray(leaves) ? leaves : [];
  } catch (error) {
    console.error("Unable to load leaves:", error);
    return [];
  }
};

// Save leave requests
export const saveLeaves = (leaves) => {
  localStorage.setItem(
    LEAVES_KEY,
    JSON.stringify(leaves)
  );
};

// Calculate total leave days
export const calculateLeaveDays = (
  fromDate,
  toDate
) => {
  if (!fromDate || !toDate) return 0;

  const start = new Date(`${fromDate}T00:00:00Z`);
  const end = new Date(`${toDate}T00:00:00Z`);

  const difference = end.getTime() - start.getTime();

  if (!Number.isFinite(difference) || difference < 0) {
    return 0;
  }

  return Math.floor(difference / 86400000) + 1;
};

// Generate unique leave ID
export const generateLeaveId = () => {
  return `LV-${crypto.randomUUID()}`;
};

// Apply for leave
export const applyLeave = (leaveData) => {
  const leaves = getLeaves();

  const totalDays = calculateLeaveDays(
    leaveData.fromDate,
    leaveData.toDate
  );

  if (
    !leaveData.employeeId ||
    !leaveData.employeeEmail ||
    !leaveData.leaveType ||
    !leaveData.reason?.trim() ||
    totalDays === 0
  ) {
    throw new Error("Invalid leave request");
  }

  // Prevent overlapping leave requests
  const overlapping = leaves.some(
    (leave) =>
      leave.employeeId === leaveData.employeeId &&
      ["Pending", "Approved"].includes(leave.status) &&
      leaveData.fromDate <= leave.toDate &&
      leaveData.toDate >= leave.fromDate
  );

  if (overlapping) {
    throw new Error(
      "A leave request already exists for these dates"
    );
  }

  const newLeave = {
    ...leaveData,
    id: generateLeaveId(),
    totalDays,
    status: "Pending",
    appliedDate: new Date().toISOString(),
    adminRemarks: "",
    reviewedDate: null,
  };

  saveLeaves([...leaves, newLeave]);

  return newLeave;
};

// Get leave requests by employee ID
export const getEmployeeLeaves = (employeeId) => {
  return getLeaves().filter(
    (leave) => leave.employeeId === employeeId
  );
};

// Get leave request by ID
export const getLeaveById = (leaveId) => {
  return getLeaves().find(
    (leave) => leave.id === leaveId
  );
};

// Approve or reject leave
export const updateLeaveStatus = (
  leaveId,
  status,
  remarks = ""
) => {
  if (!["Approved", "Rejected"].includes(status)) {
    throw new Error("Invalid leave status");
  }

  if (status === "Rejected" && !remarks.trim()) {
    throw new Error("Rejection reason is required");
  }

  const leaves = getLeaves();

  const request = leaves.find(
    (leave) => leave.id === leaveId
  );

  if (!request || request.status !== "Pending") {
    throw new Error("Leave request is not pending");
  }

  const updatedLeaves = leaves.map((leave) =>
    leave.id === leaveId
      ? {
          ...leave,
          status,
          adminRemarks: remarks.trim(),
          reviewedDate: new Date().toISOString(),
        }
      : leave
  );

  saveLeaves(updatedLeaves);

  return updatedLeaves;
};

// Cancel pending leave request
export const cancelLeave = (leaveId, employeeId) => {
  const leaves = getLeaves();

  const request = leaves.find(
    (leave) =>
      leave.id === leaveId &&
      leave.employeeId === employeeId
  );

  if (!request || request.status !== "Pending") {
    throw new Error("Only pending leaves can be cancelled");
  }

  const updatedLeaves = leaves.map((leave) =>
    leave.id === leaveId
      ? {
          ...leave,
          status: "Cancelled",
        }
      : leave
  );

  saveLeaves(updatedLeaves);

  return updatedLeaves;
};

// Check approved leave for attendance
export const isEmployeeOnLeave = (
  employeeId,
  date
) => {
  return getLeaves().some(
    (leave) =>
      leave.employeeId === employeeId &&
      leave.status === "Approved" &&
      date >= leave.fromDate &&
      date <= leave.toDate
  );
};