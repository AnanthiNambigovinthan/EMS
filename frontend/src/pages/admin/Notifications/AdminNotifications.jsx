import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Bell, CheckCheck, LoaderCircle } from "lucide-react";

import {
  fetchAdminNotifications,
  markAdminNotificationRead,
  markAllAdminNotificationsRead,
} from "../../../redux/features/notifications/notificationSlice";

import "./AdminNotifications.css";

function formatDate(value) {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : date.toLocaleString();
}

function AdminNotifications() {
  const dispatch = useDispatch();
  const {
    notifications,
    totalCount,
    unreadCount,
    loading,
    saving,
    error,
  } = useSelector((state) => state.notifications);
  const [search, setSearch] = useState("");
  const [readFilter, setReadFilter] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    dispatch(fetchAdminNotifications({
      search: search.trim(),
      read: readFilter === "" ? undefined : readFilter === "read",
      limit: 50,
    }));
  }, [dispatch, search, readFilter]);

  const markRead = async (id) => {
    try {
      await dispatch(markAdminNotificationRead(id)).unwrap();
      await dispatch(fetchAdminNotifications({
        search: search.trim(),
        read: readFilter === "" ? undefined : readFilter === "read",
        limit: 50,
      })).unwrap();
      setSuccessMessage("Notification marked as read.");
    } catch {
      setSuccessMessage("");
    }
  };

  const markAllRead = async () => {
    try {
      await dispatch(markAllAdminNotificationsRead()).unwrap();
      await dispatch(fetchAdminNotifications({
        search: search.trim(),
        read: readFilter === "" ? undefined : readFilter === "read",
        limit: 50,
      })).unwrap();
      setSuccessMessage("All notifications marked as read.");
    } catch {
      setSuccessMessage("");
    }
  };

  return (
    <section className="ws-admin-notifications">
      <header className="ws-an-header">
        <div>
          <h1>Notifications</h1>
          <p>Review and manage notifications for the admin account.</p>
        </div>
        <button
          type="button"
          className="ws-an-mark-all"
          onClick={markAllRead}
          disabled={saving || unreadCount === 0}
        >
          <CheckCheck size={18} />
          Mark all as read
        </button>
      </header>

      <div className="ws-an-stats">
        <div><span>Total notifications</span><strong>{totalCount}</strong></div>
        <div><span>Unread</span><strong>{unreadCount}</strong></div>
      </div>

      {successMessage && (
        <div className="ws-an-success" role="status">{successMessage}</div>
      )}
      {error && <div className="ws-an-error" role="alert">{error}</div>}

      <div className="ws-an-toolbar">
        <label>
          <span className="ws-an-sr-only">Search notifications</span>
          <input
            type="search"
            placeholder="Search notifications..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        <select
          aria-label="Filter notifications by read status"
          value={readFilter}
          onChange={(event) => setReadFilter(event.target.value)}
        >
          <option value="">All notifications</option>
          <option value="unread">Unread</option>
          <option value="read">Read</option>
        </select>
      </div>

      <div className="ws-an-list" aria-live="polite">
        {loading ? (
          <div className="ws-an-state">
            <LoaderCircle className="ws-an-spinner" size={22} />
            Loading notifications...
          </div>
        ) : notifications.length === 0 ? (
          <div className="ws-an-state">
            <Bell size={30} />
            <strong>No notifications found</strong>
            <span>New notifications will appear here.</span>
          </div>
        ) : notifications.map((notification) => (
          <article
            className={`ws-an-item ${notification.isRead ? "read" : "unread"}`}
            key={notification.id}
          >
            <div className="ws-an-item-icon"><Bell size={19} /></div>
            <div className="ws-an-item-content">
              <div className="ws-an-item-title">
                <h2>{notification.title}</h2>
                {!notification.isRead && <span className="ws-an-unread-label">Unread</span>}
              </div>
              <p>{notification.message}</p>
              <div className="ws-an-item-meta">
                <span>{notification.notificationType || "General"}</span>
                <time dateTime={notification.createdAt || undefined}>
                  {formatDate(notification.createdAt)}
                </time>
              </div>
            </div>
            {!notification.isRead && (
              <button
                type="button"
                className="ws-an-mark-one"
                onClick={() => markRead(notification.id)}
                disabled={saving}
              >
                Mark read
              </button>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}

export default AdminNotifications;
