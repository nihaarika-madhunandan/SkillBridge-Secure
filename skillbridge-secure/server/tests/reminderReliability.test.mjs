import test, { before } from 'node:test';
import assert from 'node:assert/strict';

const BASE = process.env.TEST_API_BASE || '';
const enabled = Boolean(BASE && process.env.TEST_EMAIL && process.env.TEST_PASSWORD);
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
};

const request = async (path, options = {}) => {
  const { method = 'GET', body, headers = {} } = options;
  const finalHeaders = { ...headers };
  if (body !== undefined) finalHeaders['Content-Type'] = 'application/json';
  if (jar.size) finalHeaders.Cookie = [...jar].map(([name, value]) => `${name}=${value}`).join('; ');
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: finalHeaders,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  storeCookies(res);
  const text = await res.text();
  return { res, data: text && res.headers.get('content-type')?.includes('json') ? JSON.parse(text) : null };
};

before(async () => {
  if (!enabled) return;
  const csrf = await request('/api/auth/csrf');
  assert.equal(csrf.res.status, 200);
  const login = await request('/api/auth/login', {
    method: 'POST',
    headers: { 'X-CSRF-Token': csrf.data.data.csrfToken },
    body: { email: process.env.TEST_EMAIL, password: process.env.TEST_PASSWORD },
  });
  assert.equal(login.res.status, 200, login.data?.error);
});

const apiGet = async (path) => {
  const { res, data } = await request(path);
  if (!res.ok) throw new Error(`${res.status} ${JSON.stringify(data)}`);
  return data;
};

const dbTest = (name, fn) => test(name, { skip: !enabled }, fn);

dbTest('reminder stats returns counts for all statuses', async () => {
  const body = await apiGet('/api/reminders/stats');
  assert.equal(body.success, true);
  for (const key of ['total', 'pending', 'completed', 'dismissed', 'overdue', 'high_urgent']) {
    assert.equal(typeof body.data[key], 'number');
  }
});

dbTest('notification count returns a numeric unread count', async () => {
  const body = await apiGet('/api/dashboard/notifications/count');
  assert.equal(body.success, true);
  assert.equal(typeof body.data.count, 'number');
});
