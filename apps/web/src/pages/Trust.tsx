export default function Trust() {
  const items: [string, string][] = [
    ['Who can search', 'Only approved organisations with a login. There is no public search of names, faces or addresses.'],
    ['Why you can search', 'Checks are for hiring decisions only. Curiosity searches, retaliation and resale are not allowed, and abusive accounts are removed.'],
    ['Notice and consent', 'Before every check, the employer confirms the candidate has been told about it and records the lawful basis.'],
    ['Facts and allegations', 'Verified facts are kept separate from allegations, complaints and opinions. Referee comments are shown as the referee’s own statement.'],
    ['Right to challenge', 'Anyone can ask to see their information, correct it or dispute it. A person on our team reviews each request.'],
    ['Security and audit', 'Access is limited by role. Every search, view and change is recorded in an audit log.'],
    ['Human review', 'No one is rejected automatically because of a result. A person reviews identity matches and disputed information.'],
  ];
  return (
    <div className="mx-auto max-w-3xl px-4 py-14">
      <h1 className="text-4xl font-extrabold tracking-tight text-navy">Trust Centre</h1>
      <p className="mt-3 text-muted">How we handle the information people trust us with.</p>
      <dl className="mt-8 divide-y divide-line border-y border-line">
        {items.map(([t, d]) => (
          <div key={t} className="py-5">
            <dt className="font-semibold">{t}</dt>
            <dd className="mt-1 text-muted">{d}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-8 text-sm text-muted">
        Privacy policy, acceptable-use policy and data-retention periods will be published here after legal review.
      </p>
    </div>
  );
}
