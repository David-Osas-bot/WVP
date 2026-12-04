import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import type { CheckStatus, VerificationListItem } from '../lib/types';
import { Alert, Button, Spinner, StatusBadge, fmtDate } from '../components/ui';

function overall(checks: { status: CheckStatus }[]): CheckStatus {
  if (checks.some((c) => c.status === 'disputed')) return 'disputed';
  if (checks.length && checks.every((c) => c.status === 'verified' || c.status === 'corrected')) return 'verified';
  if (checks.some((c) => c.status === 'in_progress' || c.status === 'verified')) return 'in_progress';
  if (checks.some((c) => c.status === 'unable_to_verify')) return 'unable_to_verify';
  return 'pending';
}

export default function Dashboard() {
  const { me } = useAuth();
  const [items, setItems] = useState<VerificationListItem[] | null>(null);
  const [error, setError] = useState('');
  const approved = me?.org?.status === 'approved';

  useEffect(() => {
    if (!approved) return setItems([]);
    api<{ items: VerificationListItem[] }>('/api/verifications')
      .then((r) => setItems(r.items))
      .catch((e: Error) => setError(e.message));
  }, [approved]);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold tracking-tight text-navy">Verifications</h1>
        {approved && <Link to="/app/new"><Button variant="gold">New check</Button></Link>}
      </div>

      {me?.org?.status === 'pending' && (
        <div className="mt-6"><Alert tone="info">
          <strong>{me.org.name}</strong> is awaiting verification by our team. You can run checks as soon as it is approved.
        </Alert></div>
      )}
      {me?.org?.status === 'suspended' && (
        <div className="mt-6"><Alert>This organisation is suspended. Contact support to find out why.</Alert></div>
      )}
      {error && <div className="mt-6"><Alert>{error}</Alert></div>}

      {items === null ? (
        <Spinner />
      ) : items.length === 0 ? (
        approved && (
          <div className="mt-10 rounded-lg border border-dashed border-line bg-white p-10 text-center">
            <p className="text-lg font-semibold">No checks yet</p>
            <p className="mt-1 text-muted">Start your first verification to see a report here.</p>
            <Link to="/app/new" className="mt-4 inline-block"><Button>Start a verification</Button></Link>
          </div>
        )
      ) : (
        <div className="mt-6 overflow-x-auto rounded-lg border border-line bg-white">
          <table className="w-full min-w-[640px] text-left text-[15px]">
            <thead className="border-b border-line bg-paper text-sm text-muted">
              <tr>
                <th className="px-4 py-3 font-semibold">Candidate</th>
                <th className="px-4 py-3 font-semibold">Role</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Started</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {items.map((v) => (
                <tr key={v.id} className="hover:bg-paper">
                  <td className="px-4 py-3">
                    <Link to={`/app/verifications/${v.id}`} className="font-semibold text-navy underline decoration-gold decoration-2 underline-offset-4">
                      {v.candidate_full_name}
                    </Link>
                    <div className="text-sm text-muted tabular-nums">{v.reference_code}</div>
                  </td>
                  <td className="px-4 py-3">{v.role_title}</td>
                  <td className="px-4 py-3"><StatusBadge status={overall(v.verification_checks)} /></td>
                  <td className="px-4 py-3 text-muted">{fmtDate(v.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
