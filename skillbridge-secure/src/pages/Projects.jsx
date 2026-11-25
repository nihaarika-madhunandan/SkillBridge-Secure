import { useState, useEffect, useCallback } from "react";
import projectService from "../services/projectService";
import { getUploadUrl } from "../services/fileService";
import useToast from "../hooks/useToast";
import PageHeader from "../components/common/PageHeader";
import LoadingSpinner from "../components/common/LoadingSpinner";
import EmptyState from "../components/common/EmptyState";
import ConfirmModal from "../components/common/ConfirmModal";
import PaginationComp from "../components/common/Pagination";
import { formatDate } from "../utils/formatters";
import { PROJECT_STATUSES, STATUS_COLORS } from "../utils/constants";

export default function Projects() {
  const { showToast, showSweetToast } = useToast();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [showDelete, setShowDelete] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [form, setForm] = useState({ title: "", description: "", technologies: "", github_link: "", live_demo: "", status: "planned" });
  const [submitting, setSubmitting] = useState(false);
  const [screenshot, setScreenshot] = useState(null);

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    try {
      const res = await projectService.getAll({ search, status: statusFilter, page, limit: 10 });
      if (res.data.success) {
        setProjects(res.data.data || []);
        setTotal(res.data.total || 0);
      }
    } catch { showToast("Failed to load projects", "error"); }
    finally { setLoading(false); }
  }, [search, statusFilter, page, showToast]);

  useEffect(() => { fetchProjects(); }, [fetchProjects]);

  const openCreate = () => { setForm({ title: "", description: "", technologies: "", github_link: "", live_demo: "", status: "planned" }); setScreenshot(null); setEditItem(null); setShowModal(true); };
  const openEdit = (p) => { setForm({ title: p.title, description: p.description, technologies: p.technologies || "", github_link: p.github_link || "", live_demo: p.live_demo || "", status: p.status }); setScreenshot(null); setEditItem(p); setShowModal(true); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return showToast("Title is required", "error");
    setSubmitting(true);
    const payload = screenshot ? new FormData() : form;
    if (screenshot) {
      Object.entries(form).forEach(([key, value]) => payload.append(key, value));
      payload.append("screenshot", screenshot);
    }
    try {
      if (editItem) {
        await projectService.update(editItem.id, payload);
        if (editItem.status !== "completed" && form.status === "completed") {
          const shown = showSweetToast("motivational", {
            triggerKey: "project-milestone",
            cooldownMs: 30000,
            prefix: "Project completed!",
            title: "Milestone Achieved",
          });
          if (!shown) showToast("Project updated", "success");
        } else {
          showToast("Project updated", "success");
        }
      } else {
        await projectService.create(payload);
        const shown = showSweetToast("motivational", {
          triggerKey: "project-create",
          cooldownMs: 45000,
          prefix: "Project added!",
          title: "Portfolio Growing",
        });
        if (!shown) showToast("Project created", "success");
      }
      setShowModal(false);
      setScreenshot(null);
      fetchProjects();
    } catch (err) {
      showToast(err.response?.data?.error || "Operation failed", "error");
    } finally { setSubmitting(false); }
  };

  const handleDelete = async () => {
    try {
      await projectService.remove(deleteId);
      showToast("Project deleted", "success");
      fetchProjects();
    } catch { showToast("Failed to delete", "error"); }
    setShowDelete(false);
  };

  return (
    <div>
      <PageHeader title="Projects" subtitle="Manage your projects" actionLabel="+ New Project" onAction={openCreate} />
      <div className="d-flex gap-3 mb-4 flex-wrap">
        <input className="form-control" style={{ maxWidth: 300 }} placeholder="Search projects..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        <select className="form-select" style={{ maxWidth: 200 }} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
          {PROJECT_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
      </div>
      {loading ? <LoadingSpinner /> : projects.length === 0 ? (
        <EmptyState icon="\u2699\uFE0F" title="No Projects" message="Start by adding your first project" actionLabel="Add Project" onAction={openCreate} />
      ) : (
        <>
          <div className="row g-4">
            {projects.map((p) => (
              <div key={p.id} className="col-md-6 col-xl-4">
                <div className="glass-card p-4 h-100 project-card">
                  <div className="d-flex justify-content-between align-items-start mb-2">
                    <h5 className="mb-0">{p.title}</h5>
                    <span className={`badge bg-${STATUS_COLORS[p.status] || "secondary"}`}>{p.status}</span>
                  </div>
                  <p className="text-muted small mb-3">{p.description?.substring(0, 120)}{p.description?.length > 120 ? "..." : ""}</p>
                  {p.technologies && (
                    <div className="mb-3">
                      {p.technologies.split(",").map((t, i) => (
                        <span key={i} className="badge bg-light text-dark me-1 mb-1">{t.trim()}</span>
                      ))}
                    </div>
                  )}
                  <div className="d-flex gap-2 mt-auto">
                    {p.github_link && <a href={p.github_link} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-outline-dark">GitHub</a>}
                    {p.live_demo && <a href={p.live_demo} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-outline-primary">Demo</a>}
                    {p.screenshot && <a href={getUploadUrl(p.screenshot)} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-outline-secondary">Screenshot</a>}
                    <button className="btn btn-sm btn-outline-warning ms-auto" onClick={() => openEdit(p)}>Edit</button>
                    <button className="btn btn-sm btn-outline-danger" onClick={() => { setDeleteId(p.id); setShowDelete(true); }}>Delete</button>
                  </div>
                  <small className="text-muted d-block mt-2">{formatDate(p.created_at)}</small>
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
                <h5>{editItem ? "Edit Project" : "New Project"}</h5>
                <button className="btn-close" onClick={() => setShowModal(false)} />
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label">Title *</label>
                    <input className="form-control" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Description</label>
                    <textarea className="form-control" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Technologies</label>
                    <input className="form-control" placeholder="React, Node.js, MySQL" value={form.technologies} onChange={(e) => setForm({ ...form, technologies: e.target.value })} />
                  </div>
                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label className="form-label">GitHub Link</label>
                      <input className="form-control" value={form.github_link} onChange={(e) => setForm({ ...form, github_link: e.target.value })} />
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Live Demo</label>
                      <input className="form-control" value={form.live_demo} onChange={(e) => setForm({ ...form, live_demo: e.target.value })} />
                    </div>
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Screenshot</label>
                    <input type="file" className="form-control" accept=".jpg,.jpeg,.png,.webp" onChange={(e) => setScreenshot(e.target.files[0] || null)} />
                    <small className="text-muted">JPG, PNG or WEBP up to 3MB</small>
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Status</label>
                    <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                      {PROJECT_STATUSES.filter(s => s.value).map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                    </select>
                  </div>
                </div>
                <div className="modal-footer border-0">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary-gradient" disabled={submitting}>
                    {submitting ? "Saving..." : editItem ? "Update" : "Create"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
      <ConfirmModal show={showDelete} onHide={() => setShowDelete(false)} onConfirm={handleDelete} title="Delete Project" message="Are you sure you want to delete this project?" confirmText="Delete" />
    </div>
  );
}
