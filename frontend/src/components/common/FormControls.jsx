import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Eye, EyeOff } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

function FieldLabel({ label, required, optional, htmlFor, rightElement }) {
  if (!label) return null;
  return (
    <div className="flex items-center justify-between gap-2 mb-1.5">
      <Label htmlFor={htmlFor} className="text-xs font-medium text-foreground">
        {label}
        {required && <span className="text-[var(--risk-high)] ml-1">*</span>}
        {optional && !required && (
          <span className="font-normal ml-1.5 text-muted-foreground/75">(Optional)</span>
        )}
      </Label>
      {rightElement}
    </div>
  );
}

function FieldError({ error }) {
  return (
    <AnimatePresence initial={false}>
      {error && (
        <motion.p
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
          className="text-xs text-[var(--risk-high)] mt-1.5"
        >
          {error}
        </motion.p>
      )}
    </AnimatePresence>
  );
}

export function FormInput({
  id,
  label,
  required,
  optional,
  error,
  hint,
  icon: Icon,
  type = 'text',
  className = '',
  ...props
}) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === 'password';
  const resolvedType = isPassword ? (showPassword ? 'text' : 'password') : type;

  return (
    <div className={className}>
      <FieldLabel label={label} required={required} optional={optional} htmlFor={id} />
      <div className="relative group">
        {Icon && (
          <Icon className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none z-10 text-muted-foreground transition-colors group-focus-within:text-[var(--brand-primary)]" />
        )}
        <Input
          id={id}
          type={resolvedType}
          aria-invalid={Boolean(error)}
          className={`h-10 bg-background border-[var(--border-strong)] text-foreground placeholder:text-[var(--text-subtle)] transition-[border-color,box-shadow,background-color] duration-180 focus-visible:border-[var(--brand-primary)] focus-visible:ring-[var(--brand-primary)]/20 ${
            Icon ? 'pl-9' : 'px-3.5'
          } ${isPassword ? 'pr-10' : 'pr-3.5'} ${
            error ? 'border-[var(--risk-high)] focus-visible:border-[var(--risk-high)] focus-visible:ring-[var(--risk-high)]/25' : ''
          }`}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground transition-colors"
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        )}
      </div>
      <FieldError error={error} />
      {hint && !error && <p className="text-xs text-muted-foreground/85 mt-1.5">{hint}</p>}
    </div>
  );
}

export function FormSelect({
  id,
  label,
  required,
  optional,
  error,
  options = [],
  value,
  onChange,
  placeholder = 'Select an option',
  className = '',
}) {
  return (
    <div className={className}>
      <FieldLabel label={label} required={required} optional={optional} htmlFor={id} />
      <Select
        value={value}
        onValueChange={(val) => {
          if (onChange) onChange({ target: { value: val } });
        }}
      >
        <SelectTrigger
          id={id}
          className="w-full h-10 bg-background border-[var(--border-strong)] text-foreground transition-[border-color,box-shadow] duration-180 focus:ring-[var(--brand-primary)]/20 focus:border-[var(--brand-primary)]"
        >
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent className="bg-card border-[var(--border-strong)] text-foreground">
          {options.map((opt) => {
            const val = typeof opt === 'string' ? opt : opt.value;
            const lbl = typeof opt === 'string' ? opt : opt.label;
            return (
              <SelectItem key={val} value={val} className="focus:bg-secondary focus:text-[var(--brand-primary)]">
                {lbl}
              </SelectItem>
            );
          })}
        </SelectContent>
      </Select>
      <FieldError error={error} />
    </div>
  );
}

export function FormTextarea({
  id,
  label,
  required,
  optional,
  error,
  hint,
  maxLength,
  value = '',
  rows = 4,
  className = '',
  ...props
}) {
  return (
    <div className={className}>
      <FieldLabel
        label={label}
        required={required}
        optional={optional}
        htmlFor={id}
        rightElement={
          maxLength ? (
            <span className="text-[11px] font-mono text-muted-foreground">
              {value.length}/{maxLength}
            </span>
          ) : (
            <span className="text-[11px] font-mono text-muted-foreground">{value.length} chars</span>
          )
        }
      />
      <Textarea
        id={id}
        rows={rows}
        maxLength={maxLength}
        value={value}
        aria-invalid={Boolean(error)}
        className={`bg-background border-[var(--border-strong)] text-foreground placeholder:text-[var(--text-subtle)] p-3.5 leading-relaxed transition-[border-color,box-shadow,background-color] duration-180 focus-visible:border-[var(--brand-primary)] focus-visible:ring-[var(--brand-primary)]/20 ${
          error ? 'border-[var(--risk-high)] focus-visible:border-[var(--risk-high)] focus-visible:ring-[var(--risk-high)]/25' : ''
        }`}
        {...props}
      />
      <FieldError error={error} />
      {hint && !error && <p className="text-xs text-muted-foreground/85 mt-1.5">{hint}</p>}
    </div>
  );
}
