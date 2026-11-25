import { useState, useEffect, useCallback } from "react";
import reminderService from "../services/reminderService";
import useToast from "../hooks/useToast";
import PageHeader from "../components/common/PageHeader";
import LoadingSpinner from "../components/common/LoadingSpinner";
import EmptyState from "../components/common/EmptyState";
import ConfirmModal from "../components/common/ConfirmModal";
import { formatDate } from "../utils/formatters";
import { getDefaultDate, parseDueTimestamp } from "../utils/timezone.js";
import {
  REMINDER_CATEGORIES,
  REMINDER_PRIORITIES,
  REMINDER_LEAD_TIMES,
  STATUS_COLORS,
} from "../utils/constants";

const EMPTY_FORM = {
  title: "",
  description: "",
  category: "assignment",
  priority: "medium",
  due_date: getDefaultDate(),
  due_time: "18:00",
  remind_before_minutes: 0,
};

export default function Reminders() {
  const { showToast, showSweetToast } = useToast();
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [showDelete, setShowDelete] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  const fetchReminders = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (statusFilter) params.status = statusFilter;
      if (categoryFilter) params.category = categoryFilter;
      if (priorityFilter) params.priority = priorityFilter;
      const res = await reminderService.getAll(params);
      if (res.data.success) {
        setItems(res.data.data || []);
      }
    } catch {
      showToast("Failed to load reminders", "error");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, categoryFilter, priorityFilter, showToast]);

  const fetchStats = useCallback(async () => {
    try {
      const res = await reminderService.getStats();
      if (res.data.success) setStats(res.data.data);
    } catch {
      setStats(null);
    }
  }, []);

  useEffect(() => {
    fetchReminders();
    fetchStats();
  }, [fetchReminders, fetchStats]);

  const openCreate = () => {
    setForm({ ...EMPTY_FORM, due_date: getDefaultDate() });
    setEditItem(null);
    setShowModal(true);
  };

  const openEdit = (item) => {
    setForm({
      title: item.title || "",
      description: item.description || "",
      category: item.category || "assignment",
      priority: item.priority || "medium",
      due_date: String(item.due_date || "").slice(0, 10),
      due_time: String(item.due_time || "18:00").slice(0, 5),
      remind_before_minutes: Number(item.remind_before_minutes) || 0,
    });
    setEditItem(item);
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return showToast("Reminder title is required", "error");
    if (!form.due_date || !form.due_time) return showToast("Due date and time are required", "error");

    const localDue = new Date(`${form.due_date}T${form.due_time}:00`);
    if (Number.isNaN(localDue.getTime())) {
      return showToast("Invalid due date or time", "error");
    }

    const payload = {
      ...form,
      remind_before_minutes: Number(form.remind_before_minutes) || 0,
      due_at_utc: localDue.toISOString(),
    };

    setSubmitting(true);
    try {
      if (editItem) {
        await reminderService.update(editItem.id, payload);
        showToast("Reminder updated", "success");
      } else {
        await reminderService.create(payload);
        showToast("Reminder created", "success");
      }
      setShowModal(false);
      fetchReminders();
      fetchStats();
      window.dispatchEvent(new Event("sb:notifications-refresh"));
    } catch (err) {
      showToast(err.response?.data?.error || "Failed to save reminder", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (item, nextStatus) => {
    try {
      await reminderService.update(item.id, { status: nextStatus });
      if (nextStatus === "completed") {
        const shown = showSweetToast("productivity", {
          triggerKey: "goal-complete",
          cooldownMs: 15000,
          respectGlobalCooldown: false,
          prefix: "Task completed!",
          title: "Great Job",
        });
        if (!shown) showToast("Reminder marked as completed", "success");
      } else if (nextStatus === "dismissed") {
        showToast("Reminder dismissed", "success");
      } else {
        showToast("Reminder reopened", "success");
      }
      fetchReminders();
      fetchStats();
      window.dispatchEvent(new Event("sb:notifications-refresh"));
    } catch {
      showToast("Failed to update reminder status", "error");
    }
  };

  const handleDelete = async () => {
    try {
      await reminderService.remove(deleteId);
      showToast("Reminder deleted", "success");
      fetchReminders();
      fetchStats();
      window.dispatchEvent(new Event("sb:notifications-refresh"));
    } catch {
      showToast("Failed to delete reminder", "error");
    }
    setShowDelete(false);
  };

  const getCategoryLabel = (val) =>
    REMINDER_CATEGORIES.find((c) => c.value === val)?.label || val;

  const now = new Date();
  const pendingCount = stats?.pending ?? items.filter((i) => i.status === "pending").length;
  const urgentHighCount = stats?.high_urgent ?? items.filter(
    (i) => i.status === "pending" && (i.priority === "high" || i.priority === "urgent")
  ).length;
  const overdueCount = stats?.overdue ?? items.filter(
    (i) => i.status === "pending" && parseDueTimestamp(i) < now
  ).length;
  const completedCount = stats?.completed ?? items.filter((i) => i.status === "completed").length;
  const dismissedCount = stats?.dismissed ?? items.filter((i) => i.status === "dismissed").length;

  return (
    <div className="fade-in">
      <PageHeader
        title="Reminders & Deadlines"
        subtitle="Track assignments, exams, project deadlines, interviews, and personal tasks"
        actionLabel="+ New Reminder"
        onAction={openCreate}
      />

      <div className="row g-3 mb-4">
        {[
          { label: "Pending", count: pendingCount, color: "primary" },
          { label: "High / Urgent", count: urgentHighCount, color: "danger" },
          { label: "Overdue", count: overdueCount, color: "warning" },
          { label: "Completed", count: completedCount, color: "success" },
          { label: "Dismissed", count: dismissedCount, color: "secondary" },
        ].map((stat) => (
          <div key={stat.label} className="col-6 col-md-2">
            <div className="glass-card p-3">
              <div className="small text-muted fw-semibold">{stat.label}</div>
              <div className={`fs-3 fw-bold text-${stat.color}`}>{stat.count}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="d-flex gap-2 mb-4 flex-wrap">
        <input
          className="form-control"
          style={{ maxWidth: 260 }}
          placeholder="Search reminders..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="form-select"
          style={{ maxWidth: 175 }}
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
        >
          <option value="">All Categories</option>
          {REMINDER_CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>{c.label}</option>
          ))}
        </select>
        <select
          className="form-select"
          style={{ maxWidth: 160 }}
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
        >
          <option value="">All Priorities</option>
          {REMINDER_PRIORITIES.map((p) => (
            <option key={p.value} value={p.value}>{p.label}</option>
          ))}
        </select>
        <select
          className="form-select"
          style={{ maxWidth: 160 }}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="completed">Completed</option>
          <option value="dismissed">Dismissed</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner message="Loading reminders..." />
      ) : items.length === 0 ? (
        <EmptyState
          icon={"\u23F0"}
          title="No Reminders Found"
          message="Create a reminder for an upcoming assignment, exam, project deadline, interview, or personal task."
          actionLabel="Create Reminder"
          onAction={openCreate}
        />
      ) : (
        <div className="row g-3">
          {items.map((item) => {
            const dueObj = parseDueTimestamp(item);
            const isOverdue = item.status === "pending" && dueObj < now;
            return (
              <div key={item.id} className="col-md-6 col-xl-4">
                <div className={`glass-card p-4 h-100 d-flex flex-column ${item.status === "completed" ? "opacity-75" : ""}`}>
                  <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                    <span className="badge bg-secondary">{getCategoryLabel(item.category)}</span>
                    <div className="d-flex gap-1">
                      <span className={`badge bg-${STATUS_COLORS[item.priority] || "secondary"} text-uppercase`}>
                        {item.priority}
                      </span>
                      <span className={`badge bg-${STATUS_COLORS[item.status] || "secondary"}`}>
                        {item.status}
                      </span>
                    </div>
                  </div>

                  <h5 className={`mb-1 ${item.status === "completed" ? "text-decoration-line-through" : ""}`}>
                    {item.title}
                  </h5>

                  <div className={`small fw-semibold mb-2 ${isOverdue ? "text-danger" : "text-primary"}`}>
                    {"\uD83D\uDCC6"} {formatDate(item.due_date)} at {String(item.due_time || "").slice(0, 5)}
                    {isOverdue && " (Overdue)"}
                  </div>

                  {item.description && (
                    <p className="text-muted small mb-3">{item.description}</p>
                  )}

                  <div className="small text-muted mb-3 mt-auto">
                    {item.notification_sent
                      ? "\uD83D\uDD14 Notification sent"
                      : item.remind_before_minutes > 0
                        ? `\u23F0 Alerts ${item.remind_before_minutes}m before due time`
                        : "\u23F0 Alerts at due time"}
                  </div>

                  <div className="d-flex gap-2">
                    {item.status === "pending" ? (
                      <>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-success"
                          onClick={() => handleStatusChange(item, "completed")}
                        >
                          Mark Done
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary"
                          onClick={() => handleStatusChange(item, "dismissed")}
                        >
                          Dismiss
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-primary"
                        onClick={() => handleStatusChange(item, "pending")}
                      >
                        Reopen
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-warning"
                      onClick={() => openEdit(item)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger ms-auto"
                      onClick={() => { setDeleteId(item.id); setShowDelete(true); }}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showModal && (
        <div className="modal fade show d-block" style={{ backgroundColor: "rgba(0,0,0,0.55)" }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content glass-card border-0">
              <div className="modal-header border-0">
                <h5 className="mb-0">{editItem ? "Edit Reminder" : "New Reminder"}</h5>
                <button type="button" className="btn-close" onClick={() => setShowModal(false)} />
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label">Title *</label>
                    <input
                      className="form-control"
                      placeholder="e.g., Submit Cryptography Assignment"
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                      required
                    />
                  </div>
                  <div className="row g-3 mb-3">
                    <div className="col-md-6">
                      <label className="form-label">Category *</label>
                      <select
                        className="form-select"
                        value={form.category}
                        onChange={(e) => setForm({ ...form, category: e.target.value })}
                      >
                        {REMINDER_CATEGORIES.map((c) => (
                          <option key={c.value} value={c.value}>{c.label}</option>
                        ))}
                      </select>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Priority *</label>
                      <select
                        className="form-select"
                        value={form.priority}
                        onChange={(e) => setForm({ ...form, priority: e.target.value })}
                      >
                        {REMINDER_PRIORITIES.map((p) => (
                          <option key={p.value} value={p.value}>{p.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="row g-3 mb-3">
                    <div className="col-md-6">
                      <label className="form-label">Due Date *</label>
                      <input
                        type="date"
                        className="form-control"
                        value={form.due_date}
                        onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                        required
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Due Time *</label>
                      <input
                        type="time"
                        className="form-control"
                        value={form.due_time}
                        onChange={(e) => setForm({ ...form, due_time: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Notify Me</label>
                    <select
                      className="form-select"
                      value={form.remind_before_minutes}
                      onChange={(e) => setForm({ ...form, remind_before_minutes: Number(e.target.value) })}
                    >
                      {REMINDER_LEAD_TIMES.map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Description</label>
                    <textarea
                      className="form-control"
                      rows={3}
                      placeholder="Details, submission link, or preparation notes"
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                    />
                  </div>
                </div>
                <div className="modal-footer border-0">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary-gradient" disabled={submitting}>
                    {submitting ? "Saving..." : editItem ? "Update Reminder" : "Create Reminder"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        show={showDelete}
        onHide={() => setShowDelete(false)}
        onConfirm={handleDelete}
        title="Delete Reminder"
        message="Are you sure you want to delete this reminder?"
        confirmText="Delete"
      />
    </div>
  );
}
