import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, ApiError } from '../lib/api';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';
import { Alert, Button, Field, Input, Select } from '../components/ui';

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

export default function Onboarding() {
  const { refresh, me, session } = useAuth();
  const nav = useNavigate();
  const [type, setType] = useState('business');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fields, setFields] = useState<Record<string, string[]>>({});

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const file = fd.get('utility_bill') as File | null;
    fd.delete('utility_bill'); // the file itself goes to storage, not to the API
    const f = Object.fromEntries(fd.entries());

    setError('');
    setFields({});

    let utility_bill_path: string | undefined;
    if (type === 'household') {
      if (!file || file.size === 0) return setError('Please upload a recent utility bill.');
      if (!ALLOWED.includes(file.type)) return setError('The utility bill must be a JPG, PNG, WebP or PDF file.');
      if (file.size > MAX_BYTES) return setError('The utility bill must be 5 MB or smaller.');
      if (!session?.user.id) return setError('Your session has expired. Please sign in again.');
    }

    setBusy(true);
    try {
      if (type === 'household' && file) {
        const ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '');
        utility_bill_path = `${session!.user.id}/${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from('utility-bills')
          .upload(utility_bill_path, file, { contentType: file.type, upsert: false });
        if (upErr) throw new Error('Could not upload your utility bill. Please try again.');
      }

      await api('/api/orgs', { method: 'POST', body: { ...f, type, utility_bill_path } });
      await refresh();
      nav('/app');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        setFields(err.fields ?? {});
      } else if (err instanceof Error) {
        setError(err.message);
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
        {type === 'household' && (
          <Field
            label="Utility bill"
            hint="A recent bill (electricity, water or similar) showing your name and address. JPG, PNG or PDF, up to 5 MB. Only our verification team can see it."
            error={fields.utility_bill_path?.[0]}
          >
            <input
              name="utility_bill"
              type="file"
              required
              accept="image/jpeg,image/png,image/webp,application/pdf"
              className="block w-full rounded-lg border border-line bg-white p-3 text-sm file:mr-4 file:rounded-md file:border-0 file:bg-navy file:px-4 file:py-2 file:font-semibold file:text-white"
            />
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