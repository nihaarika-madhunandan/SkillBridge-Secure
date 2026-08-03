import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import useToast from "../hooks/useToast";
import dashboardService from "../services/dashboardService";
import StatCard from "../components/common/StatCard";
import LoadingSpinner from "../components/common/LoadingSpinner";
import { formatRelativeTime } from "../utils/formatters";

export default function Dashboard() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [stats, setStats] = useState(null);
  const [activity, setActivity] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const [statsRes, activityRes, notifRes] = await Promise.allSettled([
        dashboardService.getStats(),
        dashboardService.getActivity(),
        dashboardService.getNotifications(),
      ]);
      if (statsRes.status === "fulfilled" && statsRes.value.data.success)
        setStats(statsRes.value.data.data);
      if (activityRes.status === "fulfilled" && activityRes.value.data.success)
        setActivity(activityRes.value.data.data || []);
      if (notifRes.status === "fulfilled" && notifRes.value.data.success)
        setNotifications(notifRes.value.data.data || []);
    } catch {
      showToast("Failed to load dashboard data", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const markAllRead = async () => {
    try {
      await dashboardService.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    } catch {
      showToast("Failed to mark notifications", "error");
    }
  };

  if (loading) return <LoadingSpinner message="Loading dashboard..." />;

  const initials = user?.full_name
    ? user.full_name.split(" ").map((w) => w[0]).join("").toUpperCase().substring(0, 2)
    : "?";

  const statCards = [
    { title: "Projects", value: stats?.total_projects || 0, icon: "\u2699\uFE0F", color: "primary" },
    { title: "Internships", value: stats?.total_internships || 0, icon: "\uD83C\uDFE5", color: "success" },
    { title: "Certificates", value: stats?.total_certificates || 0, icon: "\uD83C\uDFC5", color: "warning" },
    { title: "Cyber Labs", value: stats?.total_cyberlabs || 0, icon: "\uD83D\uDD10", color: "danger" },
  ];

  return (
    <div className="dashboard-page">
      <div className="welcome-card glass-card mb-4 p-4">
        <div className="d-flex align-items-center gap-3">
          <div className="user-avatar-lg">{initials}</div>
          <div>
            <h3 className="mb-1">Welcome back, {user?.full_name?.split(" ")[0] || "User"}!</h3>
            <p className="text-muted mb-0">Here's an overview of your career portfolio</p>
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
                { to: "/projects", label: "Add Project", icon: "\u2795" },
                { to: "/internships", label: "Add Internship", icon: "\uD83C\uDFE5" },
                { to: "/certificates", label: "Upload Certificate", icon: "\uD83C\uDFC5" },
                { to: "/cyberlabs", label: "Log Lab", icon: "\uD83D\uDD10" },
                { to: "/password-checker", label: "Check Password", icon: "\uD83D\uDD11" },
                { to: "/url-checker", label: "Check URL", icon: "\uD83D\uDD17" },
              ].map((action, i) => (
                <div key={i} className="col-sm-6 col-md-4">
                  <Link to={action.to} className="quick-action-card glass-card d-block text-decoration-none p-3 text-center">
                    <div className="quick-action-icon">{action.icon}</div>
                    <small className="text-muted">{action.label}</small>
                  </Link>
                </div>
              ))}
            </div>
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
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="mb-0">Notifications</h5>
              {notifications.some((n) => !n.is_read) && (
                <button className="btn btn-sm btn-outline-primary" onClick={markAllRead}>
                  Mark all read
                </button>
              )}
            </div>
            {notifications.length === 0 ? (
              <p className="text-muted text-center py-3">No notifications</p>
            ) : (
              <div className="notification-list">
                {notifications.slice(0, 5).map((n) => (
                  <div key={n.id} className={`notification-item py-2 border-bottom ${!n.is_read ? "unread" : ""}`}>
                    <strong className="d-block small">{n.title}</strong>
                    <small className="text-muted">{n.message}</small>
                    <small className="d-block text-muted">{formatRelativeTime(n.created_at)}</small>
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
