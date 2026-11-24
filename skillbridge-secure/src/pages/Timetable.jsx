import { useState, useEffect, useCallback } from "react";
import timetableService from "../services/timetableService";
import useToast from "../hooks/useToast";
import PageHeader from "../components/common/PageHeader";
import LoadingSpinner from "../components/common/LoadingSpinner";
import EmptyState from "../components/common/EmptyState";
import ConfirmModal from "../components/common/ConfirmModal";
import { DAYS_OF_WEEK, TIMETABLE_CATEGORIES, TIMETABLE_COLORS } from "../utils/constants";

const EMPTY_FORM = {
  title: "",
  category: "study",
  description: "",
  day_of_week: "monday",
  start_time: "09:00",
  end_time: "10:00",
  location: "",
  color: "#6366f1",
  is_active: true,
};

const getTodayDayName = () => {
  const names = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
  return names[new Date().getDay()];
};

const formatTime = (t) => (t ? String(t).slice(0, 5) : "");

export default function Timetable() {
  const { showToast, showSweetToast } = useToast();
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState("week");
  const [selectedDay, setSelectedDay] = useState(getTodayDayName());
  const [categoryFilter, setCategoryFilter] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [showDelete, setShowDelete] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  const todayName = getTodayDayName();

  const fetchTimetable = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (categoryFilter) params.category = categoryFilter;
      const res = await timetableService.getAll(params);
      if (res.data.success) {
        setEntries(res.data.data || []);
      }
    } catch {
      showToast("Failed to load timetable", "error");
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, showToast]);

  useEffect(() => {
    fetchTimetable();
  }, [fetchTimetable]);

  const openCreate = (day = todayName) => {
    setForm({ ...EMPTY_FORM, day_of_week: day });
    setEditItem(null);
    setShowModal(true);
  };

  const openEdit = (item) => {
    setForm({
      title: item.title || "",
      category: item.category || "study",
      description: item.description || "",
      day_of_week: item.day_of_week || "monday",
      start_time: formatTime(item.start_time) || "09:00",
      end_time: formatTime(item.end_time) || "10:00",
      location: item.location || "",
      color: item.color || "#6366f1",
      is_active: item.is_active !== 0 && item.is_active !== false,
    });
    setEditItem(item);
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return showToast("Activity title is required", "error");
    if (!form.start_time || !form.end_time || form.end_time <= form.start_time) {
      return showToast("End time must be after start time", "error");
    }
    setSubmitting(true);
    try {
      if (editItem) {
        await timetableService.update(editItem.id, form);
        showToast("Timetable activity updated", "success");
      } else {
        await timetableService.create(form);
        const shown = showSweetToast("study", {
          triggerKey: "timetable-create",
          cooldownMs: 45000,
          prefix: "Activity scheduled!",
          title: "Study Routine",
        });
        if (!shown) showToast("Timetable activity added", "success");
      }
      setShowModal(false);
      fetchTimetable();
    } catch (err) {
      showToast(err.response?.data?.error || "Failed to save activity", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    try {
      await timetableService.remove(deleteId);
      showToast("Activity deleted", "success");
      fetchTimetable();
    } catch {
      showToast("Failed to delete activity", "error");
    }
    setShowDelete(false);
  };

  const categoryLabel = (val) =>
    TIMETABLE_CATEGORIES.find((c) => c.value === val)?.label || val;

  const entriesByDay = DAYS_OF_WEEK.reduce((acc, day) => {
    acc[day.value] = entries.filter((e) => e.day_of_week === day.value);
    return acc;
  }, {});

  const dayFilteredEntries = entriesByDay[selectedDay] || [];

  return (
    <div className="fade-in">
      <PageHeader
        title="Weekly Timetable"
        subtitle="Organize your weekly classes, study blocks, cyber labs, and project sessions"
        actionLabel="+ Add Activity"
        onAction={() => openCreate(viewMode === "day" ? selectedDay : todayName)}
      />

      <div className="glass-card p-3 mb-4 d-flex flex-wrap align-items-center justify-content-between gap-3">
        <div className="d-flex flex-wrap align-items-center gap-2">
          <div className="btn-group" role="group" aria-label="Timetable view mode">
            <button
              type="button"
              className={`btn btn-sm ${viewMode === "week" ? "btn-primary-gradient" : "btn-outline-secondary"}`}
              onClick={() => setViewMode("week")}
            >
              Weekly Grid
            </button>
            <button
              type="button"
              className={`btn btn-sm ${viewMode === "day" ? "btn-primary-gradient" : "btn-outline-secondary"}`}
              onClick={() => setViewMode("day")}
            >
              Day Focus
            </button>
          </div>

          <select
            className="form-select form-select-sm"
            style={{ width: "auto", minWidth: "170px" }}
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="">All Categories</option>
            {TIMETABLE_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
        </div>

        <small className="text-muted">
          Total scheduled activities: <strong>{entries.length}</strong>
        </small>
      </div>

      {viewMode === "day" && (
        <div className="d-flex flex-wrap gap-2 mb-4">
          {DAYS_OF_WEEK.map((day) => (
            <button
              key={day.value}
              type="button"
              className={`btn btn-sm ${selectedDay === day.value ? "btn-primary-gradient" : "btn-outline-secondary"}`}
              onClick={() => setSelectedDay(day.value)}
            >
              {day.label} {day.value === todayName ? "(Today)" : ""} ({entriesByDay[day.value]?.length || 0})
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <LoadingSpinner message="Loading timetable..." />
      ) : entries.length === 0 ? (
        <EmptyState
          icon={"\uD83D\uDCC5"}
          title="No Timetable Activities Yet"
          message="Build your custom weekly schedule by adding classes, study sessions, labs, or project blocks."
          actionLabel="Add First Activity"
          onAction={() => openCreate(todayName)}
        />
      ) : viewMode === "week" ? (
        <div className="timetable-grid">
          {DAYS_OF_WEEK.map((day) => {
            const dayItems = entriesByDay[day.value] || [];
            const isToday = day.value === todayName;
            return (
              <div key={day.value} className={`timetable-day-col glass-card p-3 ${isToday ? "today" : ""}`}>
                <div className="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom">
                  <div>
                    <h6 className="mb-0 d-flex align-items-center gap-2">
                      {day.label}
                      {isToday && <span className="badge bg-primary">Today</span>}
                    </h6>
                    <small className="text-muted">{dayItems.length} {dayItems.length === 1 ? "slot" : "slots"}</small>
                  </div>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-primary py-0 px-2"
                    onClick={() => openCreate(day.value)}
                    title={`Add activity on ${day.label}`}
                  >
                    +
                  </button>
                </div>

                {dayItems.length === 0 ? (
                  <p className="text-muted small text-center py-4 mb-0">No activities</p>
                ) : (
                  <div className="d-flex flex-column gap-2">
                    {dayItems.map((item) => (
                      <div
                        key={item.id}
                        className={`timetable-card ${!item.is_active ? "opacity-50" : ""}`}
                        style={{ borderLeftColor: item.color || "#6366f1" }}
                      >
                        <div className="d-flex justify-content-between align-items-start gap-2 mb-1">
                          <span className="timetable-time">
                            {formatTime(item.start_time)} – {formatTime(item.end_time)}
                          </span>
                          <span className="badge bg-secondary">{categoryLabel(item.category)}</span>
                        </div>
                        <div className="fw-bold small mb-1">{item.title}</div>
                        {item.location && (
                          <div className="text-muted small mb-1">{"\uD83D\uDCCD"} {item.location}</div>
                        )}
                        {item.description && (
                          <div className="text-muted small mb-2">{item.description}</div>
                        )}
                        <div className="d-flex gap-2 mt-1">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-warning py-0 px-2"
                            onClick={() => openEdit(item)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger py-0 px-2 ms-auto"
                            onClick={() => { setDeleteId(item.id); setShowDelete(true); }}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : dayFilteredEntries.length === 0 ? (
        <EmptyState
          icon={"\uD83D\uDCC5"}
          title={`No Activities on ${DAYS_OF_WEEK.find((d) => d.value === selectedDay)?.label || selectedDay}`}
          message="Add an activity for this day to organize your routine."
          actionLabel="Add Activity"
          onAction={() => openCreate(selectedDay)}
        />
      ) : (
        <div className="row g-3">
          {dayFilteredEntries.map((item) => (
            <div key={item.id} className="col-md-6 col-xl-4">
              <div
                className={`glass-card p-4 h-100 timetable-card-lg ${!item.is_active ? "opacity-50" : ""}`}
                style={{ borderTop: `4px solid ${item.color || "#6366f1"}` }}
              >
                <div className="d-flex justify-content-between align-items-start mb-2">
                  <span className="fw-semibold text-primary">
                    {formatTime(item.start_time)} – {formatTime(item.end_time)}
                  </span>
                  <span className="badge bg-secondary">{categoryLabel(item.category)}</span>
                </div>
                <h5 className="mb-1">{item.title}</h5>
                {item.location && <p className="text-muted small mb-2">{"\uD83D\uDCCD"} {item.location}</p>}
                {item.description && <p className="text-muted small mb-3">{item.description}</p>}
                <div className="d-flex gap-2 mt-auto">
                  <button className="btn btn-sm btn-outline-warning" onClick={() => openEdit(item)}>Edit</button>
                  <button
                    className="btn btn-sm btn-outline-danger ms-auto"
                    onClick={() => { setDeleteId(item.id); setShowDelete(true); }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="modal fade show d-block" style={{ backgroundColor: "rgba(0,0,0,0.55)" }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content glass-card border-0">
              <div className="modal-header border-0">
                <h5 className="mb-0">{editItem ? "Edit Timetable Activity" : "Add Timetable Activity"}</h5>
                <button type="button" className="btn-close" onClick={() => setShowModal(false)} />
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label">Activity Title *</label>
                    <input
                      className="form-control"
                      placeholder="e.g., Network Security Lecture"
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                      required
                    />
                  </div>
                  <div className="row g-3 mb-3">
                    <div className="col-md-6">
                      <label className="form-label">Day of Week *</label>
                      <select
                        className="form-select"
                        value={form.day_of_week}
                        onChange={(e) => setForm({ ...form, day_of_week: e.target.value })}
                      >
                        {DAYS_OF_WEEK.map((d) => (
                          <option key={d.value} value={d.value}>{d.label}</option>
                        ))}
                      </select>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Category</label>
                      <select
                        className="form-select"
                        value={form.category}
                        onChange={(e) => setForm({ ...form, category: e.target.value })}
                      >
                        {TIMETABLE_CATEGORIES.map((c) => (
                          <option key={c.value} value={c.value}>{c.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="row g-3 mb-3">
                    <div className="col-md-6">
                      <label className="form-label">Start Time *</label>
                      <input
                        type="time"
                        className="form-control"
                        value={form.start_time}
                        onChange={(e) => setForm({ ...form, start_time: e.target.value })}
                        required
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">End Time *</label>
                      <input
                        type="time"
                        className="form-control"
                        value={form.end_time}
                        onChange={(e) => setForm({ ...form, end_time: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Location / Link</label>
                    <input
                      className="form-control"
                      placeholder="e.g., Room 302 or Zoom link"
                      value={form.location}
                      onChange={(e) => setForm({ ...form, location: e.target.value })}
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Description</label>
                    <textarea
                      className="form-control"
                      rows={2}
                      placeholder="Topics, notes, or goals for this block"
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label d-block">Color Tag</label>
                    <div className="d-flex flex-wrap gap-2">
                      {TIMETABLE_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          className={`color-swatch-btn ${form.color === c ? "selected" : ""}`}
                          style={{ backgroundColor: c }}
                          onClick={() => setForm({ ...form, color: c })}
                          aria-label={`Select color ${c}`}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="form-check">
                    <input
                      id="timetableActive"
                      type="checkbox"
                      className="form-check-input"
                      checked={form.is_active}
                      onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                    />
                    <label className="form-check-label" htmlFor="timetableActive">
                      Active in weekly schedule
                    </label>
                  </div>
                </div>
                <div className="modal-footer border-0">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary-gradient" disabled={submitting}>
                    {submitting ? "Saving..." : editItem ? "Update Activity" : "Add Activity"}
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
        title="Delete Activity"
        message="Are you sure you want to delete this timetable activity?"
        confirmText="Delete"
      />
    </div>
  );
}
