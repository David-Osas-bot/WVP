export default function Legal({ title }: { title: string }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-20">
      <h1 className="text-4xl font-extrabold tracking-tight">{title}</h1>
      <p className="mt-6 rounded-xl border border-gold/50 bg-gold-soft p-5 text-sm">
        Draft placeholder. This page has not been reviewed by a lawyer. Replace it with reviewed text before real users sign up.
      </p>
    </div>
  );
}
