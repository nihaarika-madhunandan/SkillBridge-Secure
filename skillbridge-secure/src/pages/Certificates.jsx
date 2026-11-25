import { useState, useEffect, useCallback } from "react";
import certificateService from "../services/certificateService";
import { fetchUploadBlobUrl } from "../services/fileService";
import useToast from "../hooks/useToast";
import PageHeader from "../components/common/PageHeader";
import LoadingSpinner from "../components/common/LoadingSpinner";
import EmptyState from "../components/common/EmptyState";
import ConfirmModal from "../components/common/ConfirmModal";
import PaginationComp from "../components/common/Pagination";
import { formatDate } from "../utils/formatters";
import { CERT_STATUSES, STATUS_COLORS } from "../utils/constants";

export default function Certificates() {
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
  const [form, setForm] = useState({ cert_name: "", organization: "", issue_date: "", expiry_date: "" });
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await certificateService.getAll({ search, status: statusFilter, page, limit: 10 });
      if (res.data.success) { setItems(res.data.data || []); setTotal(res.data.total || 0); }
    } catch { showToast("Failed to load certificates", "error"); }
    finally { setLoading(false); }
  }, [search, statusFilter, page, showToast]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const openCreate = () => { setForm({ cert_name: "", organization: "", issue_date: "", expiry_date: "" }); setFile(null); setEditItem(null); setShowModal(true); };
  const openEdit = (item) => { setForm({ cert_name: item.cert_name, organization: item.organization, issue_date: item.issue_date?.substring(0, 10) || "", expiry_date: item.expiry_date?.substring(0, 10) || "" }); setEditItem(item); setShowModal(true); };

  const handleView = async (path) => {
    try {
      const url = await fetchUploadBlobUrl(path);
      if (!url) return;
      window.open(url, "_blank", "noopener,noreferrer");
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch { showToast("Failed to open certificate", "error"); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.cert_name.trim()) return showToast("Certificate name is required", "error");
    setSubmitting(true);
    try {
      if (editItem) { await certificateService.update(editItem.id, form); showToast("Updated", "success"); }
      else {
        const fd = new FormData();
        Object.entries(form).forEach(([k, v]) => { if (v) fd.append(k, v); });
        if (file) fd.append("file", file);
        await certificateService.create(fd);
        const shown = showSweetToast("motivational", {
          triggerKey: "certificate-create",
          cooldownMs: 45000,
          prefix: "Certificate uploaded!",
          title: "Achievement Added",
        });
        if (!shown) showToast("Created", "success");
      }
      setShowModal(false); fetchData();
    } catch (err) { showToast(err.response?.data?.error || "Failed", "error"); }
    finally { setSubmitting(false); }
  };

  const handleDelete = async () => {
    try { await certificateService.remove(deleteId); showToast("Deleted", "success"); fetchData(); }
    catch { showToast("Failed", "error"); }
    setShowDelete(false);
  };

  return (
    <div>
      <PageHeader title="Certificates" subtitle="Manage your certificates" actionLabel="+ Upload Certificate" onAction={openCreate} />
      <div className="d-flex gap-3 mb-4 flex-wrap">
        <input className="form-control" style={{ maxWidth: 300 }} placeholder="Search..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        <select className="form-select" style={{ maxWidth: 200 }} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
          {CERT_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
      </div>
      {loading ? <LoadingSpinner /> : items.length === 0 ? (
        <EmptyState icon="\uD83C\uDFC5" title="No Certificates" message="Add your first certificate" actionLabel="Add Certificate" onAction={openCreate} />
      ) : (
        <>
          <div className="row g-4">
            {items.map((item) => (
              <div key={item.id} className="col-md-6 col-xl-4">
                <div className="glass-card p-4 h-100">
                  <div className="d-flex justify-content-between align-items-start mb-2">
                    <h6 className="mb-0 fw-bold">{item.cert_name}</h6>
                    <span className={`badge bg-${STATUS_COLORS[item.status] || "secondary"}`}>{item.status}</span>
                  </div>
                  <p className="text-muted small mb-2">{item.organization}</p>
                  <div className="small text-muted mb-3">
                    {item.issue_date && <div>Issued: {formatDate(item.issue_date)}</div>}
                    {item.expiry_date && <div>Expires: {formatDate(item.expiry_date)}</div>}
                  </div>
                  <div className="d-flex gap-2">
                    {item.file_path && (
                      <button className="btn btn-sm btn-outline-primary" onClick={() => handleView(item.file_path)}>View</button>
                    )}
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
                <h5>{editItem ? "Edit Certificate" : "New Certificate"}</h5>
                <button className="btn-close" onClick={() => setShowModal(false)} />
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body">
                  <div className="mb-3"><label className="form-label">Certificate Name *</label><input className="form-control" value={form.cert_name} onChange={(e) => setForm({ ...form, cert_name: e.target.value })} required /></div>
                  <div className="mb-3"><label className="form-label">Organization</label><input className="form-control" value={form.organization} onChange={(e) => setForm({ ...form, organization: e.target.value })} /></div>
                  <div className="row">
                    <div className="col-md-6 mb-3"><label className="form-label">Issue Date</label><input type="date" className="form-control" value={form.issue_date} onChange={(e) => setForm({ ...form, issue_date: e.target.value })} /></div>
                    <div className="col-md-6 mb-3"><label className="form-label">Expiry Date</label><input type="date" className="form-control" value={form.expiry_date} onChange={(e) => setForm({ ...form, expiry_date: e.target.value })} /></div>
                  </div>
                  {!editItem && (
                    <div className="mb-3"><label className="form-label">Certificate File</label><input type="file" className="form-control" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setFile(e.target.files[0])} /><small className="text-muted">PDF, JPG, PNG up to 5MB</small></div>
                  )}
                </div>
                <div className="modal-footer border-0">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary-gradient" disabled={submitting}>{submitting ? "Saving..." : editItem ? "Update" : "Upload"}</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
      <ConfirmModal show={showDelete} onHide={() => setShowDelete(false)} onConfirm={handleDelete} title="Delete Certificate" message="Are you sure?" confirmText="Delete" />
    </div>
  );
}
