import type { Request } from 'express';
import { db } from './supabase.js';
import { logger } from './logger.js';

export interface AuditEntry {
  actorId?: string | null;
  orgId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
}

function toRow(req: Request | null, e: AuditEntry) {
  return {
    actor_id: e.actorId ?? null,
    org_id: e.orgId ?? null,
    action: e.action,
    entity_type: e.entityType,
    entity_id: e.entityId ?? null,
    metadata: e.metadata ?? {},
    ip: req?.ip ?? null,
  };
}

/** Insert with a few retries. If it still fails the full record is written to the error log, so it can be replayed. */
async function writeWithRetry(row: ReturnType<typeof toRow>): Promise<void> {
  const delays = [0, 250, 750];
  for (const wait of delays) {
    if (wait) await new Promise((r) => setTimeout(r, wait));
    const { error } = await db.from('audit_logs').insert(row);
    if (!error) return;
    if (wait === delays[delays.length - 1]) logger.error({ auditRecord: row, err: error.message }, 'audit write failed');
  }
}

/**
 * Records an audit entry WITHOUT making the request wait for the database.
 * Use for high-volume events (views, searches). Safe to `await`: it resolves immediately.
 */
export function audit(req: Request | null, entry: AuditEntry): Promise<void> {
  void writeWithRetry(toRow(req, entry)).catch((err) => logger.error({ err: String(err) }, 'audit crashed'));
  return Promise.resolve();
}

/** Waits until the entry is stored. Use for staff actions where the record must exist before replying. */
export async function auditSync(req: Request | null, entry: AuditEntry): Promise<void> {
  await writeWithRetry(toRow(req, entry));
}
