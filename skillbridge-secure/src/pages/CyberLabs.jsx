import { useState, useEffect, useCallback } from "react";
import cyberLabService from "../services/cyberLabService";
import useToast from "../hooks/useToast";
import PageHeader from "../components/common/PageHeader";
import LoadingSpinner from "../components/common/LoadingSpinner";
import EmptyState from "../components/common/EmptyState";
import ConfirmModal from "../components/common/ConfirmModal";
import PaginationComp from "../components/common/Pagination";
import { CYBER_PLATFORMS, DIFFICULTY_LEVELS, STATUS_COLORS } from "../utils/constants";

export default function CyberLabs() {
  const { showToast, showSweetToast } = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [showDelete, setShowDelete] = useState(false);
  const [search, setSearch] = useState("");
  const [platformFilter, setPlatformFilter] = useState("");
  const [diffFilter, setDiffFilter] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [form, setForm] = useState({ platform: "tryhackme", lab_name: "", difficulty: "easy", score: 0, total_tasks: 0, completed_tasks: 0, url: "", status: "in-progress" });
  const [submitting, setSubmitting] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await cyberLabService.getAll({ search, platform: platformFilter, difficulty: diffFilter, page, limit: 10 });
      if (res.data.success) { setItems(res.data.data || []); setTotal(res.data.total || 0); }
    } catch { showToast("Failed to load labs", "error"); }
    finally { setLoading(false); }
  }, [search, platformFilter, diffFilter, page, showToast]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const openCreate = () => { setForm({ platform: "tryhackme", lab_name: "", difficulty: "easy", score: 0, total_tasks: 0, completed_tasks: 0, url: "", status: "in-progress" }); setEditItem(null); setShowModal(true); };
  const openEdit = (item) => { setForm({ platform: item.platform, lab_name: item.lab_name, difficulty: item.difficulty, score: item.score || 0, total_tasks: item.total_tasks || 0, completed_tasks: item.completed_tasks || 0, url: item.url || "", status: item.status }); setEditItem(item); setShowModal(true); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.lab_name.trim()) return showToast("Lab name is required", "error");
    setSubmitting(true);
    try {
      if (editItem) {
        await cyberLabService.update(editItem.id, form);
        if (editItem.status !== "completed" && form.status === "completed") {
          const shown = showSweetToast("cybersecurity", {
            triggerKey: "cyberlab-milestone",
            cooldownMs: 30000,
            prefix: "Lab completed!",
            title: "Security Skill Up",
          });
          if (!shown) showToast("Updated", "success");
        } else {
          showToast("Updated", "success");
        }
      } else {
        await cyberLabService.create(form);
        const shown = showSweetToast("cybersecurity", {
          triggerKey: "cyberlab-create",
          cooldownMs: 45000,
          prefix: "Lab logged!",
          title: "Cyber Practice",
        });
        if (!shown) showToast("Created", "success");
      }
      setShowModal(false); fetchData();
    } catch (err) { showToast(err.response?.data?.error || "Failed", "error"); }
    finally { setSubmitting(false); }
  };

  const handleDelete = async () => {
    try { await cyberLabService.remove(deleteId); showToast("Deleted", "success"); fetchData(); }
    catch { showToast("Failed", "error"); }
    setShowDelete(false);
  };

  const getProgress = (item) => item.total_tasks > 0 ? Math.round((item.completed_tasks / item.total_tasks) * 100) : 0;

  return (
    <div>
      <PageHeader title="Cyber Labs" subtitle="Track your cybersecurity lab progress" actionLabel="+ New Lab" onAction={openCreate} />
      <div className="d-flex gap-3 mb-4 flex-wrap">
        <input className="form-control" style={{ maxWidth: 300 }} placeholder="Search labs..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        <select className="form-select" style={{ maxWidth: 180 }} value={platformFilter} onChange={(e) => { setPlatformFilter(e.target.value); setPage(1); }}>
          {CYBER_PLATFORMS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
        </select>
        <select className="form-select" style={{ maxWidth: 160 }} value={diffFilter} onChange={(e) => { setDiffFilter(e.target.value); setPage(1); }}>
          {DIFFICULTY_LEVELS.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
        </select>
      </div>
      {loading ? <LoadingSpinner /> : items.length === 0 ? (
        <EmptyState icon="\uD83D\uDD10" title="No Labs" message="Start tracking your cyber labs" actionLabel="Add Lab" onAction={openCreate} />
      ) : (
        <>
          <div className="row g-4">
            {items.map((item) => (
              <div key={item.id} className="col-md-6 col-xl-4">
                <div className="glass-card p-4 h-100">
                  <div className="d-flex justify-content-between align-items-start mb-2">
                    <h6 className="mb-0 fw-bold">{item.lab_name}</h6>
                    <span className={`badge bg-${STATUS_COLORS[item.status] || "secondary"}`}>{item.status}</span>
                  </div>
                  <div className="mb-2">
                    <span className="badge bg-info me-1">{CYBER_PLATFORMS.find(p => p.value === item.platform)?.label || item.platform}</span>
                    <span className={`badge bg-${STATUS_COLORS[item.difficulty] || "secondary"}`}>{item.difficulty}</span>
                  </div>
                  <div className="mb-2">
                    <div className="d-flex justify-content-between small text-muted mb-1">
                      <span>Progress: {item.completed_tasks}/{item.total_tasks} tasks</span>
                      <span>{getProgress(item)}%</span>
                    </div>
                    <div className="progress" style={{ height: "8px" }}>
                      <div className="progress-bar bg-primary" style={{ width: `${getProgress(item)}%` }} />
                    </div>
                  </div>
                  <div className="small text-muted mb-2">Score: {item.score || 0}</div>
                  <div className="d-flex gap-2">
                    <button className="btn btn-sm btn-outline-warning" onClick={() => openEdit(item)}>Edit</button>
                    <button className="btn btn-sm btn-outline-danger ms-auto" onClick={() => { setDeleteId(item.id); setShowDelete(true); }}>Delete</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <PaginationComp currentPage={page} totalPages={Math.ceil(total / 10) || 1} onPageChange={setPage} />
        </>
      )}

      {showModal && (
        <div className="modal fade show d-block" style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content glass-card border-0">
              <div className="modal-header border-0">
                <h5>{editItem ? "Edit Lab" : "New Lab"}</h5>
                <button className="btn-close" onClick={() => setShowModal(false)} />
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body">
                  <div className="mb-3"><label className="form-label">Lab Name *</label><input className="form-control" value={form.lab_name} onChange={(e) => setForm({ ...form, lab_name: e.target.value })} required /></div>
                  <div className="row">
                    <div className="col-md-6 mb-3"><label className="form-label">Platform</label><select className="form-select" value={form.platform} onChange={(e) => setForm({ ...form, platform: e.target.value })}>{CYBER_PLATFORMS.filter(p => p.value).map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}</select></div>
                    <div className="col-md-6 mb-3"><label className="form-label">Difficulty</label><select className="form-select" value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}>{DIFFICULTY_LEVELS.filter(d => d.value).map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}</select></div>
                  </div>
                  <div className="row">
                    <div className="col-md-4 mb-3"><label className="form-label">Score</label><input type="number" className="form-control" value={form.score} onChange={(e) => setForm({ ...form, score: parseInt(e.target.value) || 0 })} /></div>
                    <div className="col-md-4 mb-3"><label className="form-label">Total Tasks</label><input type="number" className="form-control" value={form.total_tasks} onChange={(e) => setForm({ ...form, total_tasks: parseInt(e.target.value) || 0 })} /></div>
                    <div className="col-md-4 mb-3"><label className="form-label">Completed</label><input type="number" className="form-control" value={form.completed_tasks} onChange={(e) => setForm({ ...form, completed_tasks: parseInt(e.target.value) || 0 })} /></div>
                  </div>
                  <div className="mb-3"><label className="form-label">URL</label><input className="form-control" placeholder="https://..." value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} /></div>
                  <div className="mb-3"><label className="form-label">Status</label><select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}><option value="in-progress">In Progress</option><option value="completed">Completed</option></select></div>
                </div>
                <div className="modal-footer border-0">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary-gradient" disabled={submitting}>{submitting ? "Saving..." : editItem ? "Update" : "Create"}</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
      <ConfirmModal show={showDelete} onHide={() => setShowDelete(false)} onConfirm={handleDelete} title="Delete Lab" message="Are you sure?" confirmText="Delete" />
    </div>
  );
}
