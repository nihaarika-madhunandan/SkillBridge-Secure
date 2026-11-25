import { query, getOne } from '../config/db.js';

export const getAllUsers = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const offset = (page - 1) * limit;

    const [users] = await query('SELECT id, full_name, email, role, college, profile_photo, created_at FROM users ORDER BY created_at DESC LIMIT ? OFFSET ?', [limit, offset]);
    const countResult = await getOne('SELECT COUNT(*) as total FROM users');

    res.json({ success: true, data: users, total: countResult?.total || 0 });
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

export const deleteUser = async (req, res) => {
  try {
    const user = await getOne('SELECT id, role FROM users WHERE id = ?', [req.params.id]);
    if (!user) return res.status(404).json({ success: false, error: 'User not found' });
    if (user.role === 'admin') return res.status(403).json({ success: false, error: 'Cannot delete admin users' });
    await query('DELETE FROM users WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'User deleted' });
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

export const getAllCertificates = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const offset = (page - 1) * limit;

    const [certs] = await query(
      'SELECT c.*, u.full_name as user_name, u.email as user_email FROM certificates c INNER JOIN users u ON c.user_id = u.id ORDER BY c.created_at DESC LIMIT ? OFFSET ?',
      [limit, offset]
    );
    res.json({ success: true, data: certs });
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

export const approveCertificate = async (req, res) => {
  try {
    const { status } = req.body;
    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ success: false, error: 'Status must be approved or rejected' });
    }
    await query('UPDATE certificates SET status = ?, updated_at = NOW() WHERE id = ?', [status, req.params.id]);
    const cert = await getOne('SELECT * FROM certificates WHERE id = ?', [req.params.id]);
    res.json({ success: true, data: cert });
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

export const getAnalytics = async (req, res) => {
  try {
    const total_users = await getOne('SELECT COUNT(*) as total FROM users');
    const total_projects = await getOne('SELECT COUNT(*) as total FROM projects');
    const total_internships = await getOne('SELECT COUNT(*) as total FROM internships');
    const total_certificates = await getOne('SELECT COUNT(*) as total FROM certificates');
    const total_cyberlabs = await getOne('SELECT COUNT(*) as total FROM cyberlabs');
    const [recent_users] = await query('SELECT id, full_name, email, role, created_at FROM users ORDER BY created_at DESC LIMIT 10');

    res.json({
      success: true,
      data: {
        total_users: total_users?.total || 0,
        total_projects: total_projects?.total || 0,
        total_internships: total_internships?.total || 0,
        total_certificates: total_certificates?.total || 0,
        total_cyberlabs: total_cyberlabs?.total || 0,
        recent_users
      }
    });
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

export const getCyberLabReports = async (req, res) => {
  try {
    const [reports] = await query(
      `SELECT platform, COUNT(*) as total_labs,
       SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed,
       ROUND(AVG(score)) as avg_score
       FROM cyberlabs GROUP BY platform ORDER BY total_labs DESC`
    );
    res.json({ success: true, data: reports });
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};
