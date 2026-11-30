
import { configureStore } from "@reduxjs/toolkit";

import projectReducer from "./features/projects/projectSlice";
import taskReducer from "./features/Task/taskSlice";
import attendanceReducer from "./features/attendance/attendanceSlice";

const store = configureStore({
  reducer: {
    projects: projectReducer,
    tasks: taskReducer,
    attendance: attendanceReducer,
  },
});

store.subscribe(() => {
  try {
    localStorage.setItem(
      "attendance",
      JSON.stringify(store.getState().attendance)
    );
  } catch (error) {
    console.error("Unable to save attendance:", error);
  }
});

export default store;
