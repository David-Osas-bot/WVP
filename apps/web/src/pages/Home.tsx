import { Link } from 'react-router-dom';
import { BRAND } from '../lib/brand';
import { Button, StatusBadge } from '../components/ui';

function SampleReport() {
  return (
    <div className="settle w-full max-w-md rounded-lg border border-line bg-white shadow-[0_18px_40px_-24px_rgba(14,31,59,0.45)]" aria-label="Sample verification report">
      <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
        <div>
          <p className="text-sm text-muted">Sample report</p>
          <p className="text-lg font-bold">Adaeze Okonkwo</p>
          <p className="text-sm text-muted">Applying for: Household driver</p>
        </div>
        <p className="rounded bg-paper px-2 py-1 text-sm font-semibold tabular-nums">WV-7K3M9Q2X</p>
      </div>
      <ul className="divide-y divide-line">
        <li className="flex items-center justify-between gap-3 px-5 py-3">
          <div>
            <p className="font-semibold">Identity</p>
            <p className="text-sm text-muted">Details matched by a trained reviewer</p>
          </div>
          <StatusBadge status="verified" />
        </li>
        <li className="flex items-center justify-between gap-3 px-5 py-3">
          <div>
            <p className="font-semibold">Employment history</p>
            <p className="text-sm text-muted">Confirmed by Lekki Hospitality Ltd</p>
          </div>
          <StatusBadge status="verified" />
        </li>
        <li className="flex items-center justify-between gap-3 px-5 py-3">
          <div>
            <p className="font-semibold">References</p>
            <p className="text-sm text-muted">1 of 2 referees has responded</p>
          </div>
          <StatusBadge status="in_progress" />
        </li>
      </ul>
      <div className="rounded-b-lg border-t border-gold/50 bg-gold-soft px-5 py-4 text-sm">
        <p className="font-semibold">What this report cannot tell you</p>
        <p className="mt-1">
          No record found in the sources searched is not the same as a clean history. Read the sources and dates, then
          decide for yourself.
        </p>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <>
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 md:grid-cols-[1.1fr_1fr] md:py-20">
        <div>
          <h1 className="text-5xl font-extrabold leading-[1.05] tracking-tight text-navy sm:text-6xl">{BRAND.tagline}</h1>
          <p className="mt-5 max-w-xl text-lg text-muted">
            Make more informed hiring decisions with verified employment information, identity checks and trusted
            references. Built for households, businesses and recruitment agencies in Nigeria.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/login?mode=signup"><Button variant="gold" className="px-6">Start a verification</Button></Link>
            <Link to="/how-it-works"><Button variant="quiet" className="px-6">How it works</Button></Link>
          </div>
          <p className="mt-6 text-sm text-muted">Secure checks. Responsible reporting. Better hiring decisions.</p>
        </div>
        <div className="flex md:justify-end"><SampleReport /></div>
      </section>

      <section className="border-y border-line bg-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 md:grid-cols-2">
          <div>
            <h2 className="text-2xl font-bold text-navy">Who uses it</h2>
            <dl className="mt-5 divide-y divide-line border-y border-line">
              {[
                ['Households', 'Hiring a driver, nanny, cook or cleaner and want to confirm who they are and where they have worked.'],
                ['Businesses', 'Restaurants, hotels, retail, logistics and security teams checking staff before they start.'],
                ['Recruitment agencies', 'Screening candidates in bulk and showing clients exactly what was verified.'],
              ].map(([t, d]) => (
                <div key={t} className="py-4">
                  <dt className="font-semibold">{t}</dt>
                  <dd className="mt-1 text-muted">{d}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div>
            <h2 className="text-2xl font-bold text-navy">What every report tells you</h2>
            <ul className="mt-5 list-disc space-y-2 pl-5 text-muted marker:text-gold">
              <li>What was verified, and how.</li>
              <li>What is still uncertain or could not be checked.</li>
              <li>Which sources were searched, and on what date.</li>
              <li>How the candidate can see, correct or dispute the information.</li>
            </ul>
            <p className="mt-5">
              <Link to="/trust" className="font-semibold text-navy underline decoration-gold decoration-2 underline-offset-4">
                Read how we handle data
              </Link>
            </p>
          </div>
        </div>
      </section>

      <section className="bg-navy text-white">
        <div className="mx-auto max-w-6xl px-4 py-14">
          <h2 className="max-w-2xl text-3xl font-bold">We are not a blacklist, and we never sell a clean report.</h2>
          <p className="mt-4 max-w-2xl text-white/80">
            Allegations are kept separate from verified facts. People can challenge anything that is wrong. Every search
            is logged and limited to hiring decisions.
          </p>
        </div>
      </section>
    </>
  );
}
