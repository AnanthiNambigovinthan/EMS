
import { useEffect, useMemo, useState } from "react";

import {
  getEmployeeNotificationsAPI,
  getEmployeeAnnouncementsAPI,
  markEmployeeNotificationReadAPI,
  markAllEmployeeNotificationsReadAPI,
  markEmployeeAnnouncementReadAPI,
} from "../../../api/employeeNotificationApi";

import "./notifications.css";


const filters = [
  "All",
  "Unread",
  "Announcements",
  "Events",
  "Holidays",
  "General",
];


function Notifications() {
  // ========================================
  // STATE MANAGEMENT
  // ========================================

  const [notificationRecords, setNotificationRecords] = useState([]);
  const [announcementRecords, setAnnouncementRecords] = useState([]);

  const [activeFilter, setActiveFilter] = useState("All");
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [refreshKey, setRefreshKey] = useState(0);


  // ========================================
  // FETCH EMPLOYEE NOTIFICATIONS
  // ========================================

  useEffect(() => {
    let active = true;

    const loadNotifications = async () => {
      setLoading(true);
      setError("");

      try {
        const results = await Promise.allSettled([
          getEmployeeNotificationsAPI(),
          getEmployeeAnnouncementsAPI(),
        ]);

        if (!active) return;

        const [notificationResult, announcementResult] = results;

        const errors = [];

        // Employee notifications
        if (notificationResult.status === "fulfilled") {
          setNotificationRecords(
            notificationResult.value?.notifications || []
          );
        } else {
          setNotificationRecords([]);
          errors.push(
            notificationResult.reason?.message ||
              "Unable to load employee notifications."
          );
        }

        // Employee announcements
        if (announcementResult.status === "fulfilled") {
          setAnnouncementRecords(
            Array.isArray(announcementResult.value)
              ? announcementResult.value
              : []
          );
        } else {
          setAnnouncementRecords([]);
          errors.push(
            announcementResult.reason?.message ||
              "Unable to load company announcements."
          );
        }

        if (errors.length > 0) {
          setError(errors.join(" "));
        }

      } catch (err) {
        if (active) {
          setError(
            err.message || "Unable to load notifications."
          );
        }

      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadNotifications();

    return () => {
      active = false;
    };

  }, [refreshKey]);


  // ========================================
  // CONVERT BACKEND DATA FOR EXISTING UI
  // ========================================

  const notifications = useMemo(() => {

    const linkedNotificationIds = new Set();

    // Convert announcements
    const announcementItems = announcementRecords.map((item) => {

      const announcementId = item.id;

      // Find the notification generated when this
      // announcement was published.
      const linkedNotification = notificationRecords.find(
        (notification) => {

          const type = String(
            notification.notificationType ||
            notification.notification_type ||
            ""
          ).toLowerCase();

          const message = String(notification.message || "");

          return (
            type === "announcement_published" &&
            message.startsWith(
              `Announcement #${announcementId}:`
            )
          );
        }
      );

      if (linkedNotification) {
        linkedNotificationIds.add(linkedNotification.id);
      }

      const category = String(
        item.category || "General"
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
      }

      const announcementIsRead =
        item.isRead ?? item.is_read ?? false;

      const notificationIsRead = linkedNotification
        ? linkedNotification.isRead ??
          linkedNotification.is_read ??
          false
        : true;

      return {
        id: `announcement-${announcementId}`,
        recordId: announcementId,

        notificationId: linkedNotification?.id ?? null,
        notificationIsRead,

        source: "announcement",

        title: item.title,
        message: item.description,

        category,
        priority: item.priority || "Medium",

        date:
          item.announcementDate ||
          item.announcement_date,

        eventDate:
          item.eventDate ||
          item.event_date,

        unread:
          !announcementIsRead ||
          !notificationIsRead,

        icon,
        color,
      };
    });


    // Convert normal employee notifications.
    // Linked announcement notifications are not added
    // again, to prevent duplicate announcement cards.

    const normalNotifications = notificationRecords
      .filter(
        (item) => !linkedNotificationIds.has(item.id)
      )
      .map((item) => {

        const type = String(
          item.notificationType ||
          item.notification_type ||
          "general"
        ).toLowerCase();

        let category = "General";
        let icon = "📢";
        let color = "blue";

        if (type.includes("announcement")) {
          category = "Announcements";
        } else if (type.includes("event")) {
          category = "Events";
          icon = "🎉";
          color = "green";
        } else if (type.includes("holiday")) {
          category = "Holidays";
          icon = "🎄";
          color = "purple";
        } else if (type.includes("attendance")) {
          icon = "🕒";
          color = "orange";
        } else if (type.includes("task")) {
          icon = "📋";
        } else if (type.includes("leave")) {
          icon = "📄";
        }

        return {
          id: `notification-${item.id}`,
          recordId: item.id,

          source: "notification",

          title: item.title,
          message: item.message,

          category,
          priority: "Normal",

          date:
            item.createdAt ||
            item.created_at,

          unread: !(
            item.isRead ??
            item.is_read ??
            false
          ),

          icon,
          color,
        };
      });


    // Combine and sort both data sources.

    return [
      ...normalNotifications,
      ...announcementItems,
    ].sort((a, b) => {

      const firstDate = new Date(a.date || 0).getTime();
      const secondDate = new Date(b.date || 0).getTime();

      return secondDate - firstDate;
    });

  }, [notificationRecords, announcementRecords]);


  // ========================================
  // SUMMARY COUNTS
  // ========================================

  const totalCount = notifications.length;

  const unreadCount = notifications.filter(
    (item) => item.unread
  ).length;

  const eventCount = announcementRecords.filter(
    (item) =>
      String(item.category || "")
        .toLowerCase()
        .includes("event")
  ).length;

  const holidayCount = announcementRecords.filter(
    (item) =>
      String(item.category || "")
        .toLowerCase()
        .includes("holiday")
  ).length;


  // ========================================
  // SEARCH AND FILTER
  // ========================================

  const filteredNotifications = useMemo(() => {

    return notifications.filter((item) => {

      const category = String(
        item.category || ""
      ).toLowerCase();

      let matchesFilter = true;

      switch (activeFilter) {

        case "Unread":
          matchesFilter = item.unread;
          break;

        case "Announcements":
          matchesFilter =
            item.source === "announcement" ||
            category.includes("announcement");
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


  // ========================================
  // MARK ONE NOTIFICATION AS READ
  // ========================================

  const markAsRead = async (notification) => {

    if (!notification.unread || saving) {
      return;
    }

    setSaving(true);
    setError("");

    try {

      if (notification.source === "announcement") {

        // Update announcement read status.
        await markEmployeeAnnouncementReadAPI(
          notification.recordId
        );

        // Also mark its linked notification as read,
        // if one exists and is still unread.
        if (
          notification.notificationId &&
          !notification.notificationIsRead
        ) {
          await markEmployeeNotificationReadAPI(
            notification.notificationId
          );
        }

      } else {

        // Update normal employee notification.
        await markEmployeeNotificationReadAPI(
          notification.recordId
        );

      }

    } catch (err) {

      setError(
        err.message || "Unable to update read status."
      );

    } finally {

      setRefreshKey((previous) => previous + 1);
      setSaving(false);
    }
  };


  // ========================================
  // MARK ALL AS READ
  // ========================================

  const markAllAsRead = async () => {

    if (saving || unreadCount === 0) {
      return;
    }

    setSaving(true);
    setError("");

    try {

      const actions = [
        // Mark all notification records as read.
        markAllEmployeeNotificationsReadAPI(),

        // Mark all unread announcements as read.
        ...announcementRecords
          .filter(
            (item) =>
              !(item.isRead ?? item.is_read ?? false)
          )
          .map((item) =>
            markEmployeeAnnouncementReadAPI(item.id)
          ),
      ];

      const results = await Promise.allSettled(actions);

      const failedActions = results.filter(
        (result) => result.status === "rejected"
      );

      if (failedActions.length > 0) {
        setError(
          "Some notifications could not be marked as read. Please refresh and try again."
        );
      }

    } catch (err) {

      setError(
        err.message || "Unable to mark all notifications as read."
      );

    } finally {

      setRefreshKey((previous) => previous + 1);
      setSaving(false);
    }
  };


  // ========================================
  // UPCOMING EVENTS AND HOLIDAYS
  // ========================================

  const upcomingItems = useMemo(() => {

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return announcementRecords
      .map((item) => ({
        ...item,

        date:
          item.eventDate ||
          item.event_date,
      }))
      .filter((item) => {

        const category = String(
          item.category || ""
        ).toLowerCase();

        const isEvent =
          category.includes("event") ||
          category.includes("holiday");

        const date = new Date(item.date);

        if (
          !isEvent ||
          !Number.isFinite(date.getTime())
        ) {
          return false;
        }

        date.setHours(0, 0, 0, 0);

        return date >= today;

      })
      .sort(
        (a, b) =>
          new Date(a.date) - new Date(b.date)
      )
      .slice(0, 4);

  }, [announcementRecords]);


  // ========================================
  // FORMAT DATE
  // ========================================

  const formatDate = (dateValue) => {

    if (!dateValue) {
      return "Recently published";
    }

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


  // ========================================
  // EVENT DATE DETAILS
  // ========================================

  const getEventDate = (dateValue) => {

    const date = new Date(dateValue);

    if (!Number.isFinite(date.getTime())) {
      return {
        day: "–",
        month: "",
      };
    }

    return {
      day: date.getDate(),

      month: date.toLocaleDateString("en-IN", {
        month: "short",
      }),
    };
  };


  // ========================================
  // ICON STYLES
  // ========================================

  const getIconStyle = (color) => {

    const styles = {
      blue: "notification-blue",
      green: "notification-green",
      orange: "notification-orange",
      purple: "notification-purple",
    };

    return styles[color] || styles.blue;
  };


  // ========================================
  // PAGE UI
  // ========================================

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
          type="button"
          className="notification-btn"
          onClick={markAllAsRead}
          disabled={unreadCount === 0 || saving}
        >
          {saving ? "Updating..." : "✓ Mark all as read"}
        </button>

      </header>


      {/* ERROR MESSAGE */}

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}


      {/* SUMMARY CARDS */}

      <section className="notification-summary">

        <div className="notification-summary-card">

          <div>
            <p>Total Notifications</p>
            <h2>{totalCount}</h2>
            <span>Published notifications and announcements</span>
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
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                placeholder="Search notifications..."
              />

              {search && (
                <button
                  type="button"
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
                  type="button"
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


            {/* LOADING STATE */}

            {loading ? (

              <div className="notification-empty">
                <div className="notification-empty-icon">
                  🔔
                </div>

                <h3>Loading notifications...</h3>

                <p>
                  Please wait while we retrieve your latest updates.
                </p>
              </div>


            ) : filteredNotifications.length > 0 ? (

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

                      {["important", "high"].includes(
                        String(notification.priority).toLowerCase()
                      ) && (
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
                          type="button"
                          className="mark-read-btn"
                          onClick={() => markAsRead(notification)}
                          disabled={!notification.unread || saving}
                        >
                          {notification.unread
                            ? "✓ Mark as read"
                            : "Read"}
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
                    ? "No notifications yet"
                    : "No notifications found"}
                </h3>

                <p>
                  {notifications.length === 0
                    ? "When your administrator publishes an announcement or sends you a notification, it will appear here."
                    : "Try changing your search or selecting another category."}
                </p>

                {(search || activeFilter !== "All") && (
                  <button
                    type="button"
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

                const isHoliday = String(
                  item.category || ""
                )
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

              <span>🕒</span>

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
            your administrator. You can manage your read status,
            but you cannot create or delete official company
            announcements.
          </p>

        </div>

      </div>

    </div>
  );
}

export default Notifications;
