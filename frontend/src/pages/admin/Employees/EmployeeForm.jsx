import { useState, useEffect, useRef } from "react";

import {
  Eye,
  EyeOff,
  UserPlus,
  Pencil,
  X,
  Check,
} from "lucide-react";

import {
  getEmployeeDepartmentsAPI,
} from "../../../api/adminEmployeeApi";

import "./EmployeeForm.css";

function EmployeeForm({
  onClose,
  onSave,
  employeeId,
  editingEmployee = null,
}) {
  const dialogRef = useRef(null);
  const submittingRef = useRef(false);

  const isEditing = Boolean(editingEmployee);

  // ========================================
  // STATES
  // ========================================

  const [departments, setDepartments] = useState([]);

  const [departmentLoading, setDepartmentLoading] =
    useState(true);

  const [departmentError, setDepartmentError] =
    useState("");

  const [saving, setSaving] = useState(false);

  const [submitError, setSubmitError] = useState("");

  const [errors, setErrors] = useState({});

  const [showPassword, setShowPassword] =
    useState(false);

  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  // ========================================
  // INITIAL FORM DATA
  // ========================================

  const [formData, setFormData] = useState(() => ({
    dbId: editingEmployee?.dbId ?? null,
    id: editingEmployee?.id ?? employeeId,
    name: editingEmployee?.name ?? "",
    email: editingEmployee?.email ?? "",
    phone: editingEmployee?.phone ?? "",
    departmentId: editingEmployee?.departmentId
      ? String(editingEmployee.departmentId)
      : "",
    designation: editingEmployee?.designation ?? "",
    joiningDate: editingEmployee?.joiningDate ?? "",
    employmentType:
      editingEmployee?.employmentType ?? "Full Time",
    status: editingEmployee?.status ?? "Active",
    dateOfBirth: editingEmployee?.dateOfBirth ?? "",
    gender: editingEmployee?.gender ?? "",
    address: editingEmployee?.address ?? "",
    username: editingEmployee?.username ?? "",
    password: "",
    confirmPassword: "",
  }));

  // ========================================
  // OPEN MODAL
  // ========================================

  useEffect(() => {
    if (dialogRef.current && !dialogRef.current.open) {
      dialogRef.current.showModal();
    }
  }, []);

  // ========================================
  // LOAD DEPARTMENTS FROM MYSQL
  // ========================================

  useEffect(() => {
    let cancelled = false;

    const loadDepartments = async () => {
      try {
        setDepartmentLoading(true);
        setDepartmentError("");

        const data = await getEmployeeDepartmentsAPI();

        if (!cancelled) {
          setDepartments(data);
        }
      } catch (error) {
        if (!cancelled) {
          setDepartmentError(
            error.message || "Unable to load departments"
          );
        }
      } finally {
        if (!cancelled) {
          setDepartmentLoading(false);
        }
      }
    };

    loadDepartments();

    return () => {
      cancelled = true;
    };
  }, []);

  // ========================================
  // HANDLE INPUT CHANGES
  // ========================================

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

    setSubmitError("");
  };

  // ========================================
  // FORM VALIDATION
  // ========================================

  const validateForm = () => {
    const newErrors = {};

    if (!formData.id?.trim()) {
      newErrors.id = "Employee ID is required";
    } else if (formData.id.trim().length > 50) {
      newErrors.id = "Maximum 50 characters allowed";
    }

    if (!formData.name.trim()) {
      newErrors.name = "Employee name is required";
    } else if (formData.name.trim().length > 100) {
      newErrors.name = "Maximum 100 characters allowed";
    }

    if (!formData.email.trim()) {
      newErrors.email = "Email address is required";
    } else if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        formData.email.trim()
      )
    ) {
      newErrors.email = "Enter a valid email address";
    } else if (formData.email.trim().length > 150) {
      newErrors.email = "Maximum 150 characters allowed";
    }

    if (!/^\d{10}$/.test(formData.phone.trim())) {
      newErrors.phone = "Enter a valid 10-digit phone number";
    }

    if (!formData.departmentId) {
      newErrors.departmentId = "Select a department";
    } else if (
      !departments.some(
        (department) =>
          String(department.id) === formData.departmentId
      )
    ) {
      newErrors.departmentId = "Select an active department";
    }

    if (!formData.designation.trim()) {
      newErrors.designation = "Designation is required";
    } else if (formData.designation.trim().length > 100) {
      newErrors.designation =
        "Maximum 100 characters allowed";
    }

    if (!formData.joiningDate) {
      newErrors.joiningDate = "Joining date is required";
    }

    if (!formData.employmentType) {
      newErrors.employmentType =
        "Select employment type";
    }

    if (!formData.username.trim()) {
      newErrors.username = "Username is required";
    } else if (
      !/^[a-zA-Z0-9_]{4,20}$/.test(
        formData.username.trim()
      )
    ) {
      newErrors.username =
        "Use 4-20 letters, numbers or underscores";
    }

    if (formData.dateOfBirth) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const birthDate = new Date(
        `${formData.dateOfBirth}T00:00:00`
      );

      if (birthDate >= today) {
        newErrors.dateOfBirth =
          "Date of birth must be in the past";
      }
    }

    // Password required only for new employees

    if (!isEditing) {
      if (!formData.password) {
        newErrors.password = "Password is required";
      } else if (formData.password.length < 8) {
        newErrors.password =
          "Password must contain at least 8 characters";
      } else if (
        new TextEncoder().encode(formData.password).length > 72
      ) {
        newErrors.password =
          "Password must not exceed 72 bytes";
      } else if (
        formData.password !== formData.password.trim()
      ) {
        newErrors.password =
          "Password cannot start or end with spaces";
      }

      if (formData.password !== formData.confirmPassword) {
        newErrors.confirmPassword =
          "Passwords do not match";
      }
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  // ========================================
  // SUBMIT FORM
  // ========================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (
      submittingRef.current ||
      departmentLoading ||
      departmentError
    ) {
      return;
    }

    setSubmitError("");

    if (!validateForm()) {
      return;
    }

    submittingRef.current = true;
    setSaving(true);

    try {
      // Convert frontend fields to backend fields

      const payload = {
        employee_id: formData.id.trim(),
        full_name: formData.name.trim(),
        email: formData.email.trim().toLowerCase(),
        username: formData.username.trim().toLowerCase(),
        phone: formData.phone.trim(),
        department_id: Number(formData.departmentId),
        designation: formData.designation.trim(),
        joining_date: formData.joiningDate,
        employment_type: formData.employmentType,
        date_of_birth: formData.dateOfBirth || null,
        gender: formData.gender || null,
        address: formData.address.trim() || null,
        is_active: formData.status === "Active",
      };

      if (!isEditing) {
        payload.password = formData.password;
      }

      await onSave(payload);

    } catch (error) {
      setSubmitError(
        error.message || "Unable to save employee"
      );
    } finally {
      submittingRef.current = false;
      setSaving(false);
    }
  };

  const handleClose = () => {
    if (!submittingRef.current) {
      onClose();
    }
  };

  // ========================================
  // FORM UI
  // ========================================

  return (
    <dialog
      ref={dialogRef}
      className="ws-employee-modal"
      aria-labelledby="employee-form-title"
      onCancel={(e) => {
        e.preventDefault();
        handleClose();
      }}
    >

      {/* MODAL HEADER */}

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
          onClick={handleClose}
          disabled={saving}
          aria-label="Close employee form"
        >
          <X size={22} />
        </button>

      </div>

      <form onSubmit={handleSubmit} noValidate>

        <div className="ws-employee-modal-body">

          {/* BACKEND ERROR */}

          {submitError && (
            <div
              role="alert"
              style={{
                background: "#fef2f2",
                color: "#b91c1c",
                padding: "12px",
                borderRadius: "8px",
                marginBottom: "15px",
                whiteSpace: "pre-line",
              }}
            >
              {submitError}
            </div>
          )}

          {/* PERSONAL INFORMATION */}

          <h3 className="ws-form-section-title">
            Personal Information
          </h3>

          <div className="ws-form-grid">

            {/* EMPLOYEE ID */}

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

              {errors.id && <small>{errors.id}</small>}
            </div>

            {/* FULL NAME */}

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
                maxLength={100}
                disabled={saving}
                className={
                  errors.name ? "ws-input-error" : ""
                }
                required
              />

              {errors.name && <small>{errors.name}</small>}
            </div>

            {/* EMAIL */}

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
                maxLength={150}
                disabled={saving}
                className={
                  errors.email ? "ws-input-error" : ""
                }
                required
              />

              {errors.email && <small>{errors.email}</small>}
            </div>

            {/* PHONE */}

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
                disabled={saving}
                className={
                  errors.phone ? "ws-input-error" : ""
                }
                required
              />

              {errors.phone && <small>{errors.phone}</small>}
            </div>

            {/* DATE OF BIRTH */}

            <div className="ws-form-group">
              <label htmlFor="employee-dob">
                Date of Birth
              </label>

              <input
                id="employee-dob"
                type="date"
                name="dateOfBirth"
                value={formData.dateOfBirth}
                onChange={handleChange}
                disabled={saving}
                className={
                  errors.dateOfBirth ? "ws-input-error" : ""
                }
              />

              {errors.dateOfBirth && (
                <small>{errors.dateOfBirth}</small>
              )}
            </div>

            {/* GENDER */}

            <div className="ws-form-group">
              <label htmlFor="employee-gender">
                Gender
              </label>

              <select
                id="employee-gender"
                name="gender"
                value={formData.gender}
                onChange={handleChange}
                disabled={saving}
              >
                <option value="">Select Gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
                <option value="Prefer not to say">
                  Prefer not to say
                </option>

                {formData.gender &&
                  ![
                    "Male",
                    "Female",
                    "Other",
                    "Prefer not to say",
                  ].includes(formData.gender) && (
                    <option value={formData.gender}>
                      {formData.gender}
                    </option>
                  )}
              </select>
            </div>

            {/* ADDRESS */}

            <div
              className="ws-form-group"
              style={{ gridColumn: "1 / -1" }}
            >
              <label htmlFor="employee-address">
                Address
              </label>

              <textarea
                id="employee-address"
                name="address"
                placeholder="Enter employee address"
                value={formData.address}
                onChange={handleChange}
                maxLength={1000}
                disabled={saving}
                rows={3}
              />
            </div>

          </div>

          {/* EMPLOYMENT INFORMATION */}

          <h3 className="ws-form-section-title">
            Employment Information
          </h3>

          <div className="ws-form-grid">

            {/* DEPARTMENT */}

            <div className="ws-form-group">
              <label htmlFor="employee-department">
                Department <span>*</span>
              </label>

              <select
                id="employee-department"
                name="departmentId"
                value={formData.departmentId}
                onChange={handleChange}
                disabled={
                  departmentLoading ||
                  saving ||
                  Boolean(departmentError)
                }
                className={
                  errors.departmentId ? "ws-input-error" : ""
                }
                required
              >
                <option value="">
                  {departmentLoading
                    ? "Loading departments..."
                    : "Select Department"}
                </option>

                {departments.map((department) => (
                  <option
                    key={department.id}
                    value={String(department.id)}
                  >
                    {department.department_name}
                  </option>
                ))}
              </select>

              {departmentError && (
                <small>{departmentError}</small>
              )}

              {!departmentLoading &&
                !departmentError &&
                departments.length === 0 && (
                  <small>
                    No active departments available.
                  </small>
                )}

              {errors.departmentId && (
                <small>{errors.departmentId}</small>
              )}
            </div>

            {/* DESIGNATION */}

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
                maxLength={100}
                disabled={saving}
                className={
                  errors.designation ? "ws-input-error" : ""
                }
                required
              />

              {errors.designation && (
                <small>{errors.designation}</small>
              )}
            </div>

            {/* JOINING DATE */}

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
                disabled={saving}
                className={
                  errors.joiningDate ? "ws-input-error" : ""
                }
                required
              />

              {errors.joiningDate && (
                <small>{errors.joiningDate}</small>
              )}
            </div>

            {/* EMPLOYMENT TYPE */}

            <div className="ws-form-group">
              <label htmlFor="employee-type">
                Employment Type <span>*</span>
              </label>

              <select
                id="employee-type"
                name="employmentType"
                value={formData.employmentType}
                onChange={handleChange}
                disabled={saving}
                required
              >
                <option value="">Select Employment Type</option>
                <option value="Full Time">Full Time</option>
                <option value="Part Time">Part Time</option>
                <option value="Contract">Contract</option>
                <option value="Intern">Intern</option>

                {formData.employmentType &&
                  ![
                    "Full Time",
                    "Part Time",
                    "Contract",
                    "Intern",
                  ].includes(formData.employmentType) && (
                    <option value={formData.employmentType}>
                      {formData.employmentType}
                    </option>
                  )}
              </select>

              {errors.employmentType && (
                <small>{errors.employmentType}</small>
              )}
            </div>

            {/* STATUS */}

            <div className="ws-form-group">
              <label htmlFor="employee-status">
                Status
              </label>

              <select
                id="employee-status"
                name="status"
                value={formData.status}
                onChange={handleChange}
                disabled={saving}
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

          {isEditing && (
            <p className="ws-password-note">
              The existing password will remain unchanged.
            </p>
          )}

          <div className="ws-form-grid">

            {/* USERNAME */}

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
                autoComplete="off"
                maxLength={20}
                disabled={saving}
                className={
                  errors.username ? "ws-input-error" : ""
                }
                required
              />

              {errors.username && (
                <small>{errors.username}</small>
              )}
            </div>

            {/* PASSWORD - ONLY FOR ADD EMPLOYEE */}

            {!isEditing && (
              <>
                <div className="ws-form-group">
                  <label htmlFor="employee-password">
                    Password <span>*</span>
                  </label>

                  <div className="ws-password-wrapper">

                    <input
                      id="employee-password"
                      type={showPassword ? "text" : "password"}
                      name="password"
                      placeholder="Enter password"
                      value={formData.password}
                      onChange={handleChange}
                      autoComplete="new-password"
                      disabled={saving}
                      className={
                        errors.password ? "ws-input-error" : ""
                      }
                      required
                    />

                    <button
                      type="button"
                      className="ws-password-toggle"
                      aria-label={
                        showPassword
                          ? "Hide password"
                          : "Show password"
                      }
                      onClick={() =>
                        setShowPassword((prev) => !prev)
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

                {/* CONFIRM PASSWORD */}

                <div className="ws-form-group">
                  <label htmlFor="employee-confirm-password">
                    Confirm Password <span>*</span>
                  </label>

                  <div className="ws-password-wrapper">

                    <input
                      id="employee-confirm-password"
                      type={
                        showConfirmPassword
                          ? "text"
                          : "password"
                      }
                      name="confirmPassword"
                      placeholder="Confirm password"
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      autoComplete="new-password"
                      disabled={saving}
                      className={
                        errors.confirmPassword
                          ? "ws-input-error"
                          : ""
                      }
                      required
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
                        setShowConfirmPassword((prev) => !prev)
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
              </>
            )}

            {/* ROLE */}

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

        {/* MODAL FOOTER */}

        <div className="ws-employee-modal-footer">

          <button
            type="button"
            className="ws-form-cancel"
            onClick={handleClose}
            disabled={saving}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="ws-form-save"
            disabled={
              saving ||
              departmentLoading ||
              Boolean(departmentError) ||
              departments.length === 0
            }
          >
            <Check size={18} />

            {saving
              ? "Saving..."
              : isEditing
                ? "Update Employee"
                : "Save Employee"}
          </button>

        </div>

      </form>

    </dialog>
  );
}

export default EmployeeForm;