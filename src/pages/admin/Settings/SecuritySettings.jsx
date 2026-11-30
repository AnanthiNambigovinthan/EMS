import { useState } from "react";

import {
  ShieldCheck,
  LockKeyhole,
  Eye,
  EyeOff,
  CircleCheck,
  Circle,
  AlertCircle,
  Save,
  X,
  KeyRound,
  Info,
} from "lucide-react";

import {
  changeAdminPassword,
} from "../../../data/authStorage";

import "./SecuritySettings.css";

// ======================================
// INITIAL FORM DATA
// ======================================

const initialForm = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

// ======================================
// MAIN COMPONENT
// ======================================

function SecuritySettings() {
  const [formData, setFormData] =
    useState({ ...initialForm });

  const [showPassword, setShowPassword] =
    useState({
      currentPassword: false,
      newPassword: false,
      confirmPassword: false,
    });

  const [success, setSuccess] =
    useState("");

  const [error, setError] =
    useState("");

  // ======================================
  // PASSWORD REQUIREMENTS
  // ======================================

  const password = formData.newPassword;

  const requirements = [
    {
      label: "Minimum 8 characters",
      valid: password.length >= 8,
    },
    {
      label: "At least one uppercase letter",
      valid: /[A-Z]/.test(password),
    },
    {
      label: "At least one lowercase letter",
      valid: /[a-z]/.test(password),
    },
    {
      label: "At least one number",
      valid: /[0-9]/.test(password),
    },
    {
      label: "At least one special character",
      valid: /[^A-Za-z0-9\s]/.test(password),
    },
    {
      label: "No spaces",
      valid:
        password.length > 0 &&
        !/\s/.test(password),
    },
  ];

  const validCount = requirements.filter(
    (item) => item.valid
  ).length;

  const allRequirementsMet =
    requirements.every(
      (item) => item.valid
    );

  const passwordsMatch =
    formData.confirmPassword !== "" &&
    formData.newPassword ===
      formData.confirmPassword;

  // ======================================
  // PASSWORD STRENGTH
  // ======================================

  const strengthPercentage =
    (validCount / requirements.length) * 100;

  let strengthLabel = "Weak";

  let strengthClass = "weak";

  if (validCount >= 6) {
    strengthLabel = "Strong";
    strengthClass = "strong";
  } else if (validCount >= 4) {
    strengthLabel = "Medium";
    strengthClass = "medium";
  }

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
  // SHOW OR HIDE PASSWORD
  // ======================================

  const togglePassword = (field) => {
    setShowPassword((previous) => ({
      ...previous,
      [field]: !previous[field],
    }));
  };

  // ======================================
  // RESET FORM
  // ======================================

  const resetForm = () => {
    setFormData({ ...initialForm });

    setShowPassword({
      currentPassword: false,
      newPassword: false,
      confirmPassword: false,
    });
  };

  // ======================================
  // CANCEL
  // ======================================

  const handleCancel = () => {
    resetForm();

    setError("");

    setSuccess("");
  };

  // ======================================
  // UPDATE PASSWORD
  // ======================================

  const handleSubmit = (e) => {
    e.preventDefault();

    setError("");

    setSuccess("");

    const {
      currentPassword,
      newPassword,
      confirmPassword,
    } = formData;

    // Check empty fields
    if (
      !currentPassword ||
      !newPassword ||
      !confirmPassword
    ) {
      setError(
        "Please fill all password fields."
      );

      return;
    }

    // Check password requirements
    if (
      !allRequirementsMet ||
      newPassword.length > 128
    ) {
      setError(
        "Please meet all password requirements."
      );

      return;
    }

    // Check confirm password
    if (newPassword !== confirmPassword) {
      setError(
        "New password and confirm password do not match."
      );

      return;
    }

    // Prevent same password
    if (currentPassword === newPassword) {
      setError(
        "New password must be different from current password."
      );

      return;
    }

    try {
      // Update existing admin credentials
      changeAdminPassword(
        currentPassword,
        newPassword
      );

      resetForm();

      setSuccess(
        "Password updated successfully! Use your new password for your next login."
      );

    } catch (error) {
      setError(
        error.message ||
          "Unable to update password."
      );
    }
  };

  return (
    <div className="ws-security-settings">

      {/* SUCCESS MESSAGE */}

      {success && (

        <div
          className="ws-ss-success"
          role="status"
        >

          <CircleCheck size={21} />

          <span>{success}</span>

          <button
            type="button"
            aria-label="Dismiss success message"
            onClick={() => setSuccess("")}
          >
            <X size={18} />
          </button>

        </div>

      )}

      {/* ERROR MESSAGE */}

      {error && (

        <div
          className="ws-ss-error"
          role="alert"
        >

          <AlertCircle size={21} />

          <span>{error}</span>

          <button
            type="button"
            aria-label="Dismiss error message"
            onClick={() => setError("")}
          >
            <X size={18} />
          </button>

        </div>

      )}

      {/* SECURITY BANNER */}

      <div className="ws-ss-banner">

        <div className="ws-ss-banner-icon">

          <ShieldCheck size={36} />

        </div>

        <div>

          <h2>Account Security</h2>

          <p>
            Manage your administrator password
            and keep your account protected.
          </p>

        </div>

      </div>

      {/* CHANGE PASSWORD HEADING */}

      <div className="ws-ss-heading">

        <div className="ws-ss-heading-icon">

          <KeyRound size={23} />

        </div>

        <div>

          <h3>Change Password</h3>

          <p>
            Enter your current password and
            choose a new password.
          </p>

        </div>

      </div>

      {/* PASSWORD FORM */}

      <form
        className="ws-ss-form"
        onSubmit={handleSubmit}
      >

        <div className="ws-ss-grid">

          {/* CURRENT PASSWORD */}

          <div className="ws-ss-field">

            <label htmlFor="currentPassword">

              Current Password *

            </label>

            <div className="ws-ss-input">

              <LockKeyhole size={19} />

              <input
                id="currentPassword"
                name="currentPassword"
                type={
                  showPassword.currentPassword
                    ? "text"
                    : "password"
                }
                placeholder="Enter current password"
                value={formData.currentPassword}
                onChange={handleChange}
                autoComplete="current-password"
                required
              />

              <button
                type="button"
                aria-label={
                  showPassword.currentPassword
                    ? "Hide current password"
                    : "Show current password"
                }
                onClick={() =>
                  togglePassword(
                    "currentPassword"
                  )
                }
              >

                {showPassword.currentPassword
                  ? <EyeOff size={19} />
                  : <Eye size={19} />
                }

              </button>

            </div>

          </div>

          {/* NEW PASSWORD */}

          <div className="ws-ss-field">

            <label htmlFor="newPassword">

              New Password *

            </label>

            <div className="ws-ss-input">

              <LockKeyhole size={19} />

              <input
                id="newPassword"
                name="newPassword"
                type={
                  showPassword.newPassword
                    ? "text"
                    : "password"
                }
                placeholder="Enter new password"
                value={formData.newPassword}
                onChange={handleChange}
                autoComplete="new-password"
                maxLength={128}
                required
              />

              <button
                type="button"
                aria-label={
                  showPassword.newPassword
                    ? "Hide new password"
                    : "Show new password"
                }
                onClick={() =>
                  togglePassword(
                    "newPassword"
                  )
                }
              >

                {showPassword.newPassword
                  ? <EyeOff size={19} />
                  : <Eye size={19} />
                }

              </button>

            </div>

            {/* PASSWORD STRENGTH */}

            {formData.newPassword && (

              <div className="ws-ss-strength">

                <div className="ws-ss-strength-label">

                  <span>
                    Password Strength
                  </span>

                  <strong
                    className={strengthClass}
                  >
                    {strengthLabel}
                  </strong>

                </div>

                <div className="ws-ss-progress">

                  <div
                    className={`ws-ss-progress-bar ${strengthClass}`}
                    style={{
                      width: `${strengthPercentage}%`,
                    }}
                  />

                </div>

              </div>

            )}

          </div>

          {/* CONFIRM PASSWORD */}

          <div className="ws-ss-field">

            <label htmlFor="confirmPassword">

              Confirm New Password *

            </label>

            <div className="ws-ss-input">

              <LockKeyhole size={19} />

              <input
                id="confirmPassword"
                name="confirmPassword"
                type={
                  showPassword.confirmPassword
                    ? "text"
                    : "password"
                }
                placeholder="Confirm new password"
                value={
                  formData.confirmPassword
                }
                onChange={handleChange}
                autoComplete="new-password"
                maxLength={128}
                required
              />

              <button
                type="button"
                aria-label={
                  showPassword.confirmPassword
                    ? "Hide confirm password"
                    : "Show confirm password"
                }
                onClick={() =>
                  togglePassword(
                    "confirmPassword"
                  )
                }
              >

                {showPassword.confirmPassword
                  ? <EyeOff size={19} />
                  : <Eye size={19} />
                }

              </button>

            </div>

            {/* PASSWORD MATCH STATUS */}

            {formData.confirmPassword && (

              <div
                className={
                  passwordsMatch
                    ? "ws-ss-match"
                    : "ws-ss-mismatch"
                }
              >

                {passwordsMatch
                  ? <CircleCheck size={16} />
                  : <AlertCircle size={16} />
                }

                <span>

                  {passwordsMatch
                    ? "Passwords match"
                    : "Passwords do not match"
                  }

                </span>

              </div>

            )}

          </div>

        </div>

        {/* PASSWORD REQUIREMENTS */}

        <div className="ws-ss-requirements">

          <h4>Password Requirements</h4>

          <p>
            Your new password must contain:
          </p>

          <div className="ws-ss-rules">

            {requirements.map((item) => (

              <div
                key={item.label}
                className={`ws-ss-rule ${
                  item.valid ? "valid" : ""
                }`}
              >

                {item.valid
                  ? <CircleCheck size={18} />
                  : <Circle size={18} />
                }

                <span>
                  {item.label}
                </span>

              </div>

            ))}

          </div>

        </div>

        {/* INFORMATION BOX */}

        <div className="ws-ss-info">

          <Info size={20} />

          <p>
            Changing your password will not
            affect employee accounts. Use your
            new password the next time you log in.
          </p>

        </div>

        {/* FORM FOOTER */}

        <div className="ws-ss-footer">

          <button
            type="button"
            className="ws-ss-cancel"
            onClick={handleCancel}
          >

            <X size={18} />

            Cancel

          </button>

          <button
            type="submit"
            className="ws-ss-primary"
          >

            <Save size={18} />

            Update Password

          </button>

        </div>

      </form>

    </div>
  );
}

export default SecuritySettings;