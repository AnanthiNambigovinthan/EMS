// Application storage keys

export const dataModules = [
  {
    id: "employees",
    name: "Employee Records",
    key: "ws_employees",
  },
  {
    id: "departments",
    name: "Department Records",
    key: "ws_departments",
  },
  {
    id: "attendance",
    name: "Attendance Records",
    key: "attendance",
  },
  {
    id: "leaves",
    name: "Leave Records",
    key: "ws_leaves",
  },
  {
    id: "projects",
    name: "Project Records",
    key: "ems_projects",
  },
  {
    id: "tasks",
    name: "Task Records",
    key: "ems_tasks",
  },
];

// Allowed backup keys

const backupKeys = [
  ...dataModules.map((module) => module.key),

  "ws_company_settings",
  "ws_attendance_settings",
  "ws_leave_settings",
  "ws_notification_settings",
];

// Remove sensitive fields from exported data

const sanitizeData = (data) => {
  if (Array.isArray(data)) {
    return data.map(sanitizeData);
  }

  if (data && typeof data === "object") {
    return Object.fromEntries(
      Object.entries(data)
        .filter(([key]) =>
          ![
            "password",
            "confirmpassword",
            "token",
            "accesstoken",
            "refreshtoken",
            "passwordhash",
          ].includes(key.toLowerCase())
        )
        .map(([key, value]) => [
          key,
          sanitizeData(value),
        ])
    );
  }

  return data;
};

// Get stored data

export const getModuleData = (key) => {
  try {
    const saved = localStorage.getItem(key);

    return saved ? JSON.parse(saved) : null;

  } catch (error) {
    console.error("Unable to read data:", error);

    return null;
  }
};

// Get record count

export const getRecordCount = (key) => {
  const data = getModuleData(key);

  if (Array.isArray(data)) {
    return data.length;
  }

  if (data && typeof data === "object") {
    const records = Object.values(data).find(
      (value) => Array.isArray(value)
    );

    return records ? records.length : 0;
  }

  return 0;
};

// Download JSON file

export const downloadJSON = (data, filename) => {
  const blob = new Blob(
    [JSON.stringify(data, null, 2)],
    { type: "application/json" }
  );

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = url;
  link.download = filename;

  document.body.appendChild(link);

  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

// Export individual module

export const exportModuleData = (module) => {
  const data = getModuleData(module.key);

  if (data === null) {
    throw new Error(
      "No saved data found for this module."
    );
  }

  const date = new Date()
    .toISOString()
    .slice(0, 10);

  downloadJSON(
    sanitizeData(data),
    `worksphere-${module.id}-${date}.json`
  );
};

// Create application data backup

export const createBackup = () => {
  const data = {};

  backupKeys.forEach((key) => {
    const value = getModuleData(key);

    if (value !== null) {
      data[key] = sanitizeData(value);
    }
  });

  const backup = {
    application: "WorkSphere",
    version: 1,
    createdAt: new Date().toISOString(),
    data,
  };

  const date = new Date()
    .toISOString()
    .slice(0, 10);

  downloadJSON(
    backup,
    `worksphere-backup-${date}.json`
  );

  return backup;
};

// Validate backup file

export const validateBackup = (backup) => {
  if (
    !backup ||
    backup.application !== "WorkSphere" ||
    backup.version !== 1 ||
    !backup.data ||
    typeof backup.data !== "object" ||
    Array.isArray(backup.data)
  ) {
    return false;
  }

  const entries = Object.entries(backup.data);

  return (
    entries.length > 0 &&
    entries.every(([key, value]) =>
      backupKeys.includes(key) &&
      value !== null &&
      typeof value === "object"
    )
  );
};

// Restore backup data

export const restoreBackup = (backup) => {
  if (!validateBackup(backup)) {
    throw new Error("Invalid backup file.");
  }

  const previousData = {};

  const entries = Object.entries(backup.data);

  entries.forEach(([key]) => {
    previousData[key] = localStorage.getItem(key);
  });

  try {
    entries.forEach(([key, value]) => {
      localStorage.setItem(
        key,
        JSON.stringify(sanitizeData(value))
      );
    });

    return entries.length;

  } catch (error) {
    // Restore previous values if saving fails

    Object.entries(previousData).forEach(
      ([key, value]) => {
        if (value === null) {
          localStorage.removeItem(key);
        } else {
          localStorage.setItem(key, value);
        }
      }
    );

    throw error;
  }
};