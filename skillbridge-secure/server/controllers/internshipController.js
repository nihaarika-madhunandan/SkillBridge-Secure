import { query, getOne } from '../config/db.js';

export const getAll = async (req, res) => {
  try {
    const { search, status, sort = 'created_at', order = 'DESC', page = 1, limit = 10 } = req.query;
    let sql = 'SELECT * FROM internships WHERE user_id = ?';
    const params = [req.user.id];

    if (search) {
      sql += ' AND (company LIKE ? OR role LIKE ? OR description LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (status) { sql += ' AND status = ?'; params.push(status); }

    const countSql = sql.replace('SELECT *', 'SELECT COUNT(*) as total');
    const countResult = await getOne(countSql, [...params]);

    const allowedSorts = ['created_at', 'updated_at', 'company', 'role', 'status', 'start_date'];
    const sortField = allowedSorts.includes(sort) ? sort : 'created_at';
    const sortOrder = order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
    sql += ` ORDER BY ${sortField} ${sortOrder} LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), (parseInt(page) - 1) * parseInt(limit));

    const [data] = await query(sql, params);
    res.json({ success: true, data, total: countResult?.total || 0 });
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

export const getById = async (req, res) => {
  try {
    const item = await getOne('SELECT * FROM internships WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (!item) return res.status(404).json({ success: false, error: 'Not found' });
    res.json({ success: true, data: item });
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

export const create = async (req, res) => {
  try {
    const { company, role, description, technologies, start_date, end_date, status } = req.body;
    if (!company || !role) return res.status(400).json({ success: false, error: 'Company and role are required' });

    const [result] = await query(
      'INSERT INTO internships (user_id, company, role, description, technologies, start_date, end_date, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [req.user.id, company, role, description || null, technologies || null, start_date || null, end_date || null, status || 'applied']
    );
    await query('INSERT INTO activity_log (user_id, action, entity_type, entity_id) VALUES (?, ?, ?, ?)',
      [req.user.id, 'created', 'internship', result.insertId]);
    const item = await getOne('SELECT * FROM internships WHERE id = ?', [result.insertId]);
    res.status(201).json({ success: true, data: item });
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

export const update = async (req, res) => {
  try {
    const existing = await getOne('SELECT id FROM internships WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (!existing) return res.status(404).json({ success: false, error: 'Not found' });

    const { company, role, description, technologies, start_date, end_date, status } = req.body;
    await query(
      `UPDATE internships SET company=COALESCE(?,company), role=COALESCE(?,role), description=COALESCE(?,description),
       technologies=COALESCE(?,technologies), start_date=COALESCE(?,start_date), end_date=COALESCE(?,end_date),
       status=COALESCE(?,status), updated_at=NOW() WHERE id=? AND user_id=?`,
      [company, role, description, technologies, start_date, end_date, status, req.params.id, req.user.id]
    );
    const item = await getOne('SELECT * FROM internships WHERE id = ?', [req.params.id]);
    res.json({ success: true, data: item });
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

export const remove = async (req, res) => {
  try {
    const existing = await getOne('SELECT id FROM internships WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (!existing) return res.status(404).json({ success: false, error: 'Not found' });
    await query('DELETE FROM internships WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    res.json({ success: true, message: 'Deleted' });
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

export const getStats = async (req, res) => {
  try {
    const total = await getOne('SELECT COUNT(*) as total FROM internships WHERE user_id = ?', [req.user.id]);
    const [byStatus] = await query('SELECT status, COUNT(*) as count FROM internships WHERE user_id = ? GROUP BY status', [req.user.id]);
    const stats = { total: total?.total || 0, byStatus: {} };
    byStatus.forEach((r) => { stats.byStatus[r.status] = r.count; });
    res.json({ success: true, data: stats });
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};
