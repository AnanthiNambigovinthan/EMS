
import { configureStore } from "@reduxjs/toolkit";

import projectReducer from "./features/projects/projectSlice";
import taskReducer from "./features/Task/taskSlice";
import attendanceReducer from "./features/attendance/attendanceSlice";
import announcementReducer from "./features/announcements/announcementSlice";

// Load saved tasks
const savedTasks = localStorage.getItem("ems_tasks");

const preloadedTasks = savedTasks
  ? JSON.parse(savedTasks)
  : { tasks: [] };

const store = configureStore({
  reducer: {
    projects: projectReducer,
    tasks: taskReducer,
    attendance: attendanceReducer,
    announcements: announcementReducer,
  },

  preloadedState: {
    tasks: preloadedTasks,
  },
});

// Save changes to Local Storage
store.subscribe(() => {
  try {
    localStorage.setItem(
      "ems_tasks",
      JSON.stringify(store.getState().tasks)
    );

    localStorage.setItem(
      "attendance",
      JSON.stringify(store.getState().attendance)
    );
  } catch (error) {
    console.error("Unable to save data:", error);
  }
});

export default store;
