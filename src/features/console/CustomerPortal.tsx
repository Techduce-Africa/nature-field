import React, { useContext, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  ArrowRight, Bell, Check, ClipboardList, CreditCard, Home, LayoutDashboard, LifeBuoy, LogOut, MapPin, Menu, MessageCircle, Minus, Package, Plus, Search,
  ShoppingBag, ShoppingCart, Trash2, Truck, User, X,
} from 'lucide-react';
import { useRouter } from '../../app/router';
import { BrandMark } from '../../components/BrandMark';
import { Button } from '../../components/ui';
import type { Product as StorefrontProduct } from '../../types';
import { ProductDetailPage, ShopCataloguePage, type ConnectedCatalogue } from '../commerce/ShopPages';
import { StorefrontCartContext } from '../../layouts/PublicCommerceLayout';
import {
  consoleApi, errorText, formatDate, formatMoney, isStatus, newKey, paymentMethodLabel, platformApi, retailStatusLabel,
  type Address, type AddressInput, type CustomerOverview, type Me, type RetailOrder, type RetailQuote, type RetailStatus, type ShopProduct,
} from './api';
import { clearImpersonationToken, setImpersonationToken } from '../../services/foundationApi';
import { WorkspaceSwitcher } from './AdminConsole';
import { PortalShell } from './PortalShell';
import { NotificationsPage, SupportPage } from './engagement';
import {
  Badge, Card, Confirm, Drawer, Empty, ErrorPanel, inputClass, Loading, Metric, NoticeProvider, PageHeader, StatusBadge, Table, Tabs, td, TextArea, TextInput, th,
  Toggle, useLoad, useNotice,
} from './kit';

const signIn = '/account/auth';
const activeStatuses: RetailStatus[] = ['pending_payment', 'paid', 'processing', 'shipped'];

function useRetailCart() {
  const notice = useNotice();
  const [quote, setQuote] = useState<RetailQuote | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const load = useLoad(() => platformApi.retailCart(), [], signIn);
  useEffect(() => { if (load.data) setQuote(load.data); }, [load.data]);
  async function set(variantId: string, quantity: number) {
    setPending(variantId);
    try { setQuote(await platformApi.setRetailCart(variantId, Math.max(0, Math.floor(quantity)))); return true; }
    catch (failure) { notice('error', errorText(failure)); return false; } finally { setPending(null); }
  }
  return { quote, error: load.error, reload: load.reload, set, pending };
}
type Cart = ReturnType<typeof useRetailCart>;

function OrderTable({ orders }: { orders: RetailOrder[] }) {
  const { navigate } = useRouter();
  return (
    <Table label="Orders">
      <thead><tr><th className={th}>Order</th><th className={th}>Status</th><th className={th}>Payment</th><th className={`${th} text-right`}>Items</th><th className={`${th} text-right`}>Total</th><th className={th}>Placed</th></tr></thead>
      <tbody>{orders.map(o => (
        <tr key={o.id} className="cursor-pointer hover:bg-[#FAFAF7]" onClick={() => navigate(`/account/orders/${o.id}`)}>
          <td className={td}><a href={`/account/orders/${o.id}`} onClick={e => e.preventDefault()} className="font-mono text-xs font-semibold text-[#285B3B] hover:underline">{o.reference}</a></td>
          <td className={td}><StatusBadge status={o.status} label={retailStatusLabel[o.status]} /></td>
          <td className={`${td} text-xs`}>{paymentMethodLabel[o.paymentMethod] ?? o.paymentMethod}<span className="block"><StatusBadge status={o.paymentStatus} /></span></td>
          <td className={`${td} text-right tabular-nums`}>{o.totalItems}</td>
          <td className={`${td} text-right font-semibold tabular-nums`}>{formatMoney(o.totalMinor, o.currency)}</td>
          <td className={`${td} whitespace-nowrap text-xs`}>{formatDate(o.createdAt, true)}</td>
        </tr>))}</tbody>
    </Table>
  );
}

function Overview({ initial, cart }: { initial: CustomerOverview; cart: Cart }) {
  const { navigate } = useRouter();
  const fresh = useLoad(() => platformApi.customerOverview(), [], signIn);
  const o = fresh.data ?? initial;
  const count = (s: RetailStatus[]) => s.reduce((n, k) => n + (o.orders[k]?.count ?? 0), 0);
  const value = (s: RetailStatus[]) => s.reduce((n, k) => n + (o.orders[k]?.valueMinor ?? 0), 0);
  const awaiting = o.recentOrders.find(r => r.status === 'pending_payment' && r.paymentMethod === 'bank_transfer');
  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl bg-[#163823] text-white">
        <img src="/assets/revamp/natural-curls-botanical.jpg" alt="" className="absolute inset-0 size-full object-cover opacity-30" />
        <div className="relative flex flex-col gap-4 p-6 sm:flex-row sm:items-end sm:justify-between sm:p-8">
          <div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#DDE5C8]">Your Nature Field account</p>
            <h1 className="mt-1 font-serif text-3xl sm:text-4xl">Welcome back, {o.displayName}</h1>
            <p className="mt-2 max-w-xl text-sm text-[#E4ECE0]">Track your orders, manage deliveries and reach our team in one place.</p></div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => navigate('/account/shop')}><ShoppingBag aria-hidden className="size-4" />Shop products</Button>
            {!!cart.quote?.totalItems && <Button variant="outline" className="border-white/40 bg-white/10 text-white hover:bg-white/20" onClick={() => navigate('/account/cart')}>
              <ShoppingCart aria-hidden className="size-4" />Cart ({cart.quote.totalItems})</Button>}
          </div>
        </div>
      </section>
      {awaiting && <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#EED29A] bg-[#FFF8E8] p-4 text-sm text-[#6A4305]">
        <CreditCard aria-hidden className="size-5 shrink-0" /><span className="flex-1">Order <strong>{awaiting.reference}</strong> is waiting for your bank transfer of {formatMoney(awaiting.totalMinor, awaiting.currency)}.</span>
        <Button size="sm" variant="outline" onClick={() => navigate(`/account/orders/${awaiting.id}`)}>Payment details</Button></div>}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Metric label="Active orders" value={count(activeStatuses)} hint={formatMoney(value(activeStatuses), o.currency)} icon={Truck} tone="blue" />
        <Metric label="Delivered" value={count(['delivered'])} hint={formatMoney(value(['delivered']), o.currency)} icon={Package} />
        <Metric label="Unread updates" value={o.unreadNotifications} hint={<button type="button" className="underline" onClick={() => navigate('/account/notifications')}>Open inbox</button>} icon={Bell} tone="amber" />
        <Metric label="Open support requests" value={o.openTickets} hint={<button type="button" className="underline" onClick={() => navigate('/account/support')}>Get help</button>} icon={LifeBuoy} tone="grey" />
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2" title="Recent orders" padded={false} actions={<Button size="sm" variant="ghost" onClick={() => navigate('/account/orders')}>All orders<ArrowRight aria-hidden className="size-4" /></Button>}>
          {o.recentOrders.length ? <OrderTable orders={o.recentOrders} />
            : <div className="p-5"><Empty icon={ClipboardList} title="No orders yet" text="When you place an order it appears here with live status updates." action={<Button onClick={() => navigate('/account/shop')}>Start shopping</Button>} /></div>}
        </Card>
        <div className="space-y-4">
          <Card title="Account">
            <dl className="space-y-2 text-sm">
              <div><dt className="text-xs text-[#6F786D]">Email</dt><dd className="break-words">{o.email}</dd></div>
              <div><dt className="text-xs text-[#6F786D]">Phone</dt><dd>{o.phone || <span className="text-[#8A9186]">Not added</span>}</dd></div>
              <div><dt className="text-xs text-[#6F786D]">Saved addresses</dt><dd>{o.addresses}</dd></div>
            </dl>
            <div className="mt-4 flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={() => navigate('/account/profile')}>Edit profile</Button>
              <Button size="sm" variant="outline" onClick={() => navigate('/account/addresses')}>Addresses</Button></div>
          </Card>
          <Card title="Your cart">
            {cart.quote?.lines.length ? <><p className="text-sm">{cart.quote.totalItems} item{cart.quote.totalItems === 1 ? '' : 's'} · {formatMoney(cart.quote.subtotalMinor, cart.quote.currency)}</p>
              <Button className="mt-3" size="sm" onClick={() => navigate('/account/cart')}>Review & checkout</Button></>
              : <p className="text-sm text-[#5A6258]">Your cart is empty.</p>}
          </Card>
        </div>
      </div>
    </div>
  );
}

function Shop({ cart }: { cart: Cart }) {
  const { navigate } = useRouter();
  const { data, error, loading, reload } = useLoad(() => Promise.all([platformApi.shopProducts(), platformApi.shopSettings()]), [], signIn);
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  if (error) return <ErrorPanel message={error} retry={reload} />;
  if (loading && !data || !data) return <Loading rows={5} />;
  const [{ products }, settings] = data;
  const categories = [...new Set(products.map(p => p.category).filter(Boolean))].sort();
  const query = q.trim().toLowerCase();
  const list = products.filter(p => (!category || p.category === category) && (!query || `${p.name} ${p.category} ${p.description}`.toLowerCase().includes(query)));
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Shop" title="Nature Field products" description="Prices and stock are live. Your cart is saved to your account."
        actions={<Button variant="outline" onClick={() => navigate('/account/cart')}><ShoppingCart aria-hidden className="size-4" />Cart{cart.quote?.totalItems ? ` (${cart.quote.totalItems})` : ''}</Button>} />
      {!settings.enabled && <div className="rounded-2xl border border-[#EED29A] bg-[#FFF8E8] p-4 text-sm text-[#6A4305]">Online ordering is currently closed. You can add items to your cart and check out when ordering reopens.</div>}
      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-1"><span className="sr-only">Search products</span><Search aria-hidden className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8A9186]" />
          <input className={`${inputClass} pl-9`} placeholder="Search products" value={q} onChange={e => setQ(e.target.value)} /></label>
        {categories.length > 1 && <select aria-label="Category" className={`${inputClass} sm:w-56`} value={category} onChange={e => setCategory(e.target.value)}>
          <option value="">All categories</option>{categories.map(c => <option key={c}>{c}</option>)}</select>}
      </div>
      {list.length ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{list.map(p => <ProductCard key={p.id} product={p} cart={cart} currency={settings.currency} />)}</div>
        : <Empty icon={ShoppingBag} title={products.length ? 'No products match' : 'No products are on sale yet'} />}
    </div>
  );
}

function ProductCard({ product, cart, currency }: { product: ShopProduct; cart: Cart; currency: string }) {
  const notice = useNotice();
  const buyable = product.variants.filter(v => v.retailPriceMinor !== null);
  const [variantId, setVariantId] = useState(buyable.find(v => v.availability !== 'out')?.id ?? buyable[0]?.id ?? '');
  const [qty, setQty] = useState(1);
  const variant = buyable.find(v => v.id === variantId);
  const inCart = cart.quote?.lines.find(l => l.variantId === variantId)?.quantity ?? 0;
  async function add() {
    if (!variant) return;
    if (await cart.set(variant.id, inCart + qty)) { notice('success', `${product.name} (${variant.name}) added to your cart.`); setQty(1); }
  }

  return (
    <Card padded={false} className="flex flex-col overflow-hidden">
      {product.images[0] ? <img src={product.images[0].url} alt={product.images[0].alt} className="aspect-[4/3] w-full object-cover" />
        : <div className="grid aspect-[4/3] place-items-center bg-gradient-to-br from-[#EEF3E8] to-[#DDE5C8]"><Package aria-hidden className="size-10 text-[#7D9A78]" /></div>}
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div><p className="text-xs font-semibold uppercase tracking-wide text-[#285B3B]">{product.category}</p>
          <h2 className="font-semibold text-[#163823]">{product.name}</h2>
          <p className="mt-1 line-clamp-2 text-sm text-[#5A6258]">{product.description}</p></div>
        {buyable.length ? <>
          {buyable.length > 1 && <select aria-label={`Option for ${product.name}`} className={inputClass} value={variantId} onChange={e => setVariantId(e.target.value)}>
            {buyable.map(v => <option key={v.id} value={v.id}>{v.name} — {formatMoney(v.retailPriceMinor, currency)}{v.availability === 'out' ? ' (out of stock)' : ''}</option>)}</select>}
          <div className="mt-auto flex items-center justify-between gap-2">
            <div><p className="text-lg font-semibold tabular-nums">{formatMoney(variant?.retailPriceMinor, currency)}</p>
              {variant && <StatusBadge status={variant.availability} label={variant.availability === 'out' ? 'Out of stock' : variant.availability === 'low' ? 'Low stock' : 'In stock'} />}
              {inCart > 0 && <p className="text-xs text-[#285B3B]">{inCart} in cart</p>}</div>
            {variant?.availability !== 'out' && <div className="flex items-center gap-1.5">
              <input aria-label={`Quantity of ${product.name}`} type="number" min={1} max={99} className="w-14 rounded-md border border-[#C9CDBF] px-2 py-1.5 text-center text-sm" value={qty}
                onChange={e => setQty(Math.max(1, Math.min(99, Number(e.target.value) || 1)))} />
              <Button size="sm" disabled={!variant || cart.pending === variantId} onClick={() => void add()}><Plus aria-hidden className="size-3.5" />Add</Button>
            </div>}
          </div>
        </> : <p className="mt-auto text-sm text-[#6F786D]">Not currently sold online.</p>}
      </div>
    </Card>
  );
}

export function ConnectedStorefront({ slug, category }: { slug?: string; category?: string }) {
  return <NoticeProvider><PublicStore slug={slug} category={category} /></NoticeProvider>;
}

function PublicStore({ slug, category }: { slug?: string; category?: string }) {
  const { navigate, search, pathname } = useRouter();
  const notice = useNotice();
  const refreshCart = useContext(StorefrontCartContext);
  const [pending, setPending] = useState<string | null>(null);
  const { data, error, loading, reload } = useLoad(() => Promise.all([platformApi.shopProducts(), platformApi.shopSettings()]), []);
  const products = useMemo<StorefrontProduct[]>(() => (data?.[0].products ?? []).map(p => ({
    id: p.id, name: p.name, slug: p.slug, category: p.category, description: p.description, shortSummary: p.description.slice(0, 160),
    hairNeeds: [], ingredientsNote: 'Ingredient information has not been provided yet.', usageSteps: [],
    image: p.images[0]?.url ?? '/assets/revamp/nf-product-image-gap.svg', gallery: p.images.map(image => image.url),
    published: true, featured: false, isIllustrativeAsset: false,
    variants: p.variants.map(v => ({ id: v.id, sku: v.sku, label: v.name, sizeText: v.name, illustrativePriceNgn: (v.retailPriceMinor ?? 0) / 100,
      retailAvailable: v.retailPriceMinor !== null, stockQty: v.available, inStock: v.retailPriceMinor !== null && v.availability !== 'out' })),
  })), [data]);
  async function addToCart(_productId: string, id: string, quantity: number) {
    setPending(id);
    try {
      const current = await platformApi.retailCart();
      const existing = current.lines.find(l => l.variantId === id)?.quantity ?? 0;
      await platformApi.setRetailCart(id, existing + quantity);
      refreshCart?.();
      notice('success', 'Added to your shopping bag.');
    } catch (failure) {
      if (isStatus(failure, 401) || isStatus(failure, 403)) navigate(`/account/auth?next=${encodeURIComponent(pathname + search)}`);
      else notice('error', errorText(failure));
    } finally { setPending(null); }
  }
  if (error) return <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-8"><PageHeader title={slug ? 'Product could not be loaded' : 'Shop our collection'} /><ErrorPanel message={error} retry={reload} /></div>;
  if (loading || !data) return <Loading />;
  const connected: ConnectedCatalogue = { products, orderingEnabled: data[1].enabled, pendingVariantId: pending,
    query: new URLSearchParams(search).get('q') ?? '', addToCart: (productId, variantId, quantity) => void addToCart(productId, variantId, quantity) };
  const normalise = (value: string) => value.toLowerCase().replace(/\s+/g, '-');
  const initialCategory = category ? products.find(p => normalise(p.category) === normalise(category))?.category ?? category : undefined;
  return slug ? <ProductDetailPage slug={slug} connected={connected} /> : <ShopCataloguePage initialCategory={initialCategory} connected={connected} />;
}

function renderWhatsAppMessage(template: string, params: { reference: string; items: string; subtotal: string; total: string }) {
  return template
    .replace(/\{reference\}/g, params.reference)
    .replace(/\{items\}/g, params.items)
    .replace(/\{subtotal\}/g, params.subtotal)
    .replace(/\{total\}/g, params.total);
}

function CartPage({ cart }: { cart: Cart }) {
  const { navigate } = useRouter();
  const notice = useNotice();
  const addresses = useLoad(() => platformApi.addresses(), [], signIn);
  const shopSettings = useLoad(() => platformApi.shopSettings(), [], signIn);
  const [addressId, setAddressId] = useState('');
  const [method, setMethod] = useState('');
  const [note, setNote] = useState('');
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const key = useRef(newKey());
  const q = cart.quote;
  // Delivery depends on the chosen address's state, so the summary uses an address-specific quote.
  const [addressQuote, setAddressQuote] = useState<RetailQuote>();
  useEffect(() => {
    let active = true;
    if (!addressId || !q) { setAddressQuote(undefined); return; }
    platformApi.retailCart(addressId).then(next => { if (active) setAddressQuote(next); }).catch(() => { if (active) setAddressQuote(undefined); });
    return () => { active = false; };
  }, [addressId, q]);
  const s = addressQuote ?? q;
  useEffect(() => { const list = addresses.data?.addresses ?? []; if (!list.some(a => a.id === addressId)) setAddressId(list.find(a => a.isDefault)?.id ?? list[0]?.id ?? ''); }, [addresses.data, addressId]);
  useEffect(() => { if (q && !q.paymentMethods.some(m => m.id === method)) setMethod(q.paymentMethods[0]?.id ?? ''); }, [q, method]);

  const isWhatsApp = method === 'whatsapp';
  const waSettings = shopSettings.data;

  async function placeOrder() {
    setBusy(true);
    try {
      const { order } = await platformApi.checkout({ addressId, paymentMethod: method, note: note.trim() }, key.current);
      key.current = newKey(); cart.reload();
      if (isWhatsApp && waSettings?.whatsappNumber && waSettings.whatsappTemplate) {
        const itemLines = (s?.lines ?? []).map(l => `${l.productName} (${l.variantName}) × ${l.quantity}`).join('\n');
        const msg = renderWhatsAppMessage(waSettings.whatsappTemplate, {
          reference: order.reference,
          items: itemLines,
          subtotal: s ? formatMoney(s.subtotalMinor, s.currency) : '',
          total: s ? formatMoney(s.totalMinor, s.currency) : '',
        });
        const waUrl = `https://wa.me/${waSettings.whatsappNumber}?text=${encodeURIComponent(msg)}`;
        window.open(waUrl, '_blank', 'noopener,noreferrer');
        notice('success', `Order ${order.reference} placed. Opening WhatsApp…`);
      } else {
        notice('success', `Order ${order.reference} placed.`);
      }
      navigate(`/account/orders/${order.id}`);
    } catch (failure) { notice('error', errorText(failure)); cart.reload(); } finally { setBusy(false); }
  }
  if (cart.error) return <ErrorPanel message={cart.error} retry={cart.reload} />;
  if (!q) return <Loading rows={4} />;
  const blocked = q.lines.some(l => l.issues.length);
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Checkout" title="Your cart" description="Totals are calculated by Nature Field when you place the order, using live prices and stock." />
      {!q.lines.length ? <Empty icon={ShoppingCart} title="Your cart is empty" action={<Button onClick={() => navigate('/account/shop')}>Browse products</Button>} /> : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <Card title="Items" padded={false}>
              <ul className="divide-y divide-[#F0F1EC]">{q.lines.map(l => (
                <li key={l.variantId} className="flex flex-wrap items-center gap-3 p-4">
                  {l.image ? <img src={l.image} alt="" className="size-14 rounded-lg object-cover" /> : <div className="grid size-14 place-items-center rounded-lg bg-[#F1F2EC]"><Package aria-hidden className="size-5 text-[#A4AA9E]" /></div>}
                  <div className="min-w-0 flex-1 text-sm"><p className="font-semibold">{l.productName}</p><p className="text-xs text-[#6F786D]">{l.variantName} · {formatMoney(l.unitPriceMinor, q.currency)} each</p>
                    {l.issues.map(i => <p key={i} className="text-xs font-semibold text-[#A32A24]">{i}</p>)}</div>
                  <div className="flex items-center gap-1.5">
                    <Button size="sm" variant="outline" aria-label={`Fewer ${l.productName}`} disabled={cart.pending === l.variantId || l.quantity <= 1} onClick={() => void cart.set(l.variantId, l.quantity - 1)}><Minus aria-hidden className="size-3.5" /></Button>
                    <span className="w-8 text-center text-sm tabular-nums" aria-label={`Quantity of ${l.productName}`}>{l.quantity}</span>
                    <Button size="sm" variant="outline" aria-label={`More ${l.productName}`} disabled={cart.pending === l.variantId || l.quantity >= l.available} onClick={() => void cart.set(l.variantId, l.quantity + 1)}><Plus aria-hidden className="size-3.5" /></Button>
                    <Button size="sm" variant="ghost" aria-label={`Remove ${l.productName}`} disabled={cart.pending === l.variantId} onClick={() => void cart.set(l.variantId, 0)}><Trash2 aria-hidden className="size-4" /></Button>
                  </div>
                  <p className="w-24 text-right font-semibold tabular-nums">{formatMoney(l.lineTotalMinor, q.currency)}</p>
                </li>))}</ul>
            </Card>
            <Card title="Delivery address" actions={<Button size="sm" variant="outline" onClick={() => setAdding(true)}><Plus aria-hidden className="size-3.5" />New address</Button>}>
              {addresses.error ? <ErrorPanel message={addresses.error} retry={addresses.reload} /> : !addresses.data ? <Loading rows={2} />
                : addresses.data.addresses.length ? <fieldset className="grid gap-3 sm:grid-cols-2"><legend className="sr-only">Delivery address</legend>{addresses.data.addresses.map(a => (
                  <label key={a.id} className={`cursor-pointer rounded-xl border p-3 text-sm ${addressId === a.id ? 'border-[#285B3B] bg-[#F1F7EE] ring-2 ring-[#285B3B]/20' : 'border-[#E4E5DC]'}`}>
                    <input type="radio" name="address" className="sr-only" checked={addressId === a.id} onChange={() => setAddressId(a.id)} />
                    <AddressText address={a} /></label>))}</fieldset>
                  : <p className="text-sm text-[#5A6258]">Add a delivery address to check out.</p>}
            </Card>
            <Card title="Payment">
              {q.paymentMethods.length ? <fieldset className="grid gap-3 sm:grid-cols-2"><legend className="sr-only">Payment method</legend>{q.paymentMethods.map(m => (
                <label key={m.id} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm ${method === m.id ? 'border-[#285B3B] bg-[#F1F7EE] ring-2 ring-[#285B3B]/20' : 'border-[#E4E5DC]'}`}>
                  <input type="radio" name="method" checked={method === m.id} onChange={() => setMethod(m.id)} />
                  <span><span className="block font-semibold">{m.label}</span><span className="text-xs text-[#6F786D]">{m.id === 'bank_transfer' ? 'Bank details are shown after you place the order.' : m.id === 'whatsapp' ? 'Chat with our team on WhatsApp to confirm and pay.' : 'Pay when your order arrives.'}</span></span></label>))}</fieldset>
                : <p className="text-sm text-[#5A6258]">No payment method is available yet.</p>}
              <div className="mt-4"><TextArea label="Delivery note (optional)" maxLength={500} rows={2} value={note} onChange={e => setNote(e.target.value)} /></div>
            </Card>
          </div>
          <Card title="Order summary" className="h-fit lg:sticky lg:top-24">
            {s && <><dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt>Subtotal ({s.totalItems} items)</dt><dd className="tabular-nums">{formatMoney(s.subtotalMinor, s.currency)}</dd></div>
              <div className="flex justify-between"><dt>Delivery{s.delivery?.zone ? ` · ${s.delivery.zone.name}` : ''}</dt><dd className="tabular-nums">{s.issues.some(i => i.startsWith('Delivery')) ? '—' : s.shippingMinor ? formatMoney(s.shippingMinor, s.currency) : 'Free'}</dd></div>
              {s.delivery?.zone?.etaText && <p className="text-xs text-[#5A6258]">Estimated delivery: {s.delivery.zone.etaText}</p>}
              {s.freeShippingFromMinor !== null && s.subtotalMinor < s.freeShippingFromMinor && <p className="text-xs text-[#285B3B]">Free delivery from {formatMoney(s.freeShippingFromMinor, s.currency)}.</p>}
              <div className="flex justify-between border-t border-[#E4E5DC] pt-2 text-base font-semibold"><dt>Total</dt><dd className="tabular-nums">{formatMoney(s.totalMinor, s.currency)}</dd></div>
            </dl>
            {[...s.issues.filter(i => i !== 'Your cart is empty.'), ...(blocked ? ['Resolve the item issues above.'] : [])].map(i => <p key={i} role="alert" className="mt-3 rounded-lg bg-[#FFF8E8] p-2 text-xs text-[#6A4305]">{i}</p>)}
            {isWhatsApp ? (
              <>
                <p className="mt-3 text-xs text-[#285B3B]">Your order will be recorded and you'll be redirected to WhatsApp to confirm and arrange payment with our team.</p>
                <button type="button" disabled={busy || !s.canCheckout || !addressId} onClick={() => void placeOrder()}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#1ebe59] disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
                  <MessageCircle aria-hidden className="size-4" />{busy ? 'Placing order…' : 'Complete via WhatsApp'}
                </button>
              </>
            ) : (
              <Button className="mt-4 w-full" disabled={busy || !s.canCheckout || !addressId || !method} onClick={() => void placeOrder()}>{busy ? 'Placing order…' : 'Place order'}</Button>
            )}</>}
            <p className="mt-2 text-center text-xs text-[#6F786D]">Stock is reserved for you when the order is placed.</p>
          </Card>
        </div>
      )}
      <AddressDrawer open={adding} onClose={() => setAdding(false)} onSaved={a => { setAdding(false); addresses.reload(); setAddressId(a.id); }} />
    </div>
  );
}

function AddressText({ address: a }: { address: Omit<Address, 'id' | 'isDefault'> & { isDefault?: boolean } }) {
  return (
    <span className="block">
      <span className="flex items-center gap-2 font-semibold">{a.label || a.recipient}{a.isDefault && <Badge tone="green">Default</Badge>}</span>
      <span className="block text-[#5A6258]">{a.recipient} · {a.phone}</span>
      <span className="block text-[#5A6258]">{[a.line1, a.line2].filter(Boolean).join(', ')}</span>
      <span className="block text-[#5A6258]">{[a.city, a.state, a.postalCode].filter(Boolean).join(', ')}</span>
    </span>
  );
}

const emptyAddress: AddressInput = { label: '', recipient: '', phone: '', line1: '', line2: '', city: '', state: '', postalCode: '', isDefault: false };

function AddressDrawer({ open, address, onClose, onSaved }: { open: boolean; address?: Address; onClose: () => void; onSaved: (a: Address) => void }) {
  const notice = useNotice();
  const [form, setForm] = useState<AddressInput>(emptyAddress);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) setForm(address ? { label: address.label, recipient: address.recipient, phone: address.phone, line1: address.line1, line2: address.line2,
    city: address.city, state: address.state, postalCode: address.postalCode, isDefault: address.isDefault } : emptyAddress); }, [open, address]);
  const set = (k: keyof AddressInput) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });
  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    try { const { address: saved } = await platformApi.saveAddress(form, address?.id); notice('success', 'Address saved.'); onSaved(saved); }
    catch (failure) { notice('error', errorText(failure)); } finally { setBusy(false); }
  }
  return (
    <Drawer open={open} title={address ? 'Edit address' : 'New address'} onClose={onClose}
      footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button type="submit" form="address-form" disabled={busy}>{busy ? 'Saving…' : 'Save address'}</Button></>}>
      <form id="address-form" className="grid gap-4 sm:grid-cols-2" onSubmit={e => void save(e)}>
        <TextInput label="Label (optional)" placeholder="Home, Office…" maxLength={40} value={form.label} onChange={set('label')} />
        <TextInput label="Recipient name" required minLength={2} maxLength={100} value={form.recipient} onChange={set('recipient')} />
        <TextInput label="Phone" required type="tel" minLength={7} maxLength={30} value={form.phone} onChange={set('phone')} />
        <TextInput label="Postal code (optional)" maxLength={20} value={form.postalCode} onChange={set('postalCode')} />
        <div className="sm:col-span-2"><TextInput label="Address line 1" required minLength={3} maxLength={150} value={form.line1} onChange={set('line1')} /></div>
        <div className="sm:col-span-2"><TextInput label="Address line 2 (optional)" maxLength={150} value={form.line2} onChange={set('line2')} /></div>
        <TextInput label="City" required minLength={2} maxLength={80} value={form.city} onChange={set('city')} />
        <TextInput label="State" required minLength={2} maxLength={80} value={form.state} onChange={set('state')} />
        <div className="sm:col-span-2"><Toggle checked={form.isDefault} onChange={v => setForm({ ...form, isDefault: v })} label="Use as my default address" /></div>
      </form>
    </Drawer>
  );
}

function Addresses() {
  const notice = useNotice();
  const { data, error, loading, reload } = useLoad(() => platformApi.addresses(), [], signIn);
  const [editing, setEditing] = useState<Address | 'new' | null>(null);
  const [removing, setRemoving] = useState<Address | null>(null);
  const [busy, setBusy] = useState(false);
  async function remove() {
    if (!removing) return;
    setBusy(true);
    try { await platformApi.deleteAddress(removing.id); notice('success', 'Address removed.'); reload(); } catch (failure) { notice('error', errorText(failure)); }
    finally { setBusy(false); setRemoving(null); }
  }
  async function makeDefault(a: Address) {
    const { id, country: _c, ...rest } = a;
    try { await platformApi.saveAddress({ ...rest, isDefault: true }, id); reload(); } catch (failure) { notice('error', errorText(failure)); }
  }
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Account" title="Delivery addresses" description="Saved addresses are available at checkout." actions={<Button onClick={() => setEditing('new')}><Plus aria-hidden className="size-4" />Add address</Button>} />
      {error ? <ErrorPanel message={error} retry={reload} /> : loading && !data ? <Loading rows={3} /> : data?.addresses.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{data.addresses.map(a => (
          <Card key={a.id}><div className="text-sm"><AddressText address={a} /></div>
            <div className="mt-4 flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={() => setEditing(a)}>Edit</Button>
              {!a.isDefault && <Button size="sm" variant="outline" onClick={() => void makeDefault(a)}>Make default</Button>}
              <Button size="sm" variant="ghost" onClick={() => setRemoving(a)}><Trash2 aria-hidden className="size-4" />Remove</Button></div></Card>))}</div>
      ) : <Empty icon={MapPin} title="No saved addresses" text="Add an address for faster checkout." action={<Button onClick={() => setEditing('new')}>Add address</Button>} />}
      <AddressDrawer open={!!editing} address={editing && editing !== 'new' ? editing : undefined} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />
      <Confirm open={!!removing} danger title="Remove this address?" confirmLabel="Remove" busy={busy} onClose={() => setRemoving(null)} onConfirm={() => void remove()}
        message="Past orders keep their delivery details." />
    </div>
  );
}

function Orders() {
  const { navigate } = useRouter();
  const { data, error, loading, reload } = useLoad(() => platformApi.customerOrders(), [], signIn);
  const [status, setStatus] = useState<'' | 'active' | RetailStatus>('');
  const list = (data?.orders ?? []).filter(o => !status || (status === 'active' ? activeStatuses.includes(o.status) : o.status === status));
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Orders" title="Order history" description="Every order on your account with live status, payment and delivery tracking." />
      <Card padded={false}>
        <div className="border-b border-[#EEEFE8] p-4"><Tabs label="Status" value={status} onChange={setStatus}
          items={[{ id: '', label: 'All' }, { id: 'active', label: 'In progress' }, { id: 'delivered', label: 'Delivered' }, { id: 'cancelled', label: 'Cancelled' }]} /></div>
        {error ? <div className="p-4"><ErrorPanel message={error} retry={reload} /></div> : loading && !data ? <div className="p-4"><Loading /></div>
          : list.length ? <OrderTable orders={list} /> : <div className="p-5"><Empty icon={ClipboardList} title="No orders here" action={<Button onClick={() => navigate('/account/shop')}>Shop products</Button>} /></div>}
      </Card>
    </div>
  );
}

const timeline: RetailStatus[] = ['pending_payment', 'paid', 'processing', 'shipped', 'delivered'];

function OrderView({ id }: { id: string }) {
  const { navigate } = useRouter();
  const notice = useNotice();
  const { data, error, loading, reload } = useLoad(() => platformApi.customerOrder(id), [id], signIn);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  async function cancel() {
    setBusy(true);
    try { await platformApi.cancelCustomerOrder(id); notice('success', 'Order cancelled.'); reload(); } catch (failure) { notice('error', errorText(failure)); }
    finally { setBusy(false); setConfirm(false); }
  }
  if (error) return <ErrorPanel message={error} retry={reload} />;
  if (loading || !data) return <Loading rows={4} />;
  const o = data.order;
  const steps = o.paymentMethod === 'pay_on_delivery' ? timeline.filter(s => s !== 'paid') : timeline;
  const reached = o.status === 'cancelled' ? -1 : o.status === 'paid' && o.paymentMethod === 'pay_on_delivery' ? 0 : steps.indexOf(o.status);
  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" onClick={() => navigate('/account/orders')}>← Order history</Button>
      <PageHeader eyebrow="Order" title={o.reference} description={`Placed ${formatDate(o.createdAt, true)}`}
        actions={<div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => navigate('/account/support')}><LifeBuoy aria-hidden className="size-4" />Get help</Button>
          {o.status === 'pending_payment' && <Button variant="outline" onClick={() => setConfirm(true)}>Cancel order</Button>}</div>} />
      <Card>
        {o.status === 'cancelled' ? <p className="text-sm font-semibold text-[#8F231D]">This order was cancelled.{o.staffNote && <span className="block font-normal text-[#5A6258]">{o.staffNote}</span>}</p> : (
          <ol className="grid gap-3 sm:grid-cols-5" aria-label="Order progress">{steps.map((s, i) => (
            <li key={s} className="flex items-center gap-2 sm:flex-col sm:text-center" aria-current={i === reached ? 'step' : undefined}>
              <span className={`grid size-8 shrink-0 place-items-center rounded-full text-xs font-semibold ${i <= reached ? 'bg-[#285B3B] text-white' : 'bg-[#F0F1EC] text-[#8A9186]'}`}>{i < reached ? <Check aria-hidden className="size-4" /> : i + 1}</span>
              <span className={`text-xs ${i === reached ? 'font-semibold text-[#163823]' : 'text-[#6F786D]'}`}>{retailStatusLabel[s]}</span>
            </li>))}</ol>)}
        {o.trackingNumber && <p className="mt-4 text-sm"><Truck aria-hidden className="mr-1 inline size-4" />Tracking number: <strong className="font-mono">{o.trackingNumber}</strong></p>}
        {o.staffNote && o.status !== 'cancelled' && <p className="mt-3 rounded-xl bg-[#F1F7EE] p-3 text-sm text-[#1D472D]"><strong>Nature Field:</strong> {o.staffNote}</p>}
      </Card>
      {data.bankTransferDetails && <Card title="Complete your bank transfer">
        <p className="text-sm">Transfer <strong>{formatMoney(o.totalMinor, o.currency)}</strong> and use <strong className="font-mono">{o.reference}</strong> as the payment reference.</p>
        <pre className="mt-3 whitespace-pre-wrap rounded-xl bg-[#F5F6F1] p-3 font-sans text-sm">{data.bankTransferDetails}</pre>
        <p className="mt-2 text-xs text-[#6F786D]">We confirm payments manually; your order updates once the transfer is received.</p></Card>}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Items" padded={false} className="lg:col-span-2">
          <Table label="Order items">
            <thead><tr><th className={th}>Product</th><th className={`${th} text-right`}>Qty</th><th className={`${th} text-right`}>Price</th><th className={`${th} text-right`}>Total</th></tr></thead>
            <tbody>{o.lines.map(l => <tr key={l.id}><td className={td}><p className="font-semibold">{l.productName}</p><p className="text-xs text-[#6F786D]">{l.variantName}</p></td>
              <td className={`${td} text-right tabular-nums`}>{l.quantity}</td><td className={`${td} text-right tabular-nums`}>{formatMoney(l.unitPriceMinor, o.currency)}</td>
              <td className={`${td} text-right font-semibold tabular-nums`}>{formatMoney(l.lineTotalMinor, o.currency)}</td></tr>)}</tbody>
          </Table>
          <dl className="space-y-1 border-t border-[#E4E5DC] p-4 text-sm">
            <div className="flex justify-between"><dt>Subtotal</dt><dd className="tabular-nums">{formatMoney(o.subtotalMinor, o.currency)}</dd></div>
            <div className="flex justify-between"><dt>Delivery</dt><dd className="tabular-nums">{o.shippingMinor ? formatMoney(o.shippingMinor, o.currency) : 'Free'}</dd></div>
            <div className="flex justify-between font-semibold"><dt>Total</dt><dd className="tabular-nums">{formatMoney(o.totalMinor, o.currency)}</dd></div>
          </dl>
        </Card>
        <div className="space-y-4">
          <Card title="Delivery to"><div className="text-sm"><AddressText address={o.shippingAddress} /></div>{o.note && <p className="mt-3 text-xs text-[#5A6258]">Your note: {o.note}</p>}</Card>
          <Card title="Payment"><p className="text-sm">{paymentMethodLabel[o.paymentMethod] ?? o.paymentMethod} · <StatusBadge status={o.paymentStatus} /></p>
            {data.payments.filter(p => p.status !== 'awaiting').map(p => <p key={p.id} className="mt-1 text-xs text-[#5A6258]">{formatMoney(p.amountMinor, p.currency)} {p.status} · {formatDate(p.createdAt, true)}</p>)}</Card>
        </div>
      </div>
      <Confirm open={confirm} danger title={`Cancel ${o.reference}?`} confirmLabel="Cancel order" busy={busy} onClose={() => setConfirm(false)} onConfirm={() => void cancel()}
        message="Your order will be withdrawn and the items released. This cannot be undone." />
    </div>
  );
}

function Profile({ initial, onSaved }: { initial: CustomerOverview; onSaved: () => void }) {
  const notice = useNotice();
  const [name, setName] = useState(initial.displayName);
  const [phone, setPhone] = useState(initial.phone);
  const [busy, setBusy] = useState(false);
  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    try { await platformApi.saveCustomerAccount({ displayName: name.trim(), phone: phone.trim() }); notice('success', 'Profile saved.'); onSaved(); }
    catch (failure) { notice('error', errorText(failure)); } finally { setBusy(false); }
  }
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Account" title="Your profile" description="Manage your contact details." />
      <Card>
        <form className="grid max-w-xl gap-4" onSubmit={e => void save(e)}>
          <TextInput label="Email" value={initial.email} disabled hint="Contact support to change your sign-in email." />
          <TextInput label="Display name" required maxLength={100} value={name} onChange={e => setName(e.target.value)} />
          <TextInput label="Phone (optional)" type="tel" maxLength={30} value={phone} onChange={e => setPhone(e.target.value)} />
          <div><Button type="submit" disabled={busy || !name.trim()}>{busy ? 'Saving…' : 'Save profile'}</Button></div>
        </form>
      </Card>
    </div>
  );
}

function Portal({ path, me, overview, refresh }: { path: string; me: Me; overview: CustomerOverview; refresh: () => void }) {
  const { navigate } = useRouter();
  const notice = useNotice();
  const cart = useRetailCart();
  const orders = useLoad(() => platformApi.customerOrders(), [path], signIn);
  const orderId = path.match(/^\/account\/orders\/([0-9a-f-]{36})$/)?.[1];
  const section = orderId ? '/account/orders' : path;
  const nav = useMemo(() => [
    { path: '/account', label: 'Overview', icon: LayoutDashboard },
    { path: '/account/shop', label: 'Shop', icon: ShoppingBag },
    { path: '/account/cart', label: 'Cart', icon: ShoppingCart, count: cart.quote?.totalItems },
    { path: '/account/orders', label: 'Orders', icon: ClipboardList },
    { path: '/account/addresses', label: 'Addresses', icon: Home },
    { path: '/account/notifications', label: 'Notifications', icon: Bell, count: overview.unreadNotifications },
    { path: '/account/support', label: 'Support', icon: LifeBuoy },
    { path: '/account/profile', label: 'Profile', icon: User },
  ], [cart.quote?.totalItems, overview.unreadNotifications]);
  return (
    <PortalShell me={me} workspace="customer" name={overview.displayName} signIn={signIn} path={section}
      nav={nav.map((item, i) => ({ ...item, group: i < 4 ? 'Shopping' : 'Your account' }))}>
        {orderId ? <OrderView id={orderId} />
          : path === '/account/shop' ? <Shop cart={cart} />
          : path === '/account/cart' ? <CartPage cart={cart} />
          : path === '/account/orders' ? <Orders />
          : path === '/account/addresses' ? <Addresses />
          : path === '/account/notifications' ? <NotificationsPage signIn={signIn} onChanged={refresh} />
          : path === '/account/support' ? <SupportPage portal="customer" signIn={signIn} orderRefs={orders.data?.orders.map(o => o.reference) ?? []} />
          : path === '/account/profile' ? <Profile initial={overview} onSaved={refresh} />
          : <Overview initial={overview} cart={cart} />}
    </PortalShell>
  );
}

function Gate({ path }: { path: string }) {
  const { navigate } = useRouter();
  const { data, error, loading, reload } = useLoad(() => Promise.all([consoleApi.me(),
    platformApi.customerOverview().catch(failure => { if (isStatus(failure, 403)) return null; throw failure; })]), [path], signIn);
  useEffect(() => {
    if (data && !data[1]) navigate(data[0].workspaces.find(w => w.id !== 'customer')?.path ?? `${signIn}?reason=forbidden`, true);
  }, [data, navigate]);
  if (error) return <div className="mx-auto max-w-xl p-8"><ErrorPanel message={error} retry={reload} /></div>;
  if (loading && !data || !data || !data[1]) return <div className="mx-auto max-w-xl p-8"><Loading label="Opening your account…" rows={3} /></div>;
  return <Portal path={path} me={data[0]} overview={data[1]} refresh={reload} />;
}

function ImpersonationBanner({ name, email, onEnd }: { name: string; email: string; onEnd: () => void }) {
  return (
    <div role="alert" className="sticky top-0 z-50 flex items-center justify-between gap-4 bg-[#1D472D] px-4 py-2.5 text-sm text-white">
      <span className="flex items-center gap-2">
        <span className="rounded bg-white/20 px-1.5 py-0.5 text-xs font-semibold uppercase tracking-wide">Admin session</span>
        Viewing as <strong>{name}</strong> ({email})
      </span>
      <button onClick={onEnd} className="shrink-0 rounded-lg bg-white/10 px-3 py-1 text-xs font-semibold hover:bg-white/20">
        End session
      </button>
    </div>
  );
}

function useImpersonation() {
  const params = new URLSearchParams(window.location.search);
  const tokenParam = params.get('impersonate');
  const [state, setState] = useState<{ active: boolean; name: string; email: string; token: string } | null>(null);
  const [checked, setChecked] = useState(!tokenParam);

  useEffect(() => {
    if (!tokenParam) return;
    void platformApi.validateImpersonation(tokenParam).then(result => {
      setImpersonationToken(tokenParam);
      setState({ active: true, name: result.targetName, email: result.targetEmail, token: tokenParam });
      const url = new URL(window.location.href);
      url.searchParams.delete('impersonate');
      window.history.replaceState(null, '', url.toString());
    }).catch(() => {
      clearImpersonationToken();
    }).finally(() => setChecked(true));
  }, [tokenParam]);

  async function end() {
    if (state) {
      try { await platformApi.endImpersonation(state.token); } catch {}
      clearImpersonationToken();
    }
    setState(null);
    window.location.href = '/admin/user-management';
  }

  return { state, checked, end };
}

function ImpersonationGate({ path }: { path: string }) {
  const { state, checked, end } = useImpersonation();
  if (!checked) return <div className="mx-auto max-w-xl p-8"><Loading label="Validating session…" rows={2} /></div>;
  return (
    <>
      {state?.active && <ImpersonationBanner name={state.name} email={state.email} onEnd={() => void end()} />}
      <Gate path={path} />
    </>
  );
}

export function CustomerPortal({ path }: { path: string }) {
  const params = new URLSearchParams(window.location.search);
  const hasImpersonate = !!params.get('impersonate');
  return (
    <NoticeProvider>
      {hasImpersonate ? <ImpersonationGate path={path} /> : <Gate path={path} />}
    </NoticeProvider>
  );
}
