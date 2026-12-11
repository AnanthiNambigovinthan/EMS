
import { configureStore } from "@reduxjs/toolkit";

import projectReducer from "./features/projects/projectSlice";
import taskReducer from "./features/Task/taskSlice";
import attendanceReducer from "./features/attendance/attendanceSlice";
import announcementReducer from "./features/announcements/announcementSlice";


// ========================================
// LOAD LOCAL STORAGE DATA
// ========================================

const loadState = (key, fallback) => {
  try {
    const savedData = localStorage.getItem(key);

    return savedData
      ? JSON.parse(savedData) ?? fallback
      : fallback;

  } catch (error) {
    console.error(`Unable to load ${key}:`, error);
    return fallback;
  }
};


// ========================================
// CONFIGURE REDUX STORE
// ========================================

const store = configureStore({
  reducer: {
    projects: projectReducer,
    tasks: taskReducer,
    attendance: attendanceReducer,
    announcements: announcementReducer,
  },

  preloadedState: {
    announcements: loadState(
      "ws_announcements",
      { announcements: [] }
    ),
  },
});


// ========================================
// SAVE LOCAL STORAGE DATA
// ========================================

store.subscribe(() => {
  try {
    const state = store.getState();

    // Attendance localStorage persistence

    localStorage.setItem(
      "attendance",
      JSON.stringify(state.attendance)
    );

    // Announcements localStorage persistence

    localStorage.setItem(
      "ws_announcements",
      JSON.stringify(state.announcements)
    );

  } catch (error) {
    console.error("Unable to save data:", error);
  }
});

export default store;
