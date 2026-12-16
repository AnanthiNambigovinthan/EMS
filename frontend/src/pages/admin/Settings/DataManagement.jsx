import { Link } from "react-router-dom";
import {
  AlertTriangle,
  BarChart3,
  Database,
  Download,
  HardDriveDownload,
  Upload,
} from "lucide-react";

import "./DataManagement.css";

function DataManagement() {
  return (
    <div className="ws-data-management">
      <div className="ws-dm-header">
        <div className="ws-dm-heading">
          <div className="ws-dm-main-icon">
            <Database size={27} />
          </div>
          <div>
            <h2>Data Management</h2>
            <p>
              Export filtered reports or review database backup guidance.
            </p>
          </div>
        </div>
      </div>

      <div className="ws-dm-section">
        <h3>Export Application Reports</h3>
        <p>
          Use Reports &amp; Analytics to export authorized, filtered database
          reports in the available formats.
        </p>
        <div className="ws-dm-backup-grid">
          <div className="ws-dm-backup-card">
            <div className="ws-dm-backup-icon">
              <BarChart3 size={30} />
            </div>
            <h3>Reports &amp; Analytics</h3>
            <p>
              Choose a report, apply filters, preview the results, and export
              only the displayed report data.
            </p>
            <Link
              to="/admin/reports"
              className="ws-dm-primary-btn"
            >
              <Download size={18} />
              Open Reports
            </Link>
          </div>
        </div>
      </div>

      <div className="ws-dm-section">
        <h3>Database Backup &amp; Restore</h3>
        <p>
          Browser storage is not a backup of the shared worksync_dev database.
          Database backup and restoration are managed by an authorized database
          administrator.
        </p>

        <div className="ws-dm-backup-grid">
          <div className="ws-dm-backup-card">
            <div className="ws-dm-backup-icon">
              <HardDriveDownload size={30} />
            </div>
            <h3>Database Backup</h3>
            <p>
              No database backup is created or downloaded from this panel.
            </p>
            <button
              type="button"
              className="ws-dm-primary-btn"
              disabled
            >
              <Download size={18} />
              Backup Unavailable
            </button>
          </div>

          <div className="ws-dm-backup-card">
            <div className="ws-dm-backup-icon blue">
              <Upload size={30} />
            </div>
            <h3>Restore Database</h3>
            <p>
              Unrestricted restore, reset, and delete-all actions are not
              available in the admin panel.
            </p>
            <button
              type="button"
              className="ws-dm-secondary-btn"
              disabled
            >
              <Upload size={18} />
              Restore Unavailable
            </button>
          </div>
        </div>
      </div>

      <div className="ws-dm-warning">
        <AlertTriangle size={23} />
        <div>
          <h4>Important Information</h4>
          <p>
            Report exports contain only fields exposed by the selected report.
            Keep downloaded files private. For backups or recovery of shared
            database records, contact an authorized database administrator.
          </p>
        </div>
      </div>
    </div>
  );
}

export default DataManagement;
