import { query, getOne } from '../config/db.js';
import { getUploadPath } from '../middleware/upload.js';

export const getAll = async (req, res) => {
  try {
    const { search, status, sort = 'created_at', order = 'DESC', page = 1, limit = 10 } = req.query;
    let sql = 'SELECT * FROM projects WHERE user_id = ?';
    const params = [req.user.id];

    if (search) {
      sql += ' AND (title LIKE ? OR description LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }
    if (status) {
      sql += ' AND status = ?';
      params.push(status);
    }

    const countSql = sql.replace('SELECT *', 'SELECT COUNT(*) as total');
    const countResult = await getOne(countSql, params);

    const allowedSorts = ['created_at', 'updated_at', 'title', 'status'];
    const sortField = allowedSorts.includes(sort) ? sort : 'created_at';
    const sortOrder = order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
    sql += ` ORDER BY ${sortField} ${sortOrder} LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), (parseInt(page) - 1) * parseInt(limit));

    const [projects] = await query(sql, params);
    res.json({ success: true, data: projects, total: countResult?.total || 0 });
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

export const getById = async (req, res) => {
  try {
    const project = await getOne('SELECT * FROM projects WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (!project) return res.status(404).json({ success: false, error: 'Project not found' });
    res.json({ success: true, data: project });
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

export const create = async (req, res) => {
  try {
    const { title, description, technologies, github_link, live_demo, status } = req.body;
    const screenshot = getUploadPath(req.file) || req.body.screenshot || null;
    if (!title) return res.status(400).json({ success: false, error: 'Title is required' });

    const [result] = await query(
      'INSERT INTO projects (user_id, title, description, technologies, github_link, live_demo, screenshot, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [req.user.id, title, description || '', technologies || null, github_link || null, live_demo || null, screenshot || null, status || 'planned']
    );
    const project = await getOne('SELECT * FROM projects WHERE id = ?', [result.insertId]);

    await query('INSERT INTO activity_log (user_id, action, entity_type, entity_id) VALUES (?, ?, ?, ?)',
      [req.user.id, 'created', 'project', result.insertId]);

    res.status(201).json({ success: true, data: project });
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

export const update = async (req, res) => {
  try {
    const existing = await getOne('SELECT id FROM projects WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (!existing) return res.status(404).json({ success: false, error: 'Project not found' });

    const { title, description, technologies, github_link, live_demo, status } = req.body;
    const screenshot = getUploadPath(req.file) || req.body.screenshot || null;
    await query(
      `UPDATE projects SET title = COALESCE(?, title), description = COALESCE(?, description),
       technologies = COALESCE(?, technologies), github_link = COALESCE(?, github_link),
       live_demo = COALESCE(?, live_demo), screenshot = COALESCE(?, screenshot),
       status = COALESCE(?, status), updated_at = NOW() WHERE id = ? AND user_id = ?`,
      [title, description, technologies, github_link, live_demo, screenshot, status, req.params.id, req.user.id]
    );
    const project = await getOne('SELECT * FROM projects WHERE id = ?', [req.params.id]);
    res.json({ success: true, data: project });
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

export const remove = async (req, res) => {
  try {
    const existing = await getOne('SELECT id FROM projects WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (!existing) return res.status(404).json({ success: false, error: 'Project not found' });
    await query('DELETE FROM projects WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    res.json({ success: true, message: 'Project deleted' });
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

export const getStats = async (req, res) => {
  try {
    const total = await getOne('SELECT COUNT(*) as total FROM projects WHERE user_id = ?', [req.user.id]);
    const [byStatus] = await query('SELECT status, COUNT(*) as count FROM projects WHERE user_id = ? GROUP BY status', [req.user.id]);
    const stats = { total: total?.total || 0, byStatus: {} };
    byStatus.forEach((r) => { stats.byStatus[r.status] = r.count; });
    res.json({ success: true, data: stats });
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};
