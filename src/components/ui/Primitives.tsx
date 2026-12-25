import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  FileEdit,
  AlertCircle,
  Send,
  ShieldCheck,
  XCircle,
  ArrowRightLeft,
  Landmark,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { getStatusVisualMeta } from '../../lib/validation';
import type { ApplicationStatus } from '../../types/grant';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}

export function Button({
  className,
  variant = 'primary',
  size = 'md',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 font-medium transition-colors duration-150 whitespace-nowrap shrink-0 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer',
        size === 'sm' && 'px-3.5 py-2 text-xs min-h-[36px]',
        size === 'md' && 'px-5 py-2.5 text-sm min-h-[42px]',
        size === 'lg' && 'px-7 py-3.5 text-sm min-h-[48px]',
        variant === 'primary' && 'bg-[#14452F] text-[#FAF8F4] hover:bg-[#0E3222]',
        variant === 'secondary' && 'bg-[#F0ECE3] text-[#1C1A17] hover:bg-[#E5DFD3]',
        variant === 'outline' && 'border border-[#C9C1B3] text-[#1C1A17] bg-transparent hover:bg-[#F0ECE3]',
        variant === 'ghost' && 'text-[#1C1A17] hover:bg-[#F0ECE3]',
        variant === 'danger' && 'bg-[#7D2626] text-[#FAF8F4] hover:bg-[#621E1E]',
        className
      )}
      {...props}
    />
  );
}

export function FieldLabel({
  htmlFor,
  required,
  children,
  hint,
}: {
  htmlFor?: string;
  required?: boolean;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <div className="mb-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-medium text-[#1C1A17]">
        {children}
        {required && <span className="text-[#7D2626] ml-0.5">*</span>}
      </label>
      {hint && <p className="text-xs text-[#5C564D] mt-0.5">{hint}</p>}
    </div>
  );
}

export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="text-xs text-[#7D2626] mt-1.5 flex items-center gap-1">
      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
      <span>{message}</span>
    </p>
  );
}

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        'w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white border border-[#C9C1B3] text-[#1C1A17] placeholder:text-[#8B8378] focus:border-[#14452F] transition-colors',
        className
      )}
      {...props}
    />
  )
);
Input.displayName = 'Input';

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        'w-full px-3.5 py-3 text-sm bg-white border border-[#C9C1B3] text-[#1C1A17] placeholder:text-[#8B8378] focus:border-[#14452F] transition-colors leading-relaxed',
        className
      )}
      {...props}
    />
  )
);
Textarea.displayName = 'Textarea';

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, children, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        'w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white border border-[#C9C1B3] text-[#1C1A17] focus:border-[#14452F] transition-colors',
        className
      )}
      {...props}
    >
      {children}
    </select>
  )
);
Select.displayName = 'Select';

/**
 * Clean unboxed / hairline typographic status indicator (no garish capsule pills).
 * Always pairs color with explicit icon + text label for color-blind accessibility.
 */
export function StatusText({ status, className }: { status: ApplicationStatus; className?: string }) {
  const meta = getStatusVisualMeta(status);
  const Icon =
    status === 'Draft'
      ? FileEdit
      : status === 'Submitted'
        ? Send
        : status === 'Under Review'
          ? Clock
          : status === 'Additional Information Required'
            ? AlertCircle
            : status === 'Verification in Progress'
              ? ShieldCheck
              : status === 'Approved'
                ? CheckCircle2
                : status === 'Not Approved'
                  ? XCircle
                  : status === 'Award Processing'
                    ? ArrowRightLeft
                    : Landmark;

  return (
    <span className={cn('inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap', meta.textClass, className)}>
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}

/**
 * Resilient image component satisfying Zero-Broken-Image Policy.
 */
export function SafeImage({
  src,
  alt,
  className,
  fallbackTitle,
}: {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={cn(
          'bg-gradient-to-br from-[#F0ECE3] via-[#E7E1D5] to-[#DFD9CE] flex flex-col items-center justify-center p-6 text-center text-[#5C564D]',
          className
        )}
        role="img"
        aria-label={alt}
      >
        <Landmark className="w-8 h-8 mb-2 text-[#14452F]/60" />
        <span className="text-xs font-serif text-[#1C1A17]">{fallbackTitle || alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  align = 'left',
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: 'left' | 'center';
  className?: string;
}) {
  return (
    <div
      className={cn(
        align === 'center' ? 'text-center mx-auto max-w-2xl' : 'max-w-2xl',
        className
      )}
    >
      {eyebrow && (
        <p className="text-xs font-medium tracking-wider text-[#8C6A2E] mb-3">
          {eyebrow}
        </p>
      )}
      <h2 className="font-serif text-3xl md:text-4xl font-medium text-[#1C1A17] tracking-tight leading-[1.16]">
        {title}
      </h2>
      {description && (
        <p className="mt-4 text-base text-[#5C564D] leading-relaxed">
          {description}
        </p>
      )}
    </div>
  );
}
