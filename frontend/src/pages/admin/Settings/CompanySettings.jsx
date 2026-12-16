import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";

import {
  Building2,
  Upload,
  Pencil,
  Save,
  X,
  Trash2,
  CircleCheck,
  AlertCircle,
} from "lucide-react";

import {
  clearCompanyError,
  fetchCompanySettings,
  saveCompanySettings,
} from "../../../redux/features/settings/settingsSlice";
import "./CompanySettings.css";

// ======================================
// DEFAULT COMPANY DETAILS
// ======================================

const defaultCompany = {
  name: "",
  email: "",
  phone: "",
  website: "",
  industry: "",
  registrationNumber: "",
  establishedDate: "",
  companySize: "",
  address: "",
  logo: "",
};

const toCompanyForm = (company) =>
  Object.fromEntries(
    Object.keys(defaultCompany).map((key) => [
      key,
      company?.[key] ?? "",
    ])
  );

// ======================================
// MAIN COMPONENT
// ======================================

function CompanySettings() {
  const dispatch = useDispatch();
  const {
    companySettings,
    companyLoading,
    companySaving,
    companyError,
  } = useSelector((state) => state.adminSettings);
  const company = companySettings || defaultCompany;
  const fileInputRef = useRef(null);

  const uploadVersion = useRef(0);

  const [draftData, setDraftData] =
    useState(() => ({ ...defaultCompany }));

  const [isEditing, setIsEditing] =
    useState(false);
  const formData = isEditing
    ? draftData
    : toCompanyForm(company);

  const [isUploading, setIsUploading] =
    useState(false);

  const [success, setSuccess] =
    useState("");

  const [error, setError] =
    useState("");

  useEffect(() => {
    if (!companySettings && !companyLoading && !companyError) {
      dispatch(fetchCompanySettings());
    }
  }, [companyError, companySettings, companyLoading, dispatch]);

  // ======================================
  // ENABLE EDIT MODE
  // ======================================

  const handleEdit = () => {
    setDraftData(toCompanyForm(company));

    setIsEditing(true);

    setSuccess("");

    setError("");
    dispatch(clearCompanyError());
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
    dispatch(clearCompanyError());
  };

  // ======================================
  // UPLOAD COMPANY LOGO
  // ======================================

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0];

    if (!file || !isEditing) return;

    e.target.value = "";

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setError(
        "Please select a JPG, PNG or WEBP image."
      );

      return;
    }

    if (file.size > 1024 * 1024) {
      setError(
        "Company logo must not exceed 1 MB."
      );

      return;
    }

    const currentVersion =
      ++uploadVersion.current;

    setIsUploading(true);

    setError("");

    const reader = new FileReader();

    reader.onload = () => {
      if (
        currentVersion !== uploadVersion.current
      ) {
        return;
      }

      setDraftData((previous) => ({
        ...previous,
        logo: reader.result,
      }));

      setIsUploading(false);
    };

    reader.onerror = () => {
      if (
        currentVersion !== uploadVersion.current
      ) {
        return;
      }

      setIsUploading(false);

      setError(
        "Unable to upload the company logo."
      );
    };

    reader.readAsDataURL(file);
  };

  // ======================================
  // REMOVE COMPANY LOGO
  // ======================================

  const handleRemoveLogo = () => {
    uploadVersion.current++;

    setIsUploading(false);

    setDraftData((previous) => ({
      ...previous,
      logo: "",
    }));
  };

  // ======================================
  // CANCEL EDITING
  // ======================================

  const handleCancel = () => {
    uploadVersion.current++;

    setIsUploading(false);

    setIsEditing(false);

    setSuccess("");

    setError("");
    dispatch(clearCompanyError());
  };

  // ======================================
  // SAVE COMPANY DETAILS
  // ======================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!isEditing || isUploading || companySaving || companyLoading) return;

    if (!formData.name.trim()) {
      setError(
        "Please enter the company name."
      );

      return;
    }

    const email = formData.email.trim();

    const emailPattern =
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (email && !emailPattern.test(email)) {
      setError(
        "Please enter a valid company email."
      );

      return;
    }

    const phone = formData.phone.trim();

    if (
      phone &&
      !/^\+?[0-9]{10,15}$/.test(phone)
    ) {
      setError(
        "Please enter a valid company phone number."
      );

      return;
    }

    const website = formData.website.trim();

    if (website) {
      try {
        const url = new URL(website);

        if (
          !["http:", "https:"].includes(
            url.protocol
          )
        ) {
          throw new Error("Invalid website");
        }

      } catch {
        setError(
          "Please enter a valid website starting with https://."
        );

        return;
      }
    }

    const updatedCompany = {
      ...formData,
      name: formData.name.trim(),
      email,
      phone,
      website,
      industry: formData.industry.trim(),
      registrationNumber:
        formData.registrationNumber.trim(),
      establishedDate: formData.establishedDate || null,
      companySize: formData.companySize || null,
      address: formData.address.trim(),
    };

    try {
      await dispatch(saveCompanySettings(updatedCompany)).unwrap();
      setIsEditing(false);

      setError("");

      setSuccess(
        "Company details updated successfully!"
      );

    } catch (requestError) {
      setError(requestError || "Unable to save company details.");
    }
  };

  // ======================================
  // COMPONENT UI
  // ======================================

  return (
    <div className="ws-company-settings">

      {/* SUCCESS MESSAGE */}

      {success && (

        <div
          className="ws-cs-success"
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

      {(error || companyError) && (

        <div
          className="ws-cs-error"
          role="alert"
        >

          <AlertCircle size={20} />

          <span>{error || companyError}</span>

          <button
            type="button"
            aria-label="Dismiss error"
            onClick={() => {
              setError("");
              dispatch(clearCompanyError());
            }}
          >
            <X size={18} />
          </button>

        </div>

      )}

      {/* COMPANY BANNER */}

      {companyLoading && (
        <p role="status">Loading company settings...</p>
      )}

      <div className="ws-cs-banner">

        {/* COMPANY LOGO */}

        <div className="ws-cs-logo">

          {formData.logo ? (

            <img
              src={formData.logo}
              alt="Company logo"
            />

          ) : (

            <Building2 size={48} />

          )}

        </div>

        {/* COMPANY INFORMATION */}

        <div className="ws-cs-banner-info">

          <h2>
            {company.name || "Company Name"}
          </h2>

          <p>
            {company.industry ||
              "Organization Information"}
          </p>

          <span className="ws-cs-badge">
            Company Profile
          </span>

          {/* LOGO ACTIONS */}

          {isEditing && (

            <div className="ws-cs-logo-actions">

              <input
                type="file"
                ref={fileInputRef}
                accept="image/jpeg,image/png,image/webp"
                onChange={handleLogoUpload}
                hidden
              />

              <button
                type="button"
                className="ws-cs-upload"
                disabled={isUploading || companySaving || companyLoading}
                onClick={() =>
                  fileInputRef.current?.click()
                }
              >

                <Upload size={17} />

                {isUploading
                  ? "Uploading..."
                  : "Upload Logo"}

              </button>

              {formData.logo && (

                <button
                  type="button"
                  className="ws-cs-remove"
                  onClick={handleRemoveLogo}
                  disabled={companySaving || companyLoading}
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

      {/* SECTION HEADER */}

      <div className="ws-cs-section-heading">

        <div>

          <h3>Company Information</h3>

          <p>
            View and update your organization details
          </p>

        </div>

        {!isEditing && (

          <button
            type="button"
            className="ws-cs-primary"
            onClick={handleEdit}
            disabled={companyLoading || companySaving || !companySettings}
          >

            <Pencil size={17} />

            Edit Details

          </button>

        )}

      </div>

      {/* COMPANY FORM */}

      <form
        className="ws-cs-form"
        onSubmit={handleSubmit}
      >

        <div className="ws-cs-grid">

          {/* COMPANY NAME */}

          <label>

            Company Name *

            <input
              type="text"
              name="name"
              placeholder="Enter company name"
              value={formData.name}
              onChange={handleChange}
              disabled={!isEditing || companySaving || companyLoading}
              maxLength={150}
              required
            />

          </label>

          {/* COMPANY EMAIL */}

          <label>

            Company Email

            <input
              type="email"
              name="email"
              placeholder="Enter company email"
              value={formData.email}
              onChange={handleChange}
              disabled={!isEditing || companySaving || companyLoading}
            />

          </label>

          {/* COMPANY PHONE */}

          <label>

            Company Phone

            <input
              type="tel"
              name="phone"
              placeholder="Enter company phone"
              value={formData.phone}
              onChange={handleChange}
              disabled={!isEditing || companySaving || companyLoading}
              maxLength={16}
            />

          </label>

          {/* COMPANY WEBSITE */}

          <label>

            Website

            <input
              type="url"
              name="website"
              placeholder="https://example.com"
              value={formData.website}
              onChange={handleChange}
              disabled={!isEditing || companySaving || companyLoading}
            />

          </label>

          {/* INDUSTRY */}

          <label>

            Industry

            <input
              type="text"
              name="industry"
              placeholder="Enter industry"
              value={formData.industry}
              onChange={handleChange}
              disabled={!isEditing || companySaving || companyLoading}
              maxLength={100}
            />

          </label>

          {/* REGISTRATION NUMBER */}

          <label>

            Registration Number

            <input
              type="text"
              name="registrationNumber"
              placeholder="Enter registration number"
              value={formData.registrationNumber}
              onChange={handleChange}
              disabled={!isEditing || companySaving || companyLoading}
              maxLength={50}
            />

          </label>

          {/* ESTABLISHED DATE */}

          <label>

            Established Date

            <input
              type="date"
              name="establishedDate"
              value={formData.establishedDate}
              onChange={handleChange}
              disabled={!isEditing || companySaving || companyLoading}
            />

          </label>

          {/* COMPANY SIZE */}

          <label>

            Company Size

            <select
              name="companySize"
              value={formData.companySize}
              onChange={handleChange}
              disabled={!isEditing || companySaving || companyLoading}
            >

              <option value="">
                Select company size
              </option>

              <option value="1-10">
                1 - 10 Employees
              </option>

              <option value="11-50">
                11 - 50 Employees
              </option>

              <option value="51-200">
                51 - 200 Employees
              </option>

              <option value="201-500">
                201 - 500 Employees
              </option>

              <option value="501-1000">
                501 - 1000 Employees
              </option>

              <option value="1000+">
                More than 1000 Employees
              </option>

            </select>

          </label>

          {/* COMPANY ADDRESS */}

          <label className="ws-cs-full-width">

            Company Address

            <textarea
              name="address"
              placeholder="Enter complete company address"
              value={formData.address}
              onChange={handleChange}
              disabled={!isEditing || companySaving || companyLoading}
              rows={4}
              maxLength={500}
            />

          </label>

        </div>

        {/* FORM FOOTER */}

        {isEditing && (

          <div className="ws-cs-footer">

            <button
              type="button"
              className="ws-cs-cancel"
              onClick={handleCancel}
              disabled={companySaving || companyLoading}
            >

              <X size={17} />

              Cancel

            </button>

            <button
              type="submit"
              className="ws-cs-primary"
              disabled={isUploading || companySaving || companyLoading}
            >

              <Save size={17} />

              {companySaving ? "Saving..." : "Save Changes"}

            </button>

          </div>

        )}

      </form>

    </div>
  );
}

export default CompanySettings;