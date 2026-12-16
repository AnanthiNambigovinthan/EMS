import { useEffect, useState } from "react";

import {
  CalendarDays,
  Pencil,
  Save,
  X,
  RotateCcw,
  CheckCircle,
} from "lucide-react";

import {
  getAdminLeaveSettingsAPI,
  updateAdminLeaveSettingsAPI,
} from "../../../api/adminLeaveApi";

import "./LeaveSettings.css";

const defaultLeaveSettings = {
  maxConsecutiveDays: 15,
  advanceNoticeDays: 2,
  allowHalfDay: true,
  requireReason: true,
  leaveTypes: [],
};

function LeaveSettings() {
  const [settings, setSettings] = useState(defaultLeaveSettings);
  const [savedSettings, setSavedSettings] = useState(defaultLeaveSettings);
  const [isEditing, setIsEditing] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    getAdminLeaveSettingsAPI()
      .then((response) => {
        if (!active) return;
        setSettings(response);
        setSavedSettings(response);
        setLoaded(true);
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.message || "Unable to load leave settings.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // Update individual leave type
  const handleLeaveChange = (
    id,
    field,
    value
  ) => {
    setSettings((prev) => ({
      ...prev,

      leaveTypes: prev.leaveTypes.map(
        (leave) =>
          leave.id === id
            ? {
                ...leave,
                [field]: value,
              }
            : leave
      ),
    }));

    setMessage("");
    setError("");
  };

  // Update general settings
  const handleChange = (field, value) => {
    setSettings((prev) => ({
      ...prev,
      [field]: value,
    }));

    setMessage("");
    setError("");
  };

  // Save settings
  const handleSave = async (e) => {
    e.preventDefault();

    setSaving(true);
    try {
      const updatedSettings = await updateAdminLeaveSettingsAPI(settings);

      setSettings(updatedSettings);
      setSavedSettings(updatedSettings);
      setIsEditing(false);

      setMessage(
        "Leave settings saved successfully!"
      );

      setError("");

    } catch (requestError) {
      setError(requestError.message || "Unable to save leave settings.");
    } finally {
      setSaving(false);
    }
  };

  // Cancel editing
  const handleCancel = () => {
    setSettings(savedSettings);

    setIsEditing(false);

    setMessage("");
    setError("");
  };

  // Reset settings
  const handleReset = () => {
    const confirmed = window.confirm(
      "Load default leave settings? Save changes to apply them."
    );

    if (!confirmed) return;

    const defaultLeaveTypes = {
      "casual leave": { annualLimit: 12, paid: true },
      "sick leave": { annualLimit: 12, paid: true },
      "earned leave": { annualLimit: 15, paid: true },
      "emergency leave": { annualLimit: 3, paid: true },
      "unpaid leave": { annualLimit: null, paid: false },
    };
    setSettings({
      maxConsecutiveDays: 15,
      advanceNoticeDays: 2,
      allowHalfDay: true,
      requireReason: true,
      leaveTypes: savedSettings.leaveTypes.map((leave) => {
        const defaults = defaultLeaveTypes[leave.name.trim().toLowerCase()];
        return {
          ...leave,
          ...(defaults || {}),
          enabled: true,
        };
      }),
    });
    setIsEditing(true);
    setMessage("Default values loaded. Save changes to apply them.");
    setError("");
  };

  return (
    <div className="ws-leave-settings">

      {/* Header */}

      <div className="ws-ls-header">

        <div className="ws-ls-heading">

          <div className="ws-ls-icon">
            <CalendarDays size={26} />
          </div>

          <div>
            <h2>Leave Settings</h2>

            <p>
              Manage employee leave policies
              and allowances
            </p>
          </div>

        </div>

        {!isEditing && (
          <button
            type="button"
            className="ws-ls-primary-btn"
            onClick={() => {
              setIsEditing(true);
              setMessage("");
              setError("");
            }}
            disabled={loading || saving || !loaded}
          >
            <Pencil size={17} />
            Edit Settings
          </button>
        )}

      </div>

      {/* Success Message */}

      {message && (
        <div
          className="ws-ls-success"
          role="status"
        >
          <CheckCircle size={19} />

          {message}
        </div>
      )}

      {error && (
        <div
          className="ws-ls-error"
          role="alert"
        >
          {error}
        </div>
      )}

      {loading && (
        <div className="ws-ls-error" role="status">
          Loading leave settings...
        </div>
      )}

      <form onSubmit={handleSave}>

        {/* Leave Types */}

        <div className="ws-ls-section">

          <h3>Leave Types & Annual Allowance</h3>

          <p>
            Configure available leave categories
            and annual limits.
          </p>

          <div className="ws-ls-table-wrapper">

            <table className="ws-ls-table">

              <thead>
                <tr>
                  <th>Leave Type</th>
                  <th>Annual Days</th>
                  <th>Category</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>

                {settings.leaveTypes.map((leave) => (

                  <tr key={leave.id}>

                    <td>
                      <strong>
                        {leave.name}
                      </strong>
                    </td>

                    <td>

                      {leave.annualLimit === null ? (
                        <span>Unlimited</span>
                      ) : (
                        <input
                          type="number"
                          min="0"
                          max="365"
                          step="1"
                          required
                          aria-label={`${leave.name} annual days`}
                          value={leave.annualLimit}
                          disabled={!isEditing || loading || saving || !loaded}
                          onChange={(e) =>
                            handleLeaveChange(
                              leave.id,
                              "annualLimit",
                              e.target.value === ""
                                ? ""
                                : Number(e.target.value)
                            )
                          }
                        />
                      )}

                    </td>

                    <td>

                      <select
                        aria-label={`${leave.name} category`}
                        disabled={!isEditing || loading || saving || !loaded}
                        value={
                          leave.paid
                            ? "Paid"
                            : "Unpaid"
                        }
                        onChange={(e) =>
                          handleLeaveChange(
                            leave.id,
                            "paid",
                            e.target.value === "Paid"
                          )
                        }
                      >
                        <option value="Paid">
                          Paid
                        </option>

                        <option value="Unpaid">
                          Unpaid
                        </option>
                      </select>

                    </td>

                    <td>

                      <label className="ws-ls-switch">

                        <input
                          type="checkbox"
                          aria-label={`Enable ${leave.name}`}
                          checked={leave.enabled}
                          disabled={!isEditing || loading || saving || !loaded}
                          onChange={(e) =>
                            handleLeaveChange(
                              leave.id,
                              "enabled",
                              e.target.checked
                            )
                          }
                        />

                        <span className="ws-ls-slider" />

                      </label>

                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

        </div>

        {/* Leave Rules */}

        <div className="ws-ls-section">

          <h3>Leave Application Rules</h3>

          <p>
            Configure general employee leave
            application requirements.
          </p>

          <div className="ws-ls-grid">

            <div className="ws-ls-field">

              <label htmlFor="max-leave-days">
                Maximum Consecutive Leave Days
              </label>

              <input
                id="max-leave-days"
                type="number"
                min="1"
                max="365"
                required
                disabled={!isEditing || loading || saving || !loaded}
                value={settings.maxConsecutiveDays}
                onChange={(e) =>
                  handleChange(
                    "maxConsecutiveDays",
                    e.target.value === ""
                      ? ""
                      : Number(e.target.value)
                  )
                }
              />

              <small>
                Maximum days allowed per request.
              </small>

            </div>

            <div className="ws-ls-field">

              <label htmlFor="advance-notice">
                Advance Notice Days
              </label>

              <input
                id="advance-notice"
                type="number"
                min="0"
                max="365"
                required
                disabled={!isEditing || loading || saving || !loaded}
                value={settings.advanceNoticeDays}
                onChange={(e) =>
                  handleChange(
                    "advanceNoticeDays",
                    e.target.value === ""
                      ? ""
                      : Number(e.target.value)
                  )
                }
              />

              <small>
                Minimum notice before taking leave.
              </small>

            </div>

          </div>

          {/* Half Day Leave */}

          <div className="ws-ls-option">

            <div>
              <h4>Allow Half-Day Leave</h4>

              <p>
                Employees can request half-day leave.
              </p>
            </div>

            <label className="ws-ls-switch">

              <input
                type="checkbox"
                aria-label="Allow half-day leave"
                checked={settings.allowHalfDay}
                disabled={!isEditing || loading || saving || !loaded}
                onChange={(e) =>
                  handleChange(
                    "allowHalfDay",
                    e.target.checked
                  )
                }
              />

              <span className="ws-ls-slider" />

            </label>

          </div>

          {/* Leave Reason */}

          <div className="ws-ls-option">

            <div>
              <h4>Require Leave Reason</h4>

              <p>
                Employees must provide a reason
                when applying for leave.
              </p>
            </div>

            <label className="ws-ls-switch">

              <input
                type="checkbox"
                aria-label="Require leave reason"
                checked={settings.requireReason}
                disabled={!isEditing || loading || saving || !loaded}
                onChange={(e) =>
                  handleChange(
                    "requireReason",
                    e.target.checked
                  )
                }
              />

              <span className="ws-ls-slider" />

            </label>

          </div>

        </div>

        {/* Footer Buttons */}

        <div className="ws-ls-footer">

          <button
            type="button"
            className="ws-ls-reset-btn"
            onClick={handleReset}
            disabled={loading || saving || !loaded}
          >
            <RotateCcw size={17} />
            Reset Defaults
          </button>

          {isEditing && (

            <div className="ws-ls-actions">

              <button
                type="button"
                className="ws-ls-cancel-btn"
                onClick={handleCancel}
                disabled={loading || saving || !loaded}
              >
                <X size={17} />
                Cancel
              </button>

              <button
                type="submit"
                className="ws-ls-primary-btn"
                disabled={loading || saving || !loaded}
              >
                <Save size={17} />
                {saving ? "Saving..." : "Save Changes"}
              </button>

            </div>

          )}

        </div>

      </form>

    </div>
  );
}

export default LeaveSettings;