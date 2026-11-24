import { useState, useEffect, useCallback } from "react";
import internshipService from "../services/internshipService";
import useToast from "../hooks/useToast";
import PageHeader from "../components/common/PageHeader";
import LoadingSpinner from "../components/common/LoadingSpinner";
import EmptyState from "../components/common/EmptyState";
import ConfirmModal from "../components/common/ConfirmModal";
import PaginationComp from "../components/common/Pagination";
import { formatDate } from "../utils/formatters";
import { INTERNSHIP_STATUSES, STATUS_COLORS } from "../utils/constants";

export default function Internships() {
  const { showToast, showSweetToast } = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [showDelete, setShowDelete] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [form, setForm] = useState({ company: "", role: "", description: "", technologies: "", start_date: "", end_date: "", status: "applied" });
  const [submitting, setSubmitting] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await internshipService.getAll({ search, status: statusFilter, page, limit: 10 });
      if (res.data.success) { setItems(res.data.data || []); setTotal(res.data.total || 0); }
    } catch { showToast("Failed to load internships", "error"); }
    finally { setLoading(false); }
  }, [search, statusFilter, page, showToast]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const openCreate = () => { setForm({ company: "", role: "", description: "", technologies: "", start_date: "", end_date: "", status: "applied" }); setEditItem(null); setShowModal(true); };
  const openEdit = (item) => { setForm({ company: item.company, role: item.role, description: item.description || "", technologies: item.technologies || "", start_date: item.start_date?.substring(0, 10) || "", end_date: item.end_date?.substring(0, 10) || "", status: item.status }); setEditItem(item); setShowModal(true); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.company.trim() || !form.role.trim()) return showToast("Company and Role are required", "error");
    setSubmitting(true);
    try {
      if (editItem) {
        await internshipService.update(editItem.id, form);
        if (editItem.status !== "completed" && form.status === "completed") {
          const shown = showSweetToast("motivational", {
            triggerKey: "internship-milestone",
            cooldownMs: 30000,
            prefix: "Internship completed!",
            title: "Career Milestone",
          });
          if (!shown) showToast("Updated", "success");
        } else {
          showToast("Updated", "success");
        }
      } else {
        await internshipService.create(form);
        const shown = showSweetToast("motivational", {
          triggerKey: "internship-create",
          cooldownMs: 45000,
          prefix: "Internship logged!",
          title: "Keep Going",
        });
        if (!shown) showToast("Created", "success");
      }
      setShowModal(false); fetchData();
    } catch (err) { showToast(err.response?.data?.error || "Failed", "error"); }
    finally { setSubmitting(false); }
  };

  const handleDelete = async () => {
    try { await internshipService.remove(deleteId); showToast("Deleted", "success"); fetchData(); }
    catch { showToast("Failed to delete", "error"); }
    setShowDelete(false);
  };

  return (
    <div>
      <PageHeader title="Internships" subtitle="Track your internships" actionLabel="+ New Internship" onAction={openCreate} />
      <div className="d-flex gap-3 mb-4 flex-wrap">
        <input className="form-control" style={{ maxWidth: 300 }} placeholder="Search..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        <select className="form-select" style={{ maxWidth: 200 }} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
          {INTERNSHIP_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
      </div>
      {loading ? <LoadingSpinner /> : items.length === 0 ? (
        <EmptyState icon="\uD83C\uDFE5" title="No Internships" message="Add your first internship" actionLabel="Add Internship" onAction={openCreate} />
      ) : (
        <>
          <div className="row g-4">
            {items.map((item) => (
              <div key={item.id} className="col-md-6 col-xl-4">
                <div className="glass-card p-4 h-100">
                  <div className="d-flex justify-content-between align-items-start mb-2">
                    <h5 className="mb-0">{item.company}</h5>
                    <span className={`badge bg-${STATUS_COLORS[item.status] || "secondary"}`}>{item.status}</span>
                  </div>
                  <p className="fw-semibold mb-2">{item.role}</p>
                  <p className="text-muted small mb-2">{item.description?.substring(0, 100)}</p>
                  <div className="small text-muted mb-2">
                    {item.start_date && <span>{formatDate(item.start_date)}</span>}
                    {item.start_date && item.end_date && <span> - </span>}
                    {item.end_date && <span>{formatDate(item.end_date)}</span>}
                  </div>
                  {item.technologies && (
                    <div className="mb-2">
                      {item.technologies.split(",").map((t, i) => <span key={i} className="badge bg-light text-dark me-1 mb-1">{t.trim()}</span>)}
                    </div>
                  )}
                  <div className="d-flex gap-2 mt-2">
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
                <h5>{editItem ? "Edit Internship" : "New Internship"}</h5>
                <button className="btn-close" onClick={() => setShowModal(false)} />
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body">
                  <div className="mb-3"><label className="form-label">Company *</label><input className="form-control" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} required /></div>
                  <div className="mb-3"><label className="form-label">Role *</label><input className="form-control" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} required /></div>
                  <div className="mb-3"><label className="form-label">Description</label><textarea className="form-control" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
                  <div className="mb-3"><label className="form-label">Technologies</label><input className="form-control" placeholder="React, Python" value={form.technologies} onChange={(e) => setForm({ ...form, technologies: e.target.value })} /></div>
                  <div className="row">
                    <div className="col-md-6 mb-3"><label className="form-label">Start Date</label><input type="date" className="form-control" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} /></div>
                    <div className="col-md-6 mb-3"><label className="form-label">End Date</label><input type="date" className="form-control" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} /></div>
                  </div>
                  <div className="mb-3"><label className="form-label">Status</label><select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>{INTERNSHIP_STATUSES.filter(s => s.value).map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select></div>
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
      <ConfirmModal show={showDelete} onHide={() => setShowDelete(false)} onConfirm={handleDelete} title="Delete Internship" message="Are you sure?" confirmText="Delete" />
    </div>
  );
}
