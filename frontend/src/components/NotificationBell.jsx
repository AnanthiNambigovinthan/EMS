import { useCallback, useEffect, useState } from "react";
import { Bell, Check, ExternalLink } from "lucide-react";
import { Link } from "react-router-dom";

import {
  getAdminNotificationsAPI,
  markAdminNotificationReadAPI,
} from "../api/communicationApi";

function NotificationBell() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    try {
      const result = await getAdminNotificationsAPI({ limit: 8 });
      setNotifications(result.notifications);
      setUnreadCount(result.unreadCount);
      setError("");
    } catch (requestError) {
      setError(requestError.message);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const poll = () => {
      getAdminNotificationsAPI({ limit: 8 })
        .then((result) => {
          if (!active) return;
          setNotifications(result.notifications);
          setUnreadCount(result.unreadCount);
          setError("");
        })
        .catch((requestError) => {
          if (active) setError(requestError.message);
        });
    };
    const initialTimer = window.setTimeout(poll, 0);
    const interval = window.setInterval(poll, 60000);
    return () => {
      active = false;
      window.clearTimeout(initialTimer);
      window.clearInterval(interval);
    };
  }, []);

  const markRead = async (id) => {
    try {
      await markAdminNotificationReadAPI(id);
      await refresh();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  return (
    <div className="admin-notification-center">
      <button
        type="button"
        className="admin-notification-trigger"
        aria-label={`Notifications, ${unreadCount} unread`}
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
      >
        <Bell size={20} />
        {unreadCount > 0 && (
          <span className="admin-notification-badge">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>
      {isOpen && (
        <div className="admin-notification-dropdown">
          <div className="admin-notification-dropdown-header">
            <strong>Notifications</strong>
            <span>{unreadCount} unread</span>
          </div>
          {error && <p className="admin-notification-error" role="alert">{error}</p>}
          {notifications.length === 0 ? (
            <p className="admin-notification-empty">No notifications yet.</p>
          ) : notifications.map((notification) => (
            <div
              className={`admin-notification-preview ${notification.isRead ? "" : "unread"}`}
              key={notification.id}
            >
              <div>
                <strong>{notification.title}</strong>
                <p>{notification.message}</p>
              </div>
              {!notification.isRead && (
                <button
                  type="button"
                  aria-label="Mark notification as read"
                  title="Mark as read"
                  onClick={() => markRead(notification.id)}
                >
                  <Check size={16} />
                </button>
              )}
            </div>
          ))}
          <Link
            to="/admin/notifications"
            className="admin-notification-view-all"
            onClick={() => setIsOpen(false)}
          >
            View all notifications <ExternalLink size={14} />
          </Link>
        </div>
      )}
    </div>
  );
}

export default NotificationBell;
