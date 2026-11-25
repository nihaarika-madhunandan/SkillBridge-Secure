import { query, getOne } from '../config/db.js';

const VALID_DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const VALID_CATEGORIES = ['class', 'study', 'lab', 'project', 'internship', 'exam', 'personal', 'other'];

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

export const getAll = async (req, res) => {
  try {
    const { day_of_week, category, active } = req.query;
    let sql = 'SELECT * FROM timetable_entries WHERE user_id = ?';
    const params = [req.user.id];

    if (day_of_week && VALID_DAYS.includes(day_of_week)) {
      sql += ' AND day_of_week = ?';
      params.push(day_of_week);
    }
    if (category && VALID_CATEGORIES.includes(category)) {
      sql += ' AND category = ?';
      params.push(category);
    }
    if (active === 'true' || active === 'false') {
      sql += ' AND is_active = ?';
      params.push(active === 'true');
    }

    sql += " ORDER BY FIELD(day_of_week, 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'), start_time ASC";

    const [entries] = await query(sql, params);
    res.json({ success: true, data: entries });
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

export const getById = async (req, res) => {
  try {
    const entry = await getOne(
      'SELECT * FROM timetable_entries WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );
    if (!entry) return res.status(404).json({ success: false, error: 'Timetable activity not found' });
    res.json({ success: true, data: entry });
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

export const create = async (req, res) => {
  try {
    const { title, category = 'study', description, day_of_week, start_time, end_time, location, color = '#6366f1', is_active = true } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ success: false, error: 'Activity title is required' });
    }
    if (!VALID_DAYS.includes(day_of_week)) {
      return res.status(400).json({ success: false, error: 'Valid day of week is required' });
    }
    if (!VALID_CATEGORIES.includes(category)) {
      return res.status(400).json({ success: false, error: 'Invalid category' });
    }

    const startNorm = normalizeTime(start_time);
    const endNorm = normalizeTime(end_time);
    if (!startNorm || !endNorm) {
      return res.status(400).json({ success: false, error: 'Valid start and end times are required' });
    }
    if (endNorm <= startNorm) {
      return res.status(400).json({ success: false, error: 'End time must be after start time' });
    }

    const safeColor = /^#[0-9A-Fa-f]{6}$/.test(color || '') ? color : '#6366f1';

    const [result] = await query(
      `INSERT INTO timetable_entries
       (user_id, title, category, description, day_of_week, start_time, end_time, location, color, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        title.trim(),
        category,
        description?.trim() || null,
        day_of_week,
        startNorm,
        endNorm,
        location?.trim() || null,
        safeColor,
        Boolean(is_active),
      ]
    );

    await query(
      'INSERT INTO activity_log (user_id, action, entity_type, entity_id) VALUES (?, ?, ?, ?)',
      [req.user.id, 'created', 'timetable', result.insertId]
    );

    const entry = await getOne('SELECT * FROM timetable_entries WHERE id = ?', [result.insertId]);
    res.status(201).json({ success: true, data: entry });
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

export const update = async (req, res) => {
  try {
    const existing = await getOne(
      'SELECT * FROM timetable_entries WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Timetable activity not found' });
    }

    const { title, category, description, day_of_week, start_time, end_time, location, color, is_active } = req.body;

    const nextDay = day_of_week !== undefined ? day_of_week : existing.day_of_week;
    const nextCategory = category !== undefined ? category : existing.category;
    const nextStart = start_time !== undefined ? normalizeTime(start_time) : String(existing.start_time).slice(0, 8);
    const nextEnd = end_time !== undefined ? normalizeTime(end_time) : String(existing.end_time).slice(0, 8);

    if (!VALID_DAYS.includes(nextDay)) {
      return res.status(400).json({ success: false, error: 'Invalid day of week' });
    }
    if (!VALID_CATEGORIES.includes(nextCategory)) {
      return res.status(400).json({ success: false, error: 'Invalid category' });
    }
    if (!nextStart || !nextEnd || nextEnd <= nextStart) {
      return res.status(400).json({ success: false, error: 'End time must be after start time' });
    }

    const nextTitle = title !== undefined ? title.trim() : existing.title;
    if (!nextTitle) {
      return res.status(400).json({ success: false, error: 'Activity title is required' });
    }

    const safeColor = color && /^#[0-9A-Fa-f]{6}$/.test(color) ? color : existing.color;
    const nextDesc = description !== undefined ? (description?.trim() || null) : existing.description;
    const nextLocation = location !== undefined ? (location?.trim() || null) : existing.location;
    const nextActive = is_active !== undefined ? Boolean(is_active) : Boolean(existing.is_active);

    await query(
      `UPDATE timetable_entries
       SET title = ?, category = ?, description = ?, day_of_week = ?,
           start_time = ?, end_time = ?, location = ?, color = ?, is_active = ?, updated_at = NOW()
       WHERE id = ? AND user_id = ?`,
      [nextTitle, nextCategory, nextDesc, nextDay, nextStart, nextEnd, nextLocation, safeColor, nextActive, req.params.id, req.user.id]
    );

    const updated = await getOne('SELECT * FROM timetable_entries WHERE id = ?', [req.params.id]);
    res.json({ success: true, data: updated });
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

export const remove = async (req, res) => {
  try {
    const existing = await getOne(
      'SELECT id FROM timetable_entries WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Timetable activity not found' });
    }

    await query('DELETE FROM timetable_entries WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    res.json({ success: true, message: 'Timetable activity deleted' });
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};
