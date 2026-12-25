import React, { useEffect, useRef, useState } from 'react';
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
  variant?: 'primary' | 'gold' | 'secondary' | 'outline' | 'outlineLight' | 'ghost' | 'danger';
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
        'inline-flex items-center justify-center gap-2 font-medium rounded-sm transition-all duration-150 ease-out active:scale-[0.985] whitespace-nowrap shrink-0 disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 cursor-pointer',
        size === 'sm' && 'px-3.5 py-2 text-xs min-h-[36px]',
        size === 'md' && 'px-5 py-2.5 text-sm min-h-[42px]',
        size === 'lg' && 'px-7 py-3.5 text-sm min-h-[48px] tracking-[0.01em]',
        variant === 'primary' &&
          'bg-[#12402C] text-[#FAF7F1] hover:bg-[#0B2B1E] shadow-[0_1px_2px_rgba(11,43,30,0.2)] hover:shadow-[0_6px_16px_rgba(11,43,30,0.18)]',
        variant === 'gold' &&
          'bg-[#B08A42] text-[#0B2B1E] font-semibold hover:bg-[#C29C52] shadow-[0_1px_2px_rgba(11,43,30,0.2)] hover:shadow-[0_8px_22px_rgba(176,138,66,0.28)]',
        variant === 'secondary' &&
          'bg-[#F1ECE1] text-[#191714] hover:bg-[#E5DEC9]',
        variant === 'outline' &&
          'border border-[#C5BBA9] text-[#191714] bg-transparent hover:bg-[#F1ECE1] hover:border-[#9E9381]',
        variant === 'outlineLight' &&
          'border border-[#FAF7F1]/35 text-[#FAF7F1] bg-transparent hover:bg-[#FAF7F1]/10 hover:border-[#D9BF84]',
        variant === 'ghost' &&
          'text-[#191714] hover:bg-[#F1ECE1]',
        variant === 'danger' &&
          'bg-[#7D2626] text-[#FAF7F1] hover:bg-[#621E1E]',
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
      <label htmlFor={htmlFor} className="block text-sm font-medium text-[#191714]">
        {children}
        {required && <span className="text-[#7D2626] ml-0.5">*</span>}
      </label>
      {hint && <p className="text-xs text-[#5A5349] mt-0.5 leading-relaxed">{hint}</p>}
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
        'w-full min-h-[44px] px-3.5 py-2.5 text-sm rounded-sm bg-white border border-[#C5BBA9] text-[#191714] placeholder:text-[#8A8073] focus:border-[#12402C] focus:ring-1 focus:ring-[#12402C]/20 transition-colors',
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
        'w-full px-3.5 py-3 text-sm rounded-sm bg-white border border-[#C5BBA9] text-[#191714] placeholder:text-[#8A8073] focus:border-[#12402C] focus:ring-1 focus:ring-[#12402C]/20 transition-colors leading-relaxed',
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
        'w-full min-h-[44px] px-3.5 py-2.5 text-sm rounded-sm bg-white border border-[#C5BBA9] text-[#191714] focus:border-[#12402C] focus:ring-1 focus:ring-[#12402C]/20 transition-colors',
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
          'bg-gradient-to-br from-[#F1ECE1] via-[#E8E0D1] to-[#DDD5C7] flex flex-col items-center justify-center p-6 text-center text-[#5A5349]',
          className
        )}
        role="img"
        aria-label={alt}
      >
        <Landmark className="w-8 h-8 mb-2 text-[#12402C]/60" />
        <span className="text-xs font-serif text-[#191714]">{fallbackTitle || alt}</span>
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
  tone = 'light',
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: 'left' | 'center';
  tone?: 'light' | 'dark';
  className?: string;
}) {
  const isDark = tone === 'dark';
  return (
    <div
      className={cn(
        align === 'center' ? 'text-center mx-auto max-w-2xl' : 'max-w-2xl',
        className
      )}
    >
      {eyebrow && (
        <p
          className={cn(
            'text-xs font-medium tracking-[0.14em] uppercase mb-3',
            isDark ? 'text-[#D9BF84]' : 'text-[#916E2F]'
          )}
        >
          {eyebrow}
        </p>
      )}
      <h2
        className={cn(
          'font-serif text-3xl md:text-[2.5rem] font-medium tracking-tight leading-[1.12]',
          isDark ? 'text-[#FAF7F1]' : 'text-[#191714]'
        )}
      >
        {title}
      </h2>
      {description && (
        <p
          className={cn(
            'mt-4 text-base leading-relaxed',
            isDark ? 'text-[#CFE0D5]' : 'text-[#5A5349]'
          )}
        >
          {description}
        </p>
      )}
    </div>
  );
}

/**
 * Lightweight compositor-only scroll reveal respecting prefers-reduced-motion.
 */
export function Reveal({
  children,
  className,
  delayMs = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      data-visible={visible ? 'true' : 'false'}
      style={delayMs ? { transitionDelay: `${delayMs}ms` } : undefined}
      className={cn('cm-reveal', className)}
    >
      {children}
    </div>
  );
}
