import type { NextFunction, Request, Response } from 'express';
import { config } from '../config.js';
import { db } from '../lib/supabase.js';
import { HttpError } from '../lib/errors.js';
import { verifyAccessToken } from '../lib/jwt.js';

export interface OrgSummary {
  id: string;
  name: string;
  type: 'business' | 'household' | 'agency';
  status: 'pending' | 'approved' | 'suspended';
  rc_number: string | null;
  contact_email: string;
}

export interface AuthContext {
  userId: string;
  email: string | undefined;
  aal: string | null;
  isAdmin: boolean;
  org: OrgSummary | null;
  orgId: string | null;
  orgRole: 'owner' | 'admin' | 'member' | 'viewer' | null;
  orgStatus: OrgSummary['status'] | null;
}

declare module 'express-serve-static-core' {
  interface Request {
    auth?: AuthContext;
  }
}

// ── Tiny in-memory cache of (membership + admin flag) per user ──
// Saves a database round trip on almost every request. Cleared immediately on this instance
// when an org is created or approved; other instances catch up within AUTH_CACHE_TTL_SECONDS.
type Loaded = Pick<AuthContext, 'isAdmin' | 'org' | 'orgId' | 'orgRole' | 'orgStatus'>;
const cache = new Map<string, { value: Loaded; expires: number }>();
const MAX_ENTRIES = 5000;

export function invalidateAuthCache(userId?: string): void {
  if (userId) cache.delete(userId);
  else cache.clear();
}

async function loadContext(userId: string): Promise<Loaded> {
  const ttl = config.AUTH_CACHE_TTL_SECONDS * 1000;
  const hit = cache.get(userId);
  if (hit && hit.expires > Date.now()) return hit.value;

  // One round trip: both queries run in parallel and the org comes back embedded.
  const [{ data: member, error: memberErr }, { data: admin, error: adminErr }] = await Promise.all([
    db
      .from('org_members')
      .select('org_id, role, organizations(id, name, type, status, rc_number, contact_email)')
      .eq('user_id', userId)
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle(),
    db.from('platform_admins').select('user_id').eq('user_id', userId).maybeSingle(),
  ]);
  if (memberErr || adminErr) throw new HttpError(503, 'The service is temporarily unavailable. Try again in a moment.');

  const org = (member?.organizations ?? null) as unknown as OrgSummary | null;
  const value: Loaded = {
    isAdmin: !!admin,
    org,
    orgId: member?.org_id ?? null,
    orgRole: (member?.role as Loaded['orgRole']) ?? null,
    orgStatus: org?.status ?? null,
  };

  if (ttl > 0) {
    if (cache.size >= MAX_ENTRIES) cache.delete(cache.keys().next().value as string);
    cache.set(userId, { value, expires: Date.now() + ttl });
  }
  return value;
}

/** Validates the access token, then loads org membership + admin flag (cached). */
export async function requireUser(req: Request, _res: Response, next: NextFunction) {
  try {
    const header = req.headers.authorization ?? '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    if (!token) throw new HttpError(401, 'Sign in to continue.');

    const claims = await verifyAccessToken(token);
    const loaded = await loadContext(claims.userId);
    req.auth = { userId: claims.userId, email: claims.email, aal: claims.aal, ...loaded };
    next();
  } catch (err) {
    next(err);
  }
}

/** The caller must belong to an organisation that platform staff have approved. */
export function requireApprovedOrg(req: Request, _res: Response, next: NextFunction) {
  const a = req.auth;
  if (!a?.orgId) return next(new HttpError(403, 'Create your organisation first.'));
  if (a.orgStatus !== 'approved') {
    return next(
      new HttpError(403, 'Your organisation is awaiting verification. You can run checks once it is approved.'),
    );
  }
  next();
}

/** Platform staff only. Optionally demands a completed second factor (ADMIN_REQUIRE_MFA). */
export function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  const a = req.auth;
  if (!a?.isAdmin) return next(new HttpError(403, 'Platform staff only.'));
  if (config.ADMIN_REQUIRE_MFA && a.aal !== 'aal2') {
    return next(new HttpError(403, 'Two-factor authentication is required for admin access.'));
  }
  next();
}
