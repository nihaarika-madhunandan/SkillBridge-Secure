import jwt from 'jsonwebtoken';
import { randomUUID } from 'crypto';
import { getOne, query } from '../config/db.js';

const JWT_SECRET = process.env.JWT_SECRET;

const getRequestToken = (req) => {
  const cookieToken = req.cookies?.sb_access_token;
  if (cookieToken) return cookieToken;
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) return authHeader.split(' ')[1];
  return null;
};

const isTokenRevoked = async (jti) => {
  if (!jti) return true;

  const row = await getOne('SELECT id FROM revoked_tokens WHERE jti = ?', [jti]);
  return Boolean(row);
};

export const revokeToken = async (tokenPayload) => {
  if (!tokenPayload?.jti || !tokenPayload?.id) return;

  const expiresAt = new Date((tokenPayload.exp || Math.floor(Date.now() / 1000) + 604800) * 1000);

  await query('DELETE FROM revoked_tokens WHERE expires_at < UTC_TIMESTAMP()');
  await query(
    'INSERT IGNORE INTO revoked_tokens (jti, user_id, expires_at) VALUES (?, ?, ?)',
    [tokenPayload.jti, tokenPayload.id, expiresAt]
  );
};

export const authenticateToken = async (req, res, next) => {
  try {
    const token = getRequestToken(req);
    if (!token) {
      return res.status(401).json({ success: false, error: 'Access denied. No token provided.' });
    }
    const decoded = jwt.verify(token, JWT_SECRET);

    if (!decoded.jti || await isTokenRevoked(decoded.jti)) {
      return res.status(401).json({ success: false, error: 'Token has been revoked.' });
    }

    const user = await getOne(
      'SELECT id, full_name, email, role, is_verified, profile_photo FROM users WHERE id = ?',
      [decoded.id || decoded.userId]
    );
    if (!user) {
      return res.status(401).json({ success: false, error: 'Invalid token. User not found.' });
    }
    req.user = user;
    req.token = token;
    req.tokenPayload = decoded;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, error: 'Token expired.' });
    }
    return res.status(401).json({ success: false, error: 'Invalid token.' });
  }
};

export const requireAdmin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') return next();
  return res.status(403).json({ success: false, error: 'Admin access required.' });
};

export const optionalAuth = async (req, res, next) => {
  try {
    const token = getRequestToken(req);
    if (!token) return next();
    const decoded = jwt.verify(token, JWT_SECRET);

    if (decoded.jti && !(await isTokenRevoked(decoded.jti))) {
      const user = await getOne('SELECT id, full_name, email, role FROM users WHERE id = ?', [decoded.id || decoded.userId]);
      if (user) {
        req.user = user;
        req.token = token;
        req.tokenPayload = decoded;
      }
    }
  } catch {}
  next();
};

export const generateToken = (userId) => {
  return jwt.sign({ id: userId, jti: randomUUID() }, JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
};
