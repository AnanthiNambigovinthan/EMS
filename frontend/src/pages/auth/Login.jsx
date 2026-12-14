
import { Eye, EyeOff } from "lucide-react";
import "./Login.css";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";

import { loginUser } from "../../api/authApi";
import { startAttendance } from "../../redux/features/attendance/attendanceSlice";

function Login() {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const navigate = useNavigate();
  const dispatch = useDispatch();

  const handleLogin = async (e) => {
    e.preventDefault();

    try {
      const data = await loginUser(identifier.trim(), password);

      const safeUser = {
        email: data.email,
        username: data.username || data.email,
        role: data.role,
      };

      localStorage.setItem("access_token", data.access_token);
      localStorage.setItem(
        "loggedInUser",
        JSON.stringify(safeUser)
      );

      if (data.role === "admin") {
        navigate("/admin");
      } else if (data.role === "employee") {
        dispatch(startAttendance(data.email));
        navigate("/employee");
      } else {
        throw new Error("Invalid user role");
      }

    } catch (error) {
      console.error("Login error:", error);
      alert(error.message || "Unable to login. Please try again.");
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

          <button type="submit">Login</button>
        </form>
      </div>
    </div>
  );
}

export default Login;
