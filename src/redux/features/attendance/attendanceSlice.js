
import { createSlice } from "@reduxjs/toolkit";
import {
  getRequiredWorkingHours,
} from "../../../data/attendanceSettingsStorage";
const loadAttendance = () => {
  try {
    const saved = localStorage.getItem("attendance");

    return saved
      ? JSON.parse(saved)
      : {
          attendanceRecords: [],
          activeSession: null,
        };
  } catch (error) {
    console.error("Unable to load attendance:", error);

    return {
      attendanceRecords: [],
      activeSession: null,
    };
  }
};

const attendanceSlice = createSlice({
  name: "attendance",
  initialState: loadAttendance(),

  reducers: {
    startAttendance: (state, action) => {
      if (!state.activeSession) {
        state.activeSession = {
          employeeEmail: action.payload,
          loginTime: new Date().toISOString(),
        };
      }
    },

    endAttendance: (state) => {
      if (state.activeSession) {
        const logoutTime = new Date();
        const loginTime = new Date(state.activeSession.loginTime);

        const workedMilliseconds =
          logoutTime.getTime() - loginTime.getTime();

        const workedHours = workedMilliseconds / (1000 * 60 * 60);

        const date = state.activeSession.loginTime.slice(0, 10);

        const existingIndex = state.attendanceRecords.findIndex(
          (record) =>
            record.employeeEmail === state.activeSession.employeeEmail &&
            record.date === date
        );

        const record = {
          employeeEmail: state.activeSession.employeeEmail,
          date,
          loginTime: state.activeSession.loginTime,
          logoutTime: logoutTime.toISOString(),
          workedHours: Number(workedHours.toFixed(2)),
status:
  workedHours >= getRequiredWorkingHours()
    ? "Present"
    : "Incomplete",        };

        if (existingIndex >= 0) {
          state.attendanceRecords[existingIndex] = record;
        } else {
          state.attendanceRecords.push(record);
        }

        state.activeSession = null;
      }
    },
  },
});

export const { startAttendance, endAttendance } =
  attendanceSlice.actions;

export default attendanceSlice.reducer;
