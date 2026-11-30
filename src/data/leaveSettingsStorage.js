const LEAVE_SETTINGS_KEY = "ws_leave_settings";

// Default leave settings

export const defaultLeaveSettings = {
  leaveTypes: [
    {
      id: 1,
      name: "Casual Leave",
      annualLimit: 12,
      paid: true,
      enabled: true,
    },
    {
      id: 2,
      name: "Sick Leave",
      annualLimit: 12,
      paid: true,
      enabled: true,
    },
    {
      id: 3,
      name: "Earned Leave",
      annualLimit: 15,
      paid: true,
      enabled: true,
    },
    {
      id: 4,
      name: "Emergency Leave",
      annualLimit: 3,
      paid: true,
      enabled: true,
    },
    {
      id: 5,
      name: "Unpaid Leave",
      annualLimit: null,
      paid: false,
      enabled: true,
    },
  ],

  maxConsecutiveDays: 15,
  advanceNoticeDays: 2,
  allowHalfDay: true,
  requireReason: true,
};

// Get leave settings

export const getLeaveSettings = () => {
  try {
    const saved = localStorage.getItem(
      LEAVE_SETTINGS_KEY
    );

    return saved
      ? {
          ...structuredClone(defaultLeaveSettings),
          ...JSON.parse(saved),
        }
      : structuredClone(defaultLeaveSettings);

  } catch (error) {
    console.error(
      "Unable to load leave settings:",
      error
    );

    return structuredClone(defaultLeaveSettings);
  }
};

// Save leave settings

export const saveLeaveSettings = (settings) => {
  localStorage.setItem(
    LEAVE_SETTINGS_KEY,
    JSON.stringify(settings)
  );

  return settings;
};

// Reset default settings

export const resetLeaveSettings = () => {
  const settings = structuredClone(
    defaultLeaveSettings
  );

  saveLeaveSettings(settings);

  return settings;
};

// Get enabled leave types

export const getEnabledLeaveTypes = () => {
  return getLeaveSettings().leaveTypes.filter(
    (leave) => leave.enabled
  );
};

// Get individual leave policy

export const getLeavePolicy = (leaveType) => {
  return getLeaveSettings().leaveTypes.find(
    (leave) => leave.name === leaveType
  );
};