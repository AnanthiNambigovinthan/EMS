import {
  useEffect,
  useRef,
} from "react";

import {
  Megaphone,
  CalendarDays,
  CalendarClock,
  Tag,
  Flag,
  X,
} from "lucide-react";

import "./AnnouncementDetails.css";

function AnnouncementDetails({
  announcement,
  onClose,
}) {
  const dialogRef = useRef(null);

  // OPEN DIALOG

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog?.open) {
        dialog.close();
      }
    };
  }, []);

  // FORMAT DATE

  const formatDate = (value) => {
    if (!value) return "—";

    return new Date(
      `${value}T00:00:00`
    ).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  // ANNOUNCEMENT INFORMATION

  const details = [
    {
      label: "Category",
      value: announcement.category,
      icon: Tag,
    },
    {
      label: "Priority",
      value: announcement.priority || "Medium",
      icon: Flag,
    },
    {
      label: "Announcement Date",
      value: formatDate(
        announcement.announcementDate
      ),
      icon: CalendarDays,
    },
    {
      label: "Event Date",
      value: formatDate(
        announcement.eventDate
      ),
      icon: CalendarClock,
    },
  ];

  return (
    <dialog
      ref={dialogRef}
      className="ws-ad-dialog"
      aria-labelledby="ws-ad-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >

      {/* HEADER */}

      <header className="ws-ad-header">

        <div>

          <h2 id="ws-ad-title">
            Announcement Details
          </h2>

          <p>
            View complete announcement information
          </p>

        </div>

        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
        >
          <X size={22} />
        </button>

      </header>

      {/* BODY */}

      <div className="ws-ad-body">

        {/* ANNOUNCEMENT BANNER */}

        <div className="ws-ad-banner">

          <div className="ws-ad-icon">
            <Megaphone size={32} />
          </div>

          <div>

            <h3>
              {announcement.title}
            </h3>

            <span>
              Company Announcement
            </span>

          </div>

        </div>

        {/* DETAILS GRID */}

        <div className="ws-ad-grid">

          {details.map((item) => {
            const Icon = item.icon;

            return (

              <div
                className="ws-ad-info-card"
                key={item.label}
              >

                <div className="ws-ad-info-label">

                  <Icon size={17} />

                  <small>
                    {item.label}
                  </small>

                </div>

                <p>
                  {item.value}
                </p>

              </div>

            );
          })}

        </div>

        {/* DESCRIPTION */}

        <div className="ws-ad-description">

          <h4>Description</h4>

          <p>

            {announcement.description ||
              "No description available."}

          </p>

        </div>

        {/* AUDIENCE */}

        <div className="ws-ad-audience">

          <small>Audience</small>

          <p>All Employees</p>
          <div className="ws-ad-read-stats">
            <span>
              Read: {announcement.readCount ?? 0}
              {" / "}
              {announcement.totalRecipients ?? 0}
            </span>
            <span>Unread: {announcement.unreadCount ?? 0}</span>
          </div>

        </div>

      </div>

      {/* FOOTER */}

      <footer className="ws-ad-footer">

        <button
          type="button"
          onClick={onClose}
        >
          Close
        </button>

      </footer>

    </dialog>
  );
}

export default AnnouncementDetails;