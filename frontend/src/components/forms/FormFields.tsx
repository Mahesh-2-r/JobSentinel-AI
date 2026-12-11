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
        <label htmlFor={id} className="text-xs font-semibold text-[#101B36]">
          {label}
          {required && <span className="ml-1 text-[#E5484D]">*</span>}
          {optional && !required && (
            <span className="ml-1.5 font-normal text-[#64748B]">(Optional)</span>
          )}
        </label>
      </div>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        className={cn(
          'h-10.5 w-full rounded-lg border bg-white px-3.5 text-sm text-[#101B36] placeholder:text-[#94A3B8] transition-colors focus:outline-none focus:ring-2',
          error
            ? 'border-[#E5484D] focus:border-[#E5484D] focus:ring-[#E5484D]/20'
            : 'border-[#CBD5E1] focus:border-[#315EF5] focus:ring-[#315EF5]/20',
          className
        )}
        {...props}
      />
      {error && <p className="text-xs font-medium text-[#E5484D]">{error}</p>}
      {!error && hint && <p className="text-xs text-[#64748B]">{hint}</p>}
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
        <label htmlFor={id} className="text-xs font-semibold text-[#101B36]">
          {label}
          {required && <span className="ml-1 text-[#E5484D]">*</span>}
          {optional && !required && (
            <span className="ml-1.5 font-normal text-[#64748B]">(Optional)</span>
          )}
        </label>
        <span className="font-mono text-[11px] text-[#64748B]">{value.length} chars</span>
      </div>
      <textarea
        id={id}
        value={value}
        aria-invalid={Boolean(error)}
        className={cn(
          'w-full rounded-lg border bg-white p-3.5 text-sm leading-relaxed text-[#101B36] placeholder:text-[#94A3B8] transition-colors focus:outline-none focus:ring-2',
          error
            ? 'border-[#E5484D] focus:border-[#E5484D] focus:ring-[#E5484D]/20'
            : 'border-[#CBD5E1] focus:border-[#315EF5] focus:ring-[#315EF5]/20',
          className
        )}
        {...props}
      />
      {error && <p className="text-xs font-medium text-[#E5484D]">{error}</p>}
      {!error && hint && <p className="text-xs text-[#64748B]">{hint}</p>}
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
      <label className="block text-xs font-semibold text-[#101B36]">
        Were you asked to pay a fee?
        <span className="ml-1 text-[#E5484D]">*</span>
      </label>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        {FEE_OPTIONS.map((opt) => {
          const selected = value === opt.value;
          const activeStyles =
            opt.value === 'yes'
              ? 'border-[#E5484D] bg-[#FEF3F2] text-[#101B36]'
              : opt.value === 'unsure'
              ? 'border-[#F2A93B] bg-[#FFFAEB] text-[#101B36]'
              : 'border-[#315EF5] bg-[#EEF3FF] text-[#101B36]';

          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              aria-pressed={selected}
              className={cn(
                'rounded-lg border p-3 text-left transition-[transform,border-color,background-color] duration-150 active:scale-[0.99] motion-reduce:transform-none cursor-pointer',
                selected
                  ? activeStyles
                  : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-[#CBD5E1] hover:bg-[#F8FAFC]'
              )}
            >
              <span className="block text-xs font-bold text-[#101B36]">{opt.label}</span>
              <span className="mt-0.5 block text-[11px] text-[#64748B]">{opt.sub}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
