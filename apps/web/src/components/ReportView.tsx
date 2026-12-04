import type { Report } from '../lib/types';
import { StatusBadge, fmtDate } from './ui';

export function ReportView({ report }: { report: Report }) {
  return (
    <article className="rounded-lg border border-line bg-white print:border-0">
      <header className="border-b border-line px-6 py-5">
        <p className="text-sm text-muted">Confidential verification report{report.prepared_for ? `, prepared for ${report.prepared_for}` : ''}</p>
        <h2 className="mt-1 text-2xl font-extrabold text-navy">{report.candidate.full_name}</h2>
        <p className="text-muted">
          Applying for: {report.candidate.role_applied_for}
          {report.candidate.other_names.length > 0 && <> · Also known as: {report.candidate.other_names.join(', ')}</>}
        </p>
        <p className="mt-1 text-sm text-muted tabular-nums">
          Reference code {report.reference_code} · Generated {fmtDate(report.generated_at)}
        </p>
      </header>

      <section className="px-6 py-5">
        <h3 className="font-bold">Checks</h3>
        <ul className="mt-3 divide-y divide-line border-y border-line">
          {report.checks.map((c) => (
            <li key={c.type} className="flex flex-wrap items-start justify-between gap-3 py-3">
              <div>
                <p className="font-semibold">{c.label}</p>
                <p className="text-sm text-muted">{c.summary ?? 'No result recorded yet.'}</p>
              </div>
              <StatusBadge status={c.status} />
            </li>
          ))}
        </ul>
      </section>

      {report.employer_responses.length > 0 && (
        <section className="px-6 pb-5">
          <h3 className="font-bold">Responses from previous employers</h3>
          <ul className="mt-3 space-y-3">
            {report.employer_responses.map((r, i) => (
              <li key={i} className="rounded-md border border-line p-4">
                <p className="font-semibold">{r.company}</p>
                <p className="text-sm">
                  {r.employment_confirmed ? 'Confirmed employment' : 'Did not confirm employment'}
                  {r.role && <> as {r.role}</>}
                  {(r.start || r.end) && <> ({r.start ? fmtDate(r.start) : '?'} to {r.end ? fmtDate(r.end) : '?'})</>}
                </p>
                {r.comment && (
                  <blockquote className="mt-2 border-l-4 border-gold pl-3 text-sm">
                    {r.comment}
                    <footer className="mt-1 text-muted">{r.comment_label}</footer>
                  </blockquote>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="px-6 pb-5">
        <h3 className="font-bold">Sources checked</h3>
        {report.sources_checked.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No sources have been checked yet.</p>
        ) : (
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm marker:text-gold">
            {report.sources_checked.map((s, i) => (
              <li key={i}>{s.check}: {s.source}{s.checked_at ? `, checked ${fmtDate(s.checked_at)}` : ''}</li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-b-lg border-t border-gold/50 bg-gold-soft px-6 py-5">
        <h3 className="font-bold">Limitations</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
          {report.limitations.map((l, i) => <li key={i}>{l}</li>)}
        </ul>
      </section>
    </article>
  );
}
