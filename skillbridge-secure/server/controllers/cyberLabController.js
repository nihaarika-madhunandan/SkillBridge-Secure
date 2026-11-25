import { query, getOne } from '../config/db.js';

export const getAll = async (req, res) => {
  try {
    const { search, platform, difficulty, status, sort = 'created_at', order = 'DESC', page = 1, limit = 10 } = req.query;
    let sql = 'SELECT * FROM cyberlabs WHERE user_id = ?';
    const params = [req.user.id];

    if (search) {
      sql += ' AND (lab_name LIKE ? OR platform LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }
    if (platform) { sql += ' AND platform = ?'; params.push(platform); }
    if (difficulty) { sql += ' AND difficulty = ?'; params.push(difficulty); }
    if (status) { sql += ' AND status = ?'; params.push(status); }

    const countSql = sql.replace('SELECT *', 'SELECT COUNT(*) as total');
    const countResult = await getOne(countSql, [...params]);

    const sortField = ['created_at', 'updated_at', 'platform', 'lab_name', 'difficulty', 'score', 'status'].includes(sort) ? sort : 'created_at';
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
    const item = await getOne('SELECT * FROM cyberlabs WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (!item) return res.status(404).json({ success: false, error: 'Not found' });
    res.json({ success: true, data: item });
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

export const create = async (req, res) => {
  try {
    const { platform, lab_name, difficulty, score, total_tasks, completed_tasks, url, status } = req.body;
    if (!lab_name) return res.status(400).json({ success: false, error: 'Lab name is required' });

    const [result] = await query(
      'INSERT INTO cyberlabs (user_id, platform, lab_name, difficulty, score, total_tasks, completed_tasks, url, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [req.user.id, platform || 'tryhackme', lab_name, difficulty || 'easy', score || 0, total_tasks || 0, completed_tasks || 0, url || null, status || 'in-progress']
    );
    await query('INSERT INTO activity_log (user_id, action, entity_type, entity_id) VALUES (?, ?, ?, ?)',
      [req.user.id, 'created', 'cyberlab', result.insertId]);
    const item = await getOne('SELECT * FROM cyberlabs WHERE id = ?', [result.insertId]);
    res.status(201).json({ success: true, data: item });
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

export const update = async (req, res) => {
  try {
    const existing = await getOne('SELECT id FROM cyberlabs WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (!existing) return res.status(404).json({ success: false, error: 'Not found' });

    const { platform, lab_name, difficulty, score, total_tasks, completed_tasks, url, status } = req.body;
    await query(
      `UPDATE cyberlabs SET platform=COALESCE(?,platform), lab_name=COALESCE(?,lab_name), difficulty=COALESCE(?,difficulty),
       score=COALESCE(?,score), total_tasks=COALESCE(?,total_tasks), completed_tasks=COALESCE(?,completed_tasks),
       url=COALESCE(?,url), status=COALESCE(?,status), updated_at=NOW() WHERE id=? AND user_id=?`,
      [platform, lab_name, difficulty, score, total_tasks, completed_tasks, url, status, req.params.id, req.user.id]
    );
    const item = await getOne('SELECT * FROM cyberlabs WHERE id = ?', [req.params.id]);
    res.json({ success: true, data: item });
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

export const remove = async (req, res) => {
  try {
    const existing = await getOne('SELECT id FROM cyberlabs WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (!existing) return res.status(404).json({ success: false, error: 'Not found' });
    await query('DELETE FROM cyberlabs WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    res.json({ success: true, message: 'Deleted' });
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

export const getStats = async (req, res) => {
  try {
    const total = await getOne('SELECT COUNT(*) as total FROM cyberlabs WHERE user_id = ?', [req.user.id]);
    const completed = await getOne('SELECT COUNT(*) as count FROM cyberlabs WHERE user_id = ? AND status = "completed"', [req.user.id]);
    const [byPlatform] = await query('SELECT platform, COUNT(*) as count FROM cyberlabs WHERE user_id = ? GROUP BY platform', [req.user.id]);
    const [byDifficulty] = await query('SELECT difficulty, COUNT(*) as count FROM cyberlabs WHERE user_id = ? GROUP BY difficulty', [req.user.id]);
    const avgScore = await getOne('SELECT AVG(score) as avg_score FROM cyberlabs WHERE user_id = ?', [req.user.id]);
    const stats = { total: total?.total || 0, completed: completed?.count || 0, avgScore: Math.round(avgScore?.avg_score || 0), byPlatform, byDifficulty };
    res.json({ success: true, data: stats });
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

export const getLeaderboard = async (req, res) => {
  try {
    const [leaderboard] = await query(
      `SELECT u.id, u.full_name, u.profile_photo, COUNT(cl.id) as total_labs,
       SUM(CASE WHEN cl.status = 'completed' THEN 1 ELSE 0 END) as completed_labs,
       COALESCE(SUM(cl.score), 0) as total_score
       FROM users u INNER JOIN cyberlabs cl ON u.id = cl.user_id
       GROUP BY u.id ORDER BY completed_labs DESC, total_score DESC LIMIT 20`
    );
    res.json({ success: true, data: leaderboard });
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};
