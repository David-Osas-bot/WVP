import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { BRAND } from '../lib/brand';
import { useAuth } from '../lib/auth';
import { Button } from './ui';

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link to="/" className="inline-flex items-center gap-3" aria-label={`${BRAND.name} home`}>
      <span className={`grid h-10 w-10 place-items-center sm:h-11 sm:w-11 rounded-xl text-gold ${light ? 'bg-white/10' : 'bg-navy'}`}>
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /><path d="M8.5 12l2.5 2.5L16 9.5" /></svg>
      </span>
      <span className="leading-none">
        <span className={`block text-xl font-extrabold tracking-tight sm:text-2xl ${light ? 'text-white' : 'text-navy'}`}>Know<span className="text-gold">Who</span></span>
        <span className={`mt-1 block whitespace-nowrap text-[9px] font-semibold uppercase tracking-[0.2em] sm:tracking-[0.28em] ${light ? 'text-white/70' : 'text-navy'}`}>Know who you hire.</span>
      </span>
    </Link>
  );
}

/** Where every "Start a verification" button goes. */
export function useStartPath() {
  const { session } = useAuth();
  return session ? '/app/new' : '/login?mode=signup';
}

const navCls = ({ isActive }: { isActive: boolean }) =>
  `rounded px-2 py-1 text-[15px] font-medium hover:text-navy ${isActive ? 'text-navy underline decoration-gold decoration-2 underline-offset-8' : 'text-muted'}`;

function FootCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <h3 className="text-sm font-bold text-navy">{title}</h3>
      <ul className="mt-4 space-y-2.5 text-sm text-muted">
        {links.map(([label, to]) => (
          <li key={to}>
            <Link to={to} className="hover:text-navy">
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Add ['For businesses', '/for-businesses'] and ['Pricing', '/pricing'] here once those pages and routes exist.
const PUBLIC_LINKS: [string, string][] = [['How it works', '/how-it-works'], ['For businesses', '/for-businesses'], ['Trust Centre', '/trust'], ['For individuals', '/individuals']];
export function PublicLayout() {
  const { session } = useAuth();
  const start = useStartPath();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);
  const item = 'rounded-lg px-3 py-2.5 text-navy hover:bg-cream';
  return (
    <div className="flex min-h-screen flex-col overflow-x-clip">
      <div className="bg-navy text-[13px] text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-center gap-4 px-4 py-2.5 sm:justify-between">
          <span className="hidden sm:inline">Thoughtful verification. More informed decisions.</span>
          <span className="flex items-center gap-2">Built for Nigeria
            <span className="flex h-3.5 w-5 overflow-hidden rounded-[2px]" aria-hidden><i className="flex-1 bg-[#008751]" /><i className="flex-1 bg-white" /><i className="flex-1 bg-[#008751]" /></span>
          </span>
        </div>
      </div>
      <header className="sticky top-0 z-20 border-b border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:py-4">
          <Logo />
          <nav className="hidden items-center gap-6 lg:flex" aria-label="Main">
            {PUBLIC_LINKS.map(([t, to]) => <NavLink key={to} to={to} className={navCls}>{t}</NavLink>)}
          </nav>
          <div className="flex items-center gap-4">
            {session ? (
              <Link to="/app" className="hidden items-center rounded-lg bg-navy px-5 py-3 text-[15px] font-semibold text-white hover:bg-navy-soft md:inline-flex">Open dashboard</Link>
            ) : (
              <>
                <Link to="/login" className="hidden text-[15px] font-medium text-muted hover:text-navy md:block">Sign in</Link>
                <Link to={start} className="hidden items-center gap-2 rounded-lg bg-navy px-5 py-3 text-[15px] font-semibold text-white hover:bg-navy-soft md:inline-flex">Start a verification <span aria-hidden>↗</span></Link>
              </>
            )}
            <div className="relative lg:hidden">
              <button type="button" aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen((o) => !o)} className="rounded-lg border border-line px-4 py-2.5 text-sm font-semibold text-navy">{open ? 'Close' : 'Menu'}</button>
              {open && (
                <div id="mobile-menu" className="absolute right-0 top-full mt-2 flex w-[min(18rem,calc(100vw-2rem))] flex-col gap-1 rounded-xl border border-line bg-white p-3 shadow-lg">
                  {PUBLIC_LINKS.map(([t, to]) => <Link key={to} to={to} className={item}>{t}</Link>)}
                  {session ? <Link to="/app" className="mt-1 rounded-lg bg-navy px-3 py-3 text-center font-semibold text-white md:hidden">Open dashboard</Link> : <>
                    <Link to="/login" className={`${item} md:hidden`}>Sign in</Link>
                    <Link to={start} className="mt-1 rounded-lg bg-navy px-3 py-3 text-center font-semibold text-white md:hidden">Start a verification</Link></>}
                </div>
              )}
            </div>
          </div>
        </div>
      </header>
      <main className="flex-1"><Outlet /></main>
      <footer className="border-t border-line bg-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 md:grid-cols-4">
          <div>
            <Logo />
            <p className="mt-6 text-muted">More clarity for employers.<br />A fair process for everyone.</p>
            <p className="mt-2 text-xs text-muted">Made for the way Nigeria works.</p>
          </div>
          <FootCol title="Explore" links={[['How it works', '/how-it-works'], ['For businesses', '/for-businesses'], ['For households', '/for-households'], ['For recruitment agencies', '/for-agencies']]} />
          {/* Add Pricing and Contact & Support here once those pages exist. */}
          <FootCol title="Trust & support" links={[['Trust Centre', '/trust'], ['For individuals', '/individuals'], ['Privacy Policy', '/privacy'], ['Terms of Use', '/terms'], ['Acceptable Use', '/acceptable-use']]} />
          <div>
            <span className="text-forest"><svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /><path d="M8.5 12l2.5 2.5L16 9.5" /></svg></span>
            <p className="mt-4 font-bold">Clarity. Not certainty.</p>
            <p className="mt-2 text-sm leading-6 text-muted">No check can guarantee future conduct. Every report explains its sources and limitations.</p>
          </div>
        </div>
        <div className="border-t border-line"><p className="mx-auto max-w-6xl px-4 py-5 text-xs text-muted">© {new Date().getFullYear()} {BRAND.name}. All rights reserved.</p></div>
      </footer>
    </div>
  );
}

export function AppLayout() {
  const { me, signOut } = useAuth();
  const nav = useNavigate();
  return (
    <div className="min-h-screen">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
            <Logo />
            <nav className="flex items-center gap-1" aria-label="App">
              <NavLink to="/app" end className={navCls}>Verifications</NavLink>
              {me?.org?.status === 'approved' && <NavLink to="/app/new" className={navCls}>New check</NavLink>}
              {me?.isAdmin && <NavLink to="/admin" className={navCls}>Admin</NavLink>}
            </nav>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="hidden text-muted sm:inline">{me?.org?.name ?? me?.user.email}</span>
            <Button
              variant="quiet"
              onClick={async () => {
                await signOut();
                nav('/');
              }}
            >
              Sign out
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8"><Outlet /></main>
    </div>
  );
}