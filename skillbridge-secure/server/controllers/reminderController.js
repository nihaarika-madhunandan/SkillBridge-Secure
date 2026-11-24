import { query, getOne } from '../config/db.js';
import { processDueReminders } from '../services/reminderScheduler.js';

const VALID_CATEGORIES = ['assignment', 'exam', 'project_deadline', 'interview', 'personal'];
const VALID_PRIORITIES = ['low', 'medium', 'high', 'urgent'];
const VALID_STATUSES = ['pending', 'completed', 'dismissed'];

const normalizeDate = (d) => {
  if (!d || typeof d !== 'string') return null;
  const trimmed = d.trim().slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? trimmed : null;
};

const normalizeTime = (t) => {
  if (!t || typeof t !== 'string') return null;
  const match = t.trim().match(/^(\d{2}):(\d{2})(?::(\d{2}))?$/);
  if (!match) return null;
  const hh = parseInt(match[1], 10);
  const mm = parseInt(match[2], 10);
  const ss = match[3] ? parseInt(match[3], 10) : 0;
  if (hh > 23 || mm > 59 || ss > 59) return null;
  return `${match[1]}:${match[2]}:${String(ss).padStart(2, '0')}`;
};

const toMysqlUtc = (dateObj) => {
  return dateObj.toISOString().slice(0, 19).replace('T', ' ');
};

const computeDueAndRemindUtc = ({ due_date, due_time, due_at_utc, remind_before_minutes }) => {
  let dueDateObj = null;
  if (due_at_utc) {
    const parsed = new Date(due_at_utc);
    if (!Number.isNaN(parsed.getTime())) {
      dueDateObj = parsed;
    }
  }
  if (!dueDateObj) {
    const parsed = new Date(`${due_date}T${due_time}Z`);
    if (Number.isNaN(parsed.getTime())) return null;
    dueDateObj = parsed;
  }

  const leadMinutes = Math.max(0, parseInt(remind_before_minutes, 10) || 0);
  const remindDateObj = new Date(dueDateObj.getTime() - leadMinutes * 60 * 1000);

  return {
    dueAtMysql: toMysqlUtc(dueDateObj),
    remindAtMysql: toMysqlUtc(remindDateObj),
    leadMinutes,
  };
};

export const getAll = async (req, res) => {
  try {
    await processDueReminders(req.user.id);

    const { status, category, priority, search } = req.query;
    let sql = 'SELECT * FROM reminders WHERE user_id = ?';
    const params = [req.user.id];

    if (status && VALID_STATUSES.includes(status)) {
      sql += ' AND status = ?';
      params.push(status);
    }
    if (category && VALID_CATEGORIES.includes(category)) {
      sql += ' AND category = ?';
      params.push(category);
    }
    if (priority && VALID_PRIORITIES.includes(priority)) {
      sql += ' AND priority = ?';
      params.push(priority);
    }
    if (search && search.trim()) {
      sql += ' AND (title LIKE ? OR description LIKE ?)';
      params.push(`%${search.trim()}%`, `%${search.trim()}%`);
    }

    sql += " ORDER BY FIELD(status, 'pending', 'completed', 'dismissed'), due_at ASC";

    const [reminders] = await query(sql, params);
    res.json({ success: true, data: reminders });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export const getUpcoming = async (req, res) => {
  try {
    await processDueReminders(req.user.id);

    const limit = Math.min(20, Math.max(1, parseInt(req.query.limit, 10) || 6));
    const [reminders] = await query(
      `SELECT * FROM reminders
       WHERE user_id = ? AND status = 'pending'
       ORDER BY due_at ASC
       LIMIT ?`,
      [req.user.id, limit]
    );
    res.json({ success: true, data: reminders });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export const getById = async (req, res) => {
  try {
    const reminder = await getOne(
      'SELECT * FROM reminders WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );
    if (!reminder) return res.status(404).json({ success: false, error: 'Reminder not found' });
    res.json({ success: true, data: reminder });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export const create = async (req, res) => {
  try {
    const {
      title,
      description,
      category = 'assignment',
      priority = 'medium',
      due_date,
      due_time,
      due_at_utc,
      remind_before_minutes = 0,
    } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ success: false, error: 'Reminder title is required' });
    }
    if (!VALID_CATEGORIES.includes(category)) {
      return res.status(400).json({ success: false, error: 'Invalid reminder category' });
    }
    if (!VALID_PRIORITIES.includes(priority)) {
      return res.status(400).json({ success: false, error: 'Invalid priority level' });
    }

    const normDate = normalizeDate(due_date);
    const normTime = normalizeTime(due_time);
    if (!normDate || !normTime) {
      return res.status(400).json({ success: false, error: 'Valid due date and time are required' });
    }

    const timestamps = computeDueAndRemindUtc({
      due_date: normDate,
      due_time: normTime,
      due_at_utc,
      remind_before_minutes,
    });
    if (!timestamps) {
      return res.status(400).json({ success: false, error: 'Invalid due timestamp' });
    }

    const [result] = await query(
      `INSERT INTO reminders
       (user_id, title, description, category, priority, due_date, due_time, due_at, remind_before_minutes, remind_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        title.trim(),
        description?.trim() || null,
        category,
        priority,
        normDate,
        normTime,
        timestamps.dueAtMysql,
        timestamps.leadMinutes,
        timestamps.remindAtMysql,
      ]
    );

    await query(
      'INSERT INTO activity_log (user_id, action, entity_type, entity_id) VALUES (?, ?, ?, ?)',
      [req.user.id, 'created', 'reminder', result.insertId]
    );

    await processDueReminders(req.user.id);

    const reminder = await getOne('SELECT * FROM reminders WHERE id = ?', [result.insertId]);
    res.status(201).json({ success: true, data: reminder });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export const update = async (req, res) => {
  try {
    const existing = await getOne(
      'SELECT * FROM reminders WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );
    if (!existing) return res.status(404).json({ success: false, error: 'Reminder not found' });

    const {
      title,
      description,
      category,
      priority,
      due_date,
      due_time,
      due_at_utc,
      remind_before_minutes,
      status,
    } = req.body;

    const nextTitle = title !== undefined ? title.trim() : existing.title;
    if (!nextTitle) {
      return res.status(400).json({ success: false, error: 'Reminder title is required' });
    }

    const nextCategory = category !== undefined ? category : existing.category;
    const nextPriority = priority !== undefined ? priority : existing.priority;
    const nextStatus = status !== undefined ? status : existing.status;

    if (!VALID_CATEGORIES.includes(nextCategory)) {
      return res.status(400).json({ success: false, error: 'Invalid reminder category' });
    }
    if (!VALID_PRIORITIES.includes(nextPriority)) {
      return res.status(400).json({ success: false, error: 'Invalid priority level' });
    }
    if (!VALID_STATUSES.includes(nextStatus)) {
      return res.status(400).json({ success: false, error: 'Invalid status' });
    }

    const existingDateStr = existing.due_date instanceof Date
      ? existing.due_date.toISOString().slice(0, 10)
      : String(existing.due_date).slice(0, 10);
    const existingTimeStr = String(existing.due_time).slice(0, 8);

    const nextDate = due_date !== undefined ? normalizeDate(due_date) : existingDateStr;
    const nextTime = due_time !== undefined ? normalizeTime(due_time) : existingTimeStr;
    if (!nextDate || !nextTime) {
      return res.status(400).json({ success: false, error: 'Valid due date and time are required' });
    }

    const nextLead = remind_before_minutes !== undefined
      ? Math.max(0, parseInt(remind_before_minutes, 10) || 0)
      : existing.remind_before_minutes;

    const scheduleChanged =
      due_date !== undefined ||
      due_time !== undefined ||
      due_at_utc !== undefined ||
      remind_before_minutes !== undefined;

    let dueAtMysql = existing.due_at instanceof Date
      ? toMysqlUtc(existing.due_at)
      : String(existing.due_at).slice(0, 19).replace('T', ' ');
    let remindAtMysql = existing.remind_at instanceof Date
      ? toMysqlUtc(existing.remind_at)
      : String(existing.remind_at).slice(0, 19).replace('T', ' ');

    if (scheduleChanged) {
      const computed = computeDueAndRemindUtc({
        due_date: nextDate,
        due_time: nextTime,
        due_at_utc,
        remind_before_minutes: nextLead,
      });
      if (!computed) {
        return res.status(400).json({ success: false, error: 'Invalid due timestamp' });
      }
      dueAtMysql = computed.dueAtMysql;
      remindAtMysql = computed.remindAtMysql;
    }

    const nextDesc = description !== undefined ? (description?.trim() || null) : existing.description;
    const resetDispatch = scheduleChanged || (existing.status !== 'pending' && nextStatus === 'pending');
    const nextNotificationSent = resetDispatch ? false : Boolean(existing.notification_sent);
    const nextNotifiedAt = resetDispatch
      ? null
      : (existing.notified_at ? toMysqlUtc(new Date(existing.notified_at)) : null);
    const nextCompletedAt = nextStatus === 'completed'
      ? (existing.status === 'completed' && existing.completed_at
        ? toMysqlUtc(new Date(existing.completed_at))
        : toMysqlUtc(new Date()))
      : null;

    await query(
      `UPDATE reminders
       SET title = ?, description = ?, category = ?, priority = ?,
           due_date = ?, due_time = ?, due_at = ?, remind_before_minutes = ?, remind_at = ?,
           status = ?, notification_sent = ?, notified_at = ?, completed_at = ?, updated_at = NOW()
       WHERE id = ? AND user_id = ?`,
      [
        nextTitle,
        nextDesc,
        nextCategory,
        nextPriority,
        nextDate,
        nextTime,
        dueAtMysql,
        nextLead,
        remindAtMysql,
        nextStatus,
        nextNotificationSent,
        nextNotifiedAt,
        nextCompletedAt,
        req.params.id,
        req.user.id,
      ]
    );

    if (existing.status !== 'completed' && nextStatus === 'completed') {
      await query(
        'INSERT INTO activity_log (user_id, action, entity_type, entity_id) VALUES (?, ?, ?, ?)',
        [req.user.id, 'completed', 'reminder', req.params.id]
      );
    }

    if (nextStatus === 'pending') {
      await processDueReminders(req.user.id);
    }

    const updated = await getOne('SELECT * FROM reminders WHERE id = ?', [req.params.id]);
    res.json({ success: true, data: updated });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export const remove = async (req, res) => {
  try {
    const existing = await getOne(
      'SELECT id FROM reminders WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );
    if (!existing) return res.status(404).json({ success: false, error: 'Reminder not found' });

    await query('DELETE FROM reminders WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    res.json({ success: true, message: 'Reminder deleted' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};
