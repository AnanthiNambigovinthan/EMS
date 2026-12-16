import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

import {
  createAnnouncementAPI,
  deleteAnnouncementAPI,
  getAdminAnnouncementsAPI,
  updateAnnouncementAPI,
} from "../../../api/communicationApi";


export const fetchAdminAnnouncements = createAsyncThunk(
  "adminAnnouncements/fetch",
  async (filters = {}, { rejectWithValue }) => {
    try {
      return await getAdminAnnouncementsAPI(filters);
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const createAdminAnnouncement = createAsyncThunk(
  "adminAnnouncements/create",
  async (data, { rejectWithValue }) => {
    try {
      return await createAnnouncementAPI(data);
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const updateAdminAnnouncement = createAsyncThunk(
  "adminAnnouncements/update",
  async ({ id, data }, { rejectWithValue }) => {
    try {
      return await updateAnnouncementAPI(id, data);
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const deleteAdminAnnouncement = createAsyncThunk(
  "adminAnnouncements/delete",
  async (id, { rejectWithValue }) => {
    try {
      return await deleteAnnouncementAPI(id);
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

const initialState = {
  announcements: [],
  statistics: null,
  loading: false,
  saving: false,
  error: null,
  requestId: null,
};

const adminAnnouncementsSlice = createSlice({
  name: "adminAnnouncements",
  initialState,
  reducers: {
    clearAdminAnnouncementError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAdminAnnouncements.pending, (state, action) => {
        state.loading = true;
        state.error = null;
        state.requestId = action.meta.requestId;
      })
      .addCase(fetchAdminAnnouncements.fulfilled, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.loading = false;
        state.announcements = action.payload.announcements;
        state.statistics = action.payload.statistics;
        state.requestId = null;
      })
      .addCase(fetchAdminAnnouncements.rejected, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.loading = false;
        state.error = action.payload;
        state.requestId = null;
      })
      .addCase(createAdminAnnouncement.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(createAdminAnnouncement.fulfilled, (state) => {
        state.saving = false;
      })
      .addCase(createAdminAnnouncement.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })
      .addCase(updateAdminAnnouncement.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(updateAdminAnnouncement.fulfilled, (state) => {
        state.saving = false;
      })
      .addCase(updateAdminAnnouncement.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })
      .addCase(deleteAdminAnnouncement.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(deleteAdminAnnouncement.fulfilled, (state) => {
        state.saving = false;
      })
      .addCase(deleteAdminAnnouncement.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      });
  },
});

export const { clearAdminAnnouncementError } =
  adminAnnouncementsSlice.actions;
export default adminAnnouncementsSlice.reducer;
