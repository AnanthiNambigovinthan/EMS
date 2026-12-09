import { useRef, useState } from "react";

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

import "./AdminProfile.css";

// ======================================
// LOCAL STORAGE KEY
// ======================================

const PROFILE_KEY = "ws_admin_profile";

// ======================================
// LOAD ADMIN PROFILE
// ======================================

function loadProfile() {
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

  try {
    const loggedInUser = JSON.parse(
      localStorage.getItem("loggedInUser") || "null"
    );

    if (
      loggedInUser?.role?.toLowerCase() === "admin"
    ) {
      defaultProfile.name =
        loggedInUser.name || "Administrator";

      defaultProfile.email =
        loggedInUser.email || "";
    }

    const savedProfile = JSON.parse(
      localStorage.getItem(PROFILE_KEY) || "null"
    );

    return {
      ...defaultProfile,
      ...savedProfile,
      role: "Admin",
    };

  } catch (error) {
    console.error(
      "Unable to load admin profile:",
      error
    );

    return defaultProfile;
  }
}

// ======================================
// MAIN COMPONENT
// ======================================

function AdminProfile() {
  const fileInputRef = useRef(null);

  const [profile, setProfile] =
    useState(loadProfile);

  const [formData, setFormData] =
    useState(() => ({ ...profile }));

  const [isEditing, setIsEditing] =
    useState(false);

  const [success, setSuccess] =
    useState("");

  const [error, setError] =
    useState("");

  // ======================================
  // ENABLE EDIT MODE
  // ======================================

  const handleEdit = () => {
    setFormData({ ...profile });
    setIsEditing(true);
    setSuccess("");
    setError("");
  };

  // ======================================
  // HANDLE INPUT CHANGES
  // ======================================

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
    setSuccess("");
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
      setFormData((previous) => ({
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
    setFormData((previous) => ({
      ...previous,
      photo: "",
    }));
  };

  // ======================================
  // CANCEL EDITING
  // ======================================

  const handleCancel = () => {
    setFormData({ ...profile });
    setIsEditing(false);
    setError("");
    setSuccess("");
  };

  // ======================================
  // SAVE PROFILE
  // ======================================

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!isEditing) return;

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
      ...formData,
      name: formData.name.trim(),
      email: formData.email.trim(),
      phone,
      designation:
        formData.designation.trim(),
      address: formData.address.trim(),
      role: "Admin",
    };

    try {
      localStorage.setItem(
        PROFILE_KEY,
        JSON.stringify(updatedProfile)
      );

      setProfile(updatedProfile);

      setFormData(updatedProfile);

      setIsEditing(false);

      setError("");

      setSuccess(
        "Profile updated successfully!"
      );

    } catch (error) {
      console.error(
        "Unable to save profile:",
        error
      );

      setError(
        "Unable to save profile. Browser storage may be full."
      );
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

      {error && (

        <div
          className="ws-ap-error"
          role="alert"
        >

          <AlertCircle size={20} />

          <span>{error}</span>

          <button
            type="button"
            aria-label="Dismiss error"
            onClick={() => setError("")}
          >
            <X size={18} />
          </button>

        </div>

      )}

      {/* PROFILE BANNER */}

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
              disabled={!isEditing}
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
              disabled={!isEditing}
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
              disabled={!isEditing}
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
              disabled={!isEditing}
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
              disabled={!isEditing}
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

              <option value="Prefer not to say">
                Prefer not to say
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
              disabled={!isEditing}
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
            >

              <X size={17} />

              Cancel

            </button>

            <button
              type="submit"
              className="ws-ap-primary-btn"
            >

              <Save size={17} />

              Save Changes

            </button>

          </div>

        )}

      </form>

    </div>
  );
}

export default AdminProfile;