import { createRemoteJWKSet, decodeJwt, errors, jwtVerify } from 'jose';
import { config } from '../config.js';
import { db } from './supabase.js';
import { HttpError } from './errors.js';
import { logger } from './logger.js';

const issuer = `${config.SUPABASE_URL.replace(/\/$/, '')}/auth/v1`;

// Public signing keys are fetched once and cached, so verifying a token needs no network call.
const jwks = createRemoteJWKSet(new URL(`${issuer}/.well-known/jwks.json`), {
  cacheMaxAge: 10 * 60_000,
  cooldownDuration: 30_000,
  timeoutDuration: 4_000,
});

export interface TokenClaims {
  userId: string;
  email: string | undefined;
  aal: string | null; // 'aal1' = password only, 'aal2' = second factor completed
}

let warnedFallback = false;

/**
 * Verifies a Supabase access token.
 *  1. Fast path: check the signature locally against Supabase's published keys.
 *  2. Fallback: if local verification is impossible (e.g. a legacy HS256 project), ask Supabase Auth.
 * A forged or malformed token fails both, so the fallback never weakens security. It is only slower.
 */
export async function verifyAccessToken(token: string): Promise<TokenClaims> {
  try {
    const { payload } = await jwtVerify(token, jwks, { issuer, audience: 'authenticated' });
    if (!payload.sub) throw new HttpError(401, 'Your session is not valid. Sign in again.');
    return {
      userId: payload.sub,
      email: typeof payload.email === 'string' ? payload.email : undefined,
      aal: typeof payload.aal === 'string' ? payload.aal : null,
    };
  } catch (err) {
    if (err instanceof HttpError) throw err;
    if (err instanceof errors.JWTExpired) throw new HttpError(401, 'Your session has expired. Sign in again.');
    // Wrong signature / issuer / audience on a validly-keyed project: reject immediately.
    if (err instanceof errors.JWSSignatureVerificationFailed || err instanceof errors.JWTClaimValidationFailed) {
      throw new HttpError(401, 'Your session is not valid. Sign in again.');
    }
    // Anything else (no matching key, JWKS unreachable, HS256 project): use the remote check.
    if (!warnedFallback) {
      warnedFallback = true;
      logger.warn({ err: String(err) }, 'Local JWT verification unavailable; falling back to Supabase Auth (slower).');
    }
    const { data, error } = await db.auth.getUser(token);
    if (error || !data.user) throw new HttpError(401, 'Your session has expired. Sign in again.');
    let aal: string | null = null;
    try {
      const p = decodeJwt(token);
      aal = typeof p.aal === 'string' ? p.aal : null;
    } catch {
      /* token already validated remotely */
    }
    return { userId: data.user.id, email: data.user.email, aal };
  }
}
