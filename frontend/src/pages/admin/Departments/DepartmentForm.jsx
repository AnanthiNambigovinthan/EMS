
import { useState, useEffect, useRef } from "react";
import {
  Building2,
  X,
  Check,
  Pencil,
  Loader2,
} from "lucide-react";

import "./DepartmentForm.css";

function DepartmentForm({
  departmentId,
  departments,
  employees,
  onClose,
  onSave,
  editingDepartment = null,
}) {
  const dialogRef = useRef(null);

  const isEditing = Boolean(editingDepartment);

  const [formData, setFormData] = useState(() =>
    editingDepartment
      ? { ...editingDepartment, id: departmentId }
      : {
          id: departmentId,
          name: "",
          headId: "",
          location: "",
          establishedDate: "",
          description: "",
        }
  );

  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  // Open modal

  useEffect(() => {
    if (dialogRef.current && !dialogRef.current.open) {
      dialogRef.current.showModal();
    }
  }, []);

  // Get eligible department heads

  
  const departmentEmployees = editingDepartment
    ? employees.filter(
        (employee) =>
          Number(employee.departmentId) === Number(editingDepartment.id) &&
          employee.status === "Active"
      )
    : [];

  // Handle input changes

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
      ...(name === "name" && !isEditing
        ? { headId: "" }
        : {}),
    }));

    setErrors((prev) => ({
      ...prev,
      [name]: "",
    }));
    setFormError("");
  };

  // Form validation

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = "Department name is required";
    } else if (
      departments.some(
        (department) =>
          department.id !== editingDepartment?.id &&
          department.name.trim().toLowerCase() ===
            formData.name.trim().toLowerCase()
      )
    ) {
      newErrors.name = "Department already exists";
    }

    if (
      formData.headId &&
      !departmentEmployees.some(
        (employee) =>
          Number(employee.id) === Number(formData.headId)
      )
    ) {
      newErrors.headId = "Select an eligible employee";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  // Save department

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    setSaving(true);
    setFormError("");

    try {
      await onSave({
        ...formData,
        name: formData.name.trim(),
        location: formData.location.trim(),
        description: formData.description.trim(),
      });
    } catch (error) {
      setFormError(error.message || "Unable to save department.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="ws-department-modal"
      aria-labelledby="ws-department-form-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!saving) onClose();
      }}
    >

      {/* MODAL HEADER */}

      <div className="ws-department-modal-header">

        <div className="ws-department-modal-title">

          <div className="ws-department-modal-icon">
            {isEditing ? (
              <Pencil size={25} />
            ) : (
              <Building2 size={25} />
            )}
          </div>

          <div>
            <h2 id="ws-department-form-title">
              {isEditing
                ? "Edit Department"
                : "Add New Department"}
            </h2>

            <p>
              {isEditing
                ? "Update department information"
                : "Enter the department information"}
            </p>
          </div>

        </div>

        <button
          type="button"
          className="ws-department-modal-close"
          onClick={onClose}
          disabled={saving}
          aria-label="Close department form"
        >
          <X size={22} />
        </button>

      </div>

      {/* FORM */}

      <form onSubmit={handleSubmit} noValidate>

        <div className="ws-department-modal-body">

          {formError && (
            <p className="ws-department-form-error" role="alert">
              {formError}
            </p>
          )}

          <h3 className="ws-department-section-title">
            Department Information
          </h3>

          <div className="ws-department-form-grid">

            {/* DEPARTMENT ID */}

            <div className="ws-department-form-group">

              <label htmlFor="department-id">
                Department ID
              </label>

              <input
                id="department-id"
                type="text"
                value={formData.id}
                readOnly
              />

            </div>

            {/* DEPARTMENT NAME */}

            <div className="ws-department-form-group">

              <label htmlFor="department-name">
                Department Name <span>*</span>
              </label>

              <input
                id="department-name"
                type="text"
                name="name"
                placeholder="Enter department name"
                value={formData.name}
                onChange={handleChange}
                maxLength={100}
                disabled={saving}
                className={
                  errors.name ? "ws-dept-input-error" : ""
                }
                required
              />

              {errors.name && (
                <small>{errors.name}</small>
              )}

            </div>

            {/* DEPARTMENT HEAD */}

            <div className="ws-department-form-group">

              <label htmlFor="department-head">
                Department Head
              </label>

              <select
                id="department-head"
                name="headId"
                value={formData.headId}
                onChange={handleChange}
                disabled={saving || !departmentEmployees.length}
                className={
                  errors.headId ? "ws-dept-input-error" : ""
                }
              >

                <option value="">Unassigned</option>

                {departmentEmployees.map((employee) => (
                  <option
                    key={employee.id}
                    value={employee.id}
                  >
                    {employee.name} ({employee.employeeCode || employee.id})
                  </option>
                ))}

              </select>

              {errors.headId && (
                <small>{errors.headId}</small>
              )}

              {departmentEmployees.length === 0 && (
                <p className="ws-department-field-note">
                  No eligible employees in this department.
                  You can assign a head later.
                </p>
              )}

            </div>

            {/* ESTABLISHED DATE */}

            <div className="ws-department-form-group">

              <label htmlFor="department-date">
                Established Date
              </label>

              <input
                id="department-date"
                type="date"
                name="establishedDate"
                value={formData.establishedDate}
                onChange={handleChange}
                disabled={saving}
              />

            </div>

            {/* LOCATION */}

            <div className="ws-department-form-group ws-department-full-width">

              <label htmlFor="department-location">
                Location
              </label>

              <input
                id="department-location"
                type="text"
                name="location"
                placeholder="Enter department location"
                value={formData.location}
                onChange={handleChange}
                maxLength={255}
                disabled={saving}
              />

            </div>

            {/* DESCRIPTION */}

            <div className="ws-department-form-group ws-department-full-width">

              <label htmlFor="department-description">
                Description
              </label>

              <textarea
                id="department-description"
                name="description"
                placeholder="Enter department description..."
                value={formData.description}
                onChange={handleChange}
                rows={4}
                maxLength={255}
                disabled={saving}
              />

            </div>

          </div>

        </div>

        {/* MODAL FOOTER */}

        <div className="ws-department-modal-footer">

          <button
            type="button"
            className="ws-department-cancel"
            onClick={onClose}
            disabled={saving}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="ws-department-save"
            disabled={saving}
          >
            {saving ? (
              <Loader2 size={18} className="ws-department-spinner" />
            ) : (
              <Check size={18} />
            )}

            {saving
              ? "Saving..."
              : isEditing
              ? "Update Department"
              : "Save Department"}

          </button>

        </div>

      </form>

    </dialog>
  );
}

export default DepartmentForm;
