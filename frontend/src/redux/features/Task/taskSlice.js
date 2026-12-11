
import {
  createSlice,
  createAsyncThunk,
} from "@reduxjs/toolkit";

import {
  getTasksAPI,
  createTaskAPI,
  updateTaskAPI,
  deleteTaskAPI,
  updateTaskStatusAPI,
  getEmployeeTasksAPI,
  getTaskHistoryAPI,
  getEmployeeTaskHistoryAPI,
} from "../../../api/taskApi";


// ========================================
// GET ALL TASKS
// ========================================

export const fetchTasks = createAsyncThunk(
  "tasks/fetchTasks",
  async (_, { rejectWithValue }) => {
    try {
      return await getTasksAPI();
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);


// ========================================
// CREATE TASK
// ========================================

export const addTask = createAsyncThunk(
  "tasks/addTask",
  async (taskData, { rejectWithValue }) => {
    try {
      return await createTaskAPI(taskData);
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);


// ========================================
// UPDATE TASK
// ========================================

export const updateTask = createAsyncThunk(
  "tasks/updateTask",
  async (taskData, { rejectWithValue }) => {
    try {
      const { id, ...data } = taskData;

      return await updateTaskAPI(id, data);
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);


// ========================================
// DELETE TASK
// ========================================

export const deleteTask = createAsyncThunk(
  "tasks/deleteTask",
  async (taskId, { rejectWithValue }) => {
    try {
      await deleteTaskAPI(taskId);

      return taskId;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);


// ========================================
// UPDATE TASK STATUS
// ========================================

export const updateTaskStatus = createAsyncThunk(
  "tasks/updateTaskStatus",
  async (
    { id, status, remarks },
    { rejectWithValue }
  ) => {
    try {
      return await updateTaskStatusAPI(id, {
        status,
        remarks,
      });
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);


// ========================================
// GET EMPLOYEE TASKS
// ========================================

export const fetchEmployeeTasks = createAsyncThunk(
  "tasks/fetchEmployeeTasks",
  async (employeeId, { rejectWithValue }) => {
    try {
      return await getEmployeeTasksAPI(employeeId);
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);


// ========================================
// GET TASK HISTORY
// ========================================

export const fetchTaskHistory = createAsyncThunk(
  "tasks/fetchTaskHistory",
  async (taskId, { rejectWithValue }) => {
    try {
      return await getTaskHistoryAPI(taskId);
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);


// ========================================
// GET EMPLOYEE TASK HISTORY
// ========================================

export const fetchEmployeeTaskHistory = createAsyncThunk(
  "tasks/fetchEmployeeTaskHistory",
  async (employeeId, { rejectWithValue }) => {
    try {
      return await getEmployeeTaskHistoryAPI(
        employeeId
      );
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);


// ========================================
// INITIAL STATE
// ========================================

const initialState = {
  tasks: [],
  employeeTasks: [],
  taskHistory: [],
  employeeTaskHistory: [],

  loading: false,
  saving: false,

  employeeLoading: false,
  historyLoading: false,
  employeeHistoryLoading: false,

  error: null,
  employeeError: null,
  historyError: null,
  employeeHistoryError: null,

  employeeTasksRequestId: null,
  taskHistoryRequestId: null,
  employeeHistoryRequestId: null,
};


// ========================================
// TASK SLICE
// ========================================

const taskSlice = createSlice({
  name: "tasks",

  initialState,

  reducers: {
    clearTaskError: (state) => {
      state.error = null;
    },

    clearTaskHistory: (state) => {
      state.taskHistory = [];
      state.historyError = null;
      state.historyLoading = false;
      state.taskHistoryRequestId = null;
    },

    clearEmployeeTasks: (state) => {
      state.employeeTasks = [];
      state.employeeTaskHistory = [];
      state.employeeError = null;
      state.employeeHistoryError = null;
      state.employeeLoading = false;
      state.employeeHistoryLoading = false;
      state.employeeTasksRequestId = null;
      state.employeeHistoryRequestId = null;
    },
  },

  extraReducers: (builder) => {
    builder

      // ====================================
      // FETCH ALL TASKS
      // ====================================

      .addCase(fetchTasks.pending, (state) => {
        state.loading = true;
        state.error = null;
      })

      .addCase(
        fetchTasks.fulfilled,
        (state, action) => {
          state.loading = false;
          state.tasks = action.payload;
        }
      )

      .addCase(
        fetchTasks.rejected,
        (state, action) => {
          state.loading = false;
          state.error = action.payload;
        }
      )


      // ====================================
      // CREATE TASK
      // ====================================

      .addCase(addTask.pending, (state) => {
        state.saving = true;
        state.error = null;
      })

      .addCase(
        addTask.fulfilled,
        (state, action) => {
          state.saving = false;
          state.tasks.unshift(action.payload);
        }
      )

      .addCase(
        addTask.rejected,
        (state, action) => {
          state.saving = false;
          state.error = action.payload;
        }
      )


      // ====================================
      // UPDATE TASK
      // ====================================

      .addCase(updateTask.pending, (state) => {
        state.saving = true;
        state.error = null;
      })

      .addCase(
        updateTask.fulfilled,
        (state, action) => {
          state.saving = false;

          const index = state.tasks.findIndex(
            (task) =>
              task.id === action.payload.id
          );

          if (index !== -1) {
            state.tasks[index] = action.payload;
          }

          // Refresh employee tasks when needed
          state.employeeTasks = [];
          state.employeeTasksRequestId = null;
          state.employeeLoading = false;
        }
      )

      .addCase(
        updateTask.rejected,
        (state, action) => {
          state.saving = false;
          state.error = action.payload;
        }
      )


      // ====================================
      // DELETE TASK
      // ====================================

      .addCase(deleteTask.pending, (state) => {
        state.saving = true;
        state.error = null;
      })

      .addCase(
        deleteTask.fulfilled,
        (state, action) => {
          state.saving = false;

          state.tasks = state.tasks.filter(
            (task) =>
              task.id !== action.payload
          );

          state.employeeTasks =
            state.employeeTasks.filter(
              (task) =>
                task.id !== action.payload
            );
        }
      )

      .addCase(
        deleteTask.rejected,
        (state, action) => {
          state.saving = false;
          state.error = action.payload;
        }
      )


      // ====================================
      // UPDATE TASK STATUS
      // ====================================

      .addCase(
        updateTaskStatus.pending,
        (state) => {
          state.saving = true;
          state.error = null;
        }
      )

      .addCase(
        updateTaskStatus.fulfilled,
        (state, action) => {
          state.saving = false;

          const taskIndex =
            state.tasks.findIndex(
              (task) =>
                task.id === action.payload.id
            );

          if (taskIndex !== -1) {
            state.tasks[taskIndex] =
              action.payload;
          }

          const employeeTaskIndex =
            state.employeeTasks.findIndex(
              (task) =>
                task.id === action.payload.id
            );

          if (employeeTaskIndex !== -1) {
            state.employeeTasks[
              employeeTaskIndex
            ] = action.payload;
          }
        }
      )

      .addCase(
        updateTaskStatus.rejected,
        (state, action) => {
          state.saving = false;
          state.error = action.payload;
        }
      )


      // ====================================
      // FETCH EMPLOYEE TASKS
      // ====================================

      .addCase(
        fetchEmployeeTasks.pending,
        (state, action) => {
          state.employeeLoading = true;
          state.employeeError = null;
          state.employeeTasks = [];
          state.employeeTasksRequestId =
            action.meta.requestId;
        }
      )

      .addCase(
        fetchEmployeeTasks.fulfilled,
        (state, action) => {
          if (
            state.employeeTasksRequestId !==
            action.meta.requestId
          ) return;

          state.employeeLoading = false;
          state.employeeTasks = action.payload;
          state.employeeTasksRequestId = null;
        }
      )

      .addCase(
        fetchEmployeeTasks.rejected,
        (state, action) => {
          if (
            state.employeeTasksRequestId !==
            action.meta.requestId
          ) return;

          state.employeeLoading = false;
          state.employeeError = action.payload;
          state.employeeTasksRequestId = null;
        }
      )


      // ====================================
      // FETCH TASK HISTORY
      // ====================================

      .addCase(
        fetchTaskHistory.pending,
        (state, action) => {
          state.historyLoading = true;
          state.historyError = null;
          state.taskHistory = [];
          state.taskHistoryRequestId =
            action.meta.requestId;
        }
      )

      .addCase(
        fetchTaskHistory.fulfilled,
        (state, action) => {
          if (
            state.taskHistoryRequestId !==
            action.meta.requestId
          ) return;

          state.historyLoading = false;
          state.taskHistory = action.payload;
          state.taskHistoryRequestId = null;
        }
      )

      .addCase(
        fetchTaskHistory.rejected,
        (state, action) => {
          if (
            state.taskHistoryRequestId !==
            action.meta.requestId
          ) return;

          state.historyLoading = false;
          state.historyError = action.payload;
          state.taskHistoryRequestId = null;
        }
      )


      // ====================================
      // FETCH EMPLOYEE TASK HISTORY
      // ====================================

      .addCase(
        fetchEmployeeTaskHistory.pending,
        (state, action) => {
          state.employeeHistoryLoading = true;
          state.employeeHistoryError = null;
          state.employeeTaskHistory = [];
          state.employeeHistoryRequestId =
            action.meta.requestId;
        }
      )

      .addCase(
        fetchEmployeeTaskHistory.fulfilled,
        (state, action) => {
          if (
            state.employeeHistoryRequestId !==
            action.meta.requestId
          ) return;

          state.employeeHistoryLoading = false;
          state.employeeTaskHistory =
            action.payload;
          state.employeeHistoryRequestId = null;
        }
      )

      .addCase(
        fetchEmployeeTaskHistory.rejected,
        (state, action) => {
          if (
            state.employeeHistoryRequestId !==
            action.meta.requestId
          ) return;

          state.employeeHistoryLoading = false;
          state.employeeHistoryError =
            action.payload;
          state.employeeHistoryRequestId = null;
        }
      );
  },
});


// ========================================
// EXPORT ACTIONS
// ========================================

export const {
  clearTaskError,
  clearTaskHistory,
  clearEmployeeTasks,
} = taskSlice.actions;

export default taskSlice.reducer;
