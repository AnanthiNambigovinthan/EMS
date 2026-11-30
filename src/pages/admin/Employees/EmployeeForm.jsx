import { Eye, EyeOff } from "lucide-react";

import {
  getUsers,
  isLoginAvailable,
} from "../../../data/authStorage";
import { useState, useEffect, useRef } from "react";

import {
  UserPlus,
  Pencil,
  X,
  Check,
} from "lucide-react";

import initialDepartments from "../Departments/DepartmentData";
import "./EmployeeForm.css";

function loadDepartments() {
  const saved = localStorage.getItem("ws_departments");
  if (saved === null) return initialDepartments;
  const parsed = JSON.parse(saved);
  if (!Array.isArray(parsed)) throw new Error("Invalid department records");
  return parsed;
}

function EmployeeForm({
  onClose,
  onSave,
  employeeId,
  employees,
  editingEmployee = null,
}) {

  const dialogRef = useRef(null);

  const [departments, setDepartments] = useState(() => {
    try {
      return loadDepartments();
    } catch (error) {
      console.error("Unable to load departments:", error);
      return [];
    }
  });

  useEffect(() => {
    const refreshDepartments = (event) => {
      if (event.key !== "ws_departments" && event.key !== null) return;
      try {
        setDepartments(loadDepartments());
      } catch (error) {
        console.error(error);
        setDepartments([]);
      }
    };
    window.addEventListener("storage", refreshDepartments);
    return () => window.removeEventListener("storage", refreshDepartments);
  }, []);

  const isEditing = Boolean(editingEmployee);

  // Initialize Form Data

  const [formData, setFormData] = useState(() =>
  editingEmployee
    ? {
        ...editingEmployee,
        username: editingEmployee.username || "",
        password: "",
        confirmPassword: "",
      }
    : {
        id: employeeId,
        name: "",
        email: "",
        phone: "",
        department: "",
        designation: "",
        joiningDate: "",
        employmentType: "Full Time",
        status: "Active",
        username: "",
        password: "",
        confirmPassword: "",
      }
);
const [showPassword, setShowPassword] = useState(false);

const [showConfirmPassword, setShowConfirmPassword] =
  useState(false);

const hasAccount = getUsers().some(
  (user) => user.employeeId === employeeId
);
  const [errors, setErrors] = useState({});

  // Open Modal

  useEffect(() => {
    if (dialogRef.current && !dialogRef.current.open) {
      dialogRef.current.showModal();
    }
  }, []);

  // Handle Input Changes

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    setErrors((prev) => ({
      ...prev,
      [name]: "",
    }));
  };

  // Form Validation

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = "Employee name is required";
    }

    if (!formData.email.trim()) {
      newErrors.email = "Email address is required";
    } else if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        formData.email.trim()
      )
    ) {
      newErrors.email = "Enter a valid email address";
    } else if (
      employees.some(
        (employee) =>
          employee.id !== formData.id &&
          employee.email.toLowerCase() ===
            formData.email.trim().toLowerCase()
      )
    ) {
      newErrors.email = "Email address already exists";
    }

    if (!formData.phone.trim()) {
      newErrors.phone = "Phone number is required";
    } else if (!/^\d{10}$/.test(formData.phone.trim())) {
      newErrors.phone = "Enter a valid 10-digit phone number";
    }

    if (!formData.department) {
      newErrors.department = "Select a department";
    } else {
      try {
        const latestDepartments = loadDepartments();
        setDepartments(latestDepartments);
        if (!latestDepartments.some((department) => department.name === formData.department)) {
          newErrors.department = "Select an existing department";
        }
      } catch (error) {
        console.error(error);
        newErrors.department = "Unable to load departments";
      }
    }

    if (!formData.designation.trim()) {
      newErrors.designation = "Designation is required";
    }

    if (!formData.joiningDate) {
      newErrors.joiningDate = "Joining date is required";
    }

    if (!formData.employmentType) {
      newErrors.employmentType = "Select employment type";
    }
    // Username validation

if (!formData.username.trim()) {
  newErrors.username = "Username is required";
} else if (
  !/^[a-zA-Z0-9_]{4,20}$/.test(
    formData.username.trim()
  )
) {
  newErrors.username =
    "Use 4-20 letters, numbers or underscores";
} else if (
  !isLoginAvailable(
    formData.username,
    formData.email,
    formData.id
  )
) {
  newErrors.username =
    "Username or email is already registered";
}

// Password validation

if (!hasAccount || formData.password) {
  if (!formData.password) {
    newErrors.password = "Password is required";
  } else if (formData.password.length < 8) {
    newErrors.password =
      "Password must contain at least 8 characters";
  }
}

// Confirm password validation

if (
  formData.password !== formData.confirmPassword
) {
  newErrors.confirmPassword =
    "Passwords do not match";
}
    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  // Save or Update Employee
const handleSubmit = (e) => {
  e.preventDefault();

  if (!validateForm()) {
    return;
  }

  onSave({
    ...formData,
    name: formData.name.trim(),
    email: formData.email.trim().toLowerCase(),
    phone: formData.phone.trim(),
    designation: formData.designation.trim(),
    username: formData.username.trim().toLowerCase(),
  });
};

  return (
    <dialog
      ref={dialogRef}
      className="ws-employee-modal"
      aria-labelledby="employee-form-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >

      {/* Modal Header */}

      <div className="ws-employee-modal-header">

        <div className="ws-modal-title">

          <div className="ws-modal-icon">
            {isEditing ? (
              <Pencil size={25} />
            ) : (
              <UserPlus size={25} />
            )}
          </div>

          <div>
            <h2 id="employee-form-title">
              {isEditing
                ? "Edit Employee"
                : "Add New Employee"}
            </h2>
            
            <p>
              {isEditing
                ? "Update employee information"
                : "Enter the employee information below"}
            </p>
          </div>

        </div>

        <button
          type="button"
          className="ws-modal-close"
          onClick={onClose}
          aria-label="Close employee form"
        >
          <X size={22} />
        </button>

      </div>

      <form onSubmit={handleSubmit} noValidate>

        <div className="ws-employee-modal-body">

          <h3 className="ws-form-section-title">
            Personal Information
          </h3>

          <div className="ws-form-grid">

            {/* Employee ID */}

            <div className="ws-form-group">
              <label htmlFor="employee-id">
                Employee ID
              </label>

              <input
                id="employee-id"
                type="text"
                value={formData.id}
                readOnly
              />
            </div>

            {/* Full Name */}

            <div className="ws-form-group">
              <label htmlFor="employee-name">
                Full Name <span>*</span>
              </label>

              <input
                id="employee-name"
                type="text"
                name="name"
                placeholder="Enter full name"
                value={formData.name}
                onChange={handleChange}
                className={
                  errors.name ? "ws-input-error" : ""
                }
                required
              />

              {errors.name && (
                <small>{errors.name}</small>
              )}
            </div>

            {/* Email */}

            <div className="ws-form-group">
              <label htmlFor="employee-email">
                Email Address <span>*</span>
              </label>

              <input
                id="employee-email"
                type="email"
                name="email"
                placeholder="Enter email address"
                value={formData.email}
                onChange={handleChange}
                className={
                  errors.email ? "ws-input-error" : ""
                }
                required
              />

              {errors.email && (
                <small>{errors.email}</small>
              )}
            </div>

            {/* Phone */}

            <div className="ws-form-group">
              <label htmlFor="employee-phone">
                Phone Number <span>*</span>
              </label>

              <input
                id="employee-phone"
                type="tel"
                name="phone"
                placeholder="Enter phone number"
                maxLength={10}
                inputMode="numeric"
                value={formData.phone}
                onChange={handleChange}
                className={
                  errors.phone ? "ws-input-error" : ""
                }
                required
              />

              {errors.phone && (
                <small>{errors.phone}</small>
              )}
            </div>

          </div>

          <h3 className="ws-form-section-title">
            Employment Information
          </h3>

          <div className="ws-form-grid">

            {/* Department */}

            <div className="ws-form-group">
              <label htmlFor="employee-department">
                Department <span>*</span>
              </label>

              <select
                id="employee-department"
                name="department"
                value={formData.department}
                onChange={handleChange}
                className={
                  errors.department ? "ws-input-error" : ""
                }
                required
              >
                <option value="">Select Department</option>
                {departments.map((department) => (
                  <option key={department.id} value={department.name}>
                    {department.name}
                  </option>
                ))}
              </select>

              {departments.length === 0 && (
                <small>No departments available. Add a department first.</small>
              )}

              {errors.department && (
                <small>{errors.department}</small>
              )}
            </div>

            {/* Designation */}

            <div className="ws-form-group">
              <label htmlFor="employee-designation">
                Designation <span>*</span>
              </label>

              <input
                id="employee-designation"
                type="text"
                name="designation"
                placeholder="Enter designation"
                value={formData.designation}
                onChange={handleChange}
                className={
                  errors.designation ? "ws-input-error" : ""
                }
                required
              />

              {errors.designation && (
                <small>{errors.designation}</small>
              )}
            </div>

            {/* Joining Date */}

            <div className="ws-form-group">
              <label htmlFor="employee-joining-date">
                Joining Date <span>*</span>
              </label>

              <input
                id="employee-joining-date"
                type="date"
                name="joiningDate"
                value={formData.joiningDate}
                onChange={handleChange}
                className={
                  errors.joiningDate ? "ws-input-error" : ""
                }
                required
              />

              {errors.joiningDate && (
                <small>{errors.joiningDate}</small>
              )}
            </div>

            {/* Employment Type */}

            <div className="ws-form-group">
              <label htmlFor="employee-type">
                Employment Type <span>*</span>
              </label>

              <select
                id="employee-type"
                name="employmentType"
                value={formData.employmentType}
                onChange={handleChange}
                required
              >
                <option value="Full Time">Full Time</option>
                <option value="Part Time">Part Time</option>
                <option value="Contract">Contract</option>
                <option value="Intern">Intern</option>
              </select>

              {errors.employmentType && (
                <small>{errors.employmentType}</small>
              )}
            </div>

            {/* Status */}

            <div className="ws-form-group">
              <label htmlFor="employee-status">
                Status
              </label>

              <select
                id="employee-status"
                name="status"
                value={formData.status}
                onChange={handleChange}
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>

          </div>


          {/* LOGIN CREDENTIALS */}

          <h3 className="ws-form-section-title">
            Login Credentials
          </h3>

          {hasAccount && (
            <p className="ws-password-note">
              Leave password fields empty to keep the
              existing password.
            </p>
          )}

          <div className="ws-form-grid">

            {/* Username */}

            <div className="ws-form-group">

              <label htmlFor="employee-username">
                Username <span>*</span>
              </label>

              <input
                id="employee-username"
                type="text"
                name="username"
                placeholder="Enter username"
                value={formData.username}
                onChange={handleChange}
                className={
                  errors.username ? "ws-input-error" : ""
                }
                autoComplete="off"
                required
              />

              {errors.username && (
                <small>{errors.username}</small>
              )}

            </div>

            {/* Password */}

            <div className="ws-form-group">

              <label htmlFor="employee-password">
                Password {!hasAccount && <span>*</span>}
              </label>

              <div className="ws-password-wrapper">

                <input
                  id="employee-password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="Enter password"
                  value={formData.password}
                  onChange={handleChange}
                  className={
                    errors.password ? "ws-input-error" : ""
                  }
                  autoComplete="new-password"
                  required={!hasAccount}
                />

                <button
                  type="button"
                  className="ws-password-toggle"
                  aria-label={
                    showPassword ? "Hide password" : "Show password"
                  }
                  onClick={() =>
                    setShowPassword(!showPassword)
                  }
                >
                  {showPassword
                    ? <EyeOff size={18} />
                    : <Eye size={18} />}
                </button>

              </div>

              {errors.password && (
                <small>{errors.password}</small>
              )}

            </div>

            {/* Confirm Password */}

            <div className="ws-form-group">

              <label htmlFor="employee-confirm-password">
                Confirm Password {!hasAccount && <span>*</span>}
              </label>

              <div className="ws-password-wrapper">

                <input
                  id="employee-confirm-password"
                  type={
                    showConfirmPassword ? "text" : "password"
                  }
                  name="confirmPassword"
                  placeholder="Confirm password"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  className={
                    errors.confirmPassword
                      ? "ws-input-error"
                      : ""
                  }
                  autoComplete="new-password"
                  required={!hasAccount}
                />

                <button
                  type="button"
                  className="ws-password-toggle"
                  aria-label={
                    showConfirmPassword
                      ? "Hide confirm password"
                      : "Show confirm password"
                  }
                  onClick={() =>
                    setShowConfirmPassword(!showConfirmPassword)
                  }
                >
                  {showConfirmPassword
                    ? <EyeOff size={18} />
                    : <Eye size={18} />}
                </button>

              </div>

              {errors.confirmPassword && (
                <small>{errors.confirmPassword}</small>
              )}

            </div>

            {/* Role */}

            <div className="ws-form-group">

              <label>Role</label>

              <input
                type="text"
                value="Employee"
                readOnly
              />

            </div>

          </div>

        </div>

        {/* Modal Footer */}

        <div className="ws-employee-modal-footer">

          <button
            type="button"
            className="ws-form-cancel"
            onClick={onClose}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="ws-form-save"
          >
            <Check size={18} />

            {isEditing
              ? "Update Employee"
              : "Save Employee"}
          </button>

        </div>

      </form>

    </dialog>
  );
}

export default EmployeeForm;
