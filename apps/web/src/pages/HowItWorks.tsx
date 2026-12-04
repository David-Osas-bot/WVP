import { Link } from 'react-router-dom';
import { Button } from '../components/ui';

const STEPS = [
  ['Create an account', 'Your organisation is verified by our team before you can run checks.'],
  ['Start a check', 'Enter the candidate’s details and confirm they have been told about the check.'],
  ['We verify', 'Identity is reviewed by a person. Previous employers are asked to confirm dates and roles directly.'],
  ['Review the report', 'You see what was verified, what is uncertain, and what could not be checked.'],
  ['The candidate can respond', 'They can ask to see, correct or dispute anything using their reference code.'],
];

export default function HowItWorks() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14">
      <h1 className="text-4xl font-extrabold tracking-tight text-navy">How it works</h1>
      <ol className="mt-8 divide-y divide-line border-y border-line">
        {STEPS.map(([t, d], i) => (
          <li key={t} className="flex gap-4 py-5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy font-bold text-white" aria-hidden>{i + 1}</span>
            <div>
              <h2 className="font-semibold">{t}</h2>
              <p className="mt-1 text-muted">{d}</p>
            </div>
          </li>
        ))}
      </ol>

      <h2 className="mt-12 text-2xl font-bold text-navy">What we check today</h2>
      <ul className="mt-4 list-disc space-y-2 pl-5 text-muted marker:text-gold">
        <li>Identity details, reviewed by a trained person.</li>
        <li>Employment history, confirmed directly by previous employers.</li>
        <li>References from the people you name.</li>
      </ul>

      <h2 className="mt-10 text-2xl font-bold text-navy">What a report can’t do</h2>
      <p className="mt-3 text-muted">
        A report only reflects the sources it lists. It does not promise that a person will behave well in future, and
        it should not be the only reason you turn someone down.
      </p>

      <div className="mt-10"><Link to="/login?mode=signup"><Button variant="gold">Start a verification</Button></Link></div>
    </div>
  );
}
