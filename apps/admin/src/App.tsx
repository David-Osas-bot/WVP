import { useEffect, useState } from 'react';
import { NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, sb } from './lib/api';
import { E } from './lib/endpoints';

const NAV = [['/', 'Overview'], ['/organisations', 'Organisations'], ['/verifications', 'Verifications'], ['/disputes', 'Disputes'], ['/audit', 'Audit log']];
const CHECK_STATUSES = ['pending', 'in_progress', 'verified', 'unable_to_verify', 'disputed', 'corrected'];
const label = (s: string) => String(s ?? '').replace(/_/g, ' ');
const date = (v?: string) => (v ? new Date(v).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '-');
const Badge = ({ s }: { s: string }) => <span className={`badge ${s}`}>{label(s)}</span>;
const useItems = (path: string) => { const q = useQuery({ queryKey: [path], queryFn: () => api<{ items: any[] }>(path) }); return { ...q, items: q.data?.items ?? [] }; };
const useSave = () => {
  const qc = useQueryClient();
  return useMutation({ mutationFn: ({ path, method, body }: { path: string; method: string; body: unknown }) => api(path, method, body), onSuccess: () => qc.invalidateQueries(), onError: (e: Error) => alert(e.message) });
};
function State({ q, empty }: { q: ReturnType<typeof useItems>; empty: string }) {
  if (q.isLoading) return <p className="muted">Loading...</p>;
  if (q.error) return <div className="err">{(q.error as Error).message} <button className="link" onClick={() => q.refetch()}>Retry</button></div>;
  return q.items.length ? null : <p className="muted">{empty}</p>;
}

function Login() {
  const [email, setEmail] = useState(''), [password, setPassword] = useState(''), [err, setErr] = useState('');
  return (
    <form className="login" onSubmit={async (e) => { e.preventDefault(); const { error } = await sb.auth.signInWithPassword({ email, password }); if (error) setErr(error.message); }}>
      <h1>StaffCheck Admin</h1><p className="muted">Staff sign in</p>
      {err && <div className="err">{err}</div>}
      <label>Email<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      <label>Password<input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
      <button className="btn">Sign in</button>
    </form>
  );
}

function Overview() {
  const orgs = useItems(E.orgs('pending')), vers = useItems(E.verifications), disputes = useItems(E.disputes('open'));
  const review = vers.items.filter((v) => v.verification_checks?.some((c: any) => ['pending', 'in_progress'].includes(c.status))).length;
  const cards: [string, any, number, string][] = [['Pending organisations', orgs, orgs.items.length, '/organisations'], ['Verifications to review', vers, review, '/verifications'], ['Open disputes', disputes, disputes.items.length, '/disputes']];
  return (<><h1>Overview</h1><p className="muted">What needs your attention today.</p>
    <div className="cards">{cards.map(([l, q, n, to]) => <NavLink className="card" to={to} key={l}><span>{l}</span><b>{q.isLoading ? '...' : q.error ? '!' : n}</b></NavLink>)}</div></>);
}

function OrgPanel({ o, onClose }: { o: any; onClose: () => void }) {
  const hh = o.type === 'household';
  const items: [string, string][] = [
    ['registration_checked', hh ? 'Head of household identity confirmed' : 'CAC number found on the register and the company is active'],
    ['details_match', hh ? 'Name and address look genuine' : 'Registered name and type match what was submitted'],
    ['contact_confirmed', 'Contact email and phone confirmed as reachable'],
  ];
  const [c, setC] = useState<Record<string, boolean>>({}), [note, setNote] = useState(''), save = useSave();
  const done = items.every(([k]) => c[k]);
  const send = (status: string, body: object) => save.mutate({ path: E.orgStatus(o.id), method: 'POST', body: { status, ...body } }, { onSuccess: onClose });
  return (
    <div className="drawer" role="dialog" aria-label="Review organisation">
      <div className="row"><h2>{o.name}</h2><button className="link" onClick={onClose}>Close</button></div>
      <dl>
        <dt>Type</dt><dd className="cap">{o.type}</dd>
        <dt>CAC number</dt><dd>{o.rc_number ?? 'Not applicable'}{o.rc_number && <> <button className="link" onClick={() => navigator.clipboard.writeText(o.rc_number)}>Copy</button> <a href="https://search.cac.gov.ng/home" target="_blank" rel="noreferrer">Open CAC search</a></>}</dd>
        <dt>Email</dt><dd>{o.contact_email}</dd><dt>Phone</dt><dd>{o.contact_phone ?? '-'}</dd>
        <dt>Submitted</dt><dd>{date(o.created_at)}</dd><dt>Status</dt><dd><Badge s={o.status} /></dd>
        {o.suspended_reason && <><dt>Last reason</dt><dd>{o.suspended_reason}</dd></>}
        {o.reviewed_at && <><dt>Last review</dt><dd>{date(o.reviewed_at)}{o.review_note ? `: ${o.review_note}` : ''}</dd></>}
      </dl>
      {o.status !== 'approved' && <fieldset><legend>Before approving, confirm</legend>{items.map(([k, t]) => <label className="inl" key={k}><input type="checkbox" checked={!!c[k]} onChange={(e) => setC({ ...c, [k]: e.target.checked })} /> {t}</label>)}</fieldset>}
      <label>Note or reason<textarea rows={3} value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} placeholder="Required to reject or suspend (5+ characters)" /></label>
      <div className="grid2">
        {o.status !== 'approved' && <button className="btn" disabled={!done || save.isPending} onClick={() => send('approved', { checklist: c, note: note || undefined })}>{o.status === 'suspended' ? 'Reinstate' : 'Approve'}</button>}
        {o.status !== 'suspended' && <button className="btn ghost" disabled={note.trim().length < 5 || save.isPending} onClick={() => send('suspended', { reason: note.trim(), note: note.trim() })}>{o.status === 'pending' ? 'Reject' : 'Suspend'}</button>}
      </div>
    </div>
  );
}

function Organisations() {
  const [status, setStatus] = useState<'pending' | 'approved' | 'suspended'>('pending'), [sel, setSel] = useState<any>(null);
  const q = useItems(E.orgs(status));
  return (<>
    <h1>Organisations</h1><p className="muted">Open an organisation to check it against the CAC register before approving.</p>
    <div className="tabs">{(['pending', 'approved', 'suspended'] as const).map((s) => <button key={s} className={s === status ? 'on' : ''} onClick={() => setStatus(s)}>{s}</button>)}</div>
    <State q={q} empty={`No ${status} organisations.`} />
    {q.items.length > 0 && <div className="tbl"><table><thead><tr><th>Organisation</th><th>Type</th><th>CAC number</th><th>Submitted</th><th>Status</th><th /></tr></thead><tbody>
      {q.items.map((o) => <tr key={o.id}>
        <td><b>{o.name}</b><div className="muted sm">{o.contact_email}</div></td>
        <td className="cap">{o.type}</td><td>{o.rc_number ?? 'Not applicable'}</td><td>{date(o.created_at)}</td><td><Badge s={o.status} /></td>
        <td className="act"><button className="btn sm" onClick={() => setSel(o)}>Review</button></td></tr>)}
    </tbody></table></div>}
    {sel && <OrgPanel key={sel.id} o={sel} onClose={() => setSel(null)} />}
  </>);
}

function CheckEditor({ c }: { c: any }) {
  const [status, setStatus] = useState(c.status), [summary, setSummary] = useState(c.summary ?? ''), [source, setSource] = useState(c.source ?? ''), save = useSave();
  const needs = !['pending', 'in_progress'].includes(status) && (!summary.trim() || !source.trim());
  return (
    <div className="chk">
      <div className="row"><b className="cap">{label(c.type)}</b><Badge s={c.status} /></div>
      <div className="grid">
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status">{CHECK_STATUSES.map((s) => <option key={s} value={s}>{label(s)}</option>)}</select>
        <input value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="Result in plain language" aria-label="Summary" maxLength={500} />
        <input value={source} onChange={(e) => setSource(e.target.value)} placeholder="Source checked" aria-label="Source" maxLength={300} />
        <button className="btn sm" disabled={save.isPending || needs} title={needs ? 'Add a result and the source checked' : ''} onClick={() => save.mutate({ path: E.check(c.id), method: 'PATCH', body: { status, summary: summary || undefined, source: source || undefined } })}>Save</button>
      </div>
    </div>
  );
}

function Verifications() {
  const q = useItems(E.verifications), [onlyOpen, setOnlyOpen] = useState(false);
  const list = q.items.filter((v) => !onlyOpen || v.verification_checks?.some((c: any) => ['pending', 'in_progress'].includes(c.status)));
  return (<>
    <h1>Verifications</h1><p className="muted">Record the outcome of each check. A person must review a result before an employer sees it. If no record is found, say "No matching record found in the sources searched".</p>
    <label className="inl"><input type="checkbox" checked={onlyOpen} onChange={(e) => setOnlyOpen(e.target.checked)} /> Needs review only</label>
    <State q={{ ...q, items: list }} empty="No verifications to show." />
    {list.map((v) => <details key={v.id} className="det"><summary><b>{v.candidate_full_name}</b> <span className="muted">{v.role_title} / {v.organizations?.name ?? 'Unknown organisation'} / {v.reference_code} / {date(v.created_at)}</span></summary>
      <div className="body">{(v.verification_checks ?? []).map((c: any) => <CheckEditor key={c.id} c={c} />)}</div></details>)}
  </>);
}

function DisputeCard({ d }: { d: any }) {
  const [note, setNote] = useState(d.resolution_note ?? ''), save = useSave(), live = d.status === 'open' || d.status === 'under_review';
  const go = (status: string) => save.mutate({ path: E.dispute(d.id), method: 'PATCH', body: { status, resolution_note: note || undefined } });
  return (
    <div className="card dd">
      <div className="row"><b className="cap">{label(d.kind)}</b><Badge s={d.status} /></div>
      <div className="muted sm">{d.reference_code} / {d.requester_name}, {d.requester_contact} / {date(d.created_at)}</div>
      <p className="msg">{d.message}</p>
      {live ? <div className="grid2"><input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Resolution note" aria-label="Resolution note" maxLength={1000} />
        {d.status === 'open' && <button className="btn sm ghost" disabled={save.isPending} onClick={() => go('under_review')}>Mark under review</button>}
        <button className="btn sm" disabled={save.isPending} onClick={() => go('resolved')}>Resolve</button>
        <button className="btn sm ghost" disabled={save.isPending} onClick={() => go('rejected')}>Reject</button></div>
        : d.resolution_note && <p className="muted sm">Resolution: {d.resolution_note}</p>}
    </div>
  );
}

function Disputes() {
  const [status, setStatus] = useState(''), q = useItems(E.disputes(status || undefined));
  return (<><h1>Disputes</h1><p className="muted">Access, correction and dispute requests from workers.</p>
    <div className="tabs">{['', 'open', 'under_review', 'resolved', 'rejected'].map((s) => <button key={s} className={s === status ? 'on' : ''} onClick={() => setStatus(s)}>{s ? label(s) : 'all'}</button>)}</div>
    <State q={q} empty="No requests." /><div className="stack">{q.items.map((d) => <DisputeCard key={d.id} d={d} />)}</div></>);
}

export default function App() {
  const [session, setSession] = useState<any>(undefined);
  const [menu, setMenu] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setMenu(false), [pathname]);
  useEffect(() => { sb.auth.getSession().then(({ data }) => setSession(data.session)); const { data } = sb.auth.onAuthStateChange((_e, s) => setSession(s)); return () => data.subscription.unsubscribe(); }, []);
  const me = useQuery({ queryKey: ['me', session?.user?.id], queryFn: () => api(E.me), enabled: !!session });
  if (session === undefined) return null;
  if (!session) return <Login />;
  if (me.isLoading) return <p className="muted" style={{ padding: 32 }}>Loading...</p>;
  if (me.error || !me.data?.isAdmin) return <div className="login"><h1>No admin access</h1><p className="muted">{me.error ? (me.error as Error).message : 'This account is not on the platform staff list.'}</p><button className="btn" onClick={() => sb.auth.signOut()}>Sign out</button></div>;
  return (
    <div className={`shell${menu ? ' menu-open' : ''}`}>
      <aside><div className="brand">StaffCheck.<small>Admin portal</small></div><nav>{NAV.map(([to, l]) => <NavLink key={to} to={to} end={to === '/'}>{l}</NavLink>)}</nav><div className="foot">Secure staff workspace</div></aside>
      <div className="scrim" onClick={() => setMenu(false)} aria-hidden />
      <main><header>
        <button className="btn ghost sm menu-btn" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>{menu ? 'Close' : 'Menu'}</button>
        <span>{me.data.user?.email}</span>
        <button className="btn ghost sm" onClick={() => sb.auth.signOut()}>Sign out</button></header>
        <section><Routes><Route path="/" element={<Overview />} /><Route path="/organisations" element={<Organisations />} /><Route path="/verifications" element={<Verifications />} /><Route path="/disputes" element={<Disputes />} />
          <Route path="/audit" element={<><h1>Audit log</h1><p className="muted">The API records audit entries but has no endpoint to read them yet.</p></>} /></Routes></section></main>
    </div>
  );
}