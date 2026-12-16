import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

import {
  getAdminNotificationsAPI,
  markAdminNotificationReadAPI,
  markAllAdminNotificationsReadAPI,
} from "../../../api/communicationApi";


export const fetchAdminNotifications = createAsyncThunk(
  "notifications/fetchAdmin",
  async (filters = {}, { rejectWithValue }) => {
    try {
      return await getAdminNotificationsAPI(filters);
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const markAdminNotificationRead = createAsyncThunk(
  "notifications/markAdminRead",
  async (id, { rejectWithValue }) => {
    try {
      return await markAdminNotificationReadAPI(id);
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const markAllAdminNotificationsRead = createAsyncThunk(
  "notifications/markAllAdminRead",
  async (_, { rejectWithValue }) => {
    try {
      return await markAllAdminNotificationsReadAPI();
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

const initialState = {
  notifications: [],
  totalCount: 0,
  unreadCount: 0,
  loading: false,
  saving: false,
  error: null,
  requestId: null,
};

const notificationSlice = createSlice({
  name: "notifications",
  initialState,
  reducers: {
    clearNotificationError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAdminNotifications.pending, (state, action) => {
        state.loading = true;
        state.error = null;
        state.requestId = action.meta.requestId;
      })
      .addCase(fetchAdminNotifications.fulfilled, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.loading = false;
        state.notifications = action.payload.notifications;
        state.totalCount = action.payload.totalCount;
        state.unreadCount = action.payload.unreadCount;
        state.requestId = null;
      })
      .addCase(fetchAdminNotifications.rejected, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.loading = false;
        state.error = action.payload;
        state.requestId = null;
      })
      .addCase(markAdminNotificationRead.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(markAdminNotificationRead.fulfilled, (state, action) => {
        state.saving = false;
        const notification = state.notifications.find(
          (item) => item.id === action.payload.notificationId
        );
        if (notification && !notification.isRead) {
          notification.isRead = true;
          state.unreadCount = Math.max(0, state.unreadCount - 1);
        }
      })
      .addCase(markAdminNotificationRead.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })
      .addCase(markAllAdminNotificationsRead.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(markAllAdminNotificationsRead.fulfilled, (state) => {
        state.saving = false;
        state.notifications.forEach((notification) => {
          notification.isRead = true;
        });
        state.unreadCount = 0;
      })
      .addCase(markAllAdminNotificationsRead.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      });
  },
});

export const { clearNotificationError } = notificationSlice.actions;
export default notificationSlice.reducer;
