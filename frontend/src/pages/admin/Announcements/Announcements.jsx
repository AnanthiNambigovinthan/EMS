import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";

import {
  Megaphone,
  Plus,
  CalendarDays,
  CalendarClock,
  AlertCircle,
  Search,
  Eye,
  Pencil,
  Trash2,
  LoaderCircle,
} from "lucide-react";

import {
  createAdminAnnouncement,
  deleteAdminAnnouncement,
  fetchAdminAnnouncements,
  updateAdminAnnouncement,
  clearAdminAnnouncementError,
} from "../../../redux/features/adminAnnouncements/adminAnnouncementsSlice";

import AnnouncementForm from "./AnnouncementForm";
import AnnouncementDetails from "./AnnouncementDetails";
import DeleteAnnouncement from "./DeleteAnnouncement";

import "./Announcements.css";

const categories = [
  "Holiday",
  "Dress Code",
  "Celebration",
  "Events",
  "Important Notice",
  "Training",
  "Birthday",
];

const priorities = [
  "Low",
  "Medium",
  "High",
];

// FORMAT DATE

function formatDate(value) {
  if (!value) return "—";

  return new Date(
    `${value}T00:00:00`
  ).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// MAIN COMPONENT

function Announcements() {
  const dispatch = useDispatch();

  const {
    announcements,
    statistics,
    loading,
    saving,
    error,
  } = useSelector((state) => state.adminAnnouncements);

  const [search, setSearch] = useState("");

  const [categoryFilter, setCategoryFilter] =
    useState("");

  const [priorityFilter, setPriorityFilter] =
    useState("");

  const [showForm, setShowForm] =
    useState(false);

  const [editingAnnouncement, setEditingAnnouncement] =
    useState(null);

  const [selectedAnnouncement, setSelectedAnnouncement] =
    useState(null);

  const [deleteItem, setDeleteItem] =
    useState(null);
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    dispatch(fetchAdminAnnouncements());
  }, [dispatch]);

  // STATISTICS CARDS

  const stats = [
    {
      title: "Total Announcements",
      value: statistics?.totalAnnouncements ?? 0,
      icon: Megaphone,
      color: "teal",
    },
    {
      title: "Upcoming Events",
      value: statistics?.upcomingAnnouncements ?? 0,
      icon: CalendarClock,
      color: "blue",
    },
    {
      title: "Holiday Notices",
      value: announcements.filter(
        (item) => item.category === "Holiday"
      ).length,
      icon: CalendarDays,
      color: "green",
    },
    {
      title: "High Priority",
      value: announcements.filter(
        (item) => item.priority === "High"
      ).length,
      icon: AlertCircle,
      color: "orange",
    },
  ];

  // SEARCH AND FILTER

  const filteredAnnouncements =
    announcements.filter((item) => {
      const searchValue = search
        .trim()
        .toLowerCase();

      const matchesSearch =
        `${item.title} ${item.description} ${item.category}`
          .toLowerCase()
          .includes(searchValue);

      const matchesCategory =
        !categoryFilter ||
        item.category === categoryFilter;

      const matchesPriority =
        !priorityFilter ||
        (item.priority || "Medium") ===
          priorityFilter;

      return (
        matchesSearch &&
        matchesCategory &&
        matchesPriority
      );
    });

  // ADD ANNOUNCEMENT

  const handleAdd = () => {
    dispatch(clearAdminAnnouncementError());
    setSuccessMessage("");
    setEditingAnnouncement(null);
    setShowForm(true);
  };

  // EDIT ANNOUNCEMENT

  const handleEdit = (announcement) => {
    dispatch(clearAdminAnnouncementError());
    setSuccessMessage("");
    setEditingAnnouncement(announcement);
    setShowForm(true);
  };

  // CLOSE FORM

  const closeForm = () => {
    setShowForm(false);
    setEditingAnnouncement(null);
  };

  // SAVE ANNOUNCEMENT

  const handleSubmit = async (data) => {
    try {
      if (editingAnnouncement) {
        await dispatch(updateAdminAnnouncement({
          id: editingAnnouncement.id,
          data,
        })).unwrap();
      } else {
        await dispatch(createAdminAnnouncement(data)).unwrap();
      }
      await dispatch(fetchAdminAnnouncements()).unwrap();
      closeForm();
      setSuccessMessage(
        editingAnnouncement
          ? "Announcement updated successfully."
          : "Announcement published successfully."
      );
    } catch {
      // The Redux slice exposes the API error in the form.
    }
  };

  // DELETE ANNOUNCEMENT

  const handleDelete = async () => {
    if (!deleteItem) return;
    dispatch(clearAdminAnnouncementError());
    try {
      await dispatch(deleteAdminAnnouncement(deleteItem.id)).unwrap();
      await dispatch(fetchAdminAnnouncements()).unwrap();
      setDeleteItem(null);
      setSuccessMessage("Announcement deleted successfully.");
    } catch {
      // The Redux slice exposes the API error on the page.
    }
  };

  return (
    <div className="ws-announcements">

      {/* PAGE HEADER */}

      <div className="ws-ann-heading">

        <div>
          <h1>Announcement Management</h1>

          <p>
            Create, manage and publish company announcements
          </p>
        </div>

        {successMessage && (
          <div className="ws-ann-success" role="status">
            {successMessage}
          </div>
        )}
        {error && !showForm && !deleteItem && (
          <div className="ws-ann-error" role="alert">
            {error}
            <button type="button" onClick={() => dispatch(fetchAdminAnnouncements())}>
              Retry
            </button>
          </div>
        )}

        <button
          className="ws-ann-add"
          onClick={handleAdd}
        >
          <Plus size={19} />

          Add Announcement
        </button>

      </div>

      {/* STATISTICS CARDS */}

      <div className="ws-ann-stats">

        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              className={`ws-ann-stat ${stat.color}`}
              key={stat.title}
            >

              <div className="ws-ann-stat-icon">
                <Icon size={25} />
              </div>

              <div>
                <p>{stat.title}</p>

                <h2>{stat.value}</h2>
              </div>

            </div>
          );
        })}

      </div>

      {/* ANNOUNCEMENT TABLE CARD */}

      <div className="ws-ann-card">

        <div className="ws-ann-card-heading">

          <div>
            <h2>All Announcements</h2>

            <p>
              View and manage company announcements
            </p>
          </div>

          {/* SEARCH AND FILTERS */}

          <div className="ws-ann-filters">

            <div className="ws-ann-search">

              <Search size={18} />

              <input
                type="text"
                aria-label="Search announcements"
                placeholder="Search announcements..."
                value={search}
                onChange={(e) =>
                  setSearch(e.target.value)
                }
              />

            </div>

            {/* CATEGORY FILTER */}

            <select
              aria-label="Filter category"
              value={categoryFilter}
              onChange={(e) =>
                setCategoryFilter(e.target.value)
              }
            >

              <option value="">
                All Categories
              </option>

              {categories.map((category) => (
                <option
                  key={category}
                  value={category}
                >
                  {category}
                </option>
              ))}

            </select>

            {/* PRIORITY FILTER */}

            <select
              aria-label="Filter priority"
              value={priorityFilter}
              onChange={(e) =>
                setPriorityFilter(e.target.value)
              }
            >

              <option value="">
                All Priority
              </option>

              {priorities.map((priority) => (
                <option
                  key={priority}
                  value={priority}
                >
                  {priority}
                </option>
              ))}

            </select>

          </div>

        </div>

        {/* ANNOUNCEMENT TABLE */}

        <div className="ws-ann-table-wrap">

          <table className="ws-ann-table">

            <thead>

              <tr>
                <th>Announcement</th>
                <th>Category</th>
                <th>Announcement Date</th>
                <th>Event Date</th>
                <th>Priority</th>
                <th>Actions</th>
              </tr>

            </thead>

            <tbody>

              {loading ? (
                <tr>
                  <td colSpan={6} className="ws-ann-loading">
                    <LoaderCircle className="ws-ann-spinner" size={22} />
                    Loading announcements...
                  </td>
                </tr>
              ) : filteredAnnouncements.length === 0 ? (

                <tr>

                  <td colSpan={6}>

                    <div className="ws-ann-empty">

                      <div className="ws-ann-empty-icon">
                        <Megaphone size={35} />
                      </div>

                      <h3>No Announcements Found</h3>

                      <p>
                        {announcements.length === 0
                          ? "Create your first company announcement."
                          : "No announcements match your filters."}
                      </p>

                      {announcements.length === 0 && (

                        <button
                          className="ws-ann-add"
                          onClick={handleAdd}
                        >
                          <Plus size={17} />

                          Add Announcement
                        </button>

                      )}

                    </div>

                  </td>

                </tr>

              ) : (

                filteredAnnouncements.map(
                  (announcement) => (

                    <tr key={announcement.id}>

                      {/* ANNOUNCEMENT NAME */}

                      <td>

                        <div className="ws-ann-name">

                          <div className="ws-ann-avatar">
                            <Megaphone size={21} />
                          </div>

                          <div>

                            <strong>
                              {announcement.title}
                            </strong>

                            <small>
                              {announcement.description}
                            </small>

                          </div>

                        </div>

                      </td>

                      {/* CATEGORY */}

                      <td>

                        <span className="ws-ann-category">
                          {announcement.category}
                        </span>

                      </td>

                      {/* ANNOUNCEMENT DATE */}

                      <td>
                        {formatDate(
                          announcement.announcementDate
                        )}
                      </td>

                      {/* EVENT DATE */}

                      <td>
                        {formatDate(
                          announcement.eventDate
                        )}
                      </td>

                      {/* PRIORITY */}

                      <td>

                        <span
                          className={`ws-ann-priority ${(
                            announcement.priority || "Medium"
                          ).toLowerCase()}`}
                        >

                          {announcement.priority || "Medium"}

                        </span>

                      </td>

                      {/* ACTION BUTTONS */}

                      <td>

                        <div className="ws-ann-actions">

                          <button
                            className="view"
                            title="View Announcement"
                            aria-label="View Announcement"
                            onClick={() =>
                              setSelectedAnnouncement(
                                announcement
                              )
                            }
                          >
                            <Eye size={17} />
                          </button>

                          <button
                            className="edit"
                            title="Edit Announcement"
                            aria-label="Edit Announcement"
                            onClick={() =>
                              handleEdit(announcement)
                            }
                          >
                            <Pencil size={17} />
                          </button>

                          <button
                            className="delete"
                            title="Delete Announcement"
                            aria-label="Delete Announcement"
                            onClick={() =>
                              setDeleteItem(announcement)
                            }
                          >
                            <Trash2 size={17} />
                          </button>

                        </div>

                      </td>

                    </tr>

                  )
                )

              )}

            </tbody>

          </table>

        </div>

        {/* TABLE FOOTER */}

        <div className="ws-ann-footer">

          Showing {filteredAnnouncements.length} of{" "}
          {announcements.length} announcements

        </div>

      </div>

      {/* ADD AND EDIT POPUP */}

      {showForm && (

        <AnnouncementForm
          announcement={editingAnnouncement}
          onClose={closeForm}
          onSubmit={handleSubmit}
          isSaving={saving}
          submissionError={error}
        />

      )}

      {/* VIEW ANNOUNCEMENT POPUP */}

      {selectedAnnouncement && (

        <AnnouncementDetails
          announcement={selectedAnnouncement}
          onClose={() =>
            setSelectedAnnouncement(null)
          }
        />

      )}

      {/* DELETE ANNOUNCEMENT POPUP */}

      {deleteItem && (

        <DeleteAnnouncement
          announcement={deleteItem}
          onClose={() => setDeleteItem(null)}
          onConfirm={handleDelete}
          isSaving={saving}
          error={error}
        />

      )}

    </div>
  );
}

export default Announcements;