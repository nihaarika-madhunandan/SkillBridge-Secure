import { randomBytes, timingSafeEqual } from 'crypto';
import { csrfCookieOptions } from '../config/cookies.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const TOKEN_PATTERN = /^[a-f0-9]{64}$/;

const generateToken = () => randomBytes(32).toString('hex');

const tokensMatch = (cookieToken, headerToken) => {
  if (typeof cookieToken !== 'string' || typeof headerToken !== 'string') return false;
  if (!TOKEN_PATTERN.test(cookieToken) || !TOKEN_PATTERN.test(headerToken)) return false;
  return timingSafeEqual(Buffer.from(cookieToken), Buffer.from(headerToken));
};

const isPureBearerRequest = (req) => {
  const authHeader = req.headers.authorization;
  return Boolean(authHeader && authHeader.startsWith('Bearer ') && !req.cookies?.sb_access_token);
};

export const getCsrfToken = (req) => {
  const token = req.cookies?.sb_csrf;
  return TOKEN_PATTERN.test(token || '') ? token : null;
};

export const ensureCsrfCookie = (req, res, next) => {
  if (!req.cookies) req.cookies = {};
  if (!isPureBearerRequest(req) && !getCsrfToken(req)) {
    const token = generateToken();
    res.cookie('sb_csrf', token, csrfCookieOptions);
    req.cookies.sb_csrf = token;
  }
  next();
};

export const rotateCsrfToken = (req, res) => {
  const token = generateToken();
  res.cookie('sb_csrf', token, csrfCookieOptions);
  if (req.cookies) req.cookies.sb_csrf = token;
  return token;
};

export const csrfProtection = (req, res, next) => {
  if (SAFE_METHODS.has(req.method) || isPureBearerRequest(req)) return next();

  const cookieToken = getCsrfToken(req);
  const headerToken = req.headers['x-csrf-token'];
  if (!tokensMatch(cookieToken, headerToken)) {
    return res.status(403).json({ success: false, error: 'Invalid CSRF token' });
  }
  next();
};
