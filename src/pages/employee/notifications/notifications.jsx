
import { useMemo, useState, useEffect } from "react";
import { useSelector } from "react-redux";
import "./notifications.css";

const STORAGE_KEY = "employee_read_notifications";

const filters = [
  "All",
  "Unread",
  "Announcements",
  "Events",
  "Holidays",
  "General",
];

function Notifications() {
  // Get announcements from Redux
  const announcements = useSelector(
    (state) => state.announcements?.announcements || []
  );

  const [activeFilter, setActiveFilter] = useState("All");
  const [search, setSearch] = useState("");

  // Load read notification IDs
  const [readIds, setReadIds] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      const parsed = saved ? JSON.parse(saved) : [];

      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  });

  // Save read status in LocalStorage
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(readIds)
      );
    } catch (error) {
      console.error("Unable to save notification status:", error);
    }
  }, [readIds]);

  // Convert published announcements into notifications
  const notifications = useMemo(() => {
    return announcements
      .filter((item) => {
        const status = String(item.status || "Published")
          .trim()
          .toLowerCase();

        return ["published", "active"].includes(status);
      })
      .map((item, index) => {
        const category = String(
          item.category || item.type || "General"
        ).trim();

        const categoryLower = category.toLowerCase();

        let icon = "📢";
        let color = "blue";

        if (categoryLower.includes("event")) {
          icon = "🎉";
          color = "green";
        } else if (categoryLower.includes("holiday")) {
          icon = "🎄";
          color = "purple";
        } else if (categoryLower.includes("attendance")) {
          icon = "⏰";
          color = "orange";
        } else if (categoryLower.includes("task")) {
          icon = "📝";
          color = "blue";
        }

        const id = String(
          item.id ?? `announcement-${index}`
        );

        return {
          id,
          title: item.title || "New Announcement",
          message:
            item.message ||
            item.description ||
            "No additional details available.",
          category,
          priority: item.priority || "Normal",
          date: item.date || item.createdAt || "",
          icon,
          color,
          unread: !readIds.includes(id),
        };
      })
      .sort((a, b) => {
        const dateA = new Date(a.date).getTime();
        const dateB = new Date(b.date).getTime();

        const validA = Number.isFinite(dateA);
        const validB = Number.isFinite(dateB);

        if (!validA && !validB) return 0;
        if (!validA) return 1;
        if (!validB) return -1;

        return dateB - dateA;
      });
  }, [announcements, readIds]);

  // Summary counts
  const totalCount = notifications.length;

  const unreadCount = notifications.filter(
    (item) => item.unread
  ).length;

  const eventCount = notifications.filter((item) =>
    item.category.toLowerCase().includes("event")
  ).length;

  const holidayCount = notifications.filter((item) =>
    item.category.toLowerCase().includes("holiday")
  ).length;

  // Search and filter notifications
  const filteredNotifications = useMemo(() => {
    return notifications.filter((item) => {
      const category = item.category.toLowerCase();

      let matchesFilter = true;

      switch (activeFilter) {
        case "Unread":
          matchesFilter = item.unread;
          break;

        case "Announcements":
          matchesFilter = category.includes("announcement");
          break;

        case "Events":
          matchesFilter = category.includes("event");
          break;

        case "Holidays":
          matchesFilter = category.includes("holiday");
          break;

        case "General":
          matchesFilter = category === "general";
          break;

        default:
          matchesFilter = true;
      }

      const searchText = [
        item.title,
        item.message,
        item.category,
        item.priority,
      ]
        .join(" ")
        .toLowerCase();

      const matchesSearch = searchText.includes(
        search.trim().toLowerCase()
      );

      return matchesFilter && matchesSearch;
    });
  }, [notifications, activeFilter, search]);

  // Mark notification as read
  const markAsRead = (id) => {
    setReadIds((previous) =>
      previous.includes(id)
        ? previous
        : [...previous, id]
    );
  };

  // Toggle read / unread
  const toggleRead = (id) => {
    setReadIds((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );
  };

  // Mark all as read
  const markAllAsRead = () => {
    setReadIds((previous) => [
      ...new Set([
        ...previous,
        ...notifications.map((item) => item.id),
      ]),
    ]);
  };

  // Upcoming events and holidays
  const upcomingItems = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return notifications
      .filter((item) => {
        const category = item.category.toLowerCase();
        const isEvent =
          category.includes("event") ||
          category.includes("holiday");

        const date = new Date(item.date);

        if (!isEvent || !Number.isFinite(date.getTime())) {
          return false;
        }

        date.setHours(0, 0, 0, 0);

        return date >= today;
      })
      .sort(
        (a, b) => new Date(a.date) - new Date(b.date)
      )
      .slice(0, 4);
  }, [notifications]);

  // Format date
  const formatDate = (dateValue) => {
    if (!dateValue) return "Recently published";

    const date = new Date(dateValue);

    if (!Number.isFinite(date.getTime())) {
      return String(dateValue);
    }

    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  // Event date details
  const getEventDate = (dateValue) => {
    const date = new Date(dateValue);

    return {
      day: date.getDate(),
      month: date.toLocaleDateString("en-IN", {
        month: "short",
      }),
    };
  };

  // Icon styles
  const getIconStyle = (color) => {
    const styles = {
      blue: "notification-blue",
      green: "notification-green",
      orange: "notification-orange",
      purple: "notification-purple",
    };

    return styles[color] || styles.blue;
  };

  return (
    <div className="notifications-page">

      {/* PAGE HEADER */}
      <header className="notifications-header">
        <div className="notifications-heading">
          <div className="notifications-title-row">
            <h1>Notifications</h1>

            {unreadCount > 0 && (
              <span className="notification-count">
                {unreadCount} New
              </span>
            )}
          </div>

          <p>
            Stay updated with announcements, company events,
            holidays and important updates.
          </p>
        </div>

        <button
          className="notification-btn"
          onClick={markAllAsRead}
          disabled={unreadCount === 0}
        >
          ✓ Mark all as read
        </button>
      </header>

      {/* SUMMARY CARDS */}
      <section className="notification-summary">

        <div className="notification-summary-card">
          <div>
            <p>Total Notifications</p>
            <h2>{totalCount}</h2>
            <span>Published announcements</span>
          </div>

          <div className="notification-summary-icon summary-blue">
            <span>🔔</span>
          </div>
        </div>

        <div className="notification-summary-card">
          <div>
            <p>Unread Notifications</p>
            <h2>{unreadCount}</h2>
            <span>Awaiting your attention</span>
          </div>

          <div className="notification-summary-icon summary-orange">
            <span>📩</span>
          </div>
        </div>

        <div className="notification-summary-card">
          <div>
            <p>Company Events</p>
            <h2>{eventCount}</h2>
            <span>Event announcements</span>
          </div>

          <div className="notification-summary-icon summary-green">
            <span>🎉</span>
          </div>
        </div>

        <div className="notification-summary-card">
          <div>
            <p>Holiday Updates</p>
            <h2>{holidayCount}</h2>
            <span>Holiday announcements</span>
          </div>

          <div className="notification-summary-icon summary-purple">
            <span>🎄</span>
          </div>
        </div>

      </section>

      {/* MAIN LAYOUT */}
      <div className="notifications-layout">

        {/* NOTIFICATION PANEL */}
        <section className="notification-panel">

          {/* PANEL HEADER */}
          <div className="notification-panel-header">

            <div className="notification-panel-title">
              <div>
                <h2>Recent Notifications</h2>
                <p>
                  Updates published by your administrator
                </p>
              </div>

              <span className="notification-total">
                {filteredNotifications.length} Notifications
              </span>
            </div>

            {/* SEARCH */}
            <div className="notification-search-wrapper">
              <span className="search-icon">⌕</span>

              <input
                type="search"
                className="notification-search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search notifications..."
              />

              {search && (
                <button
                  className="clear-search"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                >
                  ×
                </button>
              )}
            </div>

            {/* FILTERS */}
            <div className="notification-filters">
              {filters.map((filter) => (
                <button
                  key={filter}
                  className={`notification-filter ${
                    activeFilter === filter ? "active" : ""
                  }`}
                  onClick={() => setActiveFilter(filter)}
                >
                  {filter}

                  {filter === "Unread" && unreadCount > 0 && (
                    <span className="filter-count">
                      {unreadCount}
                    </span>
                  )}
                </button>
              ))}
            </div>

          </div>

          {/* NOTIFICATION LIST */}
          <div className="notification-list">

            {filteredNotifications.length > 0 ? (
              filteredNotifications.map((notification) => (
                <article
                  key={notification.id}
                  className={`notification-item ${
                    notification.unread ? "unread" : ""
                  }`}
                >

                  {/* ICON */}
                  <div
                    className={`notification-icon ${getIconStyle(
                      notification.color
                    )}`}
                  >
                    {notification.icon}
                  </div>

                  {/* CONTENT */}
                  <div className="notification-content">

                    <div className="notification-title-row">
                      <h3 className="notification-title">
                        {notification.title}
                      </h3>

                      {notification.unread && (
                        <span
                          className="notification-unread-dot"
                          title="Unread"
                        />
                      )}

                      {String(notification.priority).toLowerCase() ===
                        "important" && (
                        <span className="notification-priority">
                          Important
                        </span>
                      )}
                    </div>

                    <p className="notification-message">
                      {notification.message}
                    </p>

                    {/* META */}
                    <div className="notification-meta">

                      <div className="notification-meta-left">
                        <span className="notification-time">
                          🕒 {formatDate(notification.date)}
                        </span>

                        <span className="notification-category">
                          {notification.category}
                        </span>
                      </div>

                      <div className="notification-actions">
                        <button
                          className="mark-read-btn"
                          onClick={() =>
                            toggleRead(notification.id)
                          }
                        >
                          {notification.unread
                            ? "✓ Mark as read"
                            : "Mark as unread"}
                        </button>
                      </div>

                    </div>

                  </div>

                </article>
              ))
            ) : (

              /* EMPTY STATE */
              <div className="notification-empty">

                <div className="notification-empty-icon">
                  🔔
                </div>

                <h3>
                  {notifications.length === 0
                    ? "No announcements yet"
                    : "No notifications found"}
                </h3>

                <p>
                  {notifications.length === 0
                    ? "When your administrator publishes an announcement, it will automatically appear here."
                    : "Try changing your search or selecting another category."}
                </p>

                {(search || activeFilter !== "All") && (
                  <button
                    className="notification-action-btn"
                    onClick={() => {
                      setSearch("");
                      setActiveFilter("All");
                    }}
                  >
                    Clear filters
                  </button>
                )}

              </div>
            )}

          </div>
        </section>

        {/* RIGHT SIDEBAR */}
        <aside className="notification-sidebar">

          {/* UPCOMING EVENTS */}
          <section className="notification-sidebar-card">

            <div className="notification-sidebar-header">
              <div>
                <h2>Upcoming Events</h2>
                <p>Company calendar updates</p>
              </div>

              <span>📅</span>
            </div>

            {upcomingItems.length > 0 ? (
              upcomingItems.map((item) => {
                const eventDate = getEventDate(item.date);

                const isHoliday = item.category
                  .toLowerCase()
                  .includes("holiday");

                return (
                  <div
                    className="upcoming-event"
                    key={item.id}
                  >
                    <div
                      className={`event-date ${
                        isHoliday ? "event-purple" : "event-blue"
                      }`}
                    >
                      <strong>{eventDate.day}</strong>
                      <small>{eventDate.month}</small>
                    </div>

                    <div className="event-details">
                      <h3>{item.title}</h3>
                      <p>{item.category}</p>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="sidebar-empty">
                <span>📅</span>
                <p>No upcoming events available.</p>
              </div>
            )}

          </section>

          {/* DAILY REMINDERS */}
          <section className="notification-sidebar-card">

            <div className="notification-sidebar-header">
              <div>
                <h2>Daily Reminders</h2>
                <p>Stay on top of your work</p>
              </div>

              <span>⏰</span>
            </div>

            <div className="daily-reminder">
              <div className="daily-reminder-icon">
                <span>🕘</span>
              </div>

              <div>
                <h3>Attendance Reminder</h3>
                <p>
                  Remember to check in and check out on time.
                </p>
              </div>
            </div>

            <div className="daily-reminder">
              <div className="daily-reminder-icon">
                <span>📋</span>
              </div>

              <div>
                <h3>Task Updates</h3>
                <p>
                  Check your assigned tasks and pending activities.
                </p>
              </div>
            </div>

            <div className="daily-reminder">
              <div className="daily-reminder-icon">
                <span>📢</span>
              </div>

              <div>
                <h3>Company Updates</h3>
                <p>
                  Stay informed about the latest announcements.
                </p>
              </div>
            </div>

          </section>

          {/* NOTIFICATION PREFERENCES */}
          <section className="notification-sidebar-card">

            <div className="notification-sidebar-header">
              <div>
                <h2>Notification Preferences</h2>
                <p>Notification information</p>
              </div>

              <span>⚙️</span>
            </div>

            <div className="notification-preference">
              <span>Company Announcements</span>
              <span className="preference-enabled">
                Available
              </span>
            </div>

            <div className="notification-preference">
              <span>Company Events</span>
              <span className="preference-enabled">
                Available
              </span>
            </div>

            <div className="notification-preference">
              <span>Holiday Updates</span>
              <span className="preference-enabled">
                Available
              </span>
            </div>

          </section>

        </aside>

      </div>

      {/* FOOTER INFORMATION */}
      <div className="notification-info">
        <div className="notification-info-icon">
          ℹ️
        </div>

        <div>
          <h3>Notification Information</h3>
          <p>
            All notifications displayed here are published by
            your administrator. You can manage your read and
            unread status, but you cannot create or delete
            official company announcements.
          </p>
        </div>
      </div>

    </div>
  );
}

export default Notifications;
