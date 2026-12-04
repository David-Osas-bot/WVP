import { Router } from 'express';
import { z } from 'zod';
import { db } from '../lib/supabase.js';
import { audit } from '../lib/audit.js';
import { HttpError } from '../lib/errors.js';
import { newReferenceCode, newToken } from '../lib/tokens.js';
import { requireApprovedOrg, requireUser } from '../middleware/auth.js';
import { buildReport } from '../services/report.js';
import { createReference, referenceLink } from '../services/references.js';

export const verificationsRouter = Router();
verificationsRouter.use(requireUser, requireApprovedOrg);

const dateStr = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use the format YYYY-MM-DD.')
  .optional()
  .or(z.literal('').transform(() => undefined));

const refereeSchema = z.object({
  referee_name: z.string().trim().min(2).max(120),
  referee_company: z.string().trim().min(2).max(160),
  referee_email: z.string().trim().email().optional().or(z.literal('').transform(() => undefined)),
  claimed_role: z.string().trim().max(120).optional(),
  claimed_start: dateStr,
  claimed_end: dateStr,
});

const createSchema = z.object({
  candidate_full_name: z.string().trim().min(2).max(120),
  candidate_other_names: z.array(z.string().trim().min(1).max(120)).max(5).default([]),
  candidate_phone: z.string().trim().max(30).optional(),
  candidate_email: z.string().trim().email().optional().or(z.literal('').transform(() => undefined)),
  role_title: z.string().trim().min(2).max(120),
  purpose: z.enum(['domestic_staff', 'hospitality', 'retail', 'logistics', 'security', 'corporate', 'other']),
  consent_basis: z.enum(['candidate_consent', 'other_lawful_basis']),
  notice_given: z.literal(true, {
    errorMap: () => ({ message: 'Confirm the candidate has been told about this check.' }),
  }),
  referees: z.array(refereeSchema).max(5).default([]),
});

verificationsRouter.post('/', async (req, res, next) => {
  try {
    const a = req.auth!;
    const body = createSchema.parse(req.body);

    const { data: vr, error } = await db
      .from('verification_requests')
      .insert({
        org_id: a.orgId,
        created_by: a.userId,
        reference_code: newReferenceCode(),
        candidate_full_name: body.candidate_full_name,
        candidate_other_names: body.candidate_other_names,
        candidate_phone: body.candidate_phone || null,
        candidate_email: body.candidate_email || null,
        role_title: body.role_title,
        purpose: body.purpose,
        consent_basis: body.consent_basis,
        notice_given_at: new Date().toISOString(),
      })
      .select('id, reference_code')
      .single();
    if (error || !vr) throw new HttpError(500, 'Could not start the verification.');

    await db.from('verification_checks').insert(
      (['identity', 'employment', 'reference'] as const).map((type) => ({ request_id: vr.id, type })),
    );

    const links = [];
    for (const ref of body.referees) links.push(await createReference(vr.id, ref));

    await audit(req, {
      actorId: a.userId,
      orgId: a.orgId,
      action: 'verification.created',
      entityType: 'verification_request',
      entityId: vr.id,
      metadata: { consent_basis: body.consent_basis, purpose: body.purpose, referees: body.referees.length },
    });

    res.status(201).json({ id: vr.id, reference_code: vr.reference_code, reference_links: links });
  } catch (e) {
    next(e);
  }
});

verificationsRouter.get('/', async (req, res, next) => {
  try {
    const { data, error } = await db
      .from('verification_requests')
      .select('id, reference_code, candidate_full_name, role_title, purpose, status, created_at, verification_checks(type, status)')
      .eq('org_id', req.auth!.orgId!)
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) throw new HttpError(500, 'Could not load verifications.');
    res.json({ items: data ?? [] });
  } catch (e) {
    next(e);
  }
});

async function loadOwned(id: string, orgId: string) {
  const { data } = await db
    .from('verification_requests')
    .select('*')
    .eq('id', id)
    .eq('org_id', orgId)
    .maybeSingle();
  if (!data) throw new HttpError(404, 'Verification not found.');
  return data;
}

verificationsRouter.get('/:id', async (req, res, next) => {
  try {
    const a = req.auth!;
    const id = z.string().uuid().parse(req.params.id);
    const vr = await loadOwned(id, a.orgId!);
    const [{ data: checks }, { data: refs }] = await Promise.all([
      db.from('verification_checks').select('id, type, status, source, summary, checked_at').eq('request_id', id),
      db
        .from('reference_requests')
        .select('id, referee_name, referee_company, referee_email, status, expires_at, responded_at')
        .eq('request_id', id)
        .order('created_at'),
    ]);
    await audit(req, { actorId: a.userId, orgId: a.orgId, action: 'verification.viewed', entityType: 'verification_request', entityId: id });
    res.json({ verification: vr, checks: checks ?? [], references: refs ?? [] });
  } catch (e) {
    next(e);
  }
});

verificationsRouter.get('/:id/report', async (req, res, next) => {
  try {
    const a = req.auth!;
    const id = z.string().uuid().parse(req.params.id);
    const report = await buildReport(id, a.orgId!);
    await audit(req, { actorId: a.userId, orgId: a.orgId, action: 'report.viewed', entityType: 'verification_request', entityId: id });
    res.json({ report });
  } catch (e) {
    next(e);
  }
});

verificationsRouter.post('/:id/references', async (req, res, next) => {
  try {
    const a = req.auth!;
    const id = z.string().uuid().parse(req.params.id);
    await loadOwned(id, a.orgId!);
    const body = refereeSchema.parse(req.body);
    const out = await createReference(id, body);
    await audit(req, { actorId: a.userId, orgId: a.orgId, action: 'reference.requested', entityType: 'reference_request', entityId: out.reference.id });
    res.status(201).json(out);
  } catch (e) {
    next(e);
  }
});

// Issue a fresh link for a referee who has not responded yet (old link stops working).
verificationsRouter.post('/:id/references/:refId/new-link', async (req, res, next) => {
  try {
    const a = req.auth!;
    const id = z.string().uuid().parse(req.params.id);
    const refId = z.string().uuid().parse(req.params.refId);
    await loadOwned(id, a.orgId!);

    const { token, hash } = newToken();
    const { data, error } = await db
      .from('reference_requests')
      .update({ token_hash: hash, expires_at: new Date(Date.now() + 14 * 86400_000).toISOString(), status: 'pending' })
      .eq('id', refId)
      .eq('request_id', id)
      .neq('status', 'responded')
      .select('id')
      .maybeSingle();
    if (error || !data) throw new HttpError(404, 'That reference request was not found or has already been answered.');

    await audit(req, { actorId: a.userId, orgId: a.orgId, action: 'reference.link_reissued', entityType: 'reference_request', entityId: refId });
    res.json({ link: referenceLink(token) });
  } catch (e) {
    next(e);
  }
});
