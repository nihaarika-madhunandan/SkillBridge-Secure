import { useState, useEffect, useRef, useCallback } from "react";
import { Link, useLocation, Outlet, useNavigate } from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import useTheme from "../../hooks/useTheme";
import useToast from "../../hooks/useToast";
import dashboardService from "../../services/dashboardService";
import { formatRelativeTime } from "../../utils/formatters";

export default function DashboardLayout() {
  const { user, logout, isAdmin, isAuthenticated } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [unreadNotifs, setUnreadNotifs] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const dropdownRef = useRef(null);
  const notifRef = useRef(null);
  const seenNotifIdsRef = useRef(new Set());
  const initializedNotifsRef = useRef(false);

  const loadUnreadNotifications = useCallback(async () => {
    if (!isAuthenticated) {
      setUnreadNotifs([]);
      setUnreadCount(0);
      return;
    }
    try {
      const [res, countRes] = await Promise.allSettled([
        dashboardService.getNotifications({ unread: true }),
        dashboardService.getNotificationCount(),
      ]);
      if (res.status === "fulfilled" && res.value.data?.success) {
        const list = (res.value.data.data || []).filter((n) => !n.is_read);
        if (initializedNotifsRef.current) {
          list.forEach((n) => {
            if (!seenNotifIdsRef.current.has(n.id)) {
              showToast(n.title, "info");
            }
          });
        } else {
          initializedNotifsRef.current = true;
        }
        seenNotifIdsRef.current = new Set(list.map((n) => n.id));
        setUnreadNotifs(list);
      }
      if (countRes.status === "fulfilled" && countRes.value.data?.success) {
        setUnreadCount(Number(countRes.value.data.data?.count) || 0);
      }
    } catch {
      // Ignore background poll errors silently
    }
  }, [isAuthenticated, showToast]);

  useEffect(() => {
    loadUnreadNotifications();
  }, [loadUnreadNotifications, location.pathname]);

  useEffect(() => {
    if (!isAuthenticated) return;
    const interval = setInterval(loadUnreadNotifications, 45000);
    const handleRefresh = () => loadUnreadNotifications();
    window.addEventListener("sb:notifications-refresh", handleRefresh);
    return () => {
      clearInterval(interval);
      window.removeEventListener("sb:notifications-refresh", handleRefresh);
    };
  }, [isAuthenticated, loadUnreadNotifications]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setDropdownOpen(false);
        setNotifOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const handleMarkOneRead = async (id) => {
    try {
      await dashboardService.markRead(id);
      setUnreadNotifs((prev) => prev.filter((n) => n.id !== id));
      window.dispatchEvent(new Event("sb:notifications-refresh"));
    } catch {
      showToast("Failed to mark notification as read", "error");
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await dashboardService.markAllRead();
      setUnreadNotifs([]);
      window.dispatchEvent(new Event("sb:notifications-refresh"));
    } catch {
      showToast("Failed to mark notifications", "error");
    }
  };

  const navItems = [
    { path: "/dashboard", label: "Dashboard", icon: "\u2302" },
    { path: "/timetable", label: "Timetable", icon: "\uD83D\uDCC5" },
    { path: "/reminders", label: "Reminders", icon: "\u23F0" },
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

  const handleLogout = async () => {
    await logout();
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
            <div className="dropdown" ref={notifRef}>
              <button
                type="button"
                className="btn notification-bell-btn position-relative"
                aria-label="Unread notifications"
                aria-expanded={notifOpen}
                onClick={() => setNotifOpen((prev) => !prev)}
                title="Notifications"
              >
                {"\uD83D\uDD14"}
                {unreadCount > 0 && (
                  <span className="notification-bell-badge">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>
              <div className={`dropdown-menu dropdown-menu-end user-dropdown-menu notification-bell-menu ${notifOpen ? "show" : ""}`}>
                <div className="d-flex justify-content-between align-items-center px-2 py-1 border-bottom mb-1">
                  <strong className="small">Notifications</strong>
                  {unreadNotifs.length > 0 && (
                    <button
                      type="button"
                      className="btn btn-sm btn-link p-0 text-decoration-none"
                      onClick={handleMarkAllRead}
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                {unreadNotifs.length === 0 ? (
                  <div className="text-muted small text-center py-3 px-2">
                    No unread notifications
                  </div>
                ) : (
                  <div className="notification-bell-list">
                    {unreadNotifs.slice(0, 6).map((n) => (
                      <div key={n.id} className="notification-bell-item p-2 rounded">
                        <div className="d-flex justify-content-between align-items-start gap-2">
                          <Link
                            to={n.link || "/reminders"}
                            className="text-decoration-none flex-grow-1"
                            onClick={() => setNotifOpen(false)}
                          >
                            <div className="fw-semibold small" style={{ color: "var(--text)" }}>{n.title}</div>
                            <div className="small text-muted">{n.message}</div>
                            <div className="small text-muted">{formatRelativeTime(n.created_at)}</div>
                          </Link>
                          <button
                            type="button"
                            className="btn btn-sm btn-link p-0 text-decoration-none flex-shrink-0"
                            onClick={() => handleMarkOneRead(n.id)}
                          >
                            Read
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <button
              className="btn btn-link theme-toggle"
              onClick={toggleTheme}
              title={isDark ? "Light Mode" : "Dark Mode"}
            >
              {isDark ? "\u2600\uFE0F" : "\uD83C\uDF19"}
            </button>
            <div className="dropdown" ref={dropdownRef}>
              <button
                type="button"
                className="btn user-dropdown d-flex align-items-center gap-2 text-decoration-none"
                aria-expanded={dropdownOpen}
                onClick={() => setDropdownOpen((prev) => !prev)}
              >
                <div className="user-avatar-sm">{initials}</div>
                <span className="d-none d-md-inline user-name-nav">
                  {user?.full_name || "User"}
                </span>
                <span className="dropdown-caret" aria-hidden="true">{"\u25BE"}</span>
              </button>
              <ul className={`dropdown-menu dropdown-menu-end user-dropdown-menu ${dropdownOpen ? "show" : ""}`}>
                <li>
                  <Link
                    className="dropdown-item user-dropdown-item"
                    to="/profile"
                    onClick={() => setDropdownOpen(false)}
                  >
                    {"\u263A"} Profile
                  </Link>
                </li>
                <li>
                  <hr className="dropdown-divider" />
                </li>
                <li>
                  <button
                    type="button"
                    className="dropdown-item user-dropdown-item user-dropdown-logout"
                    onClick={() => {
                      setDropdownOpen(false);
                      handleLogout();
                    }}
                  >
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
