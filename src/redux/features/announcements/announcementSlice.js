
// import { createSlice } from "@reduxjs/toolkit";

// const initialState = {
//   announcements: [],
// };

// const announcementSlice = createSlice({
//   name: "announcements",
//   initialState,

//   reducers: {
//     addAnnouncement: (state, action) => {
//       state.announcements.push({
//         id: Date.now(),
//         ...action.payload,
//       });
//     },

//     updateAnnouncement: (state, action) => {
//       const index = state.announcements.findIndex(
//         (item) => item.id === action.payload.id
//       );

//       if (index !== -1) {
//         state.announcements[index] = action.payload;
//       }
//     },

//     deleteAnnouncement: (state, action) => {
//       state.announcements = state.announcements.filter(
//         (item) => item.id !== action.payload
//       );
//     },
//   },
// });

// export const {
//   addAnnouncement,
//   updateAnnouncement,
//   deleteAnnouncement,
// } = announcementSlice.actions;

// export default announcementSlice.reducer;
import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  announcements: [],
};

const announcementSlice = createSlice({
  name: "announcements",

  initialState,

  reducers: {

    // ADD ANNOUNCEMENT

    addAnnouncement: (state, action) => {
      state.announcements.push({
        id: Date.now(),
        ...action.payload,
      });
    },

    // UPDATE ANNOUNCEMENT

    updateAnnouncement: (state, action) => {
      const index = state.announcements.findIndex(
        (item) => item.id === action.payload.id
      );

      if (index !== -1) {
        state.announcements[index] =
          action.payload;
      }
    },

    // DELETE ANNOUNCEMENT

    deleteAnnouncement: (state, action) => {
      state.announcements =
        state.announcements.filter(
          (item) => item.id !== action.payload
        );
    },

  },
});

export const {
  addAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
} = announcementSlice.actions;

export default announcementSlice.reducer;