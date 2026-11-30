const NOTIFICATION_SETTINGS_KEY =
  "ws_notification_settings";

export const defaultNotificationSettings = {
  newTask: true,
  taskStatus: true,
  taskDeadline: true,

  newLeaveRequest: true,
  leaveStatus: true,

  lateAttendance: true,
  absentEmployee: true,

  announcements: true,
  newEmployee: true,
  projectStatus: true,
};

// Get notification settings

export const getNotificationSettings = () => {
  try {
    const saved = localStorage.getItem(
      NOTIFICATION_SETTINGS_KEY
    );

    return saved
      ? {
          ...defaultNotificationSettings,
          ...JSON.parse(saved),
        }
      : { ...defaultNotificationSettings };

  } catch (error) {
    console.error(
      "Unable to load notification settings:",
      error
    );

    return { ...defaultNotificationSettings };
  }
};

// Save notification settings

export const saveNotificationSettings = (
  settings
) => {
  localStorage.setItem(
    NOTIFICATION_SETTINGS_KEY,
    JSON.stringify(settings)
  );

  return settings;
};

// Reset notification settings

export const resetNotificationSettings = () => {
  return saveNotificationSettings({
    ...defaultNotificationSettings,
  });
};

// Check whether a notification is enabled

export const isNotificationEnabled = (type) => {
  return getNotificationSettings()[type] === true;
};