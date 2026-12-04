import { useState, type FormEvent } from 'react';
import { api, ApiError } from '../lib/api';
import { Alert, Button, Field, Input, Select, Textarea } from '../components/ui';

export default function Individuals() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fields, setFields] = useState<Record<string, string[]>>({});
  const [done, setDone] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError('');
    setFields({});
    try {
      await api('/api/public/disputes', {
        method: 'POST',
        auth: false,
        body: Object.fromEntries(f.entries()),
      });
      setDone(true);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        setFields(err.fields ?? {});
      } else setError('Something went wrong. Try again.');
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="mx-auto max-w-xl px-4 py-14">
        <h1 className="text-3xl font-extrabold text-navy">Request received</h1>
        <p className="mt-3 text-muted">
          A member of our team will review it and contact you using the details you gave. If the reference code was
          correct, we will tell you what we hold and what we can change.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-14">
      <h1 className="text-4xl font-extrabold tracking-tight text-navy">See, correct or dispute your information</h1>
      <p className="mt-3 text-muted">
        If an employer ran a check on you, they should have given you a reference code (it starts with WV-). Use it here
        to ask what we hold, or to tell us something is wrong.
      </p>
      <form onSubmit={submit} className="mt-8 space-y-5">
        {error && <Alert>{error}</Alert>}
        <Field label="Reference code" error={fields.reference_code?.[0]}>
          <Input name="reference_code" required placeholder="WV-XXXXXXXX" autoCapitalize="characters" />
        </Field>
        <Field label="What do you want to do?">
          <Select name="kind" defaultValue="access">
            <option value="access">See what information you hold about me</option>
            <option value="correction">Correct something that is wrong</option>
            <option value="dispute">Dispute a result</option>
          </Select>
        </Field>
        <Field label="Your full name" error={fields.requester_name?.[0]}>
          <Input name="requester_name" required autoComplete="name" />
        </Field>
        <Field label="Phone or email" hint="We will use this to reply to you." error={fields.requester_contact?.[0]}>
          <Input name="requester_contact" required autoComplete="email" />
        </Field>
        <Field label="Details" hint="Tell us what is wrong and, if you can, what the correct information is." error={fields.message?.[0]}>
          <Textarea name="message" required minLength={10} maxLength={2000} />
        </Field>
        <Button type="submit" disabled={busy}>{busy ? 'Sending…' : 'Send request'}</Button>
      </form>
    </div>
  );
}
