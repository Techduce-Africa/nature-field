import React, { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  ClipboardCheck,
  CreditCard,
  Coins,
  Eye,
  EyeOff,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { useAppState } from '../../app/AppStateContext';
import { useRouter } from '../../app/router';
import { FoundationPanel } from './FoundationPanel';
import { ProductOperationsWorkspace } from './ProductOperationsWorkspace';

declare const __NF_CONNECTED__: boolean;
import {
  DemoAuthCard,
  InlineErrorAlert,
  SvgCashbackDistributionChart,
  SvgOrderChannelTrendChart,
  TriageQueuePanel,
} from '../../components/shared';
import {
  Button,
  EmptyState,
  FormField,
  GovernanceBanner,
  Modal,
  PageHeader,
  StatCard,
  StatusBadge,
  inputClassName,
  toneForStatus,
} from '../../components/ui';
import {
  buildOrderTrendPoints,
  DashboardHeader,
  DashboardMetric,
  DashboardRange,
  DashboardSectionHeading,
  InteractiveBarChart,
  TrendPoint,
} from '../../components/DashboardAnalytics';
import {
  ApplicationStatus,
  DistributorAccount,
  Order,
  OrderStatus,
  Product,
} from '../../types';
import {
  formatNgn,
  summarizeCashbackByStatus,
} from '../../utils/commerce';

// Staff & Admin Demo Sign-In Route (/admin/auth)
export function AdminAuthPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        screenId="SC-044"
        scope="B"
        title="Staff & Business Admin Sign In"
        subtitle={__NF_CONNECTED__ ? 'Sign in to the local backend foundation.' : 'Authenticate into Ops Staff, Restricted KYC Reviewer, Finance Reviewer, or Super Admin role.'}
      />
      {__NF_CONNECTED__ ? <FoundationPanel /> : <DemoAuthCard portal="admin" />}
    </div>
  );
}

// SC-044 Admin Dashboard — Exception-First Operational Triage
export function AdminDashboardPage() {
  const {
    orders,
    applications,
    kycRecords,
    cashbackLedger,
    distinctCustomers,
    distributors,
    products,
    adminTriageItems,
    auditLogs,
  } = useAppState();
  const { navigate } = useRouter();
  const [trendRange, setTrendRange] = useState<DashboardRange>('30d');
  const orderTrend = buildOrderTrendPoints(orders, trendRange, 'retail_customer');
  const statusCounts = orders.reduce<Record<string, number>>((counts, order) => {
    counts[order.status] = (counts[order.status] ?? 0) + 1;
    return counts;
  }, {});
  const orderStatusData: TrendPoint[] = Object.entries(statusCounts).map(([label, count]) => ({
    label,
    primaryValue: count,
  }));

  const pendingOrders = orders.filter(
    (o) => o.status === 'Pending Verification' || o.paymentStatus === 'Pending'
  ).length;
  const openApps = applications.filter(
    (a) => a.status === 'Pending Review' || a.status === 'Correction Requested'
  ).length;
  const pendingKyc = kycRecords.filter(
    (k) => k.status === 'Pending Review' || k.status === 'Correction Requested'
  ).length;
  const pendingCashback = cashbackLedger.filter(
    (c) => c.status === 'Pending' || c.status === 'Estimated'
  ).length;
  const cbTotals = summarizeCashbackByStatus(cashbackLedger);
  const recentOrders = [...orders].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)).slice(0, 4);

  return (
    <div className="space-y-6">
      <DashboardHeader
        screenId="SC-044"
        scope="B"
        eyebrow="Business administration · sample records"
        title="Operations & Management Dashboard"
        description="Identify orders, applications and compliance cases that need attention, then open the relevant queue."
        actions={<>
          <Button onClick={() => navigate('/admin/orders')}>Open order queue <ArrowUpRight aria-hidden="true" className="size-4" /></Button>
          <Button variant="outline" onClick={() => navigate('/admin/products')}>Manage catalogue</Button>
          <Button variant="outline" onClick={() => navigate('/admin/reports')}>View reports</Button>
        </>}
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <DashboardMetric
          label="Orders pending check"
          value={pendingOrders}
          context={`${orders.length} total order fixtures`}
          icon={CreditCard}
          tone={pendingOrders ? 'amber' : 'forest'}
        />
        <DashboardMetric
          label="Applications open"
          value={openApps}
          context="Local onboarding review records"
          icon={ClipboardCheck}
          tone={openApps ? 'amber' : 'forest'}
        />
        <DashboardMetric
          label="KYC cases queued"
          value={pendingKyc}
          context="Pending review or correction"
          icon={ShieldCheck}
          tone={pendingKyc ? 'clay' : 'forest'}
        />
        <DashboardMetric
          label="Cashback reviews"
          value={pendingCashback}
          context="Estimated and pending sample ledger entries"
          icon={Coins}
          tone={pendingCashback ? 'amber' : 'forest'}
        />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="space-y-5 xl:col-span-7">
          <InteractiveBarChart
            title="Recorded order activity by channel"
            description="Sample order totals by fixture date. The selected window ends on the latest fixture; amounts are not verified revenue or payment."
            data={orderTrend}
            primaryLabel="Retail sample orders"
            secondaryLabel="Distributor sample orders"
            formatValue={formatNgn}
            period={trendRange}
            onPeriodChange={setTrendRange}
            periodLabel="Order activity period"
            accent="forest"
          />
          <section className="rounded-xl border border-[#E4E5DC] bg-white p-5">
            <DashboardSectionHeading eyebrow="Order operations" title="Recent orders"
              action={<Button variant="outline" size="sm" onClick={() => navigate('/admin/orders')}>Manage orders</Button>} />
            {recentOrders.length === 0 ? <p className="mt-4 text-sm text-[#5A6258]">No sample orders recorded yet.</p> : (
              <ul className="mt-3 divide-y divide-[#E4E5DC]">
                {recentOrders.map(order => (
                  <li key={order.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
                    <div className="min-w-0">
                      <p className="break-words font-mono text-sm font-semibold text-[#1D472D]">{order.reference}</p>
                      <p className="mt-1 text-xs text-[#5A6258]"><time dateTime={order.createdAt}>{order.createdAt.slice(0, 10)}</time> · {formatNgn(order.totalNgn)}</p>
                    </div>
                    <StatusBadge label={order.status} tone={toneForStatus(order.status)} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
        <div className="space-y-5 xl:col-span-5">
          <TriageQueuePanel
            title="Priority Exception Triage Queue"
            items={adminTriageItems}
            emptyTitle="All operational, compliance, and finance queues clear"
            emptyDescription="No pending verification orders, open onboarding applications, KYC checks, or pending cashback approvals require immediate triage."
            onNavigate={navigate}
          />
          <InteractiveBarChart
            title="Order fulfilment mix"
            description="Current count of local order fixtures by fulfilment state."
            data={orderStatusData}
            primaryLabel="Sample orders"
            formatValue={(value) => String(value)}
            accent="amber"
          />
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <section className="rounded-2xl border border-[#E4E5DC] bg-white p-5 sm:p-6">
        <DashboardSectionHeading
          eyebrow="Management reporting"
          title="Business performance & catalogue"
          description="Review sample records or open their respective operational workspaces."
          action={
            <button
              type="button"
              onClick={() => navigate('/admin/products')}
              className="inline-flex min-h-10 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-[#285B3B] hover:bg-[#F5F1E5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#285B3B]"
            >
              Catalogue <ArrowUpRight aria-hidden="true" className="size-3.5" />
            </button>
          }
        />
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {[
            { label: 'Order records', value: orders.length, route: '/admin/orders' },
            { label: 'Customer records', value: distinctCustomers.length, route: '/admin/customers' },
            { label: 'Distributor accounts', value: distributors.length, route: '/admin/distributors' },
            { label: 'Distributor applications', value: applications.length, route: '/admin/applications' },
            { label: 'Published catalogue fixtures', value: products.filter((p) => p.published).length, route: '/admin/products' },
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => navigate(item.route)}
              className="flex min-h-20 items-center justify-between gap-3 rounded-xl border border-[#E4E5DC] bg-[#FAFAF7] p-4 text-left hover:border-[#B7C7B1] hover:bg-[#F5F1E5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#285B3B]"
            >
              <span className="text-xs leading-relaxed text-[#5A6258]">{item.label}</span>
              <span className="font-mono text-lg font-semibold tabular-nums text-[#1D472D]">{item.value}</span>
            </button>
          ))}
        </div>
      </section>
      <SvgCashbackDistributionChart
        totals={cbTotals}
        title="Draft cashback ledger states"
        subtitle="Illustrative development records · no payable or withdrawable balance."
      />
      </div>

      <section className="rounded-2xl border border-[#E4E5DC] bg-white p-5 space-y-3 sm:p-6">
        <DashboardSectionHeading
          eyebrow="Governance trail"
          title="Recent audit activity"
          description="Read-only preview of local administrative and commerce mutations."
          action={
            <button
              type="button"
              onClick={() => navigate('/admin/audit')}
              className="inline-flex min-h-10 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-[#285B3B] hover:bg-[#F5F1E5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#285B3B]"
            >
              <ShieldCheck aria-hidden="true" className="size-3.5" />
              System audit
            </button>
          }
        />
        {auditLogs.length === 0 ? (
          <p className="rounded-xl bg-[#F7F7F3] p-4 text-sm text-[#5A6258]">
            No local audit fixtures are available.
          </p>
        ) : (
          <div className="divide-y divide-[#F0EFE8]">
            {auditLogs.slice(0, 5).map((entry) => (
              <div
                key={entry.id}
                className="flex flex-col gap-2 py-3 text-xs sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-[#1D472D]">{entry.action}</p>
                  <p className="mt-0.5 break-words font-mono text-[11px] text-[#5A6258]">
                    {entry.timestamp} · {entry.actor} · {entry.target}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge label={entry.category} tone="neutral" />
                  <StatusBadge label={entry.outcome} tone={toneForStatus(entry.outcome)} />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

// SC-045 Admin Orders
export function AdminOrdersPage() {
  const { orders, updateOrderStatus, isBusy, lastError, clearError } = useAppState();
  const { search, navigate } = useRouter();
  const [statusFilter, setStatusFilter] = useState('All');
  const [channelFilter, setChannelFilter] = useState('All');
  const [orderQuery, setOrderQuery] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [reasonDraft, setReasonDraft] = useState('');
  const [markPaid, setMarkPaid] = useState(true);

  const filtered = orders.filter((order) => {
    const query = orderQuery.trim().toLocaleLowerCase();
    const matchesQuery =
      !query ||
      [
        order.reference,
        order.customerName,
        order.customerEmail,
        ...order.items.flatMap((item) => [item.sku, item.productName]),
      ].some((value) => value.toLocaleLowerCase().includes(query));
    const matchesStatus = statusFilter === 'All' || order.status === statusFilter;
    const matchesChannel =
      channelFilter === 'All' ||
      (channelFilter === 'Distributor' && order.channel === 'distributor_own_purchase') ||
      (channelFilter === 'Retail' && order.channel === 'retail_customer');
    return matchesQuery && matchesStatus && matchesChannel;
  });

  const openManage = (o: Order) => {
    clearError();
    setSelectedOrder(o);
    setReasonDraft(o.notes ?? '');
    setMarkPaid(o.paymentStatus !== 'Paid (Simulated)');
  };

  useEffect(() => {
    const reference = new URLSearchParams(search).get('order');
    const target = reference && orders.find((order) => order.reference === reference);
    if (target) openManage(target);
  }, [orders, search]);

  const handleTransition = async (nextStatus: OrderStatus) => {
    if (!selectedOrder) return;
    const ok = await updateOrderStatus(
      selectedOrder.id,
      nextStatus,
      reasonDraft,
      nextStatus === 'Processing' || nextStatus === 'Dispatched' || nextStatus === 'Delivered'
        ? markPaid
        : false
    );
    if (ok) {
      setSelectedOrder(null);
      setReasonDraft('');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        screenId="SC-045"
        scope="E"
        title="Orders Management"
        subtitle="Inspect order details, confirm payment verification, update fulfilment state, or cancel/refund with mandatory audit reason."
      />

      <InlineErrorAlert message={lastError} onDismiss={clearError} />

      <GovernanceBanner
        tone="warning"
        title="Sample order operations"
        message="Orders, payment statuses, and fulfilment changes here are local fixtures. Payment verification, stock allocation, dispatch evidence, and customer notifications are not connected."
      />

      <section aria-label="Order search and filters" className="grid gap-3 rounded-xl border border-[#E4E5DC] bg-white p-4 sm:grid-cols-[minmax(0,1fr)_auto]">
        <FormField label="Search orders, customers, products or SKUs" htmlFor="admin-order-search">
          <div className="relative">
            <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#5A6258]" />
            <input id="admin-order-search" type="search" className={`${inputClassName} pl-9`} value={orderQuery} onChange={(event) => setOrderQuery(event.target.value)} placeholder="Reference, customer, product or SKU" />
          </div>
        </FormField>
        <FormField label="Order channel" htmlFor="admin-order-channel">
          <select id="admin-order-channel" className={inputClassName} value={channelFilter} onChange={(event) => setChannelFilter(event.target.value)}>
            <option>All</option>
            <option>Retail</option>
            <option>Distributor</option>
          </select>
        </FormField>
      </section>

      <div className="flex flex-wrap gap-2">
        {[
          'All',
          'Pending Verification',
          'Processing',
          'Dispatched',
          'Delivered',
          'Cancelled',
          'Refunded',
        ].map((st) => (
          <button
            key={st}
            type="button"
            aria-pressed={statusFilter === st}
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

      {filtered.length === 0 ? (
        <EmptyState
          title="No sample orders match these filters"
          description="Clear the search or choose a different channel or fulfilment state."
          actionLabel="Clear order filters"
          onAction={() => {
            setStatusFilter('All');
            setChannelFilter('All');
            setOrderQuery('');
          }}
        />
      ) : (
        <>
          <div className="hidden md:block rounded-2xl border border-[#E4E5DC] bg-white overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E4E5DC] bg-[#F7F7F3] uppercase tracking-wider text-[#5A6258]">
                  <tr>
                    <th className="px-4 py-3">Ref</th>
                    <th className="px-4 py-3">Customer / Partner</th>
                    <th className="px-4 py-3">Channel</th>
                    <th className="px-4 py-3">Payment</th>
                    <th className="px-4 py-3">Fulfilment</th>
                    <th className="px-4 py-3 text-right">Total</th>
                    <th className="px-4 py-3 text-right">Manage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EFE8]">
                  {filtered.map((o) => (
                    <tr key={o.id} className="hover:bg-[#FFFEFA]">
                      <td className="px-4 py-3 font-mono font-semibold text-[#1D472D]">
                        {o.reference}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-[#252B25]">{o.customerName}</p>
                        <p className="text-[#5A6258]">{o.customerEmail}</p>
                      </td>
                      <td className="px-4 py-3 text-[#5A6258]">
                        {o.channel === 'distributor_own_purchase' ? 'Distributor' : 'Retail'}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge
                          label={o.paymentStatus}
                          tone={toneForStatus(o.paymentStatus)}
                        />
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge label={o.status} tone={toneForStatus(o.status)} />
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums">
                        {formatNgn(o.totalNgn)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button size="sm" variant="outline" onClick={() => openManage(o)}>
                          Manage
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="md:hidden space-y-3">
            {filtered.map((o) => (
              <div
                key={o.id}
                className="rounded-2xl border border-[#E4E5DC] bg-white p-4 space-y-2.5 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono font-semibold text-[#1D472D]">{o.reference}</p>
                    <p className="font-medium text-[#252B25]">{o.customerName}</p>
                  </div>
                  <span className="font-mono font-semibold text-sm tabular-nums text-[#1D472D]">
                    {formatNgn(o.totalNgn)}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <StatusBadge label={o.paymentStatus} tone={toneForStatus(o.paymentStatus)} />
                  <StatusBadge label={o.status} tone={toneForStatus(o.status)} />
                </div>
                <div className="pt-1 flex items-center justify-between">
                  <span className="text-[#5A6258]">
                    {o.channel === 'distributor_own_purchase' ? 'Distributor Order' : 'Retail Order'}
                  </span>
                  <Button size="sm" variant="outline" onClick={() => openManage(o)}>
                    Manage
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <Modal
        open={Boolean(selectedOrder)}
        title={selectedOrder ? `Manage Order ${selectedOrder.reference}` : ''}
        onClose={() => {
          clearError();
          setSelectedOrder(null);
        }}
      >
        {selectedOrder && (
          <div className="space-y-4">
            <InlineErrorAlert message={lastError} onDismiss={clearError} />
            <p className="text-xs text-[#5A6258]">
              Recipient: <strong>{selectedOrder.customerName}</strong> ·{' '}
              {selectedOrder.shippingAddressText}
            </p>
            <div aria-label="Order lifecycle summary" className="grid gap-2 rounded-xl bg-[#F7F7F3] p-3 sm:grid-cols-3">
              <div><p className="text-[11px] text-[#667063]">Order channel</p><p className="mt-1 text-xs font-semibold">{selectedOrder.channel === 'distributor_own_purchase' ? 'Distributor own purchase' : 'Retail'}</p></div>
              <div><p className="text-[11px] text-[#667063]">Payment</p><StatusBadge label={selectedOrder.paymentStatus} tone={toneForStatus(selectedOrder.paymentStatus)} /></div>
              <div><p className="text-[11px] text-[#667063]">Fulfilment</p><StatusBadge label={selectedOrder.status} tone={toneForStatus(selectedOrder.status)} /></div>
              <p className="text-[11px] leading-4 text-[#667063] sm:col-span-3">Payment state is simulated. A confirmed fixture status is not a provider settlement event or stock reservation.</p>
            </div>
            <div className="divide-y divide-[#F0EFE8] border rounded-xl p-3 border-[#E4E5DC]">
              {selectedOrder.items.map((item) => (
                <div key={item.sku} className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs">
                  <span>
                    {item.productName} ({item.variantLabel}) × {item.quantity}
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="font-mono">{formatNgn(item.unitPriceNgn * item.quantity)}</span>
                    <Button size="sm" variant="outline" onClick={() => navigate(`/admin/products?workspace=inventory&sku=${encodeURIComponent(item.sku)}`)}>Inspect SKU</Button>
                  </span>
                </div>
              ))}
            </div>

            <FormField label="Operational / Audit Reason Note">
              <input
                className={inputClassName}
                value={reasonDraft}
                onChange={(e) => setReasonDraft(e.target.value)}
                placeholder="e.g. Payment settled via webhook OR Customer requested cancellation..."
              />
              <p className="text-[11px] text-[#5A6258]">
                Mandatory (min 4 characters) when cancelling or refunding an order; logged in system audit.
              </p>
            </FormField>

            <label className="flex items-center gap-2 text-xs text-[#252B25] cursor-pointer">
              <input
                type="checkbox"
                checked={markPaid}
                onChange={(e) => setMarkPaid(e.target.checked)}
                className="accent-[#285B3B]"
              />
              <span>Confirm payment status as Paid (Simulated) when advancing fulfilment</span>
            </label>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#1D472D]">
                Update Fulfilment, Cancel, or Refund State:
              </p>
              <div className="flex flex-wrap gap-2">
                {(['Processing', 'Dispatched', 'Delivered'] as OrderStatus[]).map((st) => (
                  <Button
                    key={st}
                    size="sm"
                    variant="secondary"
                    loading={isBusy}
                    onClick={() => handleTransition(st)}
                  >
                    Mark {st}
                  </Button>
                ))}
                <Button
                  size="sm"
                  variant="outline"
                  loading={isBusy}
                  onClick={() => handleTransition('Cancelled')}
                >
                  Cancel Order
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  loading={isBusy}
                  onClick={() => handleTransition('Refunded')}
                >
                  Process Refund
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

// SC-046 Admin Products
export function LegacyAdminProductsPage() {
  const {
    products,
    updateProductVariant,
    toggleProductPublished,
    isBusy,
    lastError,
    clearError,
  } = useAppState();
  const [editingVariant, setEditingVariant] = useState<{
    product: Product;
    variant: Product['variants'][number];
  } | null>(null);
  const [priceDraft, setPriceDraft] = useState('');
  const [stockDraft, setStockDraft] = useState('');
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [quantityFilter, setQuantityFilter] = useState('all');
  const [publicationFilter, setPublicationFilter] = useState('all');
  const [sortBy, setSortBy] = useState('product');
  const [validationErrors, setValidationErrors] = useState<{ price?: string; quantity?: string }>({});
  const [saveMessage, setSaveMessage] = useState('');

  const variantRows = products.flatMap((product) =>
    product.variants.map((variant) => ({ product, variant }))
  );
  const categories = [...new Set(products.map((product) => product.category))].sort((a, b) =>
    a.localeCompare(b)
  );
  const filtersActive =
    Boolean(query.trim()) ||
    categoryFilter !== 'all' ||
    quantityFilter !== 'all' ||
    publicationFilter !== 'all';
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const filteredRows = variantRows
    .filter(({ product, variant }) => {
      const matchesQuery =
        !normalizedQuery ||
        [product.name, product.category, variant.sku, variant.label, variant.sizeText]
          .some((value) => value.toLocaleLowerCase().includes(normalizedQuery));
      const matchesCategory = categoryFilter === 'all' || product.category === categoryFilter;
      const matchesQuantity =
        quantityFilter === 'all' ||
        (quantityFilter === 'zero' && variant.stockQty === 0) ||
        (quantityFilter === 'positive' && variant.stockQty > 0);
      const matchesPublication =
        publicationFilter === 'all' ||
        (publicationFilter === 'published' && product.published) ||
        (publicationFilter === 'hidden' && !product.published);
      return matchesQuery && matchesCategory && matchesQuantity && matchesPublication;
    })
    .sort((a, b) => {
      if (sortBy === 'sku') return a.variant.sku.localeCompare(b.variant.sku);
      if (sortBy === 'quantity') return b.variant.stockQty - a.variant.stockQty;
      return a.product.name.localeCompare(b.product.name) ||
        a.variant.label.localeCompare(b.variant.label);
    });

  const openEditor = (product: Product, variant: Product['variants'][number]) => {
    clearError();
    setValidationErrors({});
    setSaveMessage('');
    setEditingVariant({ product, variant });
    setPriceDraft(String(variant.illustrativePriceNgn));
    setStockDraft(String(variant.stockQty));
  };

  const selectVariant = (variantId: string) => {
    if (!editingVariant) return;
    const variant = editingVariant.product.variants.find((item) => item.id === variantId);
    if (!variant) return;
    clearError();
    setValidationErrors({});
    setSaveMessage('');
    setEditingVariant({ product: editingVariant.product, variant });
    setPriceDraft(String(variant.illustrativePriceNgn));
    setStockDraft(String(variant.stockQty));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingVariant) return;
    const price = Number(priceDraft.trim());
    const stock = Number(stockDraft.trim());
    const errors = {
      price:
        !priceDraft.trim() || !Number.isSafeInteger(price) || price < 500
          ? 'Enter a whole-number illustrative price of at least ₦500.'
          : undefined,
      quantity:
        !stockDraft.trim() || !Number.isSafeInteger(stock) || stock < 0
          ? 'Enter a whole-number quantity that is zero or greater.'
          : undefined,
    };
    setValidationErrors(errors);
    setSaveMessage('');
    clearError();
    if (errors.price || errors.quantity) return;

    const ok = await updateProductVariant(
      editingVariant.product.id,
      editingVariant.variant.id,
      price,
      stock
    );
    if (ok) {
      const updatedVariant = {
        ...editingVariant.variant,
        illustrativePriceNgn: price,
        stockQty: stock,
        inStock: stock > 0,
      };
      const updatedProduct = {
        ...editingVariant.product,
        variants: editingVariant.product.variants.map((variant) =>
          variant.id === updatedVariant.id ? updatedVariant : variant
        ),
      };
      setEditingVariant({ product: updatedProduct, variant: updatedVariant });
      setPriceDraft(String(price));
      setStockDraft(String(stock));
      setSaveMessage('Saved in this isolated development preview only. No live offer or inventory movement was changed.');
    }
  };

  const clearFilters = () => {
    setQuery('');
    setCategoryFilter('all');
    setQuantityFilter('all');
    setPublicationFilter('all');
    setSortBy('product');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        screenId="SC-046"
        scope="E"
        title="Products & Catalogue Management"
        subtitle="Review the existing product and SKU fixtures, then edit a specific variant or publication state."
      />

      <InlineErrorAlert message={lastError} onDismiss={clearError} />

      <section aria-label="Catalogue filters" className="rounded-2xl border border-[#E4E5DC] bg-white p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <FormField label="Search products, variants or SKUs" htmlFor="catalogue-search">
            <div className="relative">
              <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#5A6258]" />
              <input
                id="catalogue-search"
                type="search"
                className={`${inputClassName} pl-9`}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Name, size or SKU"
              />
            </div>
          </FormField>
          <FormField label="Category" htmlFor="catalogue-category">
            <select id="catalogue-category" className={inputClassName} value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
              <option value="all">All categories</option>
              {categories.map((category) => <option key={category} value={category}>{category}</option>)}
            </select>
          </FormField>
          <FormField label="Recorded quantity" htmlFor="catalogue-quantity">
            <select id="catalogue-quantity" className={inputClassName} value={quantityFilter} onChange={(event) => setQuantityFilter(event.target.value)}>
              <option value="all">Any quantity</option>
              <option value="zero">Zero recorded units</option>
              <option value="positive">Positive recorded units</option>
            </select>
          </FormField>
          <FormField label="Publication state" htmlFor="catalogue-publication">
            <select id="catalogue-publication" className={inputClassName} value={publicationFilter} onChange={(event) => setPublicationFilter(event.target.value)}>
              <option value="all">All states</option>
              <option value="published">Published</option>
              <option value="hidden">Hidden draft</option>
            </select>
          </FormField>
          <FormField label="Sort by" htmlFor="catalogue-sort">
            <select id="catalogue-sort" className={inputClassName} value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
              <option value="product">Product name</option>
              <option value="sku">SKU</option>
              <option value="quantity">Recorded quantity</option>
            </select>
          </FormField>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E4E5DC] pt-3">
          <p aria-live="polite" className="text-xs text-[#5A6258]">
            Showing <span className="font-semibold text-[#252B25]">{filteredRows.length}</span> of {variantRows.length} SKU variants
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-xs text-[#5A6258]">Sample catalogue values only · no live stock or offers</p>
            {filtersActive && (
              <Button size="sm" variant="outline" onClick={clearFilters}>Clear filters</Button>
            )}
          </div>
        </div>
      </section>

      {filteredRows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#CFD2C4] bg-white px-5 py-12 text-center">
          <h2 className="font-semibold text-[#1D472D]">No SKU variants match these filters</h2>
          <p className="mt-1 text-sm text-[#5A6258]">Try a different search or clear the selected filters.</p>
        </div>
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-2xl border border-[#E4E5DC] bg-white xl:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <caption className="sr-only">Product variants, illustrative prices, recorded quantities and publication state</caption>
                <thead className="border-b border-[#E4E5DC] bg-[#F7F7F3] uppercase tracking-wider text-[#5A6258]">
                  <tr>
                    <th scope="col" className="px-4 py-3">SKU</th>
                    <th scope="col" className="px-4 py-3">Product / variant</th>
                    <th scope="col" className="px-4 py-3">Category</th>
                    <th scope="col" className="px-4 py-3 text-right">Illustrative unit price</th>
                    <th scope="col" className="px-4 py-3 text-right">Recorded units</th>
                    <th scope="col" className="px-4 py-3">Visibility</th>
                    <th scope="col" className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EFE8]">
                  {filteredRows.map(({ product, variant }) => (
                    <tr key={variant.id}>
                      <td className="px-4 py-3 font-mono text-[#5A6258]">{variant.sku}</td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#1D472D]">{product.name}</p>
                        <p className="mt-0.5 text-[#5A6258]">{variant.label}</p>
                      </td>
                      <td className="px-4 py-3 text-[#5A6258]">{product.category}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">{formatNgn(variant.illustrativePriceNgn)}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">{variant.stockQty}</td>
                      <td className="px-4 py-3">
                        <StatusBadge label={product.published ? 'Published' : 'Hidden Draft'} tone={product.published ? 'success' : 'neutral'} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex gap-1.5">
                          <Button size="sm" variant="outline" disabled={isBusy} onClick={() => openEditor(product, variant)} aria-label={`Edit SKU ${variant.sku} — ${product.name} (${variant.label})`}>
                            Edit SKU
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={isBusy}
                            onClick={() => toggleProductPublished(product.id)}
                            aria-label={product.published ? `Unpublish ${product.name}` : `Publish ${product.name}`}
                          >
                            {product.published ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-3 xl:hidden">
            {filteredRows.map(({ product, variant }) => (
              <article key={variant.id} className="space-y-3 rounded-2xl border border-[#E4E5DC] bg-white p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-mono text-xs text-[#5A6258]">SKU {variant.sku}</p>
                    <h2 className="mt-1 text-sm font-semibold text-[#1D472D]">{product.name}</h2>
                    <p className="text-xs text-[#5A6258]">{variant.label} · {product.category}</p>
                  </div>
                  <StatusBadge label={product.published ? 'Published' : 'Hidden Draft'} tone={product.published ? 'success' : 'neutral'} />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E4E5DC] pt-3 text-xs">
                  <p className="font-mono tabular-nums text-[#252B25]">
                    {formatNgn(variant.illustrativePriceNgn)} · {variant.stockQty} recorded units
                  </p>
                  <div className="flex gap-1.5">
                    <Button size="sm" variant="outline" disabled={isBusy} onClick={() => openEditor(product, variant)} aria-label={`Edit SKU ${variant.sku} — ${product.name} (${variant.label})`}>Edit SKU</Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={isBusy}
                      onClick={() => toggleProductPublished(product.id)}
                      aria-label={product.published ? `Unpublish ${product.name}` : `Publish ${product.name}`}
                    >
                      {product.published ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </Button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      <Modal
        open={Boolean(editingVariant)}
        title={editingVariant ? `Manage ${editingVariant.product.name}` : ''}
        onClose={() => {
          clearError();
          setValidationErrors({});
          setSaveMessage('');
          setEditingVariant(null);
        }}
      >
        <form noValidate onSubmit={handleSave} className="space-y-4">
          <InlineErrorAlert message={lastError} onDismiss={clearError} />
          {editingVariant && (
            <>
              <section aria-label="Product details" className="space-y-2 rounded-xl border border-[#E4E5DC] bg-[#F7F7F3] p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-[#5A6258]">
                      {editingVariant.product.category} · {editingVariant.product.variants.length} SKU variants
                    </p>
                    <p className="mt-1 text-sm font-semibold text-[#1D472D]">{editingVariant.product.shortSummary}</p>
                  </div>
                  <StatusBadge
                    label={editingVariant.product.published ? 'Published' : 'Hidden draft'}
                    tone={editingVariant.product.published ? 'success' : 'neutral'}
                  />
                </div>
                <p className="text-xs leading-relaxed text-[#5A6258]">{editingVariant.product.description}</p>
                <p className="text-xs text-[#5A6258]">Existing demo catalogue content · product copy and claims are not edited here.</p>
              </section>
              <FormField label="Variant to edit" htmlFor="variant-editor-select">
                <select
                  id="variant-editor-select"
                  className={inputClassName}
                  value={editingVariant.variant.id}
                  onChange={(event) => selectVariant(event.target.value)}
                  disabled={isBusy}
                >
                  {editingVariant.product.variants.map((variant) => (
                    <option key={variant.id} value={variant.id}>
                      {variant.sku} · {variant.label} ({variant.sizeText})
                    </option>
                  ))}
                </select>
              </FormField>
            </>
          )}
          {saveMessage && (
            <p role="status" className="rounded-lg border border-[#B7E4C7] bg-[#ECFDF3] px-3 py-2 text-sm text-[#156839]">
              {saveMessage}
            </p>
          )}
          <FormField
            label="Illustrative Unit Price (NGN)"
            htmlFor="variant-price"
            helper="Preview-only value; not an approved offer."
            error={validationErrors.price}
          >
            <input
              id="variant-price"
              type="number"
              className={`${inputClassName} font-mono`}
              value={priceDraft}
              onChange={(e) => {
                setPriceDraft(e.target.value);
                setValidationErrors((current) => ({ ...current, price: undefined }));
                setSaveMessage('');
                clearError();
              }}
              min={500}
              step={1}
              required
              disabled={isBusy}
              aria-invalid={Boolean(validationErrors.price)}
            />
          </FormField>
          <FormField
            label="Recorded Quantity for SKU"
            htmlFor="variant-quantity"
            helper="Preview fixture only; no inventory movement is recorded."
            error={validationErrors.quantity}
          >
            <input
              id="variant-quantity"
              type="number"
              className={`${inputClassName} font-mono`}
              value={stockDraft}
              onChange={(e) => {
                setStockDraft(e.target.value);
                setValidationErrors((current) => ({ ...current, quantity: undefined }));
                setSaveMessage('');
                clearError();
              }}
              min={0}
              step={1}
              required
              disabled={isBusy}
              aria-invalid={Boolean(validationErrors.quantity)}
            />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                clearError();
                setValidationErrors({});
                setSaveMessage('');
                setEditingVariant(null);
              }}
            >
              Cancel
            </Button>
            <Button type="submit" loading={isBusy}>
              Save variant changes
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export const AdminProductsPage = ProductOperationsWorkspace;

// SC-047 Admin Customers
export function AdminCustomersPage() {
  const { distinctCustomers, tickets } = useAppState();
  const [query, setQuery] = useState('');

  const q = query.trim().toLowerCase();
  const rows = distinctCustomers.filter(
    (c) =>
      !q ||
      c.fullName.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.phone.toLowerCase().includes(q)
  );

  const countTickets = (name: string) =>
    tickets.filter(
      (t) => t.requesterRole === 'customer' && t.requesterName.toLowerCase() === name.toLowerCase()
    ).length;

  return (
    <div className="space-y-6">
      <PageHeader
        screenId="SC-047"
        scope="E"
        title="Customer Directory (Distinct Retail Accounts)"
        subtitle="Aggregated across registered profiles and guest retail checkout buyers, showing verified paid spend."
      />

      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-[#5A6258] absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search customer by name, email, or phone..."
          className={`${inputClassName} pl-9`}
        />
      </div>

      {rows.length === 0 ? (
        <EmptyState
          title="No customers match your search"
          description="Clear the search filter to inspect all registered and checkout retail customers."
          actionLabel="Clear Search"
          onAction={() => setQuery('')}
        />
      ) : (
        <>
          <div className="hidden md:block rounded-2xl border border-[#E4E5DC] bg-white overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E4E5DC] bg-[#F7F7F3] uppercase tracking-wider text-[#5A6258]">
                <tr>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Account Source</th>
                  <th className="px-4 py-3">Last Order</th>
                  <th className="px-4 py-3 text-right">Orders</th>
                  <th className="px-4 py-3 text-right">Tickets</th>
                  <th className="px-4 py-3 text-right">Verified Paid Spend</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EFE8]">
                {rows.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#1D472D]">{c.fullName}</p>
                      <p className="text-[#5A6258]">
                        {c.email} · {c.phone}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        label={c.source}
                        tone={c.source === 'Registered Profile' ? 'success' : 'neutral'}
                      />
                    </td>
                    <td className="px-4 py-3 font-mono text-[#5A6258]">{c.lastOrderDate}</td>
                    <td className="px-4 py-3 text-right font-mono">{c.orderCount}</td>
                    <td className="px-4 py-3 text-right font-mono">{countTickets(c.fullName)}</td>
                    <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums">
                      {formatNgn(c.paidSpendNgn)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="md:hidden space-y-3">
            {rows.map((c) => (
              <div
                key={c.id}
                className="rounded-2xl border border-[#E4E5DC] bg-white p-4 space-y-2 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-[#1D472D]">{c.fullName}</p>
                    <p className="text-[#5A6258]">{c.email}</p>
                  </div>
                  <StatusBadge
                    label={c.source}
                    tone={c.source === 'Registered Profile' ? 'success' : 'neutral'}
                  />
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[#5A6258]">
                    {c.orderCount} orders · Last {c.lastOrderDate}
                  </span>
                  <span className="font-mono font-semibold text-[#1D472D] tabular-nums">
                    {formatNgn(c.paidSpendNgn)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// SC-048 Admin Applications
export function AdminApplicationsPage() {
  const { applications, reviewApplication, isBusy, lastError, clearError } = useAppState();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const activeApp = applications.find((a) => a.id === activeId);

  const handleDecision = async (
    status: Extract<ApplicationStatus, 'Approved' | 'Correction Requested' | 'Declined'>
  ) => {
    if (!activeApp) return;
    const ok = await reviewApplication(activeApp.id, status, note);
    if (ok) {
      setActiveId(null);
      setNote('');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        screenId="SC-048"
        scope="B"
        title="Distributor Applications Review Queue"
        subtitle="Approve, request corrections, or decline onboarding applications."
      />

      <InlineErrorAlert message={lastError} onDismiss={clearError} />

      <div className="rounded-2xl border border-[#E4E5DC] bg-white divide-y divide-[#E4E5DC]">
        {applications.map((app) => (
          <div
            key={app.id}
            className="p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <p className="font-mono text-xs text-[#5A6258]">
                {app.reference} · Submitted {app.submittedAt}
              </p>
              <p className="font-semibold text-sm text-[#1D472D]">
                {app.businessName} ({app.applicantName})
              </p>
              <p className="text-xs text-[#5A6258]">
                {app.city}, {app.territoryState} · {app.channelFocus}
              </p>
              {app.reviewerNote && (
                <p className="mt-1 text-xs text-[#3F463D]">Note: {app.reviewerNote}</p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <StatusBadge label={app.status} tone={toneForStatus(app.status)} />
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  clearError();
                  setActiveId(app.id);
                  setNote(app.reviewerNote ?? '');
                }}
              >
                Review Case
              </Button>
            </div>
          </div>
        ))}
      </div>

      <Modal
        open={Boolean(activeApp)}
        title={activeApp ? `Review Application ${activeApp.reference}` : ''}
        onClose={() => {
          clearError();
          setActiveId(null);
        }}
      >
        {activeApp && (
          <div className="space-y-4">
            <InlineErrorAlert message={lastError} onDismiss={clearError} />
            <p className="text-xs text-[#5A6258]">
              Applicant: <strong>{activeApp.applicantName}</strong> ({activeApp.businessName}) ·{' '}
              {activeApp.email}
            </p>
            <FormField label="Reviewer Decision Note (Communicated to Applicant)">
              <textarea
                rows={3}
                className={inputClassName}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Explain approval, requested correction, or decline reason..."
              />
              <p className="text-[11px] text-[#5A6258]">
                Required (min 4 characters) when requesting corrections or declining.
              </p>
            </FormField>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" loading={isBusy} onClick={() => handleDecision('Approved')}>
                Approve Application
              </Button>
              <Button
                size="sm"
                variant="secondary"
                loading={isBusy}
                onClick={() => handleDecision('Correction Requested')}
              >
                Request Correction
              </Button>
              <Button
                size="sm"
                variant="danger"
                loading={isBusy}
                onClick={() => handleDecision('Declined')}
              >
                Decline
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

// SC-049 Distributor Accounts
export function AdminDistributorsPage() {
  const { distributors, updateDistributorStatus, isBusy, lastError, clearError } = useAppState();
  const [target, setTarget] = useState<DistributorAccount | null>(null);
  const [reason, setReason] = useState('');

  const handleStatusUpdate = async (status: DistributorAccount['status']) => {
    if (!target) return;
    const ok = await updateDistributorStatus(target.id, status, reason);
    if (ok) {
      setTarget(null);
      setReason('');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        screenId="SC-049"
        scope="B"
        title="Distributor Accounts Directory"
        subtitle="Monitor approved partners, KYC status, and manage account suspensions with mandatory audit logging."
      />

      <GovernanceBanner
        title="Separation of Duties"
        message="Account suspension or reactivation records an audit entry in the security log."
      />

      <div className="hidden md:block rounded-2xl border border-[#E4E5DC] bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E4E5DC] bg-[#F7F7F3] uppercase tracking-wider text-[#5A6258]">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Partner / Business</th>
                <th className="px-4 py-3">Territory</th>
                <th className="px-4 py-3">KYC</th>
                <th className="px-4 py-3">Account State</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0EFE8]">
              {distributors.map((d) => (
                <tr key={d.id}>
                  <td className="px-4 py-3 font-mono font-semibold text-[#1D472D]">
                    {d.distributorCode}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-[#252B25]">{d.businessName}</p>
                    <p className="text-[#5A6258]">{d.name}</p>
                  </td>
                  <td className="px-4 py-3 text-[#5A6258]">{d.territory}</td>
                  <td className="px-4 py-3">
                    <StatusBadge label={d.kycStatus} tone={toneForStatus(d.kycStatus)} />
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge label={d.status} tone={toneForStatus(d.status)} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        clearError();
                        setTarget(d);
                        setReason('');
                      }}
                    >
                      Change State
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="md:hidden space-y-3">
        {distributors.map((d) => (
          <div
            key={d.id}
            className="rounded-2xl border border-[#E4E5DC] bg-white p-4 space-y-2.5 text-xs"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-mono font-semibold text-[#1D472D]">{d.distributorCode}</p>
                <p className="font-semibold text-[#252B25]">{d.businessName}</p>
                <p className="text-[#5A6258]">
                  {d.name} · {d.territory}
                </p>
              </div>
              <StatusBadge label={d.status} tone={toneForStatus(d.status)} />
            </div>
            <div className="flex items-center justify-between pt-1">
              <StatusBadge label={`KYC: ${d.kycStatus}`} tone={toneForStatus(d.kycStatus)} />
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  clearError();
                  setTarget(d);
                  setReason('');
                }}
              >
                Change State
              </Button>
            </div>
          </div>
        ))}
      </div>

      <Modal
        open={Boolean(target)}
        title={target ? `Update Account State — ${target.distributorCode}` : ''}
        onClose={() => {
          clearError();
          setTarget(null);
        }}
      >
        {target && (
          <div className="space-y-4">
            <InlineErrorAlert message={lastError} onDismiss={clearError} />
            <FormField label="Audit Reason">
              <input
                className={inputClassName}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Reason for activation or suspension..."
              />
              <p className="text-[11px] text-[#5A6258]">
                Required (min 4 characters) before suspending an account.
              </p>
            </FormField>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" loading={isBusy} onClick={() => handleStatusUpdate('Active')}>
                Activate
              </Button>
              <Button
                size="sm"
                variant="danger"
                loading={isBusy}
                onClick={() => handleStatusUpdate('Suspended')}
              >
                Suspend Account
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
