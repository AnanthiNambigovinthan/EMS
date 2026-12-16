import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { ShieldCheck } from "lucide-react";
import NotificationBell from "./NotificationBell";
import {
  fetchAdminProfile,
  fetchCompanySettings,
} from "../redux/features/settings/settingsSlice";
import "./Navbar.css";

function Navbar() {
  const dispatch = useDispatch();
  const {
    adminProfile,
    companySettings,
    profileLoading,
    profileError,
    companyLoading,
    companyError,
  } = useSelector((state) => state.adminSettings);

  useEffect(() => {
    if (!adminProfile && !profileLoading && !profileError) {
      dispatch(fetchAdminProfile());
    }
    if (!companySettings && !companyLoading && !companyError) {
      dispatch(fetchCompanySettings());
    }
  }, [
    adminProfile,
    companySettings,
    companyLoading,
    companyError,
    dispatch,
    profileLoading,
    profileError,
  ]);

  return (
    <header className="admin-navbar">

      <div className="navbar-title">
        <h2>Admin Panel</h2>
        <p>{companySettings?.name || "Employee Management System"}</p>
      </div>

      <div className="navbar-right">

        <NotificationBell />

        <div className="admin-avatar">
          {adminProfile?.photo ? (
            <img src={adminProfile.photo} alt="" />
          ) : (
            <ShieldCheck size={22} />
          )}
        </div>

        <div className="admin-info">
          <h4>{adminProfile?.fullName || "Administrator"}</h4>
          <span>Admin</span>
        </div>

      </div>

    </header>
  );
}

export default Navbar;