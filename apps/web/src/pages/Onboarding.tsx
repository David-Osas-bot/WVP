import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, ApiError } from '../lib/api';
import { useAuth } from '../lib/auth';
import { Alert, Button, Field, Input, Select } from '../components/ui';

export default function Onboarding() {
  const { refresh, me } = useAuth();
  const nav = useNavigate();
  const [type, setType] = useState('business');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fields, setFields] = useState<Record<string, string[]>>({});

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget).entries());
    setBusy(true);
    setError('');
    setFields({});
    try {
      await api('/api/orgs', { method: 'POST', body: { ...f, type } });
      await refresh();
      nav('/app');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        setFields(err.fields ?? {});
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-3xl font-extrabold tracking-tight text-navy">Set up your organisation</h1>
      <p className="mt-2 text-muted">
        Our team verifies every organisation before it can run checks. This protects the people being checked.
      </p>
      <form onSubmit={submit} className="mt-6 space-y-5">
        {error && <Alert>{error}</Alert>}
        <Field label="I am hiring as a">
          <Select value={type} onChange={(e) => setType(e.target.value)}>
            <option value="business">Business</option>
            <option value="household">Household</option>
            <option value="agency">Recruitment agency</option>
          </Select>
        </Field>
        <Field label={type === 'household' ? 'Your name' : 'Organisation name'} error={fields.name?.[0]}>
          <Input name="name" required />
        </Field>
        {type !== 'household' && (
          <Field label="CAC registration number" hint="For example RC 1234567." error={fields.rc_number?.[0]}>
            <Input name="rc_number" required />
          </Field>
        )}
        <Field label="Contact email" error={fields.contact_email?.[0]}>
          <Input name="contact_email" type="email" required defaultValue={me?.user.email ?? ''} />
        </Field>
        <Field label="Contact phone (optional)">
          <Input name="contact_phone" type="tel" />
        </Field>
        <Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Submit for verification'}</Button>
      </form>
    </div>
  );
}
