import { Eye, EyeOff } from "lucide-react";
import "./Login.css";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";

import { authenticateUser } from "../../data/authStorage";
import { startAttendance } from "../../redux/features/attendance/attendanceSlice";

function Login() {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const navigate = useNavigate();
  const dispatch = useDispatch();

  const handleLogin = (e) => {
    e.preventDefault();

    try {
      const user = authenticateUser(identifier, password);

      if (!user) {
        alert("Invalid Username, Email or Password");
        return;
      }

      if (user.status === "Inactive") {
        alert("Your account is inactive. Please contact the admin.");
        return;
      }

      // Store logged-in user without password
      const { password: userPassword, ...safeUser } = user;

      if (
        user.role !== "admin" &&
        user.role !== "employee"
      ) {
        alert("Invalid user role");
        return;
      }

      localStorage.setItem(
        "loggedInUser",
        JSON.stringify(safeUser)
      );

      if (user.role === "admin") {
        navigate("/admin");
      } else if (user.role === "employee") {
        dispatch(startAttendance(user.email));
        navigate("/employee");
      }

    } catch (error) {
      console.error("Login error:", error);
      alert("Unable to login. Please try again.");
    }
  };

  return (
    <div className="login-container">
      <div className="login-box">
        <h1>Employee Management System</h1>
        <p>Login to your account</p>

        <form onSubmit={handleLogin}>
          <input
            type="text"
            placeholder="Enter Username or Email"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            autoComplete="username"
            required
          />

          <div className="password-wrapper">
  <input
    type={showPassword ? "text" : "password"}
    placeholder="Enter Password"
    value={password}
    onChange={(e) => setPassword(e.target.value)}
    autoComplete="current-password"
    required
  />

  <button
    type="button"
    className="password-toggle"
    onClick={() => setShowPassword((prev) => !prev)}
  >
    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
  </button>
</div>

          <button type="submit">
            Login
          </button>
        </form>
      </div>
    </div>
  );
}

export default Login;
