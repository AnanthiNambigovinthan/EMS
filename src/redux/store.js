
// import { configureStore } from "@reduxjs/toolkit";

// import projectReducer from "./features/projects/projectSlice";
// import taskReducer from "./features/Task/taskSlice";
// import attendanceReducer from "./features/attendance/attendanceSlice";
// import announcementReducer from "./features/announcements/announcementSlice";

// // Load saved tasks
// const savedTasks = localStorage.getItem("ems_tasks");

// const preloadedTasks = savedTasks
//   ? JSON.parse(savedTasks)
//   : { tasks: [] };

// const store = configureStore({
//   reducer: {
//     projects: projectReducer,
//     tasks: taskReducer,
//     attendance: attendanceReducer,
//     announcements: announcementReducer,
//   },

//   preloadedState: {
//     tasks: preloadedTasks,
//   },
// });

// // Save changes to Local Storage
// store.subscribe(() => {
//   try {
//     localStorage.setItem(
//       "ems_tasks",
//       JSON.stringify(store.getState().tasks)
//     );

//     localStorage.setItem(
//       "attendance",
//       JSON.stringify(store.getState().attendance)
//     );
//   } catch (error) {
//     console.error("Unable to save data:", error);
//   }
// });

// export default store;

// import { configureStore } from "@reduxjs/toolkit";

// import projectReducer from "./features/projects/projectSlice";
// import taskReducer from "./features/Task/taskSlice";
// import attendanceReducer from "./features/attendance/attendanceSlice";
// import announcementReducer from "./features/announcements/announcementSlice";

// // =====================================
// // LOAD DATA FROM LOCAL STORAGE
// // =====================================

// const loadState = (key, fallback) => {
//   try {
//     const savedData = localStorage.getItem(key);

//     return savedData
//       ? JSON.parse(savedData) ?? fallback
//       : fallback;
//   } catch (error) {
//     console.error(`Unable to load ${key}:`, error);

//     return fallback;
//   }
// };

// // Load saved projects
// const preloadedProjects = loadState(
//   "ws_projects",
//   { projects: [] }
// );

// // Load saved tasks
// const preloadedTasks = loadState(
//   "ems_tasks",
//   { tasks: [] }
// );

// // =====================================
// // CONFIGURE REDUX STORE
// // =====================================

// const store = configureStore({
//   reducer: {
//     projects: projectReducer,
//     tasks: taskReducer,
//     attendance: attendanceReducer,
//     announcements: announcementReducer,
//   },

//   preloadedState: {
//     projects: preloadedProjects,
//     tasks: preloadedTasks,
//   },
// });

// // =====================================
// // SAVE DATA TO LOCAL STORAGE
// // =====================================

// store.subscribe(() => {
//   try {
//     const state = store.getState();

//     // Save projects
//     localStorage.setItem(
//       "ws_projects",
//       JSON.stringify(state.projects)
//     );

//     // Save tasks
//     localStorage.setItem(
//       "ems_tasks",
//       JSON.stringify(state.tasks)
//     );

//     // Save attendance
//     localStorage.setItem(
//       "attendance",
//       JSON.stringify(state.attendance)
//     );

//   } catch (error) {
//     console.error("Unable to save data:", error);
//   }
// });

// export default store;


import { configureStore } from "@reduxjs/toolkit";

import projectReducer from "./features/projects/projectSlice";
import taskReducer from "./features/Task/taskSlice";
import attendanceReducer from "./features/attendance/attendanceSlice";
import announcementReducer from "./features/announcements/announcementSlice";

// ======================================
// LOAD DATA FROM LOCAL STORAGE
// ======================================

const loadState = (key, fallback) => {
  try {
    const savedData = localStorage.getItem(key);

    return savedData
      ? JSON.parse(savedData) ?? fallback
      : fallback;

  } catch (error) {
    console.error(
      `Unable to load ${key}:`,
      error
    );

    return fallback;
  }
};

// LOAD SAVED PROJECTS

const preloadedProjects = loadState(
  "ws_projects",
  { projects: [] }
);

// LOAD SAVED TASKS

const preloadedTasks = loadState(
  "ems_tasks",
  { tasks: [] }
);

// LOAD SAVED ANNOUNCEMENTS

const preloadedAnnouncements = loadState(
  "ws_announcements",
  { announcements: [] }
);

// ======================================
// CONFIGURE REDUX STORE
// ======================================

const store = configureStore({
  reducer: {
    projects: projectReducer,
    tasks: taskReducer,
    attendance: attendanceReducer,
    announcements: announcementReducer,
  },

  preloadedState: {
    projects: preloadedProjects,
    tasks: preloadedTasks,
    announcements: preloadedAnnouncements,
  },
});

// ======================================
// SAVE DATA TO LOCAL STORAGE
// ======================================

store.subscribe(() => {
  try {
    const state = store.getState();

    // SAVE PROJECTS

    localStorage.setItem(
      "ws_projects",
      JSON.stringify(state.projects)
    );

    // SAVE TASKS

    localStorage.setItem(
      "ems_tasks",
      JSON.stringify(state.tasks)
    );

    // SAVE ATTENDANCE

    localStorage.setItem(
      "attendance",
      JSON.stringify(state.attendance)
    );

    // SAVE ANNOUNCEMENTS

    localStorage.setItem(
      "ws_announcements",
      JSON.stringify(state.announcements)
    );

  } catch (error) {
    console.error(
      "Unable to save data:",
      error
    );
  }
});

export default store;