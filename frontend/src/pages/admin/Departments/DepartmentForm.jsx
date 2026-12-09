
import { useState, useEffect, useRef } from "react";
import { Building2, X, Check, Pencil } from "lucide-react";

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
      ? { ...editingDepartment }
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

  // Open modal

  useEffect(() => {
    if (dialogRef.current && !dialogRef.current.open) {
      dialogRef.current.showModal();
    }
  }, []);

  // Get eligible department heads

  
  const departmentEmployees = employees.filter(
  (employee) =>
    (employee.department || "")
      .trim()
      .toLowerCase() ===
    (editingDepartment?.name || formData.name || "")
      .trim()
      .toLowerCase() &&
    employee.status === "Active"
);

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
  };

  // Form validation

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = "Department name is required";
    } else if (
      departments.some(
        (department) =>
          department.id !== formData.id &&
          department.name.trim().toLowerCase() ===
            formData.name.trim().toLowerCase()
      )
    ) {
      newErrors.name = "Department already exists";
    }

    if (
      formData.headId &&
      !departmentEmployees.some(
        (employee) => employee.id === formData.headId
      )
    ) {
      newErrors.headId = "Select an eligible employee";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  // Save department

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    onSave({
      ...formData,
      name: formData.name.trim(),
      location: formData.location.trim(),
      description: formData.description.trim(),
    });
  };

  return (
    <dialog
      ref={dialogRef}
      className="ws-department-modal"
      aria-labelledby="ws-department-form-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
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
          aria-label="Close department form"
        >
          <X size={22} />
        </button>

      </div>

      {/* FORM */}

      <form onSubmit={handleSubmit} noValidate>

        <div className="ws-department-modal-body">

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
                    {employee.name} ({employee.id})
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
          >
            Cancel
          </button>

          <button
            type="submit"
            className="ws-department-save"
          >
            <Check size={18} />

            {isEditing
              ? "Update Department"
              : "Save Department"}

          </button>

        </div>

      </form>

    </dialog>
  );
}

export default DepartmentForm;
