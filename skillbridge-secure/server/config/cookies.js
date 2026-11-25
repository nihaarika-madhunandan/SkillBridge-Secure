const parseCookieDays = () => {
  const days = parseInt(process.env.JWT_COOKIE_EXPIRES_IN, 10);
  return Number.isFinite(days) && days > 0 ? days : 7;
};

const sameSite = ['lax', 'strict', 'none'].includes(String(process.env.COOKIE_SAMESITE || '').toLowerCase())
  ? String(process.env.COOKIE_SAMESITE).toLowerCase()
  : 'lax';

const production = process.env.NODE_ENV === 'production';
const secure = sameSite === 'none' || process.env.COOKIE_SECURE === 'true' ||
  (process.env.COOKIE_SECURE !== 'false' && production);

const domain = process.env.COOKIE_DOMAIN || undefined;
const maxAge = parseCookieDays() * 24 * 60 * 60 * 1000;

const baseOptions = {
  httpOnly: true,
  secure,
  sameSite,
  path: '/api',
  ...(domain ? { domain } : {}),
};

export const accessCookieOptions = { ...baseOptions, maxAge };
export const csrfCookieOptions = {
  httpOnly: false,
  secure,
  sameSite,
  path: '/',
  maxAge,
  ...(domain ? { domain } : {}),
};

const clearOptions = {
  httpOnly: baseOptions.httpOnly,
  secure: baseOptions.secure,
  sameSite: baseOptions.sameSite,
  path: baseOptions.path,
  ...(domain ? { domain } : {}),
};

export const setAccessCookie = (res, token) => {
  res.cookie('sb_access_token', token, accessCookieOptions);
};

export const clearAccessCookie = (res) => {
  res.clearCookie('sb_access_token', clearOptions);
};

export const cookieConfig = { sameSite, secure, domain, maxAge };
