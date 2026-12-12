import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import AuthShell, { Field, Msg, Submit } from '../components/AuthShell';

export default function ResetPassword() {
  const nav = useNavigate();
  const [ready, setReady] = useState(false), [waited, setWaited] = useState(false);
  const [password, setPassword] = useState(''), [confirm, setConfirm] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((ev) => { if (ev === 'PASSWORD_RECOVERY') setReady(true); });
    supabase.auth.getSession().then(({ data }) => { if (data.session) setReady(true); });
    const t = setTimeout(() => setWaited(true), 4000);
    return () => { sub.subscription.unsubscribe(); clearTimeout(t); };
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault(); setErr('');
    if (password.length < 8) return setErr('Use at least 8 characters.');
    if (password !== confirm) return setErr('The two passwords do not match.');
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    if (error) { setBusy(false); return setErr(error.message); }
    await supabase.auth.signOut();
    nav('/login?reset=1', { replace: true });
  }

  if (!ready) return (
    <AuthShell title={waited ? 'This link is not valid' : 'Checking your link...'} subtitle={waited ? 'It may have expired or already been used.' : undefined}>
      {waited && <Link className="font-semibold text-navy underline" to="/login?mode=forgot">Request a new reset link</Link>}
    </AuthShell>
  );
  return (
    <AuthShell title="Set a new password" subtitle="Choose a password you have not used before.">
      {err && <Msg kind="error">{err}</Msg>}
      <form onSubmit={onSubmit}>
        <Field label="New password" id="pw" type="password" required autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} hint="At least 8 characters." />
        <Field label="Confirm password" id="pw2" type="password" required autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        <Submit busy={busy}>Update password</Submit>
      </form>
    </AuthShell>
  );
}
