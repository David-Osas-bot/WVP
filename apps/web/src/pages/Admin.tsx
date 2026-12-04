import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api';
import type { CheckStatus } from '../lib/types';
import { Alert, Button, Input, Select, Spinner, StatusBadge, fmtDate } from '../components/ui';

interface Org { id: string; name: string; type: string; status: string; rc_number: string | null; contact_email: string; created_at: string }
interface Dispute { id: string; reference_code: string; requester_name: string; requester_contact: string; kind: string; message: string; status: string; created_at: string }
interface AdminVerification {
  id: string; reference_code: string; candidate_full_name: string; role_title: string; created_at: string;
  organizations: { name: string } | null;
  verification_checks: { id: string; type: string; status: CheckStatus; summary: string | null; source: string | null }[];
}

const STATUSES: CheckStatus[] = ['pending', 'in_progress', 'verified', 'unable_to_verify', 'disputed', 'corrected'];

function CheckEditor({ check, onSaved }: { check: AdminVerification['verification_checks'][number]; onSaved: () => void }) {
  const [status, setStatus] = useState<CheckStatus>(check.status);
  const [summary, setSummary] = useState(check.summary ?? '');
  const [source, setSource] = useState(check.source ?? '');
  const [busy, setBusy] = useState(false);
  return (
    <div className="rounded-md border border-line p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="font-semibold capitalize">{check.type}</p>
        <StatusBadge status={check.status} />
      </div>
      <div className="grid gap-2 sm:grid-cols-[10rem_1fr_1fr_auto]">
        <Select value={status} onChange={(e) => setStatus(e.target.value as CheckStatus)} aria-label="Status">
          {STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
        </Select>
        <Input value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="Result in plain language" aria-label="Summary" />
        <Input value={source} onChange={(e) => setSource(e.target.value)} placeholder="Source checked" aria-label="Source" />
        <Button
          variant="quiet"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try { await api(`/api/admin/checks/${check.id}`, { method: 'PATCH', body: { status, summary: summary || undefined, source: source || undefined } }); onSaved(); }
            finally { setBusy(false); }
          }}
        >
          Save
        </Button>
      </div>
    </div>
  );
}

export default function Admin() {
  const [orgs, setOrgs] = useState<Org[] | null>(null);
  const [disputes, setDisputes] = useState<Dispute[] | null>(null);
  const [vers, setVers] = useState<AdminVerification[] | null>(null);
  const [error, setError] = useState('');
  const [notes, setNotes] = useState<Record<string, string>>({});

  const load = useCallback(() => {
    Promise.all([
      api<{ items: Org[] }>('/api/admin/organizations?status=pending'),
      api<{ items: Dispute[] }>('/api/admin/disputes'),
      api<{ items: AdminVerification[] }>('/api/admin/verifications'),
    ])
      .then(([o, d, v]) => { setOrgs(o.items); setDisputes(d.items); setVers(v.items); })
      .catch((e: Error) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  const act = async (fn: () => Promise<unknown>) => {
    setError('');
    try { await fn(); load(); } catch (e) { setError((e as Error).message); }
  };

  if (error && !orgs) return <Alert>{error}</Alert>;
  if (!orgs || !disputes || !vers) return <Spinner />;

  return (
    <div className="space-y-12">
      <h1 className="text-3xl font-extrabold tracking-tight text-navy">Admin</h1>
      {error && <Alert>{error}</Alert>}

      <section>
        <h2 className="text-xl font-bold">Organisations waiting for approval</h2>
        {orgs.length === 0 ? <p className="mt-2 text-muted">Nothing waiting.</p> : (
          <ul className="mt-3 divide-y divide-line rounded-lg border border-line bg-white">
            {orgs.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div>
                  <p className="font-semibold">{o.name} <span className="font-normal text-muted">({o.type})</span></p>
                  <p className="text-sm text-muted">{o.rc_number ? `CAC ${o.rc_number} · ` : ''}{o.contact_email} · {fmtDate(o.created_at)}</p>
                </div>
                <div className="flex gap-2">
                  <Button onClick={() => act(() => api(`/api/admin/organizations/${o.id}/status`, { method: 'POST', body: { status: 'approved' } }))}>Approve</Button>
                  <Button variant="danger" onClick={() => act(() => api(`/api/admin/organizations/${o.id}/status`, { method: 'POST', body: { status: 'suspended' } }))}>Reject</Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="text-xl font-bold">Access, correction and dispute requests</h2>
        {disputes.length === 0 ? <p className="mt-2 text-muted">No requests.</p> : (
          <ul className="mt-3 space-y-3">
            {disputes.map((d) => (
              <li key={d.id} className="rounded-lg border border-line bg-white p-4">
                <p className="font-semibold">{d.kind} · <span className="tabular-nums">{d.reference_code}</span> · {d.status.replace('_', ' ')}</p>
                <p className="text-sm text-muted">{d.requester_name}, {d.requester_contact} · {fmtDate(d.created_at)}</p>
                <p className="mt-2 whitespace-pre-wrap text-[15px]">{d.message}</p>
                {(d.status === 'open' || d.status === 'under_review') && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Input className="min-w-60 flex-1" placeholder="Resolution note" value={notes[d.id] ?? ''} onChange={(e) => setNotes((n) => ({ ...n, [d.id]: e.target.value }))} aria-label="Resolution note" />
                    <Button variant="quiet" onClick={() => act(() => api(`/api/admin/disputes/${d.id}`, { method: 'PATCH', body: { status: 'under_review' } }))}>Mark under review</Button>
                    <Button onClick={() => act(() => api(`/api/admin/disputes/${d.id}`, { method: 'PATCH', body: { status: 'resolved', resolution_note: notes[d.id] || undefined } }))}>Resolve</Button>
                    <Button variant="quiet" onClick={() => act(() => api(`/api/admin/disputes/${d.id}`, { method: 'PATCH', body: { status: 'rejected', resolution_note: notes[d.id] || undefined } }))}>Reject</Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="text-xl font-bold">Recent verifications</h2>
        <p className="mt-1 text-sm text-muted">Record the outcome of identity checks here. A person must review any result before an employer sees it.</p>
        <div className="mt-3 space-y-4">
          {vers.map((v) => (
            <details key={v.id} className="rounded-lg border border-line bg-white">
              <summary className="cursor-pointer px-4 py-3 font-semibold">
                {v.candidate_full_name} <span className="font-normal text-muted">· {v.role_title} · {v.organizations?.name} · <span className="tabular-nums">{v.reference_code}</span></span>
              </summary>
              <div className="space-y-3 border-t border-line p-4">
                {v.verification_checks.map((c) => <CheckEditor key={c.id} check={c} onSaved={load} />)}
              </div>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
