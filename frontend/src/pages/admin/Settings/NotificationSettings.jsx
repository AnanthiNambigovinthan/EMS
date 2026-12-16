import { useEffect, useState } from "react";

import {
  Bell,
  ClipboardList,
  CalendarDays,
  Clock,
  Megaphone,
  Save,
  RotateCcw,
  CircleCheck,
  X,
  Pencil,
} from "lucide-react";

import {
  getAdminNotificationSettingsAPI,
  updateAdminNotificationSettingsAPI,
} from "../../../api/communicationApi";

import "./NotificationSettings.css";

// Notification categories

const notificationGroups = [
  {
    title: "Task Notifications",
    icon: ClipboardList,
    color: "teal",

    items: [
      {
        key: "newTask",
        title: "New Task Assigned",
        description:
          "Notify when a new task is assigned.",
      },
      {
        key: "taskStatus",
        title: "Task Status Updated",
        description:
          "Notify when a task status changes.",
      },
      {
        key: "taskDeadline",
        title: "Task Deadline Changes",
        description:
          "Notify when a task deadline changes. Upcoming deadline reminders are not implemented.",
      },
    ],
  },

  {
    title: "Leave Notifications",
    icon: CalendarDays,
    color: "purple",

    items: [
      {
        key: "newLeaveRequest",
        title: "New Leave Request",
        description:
          "Notify when an employee applies for leave.",
      },
      {
        key: "leaveStatus",
        title: "Leave Status Updated",
        description:
          "Notify when a leave is approved or rejected.",
      },
    ],
  },

  {
    title: "Attendance Notifications",
    icon: Clock,
    color: "orange",

    items: [
      {
        key: "lateAttendance",
        title: "Late Attendance Alert",
        description:
          "Not currently wired to an attendance notification event.",
        implemented: false,
      },
      {
        key: "absentEmployee",
        title: "Absent Employee Alert",
        description:
          "Not currently wired to an attendance notification event.",
        implemented: false,
      },
    ],
  },

  {
    title: "General Notifications",
    icon: Megaphone,
    color: "blue",

    items: [
      {
        key: "announcements",
        title: "Company Announcements",
        description:
          "Receive company announcement notifications.",
      },
      {
        key: "newEmployee",
        title: "New Employee Added",
        description:
          "Not currently wired to an employee-created notification event.",
        implemented: false,
      },
      {
        key: "projectStatus",
        title: "Project Assignment",
        description:
          "Notify about project assignments. Project status-change events are not currently handled.",
      },
    ],
  },
];

function NotificationSettings() {
  const [settings, setSettings] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [isEditing, setIsEditing] =
    useState(false);

  const [message, setMessage] =
    useState("");

  const [error, setError] =
    useState("");

  const loadSettings = async () => {
    setIsLoading(true);
    try {
      const currentSettings = await getAdminNotificationSettingsAPI();
      setSettings(currentSettings);
      setError("");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    getAdminNotificationSettingsAPI()
      .then((currentSettings) => {
        if (active) setSettings(currentSettings);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Calculate notification counts

  const totalNotifications =
    settings ? Object.keys(settings).length : 0;

  const enabledNotifications =
    Object.values(settings || {}).filter(
      (value) => value === true
    ).length;

  const disabledNotifications =
    totalNotifications - enabledNotifications;

  // Toggle notification

  const handleToggle = (key) => {
    setSettings((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));

    setMessage("");
    setError("");
  };

  // Save preferences

  const handleSave = () => {
    setIsSaving(true);
    updateAdminNotificationSettingsAPI(settings)
      .then((updatedSettings) => {
        setSettings(updatedSettings);
        setIsEditing(false);
        setMessage("Notification preferences saved successfully!");
        setError("");
      })
      .catch((requestError) => {
        setError(requestError.message);
      })
      .finally(() => {
        setIsSaving(false);
      });
  };

  // Cancel editing

  const handleCancel = async () => {
    await loadSettings();
    setIsEditing(false);
    setMessage("");
  };

  // Reset defaults

  const handleReset = () => {
    const confirmed = window.confirm(
      "Reset all notification preferences?"
    );

    if (!confirmed) return;

    const defaults = Object.fromEntries(
      notificationGroups.flatMap((group) =>
        group.items.map((item) => [item.key, true])
      )
    );
    setIsSaving(true);
    updateAdminNotificationSettingsAPI(defaults)
      .then((updatedSettings) => {
        setSettings(updatedSettings);
        setIsEditing(false);
        setMessage("Default notification preferences restored.");
        setError("");
      })
      .catch((requestError) => {
        setError(requestError.message);
      })
      .finally(() => {
        setIsSaving(false);
      });
  };

  return (
    <div className="ws-notification-settings">

      {/* Header */}

      <div className="ws-ns-header">

        <div className="ws-ns-heading">

          <div className="ws-ns-main-icon">
            <Bell size={26} />
          </div>

          <div>
            <h2>Notification Preferences</h2>

            <p>
              Customize your application alerts
              and notifications.
            </p>
          </div>

        </div>

        {!isEditing && (
          <button
            type="button"
            className="ws-ns-primary"
            disabled={!settings || isLoading || isSaving}
            onClick={() => {
              setIsEditing(true);
              setMessage("");
              setError("");
            }}
          >
            <Pencil size={17} />
            Edit Preferences
          </button>
        )}

      </div>

      {/* Success Message */}

      {message && (
        <div
          className="ws-ns-success"
          role="status"
        >
          <CircleCheck size={19} />
          {message}
        </div>
      )}

      {error && (
        <div
          className="ws-ns-error"
          role="alert"
        >
          {error}
        </div>
      )}

      {isLoading && (
        <div className="ws-ns-loading" role="status">
          Loading notification preferences...
        </div>
      )}

      {/* Summary Cards */}

      <div className="ws-ns-stats">

        <div className="ws-ns-stat">
          <p>Total Preferences</p>
          <h2>{totalNotifications}</h2>
        </div>

        <div className="ws-ns-stat enabled">
          <p>Enabled</p>
          <h2>{enabledNotifications}</h2>
        </div>

        <div className="ws-ns-stat disabled">
          <p>Disabled</p>
          <h2>{disabledNotifications}</h2>
        </div>

      </div>

      {/* Notification Groups */}

      {!isLoading && settings && notificationGroups.map((group) => {
        const Icon = group.icon;

        return (
          <div
            className="ws-ns-group"
            key={group.title}
          >

            <div className="ws-ns-group-header">

              <div
                className={`ws-ns-group-icon ${group.color}`}
              >
                <Icon size={21} />
              </div>

              <h3>{group.title}</h3>

            </div>

            {group.items.map((item) => (

              <div
                className="ws-ns-option"
                key={item.key}
              >

                <div>
                  <h4>{item.title}</h4>
                  <p>{item.description}</p>
                </div>

                <label className="ws-ns-switch">

                  <input
                    type="checkbox"
                    aria-label={item.title}
                    checked={settings[item.key] ?? true}
                    disabled={
                      !isEditing ||
                      isSaving ||
                      item.implemented === false
                    }
                    onChange={() =>
                      handleToggle(item.key)
                    }
                  />

                  <span className="ws-ns-slider" />

                </label>

              </div>

            ))}

          </div>
        );
      })}

      {/* Footer */}

      <div className="ws-ns-footer">

        <button
          type="button"
          className="ws-ns-reset"
          onClick={handleReset}
          disabled={isLoading || isSaving}
        >
          <RotateCcw size={17} />
          Reset Defaults
        </button>

        {isEditing && (

          <div className="ws-ns-actions">

            <button
              type="button"
              className="ws-ns-cancel"
              onClick={handleCancel}
              disabled={isSaving}
            >
              <X size={17} />
              Cancel
            </button>

            <button
              type="button"
              className="ws-ns-primary"
              onClick={handleSave}
              disabled={isSaving}
            >
              <Save size={17} />
              {isSaving ? "Saving..." : "Save Preferences"}
            </button>

          </div>

        )}

      </div>

    </div>
  );
}

export default NotificationSettings;