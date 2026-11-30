
import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";

import {
  addAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
} from "../../../redux/features/announcements/announcementSlice";

import "./Announcements.css";

function Announcements() {
  const dispatch = useDispatch();

  const announcements = useSelector(
    (state) => state.announcements.announcements
  );
const [title, setTitle] = useState("");
const [category, setCategory] = useState("Holiday");
const [description, setDescription] = useState("");
const [announcementDate, setAnnouncementDate] = useState("");
const [eventDate, setEventDate] = useState("");
const handleSubmit = (e) => {
  e.preventDefault();

  const announcementData = {
    title,
    category,
    description,
    announcementDate,
    eventDate,
  };

  dispatch(addAnnouncement(announcementData));

  alert("Announcement added successfully!");
};
  return (
    <div className="announcements-page">
      <h2>Announcement Management</h2>
      <p>Create and manage company announcements</p>
      

<form className="announcement-form" onSubmit={handleSubmit}>
    
  <h3>Add New Announcement</h3>

  <label>Announcement Title</label>
  <input
    type="text"
    placeholder="Enter announcement title"
    value={title}
    onChange={(e) => setTitle(e.target.value)}
    required
  />

  <label>Category</label>
  <select
    value={category}
    onChange={(e) => setCategory(e.target.value)}
  >
    <option value="Holiday">Holiday</option>
    <option value="Dress Code">Dress Code</option>
    <option value="Celebration">Celebration</option>
    <option value="Events">Events</option>
    <option value="Important Notice">Important Notice</option>
    <option value="Training">Training</option>
    <option value="Birthday">Birthday</option>
  </select>

  <label>Description</label>
  <textarea
    placeholder="Enter announcement details"
    value={description}
    onChange={(e) => setDescription(e.target.value)}
    required
  />

  <label>Announcement Date</label>
  <input
    type="date"
    value={announcementDate}
    onChange={(e) => setAnnouncementDate(e.target.value)}
    required
  />

  <label>Event Date</label>
  <input
    type="date"
    value={eventDate}
    onChange={(e) => setEventDate(e.target.value)}
    required
  />

  <button type="submit">Publish Announcement</button>
</form>


      <div className="announcement-list">
        <h3>All Announcements ({announcements.length})</h3>

        {announcements.length === 0 ? (
          <p>No announcements available.</p>
        ) : (
          announcements.map((announcement) => (
            <div key={announcement.id}>
              <h4>{announcement.title}</h4>
              <p>{announcement.description}</p>
              <p>{announcement.category}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default Announcements;
