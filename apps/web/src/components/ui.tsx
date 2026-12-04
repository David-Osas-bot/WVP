import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';
import type { CheckStatus } from '../lib/types';

export function Button({
  variant = 'primary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'gold' | 'quiet' | 'danger' }) {
  const styles = {
    primary: 'bg-navy text-white hover:bg-navy-soft',
    gold: 'bg-gold text-ink hover:brightness-95',
    quiet: 'bg-white text-ink border border-line hover:bg-paper',
    danger: 'bg-alert text-white hover:brightness-95',
  }[variant];
  return (
    <button
      {...props}
      className={`inline-flex min-h-11 items-center justify-center rounded-md px-4 text-[15px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${styles} ${className}`}
    />
  );
}

export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string | undefined; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-semibold">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-sm text-muted">{hint}</span>}
      {error && <span className="mt-1 block text-sm text-alert" role="alert">{error}</span>}
    </label>
  );
}

const inputCls = 'block min-h-11 w-full rounded-md border border-line bg-white px-3 text-[15px] placeholder:text-muted/70';
export const Input = (p: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={`${inputCls} ${p.className ?? ''}`} />;
export const Select = (p: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={`${inputCls} ${p.className ?? ''}`} />;
export const Textarea = (p: TextareaHTMLAttributes<HTMLTextAreaElement>) => (
  <textarea {...p} className={`${inputCls} min-h-28 py-2 ${p.className ?? ''}`} />
);

export function Alert({ tone = 'error', children }: { tone?: 'error' | 'info' | 'success'; children: ReactNode }) {
  const cls = {
    error: 'border-alert/40 bg-alert-soft text-alert',
    info: 'border-gold/50 bg-gold-soft text-ink',
    success: 'border-teal/40 bg-teal-soft text-ink',
  }[tone];
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`rounded-md border px-3 py-2 text-sm ${cls}`}>
      {children}
    </div>
  );
}

export const STATUS_LABEL: Record<CheckStatus, string> = {
  pending: 'Not started',
  in_progress: 'In progress',
  verified: 'Verified',
  unable_to_verify: 'Could not verify',
  disputed: 'Disputed',
  corrected: 'Corrected',
};

// Each status pairs a mark with its label so colour is never the only signal.
const STATUS_STYLE: Record<CheckStatus, { cls: string; mark: string }> = {
  pending: { cls: 'bg-paper text-muted border-line', mark: '○' },
  in_progress: { cls: 'bg-gold-soft text-ink border-gold/60', mark: '◐' },
  verified: { cls: 'bg-teal-soft text-ink border-teal/50', mark: '✓' },
  unable_to_verify: { cls: 'bg-paper text-ink border-muted/40', mark: '–' },
  disputed: { cls: 'bg-alert-soft text-alert border-alert/40', mark: '!' },
  corrected: { cls: 'bg-teal-soft text-ink border-teal/50', mark: '↻' },
};

export function StatusBadge({ status }: { status: CheckStatus }) {
  const s = STATUS_STYLE[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-sm font-medium ${s.cls}`}>
      <span aria-hidden>{s.mark}</span>
      {STATUS_LABEL[status]}
    </span>
  );
}

export function Spinner({ label = 'Loading' }: { label?: string }) {
  return <p className="py-10 text-center text-muted" role="status">{label}…</p>;
}

export function fmtDate(iso: string | null | undefined): string {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' });
}
