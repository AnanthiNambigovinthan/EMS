
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";

function Attendance() {
  const { attendanceRecords, activeSession } = useSelector(
    (state) => state.attendance
  );

  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [currentTime, setCurrentTime] = useState(new Date());

  // Update working hours every 30 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 30000);

    return () => clearInterval(timer);
  }, []);

  // Format date as YYYY-MM-DD
  const getDateKey = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  // Format time
  const formatTime = (date) => {
    if (!date) return "--";

    return new Date(date).toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  // Format working hours
  const formatHours = (hours) => {
    const totalMinutes = Math.floor(hours * 60);
    const h = Math.floor(totalMinutes / 60);
    const m = totalMinutes % 60;

    return `${h}h ${m}m`;
  };

  const activeDate = activeSession
    ? getDateKey(new Date(activeSession.loginTime))
    : null;

  const activeHours = activeSession
    ? (currentTime.getTime() -
        new Date(activeSession.loginTime).getTime()) /
      (1000 * 60 * 60)
    : 0;

  // Find attendance record
  const getRecord = (dateKey) => {
    return attendanceRecords.find(
      (record) => record.date === dateKey
    );
  };

  // Get attendance status
  const getStatus = (dateKey) => {
    if (activeDate === dateKey) {
      return activeHours >= 8 ? "Present" : "In Progress";
    }

    const record = getRecord(dateKey);

    if (record) return record.status;

    return "Not Marked";
  };

  // Calendar calculations
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const calendarDates = [];

  // Empty spaces before the first day
  for (let i = 0; i < firstDay; i++) {
    calendarDates.push(null);
  }

  // Add all dates
  for (let day = 1; day <= daysInMonth; day++) {
    calendarDates.push(day);
  }

  // Complete the final week
  while (calendarDates.length % 7 !== 0) {
    calendarDates.push(null);
  }

  // Monthly summary
  const monthRecords = attendanceRecords.filter((record) => {
    const recordDate = new Date(record.date + "T00:00:00");

    return (
      recordDate.getMonth() === month &&
      recordDate.getFullYear() === year
    );
  });

  const presentCount = monthRecords.filter(
    (record) => record.status === "Present"
  ).length;

  const incompleteCount = monthRecords.filter(
    (record) => record.status === "Incomplete"
  ).length;

  const totalMarked = presentCount + incompleteCount;

  const attendanceRate = totalMarked
    ? Math.round((presentCount / totalMarked) * 100)
    : 0;

  const selectedDateKey = getDateKey(selectedDate);
  const selectedRecord = getRecord(selectedDateKey);
  const selectedStatus = getStatus(selectedDateKey);

  const isSelectedActive = activeDate === selectedDateKey;

  const selectedWorkedHours = isSelectedActive
    ? activeHours
    : selectedRecord?.workedHours || 0;

  // Month navigation
  const previousMonth = () => {
    setCurrentMonth(new Date(year, month - 1, 1));
  };

  const nextMonth = () => {
    setCurrentMonth(new Date(year, month + 1, 1));
  };

  // Attendance status colors
  const statusClass = (status) => {
    switch (status) {
      case "Present":
        return "bg-success-subtle text-success";

      case "Incomplete":
        return "bg-warning-subtle text-warning-emphasis";

      case "In Progress":
        return "bg-primary-subtle text-primary";

      case "Absent":
        return "bg-danger-subtle text-danger";

      case "Leave":
        return "bg-info-subtle text-info-emphasis";

      default:
        return "bg-light text-secondary";
    }
  };

  return (
    <div className="container-fluid py-4">

      {/* Page Heading */}
      <div className="mb-4">
        <h2 className="fw-bold">My Attendance</h2>
        <p className="text-muted">
          Track your monthly attendance and working hours.
        </p>
      </div>

      {/* Summary Cards */}
      <div className="row g-3 mb-4">

        <div className="col-md-3 col-6">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-body">
              <p className="text-muted mb-2">Present</p>
              <h3 className="fw-bold text-success">
                {presentCount}
              </h3>
            </div>
          </div>
        </div>

        <div className="col-md-3 col-6">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-body">
              <p className="text-muted mb-2">Incomplete</p>
              <h3 className="fw-bold text-warning">
                {incompleteCount}
              </h3>
            </div>
          </div>
        </div>

        <div className="col-md-3 col-6">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-body">
              <p className="text-muted mb-2">In Progress</p>
              <h3 className="fw-bold text-primary">
                {activeDate &&
                new Date(activeDate + "T00:00:00").getMonth() === month &&
                new Date(activeDate + "T00:00:00").getFullYear() === year
                  ? 1
                  : 0}
              </h3>
            </div>
          </div>
        </div>

        <div className="col-md-3 col-6">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-body">
              <p className="text-muted mb-2">Attendance Rate</p>
              <h3 className="fw-bold text-primary">
                {attendanceRate}%
              </h3>
            </div>
          </div>
        </div>

      </div>

      <div className="row g-4">

        {/* Attendance Calendar */}
        <div className="col-lg-8">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-body">

              {/* Calendar Header */}
              <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-3">

                <h5 className="fw-bold mb-0">
                  Attendance Calendar
                </h5>

                <div className="d-flex align-items-center gap-3">

                  <button
                    className="btn btn-outline-secondary btn-sm"
                    onClick={previousMonth}
                    type="button"
                  >
                    &lt;
                  </button>

                  <h6 className="mb-0 fw-bold">
                    {currentMonth.toLocaleDateString("en-IN", {
                      month: "long",
                      year: "numeric",
                    })}
                  </h6>

                  <button
                    className="btn btn-outline-secondary btn-sm"
                    onClick={nextMonth}
                    type="button"
                  >
                    &gt;
                  </button>

                </div>
              </div>

              {/* Weekdays */}
              <div
                className="text-center fw-bold text-muted mb-2"
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(7, minmax(0, 1fr))",
                  gap: "8px",
                }}
              >
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
                  (day) => (
                    <div key={day}>{day}</div>
                  )
                )}
              </div>

              {/* Calendar Grid */}
              <div
                className="text-center"
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(7, minmax(0, 1fr))",
                  gap: "8px",
                }}
              >
                {calendarDates.map((day, index) => {

                  if (!day) {
                    return (
                      <div key={`empty-${index}`} />
                    );
                  }

                  const date = new Date(year, month, day);
                  const dateKey = getDateKey(date);
                  const status = getStatus(dateKey);
                  const isSelected = selectedDateKey === dateKey;

                  return (
                    <div key={dateKey}>
                      <button
                        type="button"
                        onClick={() => setSelectedDate(date)}
                        className={`w-100 rounded-3 border p-2 ${
                          statusClass(status)
                        } ${
                          isSelected
                            ? "border-dark border-2"
                            : "border-light"
                        }`}
                        style={{
                          minHeight: "75px",
                          cursor: "pointer",
                        }}
                      >
                        <div className="fw-bold">
                          {day}
                        </div>

                        <small style={{ fontSize: "10px" }}>
                          {status === "Not Marked" ? "" : status}
                        </small>
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Legend */}
              <div className="d-flex flex-wrap gap-3 mt-4 small">

                <span>
                  <span className="badge bg-success me-1">&nbsp;</span>
                  Present
                </span>

                <span>
                  <span className="badge bg-warning me-1">&nbsp;</span>
                  Incomplete
                </span>

                <span>
                  <span className="badge bg-primary me-1">&nbsp;</span>
                  In Progress
                </span>

                <span>
                  <span className="badge bg-danger me-1">&nbsp;</span>
                  Absent
                </span>

                <span>
                  <span className="badge bg-info me-1">&nbsp;</span>
                  Leave
                </span>

                <span>
                  <span className="badge bg-secondary me-1">&nbsp;</span>
                  Not Marked
                </span>

              </div>

            </div>
          </div>
        </div>

        {/* Selected Date Details */}
        <div className="col-lg-4">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-body">

              <h5 className="fw-bold mb-3">
                Attendance Details
              </h5>

              <p className="text-muted mb-3">
                {selectedDate.toLocaleDateString("en-IN", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </p>

              <div className="mb-4">
                <span className="text-muted d-block mb-2">
                  Status
                </span>

                <span className={`badge ${statusClass(selectedStatus)} p-2`}>
                  {selectedStatus}
                </span>
              </div>

              <hr />

              <div className="mb-3">
                <p className="text-muted mb-1">
                  Login Time
                </p>

                <h6 className="fw-bold">
                  {isSelectedActive
                    ? formatTime(activeSession.loginTime)
                    : selectedRecord
                    ? formatTime(selectedRecord.loginTime)
                    : "--"}
                </h6>
              </div>

              <div className="mb-3">
                <p className="text-muted mb-1">
                  Logout Time
                </p>

                <h6 className="fw-bold">
                  {isSelectedActive
                    ? "Currently Logged In"
                    : selectedRecord
                    ? formatTime(selectedRecord.logoutTime)
                    : "--"}
                </h6>
              </div>

              <div className="mb-3">
                <p className="text-muted mb-1">
                  Working Hours
                </p>

                <h4 className="fw-bold text-primary">
                  {selectedRecord || isSelectedActive
                    ? formatHours(selectedWorkedHours)
                    : "--"}
                </h4>
              </div>

              {isSelectedActive && (
                <div className="alert alert-primary small mt-3">
                  Your working hours are being calculated
                  automatically. Attendance becomes Present
                  after completing 8 hours.
                </div>
              )}

            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

export default Attendance;
