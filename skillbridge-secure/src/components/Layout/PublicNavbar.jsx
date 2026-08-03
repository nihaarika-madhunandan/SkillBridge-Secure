import { Link, useLocation } from "react-router-dom";
import useAuth from "../../hooks/useAuth";

export default function PublicNavbar() {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  return (
    <nav className="navbar navbar-expand-lg navbar-dark glass-nav fixed-top">
      <div className="container">
        <Link className="navbar-brand fw-bold d-flex align-items-center gap-2" to="/">
          <span style={{ fontSize: "1.5rem" }}>{"\u26E8"}</span>
          <span className="brand-gradient-text">SkillBridge Secure</span>
        </Link>
        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#mainNav"
        >
          <span className="navbar-toggler-icon" />
        </button>
        <div className="collapse navbar-collapse" id="mainNav">
          <ul className="navbar-nav me-auto mb-2 mb-lg-0">
            <li className="nav-item">
              <Link
                className={`nav-link ${location.pathname === "/" ? "active" : ""}`}
                to="/"
              >
                Home
              </Link>
            </li>
            <li className="nav-item">
              <a className="nav-link" href="#features">
                Features
              </a>
            </li>
            <li className="nav-item">
              <a className="nav-link" href="#about">
                About
              </a>
            </li>
          </ul>
          <div className="d-flex gap-2">
            {isAuthenticated ? (
              <Link to="/dashboard" className="btn btn-primary-gradient btn-sm">
                Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn btn-outline-light btn-sm">
                  Login
                </Link>
                <Link to="/register" className="btn btn-primary-gradient btn-sm">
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
