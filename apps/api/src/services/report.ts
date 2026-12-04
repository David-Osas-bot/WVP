import { db } from '../lib/supabase.js';
import { HttpError } from '../lib/errors.js';

const CHECK_LABELS: Record<string, string> = {
  identity: 'Identity',
  employment: 'Employment history',
  reference: 'References',
};

/**
 * Builds the confidential employer report. It states what was verified, what is still
 * uncertain, and what could not be checked — and never presents "no result" as "clean".
 */
export async function buildReport(requestId: string, orgId: string | null) {
  let q = db
    .from('verification_requests')
    .select(
      'id, reference_code, candidate_full_name, candidate_other_names, role_title, purpose, status, created_at, organizations(name)',
    )
    .eq('id', requestId);
  if (orgId) q = q.eq('org_id', orgId);
  const { data: request } = await q.maybeSingle();
  if (!request) throw new HttpError(404, 'Verification not found.');

  const [{ data: checks }, { data: refs }] = await Promise.all([
    db
      .from('verification_checks')
      .select('type, status, source, summary, checked_at')
      .eq('request_id', requestId),
    db
      .from('reference_requests')
      .select(
        'referee_company, status, employment_confirmed, confirmed_role, confirmed_start, confirmed_end, comments, responded_at, claimed_role',
      )
      .eq('request_id', requestId),
  ]);

  const checkList = (checks ?? []).map((c) => ({
    type: c.type as string,
    label: CHECK_LABELS[c.type as string] ?? c.type,
    status: c.status as string,
    source: c.source as string | null,
    summary: c.summary as string | null,
    checked_at: c.checked_at as string | null,
  }));

  const limitations: string[] = [
    'This report only reflects the sources listed below, on the dates shown.',
    'A check with no result means no matching record was found in those sources. It does not mean the person is trustworthy or has a clean history.',
    'No background check can predict a person’s future conduct.',
    'Do not reject a candidate solely because of this report. Review it, and give the candidate a chance to respond.',
  ];
  for (const c of checkList) {
    if (c.status === 'pending' || c.status === 'in_progress') {
      limitations.push(`${c.label} is still in progress.`);
    }
    if (c.status === 'unable_to_verify') {
      limitations.push(`${c.label} could not be verified from the sources available.`);
    }
    if (c.status === 'disputed') {
      limitations.push(`${c.label} is disputed and under review. Treat it as unconfirmed.`);
    }
  }

  const org = request.organizations as unknown as { name: string } | null;

  return {
    reference_code: request.reference_code as string,
    generated_at: new Date().toISOString(),
    prepared_for: org?.name ?? null,
    candidate: {
      full_name: request.candidate_full_name as string,
      other_names: request.candidate_other_names as string[],
      role_applied_for: request.role_title as string,
    },
    checks: checkList,
    sources_checked: checkList
      .filter((c) => c.source)
      .map((c) => ({ check: c.label, source: c.source, checked_at: c.checked_at })),
    employer_responses: (refs ?? [])
      .filter((r) => r.status === 'responded')
      .map((r) => ({
        company: r.referee_company as string,
        employment_confirmed: r.employment_confirmed as boolean | null,
        role: r.confirmed_role as string | null,
        start: r.confirmed_start as string | null,
        end: r.confirmed_end as string | null,
        // Free-text comment from the referee: shown, but labelled as their own unverified statement.
        comment: r.comments as string | null,
        comment_label: 'Statement by the referee. Not independently verified.',
        responded_at: r.responded_at as string | null,
      })),
    limitations,
    candidate_rights:
      'The candidate can ask to see, correct or dispute this information using their reference code at /individuals.',
  };
}
