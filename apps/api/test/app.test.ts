import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { after, before, test } from 'node:test';

let server: Server;
let base = '';

before(async () => {
  process.env.SUPABASE_URL = 'http://127.0.0.1:9'; // nothing listens here; these tests never reach the database
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'x'.repeat(30);
  process.env.NODE_ENV = 'test';
  process.env.LOG_LEVEL = 'silent';
  process.env.CORS_ORIGINS = 'http://localhost:5173';
  process.env.ADMIN_CORS_ORIGINS = 'http://localhost:5174';
  const { createApp } = await import('../src/app.js');
  server = createApp().listen(0);
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
after(() => server.close());

const preflight = (path: string, origin: string) =>
  fetch(base + path, { method: 'OPTIONS', headers: { Origin: origin, 'Access-Control-Request-Method': 'GET' } });

test('health check responds without any dependencies', async () => {
  const r = await fetch(base + '/health');
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { ok: true });
});

test('every response carries a request id', async () => {
  assert.ok((await fetch(base + '/health')).headers.get('x-request-id'));
});

test('protected routes refuse requests with no token', async () => {
  for (const path of ['/api/me', '/api/verifications', '/api/admin/organizations']) {
    assert.equal((await fetch(base + path)).status, 401, path);
  }
});

test('a garbage token is rejected, not accepted', async () => {
  const r = await fetch(base + '/api/me', { headers: { Authorization: 'Bearer not-a-real-token' } });
  assert.ok([401, 503].includes(r.status));
});

test('customer app origin is allowed on customer routes', async () => {
  const r = await preflight('/api/me', 'http://localhost:5173');
  assert.equal(r.headers.get('access-control-allow-origin'), 'http://localhost:5173');
});

test('customer app origin is NOT allowed on admin routes', async () => {
  const r = await preflight('/api/admin/organizations', 'http://localhost:5173');
  assert.equal(r.headers.get('access-control-allow-origin'), null);
});

test('admin app origin is allowed on admin routes only', async () => {
  const a = await preflight('/api/admin/organizations', 'http://localhost:5174');
  assert.equal(a.headers.get('access-control-allow-origin'), 'http://localhost:5174');
  const u = await preflight('/api/me', 'http://localhost:5174');
  assert.equal(u.headers.get('access-control-allow-origin'), null);
});

test('unknown origins get no CORS headers anywhere', async () => {
  for (const path of ['/api/me', '/api/admin/organizations']) {
    assert.equal((await preflight(path, 'https://evil.example')).headers.get('access-control-allow-origin'), null, path);
  }
});

test('input validation returns field-level errors', async () => {
  const r = await fetch(base + '/api/public/disputes', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
  assert.equal(r.status, 400);
  assert.ok((await r.json()).fields.reference_code);
});
