import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, test } from 'node:test';
import { exportJWK, generateKeyPair, SignJWT, type KeyLike } from 'jose';

// A throwaway "Supabase Auth" that publishes one signing key, so we can test real verification.
let server: http.Server;
let issuer = '';
let privateKey: KeyLike;
let verifyAccessToken: (t: string) => Promise<{ userId: string; email: string | undefined; aal: string | null }>;

async function sign(opts: { key?: KeyLike; iss?: string; aud?: string; exp?: string; aal?: string; kid?: string } = {}) {
  return new SignJWT({ email: 'dav@example.com', aal: opts.aal ?? 'aal1' })
    .setProtectedHeader({ alg: 'ES256', kid: opts.kid ?? 'test-key' })
    .setSubject('11111111-1111-1111-1111-111111111111')
    .setIssuer(opts.iss ?? issuer)
    .setAudience(opts.aud ?? 'authenticated')
    .setIssuedAt()
    .setExpirationTime(opts.exp ?? '5m')
    .sign(opts.key ?? privateKey);
}

before(async () => {
  const kp = await generateKeyPair('ES256');
  privateKey = kp.privateKey;
  const jwk = { ...(await exportJWK(kp.publicKey)), kid: 'test-key', alg: 'ES256', use: 'sig' };
  server = http.createServer((req, res) => {
    if (req.url?.endsWith('/.well-known/jwks.json')) {
      res.setHeader('content-type', 'application/json');
      res.end(JSON.stringify({ keys: [jwk] }));
    } else {
      res.statusCode = 404;
      res.end();
    }
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  const port = (server.address() as { port: number }).port;
  process.env.SUPABASE_URL = `http://127.0.0.1:${port}`;
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'x'.repeat(30);
  process.env.NODE_ENV = 'test';
  process.env.LOG_LEVEL = 'silent';
  issuer = `http://127.0.0.1:${port}/auth/v1`;
  ({ verifyAccessToken } = await import('../src/lib/jwt.js'));
});

after(() => server.close());

test('accepts a valid token without calling Supabase Auth', async () => {
  const c = await verifyAccessToken(await sign());
  assert.equal(c.userId, '11111111-1111-1111-1111-111111111111');
  assert.equal(c.email, 'dav@example.com');
  assert.equal(c.aal, 'aal1');
});

test('reads the MFA level from the token', async () => {
  assert.equal((await verifyAccessToken(await sign({ aal: 'aal2' }))).aal, 'aal2');
});

test('rejects an expired token with a clear message', async () => {
  const token = await sign({ exp: '-10s' });
  await assert.rejects(verifyAccessToken(token), (e: { status?: number; message: string }) => e.status === 401 && /expired/i.test(e.message));
});

test('rejects a token signed with a different key (forgery)', async () => {
  const other = await generateKeyPair('ES256');
  await assert.rejects(verifyAccessToken(await sign({ key: other.privateKey })), (e: { status?: number }) => e.status === 401);
});

test('rejects a token from another issuer', async () => {
  await assert.rejects(verifyAccessToken(await sign({ iss: 'https://evil.example/auth/v1' })), (e: { status?: number }) => e.status === 401);
});

test('rejects a token with the wrong audience', async () => {
  await assert.rejects(verifyAccessToken(await sign({ aud: 'anon' })), (e: { status?: number }) => e.status === 401);
});
