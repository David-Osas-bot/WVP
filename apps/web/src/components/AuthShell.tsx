import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from './Layout';

// Replace the placeholder photos by saving files as apps/web/public/auth/slide-1.jpg, slide-2.jpg, slide-3.jpg
const SLIDES: { bg: string; img: string; h: ReactNode; p: string }[] = [
  { bg: 'from-navy via-navy to-navy-soft', img: '/auth/slide-1.jpg', h: <>Before <br />you <span className="text-gold">hire,</span> Check.</>, p: 'Verified employment information, identity checks and trusted references.' },
  { bg: 'from-[#0f2f28] via-[#14403a] to-forest', img: '/auth/slide-2.jpg', h: <>A clearer picture,<br />not a score.</>, p: 'Every report explains its sources and what could not be verified.' },
  { bg: 'from-[#2b2410] via-[#4a3a14] to-[#7a5f1d]', img: '/auth/slide-3.jpg', h: <>Fair to<br />everyone.</>, p: 'Human-reviewed findings and a clear right to correct and dispute.' },
];

function Carousel() {
  const [i, setI] = useState(0), [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => setI((n) => (n + 1) % SLIDES.length), 6000);
    return () => clearInterval(t);
  }, [paused]);
  return (
    <div className="relative hidden overflow-hidden text-white lg:block" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      {SLIDES.map((s, k) => (
        <div key={k} aria-hidden={k !== i} className={`absolute inset-0 bg-gradient-to-br ${s.bg} transition-opacity duration-700 ${k === i ? 'opacity-100' : 'opacity-0'}`}>
          <img src={s.img} alt="" className="absolute inset-0 h-full w-full object-cover opacity-30 mix-blend-luminosity" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
          <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 px-16">
            <h2 className="text-6xl font-extrabold leading-[1.02] tracking-[-0.035em] xl:text-7xl">{s.h}</h2>
            <p className="mt-6 max-w-sm text-lg text-white/80">{s.p}</p>
          </div>
        </div>
      ))}
      <div className="absolute left-16 top-12"><Logo light /></div>
      <div className="absolute bottom-12 left-16 flex gap-2">
        {SLIDES.map((_, k) => <button key={k} onClick={() => setI(k)} aria-label={`Show slide ${k + 1}`} aria-current={k === i} className={`h-2 rounded-full transition-all ${k === i ? 'w-8 bg-gold' : 'w-2 bg-white/40 hover:bg-white/70'}`} />)}
      </div>
    </div>
  );
}

export default function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <div className="grid min-h-screen bg-cream lg:grid-cols-2">
      <Carousel />
      <main className="flex flex-col justify-center px-6 py-12 sm:px-12">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-10 lg:hidden"><Logo /></div>
          <h1 className="text-4xl font-extrabold tracking-[-0.03em] text-navy">{title}</h1>
          {subtitle && <p className="mt-2 text-muted">{subtitle}</p>}
          <div className="mt-8">{children}</div>
          <p className="mt-8 text-center text-sm"><Link to="/" className="text-muted underline hover:text-navy">Back to home</Link></p>
        </div>
      </main>
    </div>
  );
}

export function Field({ label, id, hint, ...p }: { label: string; id: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="mb-5">
      <label htmlFor={id} className="mb-2 block text-sm font-semibold text-navy">{label}</label>
      <input id={id} {...p} className="w-full rounded-lg border border-line bg-white px-4 py-3 text-[15px] text-ink placeholder:text-muted/60" />
      {hint && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
    </div>
  );
}
export const Submit = ({ busy, children }: { busy: boolean; children: ReactNode }) => (
  <button type="submit" disabled={busy} className="w-full rounded-lg bg-navy px-5 py-3.5 font-semibold text-white hover:bg-navy-soft disabled:opacity-60">{busy ? 'Please wait...' : children}</button>
);
export const Msg = ({ kind, children }: { kind: 'error' | 'ok'; children: ReactNode }) => (
  <div role={kind === 'error' ? 'alert' : 'status'} className={`mb-5 rounded-lg border px-4 py-3 text-sm ${kind === 'error' ? 'border-alert/30 bg-alert-soft text-alert' : 'border-forest/30 bg-forest-soft text-forest'}`}>{children}</div>
);
