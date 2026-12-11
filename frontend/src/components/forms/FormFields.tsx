import type { InputHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { cn } from '@/utils/cn';
import type { FeeQuestionAnswer } from '@/types/job.types';

interface BaseFieldProps {
  id: string;
  label: string;
  required?: boolean;
  optional?: boolean;
  error?: string;
  hint?: string;
}

export function TextField({
  id,
  label,
  required,
  optional,
  error,
  hint,
  className,
  ...props
}: BaseFieldProps & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-xs font-semibold text-[var(--text-primary)]">
          {label}
          {required && <span className="ml-1 text-[#DC2626]">*</span>}
          {optional && !required && (
            <span className="ml-1.5 font-normal text-[var(--text-muted)]">(Optional)</span>
          )}
        </label>
      </div>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        className={cn(
          'min-h-11 w-full rounded-lg border bg-[var(--surface-card)] px-3.5 py-2 text-base sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--cool-gray)] transition-[border-color,box-shadow,background-color] duration-200 focus:outline-none focus:ring-2',
          error
            ? 'border-[#DC2626] focus:border-[#DC2626] focus:ring-[#DC2626]/20'
            : 'border-[var(--border-strong)] focus:border-[var(--emerald)] focus:ring-[var(--emerald)]/22',
          className
        )}
        {...props}
      />
      {error && <p className="text-xs font-medium text-[#DC2626]">{error}</p>}
      {!error && hint && <p className="text-xs text-[var(--text-muted)]">{hint}</p>}
    </div>
  );
}

export function TextAreaField({
  id,
  label,
  required,
  optional,
  error,
  hint,
  value = '',
  className,
  ...props
}: BaseFieldProps & TextareaHTMLAttributes<HTMLTextAreaElement> & { value?: string }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-xs font-semibold text-[var(--text-primary)]">
          {label}
          {required && <span className="ml-1 text-[#DC2626]">*</span>}
          {optional && !required && (
            <span className="ml-1.5 font-normal text-[var(--text-muted)]">(Optional)</span>
          )}
        </label>
        <span className="font-mono text-[11px] text-[var(--text-muted)]">{value.length} chars</span>
      </div>
      <textarea
        id={id}
        value={value}
        aria-invalid={Boolean(error)}
        className={cn(
          'w-full rounded-lg border bg-[var(--surface-card)] p-3.5 text-base sm:text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--cool-gray)] transition-[border-color,box-shadow,background-color] duration-200 focus:outline-none focus:ring-2',
          error
            ? 'border-[#DC2626] focus:border-[#DC2626] focus:ring-[#DC2626]/20'
            : 'border-[var(--border-strong)] focus:border-[var(--emerald)] focus:ring-[var(--emerald)]/22',
          className
        )}
        {...props}
      />
      {error && <p className="text-xs font-medium text-[#DC2626]">{error}</p>}
      {!error && hint && <p className="text-xs text-[var(--text-muted)]">{hint}</p>}
    </div>
  );
}

const FEE_OPTIONS: { value: FeeQuestionAnswer; label: string; sub: string }[] = [
  { value: 'no', label: 'No', sub: 'No fee or payment mentioned' },
  { value: 'yes', label: 'Yes', sub: 'Asked for deposit / registration fee' },
  { value: 'unsure', label: 'Unsure', sub: 'Unclear training or kit wording' },
];

export function FeeQuestionField({
  value,
  onChange,
}: {
  value: FeeQuestionAnswer;
  onChange: (next: FeeQuestionAnswer) => void;
}) {
  return (
    <div className="space-y-2">
      <label className="block text-xs font-semibold text-[var(--text-primary)]">
        Were you asked to pay a fee?
        <span className="ml-1 text-[#DC2626]">*</span>
      </label>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        {FEE_OPTIONS.map((opt) => {
          const selected = value === opt.value;
          const activeStyles =
            opt.value === 'yes'
              ? 'border-[#DC2626] bg-[var(--status-high-bg)] text-[var(--text-primary)]'
              : opt.value === 'unsure'
              ? 'border-[#D97706] bg-[var(--status-medium-bg)] text-[var(--text-primary)]'
              : 'border-[var(--emerald)] bg-[var(--emerald-soft)] text-[var(--text-primary)]';

          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              aria-pressed={selected}
              className={cn(
                'min-h-11 rounded-lg border p-3 text-left transition-[transform,border-color,background-color] duration-150 active:scale-[0.99] motion-reduce:transform-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--emerald)]',
                selected
                  ? activeStyles
                  : 'border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-subtle)]'
              )}
            >
              <span className="block text-xs font-bold text-[var(--text-primary)]">{opt.label}</span>
              <span className="mt-0.5 block text-[11px] text-[var(--text-muted)]">{opt.sub}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
