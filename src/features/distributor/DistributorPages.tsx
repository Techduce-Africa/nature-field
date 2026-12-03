import React, { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  BadgeCheck,
  ArrowLeft,
  CheckCircle2,
  Copy,
  FileUp,
  Lock,
  Network,
  Package,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { useAppState } from '../../app/AppStateContext';
import { useRouter } from '../../app/router';
import {
  DemoAuthCard,
  InlineErrorAlert,
  NotFoundRecovery,
  SvgCashbackDistributionChart,
  TriageQueuePanel,
} from '../../components/shared';
import {
  Button,
  EmptyState,
  FormField,
  GovernanceBanner,
  PageHeader,
  StatCard,
  StatusBadge,
  inputClassName,
  toneForStatus,
} from '../../components/ui';
import {
  buildOrderTrendPoints,
  DashboardMetric,
  DashboardRange,
  DashboardSectionHeading,
  InteractiveBarChart,
  TrendPoint,
} from '../../components/DashboardAnalytics';
import { KycDocumentRecord } from '../../types';
import {
  formatNgn,
  scopeDistributorApplications,
  summarizeCashbackByStatus,
} from '../../utils/commerce';

// Partner Demo Sign-In Route (/distributor/auth)
export function DistributorAuthPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        screenId="SC-030"
        scope="B"
        title="Distributor Centre Sign In"
        subtitle="Authenticate into a sample active, Pending KYC, or suspended partner session."
      />
      <DemoAuthCard portal="distributor" />
    </div>
  );
}

// SC-029 Application Status
export function DistributorApplicationStatusPage() {
  const { applications, demoSession, resubmitApplicationCorrection, isBusy, lastError, clearError } = useAppState();
  const { navigate, search } = useRouter();
  const reference = new URLSearchParams(search).get('reference');
  const [selectedId, setSelectedId] = useState('');
  const isDistributor = demoSession.isAuthenticated &&
    (demoSession.role === 'approved_distributor' || demoSession.role === 'distributor_applicant') &&
    Boolean(demoSession.activeDistributorId);
  const distributorApplications = isDistributor
    ? scopeDistributorApplications(applications, demoSession.activeDistributorId ?? '')
    : [];
  const guestReferenceApplications = demoSession.role === 'public_visitor' && reference
    ? applications.filter((application) => application.reference === reference)
    : [];
  const visibleApplications = isDistributor ? distributorApplications : guestReferenceApplications;
  const activeApp =
    visibleApplications.find((application) => application.id === selectedId) ??
    visibleApplications.find((application) => application.reference === reference) ??
    visibleApplications[0];

  const [cityEdit, setCityEdit] = useState(activeApp?.city ?? '');
  const [channelEdit, setChannelEdit] = useState(activeApp?.channelFocus ?? '');
  const [noteEdit, setNoteEdit] = useState('');

  useEffect(() => {
    if (activeApp) {
      setCityEdit(activeApp.city);
      setChannelEdit(activeApp.channelFocus);
    }
  }, [activeApp?.id]);

  if (!activeApp) {
    return (
      <div className="space-y-6">
        <PageHeader
          screenId="SC-029"
          scope="B"
          title="Distributor Application Status"
          subtitle="Track onboarding review state and respond to reviewer correction requests."
        />
        <EmptyState
          title="No local demo application found"
          description="This tracker only shows applications linked to your demo distributor account. Real application status is not connected."
          actionLabel="Apply as Distributor"
          onAction={() => navigate('/distributors/apply')}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        screenId="SC-029"
        scope="B"
        title="Distributor Application Status"
        subtitle="Track onboarding review state, respond to reviewer correction requests, and view your application reference."
        actions={
          <Button variant="outline" size="sm" onClick={() => navigate('/distributors/apply')}>
            New Application
          </Button>
        }
      />
      <p role="status" className="rounded-xl border border-[#F7D89C] bg-[#FEF6E7] p-4 text-sm text-[#704607]">
        Demo only: this tracker uses local sample data and is not an authoritative application status.
        Application approval, account provisioning, activation, KYC and commercial eligibility are separate.
      </p>

      {/* Switch sample application states */}
      <div className="rounded-xl border border-[#E4E5DC] bg-white p-4">
        <label htmlFor="sc029-select" className="block text-xs font-semibold uppercase tracking-wider text-[#5A6258] mb-2">
          Inspect Application State (Your Applications)
        </label>
        <select
          id="sc029-select"
          value={activeApp.id}
          onChange={(e) => {
            const next = visibleApplications.find((a) => a.id === e.target.value);
            if (!next) return;
            setSelectedId(next.id);
            if (next) {
              setCityEdit(next.city);
              setChannelEdit(next.channelFocus);
            }
          }}
          className={inputClassName}
        >
          {visibleApplications.map((a) => (
            <option key={a.id} value={a.id}>
              {a.reference} — {a.businessName} ({a.status})
            </option>
          ))}
        </select>
      </div>

      <div className="rounded-2xl border border-[#E4E5DC] bg-white p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E5DC] pb-4">
          <div>
            <p className="font-mono text-xs text-[#5A6258]">{activeApp.reference}</p>
            <h2 className="font-editorial text-2xl font-semibold text-[#1D472D]">
              {activeApp.businessName}
            </h2>
            <p className="text-xs text-[#5A6258]">
              Applicant: {activeApp.applicantName} · {activeApp.city}, {activeApp.territoryState}
            </p>
          </div>
          <StatusBadge label={activeApp.status} tone={toneForStatus(activeApp.status)} />
        </div>

        {activeApp.reviewerNote && (
          <GovernanceBanner
            tone={activeApp.status === 'Correction Requested' ? 'warning' : 'info'}
            title="Reviewer Note"
            message={activeApp.reviewerNote}
          />
        )}

        {activeApp.status === 'Correction Requested' && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await resubmitApplicationCorrection(activeApp.id, {
                city: cityEdit,
                channelFocus: channelEdit,
                note: noteEdit,
              });
            }}
            className="rounded-xl border border-[#F7D89C] bg-[#FEF6E7]/60 p-5 space-y-4"
          >
            <h3 className="font-semibold text-sm text-[#1D472D]">
              Submit Requested Application Corrections
            </h3>
            <InlineErrorAlert message={lastError} onDismiss={clearError} />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Updated City / Street Confirmation" required>
                <input
                  className={inputClassName}
                  value={cityEdit}
                  onChange={(e) => setCityEdit(e.target.value)}
                  required
                />
              </FormField>
              <FormField label="Channel Clarification" required>
                <input
                  className={inputClassName}
                  value={channelEdit}
                  onChange={(e) => setChannelEdit(e.target.value)}
                  required
                />
              </FormField>
            </div>
            <FormField label="Applicant Response Note (Optional)">
              <input
                className={inputClassName}
                value={noteEdit}
                onChange={(e) => setNoteEdit(e.target.value)}
                placeholder="Confirm updated street / showroom details..."
              />
            </FormField>
            <Button type="submit" size="sm" loading={isBusy}>
              Resubmit for Reviewer Check
            </Button>
          </form>
        )}

        {activeApp.status === 'Approved' && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#B7E4C7] bg-[#ECFDF3] p-4">
            <p className="text-sm text-[#156839]">
              Demo application approved. Provisioning and invitation, activation, KYC and commercial eligibility
              remain separate and cannot be verified here. Approval alone does not grant account access.
            </p>
            <Button size="sm" onClick={() => navigate('/distributor/auth?view=invite')}>
              View invitation access
            </Button>
            <Button size="sm" variant="outline" onClick={() => navigate('/distributor/kyc')}>
              View demo KYC
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

// SC-030 Distributor Overview
export function DistributorOverviewPage() {
  const {
    activeDistributor,
    activeDistributorOrders,
    activeDistributorReferrals,
    activeDistributorCashback,
    distributorTriageItems,
  } = useAppState();
  const { navigate } = useRouter();
  const [trendRange, setTrendRange] = useState<DashboardRange>('30d');
  const cbTotals = summarizeCashbackByStatus(activeDistributorCashback);
  const recentOrders = activeDistributorOrders
    .slice()
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  const orderTrend = buildOrderTrendPoints(
    recentOrders,
    trendRange,
    'distributor_own_purchase'
  ).map((point) => ({ ...point, secondaryValue: undefined }));
  const referralStages = activeDistributorReferrals.reduce<Record<string, number>>((counts, referral) => {
    counts[referral.onboardingStatus] = (counts[referral.onboardingStatus] ?? 0) + 1;
    return counts;
  }, {});
  const referralStageData: TrendPoint[] = Object.entries(referralStages).map(([label, count]) => ({
    label,
    primaryValue: count,
  }));
  const recentReferrals = activeDistributorReferrals
    .slice()
    .sort((a, b) => Date.parse(b.joinedAt) - Date.parse(a.joinedAt))
    .slice(0, 3);
  const openActions = distributorTriageItems.reduce((total, item) => total + item.count, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        screenId="SC-030"
        scope="B"
        title={`Distributor Overview — ${activeDistributor.businessName}`}
        subtitle={`Partner Code ${activeDistributor.distributorCode} · Territory: ${activeDistributor.territory}`}
        actions={
          <Button size="sm" onClick={() => navigate('/distributor/referrals')}>
            Share Referral Link
          </Button>
        }
      />

      <section className="relative overflow-hidden rounded-3xl bg-[#163823] p-5 text-white sm:p-7">
        <div className="pointer-events-none absolute -right-12 -top-20 size-64 rounded-full border border-white/10" />
        <div className="relative grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(17rem,0.7fr)] lg:items-end">
          <div className="max-w-2xl">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#C7D5B8]">
              Partner performance workspace
            </p>
            <h2 className="mt-2 font-editorial text-2xl font-semibold leading-tight sm:text-3xl">
              Grow with a clearer view of your network.
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#DDE5D5]">
              Review attributed partner activity, own purchases, compliance tasks and draft cashback
              records in one place.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => navigate('/distributor/referrals')}>
              Share sample referral
              <ArrowUpRight aria-hidden="true" className="size-4" />
            </Button>
            <Button variant="outline" onClick={() => navigate('/distributor/kyc')} className="border-white/40 text-white hover:bg-white/10">
              Review readiness
            </Button>
          </div>
        </div>
      </section>

      {activeDistributor.status !== 'Active' && (
        <GovernanceBanner
          tone="warning"
          title={`Partner Compliance Notice: ${activeDistributor.status}`}
          message={
            activeDistributor.status === 'Pending KYC'
              ? 'Your distributor account requires completed KYC review before partner cashback payouts or full referral benefits can be activated. Please submit verification documents.'
              : 'This distributor account is currently Suspended. Please contact Partner Support or inspect compliance review status.'
          }
        />
      )}

      <GovernanceBanner
        tone="warning"
        title="Sample partner activity · cashback is not payable"
        message="This overview uses local development fixtures. Cashback states and amounts are illustrative only; they do not represent a real balance, approval, payout, qualification decision or entitlement."
      />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <DashboardMetric
          label="Own purchases"
          value={activeDistributorOrders.length}
          context="Distributor-order fixtures"
          icon={Package}
          tone="forest"
        />
        <DashboardMetric
          label="Attributed partners"
          value={activeDistributorReferrals.length}
          context="Privacy-scoped sample network"
          icon={Network}
          tone="stone"
        />
        <DashboardMetric
          label="Action queue"
          value={openActions}
          context="Sample items needing review"
          icon={BadgeCheck}
          tone={openActions > 0 ? 'amber' : 'forest'}
        />
        <DashboardMetric
          label="Illustrative cashback"
          value={formatNgn(cbTotals.Approved + cbTotals.Pending + cbTotals.Estimated)}
          context="Draft ledger states · not a payable balance"
          icon={TrendingUp}
          tone="amber"
        />
      </div>

      <TriageQueuePanel
        title="Partner Action & Compliance Queue"
        emptyTitle="Partner Account Standing Clear"
        emptyDescription="Your KYC verification and own purchase orders require no pending action."
        items={distributorTriageItems}
        onNavigate={navigate}
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="space-y-5 xl:col-span-7">
          <InteractiveBarChart
            title="Own-purchase activity"
            description="Sample distributor-order totals by fixture date. The selected window ends on the latest fixture; payment and qualification are not verified."
            data={orderTrend}
            primaryLabel="Recorded order value"
            formatValue={formatNgn}
            period={trendRange}
            onPeriodChange={setTrendRange}
            periodLabel="Distributor order period"
            accent="moss"
          />

          <section className="rounded-2xl border border-[#E4E5DC] bg-white p-5 sm:p-6">
            <DashboardSectionHeading
              eyebrow="Purchase activity"
              title="Recent own purchases"
              description="Review order state and inspect the local sample record."
              action={
                <button
                  type="button"
                  onClick={() => navigate('/distributor/orders')}
                  className="min-h-10 rounded-lg px-2 text-xs font-semibold text-[#285B3B] hover:bg-[#F5F1E5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#285B3B]"
                >
                  All orders
                </button>
              }
            />
            {recentOrders.length === 0 ? (
              <EmptyState
                title="No distributor order fixtures"
                description="Own purchases appear here when local sample data is available."
                actionLabel="Browse shop"
                onAction={() => navigate('/shop')}
              />
            ) : (
              <div className="mt-4 divide-y divide-[#F0EFE8]">
                {recentOrders.slice(0, 4).map((order) => (
                  <article key={order.id} className="flex flex-col gap-3 py-4 first:pt-1 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="break-all font-mono text-sm font-semibold text-[#1D472D]">{order.reference}</p>
                      <p className="mt-1 text-xs text-[#5A6258]">{order.createdAt.slice(0, 10)}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge label={order.status} tone={toneForStatus(order.status)} />
                      <span className="font-mono text-sm font-semibold tabular-nums">
                        {formatNgn(order.totalNgn)}
                      </span>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => navigate(`/distributor/orders/${order.reference}`)}
                      >
                        View
                      </Button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>

        <div className="space-y-5 xl:col-span-5">
          <InteractiveBarChart
            title="Partner onboarding stages"
            description="Counts by sample referral status. Application, approval, activation and eligibility remain separate."
            data={referralStageData}
            primaryLabel="Sample partners"
            formatValue={(value) => String(value)}
            accent="amber"
          />

          <section className="rounded-2xl border border-[#E4E5DC] bg-white p-5 sm:p-6">
            <DashboardSectionHeading
              eyebrow="Team activity"
              title="Recent attributed partners"
              description="Privacy-scoped sample onboarding milestones."
              action={
                <button
                  type="button"
                  onClick={() => navigate('/distributor/referrals')}
                  className="min-h-10 rounded-lg px-2 text-xs font-semibold text-[#285B3B] hover:bg-[#F5F1E5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#285B3B]"
                >
                  View network
                </button>
              }
            />
            {recentReferrals.length === 0 ? (
              <p className="mt-4 rounded-xl bg-[#F7F7F3] p-4 text-xs leading-relaxed text-[#5A6258]">
                No attributed partner fixtures are available.
              </p>
            ) : (
              <ol className="mt-4 space-y-3">
                {recentReferrals.map((referral) => (
                  <li key={referral.id} className="relative pl-5">
                    <span className="absolute left-0 top-1.5 size-2 rounded-full bg-[#71805D]" />
                    <span className="absolute bottom-[-0.7rem] left-[3px] top-4 border-l border-dashed border-[#D7DDCE]" />
                    <button
                      type="button"
                      onClick={() => navigate(`/distributor/referrals/${referral.id}`)}
                      className="flex w-full flex-wrap items-start justify-between gap-2 rounded-lg py-1 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#285B3B]"
                    >
                      <span className="min-w-0">
                        <span className="block text-xs font-semibold text-[#1D472D]">
                          {referral.maskedContactName}
                        </span>
                        <span className="mt-1 block text-[11px] leading-relaxed text-[#697166]">
                          Joined {referral.joinedAt} · Level {referral.level}
                        </span>
                      </span>
                      <StatusBadge
                        label={referral.onboardingStatus}
                        tone={toneForStatus(referral.onboardingStatus)}
                      />
                    </button>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <SvgCashbackDistributionChart
            totals={cbTotals}
            title="Illustrative cashback states"
            subtitle="Local draft ledger breakdown · no payable or withdrawable balance."
          />

          <section className="rounded-2xl border border-[#E4E5DC] bg-white p-5 sm:p-6">
            <DashboardSectionHeading
              eyebrow="Account standing"
              title="Compliance & readiness"
              description="Local sample status only; authoritative eligibility is not connected."
              action={
                <button
                  type="button"
                  onClick={() => navigate('/distributor/kyc')}
                  className="inline-flex min-h-10 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-[#285B3B] hover:bg-[#F5F1E5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#285B3B]"
                >
                  Open KYC <ArrowUpRight aria-hidden="true" className="size-3.5" />
                </button>
              }
            />
          <div className="space-y-3 text-sm">
            <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-[#F5F1E5] p-3.5">
              <span>Account Status</span>
              <StatusBadge label={activeDistributor.status} tone={toneForStatus(activeDistributor.status)} />
            </div>
            <div className="flex items-center justify-between gap-3 rounded-xl bg-[#F5F1E5] p-3.5">
              <span>KYC Status</span>
              <StatusBadge label={activeDistributor.kycStatus} tone={toneForStatus(activeDistributor.kycStatus)} />
            </div>
          </div>
          </section>
        </div>
      </div>
    </div>
  );
}

// SC-034 Distributor Orders
export function DistributorOrdersPage() {
  const { activeDistributorOrders } = useAppState();
  const { navigate } = useRouter();
  const [query, setQuery] = useState('');

  const distOrders = activeDistributorOrders.filter((o) => {
    if (!query.trim()) return true;
    return o.reference.toLowerCase().includes(query.toLowerCase());
  });

  return (
    <div className="space-y-6">
      <PageHeader
        screenId="SC-034"
        scope="B"
        title="Distributor Orders"
        subtitle="Track your own verified distributor purchases, delivery progress, and linked cashback status."
        actions={<Button size="sm" onClick={() => navigate('/shop')}>Place Retail / Partner Order</Button>}
      />

      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search by distributor order reference (e.g. NF-DST-2026-2011)..."
        className={`${inputClassName} max-w-md`}
      />

      {distOrders.length === 0 ? (
        <EmptyState
          title="No distributor orders matched"
          description="Clear the search filter or place a new partner order via Checkout."
          actionLabel={query ? 'Clear Search' : 'Browse Shop'}
          onAction={() => (query ? setQuery('') : navigate('/shop'))}
        />
      ) : (
        <div className="rounded-2xl border border-[#E4E5DC] bg-white divide-y divide-[#E4E5DC]">
          {distOrders.map((o) => (
            <div
              key={o.id}
              className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="font-mono font-semibold text-sm text-[#1D472D]">{o.reference}</p>
                <p className="text-xs text-[#5A6258]">
                  {o.createdAt.slice(0, 10)} · {o.deliveryMethod} · {o.items.length} item(s)
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <StatusBadge label={o.paymentStatus} tone={toneForStatus(o.paymentStatus)} />
                <StatusBadge label={o.status} tone={toneForStatus(o.status)} />
                <span className="font-mono text-sm font-semibold tabular-nums">
                  {formatNgn(o.totalNgn)}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => navigate(`/distributor/orders/${o.reference}`)}
                >
                  Order Detail
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// SC-035 Distributor Order Detail
export function DistributorOrderDetailPage({ reference }: { reference: string }) {
  const { orders, cashbackLedger } = useAppState();
  const { navigate } = useRouter();
  const order = orders.find((o) => o.reference === reference);

  if (!order) {
    return (
      <NotFoundRecovery
        entityLabel="Distributor Order"
        identifier={reference}
        backLabel="Distributor Orders"
        backRoute="/distributor/orders"
        secondaryLabel="Partner Overview"
        secondaryRoute="/distributor"
      />
    );
  }

  const linkedCashback = cashbackLedger.filter((c) => c.orderReference === order.reference);

  return (
    <div className="space-y-6">
      <PageHeader
        screenId="SC-035"
        scope="B"
        title={`Distributor Order ${order.reference}`}
        subtitle={`Placed ${order.createdAt.slice(0, 10)} · ${order.shippingAddressText}`}
        actions={
          <Button variant="outline" size="sm" onClick={() => navigate('/distributor/orders')}>
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Orders
          </Button>
        }
      />

      <div className="rounded-2xl border border-[#E4E5DC] bg-white p-6 space-y-4">
        <div className="flex flex-wrap gap-2">
          <StatusBadge label={order.paymentStatus} tone={toneForStatus(order.paymentStatus)} />
          <StatusBadge label={order.status} tone={toneForStatus(order.status)} />
        </div>
        <div className="divide-y divide-[#F0EFE8]">
          {order.items.map((item) => (
            <div key={item.sku} className="py-3 flex justify-between text-sm">
              <div>
                <p className="font-medium text-[#1D472D]">{item.productName}</p>
                <p className="text-xs text-[#5A6258]">
                  {item.variantLabel} · SKU {item.sku} · Qty {item.quantity}
                </p>
              </div>
              <span className="font-mono font-semibold tabular-nums">
                {formatNgn(item.unitPriceNgn * item.quantity)}
              </span>
            </div>
          ))}
        </div>
        <div className="border-t border-[#E4E5DC] pt-3 flex justify-between font-semibold text-[#1D472D]">
          <span>Order Total (Illustrative)</span>
          <span className="font-mono text-lg tabular-nums">{formatNgn(order.totalNgn)}</span>
        </div>
      </div>

      <div className="rounded-2xl border border-[#E4E5DC] bg-white p-6 space-y-3">
        <h2 className="font-editorial text-lg font-semibold text-[#1D472D]">
          Linked Cashback Attribution
        </h2>
        {linkedCashback.length === 0 ? (
          <p className="text-sm text-[#5A6258]">
            No cashback ledger entry recorded for this order yet. Qualification depends on verified payment and approved policy rules.
          </p>
        ) : (
          linkedCashback.map((cb) => (
            <div key={cb.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F5F1E5] p-4 text-sm">
              <div>
                <p className="font-medium text-[#1D472D]">
                  Level {cb.level} · Policy {cb.policyVersion}
                </p>
                <p className="text-xs text-[#5A6258]">{cb.note}</p>
              </div>
              <div className="flex items-center gap-3">
                <StatusBadge label={cb.status} tone={toneForStatus(cb.status)} />
                <span className="font-mono font-semibold tabular-nums">
                  {formatNgn(cb.illustrativeAmountNgn)}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

// SC-036 Referrals
export function DistributorReferralsPage() {
  const { activeDistributorReferrals, activeDistributor, pushToast } = useAppState();
  const { navigate } = useRouter();
  const sampleLink = `https://naturefield.example/distributors/apply?ref=${activeDistributor.sampleReferralCode}`;

  const copySampleLink = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(sampleLink).catch(() => undefined);
    }
    pushToast('Sample referral link copied', 'success', activeDistributor.sampleReferralCode);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        screenId="SC-036"
        scope="B"
        title="Referrals & Attribution"
        subtitle="Share your sample referral attribution code and monitor permitted onboarding milestones."
      />

      <div className="rounded-2xl border border-[#E4E5DC] bg-white p-6 space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#6F734B]">
          Sample Referral Link (Server-Governed Attribution)
        </p>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            readOnly
            value={sampleLink}
            aria-label="Sample referral attribution link"
            className={`${inputClassName} font-mono text-xs flex-1 bg-[#F7F7F3]`}
          />
          <Button onClick={copySampleLink}>
            <Copy className="w-4 h-4" />
            <span>Copy Sample Link</span>
          </Button>
        </div>
        <p className="text-xs text-[#5A6258]">
          Anti-abuse rule: Self-referrals, circular sponsor chains, and duplicate claims are blocked
          server-side.
        </p>
      </div>

      <div className="rounded-2xl border border-[#E4E5DC] bg-white overflow-hidden">
        <div className="border-b border-[#E4E5DC] px-5 py-3.5 bg-[#F7F7F3] text-xs font-semibold uppercase tracking-wider text-[#5A6258]">
          Privacy-Scoped Referral Network ({activeDistributorReferrals.length})
        </div>
        {activeDistributorReferrals.length === 0 ? (
          <div className="p-6 text-xs text-[#5A6258]">
            No attributed referrals recorded under {activeDistributor.sampleReferralCode} yet.
          </div>
        ) : (
          <div className="divide-y divide-[#E4E5DC]">
            {activeDistributorReferrals.map((r) => (
              <div
                key={r.id}
                className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-semibold text-sm text-[#1D472D]">{r.maskedContactName}</p>
                  <p className="text-xs text-[#5A6258]">
                    Level {r.level} · Territory: {r.territory} · Joined {r.joinedAt}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <StatusBadge label={r.onboardingStatus} tone={toneForStatus(r.onboardingStatus)} />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => navigate(`/distributor/referrals/${r.id}`)}
                  >
                    Inspect Attribution
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// SC-037 Referral Detail
export function DistributorReferralDetailPage({ id }: { id: string }) {
  const { referrals } = useAppState();
  const { navigate } = useRouter();
  const ref = referrals.find((r) => r.id === id);

  if (!ref) {
    return (
      <NotFoundRecovery
        entityLabel="Referral Attribution"
        identifier={id}
        backLabel="All Referrals"
        backRoute="/distributor/referrals"
        secondaryLabel="Partner Overview"
        secondaryRoute="/distributor"
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        screenId="SC-037"
        scope="B"
        title={`Referral Detail — ${ref.referralCode}`}
        subtitle="Privacy-redacted sponsor attribution and onboarding milestone view."
        actions={
          <Button variant="outline" size="sm" onClick={() => navigate('/distributor/referrals')}>
            <ArrowLeft className="w-3.5 h-3.5" />
            All Referrals
          </Button>
        }
      />
      <GovernanceBanner
        title="Data Privacy Control"
        message="Private phone numbers, email addresses, bank records, and personal order amounts of referred distributors are hidden from peer views."
      />
      <div className="rounded-2xl border border-[#E4E5DC] bg-white p-6 grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">
        <div>
          <p className="text-xs text-[#5A6258]">Masked Partner</p>
          <p className="font-semibold text-[#1D472D]">{ref.maskedContactName}</p>
        </div>
        <div>
          <p className="text-xs text-[#5A6258]">Attribution Depth</p>
          <p className="font-mono font-semibold text-[#1D472D]">Level {ref.level}</p>
        </div>
        <div>
          <p className="text-xs text-[#5A6258]">Onboarding Status</p>
          <StatusBadge label={ref.onboardingStatus} tone={toneForStatus(ref.onboardingStatus)} />
        </div>
        <div>
          <p className="text-xs text-[#5A6258]">Qualifying Activity</p>
          <p className="font-medium text-[#252B25]">{ref.qualifyingActivityStatus}</p>
        </div>
      </div>
    </div>
  );
}

// SC-038 Cashback Summary
export function DistributorCashbackPage() {
  const { activeDistributorCashback } = useAppState();
  const { navigate } = useRouter();
  const totals = summarizeCashbackByStatus(activeDistributorCashback);

  return (
    <div className="space-y-6">
      <PageHeader
        screenId="SC-038"
        scope="B"
        title="Three-Level Cashback Overview"
        subtitle="Summary separating Estimated, Pending, Approved, and Reversed illustrative ledger values."
        actions={
          <Button variant="outline" size="sm" onClick={() => navigate('/distributor/cashback/history')}>
            Cashback History
          </Button>
        }
      />

      <GovernanceBanner
        tone="warning"
        title="No Unapproved Payout / Wallet Flow"
        message="This screen does not display a cash balance withdrawal button or invented percentage tier. Payout thresholds, VAT/tax handling, and three-level percentages require Finance sign-off."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Approved (Illustrative)" value={formatNgn(totals.Approved)} hint="Confirmed by Finance reviewer" />
        <StatCard label="Pending Review" value={formatNgn(totals.Pending)} hint="Awaiting Finance sign-off" />
        <StatCard label="Estimated (Non-Payable)" value={formatNgn(totals.Estimated)} hint="Pending order verification" />
        <StatCard label="Reversed Events" value={formatNgn(totals.Reversed)} hint="Cancellations / refunds" />
      </div>

      <SvgCashbackDistributionChart totals={totals} title="Scoped Partner Cashback Mix (Illustrative)" />
    </div>
  );
}

// SC-039 Cashback History
export function DistributorCashbackHistoryPage() {
  const { activeDistributorCashback } = useAppState();
  const [statusFilter, setStatusFilter] = useState('All');

  const rows =
    statusFilter === 'All'
      ? activeDistributorCashback
      : activeDistributorCashback.filter((c) => c.status === statusFilter);

  return (
    <div className="space-y-6">
      <PageHeader
        screenId="SC-039"
        scope="B"
        title="Cashback Ledger History"
        subtitle="Chronological record of qualifying orders, policy versions, approvals, and refund reversals."
      />

      <div className="flex flex-wrap gap-2">
        {['All', 'Estimated', 'Pending', 'Approved', 'Reversed'].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
              statusFilter === st
                ? 'border-[#285B3B] bg-[#285B3B] text-white'
                : 'border-[#E4E5DC] bg-white hover:bg-[#F5F1E5]'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {rows.length === 0 ? (
        <EmptyState
          title="No cashback entries for this partner"
          description="Ledger entries appear as verified partner purchases or referrals settle."
        />
      ) : (
        <div className="rounded-2xl border border-[#E4E5DC] bg-white divide-y divide-[#E4E5DC]">
          {rows.map((row) => (
            <div
              key={row.id}
              className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="font-mono text-sm font-semibold text-[#1D472D]">
                  {row.orderReference} · Level {row.level}
                </p>
                <p className="text-xs text-[#5A6258]">
                  {row.recordedAt} · Policy {row.policyVersion}
                </p>
                <p className="mt-1 text-xs text-[#3F463D]">{row.note}</p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <StatusBadge label={row.status} tone={toneForStatus(row.status)} />
                <span className="font-mono text-sm font-semibold tabular-nums">
                  {formatNgn(row.illustrativeAmountNgn)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// SC-040 Verification / KYC
export function DistributorKycPage() {
  const { activeDistributor, kycRecords, uploadKycDocument, isBusy, lastError, clearError } =
    useAppState();
  const [docType, setDocType] = useState<KycDocumentRecord['documentType']>('Government ID');
  const [fileLabel, setFileLabel] = useState('');

  const myKycRecords = kycRecords.filter((k) => k.distributorId === activeDistributor.id);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fileLabel.trim()) return;
    const ok = await uploadKycDocument(activeDistributor.id, docType, fileLabel.trim());
    if (ok) setFileLabel('');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        screenId="SC-040"
        scope="B"
        title="Distributor Verification / KYC"
        subtitle={`Submit protected verification files for ${activeDistributor.businessName} (${activeDistributor.distributorCode}).`}
      />

      <GovernanceBanner
        title="Private Storage Notice"
        message="Verification documents are retained in protected storage accessible only to authorized compliance reviewers. Only metadata is logged for audit purposes."
      />

      <form
        onSubmit={handleUpload}
        className="rounded-2xl border border-[#E4E5DC] bg-white p-6 space-y-4"
      >
        <div className="flex items-center gap-2 text-[#1D472D] font-semibold text-sm">
          <Lock className="w-4 h-4" />
          <span>Queue Protected KYC Submission (Prototype Simulation)</span>
        </div>
        <InlineErrorAlert message={lastError} onDismiss={clearError} />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Document Category" htmlFor="kyc-cat">
            <select
              id="kyc-cat"
              className={inputClassName}
              value={docType}
              onChange={(e) => setDocType(e.target.value as KycDocumentRecord['documentType'])}
            >
              <option value="Government ID">Government ID (NIN / Passport / Driver’s Licence)</option>
              <option value="CAC / Business Registration">CAC / Business Registration</option>
              <option value="Utility Proof of Address">Utility Proof of Address</option>
            </select>
          </FormField>
          <FormField label="Select or Name Document Reference" htmlFor="kyc-file" required>
            <input
              id="kyc-file"
              className={inputClassName}
              value={fileLabel}
              onChange={(e) => setFileLabel(e.target.value)}
              placeholder="e.g. business_cac_nov2026.pdf"
              required
            />
          </FormField>
        </div>
        <Button type="submit" loading={isBusy}>
          <FileUp className="w-4 h-4" />
          <span>Submit to KYC Queue</span>
        </Button>
      </form>

      <div className="rounded-2xl border border-[#E4E5DC] bg-white divide-y divide-[#E4E5DC]">
        {myKycRecords.length === 0 ? (
          <div className="p-6 text-xs text-[#5A6258]">
            No KYC submissions logged yet for {activeDistributor.distributorCode}.
          </div>
        ) : (
          myKycRecords.map((rec) => (
            <div key={rec.id} className="p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-sm text-[#1D472D]">
                  {rec.documentType} — {rec.distributorName}
                </p>
                <p className="font-mono text-xs text-[#5A6258]">{rec.fileNameMasked}</p>
                {rec.reviewerNote && (
                  <p className="mt-1 text-xs text-[#945608]">Reviewer note: {rec.reviewerNote}</p>
                )}
              </div>
              <StatusBadge label={rec.status} tone={toneForStatus(rec.status)} />
            </div>
          ))
        )}
      </div>
    </div>
  );
}

// SC-042 Distributor Profile
export function DistributorProfilePage() {
  const { activeDistributor, updateDistributorProfile, isBusy, lastError, clearError } =
    useAppState();
  const [businessName, setBusinessName] = useState(activeDistributor.businessName);
  const [territory, setTerritory] = useState(activeDistributor.territory);
  const [businessPhone, setBusinessPhone] = useState(activeDistributor.businessPhone ?? '');
  const [channelNote, setChannelNote] = useState(activeDistributor.channelNote ?? '');

  useEffect(() => {
    setBusinessName(activeDistributor.businessName);
    setTerritory(activeDistributor.territory);
    setBusinessPhone(activeDistributor.businessPhone ?? '');
    setChannelNote(activeDistributor.channelNote ?? '');
  }, [activeDistributor]);

  return (
    <div className="max-w-2xl space-y-6">
      <PageHeader
        screenId="SC-042"
        scope="B"
        title="Distributor Business Profile"
        subtitle="View approved partner identifiers and persist business profile changes."
      />
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          await updateDistributorProfile(activeDistributor.id, {
            businessName,
            territory,
            businessPhone,
            channelNote,
          });
        }}
        className="rounded-2xl border border-[#E4E5DC] bg-white p-6 space-y-4"
      >
        <div className="flex items-center gap-2 text-xs text-[#285B3B] font-mono">
          <ShieldCheck className="w-4 h-4" />
          <span>
            Distributor Code: {activeDistributor.distributorCode} · Level {activeDistributor.level}
          </span>
        </div>
        <InlineErrorAlert message={lastError} onDismiss={clearError} />
        <FormField label="Registered Business Name" required>
          <input
            className={inputClassName}
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
            required
          />
        </FormField>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Operating Territory" required>
            <input
              className={inputClassName}
              value={territory}
              onChange={(e) => setTerritory(e.target.value)}
              required
            />
          </FormField>
          <FormField label="Business Contact Phone">
            <input
              className={inputClassName}
              value={businessPhone}
              onChange={(e) => setBusinessPhone(e.target.value)}
              placeholder="+234 800 000 0000"
            />
          </FormField>
        </div>
        <FormField label="Channel / Salon Note">
          <input
            className={inputClassName}
            value={channelNote}
            onChange={(e) => setChannelNote(e.target.value)}
            placeholder="e.g. Retail shelf & braiding studio"
          />
        </FormField>
        <Button type="submit" loading={isBusy}>
          Save Partner Settings
        </Button>
      </form>
    </div>
  );
}

// SC-043 Distributor Support
export function DistributorSupportPage() {
  const {
    activeDistributorTickets,
    submitSupportTicket,
    activeDistributor,
    isBusy,
    lastError,
    clearError,
  } = useAppState();
  const [category, setCategory] = useState('Orders & Fulfilment');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || message.trim().length < 10) return;
    const tkt = await submitSupportTicket(
      activeDistributor.name,
      'distributor',
      subject.trim(),
      category,
      message.trim()
    );
    if (!tkt) return;
    setSubmittedRef(tkt.reference);
    setSubject('');
    setMessage('');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        screenId="SC-043"
        scope="B"
        title="Distributor Support"
        subtitle={`Submit operational or ledger enquiries for ${activeDistributor.businessName}.`}
      />

      <InlineErrorAlert message={lastError} onDismiss={clearError} />

      {submittedRef && (
        <div className="rounded-xl border border-[#B7E4C7] bg-[#ECFDF3] p-4 flex items-center gap-2 text-sm text-[#156839]">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>
            Support enquiry logged under reference <strong className="font-mono">{submittedRef}</strong>.
          </span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="rounded-2xl border border-[#E4E5DC] bg-white p-6 space-y-4">
        <FormField label="Enquiry Topic">
          <select className={inputClassName} value={category} onChange={(e) => setCategory(e.target.value)}>
            <option>Orders &amp; Fulfilment</option>
            <option>KYC &amp; Onboarding</option>
            <option>Referral Attribution</option>
            <option>Cashback Ledger Query</option>
          </select>
        </FormField>
        <FormField label="Subject" required>
          <input className={inputClassName} value={subject} onChange={(e) => setSubject(e.target.value)} required placeholder="Summary of issue" />
        </FormField>
        <FormField label="Details" required>
          <textarea rows={4} className={inputClassName} value={message} onChange={(e) => setMessage(e.target.value)} required placeholder="Include order or ledger reference..." />
        </FormField>
        <Button type="submit" loading={isBusy}>Submit Support Ticket</Button>
      </form>

      <div className="rounded-2xl border border-[#E4E5DC] bg-white divide-y divide-[#E4E5DC]">
        {activeDistributorTickets.length === 0 ? (
          <div className="p-6 text-xs text-[#5A6258]">
            No support tickets logged for {activeDistributor.name} yet.
          </div>
        ) : (
          activeDistributorTickets.map((t) => (
            <div key={t.id} className="p-4 flex flex-wrap items-center justify-between gap-2 text-sm">
              <div>
                <p className="font-mono text-xs text-[#5A6258]">{t.reference} · {t.createdAt}</p>
                <p className="font-semibold text-[#1D472D]">{t.subject}</p>
              </div>
              <StatusBadge label={t.status} tone="warning" />
            </div>
          ))
        )}
      </div>
    </div>
  );
}
