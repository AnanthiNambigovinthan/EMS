import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

import { getAdminDashboardAPI } from "../../../api/adminDashboardApi";


export const fetchAdminDashboard = createAsyncThunk(
  "adminDashboard/fetch",
  async (_, { rejectWithValue }) => {
    try {
      return await getAdminDashboardAPI();
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

const initialState = {
  data: null,
  loading: false,
  error: null,
  lastFetchedAt: null,
};

const dashboardSlice = createSlice({
  name: "adminDashboard",
  initialState,
  reducers: {
    clearAdminDashboard: () => initialState,
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAdminDashboard.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAdminDashboard.fulfilled, (state, action) => {
        state.data = action.payload;
        state.loading = false;
        state.lastFetchedAt = action.payload.generatedAt;
      })
      .addCase(fetchAdminDashboard.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Unable to load dashboard data.";
      });
  },
});

export const { clearAdminDashboard } = dashboardSlice.actions;
export default dashboardSlice.reducer;
