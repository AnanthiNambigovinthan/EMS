import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

import {
  getAdminProfileAPI,
  getCompanySettingsAPI,
  updateAdminProfileAPI,
  updateCompanySettingsAPI,
} from "../../../api/adminSettingsApi";


export const fetchAdminProfile = createAsyncThunk(
  "adminSettings/fetchProfile",
  async (_, { rejectWithValue }) => {
    try {
      return await getAdminProfileAPI();
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const saveAdminProfile = createAsyncThunk(
  "adminSettings/saveProfile",
  async (profile, { rejectWithValue }) => {
    try {
      return await updateAdminProfileAPI(profile);
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const fetchCompanySettings = createAsyncThunk(
  "adminSettings/fetchCompany",
  async (_, { rejectWithValue }) => {
    try {
      return await getCompanySettingsAPI();
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const saveCompanySettings = createAsyncThunk(
  "adminSettings/saveCompany",
  async (settings, { rejectWithValue }) => {
    try {
      return await updateCompanySettingsAPI(settings);
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

const initialState = {
  adminProfile: null,
  companySettings: null,
  profileLoading: false,
  profileSaving: false,
  profileError: null,
  companyLoading: false,
  companySaving: false,
  companyError: null,
};

const settingsSlice = createSlice({
  name: "adminSettings",
  initialState,
  reducers: {
    clearAdminSettings: () => initialState,
    clearProfileError: (state) => {
      state.profileError = null;
    },
    clearCompanyError: (state) => {
      state.companyError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAdminProfile.pending, (state) => {
        state.profileLoading = true;
        state.profileError = null;
      })
      .addCase(fetchAdminProfile.fulfilled, (state, action) => {
        state.adminProfile = action.payload;
        state.profileLoading = false;
      })
      .addCase(fetchAdminProfile.rejected, (state, action) => {
        state.profileLoading = false;
        state.profileError = action.payload;
      })
      .addCase(saveAdminProfile.pending, (state) => {
        state.profileSaving = true;
        state.profileError = null;
      })
      .addCase(saveAdminProfile.fulfilled, (state, action) => {
        state.adminProfile = action.payload;
        state.profileSaving = false;
      })
      .addCase(saveAdminProfile.rejected, (state, action) => {
        state.profileSaving = false;
        state.profileError = action.payload;
      })
      .addCase(fetchCompanySettings.pending, (state) => {
        state.companyLoading = true;
        state.companyError = null;
      })
      .addCase(fetchCompanySettings.fulfilled, (state, action) => {
        state.companySettings = action.payload;
        state.companyLoading = false;
      })
      .addCase(fetchCompanySettings.rejected, (state, action) => {
        state.companyLoading = false;
        state.companyError = action.payload;
      })
      .addCase(saveCompanySettings.pending, (state) => {
        state.companySaving = true;
        state.companyError = null;
      })
      .addCase(saveCompanySettings.fulfilled, (state, action) => {
        state.companySettings = action.payload;
        state.companySaving = false;
      })
      .addCase(saveCompanySettings.rejected, (state, action) => {
        state.companySaving = false;
        state.companyError = action.payload;
      });
  },
});

export const {
  clearAdminSettings,
  clearCompanyError,
  clearProfileError,
} = settingsSlice.actions;
export default settingsSlice.reducer;
