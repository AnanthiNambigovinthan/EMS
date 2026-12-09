
import { createSlice } from "@reduxjs/toolkit";
import {
  getRequiredWorkingHours,
} from "../../../data/attendanceSettingsStorage";

// Load attendance from Local Storage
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
    // Employee Check In
    startAttendance: (state, action) => {
      const today = new Date();

      // Check existing active session
      if (state.activeSession) {
        const previousLogin = new Date(
          state.activeSession.loginTime
        );

        const isSameDay =
          previousLogin.getFullYear() === today.getFullYear() &&
          previousLogin.getMonth() === today.getMonth() &&
          previousLogin.getDate() === today.getDate();

        const isSameEmployee =
          state.activeSession.employeeEmail === action.payload;

        // Clear previous day's session or another employee's session
        if (!isSameDay || !isSameEmployee) {
          state.activeSession = null;
        }
      }

      // Start a new session if no active session exists
      if (!state.activeSession) {
        state.activeSession = {
          employeeEmail: action.payload,
          loginTime: new Date().toISOString(),
        };
      }
    },

    // Employee Check Out
    endAttendance: (state) => {
      if (state.activeSession) {
        const logoutTime = new Date();

        const loginTime = new Date(
          state.activeSession.loginTime
        );

        const workedMilliseconds =
          logoutTime.getTime() - loginTime.getTime();

        const workedHours =
          workedMilliseconds / (1000 * 60 * 60);

        const date = state.activeSession.loginTime.slice(0, 10);

        const existingIndex = state.attendanceRecords.findIndex(
          (record) =>
            record.employeeEmail ===
              state.activeSession.employeeEmail &&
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
              : "Incomplete",
        };

        if (existingIndex >= 0) {
          state.attendanceRecords[existingIndex] = record;
        } else {
          state.attendanceRecords.push(record);
        }

        // Clear active session after checkout
        state.activeSession = null;
      }
    },
  },
});

export const {
  startAttendance,
  endAttendance,
} = attendanceSlice.actions;

export default attendanceSlice.reducer;
