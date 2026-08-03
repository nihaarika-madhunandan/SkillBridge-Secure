import { useState } from "react";
import { Link, useLocation, Outlet, useNavigate } from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import useTheme from "../../hooks/useTheme";

export default function DashboardLayout() {
  const { user, logout, isAdmin } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = [
    { path: "/dashboard", label: "Dashboard", icon: "\u2302" },
    { path: "/projects", label: "Projects", icon: "\u2699\uFE0F" },
    { path: "/internships", label: "Internships", icon: "\uD83C\uDFE5" },
    { path: "/certificates", label: "Certificates", icon: "\uD83C\uDFC5" },
    { path: "/cyberlabs", label: "Cyber Labs", icon: "\uD83D\uDD10" },
    { path: "/password-checker", label: "Password Check", icon: "\uD83D\uDD11" },
    { path: "/url-checker", label: "URL Checker", icon: "\uD83D\uDD17" },
    { path: "/profile", label: "Profile", icon: "\uD83D\uDC64" },
  ];

  if (isAdmin) {
    navItems.push({ path: "/admin", label: "Admin Panel", icon: "\u2699" });
  }

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const initials = user?.full_name
    ? user.full_name.split(" ").map((w) => w[0]).join("").toUpperCase().substring(0, 2)
    : "?";

  return (
    <div className="dashboard-layout">
      <div
        className={`sidebar-overlay ${sidebarOpen ? "show" : ""}`}
        onClick={() => setSidebarOpen(false)}
      />
      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="sidebar-header">
          <Link to="/dashboard" className="sidebar-brand">
            <span className="brand-icon">{"\u26E8"}</span>
            <span className="brand-text">SkillBridge</span>
          </Link>
          <button
            className="btn-close btn-close-white d-lg-none"
            onClick={() => setSidebarOpen(false)}
          />
        </div>
        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`sidebar-link ${location.pathname === item.path ? "active" : ""}`}
              onClick={() => setSidebarOpen(false)}
            >
              <span className="sidebar-icon">{item.icon}</span>
              <span className="sidebar-label">{item.label}</span>
            </Link>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="user-avatar-sm">{initials}</div>
            <div className="user-info-sm">
              <div className="user-name-sm">{user?.full_name || "User"}</div>
              <div className="user-role-sm">{user?.role || "user"}</div>
            </div>
          </div>
        </div>
      </aside>

      <div className="main-wrapper">
        <header className="top-navbar glass-nav">
          <button
            className="btn btn-link sidebar-toggle d-lg-none"
            onClick={() => setSidebarOpen(true)}
          >
            <span style={{ fontSize: "1.5rem" }}>{"\u2630"}</span>
          </button>
          <div className="d-flex align-items-center ms-auto gap-3">
            <button
              className="btn btn-link theme-toggle"
              onClick={toggleTheme}
              title={isDark ? "Light Mode" : "Dark Mode"}
            >
              {isDark ? "\u2600\uFE0F" : "\uD83C\uDF19"}
            </button>
            <div className="dropdown">
              <button
                className="btn btn-link user-dropdown d-flex align-items-center gap-2 text-decoration-none"
                data-bs-toggle="dropdown"
              >
                <div className="user-avatar-sm">{initials}</div>
                <span className="d-none d-md-inline user-name-nav">
                  {user?.full_name || "User"}
                </span>
              </button>
              <ul className="dropdown-menu dropdown-menu-end">
                <li>
                  <Link className="dropdown-item" to="/profile">
                    {"\u263A"} Profile
                  </Link>
                </li>
                <li>
                  <hr className="dropdown-divider" />
                </li>
                <li>
                  <button className="dropdown-item text-danger" onClick={handleLogout}>
                    {"\u2190"} Logout
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </header>
        <main className="main-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
