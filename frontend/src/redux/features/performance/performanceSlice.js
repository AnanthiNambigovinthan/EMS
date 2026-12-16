import {
  createAsyncThunk,
  createSlice,
} from "@reduxjs/toolkit";

import {
  getAdminEmployeePerformanceAPI,
  getAdminPerformanceAPI,
} from "../../../api/adminPerformanceApi";


export const fetchPerformanceReport = createAsyncThunk(
  "performance/fetchReport",
  async (filters, { rejectWithValue }) => {
    try {
      return await getAdminPerformanceAPI(filters);
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const fetchEmployeePerformance = createAsyncThunk(
  "performance/fetchEmployee",
  async ({ employeeId, fromDate, toDate }, { rejectWithValue }) => {
    try {
      return await getAdminEmployeePerformanceAPI(
        employeeId,
        fromDate,
        toDate
      );
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

const initialState = {
  report: null,
  reportLoading: false,
  reportError: null,
  reportRequestId: null,
  employeeDetails: null,
  employeeLoading: false,
  employeeError: null,
  employeeRequestId: null,
};

const performanceSlice = createSlice({
  name: "performance",
  initialState,
  reducers: {
    clearEmployeePerformance: (state) => {
      state.employeeDetails = null;
      state.employeeError = null;
      state.employeeLoading = false;
      state.employeeRequestId = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchPerformanceReport.pending, (state, action) => {
        state.reportLoading = true;
        state.reportError = null;
        state.reportRequestId = action.meta.requestId;
      })
      .addCase(fetchPerformanceReport.fulfilled, (state, action) => {
        if (state.reportRequestId !== action.meta.requestId) return;
        state.reportLoading = false;
        state.report = action.payload;
        state.reportRequestId = null;
      })
      .addCase(fetchPerformanceReport.rejected, (state, action) => {
        if (state.reportRequestId !== action.meta.requestId) return;
        state.reportLoading = false;
        state.reportError = action.payload;
        state.reportRequestId = null;
      })
      .addCase(fetchEmployeePerformance.pending, (state, action) => {
        state.employeeDetails = null;
        state.employeeLoading = true;
        state.employeeError = null;
        state.employeeRequestId = action.meta.requestId;
      })
      .addCase(fetchEmployeePerformance.fulfilled, (state, action) => {
        if (state.employeeRequestId !== action.meta.requestId) return;
        state.employeeLoading = false;
        state.employeeDetails = action.payload;
        state.employeeRequestId = null;
      })
      .addCase(fetchEmployeePerformance.rejected, (state, action) => {
        if (state.employeeRequestId !== action.meta.requestId) return;
        state.employeeLoading = false;
        state.employeeError = action.payload;
        state.employeeRequestId = null;
      });
  },
});

export const { clearEmployeePerformance } = performanceSlice.actions;
export default performanceSlice.reducer;
