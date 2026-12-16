import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";

import {
  UserRound,
  Camera,
  Pencil,
  Save,
  X,
  Trash2,
  CircleCheck,
  AlertCircle,
} from "lucide-react";

import {
  clearProfileError,
  fetchAdminProfile,
  saveAdminProfile,
} from "../../../redux/features/settings/settingsSlice";
import "./AdminProfile.css";

const defaultProfile = {
  name: "Administrator",
  email: "",
  phone: "",
  role: "Admin",
  designation: "System Administrator",
  gender: "",
  address: "",
  photo: "",
};

const toProfileForm = (profile) => ({
  ...defaultProfile,
  ...profile,
  name: profile?.fullName || defaultProfile.name,
  phone: profile?.phone || "",
  gender: profile?.gender || "",
  address: profile?.address || "",
  photo: profile?.photo || "",
  role: "Admin",
});

// ======================================
// MAIN COMPONENT
// ======================================

function AdminProfile() {
  const dispatch = useDispatch();
  const {
    adminProfile,
    profileLoading,
    profileSaving,
    profileError,
  } = useSelector((state) => state.adminSettings);
  const fileInputRef = useRef(null);

  const profile = toProfileForm(adminProfile);

  const [draftData, setDraftData] =
    useState(() => ({ ...defaultProfile }));

  const [isEditing, setIsEditing] =
    useState(false);
  const formData = isEditing ? draftData : profile;

  const [success, setSuccess] =
    useState("");

  const [error, setError] =
    useState("");

  useEffect(() => {
    if (!adminProfile && !profileLoading && !profileError) {
      dispatch(fetchAdminProfile());
    }
  }, [adminProfile, dispatch, profileError, profileLoading]);

  // ======================================
  // ENABLE EDIT MODE
  // ======================================

  const handleEdit = () => {
    setDraftData({ ...profile });
    setIsEditing(true);
    setSuccess("");
    setError("");
    dispatch(clearProfileError());
  };

  // ======================================
  // HANDLE INPUT CHANGES
  // ======================================

  const handleChange = (e) => {
    const { name, value } = e.target;

    setDraftData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
    setSuccess("");
    dispatch(clearProfileError());
  };

  // ======================================
  // UPLOAD PROFILE PHOTO
  // ======================================

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!isEditing) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setError(
        "Please select a JPG, PNG or WEBP image."
      );

      e.target.value = "";

      return;
    }

    if (file.size > 1024 * 1024) {
      setError(
        "Profile photo must be less than 1 MB."
      );

      e.target.value = "";

      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      setDraftData((previous) => ({
        ...previous,
        photo: reader.result,
      }));

      setError("");
    };

    reader.onerror = () => {
      setError(
        "Unable to read the selected image."
      );
    };

    reader.readAsDataURL(file);

    e.target.value = "";
  };

  // ======================================
  // REMOVE PROFILE PHOTO
  // ======================================

  const handleRemovePhoto = () => {
    setDraftData((previous) => ({
      ...previous,
      photo: "",
    }));
  };

  // ======================================
  // CANCEL EDITING
  // ======================================

  const handleCancel = () => {
    setIsEditing(false);
    setError("");
    setSuccess("");
    dispatch(clearProfileError());
  };

  // ======================================
  // SAVE PROFILE
  // ======================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!isEditing || profileSaving || profileLoading) return;

    if (!formData.name.trim()) {
      setError("Please enter your full name.");
      return;
    }

    if (!formData.email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    const emailPattern =
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (
      !emailPattern.test(formData.email.trim())
    ) {
      setError(
        "Please enter a valid email address."
      );

      return;
    }

    const phone = formData.phone.trim();

    if (
      phone &&
      !/^\+?[0-9]{10,15}$/.test(phone)
    ) {
      setError(
        "Please enter a valid phone number."
      );

      return;
    }

    const updatedProfile = {
      email: formData.email.trim(),
      fullName: formData.name.trim(),
      phone: phone || null,
      designation:
        formData.designation.trim() || null,
      address: formData.address.trim() || null,
      gender: formData.gender || null,
      photo: formData.photo || null,
    };

    try {
      await dispatch(saveAdminProfile(updatedProfile)).unwrap();

      setIsEditing(false);

      setError("");

      setSuccess(
        "Profile updated successfully!"
      );

    } catch (requestError) {
      setError(requestError || "Unable to save profile.");
    }
  };

  return (
    <div className="ws-admin-profile">

      {/* SUCCESS MESSAGE */}

      {success && (

        <div
          className="ws-ap-success"
          role="status"
        >

          <CircleCheck size={20} />

          <span>{success}</span>

          <button
            type="button"
            aria-label="Dismiss message"
            onClick={() => setSuccess("")}
          >
            <X size={18} />
          </button>

        </div>

      )}

      {/* ERROR MESSAGE */}

      {(error || profileError) && (

        <div
          className="ws-ap-error"
          role="alert"
        >

          <AlertCircle size={20} />

          <span>{error || profileError}</span>

          <button
            type="button"
            aria-label="Dismiss error"
            onClick={() => {
              setError("");
              dispatch(clearProfileError());
            }}
          >
            <X size={18} />
          </button>

        </div>

      )}

      {/* PROFILE BANNER */}

      {profileLoading && (
        <p role="status">Loading administrator profile...</p>
      )}

      <div className="ws-ap-banner">

        {/* PROFILE PHOTO */}

        <div className="ws-ap-avatar">

          {formData.photo ? (

            <img
              src={formData.photo}
              alt="Admin profile"
            />

          ) : (

            <UserRound size={46} />

          )}

        </div>

        {/* PROFILE INFORMATION */}

        <div className="ws-ap-banner-info">

          <h2>
            {profile.name}
          </h2>

          <p>
            {profile.designation ||
              "System Administrator"}
          </p>

          <span className="ws-ap-role-badge">
            Administrator
          </span>

          {/* PHOTO ACTIONS */}

          {isEditing && (

            <div className="ws-ap-photo-actions">

              <input
                type="file"
                ref={fileInputRef}
                accept="image/jpeg,image/png,image/webp"
                onChange={handlePhotoUpload}
                hidden
              />

              <button
                type="button"
                className="ws-ap-upload"
                disabled={profileSaving || profileLoading}
                onClick={() =>
                  fileInputRef.current?.click()
                }
              >

                <Camera size={17} />

                Upload Photo

              </button>

              {formData.photo && (

                <button
                  type="button"
                  className="ws-ap-remove"
                  onClick={handleRemovePhoto}
                  disabled={profileSaving || profileLoading}
                >

                  <Trash2 size={17} />

                  Remove

                </button>

              )}

              <small>
                JPG, PNG or WEBP. Maximum 1 MB.
              </small>

            </div>

          )}

        </div>

      </div>

      {/* PERSONAL INFORMATION HEADER */}

      <div className="ws-ap-section-heading">

        <div>

          <h3>Personal Information</h3>

          <p>
            View and update your profile details
          </p>

        </div>

        {!isEditing && (

          <button
            type="button"
            className="ws-ap-primary-btn"
            onClick={handleEdit}
            disabled={profileLoading || profileSaving || !adminProfile}
          >

            <Pencil size={17} />

            Edit Profile

          </button>

        )}

      </div>

      {/* PROFILE FORM */}

      <form
        className="ws-ap-form"
        onSubmit={handleSubmit}
      >

        <div className="ws-ap-grid">

          {/* FULL NAME */}

          <label>

            Full Name *

            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Enter full name"
              disabled={!isEditing || profileSaving || profileLoading}
              maxLength={100}
              required
            />

          </label>

          {/* EMAIL */}

          <label>

            Contact Email *

            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="Enter email address"
              disabled={!isEditing || profileSaving || profileLoading}
              required
            />

          </label>

          {/* PHONE NUMBER */}

          <label>

            Phone Number

            <input
              type="tel"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              placeholder="Enter phone number"
              disabled={!isEditing || profileSaving || profileLoading}
              maxLength={16}
            />

          </label>

          {/* ROLE */}

          <label>

            Role

            <input
              type="text"
              value="Admin"
              disabled
              readOnly
            />

          </label>

          {/* DESIGNATION */}

          <label>

            Designation

            <input
              type="text"
              name="designation"
              value={formData.designation}
              onChange={handleChange}
              placeholder="Enter designation"
              disabled={!isEditing || profileSaving || profileLoading}
              maxLength={100}
            />

          </label>

          {/* GENDER */}

          <label>

            Gender

            <select
              name="gender"
              value={formData.gender}
              onChange={handleChange}
              disabled={!isEditing || profileSaving || profileLoading}
            >

              <option value="">
                Not specified
              </option>

              <option value="Male">
                Male
              </option>

              <option value="Female">
                Female
              </option>

              <option value="Other">
                Other
              </option>

            </select>

          </label>

          {/* ADDRESS */}

          <label className="ws-ap-full-width">

            Address

            <textarea
              name="address"
              value={formData.address}
              onChange={handleChange}
              placeholder="Enter your address"
              rows={4}
              disabled={!isEditing || profileSaving || profileLoading}
              maxLength={500}
            />

          </label>

        </div>

        {/* FORM FOOTER */}

        {isEditing && (

          <div className="ws-ap-footer">

            <button
              type="button"
              className="ws-ap-cancel-btn"
              onClick={handleCancel}
              disabled={profileSaving || profileLoading}
            >

              <X size={17} />

              Cancel

            </button>

            <button
              type="submit"
              className="ws-ap-primary-btn"
              disabled={profileSaving || profileLoading}
            >

              <Save size={17} />

              {profileSaving ? "Saving..." : "Save Changes"}

            </button>

          </div>

        )}

      </form>

    </div>
  );
}

export default AdminProfile;