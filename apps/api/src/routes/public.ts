import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { db } from '../lib/supabase.js';
import { audit } from '../lib/audit.js';
import { HttpError } from '../lib/errors.js';
import { hashToken } from '../lib/tokens.js';
import { recomputeFromReferences } from '../services/references.js';

/** Unauthenticated endpoints: referees answering a request, and candidates exercising their rights. */
export const publicRouter = Router();

publicRouter.use(rateLimit({ windowMs: 15 * 60_000, limit: 60, standardHeaders: true, legacyHeaders: false }));

async function findReference(token: string) {
  if (token.length < 20 || token.length > 100) throw new HttpError(404, 'This link is not valid.');
  const { data } = await db
    .from('reference_requests')
    .select(
      'id, request_id, referee_company, claimed_role, claimed_start, claimed_end, status, expires_at, verification_requests(candidate_full_name, organizations(name))',
    )
    .eq('token_hash', hashToken(token))
    .maybeSingle();
  if (!data) throw new HttpError(404, 'This link is not valid.');
  return data;
}

publicRouter.get('/references/:token', async (req, res, next) => {
  try {
    const ref = await findReference(req.params.token ?? '');
    const expired = new Date(ref.expires_at) < new Date();
    const vr = ref.verification_requests as unknown as {
      candidate_full_name: string;
      organizations: { name: string } | null;
    };
    res.json({
      status: ref.status === 'responded' ? 'responded' : expired ? 'expired' : 'pending',
      candidate_name: vr.candidate_full_name,
      requested_by: vr.organizations?.name ?? null,
      company: ref.referee_company,
      claimed_role: ref.claimed_role,
      claimed_start: ref.claimed_start,
      claimed_end: ref.claimed_end,
    });
  } catch (e) {
    next(e);
  }
});

const optDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .optional()
  .or(z.literal('').transform(() => undefined));

const responseSchema = z.object({
  employment_confirmed: z.boolean(),
  confirmed_role: z.string().trim().max(120).optional(),
  confirmed_start: optDate,
  confirmed_end: optDate,
  comments: z.string().trim().max(1000).optional(),
});

publicRouter.post('/references/:token', async (req, res, next) => {
  try {
    const ref = await findReference(req.params.token ?? '');
    if (ref.status === 'responded') throw new HttpError(409, 'This request has already been answered.');
    if (new Date(ref.expires_at) < new Date()) throw new HttpError(410, 'This link has expired. Ask the employer for a new one.');
    const body = responseSchema.parse(req.body);

    const { data, error } = await db
      .from('reference_requests')
      .update({
        status: 'responded',
        employment_confirmed: body.employment_confirmed,
        confirmed_role: body.confirmed_role || null,
        confirmed_start: body.confirmed_start || null,
        confirmed_end: body.confirmed_end || null,
        comments: body.comments || null,
        responded_at: new Date().toISOString(),
      })
      .eq('id', ref.id)
      .eq('status', 'pending') // guards against double submission
      .select('id')
      .maybeSingle();
    if (error || !data) throw new HttpError(409, 'This request has already been answered.');

    await recomputeFromReferences(ref.request_id);
    await audit(req, { action: 'reference.responded', entityType: 'reference_request', entityId: ref.id });
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

const disputeSchema = z.object({
  reference_code: z.string().trim().toUpperCase().min(6).max(20),
  requester_name: z.string().trim().min(2).max(120),
  requester_contact: z.string().trim().min(5).max(120),
  kind: z.enum(['access', 'correction', 'dispute']),
  message: z.string().trim().min(10).max(2000),
});

// Stricter limit: this one writes rows from anonymous callers.
const disputeLimiter = rateLimit({ windowMs: 60 * 60_000, limit: 10, standardHeaders: true, legacyHeaders: false });

publicRouter.post('/disputes', disputeLimiter, async (req, res, next) => {
  try {
    const body = disputeSchema.parse(req.body);
    const { data: vr } = await db
      .from('verification_requests')
      .select('id, org_id')
      .eq('reference_code', body.reference_code)
      .maybeSingle();

    const { data, error } = await db
      .from('disputes')
      .insert({ ...body, request_id: vr?.id ?? null })
      .select('id')
      .single();
    if (error || !data) throw new HttpError(500, 'Could not send your request. Try again.');

    await audit(req, { orgId: vr?.org_id ?? null, action: 'dispute.submitted', entityType: 'dispute', entityId: data.id, metadata: { kind: body.kind } });
    // Same response whether or not the code matched, so codes can't be guessed.
    res.status(201).json({ ok: true });
  } catch (e) {
    next(e);
  }
});
