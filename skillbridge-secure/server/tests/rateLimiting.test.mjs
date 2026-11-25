import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();
if (process.env.TEST_DB_NAME) process.env.DB_NAME = process.env.TEST_DB_NAME;

const BASE = process.env.TEST_API_BASE || '';
const API = `${BASE}/api`;
const ORIGIN = 'http://localhost:3000';
const jar = new Map();

const storeCookies = (res) => {
  for (const raw of res.headers.getSetCookie() || []) {
    const pair = raw.split(';')[0];
    const index = pair.indexOf('=');
    if (index < 0) continue;
    const name = pair.slice(0, index);
    const value = pair.slice(index + 1);
    if (value) jar.set(name, value);
    else jar.delete(name);
  }
};

const request = async (path, options = {}) => {
  const { method = 'GET', body, headers = {} } = options;
  const finalHeaders = { Origin: ORIGIN, ...headers };
  if (body !== undefined) finalHeaders['Content-Type'] = 'application/json';
  if (jar.size) finalHeaders.Cookie = [...jar].map(([name, value]) => `${name}=${value}`).join('; ');
  const res = await fetch(`${API}${path}`, {
    method,
    headers: finalHeaders,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  storeCookies(res);
  const text = await res.text();
  return { res, data: text && res.headers.get('content-type')?.includes('json') ? JSON.parse(text) : null };
};

const bootstrap = async () => {
  const { res, data } = await request('/auth/csrf');
  assert.equal(res.status, 200);
  return data.data.csrfToken;
};

describe('persistent rate limiting', { skip: !BASE || !process.env.TEST_DB_NAME || !process.env.TEST_ONLY_RATE_LIMITS }, () => {
  test('login limiter uses MySQL-backed hashed keys', async () => {
    const csrf = await bootstrap();
    const statuses = [];
    for (let i = 0; i < 4; i++) {
      const { res } = await request('/auth/login', {
        method: 'POST',
        headers: { 'X-CSRF-Token': csrf },
        body: { email: `missing-${i}@example.test`, password: 'WrongPassword123!' },
      });
      statuses.push(res.status);
    }
    assert.deepEqual(statuses.slice(0, 3), [401, 401, 401]);
    assert.equal(statuses[3], 429);

    const connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      port: process.env.DB_PORT || 3306,
      database: process.env.TEST_DB_NAME,
    });
    const [rows] = await connection.query(
      'SELECT key_hash, scope, hits FROM rate_limit_hits WHERE scope = ?',
      ['login']
    );
    await connection.end();

    assert.ok(rows.length > 0);
    assert.match(rows[0].key_hash, /^[a-f0-9]{64}$/);
    assert.ok(Number(rows[0].hits) >= 4);
  });

  test('analyze limiter applies to password checker', async () => {
    const csrf = await bootstrap();
    const statuses = [];
    for (let i = 0; i < 3; i++) {
      const { res } = await request('/password/analyze', {
        method: 'POST',
        headers: { 'X-CSRF-Token': csrf },
        body: { password: 'WeakPassword123!' },
      });
      statuses.push(res.status);
    }
    assert.equal(statuses[0], 200);
    assert.equal(statuses[1], 200);
    assert.equal(statuses[2], 429);
  });
});
