import { useState } from "react";
import "./Profile.css";

function Profile() {
  const [isEditing, setIsEditing] = useState(false);

  const [profile, setProfile] = useState({
    firstName: "Employee",
    lastName: "User",
    email: "employee@gmail.com",
    phone: "+91 9876543210",
    employeeId: "EMP001",
    designation: "Software Developer",
    department: "Development",
    joiningDate: "01 January 2026",
    manager: "Admin",
    gender: "Male",
    dateOfBirth: "2000-08-15",
    address: "Chennai, Tamil Nadu, India",
  });

  const handleChange = (e) => {
    const { name, value } = e.target;

    setProfile((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSave = (e) => {
    e.preventDefault();
    setIsEditing(false);
    alert("Profile updated successfully!");
  };

  const handleCancel = () => {
  setProfile({
    firstName: "Employee",
    lastName: "User",
    email: "employee@gmail.com",
    phone: "+91 9876543210",
    employeeId: "EMP001",
    designation: "Software Developer",
    department: "Development",
    joiningDate: "01 January 2026",
    manager: "Admin",
    gender: "Male",
    dateOfBirth: "2000-08-15",
    address: "Chennai, Tamil Nadu, India",
  });

  setIsEditing(false);
  };

  const fullName = `${profile.firstName} ${profile.lastName}`;

  return (
    <div className="profile-page">

      {/* Page Header */}
      <div className="profile-page-header">
        <div>
          <h1>My Profile</h1>
          <p>Manage your personal information and employee details.</p>
        </div>

        {!isEditing && (
          <button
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
          {profile.firstName.charAt(0).toUpperCase()}
        </div>

        <div className="profile-banner-info">
          <h2>{fullName}</h2>
          <p>{profile.designation}</p>
          <span>Employee ID: {profile.employeeId}</span>
        </div>

        <div className="profile-active-status">
          <span></span> Active Employee
        </div>
      </div>

      <form onSubmit={handleSave}>

        {/* Personal Information */}
        <section className="profile-section">
          <div className="profile-section-heading">
            <div>
              <h3>Personal Information</h3>
              <p>Your basic personal details</p>
            </div>
          </div>

          <div className="profile-form-grid">
            <div className="profile-field">
              <label>First Name</label>
              <input
                name="firstName"
                value={profile.firstName}
                onChange={handleChange}
                disabled={!isEditing}
                required
              />
            </div>

            <div className="profile-field">
              <label>Last Name</label>
              <input
                name="lastName"
                value={profile.lastName}
                onChange={handleChange}
                disabled={!isEditing}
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
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
                <option value="Prefer not to say">Prefer not to say</option>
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
              <p>Your official company details</p>
            </div>
          </div>

          <div className="profile-form-grid">
            <div className="profile-field">
              <label>Employee ID</label>
              <input
                value={profile.employeeId}
                disabled
              />
            </div>

            <div className="profile-field">
              <label>Designation</label>
              <input
                value={profile.designation}
                disabled
              />
            </div>

            <div className="profile-field">
              <label>Department</label>
              <input
                value={profile.department}
                disabled
              />
            </div>

            <div className="profile-field">
              <label>Joining Date</label>
              <input
                value={profile.joiningDate}
                disabled
              />
            </div>

            <div className="profile-field">
              <label>Reporting Manager</label>
              <input
                value={profile.manager}
                disabled
              />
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
