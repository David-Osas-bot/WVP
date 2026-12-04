import { Router } from 'express';
import { z } from 'zod';
import { db } from '../lib/supabase.js';
import { audit } from '../lib/audit.js';
import { HttpError } from '../lib/errors.js';
import { logger } from '../lib/logger.js';
import { invalidateAuthCache, requireUser } from '../middleware/auth.js';

export const orgsRouter = Router();
orgsRouter.use(requireUser);

orgsRouter.get('/me', (req, res) => {
  const a = req.auth!;
  res.json({
    user: { id: a.userId, email: a.email },
    isAdmin: a.isAdmin,
    role: a.orgRole,
    org: a.org,
  });
});

const createOrgSchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    type: z.enum(['business', 'household', 'agency']),
    rc_number: z.string().trim().max(30).optional(),
    contact_email: z.string().trim().email(),
    contact_phone: z.string().trim().max(30).optional(),
  })
  .refine((v) => v.type === 'household' || !!v.rc_number, {
    path: ['rc_number'],
    message: 'Enter your CAC registration number.',
  });

orgsRouter.post('/orgs', async (req, res, next) => {
  try {
    const a = req.auth!;
    if (a.orgId) throw new HttpError(409, 'You already belong to an organisation.');
    const body = createOrgSchema.parse(req.body);

    const { data: org, error } = await db
      .from('organizations')
      .insert({
        name: body.name,
        type: body.type,
        rc_number: body.rc_number || null,
        contact_email: body.contact_email,
        contact_phone: body.contact_phone || null,
        created_by: a.userId,
      })
      .select('id, name, type, status')
      .single();
    if (error || !org) {
      logger.error({ err: error }, 'create org failed');
      throw new HttpError(500, 'Could not create the organisation.');
    }

    const { error: memErr } = await db
      .from('org_members')
      .insert({ org_id: org.id, user_id: a.userId, role: 'owner' });
    if (memErr) {
      logger.error({ err: memErr }, 'add org member failed');
      await db.from('organizations').delete().eq('id', org.id);
      throw new HttpError(500, 'Could not create the organisation.');
    }

    invalidateAuthCache(a.userId);
    await audit(req, { actorId: a.userId, orgId: org.id, action: 'org.created', entityType: 'organization', entityId: org.id });
    res.status(201).json({ org });
  } catch (e) {
    next(e);
  }
});
