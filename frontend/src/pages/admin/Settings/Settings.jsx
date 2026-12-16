import { useState } from "react";

import {
  UserRound,
  Building2,
  ShieldCheck,
  Clock,
  CalendarDays,
  Bell,
  Database,
  Info,
  ChevronRight,
  Settings as SettingsIcon,
  ArrowLeft,
} from "lucide-react";

import AdminProfile from "./AdminProfile";
import CompanySettings from "./CompanySettings";
import SecuritySettings from "./SecuritySettings";
import AttendanceSettings from "./AttendanceSettings";
import LeaveSettings from "./LeaveSettings";
import NotificationSettings from "./NotificationSettings";
import DataManagement from "./DataManagement";
import "./Settings.css";

// ======================================
// SETTINGS MENU
// ======================================

const settingsMenu = [
  {
    id: "profile",
    title: "Admin Profile",
    description: "Manage your personal information and profile photo",
    icon: UserRound,
    color: "teal",
  },
  {
    id: "company",
    title: "Company Settings",
    description: "Manage company details, logo and contact information",
    icon: Building2,
    color: "blue",
  },
  {
    id: "security",
    title: "Security Settings",
    description: "Manage your password and account security",
    icon: ShieldCheck,
    color: "green",
  },
  {
    id: "attendance",
    title: "Attendance Settings",
    description: "Configure working hours and office working days",
    icon: Clock,
    color: "orange",
  },
  {
    id: "leave",
    title: "Leave Settings",
    description: "Configure leave types and annual leave limits",
    icon: CalendarDays,
    color: "purple",
  },
  {
    id: "notifications",
    title: "Notification Settings",
    description: "Manage task, leave and announcement preferences",
    icon: Bell,
    color: "pink",
  },
  {
    id: "data",
    title: "Data Management",
    description: "Export and manage application data",
    icon: Database,
    color: "indigo",
  },
  {
    id: "about",
    title: "About Application",
    description: "View application information and technologies",
    icon: Info,
    color: "cyan",
  },
];

// ======================================
// MAIN SETTINGS COMPONENT
// ======================================

function Settings() {
  const [activeSection, setActiveSection] =
    useState(null);

  const selectedSection = settingsMenu.find(
    (item) => item.id === activeSection
  );

  const SelectedIcon = selectedSection?.icon;

  // ======================================
  // RENDER SETTINGS CONTENT
  // ======================================

 const renderContent = () => {
  switch (activeSection) {

    case "profile":
      return <AdminProfile />;

    case "company":
      return <CompanySettings />;

    case "security":
      return <SecuritySettings />;

    case "attendance":
      return <AttendanceSettings />;
    
    case "leave":
      return <LeaveSettings />;

    case "data":
      return <DataManagement />;
    case "notifications":
      return <NotificationSettings />;
    case "about":
        return (
          <div className="ws-settings-about">

            <div className="ws-settings-about-logo">
              <Building2 size={38} />
            </div>

            <h2>WorkSphere</h2>

            <p>
              Employee Management System
            </p>

            <div className="ws-settings-about-grid">

              <div>
                <small>Application Name</small>
                <h4>WorkSphere</h4>
              </div>

              <div>
                <small>Application Type</small>
                <h4>Employee Management System</h4>
              </div>

              <div>
                <small>Frontend</small>
                <h4>React JS</h4>
              </div>

              <div>
                <small>State Management</small>
                <h4>Redux Toolkit</h4>
              </div>

              <div>
                <small>Data Storage</small>
                <h4>FastAPI + MySQL (module-dependent)</h4>
              </div>

              <div>
                <small>Build Tool</small>
                <h4>Vite</h4>
              </div>

            </div>

          </div>
        );

      default:
        return (
          <div className="ws-settings-placeholder">

            <div className="ws-settings-placeholder-icon">
              <SettingsIcon size={38} />
            </div>

            <h3>
              {selectedSection?.title}
            </h3>

            <p>
              This settings section will be configured
              in the next implementation step.
            </p>

          </div>
        );
    }
  };

  return (
    <div className="ws-settings">

      {/* PAGE HEADER */}

      <div className="ws-settings-heading">

        <div>

          <h1>Settings</h1>

          <p>
            Manage your account and organization preferences
          </p>

        </div>

        <div className="ws-settings-admin-badge">

          <ShieldCheck size={18} />

          <span>Administrator</span>

        </div>

      </div>

      {/* SETTINGS BANNER */}

      <div className="ws-settings-banner">

        <div className="ws-settings-banner-icon">

          <SettingsIcon size={34} />

        </div>

        <div>

          <h2>Application Settings</h2>

          <p>
            Customize and manage your WorkSphere
            application from one place.
          </p>

        </div>

      </div>

      {/* SETTINGS MENU */}

      {!activeSection && (

        <div className="ws-settings-grid">

          {settingsMenu.map((item) => {
            const Icon = item.icon;

            return (
              <button
                type="button"
                key={item.id}
                className={`ws-settings-card ${item.color}`}
                onClick={() =>
                  setActiveSection(item.id)
                }
              >

                {/* SETTINGS ICON */}

                <div className="ws-settings-card-icon">

                  <Icon size={27} />

                </div>

                {/* SETTINGS TITLE */}

                <div className="ws-settings-card-content">

                  <h3>
                    {item.title}
                  </h3>

                  <p>
                    {item.description}
                  </p>

                </div>

                {/* CARD FOOTER */}

                <div className="ws-settings-card-footer">

                  <span>
                    Manage Settings
                  </span>

                  <ChevronRight size={19} />

                </div>

              </button>
            );
          })}

        </div>

      )}

      {/* SELECTED SETTINGS SECTION */}

      {activeSection && selectedSection && (

        <div className="ws-settings-section">

          {/* BACK BUTTON */}

          <button
            type="button"
            className="ws-settings-back"
            onClick={() =>
              setActiveSection(null)
            }
          >

            <ArrowLeft size={18} />

            Back to Settings

          </button>

          {/* SETTINGS CONTENT CARD */}

          <div className="ws-settings-content-card">

            <div className="ws-settings-content-header">

              <div
                className={`ws-settings-card-icon ${selectedSection.color}`}
              >

                <SelectedIcon size={26} />

              </div>

              <div>

                <h2>
                  {selectedSection.title}
                </h2>

                <p>
                  {selectedSection.description}
                </p>

              </div>

            </div>

            {/* RENDER SELECTED COMPONENT */}

            <div className="ws-settings-content-body">

              {renderContent()}

            </div>

          </div>

        </div>

      )}

      {/* PAGE FOOTER */}

      <div className="ws-settings-footer">

        <SettingsIcon size={16} />

        <span>
          WorkSphere — Employee Management System
        </span>

      </div>

    </div>
  );
}

export default Settings;