import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

import { getAdminReportAPI } from "../../../api/adminReportApi";


export const fetchAdminReport = createAsyncThunk(
  "adminReports/fetch",
  async (filters, { rejectWithValue }) => {
    try {
      return await getAdminReportAPI(filters);
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

const initialState = {
  report: null,
  loading: false,
  error: null,
  requestId: null,
};

const reportSlice = createSlice({
  name: "adminReports",
  initialState,
  reducers: {
    clearReportError: (state) => {
      state.error = null;
    },
    clearReportData: (state) => {
      state.report = null;
      state.loading = false;
      state.error = null;
      state.requestId = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAdminReport.pending, (state, action) => {
        state.loading = true;
        state.error = null;
        state.requestId = action.meta.requestId;
      })
      .addCase(fetchAdminReport.fulfilled, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.report = action.payload;
        state.loading = false;
        state.requestId = null;
      })
      .addCase(fetchAdminReport.rejected, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.loading = false;
        state.error = action.payload;
        state.requestId = null;
      });
  },
});

export const { clearReportData, clearReportError } = reportSlice.actions;
export default reportSlice.reducer;
