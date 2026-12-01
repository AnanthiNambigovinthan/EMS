import { configureStore } from "@reduxjs/toolkit";

import projectReducer from "./features/projects/projectSlice";
import taskReducer from "./features/Task/taskSlice";
import attendanceReducer from "./features/attendance/attendanceSlice";
import announcementReducer from "./features/announcements/announcementSlice";

const loadState = (key, fallback) => {
  try {
    const savedData = localStorage.getItem(key);
    return savedData ? JSON.parse(savedData) ?? fallback : fallback;
  } catch (error) {
    console.error(`Unable to load ${key}:`, error);
    return fallback;
  }
};

const store = configureStore({
  reducer: {
    projects: projectReducer,
    tasks: taskReducer,
    attendance: attendanceReducer,
    announcements: announcementReducer,
  },

  preloadedState: {
    projects: loadState("ws_projects", { projects: [] }),
    tasks: loadState("ems_tasks", { tasks: [] }),
    announcements: loadState("ws_announcements", { announcements: [] }),
  },
});

store.subscribe(() => {
  try {
    const state = store.getState();

    localStorage.setItem("ws_projects", JSON.stringify(state.projects));
    localStorage.setItem("ems_tasks", JSON.stringify(state.tasks));
    localStorage.setItem("attendance", JSON.stringify(state.attendance));
    localStorage.setItem(
      "ws_announcements",
      JSON.stringify(state.announcements)
    );
  } catch (error) {
    console.error("Unable to save data:", error);
  }
});

export default store;
