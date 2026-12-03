import test, { describe, before } from 'node:test';
import assert from 'node:assert/strict';

const BASE = process.env.TEST_API_BASE || '';
const API = `${BASE}/api`;
const ORIGIN = 'http://localhost:3000';
const USER_A = 'phase2-a@example.test';
const USER_B = 'phase2-b@example.test';
const ADMIN = process.env.TEST_ADMIN_EMAIL || 'phase2-admin@example.test';
const USER_PASSWORD = 'Phase2User123!';
const ADMIN_PASSWORD = process.env.TEST_ADMIN_PASSWORD || 'Phase2Admin123!';

const jar = new Map();
const state = {};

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
  const finalHeaders = { Origin: ORIGIN, ...headers };
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
  if (body !== undefined && !isForm) finalHeaders['Content-Type'] = 'application/json';
  if (jar.size) finalHeaders.Cookie = [...jar].map(([name, value]) => `${name}=${value}`).join('; ');

  const res = await fetch(`${API}${path}`, {
    method,
    headers: finalHeaders,
    body: body === undefined ? undefined : (isForm ? body : JSON.stringify(body)),
  });
  storeCookies(res);
  const text = await res.text();
  const data = text && res.headers.get('content-type')?.includes('json') ? JSON.parse(text) : null;
  return { res, data };
};

const bootstrap = async () => {
  const { res, data } = await request('/auth/csrf');
  assert.equal(res.status, 200);
  return data.data.csrfToken;
};

const register = async (email, fullName) => {
  const csrf = await bootstrap();
  const { res, data } = await request('/auth/register', {
    method: 'POST',
    headers: { 'X-CSRF-Token': csrf },
    body: { full_name: fullName, email, password: USER_PASSWORD },
  });
  assert.ok(res.status === 201 || res.status === 409, data?.error);
};

const login = async (email, password) => {
  jar.clear();
  const csrf = await bootstrap();
  const { res, data } = await request('/auth/login', {
    method: 'POST',
    headers: { 'X-CSRF-Token': csrf },
    body: { email, password },
  });
  assert.equal(res.status, 200, data?.error);
};

const upload = async (path, field, bytes, filename, extraFields, responseKey, expectedStatus = 200) => {
  const form = new FormData();
  const extension = filename.slice(filename.lastIndexOf('.')).toLowerCase();
  const mime = extension === '.pdf' ? 'application/pdf' : extension === '.png' ? 'image/png' : 'application/octet-stream';
  Object.entries(extraFields).forEach(([key, value]) => form.append(key, String(value)));
  form.append(field, new Blob([bytes], { type: mime }), filename);
  const { res, data } = await request(path, {
    method: 'POST',
    headers: { 'X-CSRF-Token': jar.get('sb_csrf') },
    body: form,
  });
  assert.equal(res.status, expectedStatus, data?.error);
  return data.data[responseKey];
};

const getFile = async (storedPath, options = {}) => {
  const finalHeaders = { Origin: ORIGIN, ...(options.headers || {}) };
  if (jar.size) finalHeaders.Cookie = [...jar].map(([name, value]) => `${name}=${value}`).join('; ');
  const relative = String(storedPath).replace(/\\/g, '/').replace(/^uploads\//, '');
  return fetch(`${API}/uploads/${relative}`, { headers: finalHeaders, redirect: options.redirect || 'follow' });
};

const pngBytes = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
]);
const pdfBytes = new TextEncoder().encode('%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF');

describe('private upload access', () => {
  test('requires TEST_API_BASE', { skip: !BASE }, () => {});

  before(async () => {
    if (!BASE) return;
    await register(USER_A, 'Phase Two A');
    await register(USER_B, 'Phase Two B');
    await login(USER_A, USER_PASSWORD);

    state.certificate = await upload(
      '/certificates', 'file', pdfBytes, 'certificate.pdf',
      { cert_name: 'Private Certificate', organization: 'Test Org' }, 'file_path', 201
    );
    state.resume = await upload(
      '/profile/resume', 'resume', pdfBytes, 'resume.pdf', {}, 'resume_path'
    );
    state.photo = await upload(
      '/profile/photo', 'photo', pngBytes, 'photo.png', {}, 'profile_photo'
    );
    state.screenshot = await upload(
      '/projects', 'screenshot', pngBytes, 'screenshot.png',
      { title: 'Public Screenshot Project', description: 'visible', status: 'planned' }, 'screenshot', 201
    );
  });

  test('certificate is private to owner and admin', async () => {
    await login(USER_B, USER_PASSWORD);
    const denied = await getFile(state.certificate);
    assert.equal(denied.status, 404);

    await login(ADMIN, ADMIN_PASSWORD);
    const allowed = await getFile(state.certificate);
    assert.equal(allowed.status, 200);
    assert.match(allowed.headers.get('cache-control') || '', /no-store/);
  });

  test('resume is private to owner', async () => {
    await login(USER_B, USER_PASSWORD);
    const denied = await getFile(state.resume);
    assert.equal(denied.status, 404);

    await login(USER_A, USER_PASSWORD);
    const allowed = await getFile(state.resume);
    assert.equal(allowed.status, 200);
  });

  test('profile photo defaults private and can be made public explicitly', async () => {
    const photoPath = state.photo;
    await login(USER_A, USER_PASSWORD);
    await request('/profile', {
      method: 'PUT',
      headers: { 'X-CSRF-Token': jar.get('sb_csrf') },
      body: { profile_photo_public: false },
    });
    jar.clear();
    const before = await getFile(photoPath);
    assert.equal(before.status, 404);

    await login(USER_A, USER_PASSWORD);
    const updated = await request('/profile', {
      method: 'PUT',
      headers: { 'X-CSRF-Token': jar.get('sb_csrf') },
      body: { profile_photo_public: true },
    });
    assert.equal(updated.res.status, 200);
    assert.equal(updated.data.data.profile_photo_public, 1);

    jar.clear();
    const publicFile = await getFile(photoPath);
    assert.equal(publicFile.status, 200);

    await login(USER_A, USER_PASSWORD);
    await request('/profile', {
      method: 'PUT',
      headers: { 'X-CSRF-Token': jar.get('sb_csrf') },
      body: { profile_photo_public: false },
    });
    jar.clear();
    const privateAgain = await getFile(photoPath);
    assert.equal(privateAgain.status, 404);
  });

  test('screenshots remain public through API and legacy URLs', async () => {
    jar.clear();
    const screenshotPath = state.screenshot;
    const apiFile = await getFile(screenshotPath);
    assert.equal(apiFile.status, 200);

    const legacy = await fetch(`${BASE}/${state.screenshot}`, { headers: { Origin: ORIGIN } });
    assert.equal(legacy.status, 200);
  });

  test('legacy private upload URL redirects to enforced API route', async () => {
    jar.clear();
    const legacy = await fetch(`${BASE}/${state.certificate}`, {
      headers: { Origin: ORIGIN },
      redirect: 'manual',
    });
    assert.equal(legacy.status, 302);
    assert.ok(legacy.headers.get('location')?.startsWith('/api/uploads/certificates/'));
  });

  test('path traversal and unknown files are rejected', async () => {
    const traversal = await getFile('certificates/..%2Fskillbridge.sql');
    assert.equal(traversal.status, 404);
    const missing = await getFile('certificates/not-a-real-file.pdf');
    assert.equal(missing.status, 404);
  });
});
