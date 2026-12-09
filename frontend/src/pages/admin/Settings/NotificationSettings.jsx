import { useState } from "react";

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
  getNotificationSettings,
  saveNotificationSettings,
  resetNotificationSettings,
} from "../../../data/notificationSettingsStorage";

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
        title: "Task Deadline Reminder",
        description:
          "Receive reminders about upcoming deadlines.",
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
          "Notify when an employee arrives late.",
      },
      {
        key: "absentEmployee",
        title: "Absent Employee Alert",
        description:
          "Notify about absent employees.",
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
          "Notify when a new employee is registered.",
      },
      {
        key: "projectStatus",
        title: "Project Status Updates",
        description:
          "Receive notifications about project changes.",
      },
    ],
  },
];

function NotificationSettings() {
  const [settings, setSettings] = useState(
    getNotificationSettings
  );

  const [isEditing, setIsEditing] =
    useState(false);

  const [message, setMessage] =
    useState("");

  const [error, setError] =
    useState("");

  // Calculate notification counts

  const totalNotifications =
    Object.keys(settings).length;

  const enabledNotifications =
    Object.values(settings).filter(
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
    try {
      saveNotificationSettings(settings);

      setIsEditing(false);

      setMessage(
        "Notification preferences saved successfully!"
      );

      setError("");

    } catch (error) {
      setError(
        "Unable to save notification preferences."
      );
    }
  };

  // Cancel editing

  const handleCancel = () => {
    setSettings(getNotificationSettings());

    setIsEditing(false);
    setMessage("");
    setError("");
  };

  // Reset defaults

  const handleReset = () => {
    const confirmed = window.confirm(
      "Reset all notification preferences?"
    );

    if (!confirmed) return;

    try {
      setSettings(resetNotificationSettings());

      setIsEditing(false);

      setMessage(
        "Default notification preferences restored."
      );

      setError("");

    } catch (error) {
      setError(
        "Unable to reset notification preferences."
      );
    }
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

      {notificationGroups.map((group) => {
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
                    checked={settings[item.key]}
                    disabled={!isEditing}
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
            >
              <X size={17} />
              Cancel
            </button>

            <button
              type="button"
              className="ws-ns-primary"
              onClick={handleSave}
            >
              <Save size={17} />
              Save Preferences
            </button>

          </div>

        )}

      </div>

    </div>
  );
}

export default NotificationSettings;