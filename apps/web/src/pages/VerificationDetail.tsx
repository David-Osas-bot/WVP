import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import type { CheckStatus, Report } from '../lib/types';
import { Alert, Button, Input, Spinner, StatusBadge, fmtDate } from '../components/ui';
import { ReportView } from '../components/ReportView';

interface Detail {
  verification: {
    id: string; reference_code: string; candidate_full_name: string; candidate_other_names: string[];
    candidate_phone: string | null; candidate_email: string | null; role_title: string; purpose: string;
    consent_basis: string; notice_given_at: string; created_at: string;
  };
  checks: { id: string; type: string; status: CheckStatus; summary: string | null; source: string | null }[];
  references: { id: string; referee_name: string; referee_company: string; status: string; expires_at: string; responded_at: string | null }[];
}

const CHECK_LABEL: Record<string, string> = { identity: 'Identity', employment: 'Employment history', reference: 'References' };

export default function VerificationDetail() {
  const { id = '' } = useParams();
  const [data, setData] = useState<Detail | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState('');
  const [newLink, setNewLink] = useState<{ refId: string; link: string } | null>(null);

  const load = useCallback(() => {
    api<Detail>(`/api/verifications/${id}`).then(setData).catch((e: Error) => setError(e.message));
  }, [id]);
  useEffect(load, [load]);

  async function openReport() {
    setError('');
    try {
      setReport((await api<{ report: Report }>(`/api/verifications/${id}/report`)).report);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function reissue(refId: string) {
    setError('');
    try {
      const r = await api<{ link: string }>(`/api/verifications/${id}/references/${refId}/new-link`, { method: 'POST' });
      setNewLink({ refId, link: r.link });
      load();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  if (!data) return error ? <Alert>{error}</Alert> : <Spinner />;
  const v = data.verification;

  return (
    <div className="space-y-8">
      <div>
        <Link to="/app" className="text-sm font-semibold text-navy underline underline-offset-4">Back to verifications</Link>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-navy">{v.candidate_full_name}</h1>
        <p className="text-muted">
          {v.role_title} · Started {fmtDate(v.created_at)} · Reference code <span className="tabular-nums">{v.reference_code}</span>
        </p>
      </div>

      {error && <Alert>{error}</Alert>}

      <section>
        <h2 className="text-xl font-bold">Checks</h2>
        <ul className="mt-3 divide-y divide-line rounded-lg border border-line bg-white">
          {data.checks.map((c) => (
            <li key={c.id} className="flex flex-wrap items-start justify-between gap-3 px-4 py-3">
              <div>
                <p className="font-semibold">{CHECK_LABEL[c.type] ?? c.type}</p>
                <p className="text-sm text-muted">{c.summary ?? 'Not started.'}</p>
              </div>
              <StatusBadge status={c.status} />
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="text-xl font-bold">Previous employers</h2>
        {data.references.length === 0 ? (
          <p className="mt-2 text-muted">No employers have been asked to confirm yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line rounded-lg border border-line bg-white">
            {data.references.map((r) => (
              <li key={r.id} className="px-4 py-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold">{r.referee_company}</p>
                    <p className="text-sm text-muted">
                      {r.referee_name} ·{' '}
                      {r.status === 'responded' ? `Responded ${fmtDate(r.responded_at)}` : `Link expires ${fmtDate(r.expires_at)}`}
                    </p>
                  </div>
                  {r.status !== 'responded' && (
                    <Button variant="quiet" onClick={() => reissue(r.id)}>Get a new link</Button>
                  )}
                </div>
                {newLink?.refId === r.id && (
                  <div className="mt-3 flex gap-2">
                    <Input readOnly value={newLink.link} onFocus={(e) => e.currentTarget.select()} aria-label="New link" />
                    <Button variant="quiet" onClick={() => navigator.clipboard.writeText(newLink.link)}>Copy</Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold">Report</h2>
          <div className="flex gap-2">
            <Button onClick={openReport}>{report ? 'Refresh report' : 'View report'}</Button>
            {report && <Button variant="quiet" onClick={() => window.print()}>Print</Button>}
          </div>
        </div>
        {report ? (
          <div className="mt-4"><ReportView report={report} /></div>
        ) : (
          <p className="mt-2 text-muted">The report shows what was verified, what is uncertain, and what could not be checked. Each time you open it is recorded in the audit log.</p>
        )}
      </section>
    </div>
  );
}
