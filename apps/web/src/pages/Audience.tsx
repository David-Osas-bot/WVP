import { Link } from 'react-router-dom';
import { useStartPath } from '../components/Layout';

const PAGES = {
  businesses: {
    eyebrow: 'For businesses', title: 'Build your team on better information.', lead: 'From your first hire to your next hundred, check the people you bring on with one consistent, fair process.',
    points: ['Identity, employment and reference checks, with a person reviewing the findings', 'Clear notice and consent from every candidate', 'A confidential report that lists the sources checked and what could not be verified', 'Useful where trust and safety matter: hospitality, retail, logistics, security, schools and estates']
  },
  households: {
    eyebrow: 'For households', title: 'A thoughtful first step when welcoming someone into your home.', lead: 'For hiring a driver, nanny, cook or cleaner, in plain language and a few simple steps.',
    points: ['Tell us who you are hiring and let them know a check is being made', 'We check what they have told you, including a call to their previous employer', 'You receive a confidential report, never a score or a verdict', 'The person being checked can see, correct or dispute their information']
  },
  agencies: {
    eyebrow: 'For recruitment agencies', title: 'Support every placement with consistent checks.', lead: 'Give clients clear, confidential reports and a fair process for the people you place.',
    points: ['The same check and the same standard for every candidate', 'Confidential reports you can share with clients', 'Bulk checks, team access and audit reports are planned for later releases']
  },
} as const;

export default function Audience({ kind }: { kind: keyof typeof PAGES }) {
  const p = PAGES[kind], start = useStartPath();
  return (
    <div className="bg-cream">
      <div className="mx-auto max-w-3xl px-4 py-20">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-forest">{p.eyebrow}</p>
        <h1 className="mt-4 text-4xl font-extrabold leading-tight tracking-[-0.03em] md:text-5xl">{p.title}</h1>
        <p className="mt-5 text-lg text-muted">{p.lead}</p>
        <ul className="mt-10 space-y-4">{p.points.map((t) => <li key={t} className="flex gap-3 rounded-xl border border-line bg-white p-5"><span className="text-forest" aria-hidden>✓</span>{t}</li>)}</ul>
        <div className="mt-10 flex flex-wrap items-center gap-4">
          <Link to={start} className="rounded-lg bg-gold px-6 py-4 font-semibold text-navy hover:bg-gold/90">Start a Verification</Link>
          <Link to="/how-it-works" className="font-semibold text-forest">See how it works →</Link>
        </div>
        <p className="mt-6 text-xs text-muted">No check can guarantee future conduct.</p>
      </div>
    </div>
  );
}
