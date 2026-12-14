import React, { useId, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Lock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useAppState } from '../app/AppStateContext';
import { useRouter } from '../app/router';
import { getRoleDisplayLabel } from '../domain/permissions';
import { ActiveRole, CashbackStatus, ChartSeriesPoint, DashboardTriageItem } from '../types';
import { formatNgn } from '../utils/commerce';
import { Button, FormField, StatusBadge, inputClassName } from './ui';

declare const __NF_DEMO__: boolean;
declare const __NF_INSPECTOR__: boolean;

// ---------------------------------------------------------------------------
// ErrorBoundary
// ---------------------------------------------------------------------------
interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected UI rendering error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    // Stale-chunk error: browser cached old HTML after a new deploy; reload to get fresh chunks.
    if (error.message.includes('dynamically imported module') || error.message.includes('Failed to fetch')) {
      try {
        const lastReload = Number(sessionStorage.getItem('nf-chunk-reload') ?? '0');
        if (Date.now() - lastReload > 10_000) {
          sessionStorage.setItem('nf-chunk-reload', String(Date.now()));
          window.location.reload();
        }
      } catch { window.location.reload(); }
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#FFFEFA] p-6">
          <div className="max-w-md w-full rounded-2xl border border-[#F2B8B5] bg-white p-6 space-y-4">
            <div className="flex items-center gap-2 text-[#A32A24]">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h1 className="font-editorial text-xl font-semibold">Application Recovery</h1>
            </div>
            <p className="text-sm text-[#5A6258]">{this.state.errorMessage}</p>
            <div className="flex flex-wrap gap-2.5 pt-2">
              <Button
                onClick={() => {
                  this.setState({ hasError: false, errorMessage: '' });
                  window.location.href = '/';
                }}
              >
                Return to Storefront
              </Button>
              {__NF_DEMO__ && <Button
                variant="outline"
                onClick={() => {
                  try {
                    window.localStorage.removeItem('nf.v2.business_state');
                    window.localStorage.removeItem('nf.v2.demo_session');
                  } catch {
                    // ignore
                  }
                  window.location.href = '/';
                }}
              >
                Reset Local Demo State
              </Button>}
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// ---------------------------------------------------------------------------
// NotFoundRecovery — replaces silent [0] item fallbacks
// ---------------------------------------------------------------------------
export function NotFoundRecovery({
  entityLabel,
  identifier,
  backLabel,
  backRoute,
  secondaryLabel = 'Browse Shop',
  secondaryRoute = '/shop',
}: {
  entityLabel: string;
  identifier: string;
  backLabel: string;
  backRoute: string;
  secondaryLabel?: string;
  secondaryRoute?: string;
}) {
  const { navigate } = useRouter();
  return (
    <div className="mx-auto max-w-xl px-4 py-14">
      <div className="rounded-2xl border border-[#E4E5DC] bg-white p-8 text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#F5F1E5] text-[#285B3B]">
          <AlertTriangle className="w-5 h-5" />
        </div>
        <h1 className="font-editorial text-2xl font-semibold text-[#1D472D]">
          {entityLabel} Not Found
        </h1>
        <p className="text-sm text-[#5A6258]">
          No {entityLabel.toLowerCase()} matched reference{' '}
          <span className="font-mono text-[#252B25]">{identifier}</span>. It may have been reset or
          does not exist in the current demo dataset.
        </p>
        <div className="flex flex-wrap justify-center gap-2.5 pt-2">
          <Button onClick={() => navigate(backRoute)}>
            <ArrowLeft className="w-4 h-4" />
            <span>{backLabel}</span>
          </Button>
          <Button variant="outline" onClick={() => navigate(secondaryRoute)}>
            {secondaryLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// InlineErrorAlert + Corruption Recovery Notice
// ---------------------------------------------------------------------------
export function InlineErrorAlert({
  message,
  onDismiss,
}: {
  message: string | null;
  onDismiss?: () => void;
}) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="flex items-start justify-between gap-3 rounded-xl border border-[#F2B8B5] bg-[#FDF0EF] px-4 py-3 text-xs text-[#A32A24]"
    >
      <div className="flex items-start gap-2">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
        <span>{message}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss error alert"
          className="rounded p-0.5 hover:bg-[#F9DADA] cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}

export function StorageRecoveryNotice() {
  const { recoveredFromCorruption, dismissRecoveryNotice } = useAppState();
  if (!recoveredFromCorruption) return null;
  return (
    <div className="border-b border-[#F7D89C] bg-[#FEF6E7] px-4 py-2 text-xs text-[#7A4606]">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
        <span>
          <strong>Storage Recovery Notice:</strong> Saved local demo data was malformed or belonged
          to an older schema and has been safely restored to seed defaults.
        </span>
        <button
          type="button"
          onClick={dismissRecoveryNotice}
          className="font-semibold underline cursor-pointer shrink-0"
        >
          Dismiss
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// LoadingSkeletonRows
// ---------------------------------------------------------------------------
export function LoadingSkeletonRows({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading records">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-14 rounded-xl border border-[#E4E5DC] bg-[#F7F7F3] animate-pulse"
        />
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// TriageQueuePanel — Exception-first queues for SC-044 and SC-030
// ---------------------------------------------------------------------------
export function TriageQueuePanel({
  title,
  emptyTitle,
  emptyDescription,
  items,
  onNavigate,
}: {
  title: string;
  emptyTitle: string;
  emptyDescription: string;
  items: DashboardTriageItem[];
  onNavigate: (route: string) => void;
}) {
  return (
    <section className="rounded-2xl border border-[#E4E5DC] bg-white p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-editorial text-lg font-semibold text-[#1D472D]">{title}</h2>
        <span className="font-mono text-xs text-[#5A6258] tabular-nums">
          {items.length} active queue{items.length === 1 ? '' : 's'}
        </span>
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-[#B7E4C7] bg-[#ECFDF3] p-4 flex items-center gap-3 text-sm text-[#156839]">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <div>
            <p className="font-semibold">{emptyTitle}</p>
            <p className="text-xs text-[#266B41]">{emptyDescription}</p>
          </div>
        </div>
      ) : (
        <div className="divide-y divide-[#F0EFE8]">
          {items.map((item) => {
            const tone =
              item.severity === 'critical'
                ? 'danger'
                : item.severity === 'warning'
                  ? 'warning'
                  : 'info';
            return (
              <div
                key={item.id}
                className="py-3.5 first:pt-1 last:pb-1 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge label={item.category} tone={tone} />
                    <span className="font-mono text-xs font-semibold text-[#1D472D] tabular-nums">
                      {item.count} {item.count === 1 ? 'case' : 'cases'}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-[#1D472D]">{item.title}</p>
                  <p className="text-xs text-[#5A6258]">{item.detail}</p>
                </div>
                <Button
                  size="sm"
                  variant={item.severity === 'critical' ? 'primary' : 'outline'}
                  onClick={() => onNavigate(item.targetRoute)}
                >
                  <span>{item.actionLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Accessible Inline SVG Charts
// ---------------------------------------------------------------------------
export function SvgOrderChannelTrendChart({
  title,
  subtitle,
  data,
}: {
  title: string;
  subtitle: string;
  data: ChartSeriesPoint[];
}) {
  const titleId = useId();
  const maxVal = Math.max(
    1,
    ...data.flatMap((d) => [d.primaryValue, d.secondaryValue ?? 0])
  );
  const width = 520;
  const height = 190;
  const padLeft = 18;
  const padBottom = 26;
  const chartHeight = height - padBottom - 16;
  const groupWidth = data.length > 0 ? (width - padLeft * 2) / data.length : width;
  const barWidth = Math.min(22, Math.max(10, groupWidth * 0.28));

  return (
    <div className="rounded-2xl border border-[#E4E5DC] bg-white p-5 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-editorial text-base font-semibold text-[#1D472D]">{title}</h3>
          <p className="text-xs text-[#5A6258]">{subtitle}</p>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-[#5A6258]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#285B3B]" /> Retail
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#A4B07C]" /> Distributor
          </span>
        </div>
      </div>

      {data.length === 0 ? (
        <p className="py-8 text-center text-xs text-[#5A6258]">
          No order records available yet for trend comparison.
        </p>
      ) : (
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-labelledby={titleId}
          className="w-full h-44 overflow-visible"
        >
          <title id={titleId}>{title}</title>
          {[0.25, 0.5, 0.75, 1].map((ratio) => {
            const y = 16 + chartHeight * (1 - ratio);
            return (
              <line
                key={ratio}
                x1={padLeft}
                x2={width - padLeft}
                y1={y}
                y2={y}
                stroke="#EFEFE8"
                strokeWidth="1"
              />
            );
          })}
          {data.map((pt, idx) => {
            const centerX = padLeft + groupWidth * (idx + 0.5);
            const h1 = Math.max(3, (pt.primaryValue / maxVal) * chartHeight);
            const h2 = Math.max(3, ((pt.secondaryValue ?? 0) / maxVal) * chartHeight);
            const y1 = 16 + chartHeight - h1;
            const y2 = 16 + chartHeight - h2;
            return (
              <g key={pt.label}>
                <rect
                  x={centerX - barWidth - 2}
                  y={y1}
                  width={barWidth}
                  height={h1}
                  rx="3"
                  fill="#285B3B"
                >
                  <title>{`${pt.label} Retail: ${formatNgn(pt.primaryValue)}`}</title>
                </rect>
                <rect
                  x={centerX + 2}
                  y={y2}
                  width={barWidth}
                  height={h2}
                  rx="3"
                  fill="#A4B07C"
                >
                  <title>{`${pt.label} Distributor: ${formatNgn(pt.secondaryValue ?? 0)}`}</title>
                </rect>
                <text
                  x={centerX}
                  y={height - 6}
                  textAnchor="middle"
                  fontSize="10"
                  fill="#5A6258"
                  fontFamily="ui-monospace, SFMono-Regular, monospace"
                >
                  {pt.label}
                </text>
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
}

export function SvgCashbackDistributionChart({
  totals,
  title = 'Cashback Liability State Breakdown (Illustrative)',
  subtitle = 'Strict separation of Approved, Pending Review, Estimated, and Reversed entries.',
}: {
  totals: Record<CashbackStatus, number>;
  title?: string;
  subtitle?: string;
}) {
  const titleId = useId();
  const segments: { key: CashbackStatus; color: string; value: number }[] = [
    { key: 'Approved', color: '#285B3B', value: totals.Approved },
    { key: 'Pending', color: '#D98A16', value: totals.Pending },
    { key: 'Estimated', color: '#8E9B70', value: totals.Estimated },
    { key: 'Reversed', color: '#C34740', value: totals.Reversed },
  ];
  const grandTotal = segments.reduce((s, x) => s + x.value, 0);

  let cursor = 0;
  const width = 460;
  const barHeight = 22;

  return (
    <div className="rounded-2xl border border-[#E4E5DC] bg-white p-5 space-y-4">
      <div>
        <h3 className="font-editorial text-base font-semibold text-[#1D472D]">{title}</h3>
        <p className="text-xs text-[#5A6258]">{subtitle}</p>
      </div>

      <svg
        viewBox={`0 0 ${width} ${barHeight}`}
        role="img"
        aria-labelledby={titleId}
        className="w-full h-6 rounded-md overflow-hidden bg-[#F5F1E5]"
      >
        <title id={titleId}>{title}</title>
        {grandTotal > 0 &&
          segments.map((seg) => {
            const w = (seg.value / grandTotal) * width;
            const x = cursor;
            cursor += w;
            if (w <= 0) return null;
            return (
              <rect key={seg.key} x={x} y={0} width={w} height={barHeight} fill={seg.color}>
                <title>{`${seg.key}: ${formatNgn(seg.value)}`}</title>
              </rect>
            );
          })}
      </svg>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 text-xs">
        {segments.map((seg) => (
          <div key={seg.key} className="rounded-lg border border-[#E4E5DC] bg-[#F7F7F3] px-3 py-2">
            <span className="flex items-center gap-1.5 text-[11px] text-[#5A6258]">
              <span className="h-2 w-2 rounded-xs shrink-0" style={{ backgroundColor: seg.color }} />
              {seg.key}
            </span>
            <p className="mt-0.5 font-mono font-semibold text-[#1D472D] tabular-nums">
              {formatNgn(seg.value)}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// DemoAuthCard + RoleGuard
// ---------------------------------------------------------------------------
export function DemoAuthCard({
  portal,
  onSuccess,
}: {
  portal: 'customer' | 'distributor' | 'admin';
  onSuccess?: () => void;
}) {
  if (!__NF_DEMO__) {
    return <p role="status">Account access is unavailable in this environment.</p>;
  }
  return <DemoAuthForm portal={portal} onSuccess={onSuccess} />;
}

function DemoAuthForm({
  portal,
  onSuccess,
}: {
  portal: 'customer' | 'distributor' | 'admin';
  onSuccess?: () => void;
}) {
  const {
    demoSession,
    distributors,
    loginCustomer,
    registerCustomer,
    loginDistributor,
    loginStaff,
    switchDemoPersona,
    logout,
    isBusy,
    lastError,
  } = useAppState();
  const { navigate } = useRouter();

  const [mode, setMode] = useState<'signin' | 'register'>('signin');
  const [identifier, setIdentifier] = useState(
    portal === 'customer'
      ? 'adaobi.okafor@example.ng'
      : portal === 'distributor'
        ? 'NF-DIST-001'
        : 'admin@naturefield.example'
  );
  const [password, setPassword] = useState('demo1234');
  const [fullName, setFullName] = useState('Adaobi Okafor');
  const [phone, setPhone] = useState('+234 803 000 1001');
  const [distPersonaId, setDistPersonaId] = useState('dist-001');
  const [staffRole, setStaffRole] = useState<
    Extract<ActiveRole, 'ops_staff' | 'kyc_reviewer' | 'finance_reviewer' | 'admin'>
  >('admin');
  const [localError, setLocalError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password.trim()) {
      setLocalError('Enter any non-empty email/username and password to enter Demo Mode.');
      return;
    }
    setLocalError('');
    let session = null;
    if (portal === 'customer') {
      session =
        mode === 'register'
          ? await registerCustomer(fullName, identifier, phone, password)
          : await loginCustomer(identifier, password);
    } else if (portal === 'distributor') {
      session = await loginDistributor(identifier, password, distPersonaId);
    } else {
      session = await loginStaff(identifier, password, staffRole);
    }

    if (session) {
      if (onSuccess) {
        onSuccess();
      } else {
        navigate(portal === 'customer' ? '/account' : portal === 'distributor' ? '/distributor' : '/admin');
      }
    }
  };

  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-[#E4E5DC] bg-white p-6 sm:p-8 space-y-5">
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#6F734B]">
            <Lock className="w-3.5 h-3.5" />
            Demo Authentication Mode
          </span>
          <StatusBadge label="Simulated UX Only" tone="info" />
        </div>
        <h2 className="font-editorial text-2xl font-semibold text-[#1D472D]">
          {portal === 'customer'
            ? mode === 'register'
              ? 'Create Demo Customer Session'
              : 'Customer Portal Sign In'
            : portal === 'distributor'
              ? 'Distributor Centre Sign In'
              : 'Staff & Business Admin Sign In'}
        </h2>
        <p className="text-xs leading-relaxed text-[#5A6258]">
          Any non-empty username/email and any non-empty password activates this demo session.{' '}
          <strong>Frontend UX simulation only — not production security.</strong> Passwords are
          never persisted.
        </p>
      </div>

      <InlineErrorAlert message={localError || lastError} />

      {portal === 'customer' && (
        <div className="grid grid-cols-2 gap-2 rounded-lg bg-[#F5F1E5] p-1">
          <button
            type="button"
            onClick={() => setMode('signin')}
            className={`rounded-md py-2 text-xs font-semibold cursor-pointer ${
              mode === 'signin' ? 'bg-white text-[#1D472D] shadow-xs' : 'text-[#5A6258]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode('register')}
            className={`rounded-md py-2 text-xs font-semibold cursor-pointer ${
              mode === 'register' ? 'bg-white text-[#1D472D] shadow-xs' : 'text-[#5A6258]'
            }`}
          >
            Register Demo Account
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {portal === 'customer' && mode === 'register' && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField label="Full Name" htmlFor="da-fullname" required>
              <input
                id="da-fullname"
                className={inputClassName}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </FormField>
            <FormField label="Phone" htmlFor="da-phone">
              <input
                id="da-phone"
                className={inputClassName}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </FormField>
          </div>
        )}

        <FormField
          label={portal === 'distributor' ? 'Partner Email or Code' : 'Username or Email'}
          htmlFor="demo-auth-id"
          required
        >
          <input
            id="demo-auth-id"
            className={inputClassName}
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="Any non-empty identifier"
          />
        </FormField>

        <FormField label="Password (Any Non-Empty Text)" htmlFor="demo-auth-pw" required>
          <input
            id="demo-auth-pw"
            type="password"
            className={inputClassName}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Any non-empty password"
          />
        </FormField>

        {portal === 'distributor' && (
          <FormField label="Select Sample Partner Account State" htmlFor="demo-dist-persona">
            <select
              id="demo-dist-persona"
              className={inputClassName}
              value={distPersonaId}
              onChange={(e) => setDistPersonaId(e.target.value)}
            >
              {distributors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.distributorCode} — {d.businessName} ({d.status} / KYC: {d.kycStatus})
                </option>
              ))}
            </select>
          </FormField>
        )}

        {portal === 'admin' && (
          <FormField label="Select Demo Staff Role (Duty Separation)" htmlFor="demo-staff-role">
            <select
              id="demo-staff-role"
              className={inputClassName}
              value={staffRole}
              onChange={(e) => setStaffRole(e.target.value as typeof staffRole)}
            >
              <option value="admin">Super Admin (Full Console Access)</option>
              <option value="ops_staff">Operations / CS Staff (Orders, Catalogue, Apps)</option>
              <option value="kyc_reviewer">Restricted KYC Reviewer (Compliance Queue)</option>
              <option value="finance_reviewer">Finance Reviewer (Cashback Approvals)</option>
            </select>
          </FormField>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <Button type="submit" loading={isBusy}>
            <ShieldCheck className="w-4 h-4" />
            <span>
              {portal === 'customer' && mode === 'register'
                ? 'Activate Demo Customer'
                : 'Enter Portal (Demo Mode)'}
            </span>
          </Button>
          {portal === 'customer' && (
            <button
              type="button"
              onClick={() => navigate('/account/recover-password')}
              className="text-xs font-medium text-[#285B3B] hover:underline cursor-pointer"
            >
              Forgot password?
            </button>
          )}
        </div>
      </form>

      <div className="border-t border-[#E4E5DC] pt-4 space-y-2.5">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6F734B]">
          1-Click Persona Quick Switch
        </p>
        <div className="flex flex-wrap gap-2">
          {portal === 'customer' && (
            <Button
              size="sm"
              variant="secondary"
              disabled={isBusy}
              onClick={async () => {
                const res = await switchDemoPersona('customer');
                if (res) (onSuccess ?? (() => navigate('/account')))();
              }}
            >
              Quick Demo: Adaobi Okafor
            </Button>
          )}
          {portal === 'distributor' && (
            <>
              <Button
                size="sm"
                variant="secondary"
                disabled={isBusy}
                onClick={async () => {
                  const res = await switchDemoPersona('dist_active');
                  if (res) (onSuccess ?? (() => navigate('/distributor')))();
                }}
              >
                Active Partner (Chidinma)
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={isBusy}
                onClick={async () => {
                  const res = await switchDemoPersona('dist_pending_kyc');
                  if (res) (onSuccess ?? (() => navigate('/distributor')))();
                }}
              >
                Pending KYC (Hauwa)
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={isBusy}
                onClick={async () => {
                  const res = await switchDemoPersona('dist_suspended');
                  if (res) (onSuccess ?? (() => navigate('/distributor')))();
                }}
              >
                Suspended Partner (Bolanle)
              </Button>
            </>
          )}
          {portal === 'admin' && (
            <>
              <Button
                size="sm"
                variant="secondary"
                disabled={isBusy}
                onClick={async () => {
                  const res = await switchDemoPersona('staff_admin');
                  if (res) (onSuccess ?? (() => navigate('/admin')))();
                }}
              >
                Super Admin
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={isBusy}
                onClick={async () => {
                  const res = await switchDemoPersona('staff_ops');
                  if (res) (onSuccess ?? (() => navigate('/admin')))();
                }}
              >
                Ops Staff
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={isBusy}
                onClick={async () => {
                  const res = await switchDemoPersona('staff_kyc');
                  if (res) (onSuccess ?? (() => navigate('/admin/kyc-review')))();
                }}
              >
                KYC Reviewer
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={isBusy}
                onClick={async () => {
                  const res = await switchDemoPersona('staff_finance');
                  if (res) (onSuccess ?? (() => navigate('/admin/cashback-approvals')))();
                }}
              >
                Finance Reviewer
              </Button>
            </>
          )}
          {demoSession.isAuthenticated && (
            <Button size="sm" variant="ghost" onClick={logout} disabled={isBusy}>
              Demo Logout
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

export function RoleGuard({
  portal,
  allow = true,
  restrictedTitle,
  restrictedMessage,
  children,
}: {
  portal: 'customer' | 'distributor' | 'admin';
  allow: boolean;
  restrictedTitle?: string;
  restrictedMessage?: string;
  children: React.ReactNode;
}) {
  const { demoSession, switchDemoPersona, isBusy, simulation } = useAppState();
  const { navigate } = useRouter();

  if (!(__NF_DEMO__ || (__NF_INSPECTOR__ && simulation))) {
    return <p role="status">This experience is unavailable in this environment.</p>;
  }

  if (allow) {
    return <>{children}</>;
  }

  // Case 1: Authenticated staff viewing an Admin route blocked by duty separation
  if (portal === 'admin' && restrictedTitle) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <div className="rounded-2xl border border-[#F7D89C] bg-white p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-2.5 text-[#945608]">
            <ShieldAlert className="w-6 h-6 shrink-0" />
            <h2 className="font-editorial text-2xl font-semibold text-[#1D472D]">
              {restrictedTitle}
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-[#5A6258]">{restrictedMessage}</p>
          <p className="rounded-xl bg-[#F5F1E5] px-4 py-3 text-xs text-[#252B25]">
            Active Demo Role: <strong>{getRoleDisplayLabel(demoSession.role)}</strong>. In
            production, this route is enforced on the server via role-based access control.
          </p>
          <div className="flex flex-wrap gap-2.5 pt-2">
            <Button
              size="sm"
              loading={isBusy}
              onClick={() => switchDemoPersona('staff_admin')}
            >
              Switch to Super Admin (Demo)
            </Button>
            <Button size="sm" variant="outline" onClick={() => navigate('/admin')}>
              Return to Admin Dashboard
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Case 2: Unauthenticated or signed into another portal -> show Demo Auth Gate
  return (
    <div className="py-6 space-y-6">
      <DemoAuthCard portal={portal} />
      <div className="text-center">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5A6258] hover:text-[#1D472D] cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Return to Public Storefront</span>
        </button>
      </div>
    </div>
  );
}
