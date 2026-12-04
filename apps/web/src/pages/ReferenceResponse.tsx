import { useEffect, useState, type FormEvent } from 'react';
import { useParams } from 'react-router-dom';
import { api, ApiError } from '../lib/api';
import { Alert, Button, Field, Input, Spinner, Textarea, fmtDate } from '../components/ui';
import { Logo } from '../components/Layout';

interface Info {
  status: 'pending' | 'responded' | 'expired';
  candidate_name: string;
  requested_by: string | null;
  company: string;
  claimed_role: string | null;
  claimed_start: string | null;
  claimed_end: string | null;
}

export default function ReferenceResponse() {
  const { token = '' } = useParams();
  const [info, setInfo] = useState<Info | null>(null);
  const [error, setError] = useState('');
  const [fatal, setFatal] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmed, setConfirmed] = useState<'yes' | 'no' | ''>('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    api<Info>(`/api/public/references/${token}`, { auth: false })
      .then(setInfo)
      .catch((e: Error) => setFatal(e.message));
  }, [token]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!confirmed) return setError('Choose whether you can confirm this employment.');
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError('');
    try {
      await api(`/api/public/references/${token}`, {
        method: 'POST',
        auth: false,
        body: {
          employment_confirmed: confirmed === 'yes',
          confirmed_role: f.get('confirmed_role') || undefined,
          confirmed_start: f.get('confirmed_start') || undefined,
          confirmed_end: f.get('confirmed_end') || undefined,
          comments: f.get('comments') || undefined,
        },
      });
      setDone(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-paper">
      <header className="border-b border-line bg-white"><div className="mx-auto max-w-xl px-4 py-3"><Logo /></div></header>
      <main className="mx-auto max-w-xl px-4 py-10">
        {fatal ? (
          <Alert>{fatal}</Alert>
        ) : !info ? (
          <Spinner />
        ) : done ? (
          <>
            <h1 className="text-3xl font-extrabold text-navy">Thank you</h1>
            <p className="mt-3 text-muted">Your response has been recorded. You can close this page.</p>
          </>
        ) : info.status !== 'pending' ? (
          <Alert tone="info">
            {info.status === 'responded' ? 'This request has already been answered.' : 'This link has expired. Ask the employer to send you a new one.'}
          </Alert>
        ) : (
          <>
            <h1 className="text-3xl font-extrabold tracking-tight text-navy">Confirm employment</h1>
            <p className="mt-3 text-muted">
              {info.requested_by ?? 'An employer'} is hiring <strong className="text-ink">{info.candidate_name}</strong> and
              asked us to check their time at <strong className="text-ink">{info.company}</strong>.
              {info.claimed_role && <> They said they worked as <strong className="text-ink">{info.claimed_role}</strong>
              {(info.claimed_start || info.claimed_end) && <> ({info.claimed_start ? fmtDate(info.claimed_start) : '?'} to {info.claimed_end ? fmtDate(info.claimed_end) : '?'})</>}.</>}
            </p>
            <Alert tone="info">Please answer only what you know first-hand. The candidate can ask to see and correct this information.</Alert>
            <form onSubmit={submit} className="mt-6 space-y-5">
              {error && <Alert>{error}</Alert>}
              <fieldset>
                <legend className="mb-2 text-sm font-semibold">Can you confirm this person worked for {info.company}?</legend>
                <div className="flex gap-3">
                  <Button type="button" variant={confirmed === 'yes' ? 'primary' : 'quiet'} aria-pressed={confirmed === 'yes'} onClick={() => setConfirmed('yes')}>Yes, I can confirm</Button>
                  <Button type="button" variant={confirmed === 'no' ? 'primary' : 'quiet'} aria-pressed={confirmed === 'no'} onClick={() => setConfirmed('no')}>No, I can’t confirm</Button>
                </div>
              </fieldset>
              {confirmed === 'yes' && (
                <>
                  <Field label="Role they held"><Input name="confirmed_role" defaultValue={info.claimed_role ?? ''} /></Field>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field label="Start date"><Input name="confirmed_start" type="date" defaultValue={info.claimed_start ?? ''} /></Field>
                    <Field label="End date"><Input name="confirmed_end" type="date" defaultValue={info.claimed_end ?? ''} /></Field>
                  </div>
                </>
              )}
              <Field label="Comments (optional)" hint="Stick to facts you can support, such as duties or attendance. Do not include accusations or opinions about character.">
                <Textarea name="comments" maxLength={1000} />
              </Field>
              <Button type="submit" disabled={busy}>{busy ? 'Sending…' : 'Send response'}</Button>
            </form>
          </>
        )}
      </main>
    </div>
  );
}
