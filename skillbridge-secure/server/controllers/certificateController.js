import { query, getOne } from '../config/db.js';

export const getAll = async (req, res) => {
  try {
    const { search, status, sort = 'created_at', order = 'DESC', page = 1, limit = 10 } = req.query;
    let sql = 'SELECT * FROM certificates WHERE user_id = ?';
    const params = [req.user.id];

    if (search) {
      sql += ' AND (cert_name LIKE ? OR organization LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }
    if (status) { sql += ' AND status = ?'; params.push(status); }

    const countSql = sql.replace('SELECT *', 'SELECT COUNT(*) as total');
    const countResult = await getOne(countSql, [...params]);

    const sortField = ['created_at', 'updated_at', 'cert_name', 'organization', 'issue_date', 'status'].includes(sort) ? sort : 'created_at';
    const sortOrder = order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
    sql += ` ORDER BY ${sortField} ${sortOrder} LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), (parseInt(page) - 1) * parseInt(limit));

    const [data] = await query(sql, params);
    res.json({ success: true, data, total: countResult?.total || 0 });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export const getById = async (req, res) => {
  try {
    const item = await getOne('SELECT * FROM certificates WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (!item) return res.status(404).json({ success: false, error: 'Not found' });
    res.json({ success: true, data: item });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export const create = async (req, res) => {
  try {
    const { cert_name, organization, issue_date, expiry_date } = req.body;
    if (!cert_name) return res.status(400).json({ success: false, error: 'Certificate name is required' });

    const file_path = req.file ? req.file.path.replace(/\\/g, '/') : null;
    const file_type = req.file ? req.file.mimetype : null;

    const [result] = await query(
      'INSERT INTO certificates (user_id, cert_name, organization, issue_date, expiry_date, file_path, file_type, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [req.user.id, cert_name, organization || null, issue_date || null, expiry_date || null, file_path, file_type, 'pending']
    );
    const item = await getOne('SELECT * FROM certificates WHERE id = ?', [result.insertId]);
    res.status(201).json({ success: true, data: item });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export const update = async (req, res) => {
  try {
    const existing = await getOne('SELECT id FROM certificates WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (!existing) return res.status(404).json({ success: false, error: 'Not found' });

    const { cert_name, organization, issue_date, expiry_date, status } = req.body;
    await query(
      `UPDATE certificates SET cert_name=COALESCE(?,cert_name), organization=COALESCE(?,organization),
       issue_date=COALESCE(?,issue_date), expiry_date=COALESCE(?,expiry_date),
       status=COALESCE(?,status), updated_at=NOW() WHERE id=? AND user_id=?`,
      [cert_name, organization, issue_date, expiry_date, status, req.params.id, req.user.id]
    );
    const item = await getOne('SELECT * FROM certificates WHERE id = ?', [req.params.id]);
    res.json({ success: true, data: item });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export const remove = async (req, res) => {
  try {
    const existing = await getOne('SELECT id FROM certificates WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (!existing) return res.status(404).json({ success: false, error: 'Not found' });
    await query('DELETE FROM certificates WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    res.json({ success: true, message: 'Deleted' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export const getStats = async (req, res) => {
  try {
    const total = await getOne('SELECT COUNT(*) as total FROM certificates WHERE user_id = ?', [req.user.id]);
    const [byStatus] = await query('SELECT status, COUNT(*) as count FROM certificates WHERE user_id = ? GROUP BY status', [req.user.id]);
    const stats = { total: total?.total || 0, byStatus: {} };
    byStatus.forEach((r) => { stats.byStatus[r.status] = r.count; });
    res.json({ success: true, data: stats });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};
