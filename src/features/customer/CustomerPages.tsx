import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  MapPin,
  MessageSquare,
  PackageCheck,
  Plus,
  RotateCcw,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { useAppState } from '../../app/AppStateContext';
import { useRouter } from '../../app/router';
import { DemoAuthCard, InlineErrorAlert, NotFoundRecovery } from '../../components/shared';
import {
  Button,
  EmptyState,
  FormField,
  Modal,
  PageHeader,
  StatCard,
  StatusBadge,
  inputClassName,
  toneForStatus,
} from '../../components/ui';
import { CustomerAddress } from '../../types';
import { formatNgn } from '../../utils/commerce';
import { isValidEmail, isValidPhone } from '../../utils/validation';

// SC-022 Login / Register
export function CustomerAuthPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        screenId="SC-022"
        scope="E"
        title="Customer Sign In & Registration"
        subtitle="Access your retail orders, saved Nigerian delivery addresses, and personal preferences."
      />
      <DemoAuthCard portal="customer" />
    </div>
  );
}

// SC-023 Account Overview
export function CustomerOverviewPage() {
  const { profile, orders, addresses, tickets, reorderItemsToCart } = useAppState();
  const { navigate } = useRouter();
  const myOrders = orders.filter((o) => o.channel === 'retail_customer');
  const myTickets = tickets.filter((t) => t.requesterRole === 'customer');
  const defaultAddr = addresses.find((a) => a.isDefault) ?? addresses[0];
  const latestOrder = myOrders[0];
  const steps = ['Pending Verification', 'Processing', 'Dispatched', 'Delivered'];
  const latestStep = latestOrder ? Math.max(0, steps.indexOf(latestOrder.status)) : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        screenId="SC-023"
        scope="E"
        title={`Welcome back, ${profile.fullName.split(' ')[0]}`}
        subtitle="Track active deliveries, reorder favourite essentials in one click, and manage delivery details."
        actions={<Button onClick={() => navigate('/shop')}>Shop Products</Button>}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="My Orders" value={myOrders.length} hint="Owned retail history" />
        <StatCard label="Saved Addresses" value={addresses.length} hint={defaultAddr?.state ?? 'None'} mono={false} />
        <StatCard
          label="Support Enquiries"
          value={myTickets.length}
          hint={profile.email}
        />
      </div>

      {latestOrder && (
        <section className="rounded-2xl border border-[#E4E5DC] bg-white p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <PackageCheck className="w-5 h-5 text-[#285B3B]" />
              <div>
                <h2 className="font-editorial text-lg font-semibold text-[#1D472D]">
                  Latest Order Delivery Tracker — {latestOrder.reference}
                </h2>
                <p className="text-xs text-[#5A6258]">
                  {latestOrder.deliveryMethod} · Placed {latestOrder.createdAt.slice(0, 10)}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge label={latestOrder.paymentStatus} tone={toneForStatus(latestOrder.paymentStatus)} />
              <StatusBadge label={latestOrder.status} tone={toneForStatus(latestOrder.status)} />
            </div>
          </div>

          {latestOrder.status !== 'Cancelled' && latestOrder.status !== 'Refunded' && (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {steps.map((st, idx) => (
                <div
                  key={st}
                  className={`rounded-lg border p-2.5 text-xs ${
                    idx <= latestStep
                      ? 'border-[#285B3B] bg-[#F5F1E5] font-semibold text-[#1D472D]'
                      : 'border-[#E4E5DC] text-[#7D857B]'
                  }`}
                >
                  {idx + 1}. {st}
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-2.5">
            <Button
              size="sm"
              onClick={() => {
                reorderItemsToCart(latestOrder.items);
                navigate('/cart');
              }}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reorder Items</span>
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => navigate(`/account/orders/${latestOrder.reference}`)}
            >
              Open Full Receipt
            </Button>
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="lg:col-span-7 rounded-2xl border border-[#E4E5DC] bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-editorial text-lg font-semibold text-[#1D472D]">Recent Orders</h2>
            <button
              type="button"
              onClick={() => navigate('/account/orders')}
              className="text-xs font-semibold text-[#285B3B] hover:underline cursor-pointer"
            >
              View All Orders →
            </button>
          </div>
          {myOrders.slice(0, 3).map((ord) => (
            <div
              key={ord.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E4E5DC] p-4"
            >
              <div>
                <p className="font-mono text-sm font-semibold text-[#1D472D]">{ord.reference}</p>
                <p className="text-xs text-[#5A6258]">
                  {ord.createdAt.slice(0, 10)} · {ord.items.length} line item(s)
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <StatusBadge label={ord.status} tone={toneForStatus(ord.status)} />
                <span className="font-mono text-sm font-semibold tabular-nums">
                  {formatNgn(ord.totalNgn)}
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    reorderItemsToCart(ord.items);
                    navigate('/cart');
                  }}
                >
                  Reorder
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => navigate(`/account/orders/${ord.reference}`)}
                >
                  Details
                </Button>
              </div>
            </div>
          ))}
        </section>

        <div className="lg:col-span-5 space-y-6">
          <section className="rounded-2xl border border-[#E4E5DC] bg-white p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-lg font-semibold text-[#1D472D]">
                Default Delivery Address
              </h2>
              <button
                type="button"
                onClick={() => navigate('/account/addresses')}
                className="text-xs font-semibold text-[#285B3B] hover:underline cursor-pointer"
              >
                Manage →
              </button>
            </div>
            {defaultAddr ? (
              <div className="rounded-xl border border-[#E4E5DC] bg-[#F5F1E5] p-4 text-sm space-y-1">
                <p className="font-semibold text-[#1D472D]">{defaultAddr.label}</p>
                <p>{defaultAddr.recipientName}</p>
                <p className="text-xs text-[#5A6258]">
                  {defaultAddr.street}, {defaultAddr.city}, {defaultAddr.state}
                </p>
                <p className="text-xs font-mono text-[#5A6258]">{defaultAddr.phone}</p>
              </div>
            ) : (
              <p className="text-sm text-[#5A6258]">No saved address yet.</p>
            )}
          </section>

          <section className="rounded-2xl border border-[#E4E5DC] bg-white p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-lg font-semibold text-[#1D472D] flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[#285B3B]" />
                <span>Support Enquiries</span>
              </h2>
              <button
                type="button"
                onClick={() => navigate('/contact')}
                className="text-xs font-semibold text-[#285B3B] hover:underline cursor-pointer"
              >
                New Enquiry →
              </button>
            </div>
            {myTickets.length === 0 ? (
              <p className="text-xs text-[#5A6258]">No recent customer support tickets.</p>
            ) : (
              <div className="space-y-2">
                {myTickets.slice(0, 3).map((t) => (
                  <div
                    key={t.id}
                    className="rounded-xl border border-[#E4E5DC] bg-[#F7F7F3] p-3 text-xs flex items-center justify-between gap-2"
                  >
                    <div>
                      <p className="font-semibold text-[#1D472D]">{t.subject}</p>
                      <p className="font-mono text-[11px] text-[#5A6258]">
                        {t.reference} · {t.createdAt}
                      </p>
                    </div>
                    <StatusBadge label={t.status} tone="warning" />
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

// SC-024 Orders
export function CustomerOrdersPage() {
  const { orders } = useAppState();
  const { navigate } = useRouter();
  const [filter, setFilter] = useState('All');

  const myOrders = orders.filter((o) => o.channel === 'retail_customer');
  const filtered =
    filter === 'All' ? myOrders : myOrders.filter((o) => o.status === filter);

  return (
    <div className="space-y-6">
      <PageHeader
        screenId="SC-024"
        scope="E"
        title="My Orders"
        subtitle="View payment verification, fulfilment updates, and itemized receipts for your own orders."
      />

      <div className="flex flex-wrap gap-2">
        {['All', 'Pending Verification', 'Processing', 'Dispatched', 'Delivered', 'Refunded'].map(
          (st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilter(st)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                filter === st
                  ? 'border-[#285B3B] bg-[#285B3B] text-white'
                  : 'border-[#E4E5DC] bg-white hover:bg-[#F5F1E5]'
              }`}
            >
              {st}
            </button>
          )
        )}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag className="w-5 h-5" />}
          title="No orders match this status"
          description="Try selecting All Orders or place a new test order through the Shop."
          actionLabel="Show All Orders"
          onAction={() => setFilter('All')}
        />
      ) : (
        <div className="rounded-2xl border border-[#E4E5DC] bg-white overflow-hidden">
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E4E5DC] bg-[#F7F7F3] text-xs uppercase tracking-wider text-[#5A6258]">
                <tr>
                  <th className="px-4 py-3">Order Ref</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3">Fulfilment</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EFE8]">
                {filtered.map((o) => (
                  <tr key={o.id} className="hover:bg-[#FFFEFA]">
                    <td className="px-4 py-3 font-mono font-semibold text-[#1D472D]">
                      {o.reference}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#5A6258] font-mono">
                      {o.createdAt.slice(0, 10)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge label={o.paymentStatus} tone={toneForStatus(o.paymentStatus)} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge label={o.status} tone={toneForStatus(o.status)} />
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums">
                      {formatNgn(o.totalNgn)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => navigate(`/account/orders/${o.reference}`)}
                      >
                        Receipt
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card Layout */}
          <div className="divide-y divide-[#E4E5DC] md:hidden">
            {filtered.map((o) => (
              <div key={o.id} className="p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-semibold text-sm text-[#1D472D]">{o.reference}</span>
                  <span className="font-mono text-sm font-semibold tabular-nums">
                    {formatNgn(o.totalNgn)}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <StatusBadge label={o.paymentStatus} tone={toneForStatus(o.paymentStatus)} />
                  <StatusBadge label={o.status} tone={toneForStatus(o.status)} />
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full"
                  onClick={() => navigate(`/account/orders/${o.reference}`)}
                >
                  Open Order Detail
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// SC-025 Order Detail
export function CustomerOrderDetailPage({ reference }: { reference: string }) {
  const { orders, reorderItemsToCart } = useAppState();
  const { navigate } = useRouter();
  const order = orders.find((o) => o.reference === reference);

  if (!order) {
    return (
      <NotFoundRecovery
        entityLabel="Customer Order"
        identifier={reference}
        backLabel="All My Orders"
        backRoute="/account/orders"
        secondaryLabel="Shop Products"
        secondaryRoute="/shop"
      />
    );
  }

  const steps = ['Pending Verification', 'Processing', 'Dispatched', 'Delivered'];
  const currentStep = Math.max(0, steps.indexOf(order.status));

  return (
    <div className="space-y-6">
      <PageHeader
        screenId="SC-025"
        scope="E"
        title={`Order ${order.reference}`}
        subtitle={`Placed on ${order.createdAt.slice(0, 10)} · ${order.deliveryMethod}`}
        actions={
          <>
            <Button
              size="sm"
              onClick={() => {
                reorderItemsToCart(order.items);
                navigate('/cart');
              }}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reorder These Items</span>
            </Button>
            <Button variant="outline" size="sm" onClick={() => navigate('/account/orders')}>
              <ArrowLeft className="w-3.5 h-3.5" />
              All Orders
            </Button>
          </>
        }
      />

      <div className="rounded-2xl border border-[#E4E5DC] bg-white p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <StatusBadge label={order.paymentStatus} tone={toneForStatus(order.paymentStatus)} />
            <StatusBadge label={order.status} tone={toneForStatus(order.status)} />
          </div>
          <span className="text-xs text-[#5A6258]">{order.paymentMethodLabel}</span>
        </div>

        {order.status !== 'Cancelled' && order.status !== 'Refunded' && (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 pt-2">
            {steps.map((st, idx) => (
              <div
                key={st}
                className={`rounded-lg border p-3 text-xs ${
                  idx <= currentStep
                    ? 'border-[#285B3B] bg-[#F5F1E5] font-semibold text-[#1D472D]'
                    : 'border-[#E4E5DC] text-[#7D857B]'
                }`}
              >
                {idx + 1}. {st}
              </div>
            ))}
          </div>
        )}

        <div className="divide-y divide-[#F0EFE8] border-t border-[#E4E5DC] pt-4">
          {order.items.map((item) => (
            <div key={item.sku} className="py-3 flex items-center justify-between gap-3 text-sm">
              <div className="flex items-center gap-3">
                <img
                  src={item.image}
                  alt={item.productName}
                  className="h-12 w-12 rounded-lg border border-[#E4E5DC] bg-[#F5F1E5] object-contain p-1"
                />
                <div>
                  <p className="font-medium text-[#1D472D]">{item.productName}</p>
                  <p className="text-xs text-[#5A6258]">
                    {item.variantLabel} · Qty {item.quantity}
                  </p>
                </div>
              </div>
              <span className="font-mono font-semibold tabular-nums">
                {formatNgn(item.unitPriceNgn * item.quantity)}
              </span>
            </div>
          ))}
        </div>

        <div className="border-t border-[#E4E5DC] pt-4 space-y-1.5 text-sm">
          <div className="flex justify-between text-[#5A6258]">
            <span>Delivery Address</span>
            <span>{order.shippingAddressText}</span>
          </div>
          <div className="flex justify-between font-semibold text-[#1D472D] text-base pt-2">
            <span>Total Paid / Recorded (Illustrative)</span>
            <span className="font-mono tabular-nums">{formatNgn(order.totalNgn)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// SC-026 Profile
export function CustomerProfilePage() {
  const { profile, updateProfile, isBusy, lastError, clearError } = useAppState();
  const [fullName, setFullName] = useState(profile.fullName);
  const [email, setEmail] = useState(profile.email);
  const [phone, setPhone] = useState(profile.phone);
  const [preferredState, setPreferredState] = useState(profile.preferredState);
  const [consent, setConsent] = useState(profile.marketingConsent);
  const [error, setError] = useState('');

  useEffect(() => {
    setFullName(profile.fullName);
    setEmail(profile.email);
    setPhone(profile.phone);
    setPreferredState(profile.preferredState);
    setConsent(profile.marketingConsent);
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !isValidEmail(email) || !isValidPhone(phone)) {
      setError('Please enter a valid name, email, and phone number.');
      return;
    }
    setError('');
    await updateProfile({
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      preferredState,
      marketingConsent: consent,
    });
  };

  return (
    <div className="max-w-2xl space-y-6">
      <PageHeader
        screenId="SC-026"
        scope="E"
        title="Personal Profile"
        subtitle="Keep your customer contact details accurate for deliveries and receipts."
      />
      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-[#E4E5DC] bg-white p-6 space-y-4"
        noValidate
      >
        <InlineErrorAlert message={error || lastError} onDismiss={clearError} />
        <FormField label="Full Name" htmlFor="cp-name" required>
          <input
            id="cp-name"
            className={inputClassName}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
        </FormField>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Email Address" htmlFor="cp-email" required>
            <input
              id="cp-email"
              type="email"
              className={inputClassName}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </FormField>
          <FormField label="Phone Number" htmlFor="cp-phone" required>
            <input
              id="cp-phone"
              type="tel"
              className={inputClassName}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </FormField>
        </div>
        <FormField label="Preferred State" htmlFor="cp-state">
          <select
            id="cp-state"
            className={inputClassName}
            value={preferredState}
            onChange={(e) => setPreferredState(e.target.value)}
          >
            {['Lagos', 'FCT Abuja', 'Oyo', 'Rivers', 'Enugu', 'Ogun'].map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </FormField>
        <label className="flex items-center gap-2.5 text-xs text-[#252B25] cursor-pointer">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="accent-[#285B3B]"
          />
          <span>Receive restock &amp; haircare guide updates</span>
        </label>
        <Button type="submit" loading={isBusy}>Save Profile Changes</Button>
      </form>
    </div>
  );
}

// SC-027 Addresses
export function CustomerAddressesPage() {
  const { addresses, saveAddress, deleteAddress, setDefaultAddress, isBusy, lastError, clearError } =
    useAppState();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CustomerAddress | null>(null);

  const [label, setLabel] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [phone, setPhone] = useState('');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('Lagos');
  const [isDefault, setIsDefault] = useState(false);

  const openNew = () => {
    setEditing(null);
    setLabel('');
    setRecipientName('');
    setPhone('');
    setStreet('');
    setCity('');
    setState('Lagos');
    setIsDefault(addresses.length === 0);
    setModalOpen(true);
  };

  const openEdit = (addr: CustomerAddress) => {
    setEditing(addr);
    setLabel(addr.label);
    setRecipientName(addr.recipientName);
    setPhone(addr.phone);
    setStreet(addr.street);
    setCity(addr.city);
    setState(addr.state);
    setIsDefault(addr.isDefault);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim() || !recipientName.trim() || !street.trim() || !city.trim()) return;
    const ok = await saveAddress({
      id: editing?.id,
      label: label.trim(),
      recipientName: recipientName.trim(),
      phone: phone.trim() || '+234 800 000 0000',
      street: street.trim(),
      city: city.trim(),
      state,
      isDefault,
    });
    if (ok) {
      setModalOpen(false);
    }
  };

  return (
    <div className="space-y-6">
      <InlineErrorAlert message={lastError} onDismiss={clearError} />
      <PageHeader
        screenId="SC-027"
        scope="E"
        title="Delivery Addresses"
        subtitle="Manage saved delivery addresses for accelerated checkout."
        actions={
          <Button size="sm" onClick={openNew}>
            <Plus className="w-4 h-4" />
            <span>Add Address</span>
          </Button>
        }
      />

      {addresses.length === 0 ? (
        <EmptyState
          icon={<MapPin className="w-5 h-5" />}
          title="No saved addresses"
          description="Add a delivery address for faster checkout."
          actionLabel="Add First Address"
          onAction={openNew}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {addresses.map((addr) => (
            <div key={addr.id} className="rounded-2xl border border-[#E4E5DC] bg-white p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold text-sm text-[#1D472D]">{addr.label}</p>
                {addr.isDefault && <StatusBadge label="Default" tone="success" />}
              </div>
              <div className="text-xs text-[#5A6258] space-y-0.5">
                <p className="text-sm font-medium text-[#252B25]">{addr.recipientName}</p>
                <p>{addr.street}</p>
                <p>
                  {addr.city}, {addr.state}
                </p>
                <p className="font-mono">{addr.phone}</p>
              </div>
              <div className="flex flex-wrap gap-2 border-t border-[#F0EFE8] pt-3">
                <Button size="sm" variant="outline" onClick={() => openEdit(addr)}>
                  Edit
                </Button>
                {!addr.isDefault && (
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={isBusy}
                    onClick={() => setDefaultAddress(addr.id)}
                  >
                    Set Default
                  </Button>
                )}
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => deleteAddress(addr.id)}
                  aria-label={`Delete ${addr.label}`}
                  className="ml-auto rounded-lg p-2 text-[#5A6258] hover:bg-[#FDF0EF] hover:text-[#C34740] cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        title={editing ? 'Edit Delivery Address' : 'Add Delivery Address'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-3">
          <FormField label="Label (e.g. Home, Salon)" required>
            <input className={inputClassName} value={label} onChange={(e) => setLabel(e.target.value)} required />
          </FormField>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField label="Recipient Name" required>
              <input className={inputClassName} value={recipientName} onChange={(e) => setRecipientName(e.target.value)} required />
            </FormField>
            <FormField label="Phone">
              <input className={inputClassName} value={phone} onChange={(e) => setPhone(e.target.value)} />
            </FormField>
          </div>
          <FormField label="Street Address" required>
            <input className={inputClassName} value={street} onChange={(e) => setStreet(e.target.value)} required />
          </FormField>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField label="City" required>
              <input className={inputClassName} value={city} onChange={(e) => setCity(e.target.value)} required />
            </FormField>
            <FormField label="State">
              <select className={inputClassName} value={state} onChange={(e) => setState(e.target.value)}>
                {['Lagos', 'FCT Abuja', 'Oyo', 'Rivers', 'Enugu', 'Ogun'].map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </FormField>
          </div>
          <label className="flex items-center gap-2 text-xs pt-1 cursor-pointer">
            <input type="checkbox" checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} className="accent-[#285B3B]" />
            <span>Make default delivery address</span>
          </label>
          <div className="pt-2 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={isBusy}>Save Address</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// SC-028 Password Recovery
export function PasswordRecoveryPage() {
  const { pushToast } = useAppState();
  const { navigate } = useRouter();
  const [step, setStep] = useState<'request' | 'token' | 'done'>('request');
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');

  const sendRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidEmail(email)) {
      setError('Enter your registered email address.');
      return;
    }
    setError('');
    setStep('token');
    pushToast('Simulated expiring recovery token issued: NF-9482', 'info');
  };

  const resetPass = (e: React.FormEvent) => {
    e.preventDefault();
    if (token.trim().length < 4 || newPassword.length < 8) {
      setError('Enter the simulated token (e.g. NF-9482) and a new password of 8+ characters.');
      return;
    }
    setError('');
    setStep('done');
    pushToast('Simulated password reset complete', 'success');
  };

  return (
    <div className="max-w-lg space-y-6">
      <PageHeader
        screenId="SC-028"
        scope="E"
        title="Password Recovery"
        subtitle="Request an expiring recovery token and reset account access safely."
      />
      <div className="rounded-2xl border border-[#E4E5DC] bg-white p-6 space-y-4">
        {step === 'request' && (
          <form onSubmit={sendRequest} className="space-y-4" noValidate>
            <FormField label="Account Email" htmlFor="pr-email" error={error} required>
              <input
                id="pr-email"
                type="email"
                className={inputClassName}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.ng"
              />
            </FormField>
            <Button type="submit">Request Recovery Token</Button>
          </form>
        )}
        {step === 'token' && (
          <form onSubmit={resetPass} className="space-y-4" noValidate>
            <p className="text-xs text-[#5A6258]">
              Prototype recovery token for <strong>{email}</strong>: use <code className="font-mono font-semibold">NF-9482</code>
            </p>
            <FormField label="One-Time Recovery Token" htmlFor="pr-tok" required>
              <input id="pr-tok" className={`${inputClassName} font-mono`} value={token} onChange={(e) => setToken(e.target.value)} placeholder="NF-9482" />
            </FormField>
            <FormField label="New Password" htmlFor="pr-new" error={error} required>
              <input id="pr-new" type="password" className={inputClassName} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="At least 8 characters" />
            </FormField>
            <Button type="submit">Reset Password</Button>
          </form>
        )}
        {step === 'done' && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-[#156839]">
              <CheckCircle2 className="w-5 h-5" />
              <p className="font-semibold">Password update link confirmed</p>
            </div>
            <Button onClick={() => navigate('/account/auth')}>Return to Sign In</Button>
          </div>
        )}
      </div>
    </div>
  );
}
