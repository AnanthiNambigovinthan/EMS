import { useEffect, useState } from "react";

import {
  Clock,
  CalendarDays,
  Coffee,
  Save,
  RotateCcw,
  Pencil,
  X,
  CircleCheck,
  AlertCircle,
  Info,
} from "lucide-react";

import {
  getAdminAttendanceSettingsAPI,
  updateAdminAttendanceSettingsAPI,
} from "../../../api/adminAttendanceApi";

import "./AttendanceSettings.css";

const defaultAttendanceSettings = {
  startTime: "09:00",
  endTime: "18:00",
  breakDuration: 60,
  gracePeriod: 15,
  workingDays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
};

const timeToMinutes = (value) => {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
};

const calculateWorkingMinutes = (settings) =>
  Math.max(
    0,
    timeToMinutes(settings.endTime)
      - timeToMinutes(settings.startTime)
      - Number(settings.breakDuration)
  );

const formatRequiredHours = (minutes) =>
  `${Math.floor(minutes / 60)}h ${minutes % 60}m`;

// ======================================
// WORKING DAYS
// ======================================

const weekDays = [
  { label: "Mon", value: "Monday" },
  { label: "Tue", value: "Tuesday" },
  { label: "Wed", value: "Wednesday" },
  { label: "Thu", value: "Thursday" },
  { label: "Fri", value: "Friday" },
  { label: "Sat", value: "Saturday" },
  { label: "Sun", value: "Sunday" },
];

// ======================================
// MAIN COMPONENT
// ======================================

function AttendanceSettings() {
  const [settings, setSettings] = useState(defaultAttendanceSettings);
  const [formData, setFormData] = useState(defaultAttendanceSettings);
  const [isEditing, setIsEditing] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    getAdminAttendanceSettingsAPI()
      .then((response) => {
        if (!active) return;
        setSettings(response);
        setFormData(response);
        setLoaded(true);
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.message || "Unable to load attendance settings.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // ======================================
  // CALCULATE WORKING HOURS
  // ======================================

  const workingMinutes =
    calculateWorkingMinutes(formData);

  const workingHours =
    formatRequiredHours(workingMinutes);

  // ======================================
  // SUMMARY CARDS
  // ======================================

  const stats = [
    {
      title: "Working Hours",
      value: workingHours,
      icon: Clock,
      color: "teal",
    },
    {
      title: "Working Days",
      value: `${formData.workingDays.length} Days`,
      icon: CalendarDays,
      color: "blue",
    },
    {
      title: "Break Duration",
      value: `${formData.breakDuration || 0} Min`,
      icon: Coffee,
      color: "orange",
    },
  ];

  // ======================================
  // ENABLE EDIT MODE
  // ======================================

  const handleEdit = () => {
    setFormData({
      ...settings,
    });

    setIsEditing(true);

    setSuccess("");

    setError("");
  };

  // ======================================
  // HANDLE INPUT CHANGES
  // ======================================

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setSuccess("");

    setError("");
  };

  // ======================================
  // SELECT WORKING DAYS
  // ======================================

  const toggleWorkingDay = (day) => {
    if (!isEditing) return;

    setFormData((previous) => {
      const alreadySelected =
        previous.workingDays.includes(day);

      const updatedDays = alreadySelected
        ? previous.workingDays.filter(
            (item) => item !== day
          )
        : [...previous.workingDays, day];

      return {
        ...previous,

        workingDays: weekDays
          .map((item) => item.value)
          .filter((item) =>
            updatedDays.includes(item)
          ),
      };
    });

    setError("");
  };

  // ======================================
  // RESET DEFAULT SETTINGS
  // ======================================

  const handleReset = () => {
    setFormData({
      ...defaultAttendanceSettings,

      workingDays: [
        ...defaultAttendanceSettings.workingDays,
      ],
    });

    setIsEditing(true);

    setSuccess("");

    setError("");
  };

  // ======================================
  // CANCEL EDITING
  // ======================================

  const handleCancel = () => {
    setFormData({
      ...settings,
    });

    setIsEditing(false);

    setError("");

    setSuccess("");
  };

  // ======================================
  // SAVE ATTENDANCE SETTINGS
  // ======================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!isEditing) return;

    setError("");

    setSuccess("");

    if (
      !formData.startTime ||
      !formData.endTime
    ) {
      setError(
        "Please select office start and end time."
      );

      return;
    }

    const start = timeToMinutes(
      formData.startTime
    );

    const end = timeToMinutes(
      formData.endTime
    );

    const breakDuration = Number(
      formData.breakDuration
    );

    const gracePeriod = Number(
      formData.gracePeriod
    );

    if (
      !Number.isFinite(start) ||
      !Number.isFinite(end) ||
      end <= start
    ) {
      setError(
        "Office end time must be after start time."
      );

      return;
    }

    if (
      formData.breakDuration === "" ||
      !Number.isInteger(breakDuration) ||
      breakDuration < 0 ||
      breakDuration >= end - start
    ) {
      setError(
        "Please enter a valid break duration."
      );

      return;
    }

    if (
      formData.gracePeriod === "" ||
      !Number.isInteger(gracePeriod) ||
      gracePeriod < 0 ||
      gracePeriod > 120 ||
      gracePeriod >= end - start
    ) {
      setError(
        "Please enter a valid grace period between 0 and 120 minutes."
      );

      return;
    }

    if (formData.workingDays.length === 0) {
      setError(
        "Please select at least one working day."
      );

      return;
    }

    setSaving(true);
    try {
      const updatedSettings = await updateAdminAttendanceSettingsAPI({
        ...formData,
        breakDuration,
        gracePeriod,
      });

      setSettings(updatedSettings);

      setFormData(updatedSettings);

      setIsEditing(false);

      setSuccess(
        "Attendance settings saved successfully!"
      );

    } catch (requestError) {
      setError(requestError.message || "Unable to save attendance settings.");
    } finally {
      setSaving(false);
    }
  };

  // ======================================
  // COMPONENT UI
  // ======================================

  return (
    <div className="ws-attendance-settings">

      {/* SUCCESS MESSAGE */}

      {success && (
        <div
          className="ws-as-success"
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

      {error && (
        <div
          className="ws-as-error"
          role="alert"
        >

          <AlertCircle size={20} />

          <span>{error}</span>

          <button
            type="button"
            aria-label="Dismiss error"
            onClick={() => setError("")}
          >
            <X size={18} />
          </button>

        </div>
      )}

      {loading && (
        <div className="ws-as-info" role="status">
          Loading attendance settings...
        </div>
      )}

      {/* SUMMARY CARDS */}

      <div className="ws-as-stats">

        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.title}
              className={`ws-as-stat ${stat.color}`}
            >

              <div className="ws-as-stat-icon">

                <Icon size={25} />

              </div>

              <div>

                <p>{stat.title}</p>

                <h2>{stat.value}</h2>

              </div>

            </div>
          );
        })}

      </div>

      {/* SETTINGS HEADER */}

      <div className="ws-as-heading">

        <div>

          <h3>Attendance Configuration</h3>

          <p>
            Manage office timings and working policies
          </p>

        </div>

        {!isEditing && (
          <button
            type="button"
            className="ws-as-primary"
            onClick={handleEdit}
            disabled={loading || saving || !loaded}
          >

            <Pencil size={17} />

            Edit Settings

          </button>
        )}

      </div>

      {/* SETTINGS FORM */}

      <form
        className="ws-as-form"
        onSubmit={handleSubmit}
      >

        {/* OFFICE TIMINGS */}

        <div className="ws-as-section">

          <div className="ws-as-section-title">

            <Clock size={21} />

            <h4>Office Timings</h4>

          </div>

          <div className="ws-as-grid">

            <label>

              Office Start Time *

              <input
                type="time"
                name="startTime"
                value={formData.startTime}
                onChange={handleChange}
                disabled={!isEditing || saving || loading || !loaded}
                required
              />

            </label>

            <label>

              Office End Time *

              <input
                type="time"
                name="endTime"
                value={formData.endTime}
                onChange={handleChange}
                disabled={!isEditing || saving || loading || !loaded}
                required
              />

            </label>

            <label>

              Break Duration (Minutes) *

              <input
                type="number"
                name="breakDuration"
                value={formData.breakDuration}
                onChange={handleChange}
                min="0"
                max="1439"
                step="1"
                disabled={!isEditing || saving || loading || !loaded}
                required
              />

            </label>

            <label>

              Required Working Hours

              <input
                type="text"
                value={workingHours}
                disabled
                readOnly
              />

              <small>
                Automatically calculated from office
                timings and break duration.
              </small>

            </label>

          </div>

        </div>

        {/* WORKING DAYS */}

        <div className="ws-as-section">

          <div className="ws-as-section-title">

            <CalendarDays size={21} />

            <h4>Working Days</h4>

          </div>

          <p className="ws-as-description">

            Select the regular working days
            of your organization.

          </p>

          <div className="ws-as-days">

            {weekDays.map((day) => (

              <button
                key={day.value}
                type="button"
                className={`ws-as-day ${
                  formData.workingDays.includes(
                    day.value
                  )
                    ? "selected"
                    : ""
                }`}
                aria-pressed={
                  formData.workingDays.includes(
                    day.value
                  )
                }
                disabled={!isEditing || saving || loading || !loaded}
                onClick={() =>
                  toggleWorkingDay(day.value)
                }
              >

                {day.label}

              </button>

            ))}

          </div>

          <p className="ws-as-day-count">

            {formData.workingDays.length} working
            days per week

          </p>

        </div>

        {/* ATTENDANCE POLICY */}

        <div className="ws-as-section">

          <div className="ws-as-section-title">

            <Info size={21} />

            <h4>Attendance Policy</h4>

          </div>

          <div className="ws-as-grid">

            <label>

              Late Arrival Grace Period (Minutes)

              <input
                type="number"
                name="gracePeriod"
                value={formData.gracePeriod}
                onChange={handleChange}
                min="0"
                max="120"
                step="1"
                disabled={!isEditing || saving || loading || !loaded}
                required
              />

              <small>

                Allowed delay after the office
                start time.

              </small>

            </label>

          </div>

        </div>

        {/* INFORMATION BOX */}

        <div className="ws-as-info">

          <Info size={20} />

          <p>

            These settings define the organization's
            attendance policy. Attendance calculations
            must use this configuration to apply
            the saved rules.

          </p>

        </div>

        {/* FORM FOOTER */}

        {isEditing && (

          <div className="ws-as-footer">

            <button
              type="button"
              className="ws-as-reset"
              onClick={handleReset}
              disabled={saving || loading || !loaded}
            >

              <RotateCcw size={17} />

              Reset Defaults

            </button>

            <div className="ws-as-footer-actions">

              <button
                type="button"
                className="ws-as-cancel"
                onClick={handleCancel}
                disabled={saving || loading || !loaded}
              >

                <X size={17} />

                Cancel

              </button>

              <button
                type="submit"
                className="ws-as-primary"
                disabled={saving || loading || !loaded}
              >

                <Save size={17} />

                {saving ? "Saving..." : "Save Settings"}

              </button>

            </div>

          </div>

        )}

      </form>

    </div>
  );
}

export default AttendanceSettings;