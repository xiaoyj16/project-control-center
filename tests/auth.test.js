const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { startServer, verifyPassword, hashPassword, canEdit, ROLE_META } = require('../server.js');

function tempFile(prefix) {
  return path.join(os.tmpdir(), `pcm-${prefix}-test-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.json`);
}

async function withService(prefix, fn) {
  const dataFile = tempFile(prefix);
  const service = await startServer({ port: 0, host: '127.0.0.1', dataFile });
  await new Promise(resolve => setImmediate(resolve));
  try {
    await fn(`http://127.0.0.1:${service.port}`);
  } finally {
    await new Promise(resolve => service.server.close(resolve));
  }
}

async function login(base, username, password) {
  const response = await fetch(`${base}/api/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  });
  const cookie = response.headers.getSetCookie().map(c => c.split(';')[0]).join('; ');
  return { response, cookie, identity: await response.json() };
}

test('multi-user authentication and role permissions', async () => {
  await withService('admin', async base => {
    const unauthenticated = await fetch(`${base}/api/data`);
    assert.strictEqual(unauthenticated.status, 401);

    const bad = await fetch(`${base}/api/login`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'wrong' })
    });
    assert.strictEqual(bad.status, 401);

    const { response, cookie, identity } = await login(base, 'admin', 'Admin@123');
    assert.strictEqual(response.status, 200);
    assert.strictEqual(identity.user.role, 'admin');
    assert.ok(identity.roleMeta.menus.includes('settings'));

    const dataResponse = await fetch(`${base}/api/data`, { headers: { Cookie: cookie, 'X-Requested-With': 'fetch' } });
    assert.strictEqual(dataResponse.status, 200);
    const payload = await dataResponse.json();
    assert.ok(Array.isArray(payload.data.projects));
    assert.ok(payload.data.users.every(user => !user.passwordHash));

    const createResponse = await fetch(`${base}/api/entities`, {
      method: 'POST',
      headers: { Cookie: cookie, 'Content-Type': 'application/json', 'X-Requested-With': 'fetch' },
      body: JSON.stringify({ action: 'create', collection: 'projects', item: { id: 'AUTHTEST', name: '协同测试项目', code: 'AUTH-001' } })
    });
    assert.strictEqual(createResponse.status, 200);

    const logout = await fetch(`${base}/api/logout`, { method: 'POST', headers: { Cookie: cookie } });
    assert.strictEqual(logout.status, 200);
    const afterLogout = await fetch(`${base}/api/data`, { headers: { Cookie: cookie, 'X-Requested-With': 'fetch' } });
    assert.strictEqual(afterLogout.status, 401);
  });
});

test('technical role cannot edit budgets or import data', async () => {
  await withService('technical', async base => {
    const { response, cookie } = await login(base, 'tech', 'Tech@123');
    assert.strictEqual(response.status, 200);
    const denied = await fetch(`${base}/api/entities`, {
      method: 'POST',
      headers: { Cookie: cookie, 'Content-Type': 'application/json', 'X-Requested-With': 'fetch' },
      body: JSON.stringify({ action: 'create', collection: 'budgetItems', item: { id: 'DENY', code: 'X', name: 'X', plannedAmount: 1 } })
    });
    assert.strictEqual(denied.status, 403);
  });
});

test('password hash is salted and verifiable', () => {
  const stored = hashPassword('secret');
  assert.notStrictEqual(stored, hashPassword('secret'));
  assert.strictEqual(verifyPassword('secret', stored), true);
  assert.strictEqual(verifyPassword('wrong', stored), false);
});

test('role policy is complete', () => {
  Object.keys(ROLE_META).forEach(role => {
    assert.ok(Array.isArray(ROLE_META[role].menus));
    assert.ok(ROLE_META[role].menus.length >= 10);
    assert.ok(typeof canEdit(role, 'projects') === 'boolean');
  });
  assert.strictEqual(canEdit('admin', 'anything'), true);
  assert.strictEqual(canEdit('technical', 'budgetItems'), false);
});
