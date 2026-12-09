import bcrypt from 'bcryptjs';
import { query, getOne } from '../config/db.js';
import { generateToken, revokeToken } from '../middleware/auth.js';
import { clearAccessCookie, setAccessCookie } from '../config/cookies.js';
import { getCsrfToken, rotateCsrfToken } from '../middleware/csrf.js';

const SAFE_USER_COLUMNS =
  'id, full_name, email, role, phone, college, department, year, skills, github, linkedin, resume_path, profile_photo, profile_photo_public, is_verified, created_at';

export const register = async (req, res) => {
  try {
    const { full_name, email, password, phone, college, department, year, skills, github, linkedin } = req.body;

    if (!full_name || !email || !password) {
      return res.status(400).json({ success: false, error: 'Name, email and password are required' });
    }

    const existing = await getOne('SELECT id FROM users WHERE email = ?', [email]);
    if (existing) {
      return res.status(409).json({ success: false, error: 'Email already registered' });
    }

    const password_hash = await bcrypt.hash(password, 10);

    const [result] = await query(
      `INSERT INTO users (full_name, email, password_hash, phone, college, department, year, skills, github, linkedin, is_verified)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, TRUE)`,
      [full_name, email, password_hash, phone || null, college || null, department || null, year || null, skills || null, github || null, linkedin || null]
    );

    await query(
      'INSERT INTO notifications (user_id, title, message) VALUES (?, ?, ?)',
      [result.insertId, 'Welcome!', 'Welcome to SkillBridge Secure! Complete your profile to get started.']
    );

    const user = await getOne(
      'SELECT id, full_name, email, role, profile_photo, created_at FROM users WHERE id = ?',
      [result.insertId]
    );

    res.status(201).json({ success: true, data: { user } });
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Email and password are required' });
    }

    const user = await getOne('SELECT * FROM users WHERE email = ?', [email]);
    if (!user) {
      return res.status(401).json({ success: false, error: 'Invalid email or password' });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ success: false, error: 'Invalid email or password' });
    }

    const token = generateToken(user.id);
    setAccessCookie(res, token);
    const csrfToken = rotateCsrfToken(req, res);

    const { password_hash: _, ...userData } = user;

    res.json({ success: true, data: { user: userData }, csrfToken });
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

export const logout = async (req, res) => {
  try {
    await revokeToken(req.tokenPayload);
    clearAccessCookie(res);
    res.json({ success: true, message: 'Logged out successfully' });
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

export const getMe = async (req, res) => {
  try {
    const user = await getOne(
      `SELECT ${SAFE_USER_COLUMNS} FROM users WHERE id = ?`,
      [req.user.id]
    );
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    res.json({ success: true, data: user, csrfToken: getCsrfToken(req) || undefined });
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

export const getSession = async (req, res) => {
  try {
    const csrfToken = getCsrfToken(req) || undefined;
    if (!req.user) {
      if (req.cookies?.sb_access_token) {
        clearAccessCookie(res);
      }
      return res.json({ success: true, authenticated: false, data: null, csrfToken });
    }

    const user = await getOne(
      `SELECT ${SAFE_USER_COLUMNS} FROM users WHERE id = ?`,
      [req.user.id]
    );
    if (!user) {
      clearAccessCookie(res);
      return res.json({ success: true, authenticated: false, data: null, csrfToken });
    }

    return res.json({ success: true, authenticated: true, data: user, csrfToken });
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await getOne('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
    if (!user) return res.status(404).json({ success: false, error: 'User not found' });

    const isMatch = await bcrypt.compare(currentPassword, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ success: false, error: 'Current password is incorrect' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await query('UPDATE users SET password_hash = ? WHERE id = ?', [hashedPassword, req.user.id]);
    await revokeToken(req.tokenPayload);
    clearAccessCookie(res);

    res.json({ success: true, message: 'Password changed successfully', sessionInvalidated: true });
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};
