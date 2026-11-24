import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import useTheme from "../../hooks/useTheme";

export default function PublicNavbar() {
  const { isAuthenticated } = useAuth();
  const { isDark } = useTheme();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <nav className={`navbar navbar-expand-lg ${isDark ? "navbar-dark" : "navbar-light"} glass-nav fixed-top`}>
      <div className="container">
        <Link className="navbar-brand fw-bold d-flex align-items-center gap-2" to="/" onClick={() => setMenuOpen(false)}>
          <span style={{ fontSize: "1.5rem" }}>{"\u26E8"}</span>
          <span className="brand-gradient-text">SkillBridge Secure</span>
        </Link>
        <button
          className="navbar-toggler"
          type="button"
          aria-controls="mainNav"
          aria-expanded={menuOpen}
          aria-label="Toggle navigation"
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          <span className="navbar-toggler-icon" />
        </button>
        <div className={`collapse navbar-collapse ${menuOpen ? "show" : ""}`} id="mainNav">
          <ul className="navbar-nav me-auto mb-2 mb-lg-0">
            <li className="nav-item">
              <Link
                className={`nav-link ${location.pathname === "/" ? "active" : ""}`}
                to="/"
                onClick={() => setMenuOpen(false)}
              >
                Home
              </Link>
            </li>
            <li className="nav-item">
              <a className="nav-link" href="#features" onClick={() => setMenuOpen(false)}>
                Features
              </a>
            </li>
            <li className="nav-item">
              <a className="nav-link" href="#about" onClick={() => setMenuOpen(false)}>
                About
              </a>
            </li>
          </ul>
          <div className="d-flex gap-2">
            {isAuthenticated ? (
              <Link to="/dashboard" className="btn btn-primary-gradient btn-sm" onClick={() => setMenuOpen(false)}>
                Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className={`btn btn-sm ${isDark ? "btn-outline-light" : "btn-outline-primary"}`}
                  onClick={() => setMenuOpen(false)}
                >
                  Login
                </Link>
                <Link to="/register" className="btn btn-primary-gradient btn-sm" onClick={() => setMenuOpen(false)}>
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
