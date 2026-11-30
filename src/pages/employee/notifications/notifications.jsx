import { useMemo, useState } from "react";

const initialNotifications = [
  {
    id: 1,
    category: "Reminders",
    type: "reminder",
    title: "Good Morning! Don't forget to log in",
    message:
      "Your workday has started. Please mark your attendance by completing your check-in.",
    time: "Today, 09:00 AM",
    unread: true,
    icon: "⏰",
    color: "blue",
    action: "Mark Attendance",
    priority: "Normal",
  },
  {
    id: 2,
    category: "Attendance",
    type: "attendance",
    title: "Attendance Regularization Required",
    message:
      "Your check-out entry is missing for yesterday. Please submit an attendance regularization request.",
    time: "Today, 10:15 AM",
    unread: true,
    icon: "📋",
    color: "orange",
    action: "Regularize Attendance",
    priority: "Important",
  },
  {
    id: 3,
    category: "Events",
    type: "event",
    title: "Christmas Celebration 🎄",
    message:
      "Join us for the annual Christmas celebration at the office. More event details will be shared soon.",
    time: "Today, 11:30 AM",
    unread: true,
    icon: "🎄",
    color: "green",
    action: "View Event",
    priority: "Normal",
  },
  {
    id: 4,
    category: "Holidays",
    type: "holiday",
    title: "Upcoming Holiday – Christmas",
    message:
      "The office will remain closed on 25 December 2026 on account of Christmas.",
    time: "Today, 12:00 PM",
    unread: false,
    icon: "🎉",
    color: "purple",
    action: "View Holiday Calendar",
    priority: "Normal",
  },
  {
    id: 5,
    category: "Tasks",
    type: "task",
    title: "New Task Assigned",
    message:
      "A new task has been assigned to you. Please review the task details and complete it before the deadline.",
    time: "Yesterday, 04:30 PM",
    unread: false,
    icon: "📝",
    color: "blue",
    action: "View Tasks",
    priority: "Important",
  },
  {
    id: 6,
    category: "Reminders",
    type: "reminder",
    title: "Don't forget to log out",
    message:
      "Please remember to complete your check-out before leaving the office.",
    time: "Yesterday, 06:00 PM",
    unread: false,
    icon: "🔔",
    color: "orange",
    action: "View Attendance",
    priority: "Normal",
  },
  {
    id: 7,
    category: "Events",
    type: "event",
    title: "Team Meeting Reminder",
    message:
      "Your team meeting is scheduled for tomorrow. Please check the meeting schedule.",
    time: "Yesterday, 02:00 PM",
    unread: false,
    icon: "👥",
    color: "green",
    action: "View Details",
    priority: "Normal",
  },
];

const upcomingEvents = [
  {
    id: 1,
    day: "25",
    month: "DEC",
    title: "Christmas",
    subtitle: "Company Holiday",
    color: "red",
  },
  {
    id: 2,
    day: "01",
    month: "JAN",
    title: "New Year",
    subtitle: "Company Holiday",
    color: "blue",
  },
  {
    id: 3,
    day: "14",
    month: "JAN",
    title: "Pongal",
    subtitle: "Festival Holiday",
    color: "orange",
  },
];

const filters = [
  "All",
  "Unread",
  "Reminders",
  "Attendance",
  "Events",
  "Holidays",
  "Tasks",
];

function Notifications() {
  const [notifications, setNotifications] = useState(initialNotifications);
  const [activeFilter, setActiveFilter] = useState("All");
  const [search, setSearch] = useState("");

  const unreadCount = notifications.filter(
    (notification) => notification.unread
  ).length;

  const filteredNotifications = useMemo(() => {
    return notifications.filter((notification) => {
      const matchesFilter =
        activeFilter === "All" ||
        (activeFilter === "Unread"
          ? notification.unread
          : notification.category === activeFilter);

      const searchText =
        `${notification.title} ${notification.message} ${notification.category}`.toLowerCase();

      return matchesFilter && searchText.includes(search.toLowerCase());
    });
  }, [notifications, activeFilter, search]);

  const markAsRead = (id) => {
    setNotifications((prev) =>
      prev.map((notification) =>
        notification.id === id
          ? { ...notification, unread: false }
          : notification
      )
    );
  };

  const toggleRead = (id) => {
    setNotifications((prev) =>
      prev.map((notification) =>
        notification.id === id
          ? { ...notification, unread: !notification.unread }
          : notification
      )
    );
  };

  const markAllAsRead = () => {
    setNotifications((prev) =>
      prev.map((notification) => ({
        ...notification,
        unread: false,
      }))
    );
  };

  const deleteNotification = (id) => {
    setNotifications((prev) =>
      prev.filter((notification) => notification.id !== id)
    );
  };

  const clearReadNotifications = () => {
    setNotifications((prev) =>
      prev.filter((notification) => notification.unread)
    );
  };

  const handleAction = (notification) => {
    markAsRead(notification.id);

    const routes = {
      "Mark Attendance": "/employee/attendance",
      "Regularize Attendance": "/employee/attendance",
      "View Attendance": "/employee/attendance",
      "View Tasks": "/employee/tasks",
      "View Holiday Calendar": "/employee/notifications",
      "View Event": "/employee/notifications",
      "View Details": "/employee/notifications",
    };

    const route = routes[notification.action];

    if (route && route !== window.location.pathname) {
      window.location.assign(route);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">

      {/* PAGE HEADER */}
      <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-800 sm:text-3xl">
              Notifications
            </h1>

            {unreadCount > 0 && (
              <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                {unreadCount} New
              </span>
            )}
          </div>

          <p className="mt-2 text-sm text-slate-500">
            Stay updated with reminders, attendance, holidays and company
            announcements.
          </p>
        </div>

        <button
          onClick={markAllAsRead}
          disabled={unreadCount === 0}
          className="rounded-lg border border-blue-200 bg-white px-4 py-2.5 text-sm font-semibold text-blue-600 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          ✓ Mark all as read
        </button>
      </div>

      {/* SUMMARY CARDS */}
      <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Total Notifications</p>
              <h2 className="mt-2 text-3xl font-bold text-slate-800">
                {notifications.length}
              </h2>
            </div>
            <span className="rounded-xl bg-blue-100 p-3 text-2xl">🔔</span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Unread</p>
              <h2 className="mt-2 text-3xl font-bold text-blue-600">
                {unreadCount}
              </h2>
            </div>
            <span className="rounded-xl bg-blue-100 p-3 text-2xl">📩</span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Attendance Alerts</p>
              <h2 className="mt-2 text-3xl font-bold text-orange-500">
                {notifications.filter((n) => n.type === "attendance").length}
              </h2>
            </div>
            <span className="rounded-xl bg-orange-100 p-3 text-2xl">⏰</span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Events & Holidays</p>
              <h2 className="mt-2 text-3xl font-bold text-green-600">
                {notifications.filter(
                  (n) => n.type === "event" || n.type === "holiday"
                ).length}
              </h2>
            </div>
            <span className="rounded-xl bg-green-100 p-3 text-2xl">📅</span>
          </div>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-3">

        {/* NOTIFICATION LIST */}
        <section className="overflow-hidden rounded-xl border border-slate-100 bg-white shadow-sm xl:col-span-2">

          <div className="border-b border-slate-100 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-slate-800">
                Recent Notifications
              </h2>

              <button
                onClick={clearReadNotifications}
                disabled={!notifications.some((n) => !n.unread)}
                className="text-xs font-semibold text-red-500 hover:text-red-700 disabled:opacity-40"
              >
                Clear read notifications
              </button>
            </div>

            {/* SEARCH */}
            <div className="mt-4">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search notifications..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            {/* FILTER TABS */}
            <div className="mt-4 flex gap-2 overflow-x-auto pb-2">
              {filters.map((filter) => (
                <button
                  key={filter}
                  onClick={() => setActiveFilter(filter)}
                  className={`whitespace-nowrap rounded-lg px-4 py-2 text-xs font-semibold transition ${
                    activeFilter === filter
                      ? "bg-blue-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {filter}
                  {filter === "Unread" && unreadCount > 0
                    ? ` (${unreadCount})`
                    : ""}
                </button>
              ))}
            </div>
          </div>

          {/* NOTIFICATION ITEMS */}
          <div>
            {filteredNotifications.length > 0 ? (
              filteredNotifications.map((notification) => (
                <article
                  key={notification.id}
                  className={`border-b border-slate-100 p-5 transition hover:bg-slate-50 ${
                    notification.unread ? "bg-blue-50/40" : "bg-white"
                  }`}
                >
                  <div className="flex gap-3 sm:gap-4">

                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-2xl ${
                        notification.color === "blue"
                          ? "bg-blue-100"
                          : notification.color === "orange"
                          ? "bg-orange-100"
                          : notification.color === "green"
                          ? "bg-green-100"
                          : "bg-purple-100"
                      }`}
                    >
                      {notification.icon}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-slate-800">
                          {notification.title}
                        </h3>

                        {notification.unread && (
                          <span className="h-2 w-2 rounded-full bg-blue-600" />
                        )}
                      </div>

                      <p className="mt-2 text-sm leading-6 text-slate-500">
                        {notification.message}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                          <span>{notification.time}</span>
                          <span className="rounded bg-slate-100 px-2 py-1 text-slate-600">
                            {notification.category}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                          <button
                            onClick={() => toggleRead(notification.id)}
                            className="text-xs font-semibold text-blue-600 hover:underline"
                          >
                            {notification.unread
                              ? "Mark read"
                              : "Mark unread"}
                          </button>

                          <button
                            onClick={() =>
                              deleteNotification(notification.id)
                            }
                            className="text-xs font-semibold text-red-500 hover:underline"
                          >
                            Delete
                          </button>
                        </div>
                      </div>

                      <button
                        onClick={() => handleAction(notification)}
                        className="mt-3 rounded-lg border border-blue-200 px-3 py-2 text-xs font-semibold text-blue-600 transition hover:bg-blue-600 hover:text-white"
                      >
                        {notification.action} →
                      </button>
                    </div>
                  </div>
                </article>
              ))
            ) : (
              <div className="px-5 py-16 text-center">
                <div className="text-5xl">🔔</div>
                <h3 className="mt-4 font-semibold text-slate-700">
                  No notifications found
                </h3>
                <p className="mt-2 text-sm text-slate-400">
                  Try changing your filter or search.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* RIGHT SIDEBAR */}
        <div className="space-y-6">

          {/* UPCOMING EVENTS */}
          <section className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-bold text-slate-800">
                Upcoming Holidays
              </h2>
              <span className="text-xl">📅</span>
            </div>

            <div className="space-y-4">
              {upcomingEvents.map((event) => (
                <div
                  key={event.id}
                  className="flex items-center gap-3"
                >
                  <div
                    className={`flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-lg ${
                      event.color === "red"
                        ? "bg-red-50 text-red-600"
                        : event.color === "blue"
                        ? "bg-blue-50 text-blue-600"
                        : "bg-orange-50 text-orange-600"
                    }`}
                  >
                    <span className="text-lg font-bold">{event.day}</span>
                    <span className="text-[10px] font-bold">
                      {event.month}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-slate-800">
                      {event.title}
                    </h3>
                    <p className="mt-1 text-xs text-slate-400">
                      {event.subtitle}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <p className="mt-5 rounded-lg bg-blue-50 p-3 text-xs leading-5 text-blue-700">
              Holiday dates are sample entries. Confirm your organization's
              official holiday calendar before relying on them.
            </p>
          </section>

          {/* REMINDER INFORMATION */}
          <section className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
            <h2 className="font-bold text-slate-800">
              Daily Reminders
            </h2>

            <div className="mt-5 space-y-4">
              <div className="flex gap-3">
                <span className="text-xl">🌅</span>
                <div>
                  <h3 className="text-sm font-semibold text-slate-700">
                    Morning Check-in
                  </h3>
                  <p className="mt-1 text-xs text-slate-400">
                    Remember to mark your attendance when you start work.
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <span className="text-xl">🌇</span>
                <div>
                  <h3 className="text-sm font-semibold text-slate-700">
                    Evening Check-out
                  </h3>
                  <p className="mt-1 text-xs text-slate-400">
                    Complete your attendance before leaving the office.
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <span className="text-xl">📋</span>
                <div>
                  <h3 className="text-sm font-semibold text-slate-700">
                    Pending Attendance
                  </h3>
                  <p className="mt-1 text-xs text-slate-400">
                    Review and regularize any missing attendance entries.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* NOTIFICATION SETTINGS */}
          <section className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
            <h2 className="font-bold text-slate-800">
              Notification Preferences
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Manage how you receive important work reminders and updates.
            </p>

            <div className="mt-4 flex items-center justify-between">
              <span className="text-sm text-slate-600">
                In-app notifications
              </span>
              <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                Enabled
              </span>
            </div>
          </section>

        </div>
      </div>
    </div>
  );
}

export default Notifications;
