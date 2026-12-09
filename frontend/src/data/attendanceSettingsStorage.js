// ======================================
// ATTENDANCE SETTINGS STORAGE
// ======================================

const STORAGE_KEY = "ws_attendance_settings";

// ======================================
// DEFAULT ATTENDANCE SETTINGS
// ======================================

export const defaultAttendanceSettings = {
  startTime: "09:00",
  endTime: "18:00",
  breakDuration: 60,
  gracePeriod: 15,
  workingDays: [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
  ],
};

// ======================================
// GET ATTENDANCE SETTINGS
// ======================================

export const getAttendanceSettings = () => {
  try {
    const savedSettings =
      localStorage.getItem(STORAGE_KEY);

    return {
      ...defaultAttendanceSettings,
      ...(savedSettings
        ? JSON.parse(savedSettings)
        : {}),
    };

  } catch (error) {
    console.error(
      "Unable to load attendance settings:",
      error
    );

    return {
      ...defaultAttendanceSettings,
    };
  }
};

// ======================================
// CONVERT TIME TO MINUTES
// ======================================

export const timeToMinutes = (time) => {
  const [hours, minutes] =
    time.split(":").map(Number);

  return hours * 60 + minutes;
};

// ======================================
// CALCULATE REQUIRED WORKING MINUTES
// ======================================

export const calculateWorkingMinutes = (
  settings
) => {
  const start = timeToMinutes(
    settings.startTime
  );

  const end = timeToMinutes(
    settings.endTime
  );

  const breakDuration = Number(
    settings.breakDuration
  );

  return Math.max(
    0,
    end - start - breakDuration
  );
};

// ======================================
// FORMAT WORKING HOURS
// ======================================

export const formatRequiredHours = (
  minutes
) => {
  const hours = Math.floor(minutes / 60);

  const remainingMinutes = minutes % 60;

  return `${hours}h ${remainingMinutes}m`;
};

// ======================================
// SAVE ATTENDANCE SETTINGS
// ======================================

export const saveAttendanceSettings = (
  settings
) => {
  const updatedSettings = {
    ...settings,

    breakDuration: Number(
      settings.breakDuration
    ),

    gracePeriod: Number(
      settings.gracePeriod
    ),

    requiredWorkingMinutes:
      calculateWorkingMinutes(settings),
  };

  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(updatedSettings)
  );

  return updatedSettings;
};

// ======================================
// GET REQUIRED WORKING HOURS
// ======================================

export const getRequiredWorkingHours = () => {
  const settings = getAttendanceSettings();

  return calculateWorkingMinutes(
    settings
  ) / 60;
};

// ======================================
// CHECK WORKING DAY
// ======================================

export const isWorkingDay = (date) => {
  const settings = getAttendanceSettings();

  const selectedDate =
    typeof date === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(date)
      ? new Date(`${date}T00:00:00`)
      : new Date(date);

  const day = selectedDate.toLocaleDateString(
    "en-US",
    {
      weekday: "long",
    }
  );

  return settings.workingDays.includes(day);
};