import React, { useEffect } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Clock,
  Info,
  Loader2,
  X,
  XCircle,
} from 'lucide-react';
import { StatusTone } from '../styles/tokens';
import { ScopeFlag, ScreenId } from '../types';
import { useAppState } from '../app/AppStateContext';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className = '',
  children,
  ...props
}: ButtonProps) {
  const base =
    'inline-flex items-center justify-center gap-2 font-medium rounded-lg motion-safe:transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#285B3B] focus-visible:ring-2 focus-visible:ring-[#FFFEFA]';
  const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
    primary: 'bg-[#285B3B] text-[#FFFEFA] hover:bg-[#1D472D]',
    secondary: 'bg-[#F5F1E5] text-[#1D472D] border border-[#CFD2C4] hover:bg-[#EAE3D0]',
    outline: 'bg-white text-[#252B25] border border-[#808879] hover:bg-[#F7F7F3]',
    ghost: 'bg-transparent text-[#252B25] hover:bg-[#F5F1E5]',
    danger: 'bg-[#A32A24] text-white hover:bg-[#85221D]',
  };
  const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
    sm: 'text-xs px-3 py-2 min-h-[34px]',
    md: 'text-sm px-4 py-2.5 min-h-[40px]',
    lg: 'text-sm px-6 py-3 min-h-[44px]',
  };
  return (
    <button
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`${base} ${variants[variant]} disabled:border-[#808879] disabled:bg-[#E8EAE2] disabled:text-[#50594E] ${sizes[size]} ${className}`}
      {...props}
    >
      {loading && <Loader2 aria-hidden="true" className="w-3.5 h-3.5 motion-safe:animate-spin shrink-0" />}
      {children}
    </button>
  );
}

interface FieldProps {
  label: string;
  htmlFor?: string;
  error?: string;
  helper?: string;
  required?: boolean;
  children: React.ReactNode;
}

export function FormField({ label, htmlFor, error, helper, required, children }: FieldProps) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-medium text-[#252B25]">
        {label}
        {required && <span className="text-[#C34740] ml-0.5">*</span>}
      </label>
      {children}
      {error && (
        <p className="text-xs text-[#A32A24] flex items-center gap-1" role="alert">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      )}
      {!error && helper && <p className="text-xs text-[#5A6258]">{helper}</p>}
    </div>
  );
}

export const inputClassName =
  'w-full rounded-lg border border-[#CFD2C4] bg-white px-3.5 py-2.5 text-sm text-[#252B25] placeholder:text-[#7D857B] focus:border-[#285B3B] focus:outline-none focus:ring-2 focus:ring-[#285B3B]/15 disabled:bg-[#F7F7F3]';

export function StatusBadge({
  label,
  tone = 'neutral',
}: {
  label: string;
  tone?: StatusTone;
}) {
  const styles: Record<StatusTone, string> = {
    success: 'bg-[#ECFDF3] text-[#156839] border-[#B7E4C7]',
    warning: 'bg-[#FEF6E7] text-[#945608] border-[#F7D89C]',
    danger: 'bg-[#FDF0EF] text-[#A32A24] border-[#F2B8B5]',
    info: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]',
    neutral: 'bg-[#F7F7F3] text-[#3F463D] border-[#E4E5DC]',
  };
  const Icon =
    tone === 'success'
      ? CheckCircle2
      : tone === 'warning'
        ? Clock
        : tone === 'danger'
          ? XCircle
          : Info;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${styles[tone]}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{label}</span>
    </span>
  );
}

export function toneForStatus(status: string): StatusTone {
  const s = status.toLowerCase();
  if (
    s.includes('approved') ||
    s.includes('delivered') ||
    s.includes('paid') ||
    s.includes('active') ||
    s.includes('published') ||
    s.includes('recorded')
  ) {
    return 'success';
  }
  if (
    s.includes('pending') ||
    s.includes('processing') ||
    s.includes('estimated') ||
    s.includes('correction') ||
    s.includes('draft') ||
    s.includes('warning') ||
    s.includes('dispatched')
  ) {
    return 'warning';
  }
  if (
    s.includes('declined') ||
    s.includes('rejected') ||
    s.includes('failed') ||
    s.includes('reversed') ||
    s.includes('suspended') ||
    s.includes('revoked') ||
    s.includes('cancelled') ||
    s.includes('refunded')
  ) {
    return 'danger';
  }
  return 'neutral';
}

export function StatCard({
  label,
  value,
  hint,
  mono = true,
}: {
  label: string;
  value: string | number;
  hint?: string;
  mono?: boolean;
}) {
  return (
    <div className="rounded-xl border border-[#E4E5DC] bg-white p-5">
      <p className="text-xs font-medium uppercase tracking-wider text-[#5A6258]">{label}</p>
      <p
        className={`mt-2 text-2xl font-semibold text-[#1D472D] ${
          mono ? 'tabular-nums font-mono' : ''
        }`}
      >
        {value}
      </p>
      {hint && <p className="mt-1.5 text-xs text-[#5A6258]">{hint}</p>}
    </div>
  );
}

export function PageHeader({
  screenId,
  scope,
  title,
  subtitle,
  actions,
}: {
  screenId?: ScreenId;
  scope?: ScopeFlag;
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div
      data-screen-id={screenId}
      data-scope={scope}
      className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-[#E4E5DC] pb-5 mb-6"
    >
      <div className="space-y-1.5">
        <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#1D472D] leading-tight">
          {title}
        </h1>
        {subtitle && <p className="text-sm text-[#5A6258] max-w-2xl">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
    </div>
  );
}

export function Breadcrumbs({
  items,
  onNavigate,
}: {
  items: { label: string; to?: string }[];
  onNavigate: (to: string) => void;
}) {
  return (
    <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-[#5A6258]">
      {items.map((item, idx) => (
        <React.Fragment key={`${item.label}-${idx}`}>
          {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-[#8E968B]" />}
          {item.to && idx < items.length - 1 ? (
            <button
              type="button"
              onClick={() => onNavigate(item.to!)}
              className="hover:text-[#1D472D] underline-offset-2 hover:underline cursor-pointer"
            >
              {item.label}
            </button>
          ) : (
            <span className="font-medium text-[#252B25]">{item.label}</span>
          )}
        </React.Fragment>
      ))}
    </nav>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  icon,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-[#E4E5DC] bg-white px-6 py-12 text-center">
      {icon && (
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#F5F1E5] text-[#285B3B]">
          {icon}
        </div>
      )}
      <h3 className="font-editorial text-xl font-semibold text-[#1D472D]">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm text-[#5A6258]">{description}</p>
      {actionLabel && onAction && (
        <div className="mt-5">
          <Button onClick={onAction}>{actionLabel}</Button>
        </div>
      )}
    </div>
  );
}

export function GovernanceBanner({
  title = 'Illustrative Prototype Notice',
  message,
  tone = 'info',
}: {
  title?: string;
  message: string;
  tone?: 'info' | 'warning';
}) {
  const styles =
    tone === 'warning'
      ? 'border-[#F7D89C] bg-[#FEF6E7] text-[#7A4606]'
      : 'border-[#E4E5DC] bg-[#F5F1E5] text-[#252B25]';
  return (
    <div className={`rounded-xl border px-4 py-3 text-xs leading-relaxed ${styles}`}>
      <span className="font-semibold">{title}: </span>
      <span>{message}</span>
    </div>
  );
}

export function Modal({
  open,
  title,
  onClose,
  children,
  footer,
  variant = 'default',
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  variant?: 'default' | 'responsive-editor';
}) {
  const responsiveEditor = variant === 'responsive-editor';

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open || !responsiveEditor) return;
    const previousOverflow = document.body.style.overflow;
    const previousRootOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
      document.documentElement.style.overflow = previousRootOverflow;
    };
  }, [open, responsiveEditor]);

  if (!open) return null;

  return (
    <div
      className={
        responsiveEditor
          ? 'fixed inset-0 z-50 flex items-stretch justify-center bg-black/45 p-0 lg:items-center lg:p-4'
          : 'fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4'
      }
      role="dialog"
      aria-modal="true"
      aria-labelledby="nf-modal-title"
    >
      <div
        className={
          responsiveEditor
            ? 'flex h-[100dvh] w-full flex-col overflow-hidden border border-[#E4E5DC] bg-white shadow-xl lg:h-[min(92dvh,920px)] lg:max-w-5xl lg:rounded-2xl'
            : 'w-full max-w-lg rounded-2xl border border-[#E4E5DC] bg-white shadow-xl'
        }
      >
        <div
          data-modal-header={responsiveEditor ? 'sticky' : undefined}
          className={
            responsiveEditor
              ? 'sticky top-0 z-10 flex shrink-0 items-center justify-between border-b border-[#E4E5DC] bg-white px-4 py-3 sm:px-6 lg:px-7'
              : 'flex items-center justify-between border-b border-[#E4E5DC] px-5 py-4'
          }
        >
          <h2
            id="nf-modal-title"
            className={
              responsiveEditor
                ? 'min-w-0 flex-1 break-words pr-3 font-editorial text-lg font-semibold text-[#1D472D]'
                : 'font-editorial text-lg font-semibold text-[#1D472D]'
            }
          >
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className={
              responsiveEditor
                ? 'grid min-h-11 min-w-11 shrink-0 place-items-center rounded-lg text-[#5A6258] hover:bg-[#F5F1E5] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#285B3B] cursor-pointer'
                : 'rounded-lg p-1.5 text-[#5A6258] hover:bg-[#F5F1E5] cursor-pointer'
            }
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div
          data-modal-scroll={responsiveEditor ? 'true' : undefined}
          className={
            responsiveEditor
              ? 'min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 text-sm text-[#252B25] sm:px-6 lg:px-7'
              : 'max-h-[70vh] overflow-y-auto px-5 py-4 text-sm text-[#252B25]'
          }
        >
          {children}
        </div>
        {footer && (
          <div
            data-modal-footer={responsiveEditor ? 'sticky' : undefined}
            className={
              responsiveEditor
                ? 'sticky bottom-0 z-10 flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[#E4E5DC] bg-white px-4 py-3 sm:px-6 lg:px-7'
                : 'flex flex-wrap items-center justify-end gap-2.5 border-t border-[#E4E5DC] px-5 py-3.5'
            }
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function ToastHost() {
  const { toasts, dismissToast } = useAppState();
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="nf-toast-host fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="flex items-start gap-3 rounded-xl border border-[#CFD2C4] bg-[#FFFEFA] p-3.5 shadow-lg"
        >
          <div className="flex-1 text-sm">
            <p className="font-semibold text-[#1D472D]">{toast.title}</p>
            {toast.description && <p className="mt-0.5 text-xs text-[#5A6258]">{toast.description}</p>}
          </div>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            className="rounded p-1 text-[#5A6258] hover:bg-[#F5F1E5] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
