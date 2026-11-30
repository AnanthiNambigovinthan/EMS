import { useState, useRef } from "react";

import {
  Database,
  Users,
  Building2,
  Clock,
  CalendarDays,
  FolderKanban,
  ClipboardList,
  Download,
  Upload,
  HardDriveDownload,
  CircleCheck,
  AlertTriangle,
  RefreshCw,
  FileJson,
  X,
} from "lucide-react";

import {
  dataModules,
  getRecordCount,
  exportModuleData,
  createBackup,
  validateBackup,
  restoreBackup,
} from "../../../data/dataManagementStorage.js";

import "./DataManagement.css";

// Module icons

const moduleIcons = {
  employees: Users,
  departments: Building2,
  attendance: Clock,
  leaves: CalendarDays,
  projects: FolderKanban,
  tasks: ClipboardList,
};

function DataManagement() {
  const fileInputRef = useRef(null);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [backupFile, setBackupFile] =
    useState(null);

  const [backupData, setBackupData] =
    useState(null);

  const [records, setRecords] = useState(() =>
    dataModules.map((module) => ({
      ...module,
      count: getRecordCount(module.key),
    }))
  );

  // Refresh records

  const refreshRecords = () => {
    setRecords(
      dataModules.map((module) => ({
        ...module,
        count: getRecordCount(module.key),
      }))
    );
  };

  // Total records

  const totalRecords = records.reduce(
    (total, module) => total + module.count,
    0
  );

  // Export individual data

  const handleExport = (module) => {
    setMessage("");
    setError("");

    try {
      exportModuleData(module);

      setMessage(
        `${module.name} exported successfully!`
      );

    } catch (error) {
      setError(error.message);
    }
  };

  // Create backup

  const handleBackup = () => {
    setMessage("");
    setError("");

    try {
      createBackup();

      setMessage(
        "Application data backup downloaded successfully!"
      );

    } catch (error) {
      setError("Unable to create backup.");
    }
  };

  // Select backup file

  const handleFileChange = async (e) => {
    const file = e.target.files[0];

    setMessage("");
    setError("");
    setBackupData(null);
    setBackupFile(null);

    if (!file) return;

    try {
      if (!file.name.toLowerCase().endsWith(".json")) {
        throw new Error(
          "Please select a JSON backup file."
        );
      }

      if (file.size > 5 * 1024 * 1024) {
        throw new Error(
          "Backup file must be smaller than 5 MB."
        );
      }

      const text = await file.text();

      const data = JSON.parse(text);

      if (!validateBackup(data)) {
        throw new Error(
          "This is not a valid WorkSphere backup."
        );
      }

      setBackupFile(file);
      setBackupData(data);

    } catch (error) {
      setError(error.message);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  // Remove selected file

  const handleRemoveFile = () => {
    setBackupFile(null);
    setBackupData(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Restore backup

  const handleRestore = () => {
    if (!backupData) return;

    const confirmed = window.confirm(
      "Restoring this backup will overwrite matching saved data. Do you want to continue?"
    );

    if (!confirmed) return;

    try {
      const count = restoreBackup(backupData);

      refreshRecords();
      handleRemoveFile();

      setError("");

      setMessage(
        `${count} data sections restored. Refresh the application to load restored data.`
      );

    } catch (error) {
      setError(
        "Unable to restore backup: " +
        error.message
      );
    }
  };

  return (
    <div className="ws-data-management">

      {/* Header */}

      <div className="ws-dm-header">

        <div className="ws-dm-heading">

          <div className="ws-dm-main-icon">
            <Database size={27} />
          </div>

          <div>
            <h2>Data Management</h2>

            <p>
              Export, back up and restore
              application data.
            </p>
          </div>

        </div>

        <button
          type="button"
          className="ws-dm-secondary-btn"
          onClick={refreshRecords}
        >
          <RefreshCw size={17} />
          Refresh
        </button>

      </div>

      {/* Messages */}

      {message && (
        <div
          className="ws-dm-success"
          role="status"
        >
          <CircleCheck size={20} />
          {message}
        </div>
      )}

      {error && (
        <div
          className="ws-dm-error"
          role="alert"
        >
          <AlertTriangle size={20} />
          {error}
        </div>
      )}

      {/* Summary Cards */}

      <div className="ws-dm-stats">

        <div className="ws-dm-stat">
          <p>Data Modules</p>
          <h2>{records.length}</h2>
        </div>

        <div className="ws-dm-stat">
          <p>Total Stored Records</p>
          <h2>{totalRecords}</h2>
        </div>

        <div className="ws-dm-stat">
          <p>Storage Type</p>
          <h2>LocalStorage</h2>
        </div>

      </div>

      {/* Export Section */}

      <div className="ws-dm-section">

        <h3>Export Application Data</h3>

        <p>
          Download individual module records
          in JSON format.
        </p>

        <div className="ws-dm-export-list">

          {records.map((module) => {
            const Icon =
              moduleIcons[module.id] || Database;

            return (
              <div
                className="ws-dm-export-row"
                key={module.id}
              >

                <div className="ws-dm-export-icon">
                  <Icon size={23} />
                </div>

                <div className="ws-dm-export-info">

                  <h4>{module.name}</h4>

                  <p>
                    {module.count} stored records
                  </p>

                </div>

                <button
                  type="button"
                  className="ws-dm-export-btn"
                  onClick={() =>
                    handleExport(module)
                  }
                >
                  <Download size={17} />
                  Export JSON
                </button>

              </div>
            );
          })}

        </div>

      </div>

      {/* Backup and Restore */}

      <div className="ws-dm-section">

        <h3>Backup & Restore</h3>

        <p>
          Create a backup of supported application
          data or restore a previous backup.
        </p>

        <div className="ws-dm-backup-grid">

          {/* Create Backup */}

          <div className="ws-dm-backup-card">

            <div className="ws-dm-backup-icon">
              <HardDriveDownload size={30} />
            </div>

            <h3>Create Backup</h3>

            <p>
              Download supported application
              records and settings into a single
              JSON file.
            </p>

            <button
              type="button"
              className="ws-dm-primary-btn"
              onClick={handleBackup}
            >
              <Download size={18} />
              Download Backup
            </button>

          </div>

          {/* Restore Backup */}

          <div className="ws-dm-backup-card">

            <div className="ws-dm-backup-icon blue">
              <Upload size={30} />
            </div>

            <h3>Restore Backup</h3>

            <p>
              Upload a previously downloaded
              WorkSphere backup file.
            </p>

            <input
              type="file"
              accept=".json,application/json"
              ref={fileInputRef}
              onChange={handleFileChange}
              hidden
            />

            <button
              type="button"
              className="ws-dm-secondary-btn"
              onClick={() =>
                fileInputRef.current?.click()
              }
            >
              <FileJson size={18} />
              Choose Backup File
            </button>

            {backupFile && (

              <div className="ws-dm-selected-file">

                <FileJson size={20} />

                <span>{backupFile.name}</span>

                <button
                  type="button"
                  aria-label="Remove backup file"
                  onClick={handleRemoveFile}
                >
                  <X size={17} />
                </button>

              </div>

            )}

            {backupData && (

              <button
                type="button"
                className="ws-dm-primary-btn"
                onClick={handleRestore}
              >
                <Upload size={18} />
                Restore Data
              </button>

            )}

          </div>

        </div>

      </div>

      {/* Warning */}

      <div className="ws-dm-warning">

        <AlertTriangle size={23} />

        <div>
          <h4>Important Information</h4>

          <p>
            Restoring a backup may overwrite existing
            records. Download a current backup before
            restoring data. Keep exported files private
            because they may contain employee information.
            Login accounts and passwords are not included.
          </p>
        </div>

      </div>

    </div>
  );
}

export default DataManagement;