import React, { useState } from 'react';
import { Eye, EyeOff, Search, ShieldCheck } from 'lucide-react';
import { useAppState } from '../../app/AppStateContext';
import { useRouter } from '../../app/router';
import { FoundationPanel } from './FoundationPanel';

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
  ApplicationStatus,
  DistributorAccount,
  Order,
  OrderStatus,
  Product,
} from '../../types';
import {
  formatNgn,
  getStartingPriceNgn,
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
    products,
    adminTriageItems,
    orderChannelTrend,
    auditLogs,
  } = useAppState();
  const { navigate } = useRouter();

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

  return (
    <div className="space-y-6">
      <PageHeader
        screenId="SC-044"
        scope="B"
        title="Operations & Management Dashboard"
        subtitle="Exception-first triage across retail/partner orders, distributor onboarding, restricted KYC, and cashback governance."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Orders Pending Check"
          value={pendingOrders}
          hint={`${orders.length} total orders`}
        />
        <StatCard
          label="Applications Open"
          value={openApps}
          hint="Onboarding review queue"
        />
        <StatCard
          label="KYC Cases Queued"
          value={pendingKyc}
          hint="Restricted compliance docs"
        />
        <StatCard
          label="Cashback Reviews"
          value={pendingCashback}
          hint={`${products.filter((p) => p.published).length} published SKUs`}
        />
      </div>

      <TriageQueuePanel
        title="Priority Exception Triage Queue"
        items={adminTriageItems}
        emptyTitle="All operational, compliance, and finance queues clear"
        emptyDescription="No pending verification orders, open onboarding applications, KYC checks, or pending cashback approvals require immediate triage."
        onNavigate={navigate}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <SvgOrderChannelTrendChart
          title="Order Volume Trend by Channel (Illustrative)"
          subtitle="Comparing Retail Storefront vs Distributor Own Purchases across recent dates."
          data={orderChannelTrend}
        />
        <SvgCashbackDistributionChart totals={cbTotals} />
      </div>

      <section className="rounded-2xl border border-[#E4E5DC] bg-white p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-editorial text-lg font-semibold text-[#1D472D]">
              Recent Audit Activity
            </h2>
            <p className="text-xs text-[#5A6258]">
              Latest traced administrative and commerce mutations (read-only preview).
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/admin/audit')}
            className="text-xs font-semibold text-[#285B3B] hover:underline cursor-pointer inline-flex items-center gap-1"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Open System Audit Log →</span>
          </button>
        </div>
        <div className="divide-y divide-[#F0EFE8]">
          {auditLogs.slice(0, 5).map((entry) => (
            <div
              key={entry.id}
              className="py-2.5 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between text-xs"
            >
              <div>
                <p className="font-semibold text-[#1D472D]">{entry.action}</p>
                <p className="font-mono text-[11px] text-[#5A6258]">
                  {entry.timestamp} · {entry.actor} · {entry.target}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <StatusBadge label={entry.category} tone="neutral" />
                <StatusBadge label={entry.outcome} tone={toneForStatus(entry.outcome)} />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

// SC-045 Admin Orders
export function AdminOrdersPage() {
  const { orders, updateOrderStatus, isBusy, lastError, clearError } = useAppState();
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [reasonDraft, setReasonDraft] = useState('');
  const [markPaid, setMarkPaid] = useState(true);

  const filtered =
    statusFilter === 'All' ? orders : orders.filter((o) => o.status === statusFilter);

  const openManage = (o: Order) => {
    clearError();
    setSelectedOrder(o);
    setReasonDraft(o.notes ?? '');
    setMarkPaid(o.paymentStatus !== 'Paid (Simulated)');
  };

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
          title="No orders match this status filter"
          description="Select All or another fulfilment state to inspect order records."
          actionLabel="Show All Orders"
          onAction={() => setStatusFilter('All')}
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
            <div className="divide-y divide-[#F0EFE8] border rounded-xl p-3 border-[#E4E5DC]">
              {selectedOrder.items.map((item) => (
                <div key={item.sku} className="py-1.5 flex justify-between text-xs">
                  <span>
                    {item.productName} ({item.variantLabel}) × {item.quantity}
                  </span>
                  <span className="font-mono">{formatNgn(item.unitPriceNgn * item.quantity)}</span>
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
export function AdminProductsPage() {
  const {
    products,
    updateProductVariant,
    toggleProductPublished,
    isBusy,
    lastError,
    clearError,
  } = useAppState();
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [priceDraft, setPriceDraft] = useState('');
  const [stockDraft, setStockDraft] = useState('');

  const openEditor = (p: Product) => {
    clearError();
    setEditingProduct(p);
    setPriceDraft(String(p.variants[0].illustrativePriceNgn));
    setStockDraft(String(p.variants[0].stockQty));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    const price = Number(priceDraft);
    const stock = Math.floor(Number(stockDraft));
    const ok = await updateProductVariant(
      editingProduct.id,
      editingProduct.variants[0].id,
      price,
      stock
    );
    if (ok) {
      setEditingProduct(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        screenId="SC-046"
        scope="E"
        title="Products & Catalogue Management"
        subtitle="Manage product availability, stock levels, base pricing, and publishing status."
      />

      <InlineErrorAlert message={lastError} onDismiss={clearError} />

      <div className="hidden md:block rounded-2xl border border-[#E4E5DC] bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E4E5DC] bg-[#F7F7F3] uppercase tracking-wider text-[#5A6258]">
              <tr>
                <th className="px-4 py-3">SKU</th>
                <th className="px-4 py-3">Product Name</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3 text-right">Base Price</th>
                <th className="px-4 py-3 text-right">Stock</th>
                <th className="px-4 py-3">Visibility</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0EFE8]">
              {products.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-mono text-[#5A6258]">{p.variants[0].sku}</td>
                  <td className="px-4 py-3 font-semibold text-[#1D472D]">{p.name}</td>
                  <td className="px-4 py-3 text-[#5A6258]">{p.category}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">
                    {formatNgn(getStartingPriceNgn(p))}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">
                    {p.variants.reduce((sum, v) => sum + v.stockQty, 0)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge
                      label={p.published ? 'Published' : 'Hidden Draft'}
                      tone={p.published ? 'success' : 'neutral'}
                    />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-1.5">
                      <Button size="sm" variant="outline" onClick={() => openEditor(p)}>
                        Edit SKU
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={isBusy}
                        onClick={() => toggleProductPublished(p.id)}
                        aria-label={p.published ? 'Unpublish product' : 'Publish product'}
                      >
                        {p.published ? (
                          <EyeOff className="w-3.5 h-3.5" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" />
                        )}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="md:hidden space-y-3">
        {products.map((p) => (
          <div
            key={p.id}
            className="rounded-2xl border border-[#E4E5DC] bg-white p-4 space-y-2.5 text-xs"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-mono text-[#5A6258]">{p.variants[0].sku}</p>
                <p className="font-semibold text-sm text-[#1D472D]">{p.name}</p>
                <p className="text-[#5A6258]">{p.category}</p>
              </div>
              <StatusBadge
                label={p.published ? 'Published' : 'Hidden Draft'}
                tone={p.published ? 'success' : 'neutral'}
              />
            </div>
            <div className="flex items-center justify-between pt-1">
              <span className="font-mono font-semibold text-[#1D472D]">
                {formatNgn(getStartingPriceNgn(p))} ·{' '}
                {p.variants.reduce((sum, v) => sum + v.stockQty, 0)} units
              </span>
              <div className="flex gap-1.5">
                <Button size="sm" variant="outline" onClick={() => openEditor(p)}>
                  Edit SKU
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={isBusy}
                  onClick={() => toggleProductPublished(p.id)}
                  aria-label={p.published ? 'Unpublish product' : 'Publish product'}
                >
                  {p.published ? (
                    <EyeOff className="w-3.5 h-3.5" />
                  ) : (
                    <Eye className="w-3.5 h-3.5" />
                  )}
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <Modal
        open={Boolean(editingProduct)}
        title={editingProduct ? `Edit Primary Variant — ${editingProduct.name}` : ''}
        onClose={() => {
          clearError();
          setEditingProduct(null);
        }}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <InlineErrorAlert message={lastError} onDismiss={clearError} />
          <FormField label="Illustrative Unit Price (NGN)">
            <input
              type="number"
              className={`${inputClassName} font-mono`}
              value={priceDraft}
              onChange={(e) => setPriceDraft(e.target.value)}
              min={500}
            />
          </FormField>
          <FormField label="Primary SKU Stock Quantity">
            <input
              type="number"
              className={`${inputClassName} font-mono`}
              value={stockDraft}
              onChange={(e) => setStockDraft(e.target.value)}
              min={0}
            />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                clearError();
                setEditingProduct(null);
              }}
            >
              Cancel
            </Button>
            <Button type="submit" loading={isBusy}>
              Save Catalogue Update
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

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
