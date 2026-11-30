import { useState } from "react";
import "./Settings.css";

function Settings() {
  const [company, setCompany] = useState({
    companyName: "Hemas Enterprises",
    email: "srinidhi@hemasenterprises.com",
    phone: "+91 123 456 7890",
    address: "123 Main Street, City, State, ZIP Code",
  });

  const handleChange = (e) => {
    setCompany({
      ...company,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    alert("Company settings saved successfully!");
  };

  return (
    <div className="settings-container">
      <h2>Settings</h2>
      <p>Manage your EMS application settings.</p>

      <div className="settings-grid">
        <div className="settings-card">
          <h3>Company Settings</h3>
          <p>Manage company information.</p>

          <form onSubmit={handleSubmit}>
            <label>Company Name</label>
            <input
              name="companyName"
              value={company.companyName}
              onChange={handleChange}
              required
            />

            <label>Company Email</label>
            <input
              type="email"
              name="email"
              value={company.email}
              onChange={handleChange}
              required
            />

            <label>Phone</label>
            <input
              name="phone"
              value={company.phone}
              onChange={handleChange}
              required
            />

            <label>Address</label>
            <textarea
              name="address"
              value={company.address}
              onChange={handleChange}
              required
            />

            <button type="submit">Save Changes</button>
          </form>
        </div>

        <div className="settings-card">
          <h3>Admin Profile</h3>
  
  
          <p>Manage administrator details.</p>
        </div>

        <div className="settings-card">
          <h3>System Preferences</h3>
          <p>Manage application preferences.</p>
        </div>

        <div className="settings-card">
          <h3>Security Settings</h3>
          <p>Manage account security.</p>
        </div>
      </div>
    </div>
  );
}

export default Settings;