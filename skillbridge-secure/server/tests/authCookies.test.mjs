import test, { describe, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

const BASE = process.env.TEST_API_BASE || '';
const API = `${BASE}/api`;
const ORIGIN = 'http://localhost:3000';

const jar = new Map();

const storeCookies = (res) => {
  const rawCookies = res.headers.getSetCookie
    ? res.headers.getSetCookie()
    : (res.headers.get('set-cookie') ? [res.headers.get('set-cookie')] : []);

  for (const raw of rawCookies) {
    const pair = raw.split(';')[0];
    const separator = pair.indexOf('=');
    if (separator < 0) continue;
    const name = pair.slice(0, separator).trim();
    const value = pair.slice(separator + 1).trim();
    if (!value || /expires=Thu, 01 Jan 1970/i.test(raw)) jar.delete(name);
    else jar.set(name, value);
  }
  return rawCookies;
};

const cookieHeader = () => [...jar].map(([name, value]) => `${name}=${value}`).join('; ');

const request = async (path, options = {}) => {
  const { method = 'GET', body, headers = {}, useCookies = true } = options;
  const finalHeaders = { Origin: ORIGIN, ...headers };
  if (body !== undefined) finalHeaders['Content-Type'] = 'application/json';
  if (useCookies && jar.size) finalHeaders.Cookie = cookieHeader();

  const res = await fetch(`${API}${path}`, {
    method,
    headers: finalHeaders,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  storeCookies(res);

  const text = await res.text();
  const data = text && res.headers.get('content-type')?.includes('json') ? JSON.parse(text) : null;
  return { res, data };
};

const bootstrap = async () => {
  const { res, data } = await request('/auth/csrf');
  assert.equal(res.status, 200);
  assert.match(data.data.csrfToken, /^[a-f0-9]{64}$/);
  return data.data.csrfToken;
};

const uniqueEmail = () => `phase1-${randomUUID()}@example.test`;

const registerUser = async () => {
  const csrfToken = await bootstrap();
  const email = uniqueEmail();
  const { res } = await request('/auth/register', {
    method: 'POST',
    headers: { 'X-CSRF-Token': csrfToken },
    body: { full_name: 'Phase One User', email, password: 'Password123!' },
  });
  assert.equal(res.status, 201);
  return email;
};

const loginUserResponse = async (email, password = 'Password123!') => {
  const csrfToken = await bootstrap();
  const response = await request('/auth/login', {
    method: 'POST',
    headers: { 'X-CSRF-Token': csrfToken },
    body: { email, password },
  });
  assert.equal(response.res.status, 200, response.data?.error);
  return response;
};

const loginUser = async (email, password = 'Password123!') => {
  const { data } = await loginUserResponse(email, password);
  return data;
};

describe('cookie auth and CSRF', () => {
  beforeEach(() => jar.clear());

  test('requires TEST_API_BASE', { skip: !BASE }, () => {});

  test('CSRF endpoint and cookie attributes', async () => {
    const { res, data } = await request('/auth/csrf');
    assert.equal(res.status, 200);
    const csrfRaw = res.headers.getSetCookie().find((cookie) => cookie.startsWith('sb_csrf='));
    assert.ok(csrfRaw);
    assert.match(csrfRaw, /SameSite=Lax/i);
    assert.doesNotMatch(csrfRaw, /HttpOnly/i);
    assert.equal(csrfRaw.includes('Secure'), false);
    assert.equal(csrfRaw.includes('Path=/;') || csrfRaw.endsWith('Path=/'), true);
    assert.equal(data.data.csrfToken, jar.get('sb_csrf'));
  });

  test('rejects register without CSRF header and omits token from success JSON', async () => {
    await bootstrap();
    const email = uniqueEmail();
    const missing = await request('/auth/register', {
      method: 'POST',
      body: { full_name: 'No CSRF', email, password: 'Password123!' },
    });
    assert.equal(missing.res.status, 403);
    assert.equal(missing.data.error, 'Invalid CSRF token');

    const csrfToken = jar.get('sb_csrf');
    const ok = await request('/auth/register', {
      method: 'POST',
      headers: { 'X-CSRF-Token': csrfToken },
      body: { full_name: 'No CSRF', email, password: 'Password123!' },
    });
    assert.equal(ok.res.status, 201);
    assert.equal(ok.data.data.token, undefined);
    assert.equal(ok.data.token, undefined);
  });

  test('login sets HttpOnly access cookie and no token in JSON', async () => {
    const email = await registerUser();
    const { res: loginRes, data } = await loginUserResponse(email);

    assert.equal(data.data.token, undefined);
    assert.equal(data.token, undefined);
    assert.ok(jar.get('sb_access_token'));

    const cookies = loginRes.headers.getSetCookie();
    const accessRaw = cookies.find((cookie) => cookie.startsWith('sb_access_token='));
    assert.ok(accessRaw);
    assert.match(accessRaw, /HttpOnly/i);
    assert.match(accessRaw, /Path=\/api/i);
    assert.match(accessRaw, /SameSite=Lax/i);
  });

  test('authenticated session and rotated csrf token work with cookies', async () => {
    const email = await registerUser();
    const loginData = await loginUser(email);
    assert.notEqual(loginData.csrfToken, null);

    const me = await request('/auth/me');
    assert.equal(me.res.status, 200);
    assert.equal(me.data.data.email, email);
    assert.equal(me.data.csrfToken, jar.get('sb_csrf'));
  });

  test('logout requires CSRF, revokes token, and blocks bearer replay', async () => {
    const email = await registerUser();
    await loginUser(email);
    const accessToken = jar.get('sb_access_token');

    const missingCsrf = await request('/auth/logout', { method: 'POST' });
    assert.equal(missingCsrf.res.status, 403);

    const logout = await request('/auth/logout', {
      method: 'POST',
      headers: { 'X-CSRF-Token': jar.get('sb_csrf') },
    });
    assert.equal(logout.res.status, 200);

    const after = await request('/auth/me');
    assert.equal(after.res.status, 401);

    const replay = await request('/auth/me', {
      useCookies: false,
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    assert.equal(replay.res.status, 401);
  });

  test('bearer-only clients still work without cookies', async () => {
    const email = await registerUser();
    await loginUser(email);
    const accessToken = jar.get('sb_access_token');

    const me = await request('/auth/me', {
      useCookies: false,
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    assert.equal(me.res.status, 200);
    assert.equal(me.data.data.email, email);
  });

  test('password change invalidates the current session', async () => {
    const email = await registerUser();
    await loginUser(email);

    const changed = await request('/auth/change-password', {
      method: 'PUT',
      headers: { 'X-CSRF-Token': jar.get('sb_csrf') },
      body: { currentPassword: 'Password123!', newPassword: 'NewPassword123!' },
    });
    assert.equal(changed.res.status, 200);
    assert.equal(changed.data.sessionInvalidated, true);

    const after = await request('/auth/me');
    assert.equal(after.res.status, 401);

    const relogin = await loginUser(email, 'NewPassword123!');
    assert.equal(relogin.data.user.email, email);
  });

  test('CORS allows credentials and X-CSRF-Token preflight', async () => {
    const res = await fetch(`${API}/auth/login`, {
      method: 'OPTIONS',
      headers: {
        Origin: ORIGIN,
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'content-type,x-csrf-token',
      },
    });
    assert.equal(res.headers.get('access-control-allow-credentials'), 'true');
    assert.match(res.headers.get('access-control-allow-headers') || '', /x-csrf-token/i);
  });
});
