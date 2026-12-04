import { config } from '../config.js';
import { db } from '../lib/supabase.js';
import { newToken } from '../lib/tokens.js';
import { HttpError } from '../lib/errors.js';

export interface RefereeInput {
  referee_name: string;
  referee_company: string;
  referee_email?: string | undefined;
  claimed_role?: string | undefined;
  claimed_start?: string | undefined;
  claimed_end?: string | undefined;
}

export function referenceLink(token: string): string {
  return `${config.APP_URL.replace(/\/$/, '')}/reference/${token}`;
}

/** Creates a reference request and returns the one-time link (only the hash is stored). */
export async function createReference(requestId: string, input: RefereeInput) {
  const { token, hash } = newToken();
  const { data, error } = await db
    .from('reference_requests')
    .insert({
      request_id: requestId,
      referee_name: input.referee_name,
      referee_company: input.referee_company,
      referee_email: input.referee_email || null,
      claimed_role: input.claimed_role || null,
      claimed_start: input.claimed_start || null,
      claimed_end: input.claimed_end || null,
      token_hash: hash,
    })
    .select('id, referee_name, referee_company, status, expires_at')
    .single();
  if (error || !data) throw new HttpError(500, 'Could not create the reference request.');

  // Reference and employment checks are now underway.
  await db
    .from('verification_checks')
    .update({ status: 'in_progress' })
    .eq('request_id', requestId)
    .in('type', ['employment', 'reference'])
    .eq('status', 'pending');

  return { reference: data, link: referenceLink(token) };
}

/**
 * Re-derives the employment + reference check outcomes from referee responses.
 * A referee NOT confirming employment is recorded as "unable to verify", never as an adverse finding.
 * Checks a reviewer has marked disputed/corrected are left alone.
 */
export async function recomputeFromReferences(requestId: string): Promise<void> {
  const { data: refs } = await db
    .from('reference_requests')
    .select('referee_company, status, employment_confirmed')
    .eq('request_id', requestId);
  if (!refs || refs.length === 0) return;

  const responded = refs.filter((r) => r.status === 'responded');
  const confirmed = responded.filter((r) => r.employment_confirmed === true);
  const allIn = responded.length === refs.length;
  const now = new Date().toISOString();

  const employmentStatus = confirmed.length > 0 ? 'verified' : allIn ? 'unable_to_verify' : 'in_progress';
  const employmentSummary =
    confirmed.length > 0
      ? `Employment confirmed directly by ${confirmed.map((r) => r.referee_company).join(', ')}.`
      : allIn
        ? 'The employers contacted did not confirm this employment.'
        : 'Waiting for previous employers to respond.';

  const referenceStatus = responded.length > 0 ? 'verified' : 'in_progress';
  const referenceSummary =
    responded.length > 0
      ? `${responded.length} of ${refs.length} referee${refs.length === 1 ? '' : 's'} responded.`
      : 'Waiting for referees to respond.';

  const protectedStates = ['disputed', 'corrected'];
  for (const [type, status, summary] of [
    ['employment', employmentStatus, employmentSummary],
    ['reference', referenceStatus, referenceSummary],
  ] as const) {
    await db
      .from('verification_checks')
      .update({
        status,
        summary,
        source: 'Direct response from previous employer(s)',
        checked_at: status === 'in_progress' ? null : now,
      })
      .eq('request_id', requestId)
      .eq('type', type)
      .not('status', 'in', `(${protectedStates.join(',')})`);
  }
}
