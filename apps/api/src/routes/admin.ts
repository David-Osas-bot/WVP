import { Router } from 'express';
import { z } from 'zod';
import { db } from '../lib/supabase.js';
import { auditSync } from '../lib/audit.js';
import { HttpError } from '../lib/errors.js';
import { invalidateAuthCache, requireAdmin, requireUser } from '../middleware/auth.js';

/** Platform staff console: org approval, human review of checks, dispute handling. */
export const adminRouter = Router();
adminRouter.use(requireUser, requireAdmin);

adminRouter.get('/organizations', async (req, res, next) => {
  try {
    const status = z.enum(['pending', 'approved', 'suspended']).optional().parse(req.query.status);
    let q = db
      .from('organizations')
      .select('id, name, type, status, rc_number, contact_email, contact_phone, created_at, suspended_reason, review_note, reviewed_at').order('created_at', { ascending: false })
      .limit(100);
    if (status) q = q.eq('status', status);
    const { data, error } = await q;
    if (error) throw new HttpError(500, 'Could not load organisations.');
    res.json({ items: data ?? [] });
  } catch (e) {
    next(e);
  }
});

const orgStatusSchema = z
  .object({
    status: z.enum(['approved', 'suspended', 'pending']),
    reason: z.string().trim().min(5).max(500).optional(),
    note: z.string().trim().max(1000).optional(),
    checklist: z.object({ registration_checked: z.boolean(), details_match: z.boolean(), contact_confirmed: z.boolean() }).optional(),
  })
  .superRefine((v, ctx) => {
    const c = v.checklist;
    if (v.status === 'approved' && !(c?.registration_checked && c.details_match && c.contact_confirmed))
      ctx.addIssue({ code: 'custom', path: ['checklist'], message: 'Complete the review checklist before approving.' });
    if (v.status === 'suspended' && !v.reason)
      ctx.addIssue({ code: 'custom', path: ['reason'], message: 'Give a reason for suspending or rejecting.' });
  });

adminRouter.post('/organizations/:id/status', async (req, res, next) => {
  try {
    const id = z.string().uuid().parse(req.params.id);
    const body = orgStatusSchema.parse(req.body);
    const now = new Date().toISOString();
    const review = { reviewed_by: req.auth!.userId, reviewed_at: now, review_note: body.note ?? null };
    const patch =
      body.status === 'approved'
        ? { status: body.status, approved_by: req.auth!.userId, approved_at: now, suspended_reason: null, review_checklist: body.checklist, ...review }
        : body.status === 'suspended'
          ? { status: body.status, suspended_reason: body.reason, ...review }
          : { status: body.status };
    const { data, error } = await db.from('organizations').update(patch).eq('id', id).select('id').maybeSingle();
    if (error || !data) throw new HttpError(404, 'Organisation not found.');
    invalidateAuthCache();
    await auditSync(req, {
      actorId: req.auth!.userId, orgId: id, action: `org.${body.status}`, entityType: 'organization', entityId: id,
      metadata: { reason: body.reason, note: body.note, checklist: body.checklist },
    });
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

adminRouter.get('/verifications', async (_req, res, next) => {
  try {
    const { data, error } = await db
      .from('verification_requests')
      .select('id, reference_code, candidate_full_name, role_title, created_at, organizations(name), verification_checks(id, type, status, summary, source)')
      .order('created_at', { ascending: false })
      .limit(50);
    if (error) throw new HttpError(500, 'Could not load verifications.');
    res.json({ items: data ?? [] });
  } catch (e) {
    next(e);
  }
});

const checkUpdateSchema = z
  .object({
    status: z.enum(['pending', 'in_progress', 'verified', 'unable_to_verify', 'disputed', 'corrected']),
    summary: z.string().trim().max(500).optional(),
    source: z.string().trim().max(300).optional(),
  })
  .refine((v) => ['pending', 'in_progress'].includes(v.status) || (!!v.summary && !!v.source), {
    path: ['summary'],
    message: 'Add a result summary and the source checked.',
  });

// A human reviewer records the outcome of a check (e.g. identity, until a provider is integrated).
adminRouter.patch('/checks/:id', async (req, res, next) => {
  try {
    const id = z.string().uuid().parse(req.params.id);
    const body = checkUpdateSchema.parse(req.body);
    const { data, error } = await db
      .from('verification_checks')
      .update({
        status: body.status,
        summary: body.summary ?? null,
        source: body.source ?? null,
        reviewed_by: req.auth!.userId,
        checked_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select('id, request_id')
      .maybeSingle();
    if (error || !data) throw new HttpError(404, 'Check not found.');
    await auditSync(req, { actorId: req.auth!.userId, action: 'check.reviewed', entityType: 'verification_check', entityId: id, metadata: { status: body.status } });
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

adminRouter.get('/disputes', async (req, res, next) => {
  try {
    const status = z.enum(['open', 'under_review', 'resolved', 'rejected']).optional().parse(req.query.status);
    let q = db
      .from('disputes')
      .select('id, reference_code, requester_name, requester_contact, kind, message, status, resolution_note, created_at, request_id')
      .order('created_at', { ascending: false })
      .limit(100);
    if (status) q = q.eq('status', status);
    const { data, error } = await q;
    if (error) throw new HttpError(500, 'Could not load disputes.');
    res.json({ items: data ?? [] });
  } catch (e) {
    next(e);
  }
});

adminRouter.patch('/disputes/:id', async (req, res, next) => {
  try {
    const id = z.string().uuid().parse(req.params.id);
    const body = z
      .object({
        status: z.enum(['under_review', 'resolved', 'rejected']),
        resolution_note: z.string().trim().max(1000).optional(),
      })
      .parse(req.body);
    const done = body.status === 'resolved' || body.status === 'rejected';
    const { data, error } = await db
      .from('disputes')
      .update({
        status: body.status,
        resolution_note: body.resolution_note ?? null,
        resolved_by: done ? req.auth!.userId : null,
        resolved_at: done ? new Date().toISOString() : null,
      })
      .eq('id', id)
      .select('id')
      .maybeSingle();
    if (error || !data) throw new HttpError(404, 'Dispute not found.');
    await auditSync(req, { actorId: req.auth!.userId, action: `dispute.${body.status}`, entityType: 'dispute', entityId: id });
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});
