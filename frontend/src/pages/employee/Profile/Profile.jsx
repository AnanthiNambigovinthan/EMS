
import { useEffect, useState } from "react";
import "./Profile.css";

const API_BASE_URL = "http://127.0.0.1:8000";

const getErrorMessage = (data) => {
  if (typeof data.detail === "string") {
    return data.detail;
  }

  if (Array.isArray(data.detail)) {
    return data.detail.map((item) => item.msg).join(", ");
  }

  return "Something went wrong. Please try again.";
};

const formatProfile = (data) => ({
  name: data.full_name || "",
  email: data.email || "",
  employeeId: data.employee_id || "",
  phone: data.phone || "",
  department: data.department_name || "",
  designation: data.designation || "",
  joiningDate: data.joining_date || "",
  employmentType: data.employment_type || "",
  status: data.is_active ? "Active" : "Inactive",
  dateOfBirth: data.date_of_birth || "",
  gender: data.gender || "",
  address: data.address || "",
});

function Profile() {
  const [loggedInUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("loggedInUser"));
    } catch {
      return null;
    }
  });

  const [profile, setProfile] = useState(null);
  const [originalProfile, setOriginalProfile] = useState(null);

  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Fetch logged-in employee profile
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const token = localStorage.getItem("access_token");

        if (!token) {
          throw new Error("Login session expired. Please login again.");
        }

        const response = await fetch(
          `${API_BASE_URL}/employee/profile/`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(getErrorMessage(data));
        }

        const formattedProfile = formatProfile(data);

        setProfile(formattedProfile);
        setOriginalProfile(formattedProfile);
        setError("");
      } catch (err) {
        setError(err.message || "Unable to load your profile.");
      } finally {
        setLoading(false);
      }
    };

    if (loggedInUser?.role === "employee") {
      fetchProfile();
    } else {
      setLoading(false);
    }
  }, [loggedInUser]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setProfile((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Save personal details through FastAPI
  const handleSave = async (e) => {
    e.preventDefault();

    if (!profile) return;

    const updatedPhone = profile.phone.trim();

    if (updatedPhone && !/^[0-9]{10}$/.test(updatedPhone)) {
      setError("Please enter a valid 10-digit phone number.");
      return;
    }

    const token = localStorage.getItem("access_token");

    if (!token) {
      setError("Login session expired. Please login again.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccessMessage("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/employee/profile/`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            full_name: profile.name,
            phone: updatedPhone || null,
            date_of_birth: profile.dateOfBirth || null,
            gender: profile.gender || null,
            address: profile.address.trim() || null,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(getErrorMessage(data));
      }

      const formattedProfile = formatProfile(data);

      setProfile(formattedProfile);
      setOriginalProfile(formattedProfile);
      setIsEditing(false);
      setSuccessMessage("Your profile has been updated successfully!");
    } catch (err) {
      setError(err.message || "Unable to update your profile.");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setProfile(originalProfile);
    setIsEditing(false);
    setError("");
    setSuccessMessage("");
  };

  if (!loggedInUser || loggedInUser.role !== "employee") {
    return (
      <div className="profile-page">
        <h2>Please log in as an employee.</h2>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="profile-page">
        <p>Loading your profile...</p>
      </div>
    );
  }

  if (error && !profile) {
    return (
      <div className="profile-page">
        <div className="alert alert-danger">
          {error}
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="profile-page">
        <h2>Employee details not found.</h2>
        <p>Please contact your Admin.</p>
      </div>
    );
  }

  const fullName = profile.name || "Employee";

  return (
    <div className="profile-page">

      {/* Page Header */}
      <div className="profile-page-header">
        <div>
          <h1>My Profile</h1>
          <p>
            View your employee information and manage
            your personal details.
          </p>
        </div>

        {!isEditing && (
          <button
            type="button"
            className="profile-edit-btn"
            onClick={() => {
              setIsEditing(true);
              setError("");
              setSuccessMessage("");
            }}
          >
            ✎ Edit Profile
          </button>
        )}
      </div>

      {/* Error Message */}
      {error && (
        <div className="alert alert-danger">
          {error}
        </div>
      )}

      {/* Success Message */}
      {successMessage && (
        <div className="alert alert-success">
          {successMessage}
        </div>
      )}

      {/* Profile Banner */}
      <div className="profile-banner">
        <div className="profile-avatar">
          {fullName.charAt(0).toUpperCase()}
        </div>

        <div className="profile-banner-info">
          <h2>{fullName}</h2>
          <p>{profile.designation}</p>
          <span>Employee ID: {profile.employeeId}</span>
        </div>

        <div className="profile-active-status">
          <span></span>
          {profile.status || "Employee"}
        </div>
      </div>

      <form onSubmit={handleSave}>

        {/* Personal Information */}
        <section className="profile-section">
          <div className="profile-section-heading">
            <div>
              <h3>Personal Information</h3>
              <p>Your personal details</p>
            </div>
          </div>

          <div className="profile-form-grid">

            <div className="profile-field">
              <label>Full Name</label>
              <input
                type="text"
                name="name"
                value={profile.name}
                disabled
              />
            </div>

            <div className="profile-field">
              <label>Date of Birth</label>
              <input
                type="date"
                name="dateOfBirth"
                value={profile.dateOfBirth}
                onChange={handleChange}
                disabled={!isEditing || saving}
              />
            </div>

            <div className="profile-field">
              <label>Gender</label>
              <select
                name="gender"
                value={profile.gender}
                onChange={handleChange}
                disabled={!isEditing || saving}
              >
                <option value="">Select Gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
                <option value="Prefer not to say">
                  Prefer not to say
                </option>
              </select>
            </div>

          </div>
        </section>

        {/* Contact Information */}
        <section className="profile-section">
          <div className="profile-section-heading">
            <div>
              <h3>Contact Information</h3>
              <p>Your contact details</p>
            </div>
          </div>

          <div className="profile-form-grid">

            <div className="profile-field">
              <label>Email Address</label>
              <input
                type="email"
                name="email"
                value={profile.email}
                disabled
              />
            </div>

            <div className="profile-field">
              <label>Phone Number</label>
              <input
                type="tel"
                name="phone"
                value={profile.phone}
                onChange={handleChange}
                disabled={!isEditing || saving}
                maxLength="10"
                pattern="[0-9]{10}"
                title="Enter a 10-digit phone number"
              />
            </div>

            <div className="profile-field full-width">
              <label>Address</label>
              <textarea
                name="address"
                value={profile.address}
                onChange={handleChange}
                disabled={!isEditing || saving}
                rows="3"
              />
            </div>

          </div>
        </section>

        {/* Employment Information */}
        <section className="profile-section">
          <div className="profile-section-heading">
            <div>
              <h3>Employment Information</h3>
              <p>These official details are managed by Admin.</p>
            </div>
          </div>

          <div className="profile-form-grid">

            <div className="profile-field">
              <label>Employee ID</label>
              <input value={profile.employeeId} disabled />
            </div>

            <div className="profile-field">
              <label>Department</label>
              <input value={profile.department} disabled />
            </div>

            <div className="profile-field">
              <label>Designation</label>
              <input value={profile.designation} disabled />
            </div>

            <div className="profile-field">
              <label>Joining Date</label>
              <input value={profile.joiningDate} disabled />
            </div>

            <div className="profile-field">
              <label>Employment Type</label>
              <input value={profile.employmentType} disabled />
            </div>

            <div className="profile-field">
              <label>Status</label>
              <input value={profile.status} disabled />
            </div>

          </div>
        </section>

        {/* Action Buttons */}
        {isEditing && (
          <div className="profile-actions">

            <button
              type="button"
              className="profile-cancel-btn"
              onClick={handleCancel}
              disabled={saving}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="profile-save-btn"
              disabled={saving}
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>

          </div>
        )}

      </form>
    </div>
  );
}

export default Profile;

