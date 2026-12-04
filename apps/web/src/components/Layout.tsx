import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { BRAND } from '../lib/brand';
import { useAuth } from '../lib/auth';
import { Button } from './ui';

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link to="/" className="inline-flex items-center gap-2 font-extrabold tracking-tight">
      <svg width="26" height="28" viewBox="0 0 26 28" aria-hidden>
        <path d="M13 1 2 5v8c0 7 4.6 12.2 11 14 6.4-1.8 11-7 11-14V5L13 1Z" fill="#c9a24b" />
        <path d="m8 14 3.6 3.6L18.5 10" fill="none" stroke="#0e1f3b" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className={`text-xl ${light ? 'text-white' : 'text-navy'}`}>{BRAND.name}</span>
    </Link>
  );
}

const navCls = ({ isActive }: { isActive: boolean }) =>
  `rounded px-2 py-1 text-[15px] font-medium hover:text-navy ${isActive ? 'text-navy underline decoration-gold decoration-2 underline-offset-8' : 'text-muted'}`;

export function PublicLayout() {
  const { session } = useAuth();
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3">
          <Logo />
          <nav className="flex flex-wrap items-center gap-1 sm:gap-3" aria-label="Main">
            <NavLink to="/how-it-works" className={navCls}>How it works</NavLink>
            <NavLink to="/trust" className={navCls}>Trust Centre</NavLink>
            <NavLink to="/individuals" className={navCls}>For individuals</NavLink>
            {session ? (
              <Link to="/app"><Button>Open dashboard</Button></Link>
            ) : (
              <>
                <NavLink to="/login" className={navCls}>Sign in</NavLink>
                <Link to="/login?mode=signup"><Button variant="gold">Start a verification</Button></Link>
              </>
            )}
          </nav>
        </div>
      </header>
      <main className="flex-1"><Outlet /></main>
      <footer className="bg-navy text-white/80">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 sm:grid-cols-3">
          <div>
            <Logo light />
            <p className="mt-3 max-w-xs text-sm">Verified employment information and references, handled with care.</p>
          </div>
          <div className="text-sm">
            <p className="font-semibold text-white">Learn more</p>
            <ul className="mt-2 space-y-1">
              <li><Link className="hover:text-white" to="/how-it-works">How it works</Link></li>
              <li><Link className="hover:text-white" to="/trust">Trust Centre</Link></li>
              <li><Link className="hover:text-white" to="/individuals">See or correct your information</Link></li>
            </ul>
          </div>
          <p className="text-sm">
            A check shows what was found in the sources searched. It cannot guarantee a person’s future conduct.
          </p>
        </div>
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
