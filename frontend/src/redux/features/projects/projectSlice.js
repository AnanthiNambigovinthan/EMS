
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";

import {
  getProjectsAPI,
  createProjectAPI,
  updateProjectAPI,
  deleteProjectAPI,
  getAvailableEmployeesAPI,
  getProjectMembersAPI,
  assignEmployeesAPI,
  removeProjectMemberAPI,
  getEmployeeProjectsAPI,
} from "../../../api/projectApi";

// ========================================
// INITIAL STATE
// ========================================

const initialState = {
  // Project CRUD
  projects: [],
  loading: false,
  saving: false,
  error: null,

  // Available employees
  availableEmployees: [],
  employeesLoading: false,
  employeesError: null,

  // Project members
  projectMembers: [],
  selectedProjectId: null,
  membersLoading: false,
  membersError: null,
  membersRequestId: null,

  // Employee assignment
  assignmentSaving: false,
  assignmentError: null,

  // Employee projects
  employeeProjects: [],
  employeeProjectsLoading: false,
  employeeProjectsError: null,
  employeeProjectsRequestId: null,
};

// ========================================
// FETCH ALL PROJECTS
// ========================================

export const fetchProjects = createAsyncThunk(
  "projects/fetchProjects",
  async (_, { rejectWithValue }) => {
    try {
      return await getProjectsAPI();
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// ========================================
// ADD PROJECT
// ========================================

export const addProject = createAsyncThunk(
  "projects/addProject",
  async (projectData, { rejectWithValue }) => {
    try {
      return await createProjectAPI(projectData);
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// ========================================
// UPDATE PROJECT
// ========================================

export const updateProject = createAsyncThunk(
  "projects/updateProject",
  async (projectData, { rejectWithValue }) => {
    try {
      const { id, ...data } = projectData;

      return await updateProjectAPI(id, data);
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// ========================================
// DELETE PROJECT
// ========================================

export const deleteProject = createAsyncThunk(
  "projects/deleteProject",
  async (id, { rejectWithValue }) => {
    try {
      await deleteProjectAPI(id);

      return id;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// ========================================
// FETCH AVAILABLE EMPLOYEES
// ========================================

export const fetchAvailableEmployees = createAsyncThunk(
  "projects/fetchAvailableEmployees",
  async (_, { rejectWithValue }) => {
    try {
      return await getAvailableEmployeesAPI();
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// ========================================
// FETCH PROJECT MEMBERS
// ========================================

export const fetchProjectMembers = createAsyncThunk(
  "projects/fetchProjectMembers",
  async (projectId, { rejectWithValue }) => {
    try {
      return await getProjectMembersAPI(projectId);
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// ========================================
// ASSIGN EMPLOYEES
// ========================================

export const assignEmployees = createAsyncThunk(
  "projects/assignEmployees",
  async (
    { projectId, employeeIds },
    { dispatch, getState, rejectWithValue }
  ) => {
    try {
      const response = await assignEmployeesAPI(
        projectId,
        employeeIds
      );

      // Refresh members only if this project is still open
      if (
        Number(getState().projects.selectedProjectId) ===
        Number(projectId)
      ) {
        await dispatch(fetchProjectMembers(projectId));
      }

      return response;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// ========================================
// REMOVE PROJECT MEMBER
// ========================================

export const removeProjectMember = createAsyncThunk(
  "projects/removeProjectMember",
  async (
    { projectId, employeeId },
    { dispatch, getState, rejectWithValue }
  ) => {
    try {
      const response = await removeProjectMemberAPI(
        projectId,
        employeeId
      );

      // Refresh members only if this project is still open
      if (
        Number(getState().projects.selectedProjectId) ===
        Number(projectId)
      ) {
        await dispatch(fetchProjectMembers(projectId));
      }

      return response;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// ========================================
// FETCH EMPLOYEE PROJECTS
// ========================================

export const fetchEmployeeProjects = createAsyncThunk(
  "projects/fetchEmployeeProjects",
  async (employeeId, { rejectWithValue }) => {
    try {
      return await getEmployeeProjectsAPI(employeeId);
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// ========================================
// PROJECT SLICE
// ========================================

const projectSlice = createSlice({
  name: "projects",

  initialState,

  reducers: {
    clearProjectError: (state) => {
      state.error = null;
    },

    clearAssignmentError: (state) => {
      state.assignmentError = null;
    },

    clearProjectMembers: (state) => {
      state.projectMembers = [];
      state.selectedProjectId = null;
      state.membersLoading = false;
      state.membersError = null;
      state.membersRequestId = null;
    },

    clearEmployeeProjects: (state) => {
      state.employeeProjects = [];
      state.employeeProjectsLoading = false;
      state.employeeProjectsError = null;
      state.employeeProjectsRequestId = null;
    },
  },

  extraReducers: (builder) => {
    builder

      // ==================================
      // FETCH PROJECTS
      // ==================================

      .addCase(fetchProjects.pending, (state) => {
        state.loading = true;
        state.error = null;
      })

      .addCase(fetchProjects.fulfilled, (state, action) => {
        state.loading = false;
        state.projects = action.payload;
      })

      .addCase(fetchProjects.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error.message;
      })

      // ==================================
      // ADD PROJECT
      // ==================================

      .addCase(addProject.pending, (state) => {
        state.saving = true;
        state.error = null;
      })

      .addCase(addProject.fulfilled, (state, action) => {
        state.saving = false;
        state.projects.unshift(action.payload);
      })

      .addCase(addProject.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || action.error.message;
      })

      // ==================================
      // UPDATE PROJECT
      // ==================================

      .addCase(updateProject.pending, (state) => {
        state.saving = true;
        state.error = null;
      })

      .addCase(updateProject.fulfilled, (state, action) => {
        state.saving = false;

        const index = state.projects.findIndex(
          (project) => project.id === action.payload.id
        );

        if (index !== -1) {
          state.projects[index] = action.payload;
        }
      })

      .addCase(updateProject.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || action.error.message;
      })

      // ==================================
      // DELETE PROJECT
      // ==================================

      .addCase(deleteProject.pending, (state) => {
        state.saving = true;
        state.error = null;
      })

      .addCase(deleteProject.fulfilled, (state, action) => {
        state.saving = false;

        state.projects = state.projects.filter(
          (project) => project.id !== action.payload
        );

        if (
          Number(state.selectedProjectId) ===
          Number(action.payload)
        ) {
          state.projectMembers = [];
          state.selectedProjectId = null;
          state.membersLoading = false;
          state.membersError = null;
          state.membersRequestId = null;
        }

        state.employeeProjects = state.employeeProjects.filter(
          (project) => Number(project.id) !== Number(action.payload)
        );

        state.employeeProjectsRequestId = null;
        state.employeeProjectsLoading = false;
      })

      .addCase(deleteProject.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || action.error.message;
      })

      // ==================================
      // FETCH AVAILABLE EMPLOYEES
      // ==================================

      .addCase(fetchAvailableEmployees.pending, (state) => {
        state.employeesLoading = true;
        state.employeesError = null;
        state.availableEmployees = [];
      })

      .addCase(
        fetchAvailableEmployees.fulfilled,
        (state, action) => {
          state.employeesLoading = false;
          state.availableEmployees = action.payload;
        }
      )

      .addCase(
        fetchAvailableEmployees.rejected,
        (state, action) => {
          state.employeesLoading = false;
          state.employeesError =
            action.payload || action.error.message;
        }
      )

      // ==================================
      // FETCH PROJECT MEMBERS
      // ==================================

      .addCase(fetchProjectMembers.pending, (state, action) => {
        state.membersLoading = true;
        state.membersError = null;
        state.projectMembers = [];
        state.selectedProjectId = action.meta.arg;
        state.membersRequestId = action.meta.requestId;
      })

      .addCase(
        fetchProjectMembers.fulfilled,
        (state, action) => {
          if (
            state.membersRequestId !== action.meta.requestId
          ) {
            return;
          }

          state.membersLoading = false;
          state.projectMembers = action.payload;
          state.membersRequestId = null;
        }
      )

      .addCase(
        fetchProjectMembers.rejected,
        (state, action) => {
          if (
            state.membersRequestId !== action.meta.requestId
          ) {
            return;
          }

          state.membersLoading = false;
          state.membersError =
            action.payload || action.error.message;
          state.membersRequestId = null;
        }
      )

      // ==================================
      // ASSIGN EMPLOYEES
      // ==================================

      .addCase(assignEmployees.pending, (state) => {
        state.assignmentSaving = true;
        state.assignmentError = null;
      })

      .addCase(assignEmployees.fulfilled, (state) => {
        state.assignmentSaving = false;

        // Invalidate old employee project data
        state.employeeProjects = [];
        state.employeeProjectsRequestId = null;
        state.employeeProjectsLoading = false;
      })

      .addCase(assignEmployees.rejected, (state, action) => {
        state.assignmentSaving = false;
        state.assignmentError =
          action.payload || action.error.message;
      })

      // ==================================
      // REMOVE PROJECT MEMBER
      // ==================================

      .addCase(removeProjectMember.pending, (state) => {
        state.assignmentSaving = true;
        state.assignmentError = null;
      })

      .addCase(removeProjectMember.fulfilled, (state) => {
        state.assignmentSaving = false;

        // Invalidate old employee project data
        state.employeeProjects = [];
        state.employeeProjectsRequestId = null;
        state.employeeProjectsLoading = false;
      })

      .addCase(
        removeProjectMember.rejected,
        (state, action) => {
          state.assignmentSaving = false;
          state.assignmentError =
            action.payload || action.error.message;
        }
      )

      // ==================================
      // FETCH EMPLOYEE PROJECTS
      // ==================================

      .addCase(
        fetchEmployeeProjects.pending,
        (state, action) => {
          state.employeeProjectsLoading = true;
          state.employeeProjectsError = null;
          state.employeeProjects = [];
          state.employeeProjectsRequestId =
            action.meta.requestId;
        }
      )

      .addCase(
        fetchEmployeeProjects.fulfilled,
        (state, action) => {
          if (
            state.employeeProjectsRequestId !==
            action.meta.requestId
          ) {
            return;
          }

          state.employeeProjectsLoading = false;
          state.employeeProjects = action.payload;
          state.employeeProjectsRequestId = null;
        }
      )

      .addCase(
        fetchEmployeeProjects.rejected,
        (state, action) => {
          if (
            state.employeeProjectsRequestId !==
            action.meta.requestId
          ) {
            return;
          }

          state.employeeProjectsLoading = false;
          state.employeeProjectsError =
            action.payload || action.error.message;
          state.employeeProjectsRequestId = null;
        }
      );
  },
});

// ========================================
// EXPORT ACTIONS
// ========================================

export const {
  clearProjectError,
  clearAssignmentError,
  clearProjectMembers,
  clearEmployeeProjects,
} = projectSlice.actions;

export default projectSlice.reducer;
