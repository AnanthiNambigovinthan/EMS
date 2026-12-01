
import { useState } from "react";
import "./Profile.css";

function readStorage(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch (error) {
    console.error(`Unable to read ${key}:`, error);
    return fallback;
  }
}

function Profile() {
  const loggedInUser = readStorage("loggedInUser", null);
  const employees = readStorage("ws_employees", []);
  const users = readStorage("ws_users", []);

  const employee = employees.find(
    (item) =>
      String(item.id) === String(loggedInUser?.employeeId)
  );

  const storageKey = `employee_profile_${loggedInUser?.employeeId}`;
  const savedPersonalDetails = readStorage(storageKey, {});

  const initialProfile = {
    name: employee?.name || loggedInUser?.name || "",
    email: employee?.email || loggedInUser?.email || "",
    employeeId: employee?.id || loggedInUser?.employeeId || "",
    phone: employee?.phone || "",
    department: employee?.department || "",
    designation: employee?.designation || "",
    joiningDate: employee?.joiningDate || "",
    employmentType: employee?.employmentType || "",
    status: employee?.status || loggedInUser?.status || "",
    dateOfBirth: savedPersonalDetails.dateOfBirth || "",
    gender: savedPersonalDetails.gender || "",
    address: savedPersonalDetails.address || "",
  };

  const [profile, setProfile] = useState(initialProfile);
  const [isEditing, setIsEditing] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setProfile((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSave = (e) => {
    e.preventDefault();

    const updatedName = profile.name.trim();
    const updatedEmail = profile.email.trim().toLowerCase();
    const updatedPhone = profile.phone.trim();
    const employeeId = String(loggedInUser.employeeId);

    if (!updatedName || !updatedEmail) {
      alert("Name and email are required.");
      return;
    }

    // Check whether another account already uses this email
    const emailAlreadyUsed = users.some(
      (user) =>
        String(user.employeeId) !== employeeId &&
        user.email?.toLowerCase() === updatedEmail
    );

    if (emailAlreadyUsed) {
      alert("This email address is already used by another account.");
      return;
    }

    // Update Admin's employee records
    const updatedEmployees = employees.map((item) =>
      String(item.id) === employeeId
        ? {
            ...item,
            name: updatedName,
            email: updatedEmail,
            phone: updatedPhone,
          }
        : item
    );

    // Update the employee's login account
    const updatedUsers = users.map((user) =>
      String(user.employeeId) === employeeId
        ? {
            ...user,
            name: updatedName,
            email: updatedEmail,
          }
        : user
    );

    // Save employee personal information
    const personalDetails = {
      dateOfBirth: profile.dateOfBirth,
      gender: profile.gender,
      address: profile.address,
    };

    // Update the currently logged-in user information
    const updatedLoggedInUser = {
      ...loggedInUser,
      name: updatedName,
      email: updatedEmail,
    };

    try {
      localStorage.setItem(
        "ws_employees",
        JSON.stringify(updatedEmployees)
      );

      localStorage.setItem(
        "ws_users",
        JSON.stringify(updatedUsers)
      );

      localStorage.setItem(
        storageKey,
        JSON.stringify(personalDetails)
      );

      localStorage.setItem(
        "loggedInUser",
        JSON.stringify(updatedLoggedInUser)
      );

      setProfile((prev) => ({
        ...prev,
        name: updatedName,
        email: updatedEmail,
        phone: updatedPhone,
      }));

      setIsEditing(false);
      alert("Your profile has been updated successfully!");
    } catch (error) {
      console.error("Unable to update profile:", error);
      alert("Unable to save your profile. Please try again.");
    }
  };

  const handleCancel = () => {
    setProfile(initialProfile);
    setIsEditing(false);
  };

  if (!loggedInUser || loggedInUser.role !== "employee") {
    return (
      <div className="profile-page">
        <h2>Please log in as an employee.</h2>
      </div>
    );
  }

  if (!employee) {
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
            your profile details.
          </p>
        </div>

        {!isEditing && (
          <button
            type="button"
            className="profile-edit-btn"
            onClick={() => setIsEditing(true)}
          >
            ✎ Edit Profile
          </button>
        )}
      </div>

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
                onChange={handleChange}
                disabled={!isEditing}
                required
              />
            </div>

            <div className="profile-field">
              <label>Date of Birth</label>
              <input
                type="date"
                name="dateOfBirth"
                value={profile.dateOfBirth}
                onChange={handleChange}
                disabled={!isEditing}
              />
            </div>

            <div className="profile-field">
              <label>Gender</label>
              <select
                name="gender"
                value={profile.gender}
                onChange={handleChange}
                disabled={!isEditing}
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
                onChange={handleChange}
                disabled={!isEditing}
                required
              />
            </div>

            <div className="profile-field">
              <label>Phone Number</label>
              <input
                type="tel"
                name="phone"
                value={profile.phone}
                onChange={handleChange}
                disabled={!isEditing}
              />
            </div>

            <div className="profile-field full-width">
              <label>Address</label>
              <textarea
                name="address"
                value={profile.address}
                onChange={handleChange}
                disabled={!isEditing}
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
            >
              Cancel
            </button>

            <button
              type="submit"
              className="profile-save-btn"
            >
              Save Changes
            </button>

          </div>
        )}

      </form>
    </div>
  );
}

export default Profile;
