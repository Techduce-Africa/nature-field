import React, { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, Inbox, Loader2, RefreshCw, X } from 'lucide-react';
import { useRouter } from '../../app/router';
import { Button } from '../../components/ui';
import { errorText, isStatus } from './api';

export const inputClass = 'w-full rounded-lg border border-[#C9CDBF] bg-white px-3 py-2.5 text-sm text-[#1F241F] placeholder:text-[#8A9186] focus:border-[#285B3B] focus:outline-none focus:ring-2 focus:ring-[#285B3B]/20 disabled:bg-[#F1F2EC]';

// Only a session that previously loaded data can be reported as expired.
let sessionVerified = false;

export function useLoad<T>(load: () => Promise<T>, deps: React.DependencyList, signIn = '/admin/auth') {
  const { navigate, pathname, search, hash } = useRouter();
  const [data, setData] = useState<T>();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true);
    load().then(result => { if (active) { sessionVerified = true; setData(result); setError(''); } }).catch((failure: unknown) => {
      if (!active) return;
      if (isStatus(failure, 401)) {
        const next = pathname === '/admin/dashboard' ? '/admin' : pathname === '/distributor/dashboard' ? '/distributor' : pathname;
        navigate(`${signIn}?next=${encodeURIComponent(next + search + hash)}${sessionVerified ? '&reason=expired' : ''}`, true);
      }
      else setError(errorText(failure, 'This information could not be loaded.'));
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  return { data, setData, error, loading, reload: useCallback(() => setTick(n => n + 1), []) };
}

type Notice = { id: number; tone: 'success' | 'error'; text: string };
const NoticeContext = createContext<(tone: Notice['tone'], text: string) => void>(() => undefined);
export const useNotice = () => useContext(NoticeContext);

export function NoticeProvider({ children }: { children: React.ReactNode }) {
  const [notices, setNotices] = useState<Notice[]>([]);
  const push = useCallback((tone: Notice['tone'], text: string) => {
    const id = Date.now() + Math.random();
    setNotices(list => [...list.slice(-3), { id, tone, text }]);
    window.setTimeout(() => setNotices(list => list.filter(n => n.id !== id)), tone === 'error' ? 9000 : 4500);
  }, []);
  return (
    <NoticeContext.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed bottom-4 right-4 z-[70] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2" aria-live="polite">
        {notices.map(n => (
          <div key={n.id} role={n.tone === 'error' ? 'alert' : 'status'}
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border p-3 text-sm shadow-lg ${n.tone === 'error' ? 'border-[#F0C9C5] bg-[#FDF0EF] text-[#7A1F1A]' : 'border-[#CFE0C9] bg-[#F1F7EE] text-[#1D472D]'}`}>
            {n.tone === 'error' ? <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0" /> : <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0" />}
            <span className="flex-1">{n.text}</span>
            <button type="button" aria-label="Dismiss" onClick={() => setNotices(list => list.filter(x => x.id !== n.id))}><X aria-hidden className="size-4" /></button>
          </div>
        ))}
      </div>
    </NoticeContext.Provider>
  );
}

export function PageHeader({ eyebrow, title, description, actions }: { eyebrow?: string; title: string; description?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <header className="flex flex-col gap-4 border-b border-[#E4E5DC] pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6F734B]">{eyebrow}</p>}
        <h1 className="mt-1 font-editorial text-2xl font-semibold text-[#1D472D] sm:text-3xl">{title}</h1>
        {description && <p className="mt-1.5 max-w-3xl text-sm leading-6 text-[#5A6258]">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

export function Card({ title, description, actions, children, className = '', padded = true }: {
  title?: React.ReactNode; description?: React.ReactNode; actions?: React.ReactNode; children: React.ReactNode; className?: string; padded?: boolean;
}) {
  return (
    <section className={`min-w-0 rounded-2xl border border-[#E4E5DC] bg-white shadow-[0_1px_2px_rgba(29,71,45,0.04)] ${className}`}>
      {(title || actions) && (
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EEEFE8] px-5 py-4">
          <div>
            {title && <h2 className="text-sm font-semibold text-[#1F241F]">{title}</h2>}
            {description && <p className="mt-0.5 text-xs leading-5 text-[#5A6258]">{description}</p>}
          </div>
          {actions}
        </div>
      )}
      <div className={padded ? 'p-5' : ''}>{children}</div>
    </section>
  );
}

const tones = {
  green: 'bg-[#E8F1E4] text-[#1D5A31] ring-[#BFD8B5]',
  amber: 'bg-[#FDF3DD] text-[#7A4D05] ring-[#EED29A]',
  red: 'bg-[#FBE9E7] text-[#8F231D] ring-[#EFC2BD]',
  blue: 'bg-[#E7EFF8] text-[#1E4C7A] ring-[#BCD0E6]',
  grey: 'bg-[#F0F1EC] text-[#4A5248] ring-[#D6D9CF]',
};
export type Tone = keyof typeof tones;
export function Badge({ tone = 'grey', children }: { tone?: Tone; children: React.ReactNode }) {
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${tones[tone]}`}>{children}</span>;
}
export const statusTone: Record<string, Tone> = {
  active: 'green', published: 'green', fulfilled: 'green', in: 'green', approved: 'blue', scheduled: 'blue',
  submitted: 'amber', draft: 'grey', low: 'amber', suspended: 'red', rejected: 'red', out: 'red', cancelled: 'grey', archived: 'grey',
  public: 'green', private: 'grey', inactive: 'grey',
  pending_payment: 'amber', awaiting: 'amber', paid: 'green', processing: 'blue', shipped: 'blue', delivered: 'green', failed: 'red', refunded: 'grey',
  open: 'amber', answered: 'blue', closed: 'grey', pending: 'amber', available: 'green', reversed: 'grey',
  under_review: 'blue', correction_requested: 'amber', invited: 'amber', verified: 'green', accepted: 'green', not_required: 'grey',
};
export const stockLabel: Record<string, string> = { in: 'In stock', low: 'Low stock', out: 'Out of stock' };
export function StatusBadge({ status, label }: { status: string; label?: string }) {
  return <Badge tone={statusTone[status] ?? 'grey'}>{label ?? status.charAt(0).toUpperCase() + status.slice(1)}</Badge>;
}

export function Metric({ label, value, hint, icon: Icon, tone = 'green' }: { label: string; value: React.ReactNode; hint?: React.ReactNode; icon?: React.ElementType; tone?: Tone }) {
  return (
    <div className="rounded-2xl border border-[#E4E5DC] bg-white p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-[#5A6258]">{label}</p>
        {Icon && <span className={`grid size-8 place-items-center rounded-lg ring-1 ring-inset ${tones[tone]}`}><Icon aria-hidden className="size-4" /></span>}
      </div>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-[#1F241F] tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-[#6F786D]">{hint}</p>}
    </div>
  );
}

export function Loading({ label = 'Loading…', rows = 4 }: { label?: string; rows?: number }) {
  return (
    <div role="status" aria-label={label} className="space-y-3 rounded-2xl border border-[#E4E5DC] bg-white p-5">
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }, (_, i) => <div key={i} className="h-10 animate-pulse rounded-lg bg-[#F0F1EC]" style={{ opacity: 1 - i * 0.15 }} />)}
    </div>
  );
}

export function ErrorPanel({ message, retry }: { message: string; retry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col gap-3 rounded-2xl border border-[#F0C9C5] bg-[#FDF6F5] p-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3 text-sm text-[#7A1F1A]"><AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0" />{message}</div>
      {retry && <Button size="sm" variant="outline" onClick={retry}><RefreshCw aria-hidden className="size-3.5" />Try again</Button>}
    </div>
  );
}

export function Empty({ icon: Icon = Inbox, title, text, action }: { icon?: React.ElementType; title: string; text?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#D6D9CF] bg-[#FBFBF8] px-6 py-12 text-center">
      <span className="grid size-12 place-items-center rounded-2xl bg-[#EDF2E8] text-[#285B3B]"><Icon aria-hidden className="size-6" /></span>
      <p className="mt-4 text-sm font-semibold text-[#1F241F]">{title}</p>
      {text && <p className="mt-1 max-w-md text-sm text-[#5A6258]">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Field({ label, hint, error, children, htmlFor }: { label: string; hint?: React.ReactNode; error?: string; children: React.ReactNode; htmlFor?: string }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block text-xs font-semibold text-[#2F362F]">{label}</label>
      {children}
      {error ? <p role="alert" className="mt-1 text-xs text-[#A32A24]">{error}</p> : hint ? <p className="mt-1 text-xs text-[#6F786D]">{hint}</p> : null}
    </div>
  );
}

export function TextInput({ label, hint, error, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: React.ReactNode; error?: string }) {
  const id = useId();
  return <Field label={label} hint={hint} error={error} htmlFor={id}><input id={id} className={inputClass} aria-invalid={!!error || undefined} {...props} /></Field>;
}
export function TextArea({ label, hint, error, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; hint?: React.ReactNode; error?: string }) {
  const id = useId();
  return <Field label={label} hint={hint} error={error} htmlFor={id}><textarea id={id} className={`${inputClass} min-h-24`} aria-invalid={!!error || undefined} {...props} /></Field>;
}
export function Select({ label, hint, children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement> & { label: string; hint?: React.ReactNode }) {
  const id = useId();
  return <Field label={label} hint={hint} htmlFor={id}><select id={id} className={inputClass} {...props}>{children}</select></Field>;
}
export function Toggle({ checked, onChange, label, description }: { checked: boolean; onChange: (value: boolean) => void; label: string; description?: string }) {
  return (
    <div className={`rounded-xl border p-3.5 transition-colors ${checked ? 'border-[#9EBF9A] bg-[#F5FAF3]' : 'border-[#E4E5DC] bg-white'}`}>
      <label className="flex cursor-pointer items-start justify-between gap-4">
        <span>
          <span className="flex items-center gap-1.5">
            <span className="text-sm font-semibold text-[#1F241F]">{label}</span>
            <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide transition-colors ${checked ? 'bg-[#285B3B] text-white' : 'bg-[#E4E5DC] text-[#8A9186]'}`}>{checked ? 'On' : 'Off'}</span>
          </span>
          {description && <span className="mt-0.5 block text-xs text-[#5A6258]">{description}</span>}
        </span>
        <button type="button" role="switch" aria-label={label} aria-checked={checked} onClick={() => onChange(!checked)}
          className={`relative mt-0.5 h-6 w-[2.75rem] shrink-0 rounded-full transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#285B3B] ${checked ? 'bg-[#285B3B]' : 'bg-[#C9CDBF]'}`}>
          <span className={`absolute top-[3px] size-[18px] rounded-full bg-white shadow-md transition-transform duration-200 ${checked ? 'translate-x-[1.375rem]' : 'translate-x-[3px]'}`} />
        </button>
      </label>
    </div>
  );
}

export function useDialog(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const node = ref.current;
    node?.querySelector<HTMLElement>('[data-autofocus], input, textarea, select, button')?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.stopPropagation(); closeRef.current(); }
      if (event.key === 'Tab' && node) {
        const items = [...node.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]), textarea, select, [tabindex]:not([tabindex="-1"])')];
        if (!items.length) return;
        const first = items[0], last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = overflow; previous?.focus?.(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  return ref;
}

export function Drawer({ open, title, description, onClose, children, footer, wide }: {
  open: boolean; title: string; description?: React.ReactNode; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode; wide?: boolean;
}) {
  const ref = useDialog(open, onClose);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button type="button" aria-label="Close panel" tabIndex={-1} className="absolute inset-0 bg-[#102b1c]/40 backdrop-blur-[1px]" onClick={onClose} />
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title}
        className={`relative flex h-full w-full flex-col bg-[#FBFBF8] shadow-2xl ${wide ? 'sm:max-w-4xl' : 'sm:max-w-xl'}`}>
        <div className="flex items-start justify-between gap-4 border-b border-[#E4E5DC] bg-white px-5 py-4">
          <div className="min-w-0"><h2 className="truncate text-lg font-semibold text-[#1D472D]">{title}</h2>{description && <p className="mt-0.5 text-xs text-[#5A6258]">{description}</p>}</div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-2 text-[#5A6258] hover:bg-[#F0F1EC]"><X aria-hidden className="size-5" /></button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-[#E4E5DC] bg-white px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}

export function Modal({ open, title, onClose, children, footer }: { open: boolean; title: string; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode }) {
  const ref = useDialog(open, onClose);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] grid place-items-center p-4">
      <button type="button" aria-label="Close dialog" tabIndex={-1} className="absolute inset-0 bg-[#102b1c]/45" onClick={onClose} />
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title} className="relative w-full max-w-md rounded-2xl bg-white shadow-2xl">
        <div className="px-5 pt-5"><h2 className="text-lg font-semibold text-[#1D472D]">{title}</h2></div>
        <div className="px-5 py-4 text-sm text-[#2F362F]">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-[#EEEFE8] px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}

export function Confirm({ open, title, message, confirmLabel, danger, busy, onConfirm, onClose, children }: {
  open: boolean; title: string; message: React.ReactNode; confirmLabel: string; danger?: boolean; busy?: boolean;
  onConfirm: () => void; onClose: () => void; children?: React.ReactNode;
}) {
  return (
    <Modal open={open} title={title} onClose={onClose} footer={<>
      <Button variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
      <Button variant={danger ? 'danger' : 'primary'} loading={busy} onClick={onConfirm}>{confirmLabel}</Button>
    </>}>
      <div className="space-y-4"><div>{message}</div>{children}</div>
    </Modal>
  );
}

export function Table({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <div className="relative overflow-x-auto">
      <table aria-label={label} className="w-full min-w-[640px] border-collapse text-left text-sm">{children}</table>
    </div>
  );
}
export const th = 'border-b border-[#E4E5DC] bg-[#FAFAF7] px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-[#5A6258]';
export const td = 'border-b border-[#F0F1EC] px-4 py-3 align-middle text-[#2F362F]';

export function SortHeader<K extends string>({ label, sortKey, sort, onSort, align }: {
  label: string; sortKey: K; sort: { key: K; dir: 1 | -1 }; onSort: (key: K) => void; align?: 'right';
}) {
  const active = sort.key === sortKey;
  return (
    <th className={`${th} ${align === 'right' ? 'text-right' : ''}`} aria-sort={active ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'}>
      <button type="button" className="inline-flex items-center gap-1 uppercase hover:text-[#1D472D]" onClick={() => onSort(sortKey)}>
        {label}<span aria-hidden className={active ? 'text-[#285B3B]' : 'text-[#B5BAAE]'}>{active && sort.dir === -1 ? '↓' : '↑'}</span>
      </button>
    </th>
  );
}

export function useSorted<T, K extends string>(items: T[], initial: K, read: (item: T, key: K) => string | number, initialDir: 1 | -1 = 1) {
  const [sort, setSort] = useState<{ key: K; dir: 1 | -1 }>({ key: initial, dir: initialDir });
  const sorted = useMemo(() => [...items].sort((a, b) => {
    const x = read(a, sort.key), y = read(b, sort.key);
    return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y))) * sort.dir;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [items, sort]);
  const onSort = (key: K) => setSort(s => ({ key, dir: s.key === key ? (s.dir === 1 ? -1 : 1) : 1 }));
  return { sorted, sort, onSort };
}

export function usePaged<T>(items: T[], size = 20) {
  const [page, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(items.length / size));
  useEffect(() => { if (page > pages) setPage(pages); }, [page, pages]);
  return { page: Math.min(page, pages), pages, setPage, slice: items.slice((Math.min(page, pages) - 1) * size, Math.min(page, pages) * size), total: items.length, size };
}

export function Pager({ page, pages, setPage, total, size }: { page: number; pages: number; setPage: (p: number) => void; total: number; size: number }) {
  if (total <= size) return null;
  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-3 px-4 py-3 text-xs text-[#5A6258]">
      <span>{(page - 1) * size + 1}–{Math.min(page * size, total)} of {total}</span>
      <div className="flex items-center gap-1">
        <Button size="sm" variant="ghost" disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="Previous page"><ChevronLeft aria-hidden className="size-4" /></Button>
        <span className="px-2">Page {page} of {pages}</span>
        <Button size="sm" variant="ghost" disabled={page >= pages} onClick={() => setPage(page + 1)} aria-label="Next page"><ChevronRight aria-hidden className="size-4" /></Button>
      </div>
    </nav>
  );
}

export function Spinner({ label }: { label?: string }) {
  return <span role="status" className="inline-flex items-center gap-2 text-xs text-[#5A6258]"><Loader2 aria-hidden className="size-4 animate-spin" />{label}</span>;
}

export function useDebounced<T>(value: T, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => { const t = window.setTimeout(() => setDebounced(value), delay); return () => window.clearTimeout(t); }, [value, delay]);
  return debounced;
}

export function Tabs<T extends string>({ value, onChange, items, label }: { value: T; onChange: (value: T) => void; items: { id: T; label: string; count?: number }[]; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="flex gap-1 overflow-x-auto rounded-xl bg-[#F0F1EC] p-1">
      {items.map(item => (
        <button key={item.id} type="button" role="tab" aria-selected={value === item.id} onClick={() => onChange(item.id)}
          className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${value === item.id ? 'bg-white text-[#1D472D] shadow-sm' : 'text-[#5A6258] hover:text-[#1D472D]'}`}>
          {item.label}{item.count !== undefined && <span className="ml-1.5 text-[#8A9186]">{item.count}</span>}
        </button>
      ))}
    </div>
  );
}
