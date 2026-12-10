import React, { useState } from 'react';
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
      <Label htmlFor={htmlFor} className="text-xs font-medium text-[#F2F6F5]">
        {label}
        {required && <span className="text-[#FF4D6A] ml-1">*</span>}
        {optional && !required && (
          <span className="font-normal ml-1.5 text-[#8F9FA6]/75">(Optional)</span>
        )}
      </Label>
      {rightElement}
    </div>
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
      <div className="relative">
        {Icon && (
          <Icon className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none z-10 text-[#8F9FA6]" />
        )}
        <Input
          id={id}
          type={resolvedType}
          aria-invalid={Boolean(error)}
          className={`h-10 bg-[#080B0E] border-[#8F9FA6]/25 text-[#F2F6F5] placeholder:text-[#586972] transition-colors focus-visible:border-[#2EF2B8] focus-visible:ring-[#2EF2B8]/25 ${
            Icon ? 'pl-9' : 'px-3.5'
          } ${isPassword ? 'pr-10' : 'pr-3.5'} ${
            error ? 'border-[#FF4D6A] focus-visible:border-[#FF4D6A] focus-visible:ring-[#FF4D6A]/25' : ''
          }`}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#8F9FA6] hover:text-[#F2F6F5] transition-colors"
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        )}
      </div>
      {error && <p className="text-xs text-[#FF4D6A] mt-1.5">{error}</p>}
      {hint && !error && <p className="text-xs text-[#8F9FA6]/85 mt-1.5">{hint}</p>}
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
          className="w-full h-10 bg-[#080B0E] border-[#8F9FA6]/25 text-[#F2F6F5] focus:ring-[#2EF2B8]/25 focus:border-[#2EF2B8]"
        >
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent className="bg-[#0E1318] border-[#8F9FA6]/25 text-[#F2F6F5]">
          {options.map((opt) => {
            const val = typeof opt === 'string' ? opt : opt.value;
            const lbl = typeof opt === 'string' ? opt : opt.label;
            return (
              <SelectItem key={val} value={val} className="focus:bg-[#141B22] focus:text-[#2EF2B8]">
                {lbl}
              </SelectItem>
            );
          })}
        </SelectContent>
      </Select>
      {error && <p className="text-xs text-[#FF4D6A] mt-1.5">{error}</p>}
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
            <span className="text-[11px] font-mono text-[#8F9FA6]">
              {value.length}/{maxLength}
            </span>
          ) : (
            <span className="text-[11px] font-mono text-[#8F9FA6]">{value.length} chars</span>
          )
        }
      />
      <Textarea
        id={id}
        rows={rows}
        maxLength={maxLength}
        value={value}
        aria-invalid={Boolean(error)}
        className={`bg-[#080B0E] border-[#8F9FA6]/25 text-[#F2F6F5] placeholder:text-[#586972] p-3.5 leading-relaxed transition-colors focus-visible:border-[#2EF2B8] focus-visible:ring-[#2EF2B8]/25 ${
          error ? 'border-[#FF4D6A] focus-visible:border-[#FF4D6A] focus-visible:ring-[#FF4D6A]/25' : ''
        }`}
        {...props}
      />
      {error && <p className="text-xs text-[#FF4D6A] mt-1.5">{error}</p>}
      {hint && !error && <p className="text-xs text-[#8F9FA6]/85 mt-1.5">{hint}</p>}
    </div>
  );
}
