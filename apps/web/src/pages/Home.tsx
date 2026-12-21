import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useStartPath } from '../components/Layout';

const P: Record<string, string> = {
  user: 'M20 21a8 8 0 0 0-16 0M12 13a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  briefcase: 'M3 8h18v12H3zM9 8V5h6v3M3 13h18',
  chat: 'M4 5h16v11H9l-5 4zM8 9h8M8 12h5',
  lock: 'M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5L16 9.5',
  doc: 'M7 3h7l4 4v14H7zM14 3v4h4M9.5 14.5l2 2 3.5-4',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  building: 'M4 21V4h10v17M14 9h6v12M8 8h2M8 12h2M8 16h2M17 13h1M17 17h1',
  home: 'M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6',
  users: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M16 3.5a4 4 0 0 1 0 7.5M18 14a6 6 0 0 1 4 7',
  arrow: 'M5 12h14M13 6l6 6-6 6',
};
const Icon = ({ n, c = 'h-5 w-5' }: { n: string; c?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={c} aria-hidden>
    {(P[n] ?? '').split('M').filter(Boolean).map((d, i) => <path key={i} d={`M${d}`} />)}
  </svg>
);
const wrap = 'mx-auto w-full max-w-6xl px-5';
const STRIP: [string, string][] = [['user', 'Identity information'], ['briefcase', 'Employment history'], ['chat', 'Verified references'], ['lock', 'Confidential reports']];
const STEPS: [string, string, string][] = [
  ['user', "Tell us who you're hiring", "Choose your check and share the candidate's details."],
  ['chat', 'Inform your candidate', 'Give clear notice and confirm their consent.'],
  ['shield', 'We check the information', 'Employment and references are checked, with human review.'],
  ['doc', 'Make an informed decision', 'Receive a confidential report with sources and limitations.'],
];

const AUDIENCES: [string, string, string, string, string][] = [
  ['building', 'For businesses', 'Build your team on better information. From your first hire to your next hundred.', 'Hire with perspective', '/for-businesses'],
  ['home', 'For households', 'A thoughtful first step when hiring a driver, nanny, cook or cleaner.', 'Bring clarity home', '/for-households'],
  ['users', 'For agencies', 'Support your placements with consistent checks and confidential reports.', 'Strengthen every placement', '/for-agencies'],
  ['user', 'For individuals', 'Understand your information. Request access, corrections or a review.', 'Your information. Your voice.', '/individuals'],
];
const FACTS: [string, string, string][] = [
  ['user', 'Identity information', 'Review the identity details provided, with the method and limitations made clear.'],
  ['briefcase', 'Employment history', 'Confirm previous roles, employment dates and the information available.'],
  ['chat', 'Professional references', 'Hear from named referees, with relevant context and sources.'],
];

export default function Home() {
  const start = useStartPath();
  const [noImg, setNoImg] = useState(false); // put the hero photo at apps/web/public/hero.jpg
  return (
    <div className="bg-cream text-navy">
      <section className={`${wrap} grid items-center gap-12 py-16 md:grid-cols-2 md:py-24`}>
        <div>
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-forest"><i className="h-1.5 w-1.5 rounded-full bg-forest" />Better information. Better hiring.</p>
          <h1 className="mt-6 text-[clamp(3.2rem,8vw,5.6rem)] font-extrabold leading-[0.95] tracking-[-0.045em]">Before <br />you <span className="text-forest">hire, Check.</span></h1>
          <p className="mt-6 max-w-md text-lg leading-8 text-muted">Make more informed hiring decisions with verified employment information, identity checks and trusted references.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to={start} className="inline-flex items-center gap-3 rounded-lg bg-gold px-6 py-4 font-semibold text-navy hover:bg-gold/90">Start a Verification <Icon n="arrow" c="h-4 w-4" /></Link>
            <Link to="/how-it-works" className="inline-flex items-center gap-3 rounded-lg border border-line bg-white px-6 py-4 font-semibold hover:bg-cream">How It Works <Icon n="arrow" c="h-4 w-4" /></Link>
          </div>
          <p className="mt-6 flex items-center gap-2 text-sm text-muted"><Icon n="shield" c="h-4 w-4 text-forest" />Confidential checks. Human review. Fair to everyone.</p>
        </div>
        <div className="relative pb-10">
          <div className="absolute -right-4 -top-5 hidden h-44 w-44 rounded-2xl border border-gold/40 bg-gold-soft sm:block" aria-hidden />
          <div className="relative aspect-[4/3] overflow-hidden rounded-[28px] rounded-br-[110px] bg-gradient-to-br from-forest-soft to-gold-soft">
            {!noImg && <img src="/hero.jpg" alt="A hiring manager and colleagues reviewing documents together" className="h-full w-full object-cover" onError={() => setNoImg(true)} />}
            <span className="absolute left-4 top-4 flex items-center gap-2 rounded-md bg-white px-3 py-2 text-xs shadow"><i className="h-1.5 w-1.5 rounded-full bg-forest" />Built on information, not assumptions.</span>
          </div>
          <div className="absolute -bottom-0 left-0 flex w-72 items-center gap-4 rounded-xl border border-line bg-white p-4 shadow-lg sm:-left-6">
            <span className="grid h-12 w-12 place-items-center rounded-lg bg-forest-soft text-forest"><Icon n="doc" c="h-6 w-6" /></span>
            <span className="flex-1"><b className="block">A clearer picture.</b><span className="text-xs text-muted">Employment &amp; references</span></span>
            <span className="grid h-7 w-7 place-items-center rounded-full border-2 border-forest text-forest"><Icon n="check" c="h-3.5 w-3.5" /></span>
          </div>
          <p className="absolute bottom-0 right-0 text-[10px] font-semibold uppercase tracking-[0.2em] text-muted">Real people. Informed decisions.</p>
        </div>
      </section>

      <section className="border-y border-line bg-white">
        <ul className={`${wrap} grid grid-cols-2 gap-y-4 py-7 md:grid-cols-4`}>
          {STRIP.map(([i, t]) => <li key={t} className="flex items-center gap-3 text-sm font-semibold"><span className="text-forest"><Icon n={i} c="h-6 w-6" /></span>{t}</li>)}
        </ul>
      </section>

      <section className={`${wrap} py-20`}>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-forest">A simple, thoughtful process</p>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-4xl font-extrabold tracking-[-0.03em] md:text-5xl">From uncertainty to understanding.</h2>
          <Link to="/how-it-works" className="flex items-center gap-2 text-sm font-semibold">See how it works <Icon n="arrow" c="h-4 w-4" /></Link>
        </div>
        <p className="mt-4 max-w-xl text-muted">A straightforward way to get the information you need, without losing sight of the person behind it.</p>
        <ol className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(([i, t, d], k) => (
            <li key={t} className="rounded-xl border border-line bg-white p-7">
              <div className="flex items-start justify-between"><span className="grid h-14 w-14 place-items-center rounded-lg bg-cream text-forest"><Icon n={i} c="h-6 w-6" /></span><span className="text-3xl font-bold text-gold">0{k + 1}</span></div>
              <h3 className="mt-8 text-lg font-bold">{t}</h3><p className="mt-2 text-sm leading-6 text-muted">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-gold-soft/40 py-20">
        <div className={wrap}>
          <p className="text-center text-xs font-bold uppercase tracking-[0.2em] text-forest">For every kind of hiring</p>
          <h2 className="mt-3 text-center text-4xl font-extrabold tracking-[-0.03em] md:text-5xl">Different needs. The same clarity.</h2>
          <p className="mt-4 text-center text-muted">Whether you’re growing a team or welcoming someone into your home.</p>
          <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {AUDIENCES.map(([i, t, d, tag, to]) => (
              <li key={t}><Link to={to} className="group flex h-full flex-col rounded-xl border border-line bg-white p-7 hover:border-forest">
                <span className="text-forest"><Icon n={i} c="h-8 w-8" /></span>
                <span className="mt-8 flex items-center justify-between text-lg font-bold">{t}<span aria-hidden className="text-muted group-hover:text-navy">↗</span></span>
                <span className="mt-2 flex-1 text-sm leading-6 text-muted">{d}</span>
                <span className="mt-6 text-[10px] font-bold uppercase tracking-[0.14em] text-forest">{tag}</span>
              </Link></li>
            ))}
          </ul>
        </div>
      </section>

      <section className={`${wrap} grid items-center gap-12 py-20 md:grid-cols-2`}>
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-forest">Facts, with context</p>
          <h2 className="mt-4 text-4xl font-extrabold leading-tight tracking-[-0.03em] md:text-5xl">Not just a check.<br />A clearer picture.</h2>
          <p className="mt-5 max-w-md text-muted">Know what was verified, what wasn’t, and how we arrived there. No unexplained scores. No assumptions presented as facts.</p>
          <Link to="/trust" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-forest">Explore our Trust Centre <Icon n="arrow" c="h-4 w-4" /></Link>
        </div>
        <ul className="divide-y divide-line">
          {FACTS.map(([i, t, d]) => (
            <li key={t} className="flex items-start gap-4 py-6 first:pt-0">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-lg bg-forest-soft text-forest"><Icon n={i} c="h-6 w-6" /></span>
              <span className="flex-1"><b className="block text-lg">{t}</b><span className="text-sm leading-6 text-muted">{d}</span></span>
              <span className="text-forest"><Icon n="check" c="h-5 w-5" /></span>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-navy text-white">
        <div className={`${wrap} flex flex-wrap items-center justify-between gap-6 py-10`}>
          <div className="flex items-center gap-5">
            <span className="text-gold"><Icon n="shield" c="h-10 w-10" /></span>
            <div><h2 className="text-2xl font-extrabold tracking-tight">Responsible by design. Fair to everyone.</h2>
              <p className="mt-1 text-sm text-white/80">Confidential information. Human-reviewed findings. A clear right to correct and dispute.</p></div>
          </div>
          <Link to="/trust" className="flex items-center gap-2 text-sm font-semibold text-gold">Our approach <Icon n="arrow" c="h-4 w-4" /></Link>
        </div>
      </section>

      <section className={`${wrap} py-24 text-center`}>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-forest">Your next hire starts with clarity</p>
        <h2 className="mx-auto mt-5 max-w-3xl text-4xl font-extrabold leading-[1.05] tracking-[-0.04em] md:text-6xl">Good decisions begin with better information.</h2>
        <p className="mt-6 text-muted">Take the next step with StaffCheck.</p>
        <Link to={start} className="mt-6 inline-flex items-center gap-3 rounded-lg bg-gold px-7 py-4 font-semibold text-navy hover:bg-gold/90">Start a Verification <Icon n="arrow" c="h-4 w-4" /></Link>
        <p className="mt-6 text-xs text-muted">No check can guarantee future conduct.</p>
      </section>
    </div>
  );
}
