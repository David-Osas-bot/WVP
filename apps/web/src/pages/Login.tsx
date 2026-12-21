import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import AuthShell, { Field, Msg, Submit } from '../components/AuthShell';

type Mode = 'signin' | 'signup' | 'forgot';
const COPY: Record<Mode, [string, string, string]> = {
  signin: ['Welcome back', 'Sign in to your StaffCheck account.', 'Sign in'],
  signup: ['Create your account', 'Start verifying with a few simple steps.', 'Create account'],
  forgot: ['Reset your password', 'Enter your email and we will send you a reset link.', 'Send reset link'],
};
const friendly = (m: string) =>
  /invalid login/i.test(m) ? 'That email and password do not match.'
    : /not confirmed/i.test(m) ? 'Confirm your email first. Check your inbox for the link, or resend it below.'
      : /rate limit|too many/i.test(m) ? 'Too many emails sent. Wait a few minutes and try again.' : m;

export default function Login() {
  const nav = useNavigate(), { session } = useAuth(), [params] = useSearchParams();
  const raw = params.get('mode'), mode: Mode = raw === 'signup' || raw === 'forgot' ? raw : 'signin';
  const [email, setEmail] = useState(''), [password, setPassword] = useState(''), [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false), [err, setErr] = useState(''), [sent, setSent] = useState<'verify' | 'reset' | null>(null), [resent, setResent] = useState(false);
  const linkErr = /error_code=/.test(window.location.hash) ? 'That link has expired or was already used. Request a new one below.' : '';
  const [title, subtitle, cta] = COPY[mode];
  useEffect(() => { if (session) nav('/app', { replace: true }); }, [session, nav]);
  useEffect(() => { setErr(''); setSent(null); setResent(false); }, [mode]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault(); setErr(''); setBusy(true);
    const em = email.trim();
    try {
      if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({ email: em, password });
        if (error) throw error;
        nav('/app', { replace: true });
      } else if (mode === 'signup') {
        if (password.length < 8) throw new Error('Use at least 8 characters for your password.');
        if (password !== confirm) throw new Error('The two passwords do not match.');
        const { data, error } = await supabase.auth.signUp({ email: em, password, options: { emailRedirectTo: `${window.location.origin}/login` } });
        if (error) throw error;
        if (data.session) nav('/app', { replace: true }); else setSent('verify');
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(em, { redirectTo: `${window.location.origin}/reset-password` });
        if (error) throw error;
        setSent('reset');
      }
    } catch (x) { setErr(friendly((x as Error).message)); } finally { setBusy(false); }
  }
  async function resend() {
    setBusy(true); setErr('');
    const { error } = await supabase.auth.resend({ type: 'signup', email: email.trim(), options: { emailRedirectTo: `${window.location.origin}/login` } });
    setBusy(false); error ? setErr(friendly(error.message)) : setResent(true);
  }

  if (sent) return (
    <AuthShell title="Check your email" subtitle={sent === 'verify' ? `We sent a confirmation link to ${email.trim()}.` : `If an account exists for ${email.trim()}, a reset link is on its way.`}>
      {err && <Msg kind="error">{err}</Msg>}{resent && <Msg kind="ok">A new link has been sent.</Msg>}
      <p className="text-sm leading-6 text-muted">{sent === 'verify' ? 'Open the link to confirm your email address, then sign in. Each link works once and expires, so use the newest message. Check your spam folder if you cannot find it.' : 'Open the link on this device and choose a new password. The link works once and expires.'}</p>
      <div className="mt-6 flex flex-wrap items-center gap-4 text-sm">
        {sent === 'verify' && <button className="font-semibold text-forest underline" disabled={busy} onClick={resend}>Resend the link</button>}
        <button className="text-muted underline" onClick={() => setSent(null)}>Use a different email</button>
        <Link className="font-semibold text-navy underline" to="/login">Back to sign in</Link>
      </div>
    </AuthShell>
  );

  return (
    <AuthShell title={title} subtitle={subtitle}>
      {params.get('reset') && <Msg kind="ok">Password updated. Sign in with your new password.</Msg>}
      {(err || linkErr) && <Msg kind="error">{err || linkErr}</Msg>}
      <form onSubmit={onSubmit} noValidate={false}>
        <Field label="Email" id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.ng" />
        {mode !== 'forgot' && <Field label="Password" id="password" type="password" required autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} value={password} onChange={(e) => setPassword(e.target.value)} hint={mode === 'signup' ? 'At least 8 characters.' : undefined} />}
        {mode === 'signup' && <Field label="Confirm password" id="confirm" type="password" required autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />}
        {mode === 'signin' && <p className="-mt-2 mb-5 text-right text-sm"><Link className="text-forest underline" to="/login?mode=forgot">Forgot password?</Link></p>}
        <Submit busy={busy}>{cta}</Submit>
      </form>
      <p className="mt-6 text-center text-sm text-muted">
        {mode === 'signin' ? <>New to StaffCheck? <Link className="font-semibold text-navy underline" to="/login?mode=signup">Create an account</Link></> : <>Already have an account? <Link className="font-semibold text-navy underline" to="/login">Sign in</Link></>}
      </p>
      {mode === 'signin' && /confirm your email/i.test(err) && <p className="mt-3 text-center"><button className="text-sm font-semibold text-forest underline" onClick={resend}>Resend confirmation email</button></p>}
    </AuthShell>
  );
}
