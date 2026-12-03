import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { useAppState } from '../../app/AppStateContext';
import { useRouter } from '../../app/router';
import { InlineErrorAlert, NotFoundRecovery } from '../../components/shared';
import {
  Breadcrumbs,
  Button,
  EmptyState,
  FormField,
  GovernanceBanner,
  PageHeader,
  StatusBadge,
  inputClassName,
  toneForStatus,
} from '../../components/ui';
import { isDistributorRole } from '../../domain/permissions';
import { calculateCartSummary, formatNgn } from '../../utils/commerce';
import { validateCheckoutForm } from '../../utils/validation';

// SC-019 Cart
export function CartPage() {
  const { cart, products, updateCartQuantity, removeFromCart } = useAppState();
  const { navigate } = useRouter();
  const summary = calculateCartSummary(cart, products, 'Courier Delivery (Illustrative)');

  return (
    <div className="min-h-screen bg-[#F7F7F3] px-0">
      <section className="border-b border-[#E4E5DC] bg-[#1D472D] px-4 py-12 text-white sm:px-6">
        <div className="mx-auto max-w-6xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#A4B07C]">Your shopping bag</p>
          <h1 className="mt-3 font-editorial text-4xl font-medium sm:text-5xl">Review your Nature Field routine</h1>
        </div>
      </section>
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Breadcrumbs
        items={[{ label: 'Home', to: '/' }, { label: 'Shop', to: '/shop' }, { label: 'Shopping Bag' }]}
        onNavigate={navigate}
      />

      <PageHeader
        screenId="SC-019"
        scope="E"
        title="Your Shopping Bag"
        subtitle="Review items and illustrative pricing before proceeding to checkout."
      />

      {summary.lines.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag className="w-6 h-6" />}
          title="Your shopping bag is empty"
          description="Explore our botanical shampoos, conditioners, and hair creams to begin an order."
          actionLabel="Browse Catalogue"
          onAction={() => navigate('/shop')}
        />
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-4">
            <div className="divide-y divide-[#E4E5DC] rounded-2xl border border-[#E4E5DC] bg-white">
              {summary.lines.map((line) => (
                <div
                  key={`${line.product.id}-${line.variant.id}`}
                  className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-4">
                    <img
                      src={line.product.image}
                      alt={line.product.name}
                      className="h-20 w-20 rounded-xl border border-[#E4E5DC] bg-[#F5F1E5] object-contain p-1.5 shrink-0"
                    />
                    <div>
                      <p className="text-[11px] font-mono text-[#5A6258]">{line.variant.sku}</p>
                      <button
                        type="button"
                        onClick={() => navigate(`/product/${line.product.slug}`)}
                        className="font-semibold text-sm text-[#1D472D] hover:underline text-left cursor-pointer"
                      >
                        {line.product.name}
                      </button>
                      <p className="text-xs text-[#5A6258]">{line.variant.label}</p>
                      <p className="mt-1 font-mono text-xs text-[#285B3B]">
                        {formatNgn(line.variant.illustrativePriceNgn)} each
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <div className="inline-flex items-center rounded-lg border border-[#CFD2C4] bg-white">
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQuantity(line.product.id, line.variant.id, line.quantity - 1)
                        }
                        aria-label={`Decrease quantity for ${line.product.name}`}
                        className="p-2 hover:bg-[#F5F1E5] cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-9 text-center font-mono text-xs font-semibold tabular-nums">
                        {line.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQuantity(line.product.id, line.variant.id, line.quantity + 1)
                        }
                        aria-label={`Increase quantity for ${line.product.name}`}
                        className="p-2 hover:bg-[#F5F1E5] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <p className="w-24 text-right font-mono text-sm font-semibold text-[#1D472D] tabular-nums">
                      {formatNgn(line.lineTotalNgn)}
                    </p>

                    <button
                      type="button"
                      onClick={() => removeFromCart(line.product.id, line.variant.id)}
                      aria-label={`Remove ${line.product.name}`}
                      className="rounded-lg p-2 text-[#5A6258] hover:bg-[#FDF0EF] hover:text-[#C34740] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="text-xs font-semibold text-[#285B3B] hover:underline cursor-pointer"
            >
              ← Continue Shopping
            </button>
          </div>

          <aside className="lg:col-span-4">
            <div className="sticky top-24 rounded-2xl border border-[#E4E5DC] bg-white p-6 space-y-4">
              <h2 className="font-editorial text-xl font-semibold text-[#1D472D]">
                Order Summary
              </h2>
              <div className="space-y-2.5 text-sm border-b border-[#E4E5DC] pb-4">
                <div className="flex justify-between">
                  <span className="text-[#5A6258]">Items ({summary.itemCount})</span>
                  <span className="font-mono font-medium tabular-nums">
                    {formatNgn(summary.subtotalNgn)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5A6258]">Estimated Courier (TBC)</span>
                  <span className="font-mono font-medium tabular-nums">
                    {formatNgn(summary.deliveryFeeNgn)}
                  </span>
                </div>
              </div>
              <div className="flex justify-between items-baseline">
                <span className="font-semibold text-[#1D472D]">Illustrative Total</span>
                <span className="font-mono text-xl font-semibold text-[#1D472D] tabular-nums">
                  {formatNgn(summary.totalNgn)}
                </span>
              </div>
              <Button size="lg" className="w-full" onClick={() => navigate('/checkout')}>
                <span>Proceed to Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
              <p className="text-[11px] leading-relaxed text-[#5A6258]">
                Governance rule: Server recalculates authoritative price, tax, discount, and delivery
                totals prior to payment initiation.
              </p>
            </div>
          </aside>
        </div>
      )}
      </div>
    </div>
  );
}

// SC-020 Checkout
export function CheckoutPage() {
  const {
    cart,
    products,
    profile,
    addresses,
    placeOrder,
    demoSession,
    activeDistributor,
    isBusy,
    lastError,
    clearError,
  } = useAppState();
  const { navigate } = useRouter();

  const signedInAsDistributor =
    demoSession.isAuthenticated && isDistributorRole(demoSession.role);

  const defaultAddr = addresses.find((a) => a.isDefault) ?? addresses[0];
  const [fullName, setFullName] = useState(
    signedInAsDistributor
      ? activeDistributor.businessName
      : defaultAddr?.recipientName ?? profile.fullName
  );
  const [email, setEmail] = useState(
    signedInAsDistributor ? demoSession.identifier : profile.email
  );
  const [phone, setPhone] = useState(
    signedInAsDistributor
      ? activeDistributor.businessPhone ?? profile.phone
      : defaultAddr?.phone ?? profile.phone
  );
  const [street, setStreet] = useState(defaultAddr?.street ?? '');
  const [city, setCity] = useState(defaultAddr?.city ?? '');
  const [state, setState] = useState(defaultAddr?.state ?? 'Lagos');
  const [deliveryMethod, setDeliveryMethod] = useState<
    'Courier Delivery (Illustrative)' | 'Lagos Hub Pickup (Illustrative)'
  >('Courier Delivery (Illustrative)');
  const [paymentOutcome, setPaymentOutcome] = useState<'success' | 'pending' | 'failed'>('success');
  const [channel, setChannel] = useState<'retail_customer' | 'distributor_own_purchase'>(
    signedInAsDistributor ? 'distributor_own_purchase' : 'retail_customer'
  );
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (signedInAsDistributor) {
      setChannel('distributor_own_purchase');
      setFullName(activeDistributor.businessName);
    } else {
      setChannel('retail_customer');
    }
  }, [signedInAsDistributor, activeDistributor.businessName]);

  const summary = calculateCartSummary(cart, products, deliveryMethod);

  if (summary.lines.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <PageHeader screenId="SC-020" scope="E" title="Checkout" />
        <EmptyState
          icon={<ShoppingBag className="w-6 h-6" />}
          title="Your bag is empty"
          description="Add at least one item before starting checkout."
          actionLabel="Return to Shop"
          onAction={() => navigate('/shop')}
        />
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateCheckoutForm({
      fullName,
      email,
      phone,
      street,
      city,
      state,
      deliveryMethod,
    });
    setErrors(res.errors);
    if (!res.valid) return;

    const result = await placeOrder({
      fullName,
      email,
      phone,
      street,
      city,
      state,
      deliveryMethod,
      paymentOutcome,
      channel,
    });
    if (!result) return;
    navigate(`/checkout/confirmation/${result.order.reference}`);
  };

  return (
    <div className="min-h-screen bg-[#F7F7F3]">
      <section className="border-b border-[#E4E5DC] bg-[#1D472D] px-4 py-12 text-white sm:px-6">
        <div className="mx-auto max-w-6xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#A4B07C]">Checkout preview</p>
          <h1 className="mt-3 font-editorial text-4xl font-medium sm:text-5xl">Complete your Nature Field routine</h1>
          <p className="mt-3 max-w-xl text-sm leading-7 text-[#DDE5D5]">
            Review contact, delivery and simulated payment states. No live payment or order is submitted.
          </p>
        </div>
      </section>
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Breadcrumbs
        items={[
          { label: 'Home', to: '/' },
          { label: 'Bag', to: '/cart' },
          { label: 'Checkout' },
        ]}
        onNavigate={navigate}
      />

      <PageHeader
        screenId="SC-020"
        scope="E"
        title="Checkout"
        subtitle="Complete contact, delivery, and simulated payment verification."
      />

      {/* Stepper */}
      <ol className="mb-8 grid grid-cols-3 gap-2 rounded-xl border border-[#E4E5DC] bg-white p-3 text-xs">
        <li className="flex items-center gap-2 font-semibold text-[#1D472D]">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#285B3B] text-white font-mono">
            1
          </span>
          <span>Contact &amp; Address</span>
        </li>
        <li className="flex items-center gap-2 font-semibold text-[#1D472D]">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#285B3B] text-white font-mono">
            2
          </span>
          <span>Delivery Method</span>
        </li>
        <li className="flex items-center gap-2 font-semibold text-[#1D472D]">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#F5F1E5] border border-[#285B3B] text-[#1D472D] font-mono">
            3
          </span>
          <span>Payment Initiation</span>
        </li>
      </ol>

      {lastError && (
        <div className="mb-6">
          <InlineErrorAlert message={lastError} onDismiss={clearError} />
        </div>
      )}

      {channel === 'distributor_own_purchase' &&
        (!signedInAsDistributor || activeDistributor.status !== 'Active') && (
          <div className="mb-6">
            <GovernanceBanner
              tone="warning"
              title="Distributor Channel Governance Check"
              message={
                !signedInAsDistributor
                  ? 'Sign in with a Distributor demo persona via Partner Auth (/distributor/auth) to attribute distributor own purchases; unauthenticated distributor selection falls back to retail checkout.'
                  : `Partner account ${activeDistributor.distributorCode} is currently "${activeDistributor.status}" (KYC: ${activeDistributor.kycStatus}). Cashback estimation remains gated until active compliance standing.`
              }
            />
          </div>
        )}

      {Object.keys(errors).length > 0 && (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-[#F2B8B5] bg-[#FDF0EF] p-4 text-xs text-[#A32A24]"
        >
          Please review highlighted fields below before initiating payment.
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-8 lg:grid-cols-12" noValidate>
        <div className="lg:col-span-8 space-y-6">
          {/* Contact & Order Channel */}
          <section className="rounded-2xl border border-[#E4E5DC] bg-white p-6 space-y-4">
            <h2 className="font-editorial text-lg font-semibold text-[#1D472D]">
              1. Contact Information
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Recipient Full Name" htmlFor="chk-name" error={errors.fullName} required>
                <input
                  id="chk-name"
                  className={inputClassName}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </FormField>
              <FormField label="Email Address" htmlFor="chk-email" error={errors.email} required>
                <input
                  id="chk-email"
                  type="email"
                  className={inputClassName}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </FormField>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Phone Number" htmlFor="chk-phone" error={errors.phone} required>
                <input
                  id="chk-phone"
                  type="tel"
                  className={inputClassName}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </FormField>
              <FormField label="Purchasing Context (Prototype Switch)" htmlFor="chk-channel">
                <select
                  id="chk-channel"
                  className={inputClassName}
                  value={channel}
                  onChange={(e) =>
                    setChannel(e.target.value as 'retail_customer' | 'distributor_own_purchase')
                  }
                >
                  <option value="retail_customer">Customer Retail Order</option>
                  <option value="distributor_own_purchase">
                    Authorized Partner Purchase
                  </option>
                </select>
              </FormField>
            </div>
          </section>

          {/* Delivery Method & Address */}
          <section className="rounded-2xl border border-[#E4E5DC] bg-white p-6 space-y-4">
            <h2 className="font-editorial text-lg font-semibold text-[#1D472D]">
              2. Delivery Method &amp; Address
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {(
                [
                  {
                    value: 'Courier Delivery (Illustrative)',
                    desc: 'Illustrative flat fee ₦2,500 (TBC by client logistics)',
                  },
                  {
                    value: 'Lagos Hub Pickup (Illustrative)',
                    desc: '₦0 delivery · Collect at Lagos Hub [Address TBC]',
                  },
                ] as const
              ).map((opt) => (
                <label
                  key={opt.value}
                  className={`flex items-start gap-3 rounded-xl border p-4 cursor-pointer ${
                    deliveryMethod === opt.value
                      ? 'border-[#285B3B] bg-[#F5F1E5]'
                      : 'border-[#E4E5DC] bg-white'
                  }`}
                >
                  <input
                    type="radio"
                    name="deliveryMethod"
                    checked={deliveryMethod === opt.value}
                    onChange={() => setDeliveryMethod(opt.value)}
                    className="mt-1 accent-[#285B3B]"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#1D472D]">{opt.value}</p>
                    <p className="text-xs text-[#5A6258]">{opt.desc}</p>
                  </div>
                </label>
              ))}
            </div>

            {deliveryMethod === 'Courier Delivery (Illustrative)' && (
              <div className="space-y-4 pt-2">
                {addresses.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-[#5A6258]">Quick fill saved address:</span>
                    {addresses.map((addr) => (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => {
                          setFullName(addr.recipientName);
                          setPhone(addr.phone);
                          setStreet(addr.street);
                          setCity(addr.city);
                          setState(addr.state);
                        }}
                        className="rounded-md border border-[#CFD2C4] bg-[#F7F7F3] px-2.5 py-1 hover:bg-[#F5F1E5] cursor-pointer"
                      >
                        {addr.label}
                      </button>
                    ))}
                  </div>
                )}
                <FormField label="Street Address" htmlFor="chk-street" error={errors.street} required>
                  <input
                    id="chk-street"
                    className={inputClassName}
                    value={street}
                    onChange={(e) => setStreet(e.target.value)}
                    placeholder="Street number and name"
                  />
                </FormField>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <FormField label="City / LGA" htmlFor="chk-city" error={errors.city} required>
                    <input
                      id="chk-city"
                      className={inputClassName}
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                    />
                  </FormField>
                  <FormField label="State" htmlFor="chk-state" error={errors.state} required>
                    <select
                      id="chk-state"
                      className={inputClassName}
                      value={state}
                      onChange={(e) => setState(e.target.value)}
                    >
                      {['Lagos', 'FCT Abuja', 'Oyo', 'Rivers', 'Enugu', 'Ogun', 'Kano'].map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </FormField>
                </div>
              </div>
            )}
          </section>

          {/* Payment Simulation */}
          <section className="rounded-2xl border border-[#E4E5DC] bg-white p-6 space-y-4">
            <h2 className="font-editorial text-lg font-semibold text-[#1D472D]">
              3. Payment Initiation (Simulated Provider State)
            </h2>
            <p className="text-xs text-[#5A6258]">
              Select a simulated payment verification state to test distinct confirmation and
              failure-recovery paths in SC-021:
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {(
                [
                  { id: 'success' as const, label: 'Verified Paid', desc: 'Simulates verified gateway callback.' },
                  { id: 'pending' as const, label: 'Pending Confirmation', desc: 'Simulates awaiting transfer verification.' },
                  { id: 'failed' as const, label: 'Payment Declined', desc: 'Simulates failure & retry flow.' },
                ] as const
              ).map((opt) => (
                <label
                  key={opt.id}
                  className={`rounded-xl border p-3.5 cursor-pointer ${
                    paymentOutcome === opt.id
                      ? 'border-[#285B3B] bg-[#F5F1E5]'
                      : 'border-[#E4E5DC]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="paymentOutcome"
                      checked={paymentOutcome === opt.id}
                      onChange={() => setPaymentOutcome(opt.id)}
                      className="accent-[#285B3B]"
                    />
                    <span className="text-xs font-semibold text-[#1D472D]">{opt.label}</span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#5A6258]">{opt.desc}</p>
                </label>
              ))}
            </div>
          </section>
        </div>

        {/* Sticky Order Summary */}
        <aside className="lg:col-span-4">
          <div className="sticky top-24 rounded-2xl border border-[#E4E5DC] bg-white p-6 space-y-4">
            <h2 className="font-editorial text-xl font-semibold text-[#1D472D]">
              Order Summary
            </h2>
            <ul className="divide-y divide-[#F0EFE8] max-h-64 overflow-y-auto text-xs">
              {summary.lines.map((l) => (
                <li key={`${l.product.id}-${l.variant.id}`} className="py-2.5 flex justify-between gap-2">
                  <div>
                    <p className="font-medium text-[#1D472D]">
                      {l.product.name} × {l.quantity}
                    </p>
                    <p className="text-[#5A6258]">{l.variant.label}</p>
                  </div>
                  <span className="font-mono font-semibold tabular-nums">
                    {formatNgn(l.lineTotalNgn)}
                  </span>
                </li>
              ))}
            </ul>
            <div className="border-t border-[#E4E5DC] pt-3 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-[#5A6258]">Subtotal</span>
                <span className="font-mono tabular-nums">{formatNgn(summary.subtotalNgn)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5A6258]">Delivery (Illustrative)</span>
                <span className="font-mono tabular-nums">{formatNgn(summary.deliveryFeeNgn)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#E4E5DC] font-semibold text-[#1D472D]">
                <span>Total</span>
                <span className="font-mono text-lg tabular-nums">{formatNgn(summary.totalNgn)}</span>
              </div>
            </div>
            <Button type="submit" size="lg" className="w-full" loading={isBusy}>
              Complete Simulated Order
            </Button>
          </div>
        </aside>
      </form>
      </div>
    </div>
  );
}

// SC-021 Order Confirmation
export function OrderConfirmationPage({ reference }: { reference: string }) {
  const { orders } = useAppState();
  const { navigate } = useRouter();
  const order = orders.find((o) => o.reference === reference);

  if (!order) {
    return (
      <NotFoundRecovery
        entityLabel="Order"
        identifier={reference}
        backLabel="Return to Shop"
        backRoute="/shop"
        secondaryLabel="Customer Orders"
        secondaryRoute="/account/orders"
      />
    );
  }

  const isPaid = order.paymentStatus === 'Paid (Simulated)';
  const isPending = order.paymentStatus === 'Pending';

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-6">
      <PageHeader
        screenId="SC-021"
        scope="E"
        title="Order Confirmation & Payment Status"
        subtitle={`Order Reference: ${order.reference}`}
      />

      <div
        className={`rounded-2xl border p-6 space-y-3 ${
          isPaid
            ? 'border-[#B7E4C7] bg-[#ECFDF3]'
            : isPending
              ? 'border-[#F7D89C] bg-[#FEF6E7]'
              : 'border-[#F2B8B5] bg-[#FDF0EF]'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {isPaid ? (
              <CheckCircle2 className="w-6 h-6 text-[#156839]" />
            ) : isPending ? (
              <Clock className="w-6 h-6 text-[#945608]" />
            ) : (
              <AlertTriangle className="w-6 h-6 text-[#A32A24]" />
            )}
            <h2 className="font-editorial text-2xl font-semibold text-[#1D472D]">
              {isPaid
                ? 'Order Recorded & Simulated Payment Verified'
                : isPending
                  ? 'Order Recorded, Awaiting Payment Verification'
                  : 'Payment Declined, Order Not Fulfilled'}
            </h2>
          </div>
          <StatusBadge label={order.paymentStatus} tone={toneForStatus(order.paymentStatus)} />
        </div>
        <p className="text-sm text-[#252B25]">
          {isPaid
            ? 'Your order has been recorded and is now accessible in your order history.'
            : isPending
              ? 'Payment initiation is not payment confirmation. Staff or provider webhook confirmation is required before dispatch.'
              : 'Your cart items remain preserved so you can retry payment cleanly.'}
        </p>
      </div>

      <div className="rounded-2xl border border-[#E4E5DC] bg-white p-6 space-y-4">
        <div className="flex flex-wrap justify-between gap-4 border-b border-[#E4E5DC] pb-4 text-sm">
          <div>
            <p className="text-xs text-[#5A6258]">Recipient</p>
            <p className="font-semibold text-[#1D472D]">{order.customerName}</p>
            <p className="text-xs text-[#5A6258]">{order.shippingAddressText}</p>
          </div>
          <div className="sm:text-right">
            <p className="text-xs text-[#5A6258]">Order Status</p>
            <StatusBadge label={order.status} tone={toneForStatus(order.status)} />
          </div>
        </div>

        <div className="divide-y divide-[#F0EFE8]">
          {order.items.map((item) => (
            <div key={item.sku} className="py-3 flex items-center justify-between gap-3 text-sm">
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

        <div className="border-t border-[#E4E5DC] pt-4 flex justify-between items-center text-base font-semibold text-[#1D472D]">
          <span>Total (Illustrative)</span>
          <span className="font-mono text-xl tabular-nums">{formatNgn(order.totalNgn)}</span>
        </div>
      </div>

      <GovernanceBanner
        title="Server Payment Boundary"
        message="Prototype confirmation reflects local simulated verification state; production relies on idempotent server-verified provider callbacks."
      />

      <div className="flex flex-wrap gap-3">
        {!isPaid && !isPending && (
          <Button onClick={() => navigate('/checkout')}>Retry Payment in Checkout</Button>
        )}
        <Button
          onClick={() =>
            navigate(
              order.channel === 'distributor_own_purchase'
                ? `/distributor/orders/${order.reference}`
                : `/account/orders/${order.reference}`
            )
          }
        >
          View Order Receipt
        </Button>
        <Button variant="outline" onClick={() => navigate('/shop')}>
          Return to Shop
        </Button>
      </div>
    </div>
  );
}
