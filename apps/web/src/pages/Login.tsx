import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { Alert, Button, Field, Input } from '../components/ui';

export default function Login() {
  const [params, setParams] = useSearchParams();
  const signup = params.get('mode') === 'signup';
  const { session } = useAuth();
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  if (session) return <Navigate to="/app" replace />;

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get('email'));
    const password = String(f.get('password'));
    setBusy(true);
    setError('');
    setNotice('');
    if (signup) {
      const { data, error: err } = await supabase.auth.signUp({ email, password });
      if (err) setError(err.message);
      else if (!data.session) setNotice('Check your email and follow the link to confirm your account, then sign in.');
      else nav('/app');
    } else {
      const { error: err } = await supabase.auth.signInWithPassword({ email, password });
      if (err) setError('That email and password do not match.');
      else nav('/app');
    }
    setBusy(false);
  }

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <h1 className="text-3xl font-extrabold tracking-tight text-navy">{signup ? 'Create your account' : 'Sign in'}</h1>
      <p className="mt-2 text-muted">
        {signup ? 'You will set up your organisation next.' : 'Welcome back.'}
      </p>
      <form onSubmit={submit} className="mt-6 space-y-5">
        {error && <Alert>{error}</Alert>}
        {notice && <Alert tone="success">{notice}</Alert>}
        <Field label="Email">
          <Input name="email" type="email" required autoComplete="email" />
        </Field>
        <Field label="Password" hint={signup ? 'At least 8 characters.' : undefined}>
          <Input name="password" type="password" required minLength={8} autoComplete={signup ? 'new-password' : 'current-password'} />
        </Field>
        <Button type="submit" disabled={busy} className="w-full">
          {busy ? 'Please wait…' : signup ? 'Create account' : 'Sign in'}
        </Button>
      </form>
      <p className="mt-6 text-sm text-muted">
        {signup ? 'Already have an account?' : 'New here?'}{' '}
        <button
          className="font-semibold text-navy underline decoration-gold decoration-2 underline-offset-4"
          onClick={() => setParams(signup ? {} : { mode: 'signup' })}
        >
          {signup ? 'Sign in' : 'Create an account'}
        </button>
      </p>
    </div>
  );
}
