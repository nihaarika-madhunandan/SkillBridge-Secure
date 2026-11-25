import rateLimit from 'express-rate-limit';
import { MySqlRateLimitStore } from '../config/rateLimitStore.js';

const createLimiter = (scope, limit, envKey) => rateLimit({
  store: new MySqlRateLimitStore(scope),
  windowMs: 15 * 60 * 1000,
  limit: parseInt(process.env[envKey], 10) || limit,
  standardHeaders: true,
  legacyHeaders: false,
  passOnStoreError: process.env.RATE_LIMIT_FAIL_OPEN !== 'false',
  message: { success: false, error: 'Too many requests. Please try again later.' },
});

export const globalLimiter = createLimiter('global', 500, 'RATE_LIMIT_MAX');
export const registerLimiter = createLimiter('register', 20, 'REGISTER_RATE_LIMIT_MAX');
export const loginLimiter = createLimiter('login', 10, 'LOGIN_RATE_LIMIT_MAX');
export const authLimiter = createLimiter('auth', 30, 'AUTH_RATE_LIMIT_MAX');
export const analyzeLimiter = createLimiter('analyze', 30, 'ANALYZE_RATE_LIMIT_MAX');
export const uploadsLimiter = createLimiter('uploads', 60, 'UPLOADS_RATE_LIMIT_MAX');
