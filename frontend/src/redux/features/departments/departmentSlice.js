import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

import {
  createDepartmentAPI,
  deleteDepartmentAPI,
  getDepartmentsAPI,
  updateDepartmentAPI,
} from "../../../api/departmentApi";
import { getAllEmployeesAPI } from "../../../api/adminEmployeeApi";


export const fetchDepartments = createAsyncThunk(
  "departments/fetchDepartments",
  async (_, { rejectWithValue }) => {
    try {
      const [departments, employees] = await Promise.all([
        getDepartmentsAPI(),
        getAllEmployeesAPI(),
      ]);
      return { departments, employees };
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const addDepartment = createAsyncThunk(
  "departments/addDepartment",
  async (data, { rejectWithValue }) => {
    try {
      return await createDepartmentAPI(data);
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const editDepartment = createAsyncThunk(
  "departments/editDepartment",
  async ({ id, data }, { rejectWithValue }) => {
    try {
      return await updateDepartmentAPI(id, data);
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const removeDepartment = createAsyncThunk(
  "departments/removeDepartment",
  async (id, { rejectWithValue }) => {
    try {
      await deleteDepartmentAPI(id);
      return id;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

const initialState = {
  departments: [],
  employees: [],
  loading: false,
  saving: false,
  error: null,
  successMessage: "",
};

const departmentSlice = createSlice({
  name: "departments",
  initialState,
  reducers: {
    clearDepartmentFeedback: (state) => {
      state.error = null;
      state.successMessage = "";
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchDepartments.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchDepartments.fulfilled, (state, action) => {
        state.loading = false;
        state.departments = action.payload.departments;
        state.employees = action.payload.employees;
      })
      .addCase(fetchDepartments.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error.message;
      })
      .addCase(addDepartment.pending, (state) => {
        state.saving = true;
        state.error = null;
        state.successMessage = "";
      })
      .addCase(addDepartment.fulfilled, (state, action) => {
        state.saving = false;
        state.departments.push(action.payload);
        state.departments.sort((a, b) =>
          a.department_name.localeCompare(b.department_name)
        );
        state.successMessage = "Department created successfully.";
      })
      .addCase(addDepartment.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || action.error.message;
      })
      .addCase(editDepartment.pending, (state) => {
        state.saving = true;
        state.error = null;
        state.successMessage = "";
      })
      .addCase(editDepartment.fulfilled, (state, action) => {
        state.saving = false;
        const index = state.departments.findIndex(
          (department) => department.id === action.payload.id
        );
        if (index !== -1) {
          state.departments[index] = action.payload;
        }
        state.departments.sort((a, b) =>
          a.department_name.localeCompare(b.department_name)
        );
        state.successMessage = "Department updated successfully.";
      })
      .addCase(editDepartment.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || action.error.message;
      })
      .addCase(removeDepartment.pending, (state) => {
        state.saving = true;
        state.error = null;
        state.successMessage = "";
      })
      .addCase(removeDepartment.fulfilled, (state, action) => {
        state.saving = false;
        state.departments = state.departments.filter(
          (department) => department.id !== action.payload
        );
        state.successMessage = "Department deleted successfully.";
      })
      .addCase(removeDepartment.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || action.error.message;
      });
  },
});

export const { clearDepartmentFeedback } = departmentSlice.actions;
export default departmentSlice.reducer;
