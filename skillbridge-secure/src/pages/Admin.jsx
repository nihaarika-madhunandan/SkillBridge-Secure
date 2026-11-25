import { useState, useEffect, useCallback } from "react";
import useAuth from "../hooks/useAuth";
import useToast from "../hooks/useToast";
import adminService from "../services/adminService";
import { fetchUploadBlobUrl } from "../services/fileService";
import StatCard from "../components/common/StatCard";
import LoadingSpinner from "../components/common/LoadingSpinner";
import ConfirmModal from "../components/common/ConfirmModal";
import PaginationComp from "../components/common/Pagination";
import { formatDate } from "../utils/formatters";

export default function Admin() {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();
  const [tab, setTab] = useState("dashboard");
  const [analytics, setAnalytics] = useState(null);
  const [users, setUsers] = useState([]);
  const [certs, setCerts] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState(null);
  const [showDelete, setShowDelete] = useState(false);
  const [page, setPage] = useState(1);
  const [totalUsers, setTotalUsers] = useState(0);

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminService.getAnalytics();
      if (res.data.success) setAnalytics(res.data.data);
    } catch { showToast("Failed", "error"); }
    finally { setLoading(false); }
  }, [showToast]);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminService.getUsers({ page, limit: 10 });
      if (res.data.success) {
        setUsers(res.data.data || []);
        setTotalUsers(res.data.total || 0);
      }
    } catch { showToast("Failed", "error"); }
    finally { setLoading(false); }
  }, [page, showToast]);

  const fetchCerts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminService.getCertificates({ page, limit: 10 });
      if (res.data.success) { setCerts(res.data.data || []); }
    } catch { showToast("Failed", "error"); }
    finally { setLoading(false); }
  }, [page, showToast]);

  const fetchReports = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminService.getCyberLabReports();
      if (res.data.success) setReports(res.data.data || []);
    } catch { showToast("Failed", "error"); }
    finally { setLoading(false); }
  }, [showToast]);

  useEffect(() => {
    if (!isAdmin) return;
    if (tab === "dashboard") fetchAnalytics();
    else if (tab === "users") fetchUsers();
    else if (tab === "certificates") fetchCerts();
    else if (tab === "reports") fetchReports();
  }, [tab, isAdmin, fetchAnalytics, fetchUsers, fetchCerts, fetchReports]);

  const handleDeleteUser = async () => {
    try { await adminService.deleteUser(deleteId); showToast("User deleted", "success"); fetchUsers(); }
    catch { showToast("Failed", "error"); }
    setShowDelete(false);
  };

  const handleCertAction = async (id, status) => {
    try { await adminService.approveCertificate(id, status); showToast(`Certificate ${status}`, "success"); fetchCerts(); }
    catch { showToast("Failed", "error"); }
  };

  const handleViewCertificate = async (path) => {
    try {
      const url = await fetchUploadBlobUrl(path);
      if (!url) return;
      window.open(url, "_blank", "noopener,noreferrer");
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch { showToast("Failed to open certificate", "error"); }
  };

  if (!isAdmin) return <div className="text-center py-5"><h3>Access Denied</h3><p className="text-muted">Admin access required</p></div>;

  return (
    <div>
      <h2 className="mb-4">{"\u2699"} Admin Panel</h2>
      <ul className="nav nav-tabs mb-4">
        {[
          { key: "dashboard", label: "Analytics" },
          { key: "users", label: "Users" },
          { key: "certificates", label: "Certificates" },
          { key: "reports", label: "Lab Reports" },
        ].map((t) => (
          <li key={t.key} className="nav-item">
            <button className={`nav-link ${tab === t.key ? "active" : ""}`} onClick={() => { setTab(t.key); setPage(1); }}>{t.label}</button>
          </li>
        ))}
      </ul>

      {loading ? <LoadingSpinner /> : (
        <>
          {tab === "dashboard" && analytics && (
            <div className="row g-4">
              <div className="col-sm-6 col-xl-3">
                <StatCard title="Total Users" value={analytics.total_users} icon="\uD83D\uDC65" color="primary" />
              </div>
              <div className="col-sm-6 col-xl-3">
                <StatCard title="Projects" value={analytics.total_projects} icon="\u2699\uFE0F" color="success" />
              </div>
              <div className="col-sm-6 col-xl-3">
                <StatCard title="Certificates" value={analytics.total_certificates} icon="\uD83C\uDFC5" color="warning" />
              </div>
              <div className="col-sm-6 col-xl-3">
                <StatCard title="Cyber Labs" value={analytics.total_cyberlabs} icon="\uD83D\uDD10" color="danger" />
              </div>
              <div className="col-12">
                <div className="glass-card p-4">
                  <h5>Recent Registrations</h5>
                  <div className="table-responsive">
                    <table className="table table-hover">
                      <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th></tr></thead>
                      <tbody>
                        {(analytics.recent_users || []).map((u) => (
                          <tr key={u.id}><td>{u.full_name}</td><td>{u.email}</td><td><span className="badge bg-primary">{u.role}</span></td><td>{formatDate(u.created_at)}</td></tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === "users" && (
            <div className="glass-card p-4">
              <div className="table-responsive">
                <table className="table table-hover">
                  <thead><tr><th>Name</th><th>Email</th><th>College</th><th>Role</th><th>Actions</th></tr></thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td>{u.full_name}</td><td>{u.email}</td><td>{u.college || "-"}</td>
                        <td><span className="badge bg-primary">{u.role}</span></td>
                        <td>
                          <button className="btn btn-sm btn-outline-danger" onClick={() => { setDeleteId(u.id); setShowDelete(true); }}>Delete</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <PaginationComp currentPage={page} totalPages={Math.ceil(totalUsers / 10) || 1} onPageChange={setPage} />
            </div>
          )}

          {tab === "certificates" && (
            <div className="glass-card p-4">
              <div className="table-responsive">
                <table className="table table-hover">
                  <thead><tr><th>Name</th><th>Organization</th><th>Status</th><th>Actions</th></tr></thead>
                  <tbody>
                    {certs.map((c) => (
                      <tr key={c.id}>
                        <td>{c.cert_name}</td><td>{c.organization}</td>
                        <td><span className={`badge bg-${c.status === "approved" ? "success" : c.status === "rejected" ? "danger" : "warning"}`}>{c.status}</span></td>
                        <td>
                          {c.file_path && <button className="btn btn-sm btn-outline-primary me-1" onClick={() => handleViewCertificate(c.file_path)}>View</button>}
                          {c.status === "pending" && (
                            <>
                              <button className="btn btn-sm btn-success me-1" onClick={() => handleCertAction(c.id, "approved")}>Approve</button>
                              <button className="btn btn-sm btn-danger" onClick={() => handleCertAction(c.id, "rejected")}>Reject</button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === "reports" && (
            <div className="glass-card p-4">
              <h5 className="mb-3">Cyber Lab Reports</h5>
              <div className="table-responsive">
                <table className="table table-hover">
                  <thead><tr><th>Platform</th><th>Total Labs</th><th>Completed</th><th>Avg Score</th></tr></thead>
                  <tbody>
                    {(reports || []).map((r, i) => (
                      <tr key={i}><td>{r.platform}</td><td>{r.total_labs}</td><td>{r.completed}</td><td>{r.avg_score || 0}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
      <ConfirmModal show={showDelete} onHide={() => setShowDelete(false)} onConfirm={handleDeleteUser} title="Delete User" message="Are you sure you want to delete this user?" confirmText="Delete" />
    </div>
  );
}
