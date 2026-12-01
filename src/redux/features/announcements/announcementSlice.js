import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  announcements: [],
};

const announcementSlice = createSlice({
  name: "announcements",
  initialState,

  reducers: {
    addAnnouncement: (state, action) => {
      state.announcements.push({
        id: Date.now(),
        createdAt: new Date().toISOString(),
        isRead: false,
        ...action.payload,
      });
    },

    updateAnnouncement: (state, action) => {
      const index = state.announcements.findIndex(
        (item) => item.id === action.payload.id
      );

      if (index !== -1) {
        state.announcements[index] = {
          ...state.announcements[index],
          ...action.payload,
        };
      }
    },

    deleteAnnouncement: (state, action) => {
      state.announcements = state.announcements.filter(
        (item) => item.id !== action.payload
      );
    },

    markAsRead: (state, action) => {
      const announcement = state.announcements.find(
        (item) => item.id === action.payload
      );

      if (announcement) {
        announcement.isRead = true;
      }
    },

    markAllAsRead: (state) => {
      state.announcements.forEach((item) => {
        item.isRead = true;
      });
    },
  },
});

export const {
  addAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
  markAsRead,
  markAllAsRead,
} = announcementSlice.actions;

export default announcementSlice.reducer;
