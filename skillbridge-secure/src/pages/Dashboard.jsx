import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import useToast from "../hooks/useToast";
import dashboardService from "../services/dashboardService";
import reminderService from "../services/reminderService";
import StatCard from "../components/common/StatCard";
import LoadingSpinner from "../components/common/LoadingSpinner";
import { formatDate, formatRelativeTime } from "../utils/formatters";
import { REMINDER_CATEGORIES, STATUS_COLORS } from "../utils/constants";
import { getSweetMessage } from "../utils/sweetMessages";

const parseDueTimestamp = (item) => {
  if (item.due_at) {
    const raw = String(item.due_at);
    const iso = raw.includes("T") ? raw : raw.replace(" ", "T") + "Z";
    const parsed = new Date(iso);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  const dateStr = String(item.due_date || "").slice(0, 10);
  const timeStr = String(item.due_time || "00:00").slice(0, 5);
  return new Date(`${dateStr}T${timeStr}:00`);
};

export default function Dashboard() {
  const { user, isNewUser } = useAuth();
  const { showToast, showSweetToast } = useToast();
  const [stats, setStats] = useState(null);
  const [activity, setActivity] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [upcomingDeadlines, setUpcomingDeadlines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sweetIndex, setSweetIndex] = useState(0);
  const [dailyBanner, setDailyBanner] = useState(() => getSweetMessage("motivational"));

  const fetchData = useCallback(async () => {
    try {
      const [statsRes, activityRes, notifRes, deadlinesRes] = await Promise.allSettled([
        dashboardService.getStats(),
        dashboardService.getActivity(),
        dashboardService.getNotifications({ unread: true }),
        reminderService.getUpcoming(5),
      ]);
      if (statsRes.status === "fulfilled" && statsRes.value.data.success)
        setStats(statsRes.value.data.data);
      if (activityRes.status === "fulfilled" && activityRes.value.data.success)
        setActivity(activityRes.value.data.data || []);
      if (notifRes.status === "fulfilled" && notifRes.value.data.success) {
        const unreadOnly = (notifRes.value.data.data || []).filter((n) => !n.is_read);
        setNotifications(unreadOnly);
      }
      if (deadlinesRes.status === "fulfilled" && deadlinesRes.value.data.success) {
        setUpcomingDeadlines(deadlinesRes.value.data.data || []);
      }
    } catch {
      showToast("Failed to load dashboard data", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchData();
    showSweetToast(isNewUser ? "welcome" : "motivational", {
      triggerKey: "dashboard-visit",
      cooldownMs: 15 * 60 * 1000,
      title: isNewUser ? "Welcome Aboard" : "Daily Inspiration",
    });
    const handleRefresh = () => {
      dashboardService.getNotifications({ unread: true }).then((res) => {
        if (res.data?.success) {
          setNotifications((res.data.data || []).filter((n) => !n.is_read));
        }
      }).catch(() => {});
    };
    window.addEventListener("sb:notifications-refresh", handleRefresh);
    return () => window.removeEventListener("sb:notifications-refresh", handleRefresh);
  }, [fetchData, isNewUser, showSweetToast]);

  const markOneRead = async (id) => {
    try {
      await dashboardService.markRead(id);
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      window.dispatchEvent(new Event("sb:notifications-refresh"));
    } catch {
      showToast("Failed to mark notification as read", "error");
    }
  };

  const markAllRead = async () => {
    try {
      await dashboardService.markAllRead();
      setNotifications([]);
      window.dispatchEvent(new Event("sb:notifications-refresh"));
    } catch {
      showToast("Failed to mark notifications", "error");
    }
  };

  const completeDeadline = async (id) => {
    try {
      await reminderService.update(id, { status: "completed" });
      setUpcomingDeadlines((prev) => prev.filter((d) => d.id !== id));
      const shown = showSweetToast("productivity", {
        triggerKey: "goal-complete",
        cooldownMs: 15000,
        respectGlobalCooldown: false,
        prefix: "Goal completed!",
        title: "Milestone Achieved",
      });
      if (!shown) showToast("Reminder marked as completed", "success");
    } catch {
      showToast("Failed to update reminder", "error");
    }
  };

  const rotateSweetBanner = () => {
    const categories = ["motivational", "study", "cybersecurity", "productivity"];
    const nextIdx = (sweetIndex + 1) % categories.length;
    setSweetIndex(nextIdx);
    setDailyBanner(getSweetMessage(categories[nextIdx]));
  };

  if (loading) return <LoadingSpinner message="Loading dashboard..." />;

  const initials = user?.full_name
    ? user.full_name.split(" ").map((w) => w[0]).join("").toUpperCase().substring(0, 2)
    : "?";
  const firstName = user?.full_name?.split(" ")[0] || "User";
  const unreadNotifications = notifications.filter((n) => !n.is_read);

  const statCards = [
    { title: "Projects", value: stats?.total_projects || 0, icon: "\u2699\uFE0F", color: "primary" },
    { title: "Internships", value: stats?.total_internships || 0, icon: "\uD83C\uDFE5", color: "success" },
    { title: "Certificates", value: stats?.total_certificates || 0, icon: "\uD83C\uDFC5", color: "warning" },
    { title: "Cyber Labs", value: stats?.total_cyberlabs || 0, icon: "\uD83D\uDD10", color: "danger" },
  ];

  return (
    <div className="dashboard-page">
      <div className="welcome-card glass-card mb-4 p-4">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div className="d-flex align-items-center gap-3">
            <div className="user-avatar-lg">{initials}</div>
            <div>
              <h3 className="mb-1">
                {isNewUser ? `Welcome, ${firstName}!` : `Welcome back, ${firstName}!`}
              </h3>
              <p className="text-muted mb-0">
                {isNewUser
                  ? "Let's set up your career portfolio and cybersecurity workspace."
                  : "Here's an overview of your career portfolio"}
              </p>
            </div>
          </div>
          <div className="sweet-banner d-flex align-items-center gap-2">
            <span aria-hidden="true">{dailyBanner.icon}</span>
            <span className="sweet-banner-text">{dailyBanner.text}</span>
            <button
              type="button"
              className="sweet-banner-refresh"
              onClick={rotateSweetBanner}
              title="Show another uplifting message"
              aria-label="Show another uplifting message"
            >
              {"\u21BB"}
            </button>
          </div>
        </div>
      </div>

      <div className="row g-4 mb-4">
        {statCards.map((s, i) => (
          <div key={i} className="col-sm-6 col-xl-3">
            <StatCard {...s} />
          </div>
        ))}
      </div>

      <div className="row g-4">
        <div className="col-lg-8">
          <div className="glass-card p-4 mb-4">
            <h5 className="mb-3">Quick Actions</h5>
            <div className="row g-3">
              {[
                { to: "/timetable", label: "Weekly Timetable", icon: "\uD83D\uDCC5" },
                { to: "/reminders", label: "Add Reminder", icon: "\u23F0" },
                { to: "/projects", label: "Add Project", icon: "\u2795" },
                { to: "/internships", label: "Add Internship", icon: "\uD83C\uDFE5" },
                { to: "/certificates", label: "Upload Certificate", icon: "\uD83C\uDFC5" },
                { to: "/cyberlabs", label: "Log Lab", icon: "\uD83D\uDD10" },
                { to: "/password-checker", label: "Check Password", icon: "\uD83D\uDD11" },
                { to: "/url-checker", label: "Check URL", icon: "\uD83D\uDD17" },
              ].map((action, i) => (
                <div key={i} className="col-6 col-sm-4 col-md-3">
                  <Link to={action.to} className="quick-action-card glass-card d-block text-decoration-none p-3 text-center">
                    <div className="quick-action-icon">{action.icon}</div>
                    <small className="text-muted">{action.label}</small>
                  </Link>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-card p-4 mb-4">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="mb-0">Upcoming Deadlines</h5>
              <Link to="/reminders" className="btn btn-sm btn-outline-primary">
                Manage Reminders
              </Link>
            </div>
            {upcomingDeadlines.length === 0 ? (
              <p className="text-muted text-center py-3 mb-0">
                No upcoming deadlines. <Link to="/reminders">Create a reminder</Link> to stay on track!
              </p>
            ) : (
              <div className="d-flex flex-column gap-2">
                {upcomingDeadlines.map((item) => {
                  const isOverdue = parseDueTimestamp(item) < new Date();
                  const catLabel = REMINDER_CATEGORIES.find((c) => c.value === item.category)?.label || item.category;
                  return (
                    <div key={item.id} className="deadline-item d-flex justify-content-between align-items-center gap-3 p-3">
                      <div>
                        <div className="d-flex align-items-center gap-2 flex-wrap mb-1">
                          <strong className="small">{item.title}</strong>
                          <span className={`badge bg-${STATUS_COLORS[item.priority] || "secondary"} text-uppercase`}>
                            {item.priority}
                          </span>
                          <span className="badge bg-secondary">{catLabel}</span>
                        </div>
                        <small className={isOverdue ? "text-danger fw-semibold" : "text-muted"}>
                          {"\uD83D\uDCC6"} {formatDate(item.due_date)} at {String(item.due_time || "").slice(0, 5)}
                          {isOverdue && " (Overdue)"}
                        </small>
                      </div>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-success flex-shrink-0"
                        onClick={() => completeDeadline(item.id)}
                      >
                        Done
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="glass-card p-4">
            <h5 className="mb-3">Recent Activity</h5>
            {activity.length === 0 ? (
              <p className="text-muted text-center py-3">No recent activity yet. Start by adding a project or internship!</p>
            ) : (
              <div className="activity-list">
                {activity.map((item, i) => (
                  <div key={i} className="activity-item d-flex align-items-start gap-3 py-2 border-bottom">
                    <div className="activity-dot" />
                    <div>
                      <p className="mb-0">{item.action} {item.entity_type}</p>
                      <small className="text-muted">{formatRelativeTime(item.created_at)}</small>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="col-lg-4">
          <div className="glass-card p-4 mb-4">
            <div className="d-flex justify-content-between align-items-center mb-3 gap-2">
              <div className="d-flex align-items-center gap-2">
                <h5 className="mb-0">Unread Notifications</h5>
                {unreadNotifications.length > 0 && (
                  <span className="badge bg-primary">{unreadNotifications.length}</span>
                )}
              </div>
              {unreadNotifications.length > 0 && (
                <button className="btn btn-sm btn-outline-primary" onClick={markAllRead}>
                  Mark all read
                </button>
              )}
            </div>
            {unreadNotifications.length === 0 ? (
              <p className="text-muted text-center py-3 mb-0">No unread notifications</p>
            ) : (
              <div className="notification-list d-flex flex-column gap-2">
                {unreadNotifications.slice(0, 5).map((n) => (
                  <div key={n.id} className="notification-item unread d-flex justify-content-between align-items-start gap-2">
                    <div>
                      <strong className="d-block small">{n.title}</strong>
                      <small className="text-muted d-block">{n.message}</small>
                      <small className="text-muted">{formatRelativeTime(n.created_at)}</small>
                    </div>
                    <button
                      type="button"
                      className="btn btn-sm btn-link text-decoration-none p-0 flex-shrink-0"
                      onClick={() => markOneRead(n.id)}
                      title="Mark as read"
                    >
                      Mark read
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="glass-card p-4">
            <h5 className="mb-3">Profile Summary</h5>
            <div className="profile-summary">
              <div className="d-flex justify-content-between py-2 border-bottom">
                <span className="text-muted">Email</span>
                <span className="small">{user?.email || "-"}</span>
              </div>
              <div className="d-flex justify-content-between py-2 border-bottom">
                <span className="text-muted">College</span>
                <span className="small">{user?.college || "-"}</span>
              </div>
              <div className="d-flex justify-content-between py-2 border-bottom">
                <span className="text-muted">Department</span>
                <span className="small">{user?.department || "-"}</span>
              </div>
              <div className="d-flex justify-content-between py-2">
                <span className="text-muted">Role</span>
                <span className="badge bg-primary">{user?.role || "user"}</span>
              </div>
            </div>
            <Link to="/profile" className="btn btn-outline-primary w-100 mt-3">Edit Profile</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
