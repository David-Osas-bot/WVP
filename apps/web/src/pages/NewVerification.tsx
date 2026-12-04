import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiError } from '../lib/api';
import { Alert, Button, Field, Input, Select } from '../components/ui';

interface Referee {
  referee_name: string;
  referee_company: string;
  referee_email: string;
  claimed_role: string;
  claimed_start: string;
  claimed_end: string;
}
const blankReferee = (): Referee => ({ referee_name: '', referee_company: '', referee_email: '', claimed_role: '', claimed_start: '', claimed_end: '' });

interface Created {
  id: string;
  reference_code: string;
  reference_links: { reference: { referee_name: string; referee_company: string }; link: string }[];
}

export default function NewVerification() {
  const [referees, setReferees] = useState<Referee[]>([blankReferee()]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fields, setFields] = useState<Record<string, string[]>>({});
  const [created, setCreated] = useState<Created | null>(null);

  const setRef = (i: number, k: keyof Referee, v: string) =>
    setReferees((rs) => rs.map((r, idx) => (idx === i ? { ...r, [k]: v } : r)));

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const otherNames = String(f.get('other_names') ?? '').split(',').map((s) => s.trim()).filter(Boolean);
    setBusy(true);
    setError('');
    setFields({});
    try {
      const res = await api<Created>('/api/verifications', {
        method: 'POST',
        body: {
          candidate_full_name: f.get('candidate_full_name'),
          candidate_other_names: otherNames,
          candidate_phone: f.get('candidate_phone') || undefined,
          candidate_email: f.get('candidate_email') || undefined,
          role_title: f.get('role_title'),
          purpose: f.get('purpose'),
          consent_basis: f.get('consent_basis'),
          notice_given: f.get('notice_given') === 'on',
          referees: referees.filter((r) => r.referee_name || r.referee_company),
        },
      });
      setCreated(res);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        setFields(err.fields ?? {});
      }
    } finally {
      setBusy(false);
    }
  }

  if (created) {
    return (
      <div className="mx-auto max-w-2xl">
        <h1 className="text-3xl font-extrabold tracking-tight text-navy">Verification started</h1>
        <p className="mt-2 text-muted">
          Give the candidate their reference code so they can see, correct or dispute their information:{' '}
          <strong className="tabular-nums text-ink">{created.reference_code}</strong>
        </p>
        {created.reference_links.length > 0 && (
          <div className="mt-6">
            <h2 className="font-bold">Send these links to your referees</h2>
            <div className="mt-2"><Alert tone="info">Each link is shown only once. Copy it now, or issue a new one later from the verification page.</Alert></div>
            <ul className="mt-4 space-y-3">
              {created.reference_links.map((l) => (
                <li key={l.link} className="rounded-lg border border-line bg-white p-4">
                  <p className="font-semibold">{l.reference.referee_name}, {l.reference.referee_company}</p>
                  <div className="mt-2 flex gap-2">
                    <Input readOnly value={l.link} onFocus={(e) => e.currentTarget.select()} aria-label={`Link for ${l.reference.referee_name}`} />
                    <Button variant="quiet" onClick={() => navigator.clipboard.writeText(l.link)}>Copy</Button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="mt-8"><Link to={`/app/verifications/${created.id}`}><Button>Open verification</Button></Link></div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-3xl font-extrabold tracking-tight text-navy">New verification</h1>
      <p className="mt-2 text-muted">Only ask for what you need to make a hiring decision.</p>

      <form onSubmit={submit} className="mt-6 space-y-8">
        {error && <Alert>{error}</Alert>}

        <fieldset className="space-y-5">
          <legend className="mb-2 text-lg font-bold">Candidate</legend>
          <Field label="Full name" error={fields.candidate_full_name?.[0]}><Input name="candidate_full_name" required /></Field>
          <Field label="Other names they have used (optional)" hint="Separate with commas."><Input name="other_names" /></Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Phone (optional)"><Input name="candidate_phone" type="tel" /></Field>
            <Field label="Email (optional)" error={fields.candidate_email?.[0]}><Input name="candidate_email" type="email" /></Field>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Role they are applying for" error={fields.role_title?.[0]}><Input name="role_title" required /></Field>
            <Field label="Type of work">
              <Select name="purpose" defaultValue="domestic_staff">
                <option value="domestic_staff">Domestic staff</option>
                <option value="hospitality">Hospitality</option>
                <option value="retail">Retail</option>
                <option value="logistics">Logistics</option>
                <option value="security">Security</option>
                <option value="corporate">Corporate</option>
                <option value="other">Other</option>
              </Select>
            </Field>
          </div>
        </fieldset>

        <fieldset className="space-y-4">
          <legend className="mb-2 text-lg font-bold">Notice and consent</legend>
          <Field label="Lawful basis for this check">
            <Select name="consent_basis" defaultValue="candidate_consent">
              <option value="candidate_consent">The candidate has agreed to this check</option>
              <option value="other_lawful_basis">Another lawful basis applies</option>
            </Select>
          </Field>
          <label className="flex items-start gap-3">
            <input type="checkbox" name="notice_given" required className="mt-1 h-5 w-5 accent-navy" />
            <span className="text-[15px]">
              I confirm the candidate has been told that this check is being done, what it covers, and how to see or
              correct their information.
            </span>
          </label>
          {fields.notice_given && <p className="text-sm text-alert" role="alert">{fields.notice_given[0]}</p>}
        </fieldset>

        <fieldset className="space-y-5">
          <legend className="mb-1 text-lg font-bold">Previous employers</legend>
          <p className="text-sm text-muted">We ask each one to confirm the candidate’s role and dates. You get a private link to send them.</p>
          {referees.map((r, i) => (
            <div key={i} className="space-y-4 rounded-lg border border-line bg-white p-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Contact name"><Input value={r.referee_name} onChange={(e) => setRef(i, 'referee_name', e.target.value)} /></Field>
                <Field label="Company"><Input value={r.referee_company} onChange={(e) => setRef(i, 'referee_company', e.target.value)} /></Field>
                <Field label="Their email (optional)"><Input type="email" value={r.referee_email} onChange={(e) => setRef(i, 'referee_email', e.target.value)} /></Field>
                <Field label="Role the candidate says they held"><Input value={r.claimed_role} onChange={(e) => setRef(i, 'claimed_role', e.target.value)} /></Field>
                <Field label="From"><Input type="date" value={r.claimed_start} onChange={(e) => setRef(i, 'claimed_start', e.target.value)} /></Field>
                <Field label="To"><Input type="date" value={r.claimed_end} onChange={(e) => setRef(i, 'claimed_end', e.target.value)} /></Field>
              </div>
              {referees.length > 1 && (
                <button type="button" className="text-sm font-semibold text-alert underline" onClick={() => setReferees((rs) => rs.filter((_, idx) => idx !== i))}>
                  Remove this employer
                </button>
              )}
            </div>
          ))}
          {referees.length < 5 && (
            <Button type="button" variant="quiet" onClick={() => setReferees((rs) => [...rs, blankReferee()])}>Add another employer</Button>
          )}
        </fieldset>

        <Button type="submit" disabled={busy} className="px-6">{busy ? 'Starting…' : 'Start verification'}</Button>
      </form>
    </div>
  );
}
