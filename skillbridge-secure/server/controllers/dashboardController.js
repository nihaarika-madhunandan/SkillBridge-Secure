import { query, getOne } from '../config/db.js';
import { processDueReminders } from '../services/reminderScheduler.js';

export const getStats = async (req, res) => {
  try {
    const p = await getOne('SELECT COUNT(*) as total_projects, SUM(CASE WHEN status="completed" THEN 1 ELSE 0 END) as completed_projects FROM projects WHERE user_id = ?', [req.user.id]);
    const i = await getOne('SELECT COUNT(*) as total_internships, SUM(CASE WHEN status="completed" THEN 1 ELSE 0 END) as completed_internships FROM internships WHERE user_id = ?', [req.user.id]);
    const c = await getOne('SELECT COUNT(*) as total_certificates FROM certificates WHERE user_id = ?', [req.user.id]);
    const l = await getOne('SELECT COUNT(*) as total_cyberlabs, SUM(CASE WHEN status="completed" THEN 1 ELSE 0 END) as completed_cyberlabs FROM cyberlabs WHERE user_id = ?', [req.user.id]);

    const stats = {
      total_projects: p?.total_projects || 0,
      completed_projects: p?.completed_projects || 0,
      total_internships: i?.total_internships || 0,
      completed_internships: i?.completed_internships || 0,
      total_certificates: c?.total_certificates || 0,
      total_cyberlabs: l?.total_cyberlabs || 0,
      completed_cyberlabs: l?.completed_cyberlabs || 0,
    };
    res.json({ success: true, data: stats });
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

export const getRecentActivity = async (req, res) => {
  try {
    const [activities] = await query(
      'SELECT * FROM activity_log WHERE user_id = ? ORDER BY created_at DESC LIMIT 10',
      [req.user.id]
    );
    res.json({ success: true, data: activities });
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

export const getNotifications = async (req, res) => {
  try {
    await processDueReminders(req.user.id);
    const unreadOnly = req.query.unread === 'true';
    const sql = unreadOnly
      ? 'SELECT * FROM notifications WHERE user_id = ? AND is_read = FALSE ORDER BY created_at DESC LIMIT 20'
      : 'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 20';
    const [notifications] = await query(sql, [req.user.id]);
    res.json({ success: true, data: notifications });
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

export const getNotificationCount = async (req, res) => {
  try {
    await processDueReminders(req.user.id);
    const row = await getOne(
      'SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND is_read = FALSE',
      [req.user.id]
    );
    res.json({ success: true, data: { count: Number(row?.count) || 0 } });
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

export const markRead = async (req, res) => {
  try {
    await query('UPDATE notifications SET is_read = TRUE WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    res.json({ success: true, message: 'Notification marked as read' });
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

export const markAllRead = async (req, res) => {
  try {
    await query('UPDATE notifications SET is_read = TRUE WHERE user_id = ? AND is_read = FALSE', [req.user.id]);
    res.json({ success: true, message: 'All notifications marked as read' });
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

export const getProgressData = async (req, res) => {
  try {
    const [projects] = await query(
      'SELECT DATE_FORMAT(created_at, "%Y-%m") as month, COUNT(*) as count FROM projects WHERE user_id = ? GROUP BY month ORDER BY month DESC LIMIT 12',
      [req.user.id]
    );
    const [internships] = await query(
      'SELECT DATE_FORMAT(created_at, "%Y-%m") as month, COUNT(*) as count FROM internships WHERE user_id = ? GROUP BY month ORDER BY month DESC LIMIT 12',
      [req.user.id]
    );
    res.json({ success: true, data: { projects, internships } });
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};
