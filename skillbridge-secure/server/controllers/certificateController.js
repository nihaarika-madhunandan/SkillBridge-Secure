import { extname } from 'path';
import { query, getOne } from '../config/db.js';
import { getUploadPath } from '../middleware/upload.js';

const getFileType = (file) => {
  if (!file) return null;
  const fromName = extname(file.originalname || '').replace('.', '').toLowerCase();
  const fromMime = String(file.mimetype || '').split('/').pop().split(';')[0].replace(/[^a-z0-9]/gi, '').toLowerCase();
  return (fromName || fromMime || 'file').slice(0, 10);
};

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
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

export const getById = async (req, res) => {
  try {
    const item = await getOne('SELECT * FROM certificates WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (!item) return res.status(404).json({ success: false, error: 'Not found' });
    res.json({ success: true, data: item });
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

export const create = async (req, res) => {
  try {
    const { cert_name, organization, issue_date, expiry_date } = req.body;
    if (!cert_name) return res.status(400).json({ success: false, error: 'Certificate name is required' });

    const file_path = getUploadPath(req.file);
    const file_type = getFileType(req.file);

    const [result] = await query(
      'INSERT INTO certificates (user_id, cert_name, organization, issue_date, expiry_date, file_path, file_type, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [req.user.id, cert_name, organization || null, issue_date || null, expiry_date || null, file_path, file_type, 'pending']
    );
    const item = await getOne('SELECT * FROM certificates WHERE id = ?', [result.insertId]);
    res.status(201).json({ success: true, data: item });
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

export const update = async (req, res) => {
  try {
    const existing = await getOne('SELECT id FROM certificates WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (!existing) return res.status(404).json({ success: false, error: 'Not found' });

    const { cert_name, organization, issue_date, expiry_date, status } = req.body;
    const file_path = getUploadPath(req.file);
    const file_type = getFileType(req.file);
    await query(
      `UPDATE certificates SET cert_name=COALESCE(?,cert_name), organization=COALESCE(?,organization),
       issue_date=COALESCE(?,issue_date), expiry_date=COALESCE(?,expiry_date),
       status=COALESCE(?,status), file_path=COALESCE(?,file_path), file_type=COALESCE(?,file_type),
       updated_at=NOW() WHERE id=? AND user_id=?`,
      [cert_name, organization, issue_date, expiry_date, status, file_path, file_type, req.params.id, req.user.id]
    );
    const item = await getOne('SELECT * FROM certificates WHERE id = ?', [req.params.id]);
    res.json({ success: true, data: item });
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

export const remove = async (req, res) => {
  try {
    const existing = await getOne('SELECT id FROM certificates WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (!existing) return res.status(404).json({ success: false, error: 'Not found' });
    await query('DELETE FROM certificates WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    res.json({ success: true, message: 'Deleted' });
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

export const getStats = async (req, res) => {
  try {
    const total = await getOne('SELECT COUNT(*) as total FROM certificates WHERE user_id = ?', [req.user.id]);
    const [byStatus] = await query('SELECT status, COUNT(*) as count FROM certificates WHERE user_id = ? GROUP BY status', [req.user.id]);
    const stats = { total: total?.total || 0, byStatus: {} };
    byStatus.forEach((r) => { stats.byStatus[r.status] = r.count; });
    res.json({ success: true, data: stats });
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};
