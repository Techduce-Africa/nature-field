import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, ArrowRight, Bell, ClipboardList, LayoutDashboard, LifeBuoy, Minus, Package, Plus, Search, ShoppingCart, Store, User, Users, Wallet, X } from 'lucide-react';
import { useRouter } from '../../app/router';
import { BrandMark } from '../../components/BrandMark';
import { Button } from '../../components/ui';
import {
  consoleApi, errorText, formatDate, formatMoney, isStatus, newKey, type DistributorMe, type Me, type Order, type OrderStatus, type Quote, type WholesaleCatalogue, type WholesaleSku,
} from './api';
import { WorkspaceSwitcher } from './AdminConsole';
import { PortalShell } from './PortalShell';
import { ApplicationTrackerPanel, DistributorProfilePage, EarningsPage, ReferralsPage } from './DistributorAccount';
import { NotificationsPage, SupportPage } from './engagement';
import {
  Badge, Card, Confirm, Empty, ErrorPanel, inputClass, Loading, Metric, NoticeProvider, PageHeader, StatusBadge, Table, Tabs, td, TextArea, th, useLoad, useNotice,
} from './kit';

const signIn = '/distributor/auth';

const statusLabel: Record<OrderStatus, string> = { submitted: 'Awaiting review', approved: 'Approved', fulfilled: 'Fulfilled', rejected: 'Rejected', cancelled: 'Cancelled' };

function useCart() {
  const notice = useNotice();
  const [quote, setQuote] = useState<Quote | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const load = useLoad(() => consoleApi.cart(), [], signIn);
  useEffect(() => { if (load.data) setQuote(load.data); }, [load.data]);
  async function set(variantId: string, packs: number) {
    setPending(variantId);
    try { setQuote(await consoleApi.setCart(variantId, Math.max(0, Math.floor(packs)))); return true; }
    catch (failure) { notice('error', errorText(failure)); return false; } finally { setPending(null); }
  }
  return { quote, error: load.error, reload: load.reload, set, pending };
}
type Cart = ReturnType<typeof useCart>;

function PackStepper({ sku, packs, busy, onSet }: { sku: WholesaleSku; packs: number; busy: boolean; onSet: (packs: number) => void }) {
  const [text, setText] = useState(String(packs || ''));
  useEffect(() => setText(String(packs || '')), [packs]);
  const commit = (value: number) => { if (Number.isFinite(value) && value !== packs) onSet(value); };
  const limit = sku.availablePacks;
  return (
    <div className="flex items-center gap-1.5">
      <Button size="sm" variant="outline" aria-label={`Fewer packs of ${sku.sku}`} disabled={busy || packs <= 0} onClick={() => commit(packs <= sku.minPacks ? 0 : packs - 1)}><Minus aria-hidden className="size-3.5" /></Button>
      <input aria-label={`Packs of ${sku.sku}`} inputMode="numeric" className="w-16 rounded-md border border-[#C9CDBF] px-2 py-1.5 text-center text-sm tabular-nums" value={text} placeholder="0"
        onChange={e => setText(e.target.value.replace(/\D/g, ''))} onBlur={() => commit(Number(text || 0))} onKeyDown={e => { if (e.key === 'Enter') commit(Number(text || 0)); }} />
      <Button size="sm" variant={packs ? 'outline' : 'primary'} aria-label={`More packs of ${sku.sku}`} disabled={busy || packs >= limit} onClick={() => commit(packs ? packs + 1 : sku.minPacks)}>
        <Plus aria-hidden className="size-3.5" />{!packs && <span className="ml-1">Add {sku.minPacks > 1 ? `${sku.minPacks} packs` : 'pack'}</span>}</Button>
    </div>
  );
}

function Overview({ me: initial, cart }: { me: DistributorMe; cart: Cart }) {
  const { navigate } = useRouter();
  const orders = useLoad(() => consoleApi.myOrders(), [], signIn);
  const fresh = useLoad(() => consoleApi.distributorMe(), [], signIn);
  const me = fresh.data ?? initial;
  const sum = (s: OrderStatus[]) => s.reduce((n, k) => n + (me.orders[k]?.count ?? 0), 0);
  const value = (s: OrderStatus[]) => s.reduce((n, k) => n + (me.orders[k]?.valueMinor ?? 0), 0);
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Distributor centre" title={`Welcome, ${me.businessName}`} description={me.tier ? `Wholesale tier: ${me.tier.name}${me.tier.active ? '' : ' (inactive)'}` : 'No wholesale tier assigned yet.'}
        actions={<Button onClick={() => navigate('/distributor/wholesale')}><Store aria-hidden className="size-4" />Order wholesale</Button>} />
      <ApplicationTrackerPanel />
      {!me.tier && <div className="flex gap-3 rounded-2xl border border-[#EED29A] bg-[#FFF8E8] p-4 text-sm text-[#6A4305]"><AlertTriangle aria-hidden className="size-5 shrink-0" />
        Your account has not been assigned a wholesale tier yet. Contact your Nature Field account manager to start ordering.</div>}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Metric label="Awaiting review" value={sum(['submitted'])} hint={formatMoney(value(['submitted']))} icon={ClipboardList} tone="amber" />
        <Metric label="Approved" value={sum(['approved'])} hint={formatMoney(value(['approved']))} icon={Package} />
        <Metric label="Fulfilled" value={sum(['fulfilled'])} hint={formatMoney(value(['fulfilled']))} icon={Store} />
        <Metric label="In your cart" value={cart.quote ? `${cart.quote.totalPacks} packs` : '—'} hint={cart.quote ? formatMoney(cart.quote.subtotalMinor, cart.quote.currency) : undefined} icon={ShoppingCart} tone="grey" />
      </div>
      <Card title="Recent orders" actions={<Button size="sm" variant="ghost" onClick={() => navigate('/distributor/orders')}>All orders<ArrowRight aria-hidden className="size-4" /></Button>} padded={false}>
        {orders.error ? <div className="p-4"><ErrorPanel message={orders.error} retry={orders.reload} /></div> : !orders.data ? <div className="p-4"><Loading rows={3} /></div>
          : orders.data.orders.length ? <OrderTable orders={orders.data.orders.slice(0, 5)} /> : <div className="p-5"><Empty icon={ClipboardList} title="No orders yet" text="Orders you submit appear here with their review status." /></div>}
      </Card>
    </div>
  );
}

function Catalogue({ cart }: { cart: Cart }) {
  const { navigate } = useRouter();
  const { data, error, loading, reload } = useLoad(() => consoleApi.wholesaleCatalogue(), [], signIn);
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const inCart = useMemo(() => new Map(cart.quote?.lines.map(l => [l.variantId, l.packs]) ?? []), [cart.quote]);
  if (error) return <ErrorPanel message={error} retry={reload} />;
  if (loading && !data || !data) return <Loading rows={5} />;
  const categories = [...new Set(data.products.map(p => p.category).filter(Boolean))].sort();
  const query = q.trim().toLowerCase();
  const products = data.products.filter(p => (!category || p.category === category) && (!query || `${p.name} ${p.category} ${p.skus.map(s => s.sku).join(' ')}`.toLowerCase().includes(query)));
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Wholesale" title="Wholesale catalogue" description={data.tier ? `Pack prices for the ${data.tier.name} tier. Quantities are ordered in whole packs.` : undefined}
        actions={<Button variant="outline" onClick={() => navigate('/distributor/cart')}><ShoppingCart aria-hidden className="size-4" />Cart{cart.quote?.totalPacks ? ` (${cart.quote.totalPacks})` : ''}</Button>} />
      <CatalogueNotice data={data} />
      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-1"><span className="sr-only">Search products</span><Search aria-hidden className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8A9186]" />
          <input className={`${inputClass} pl-9`} placeholder="Search products or SKUs" value={q} onChange={e => setQ(e.target.value)} /></label>
        {categories.length > 1 && <select aria-label="Category" className={`${inputClass} sm:w-56`} value={category} onChange={e => setCategory(e.target.value)}>
          <option value="">All categories</option>{categories.map(c => <option key={c}>{c}</option>)}</select>}
      </div>
      {products.length ? <div className="grid gap-4 lg:grid-cols-2">{products.map(p => (
        <Card key={p.id} padded={false}>
          <div className="flex gap-4 p-4">
            {p.images[0] ? <img src={p.images[0].url} alt={p.images[0].alt} className="size-20 shrink-0 rounded-xl object-cover" /> : <div className="grid size-20 shrink-0 place-items-center rounded-xl bg-[#F1F2EC]"><Package aria-hidden className="size-6 text-[#A4AA9E]" /></div>}
            <div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-wide text-[#285B3B]">{p.category}</p><h2 className="font-semibold text-[#163823]">{p.name}</h2>
              <p className="line-clamp-2 text-sm text-[#5A6258]">{p.description}</p></div>
          </div>
          <ul className="divide-y divide-[#F0F1EC] border-t border-[#F0F1EC]">{p.skus.map(s => (
            <li key={s.variantId} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1 text-sm"><p className="font-semibold">{s.name} <span className="font-mono text-xs font-normal text-[#6F786D]">{s.sku}</span></p>
                <p className="text-xs text-[#5A6258]">{s.packSize} units per pack · min {s.minPacks} pack{s.minPacks === 1 ? '' : 's'} · {s.availablePacks > 0 ? `${s.availablePacks} packs available` : 'Out of stock'}</p></div>
              <p className="font-semibold tabular-nums">{formatMoney(s.packPriceMinor, data.currency)}<span className="block text-right text-[11px] font-normal text-[#6F786D]">per pack</span></p>
              {s.availablePacks > 0 || inCart.get(s.variantId) ? <PackStepper sku={s} packs={inCart.get(s.variantId) ?? 0} busy={cart.pending === s.variantId} onSet={n => void cart.set(s.variantId, n)} />
                : <Badge tone="red">Unavailable</Badge>}
            </li>))}</ul>
        </Card>))}</div>
        : <Empty icon={Store} title={data.products.length ? 'No products match' : 'No wholesale products available'} text={data.products.length ? undefined : 'Nature Field has not published wholesale offers for your tier yet.'} />}
    </div>
  );
}

function CatalogueNotice({ data }: { data: WholesaleCatalogue }) {
  if (!data.tier) return <div className="rounded-2xl border border-[#EED29A] bg-[#FFF8E8] p-4 text-sm text-[#6A4305]">Your account does not have a wholesale tier yet, so no prices are available.</div>;
  if (!data.enabled) return <div className="rounded-2xl border border-[#EED29A] bg-[#FFF8E8] p-4 text-sm text-[#6A4305]">Wholesale ordering is currently closed. You can prepare your cart, but orders cannot be submitted until ordering reopens.</div>;
  if (!data.tier.active) return <div className="rounded-2xl border border-[#EED29A] bg-[#FFF8E8] p-4 text-sm text-[#6A4305]">Your wholesale tier is inactive. Contact your account manager.</div>;
  return null;
}

function CartPage({ cart }: { cart: Cart }) {
  const { navigate } = useRouter();
  const notice = useNotice();
  const [note, setNote] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const key = useRef(newKey());
  const q = cart.quote;
  async function submit() {
    setBusy(true);
    try {
      const { order } = await consoleApi.submitOrder(note.trim(), key.current);
      key.current = newKey();
      cart.reload();
      notice('success', `Order ${order.reference} submitted for review.`);
      navigate(`/distributor/orders/${order.id}`);
    } catch (failure) {
      notice('error', errorText(failure));
      if (isStatus(failure, 409) || isStatus(failure, 422)) { key.current = newKey(); cart.reload(); }
    } finally { setBusy(false); setConfirm(false); }
  }
  if (cart.error) return <ErrorPanel message={cart.error} retry={cart.reload} />;
  if (!q) return <Loading rows={4} />;
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Wholesale" title="Bulk cart" description="Prices and availability are recalculated by Nature Field each time your cart changes and again when you submit."
        actions={<Button variant="outline" onClick={() => navigate('/distributor/wholesale')}><Plus aria-hidden className="size-4" />Add products</Button>} />
      {q.lines.length ? (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
          <Card padded={false}>
            <Table label="Cart lines">
              <thead><tr><th className={th}>Product</th><th className={th}>Packs</th><th className={`${th} text-right`}>Units</th><th className={`${th} text-right`}>Line total</th><th className={th}><span className="sr-only">Remove</span></th></tr></thead>
              <tbody>{q.lines.map(l => (
                <tr key={l.variantId}>
                  <td className={td}><p className="font-semibold">{l.productName}</p><p className="text-xs text-[#6F786D]">{l.variantName} · <span className="font-mono">{l.sku}</span>
                    {l.offer && ` · ${l.offer.packSize}/pack · ${formatMoney(l.offer.packPriceMinor, q.currency)} per pack`}</p>
                    {l.issues.map(i => <p key={i} role="alert" className="mt-1 flex items-center gap-1 text-xs text-[#A32A24]"><AlertTriangle aria-hidden className="size-3.5" />{i}</p>)}</td>
                  <td className={td}>{l.offer ? <PackStepper sku={{ variantId: l.variantId, sku: l.sku, name: l.variantName, packSize: l.offer.packSize, minPacks: l.offer.minPacks, packPriceMinor: l.offer.packPriceMinor, availablePacks: Math.max(l.packs, Math.floor(l.available / l.offer.packSize)) }}
                    packs={l.packs} busy={cart.pending === l.variantId} onSet={n => void cart.set(l.variantId, n)} /> : <span className="tabular-nums">{l.packs}</span>}</td>
                  <td className={`${td} text-right tabular-nums`}>{l.units}</td>
                  <td className={`${td} text-right font-semibold tabular-nums`}>{formatMoney(l.lineTotalMinor, q.currency)}</td>
                  <td className={`${td} text-right`}><Button size="sm" variant="ghost" aria-label={`Remove ${l.sku}`} disabled={cart.pending === l.variantId} onClick={() => void cart.set(l.variantId, 0)}><X aria-hidden className="size-4" /></Button></td>
                </tr>))}</tbody>
            </Table>
          </Card>
          <Card title="Order summary">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt>Packs</dt><dd className="tabular-nums">{q.totalPacks}</dd></div>
              <div className="flex justify-between"><dt>Units</dt><dd className="tabular-nums">{q.totalUnits}</dd></div>
              {q.minOrderMinor !== null && <div className="flex justify-between text-[#5A6258]"><dt>Minimum order</dt><dd className="tabular-nums">{formatMoney(q.minOrderMinor, q.currency)}</dd></div>}
              <div className="flex justify-between border-t border-[#E4E5DC] pt-2 text-base font-semibold"><dt>Subtotal</dt><dd className="tabular-nums">{formatMoney(q.subtotalMinor, q.currency)}</dd></div>
            </dl>
            <p className="mt-2 text-xs text-[#6F786D]">Delivery, taxes and payment terms are confirmed by Nature Field when your order is reviewed.</p>
            {q.issues.length > 0 && <ul className="mt-4 space-y-1 rounded-lg bg-[#FDF0EF] p-3 text-xs text-[#A32A24]" role="alert">{q.issues.map(i => <li key={i}>{i}</li>)}</ul>}
            <div className="mt-4"><TextArea label="Note for Nature Field (optional)" rows={3} maxLength={1000} value={note} onChange={e => setNote(e.target.value)} placeholder="Delivery instructions, purchase order number…" /></div>
            <Button className="mt-4 w-full" disabled={!q.canSubmit || !!cart.pending} onClick={() => setConfirm(true)}>Submit order for review</Button>
          </Card>
        </div>
      ) : <Empty icon={ShoppingCart} title="Your cart is empty" text="Add packs from the wholesale catalogue." action={<Button onClick={() => navigate('/distributor/wholesale')}>Browse wholesale catalogue</Button>} />}
      <Confirm open={confirm} title="Submit this order?" confirmLabel="Submit order" busy={busy} onClose={() => setConfirm(false)} onConfirm={() => void submit()}
        message={`${q.totalPacks} packs · ${formatMoney(q.subtotalMinor, q.currency)}. Stock is reserved for you once submitted. Nature Field will review and confirm.`} />
    </div>
  );
}

function OrderTable({ orders }: { orders: Order[] }) {
  const { navigate } = useRouter();
  return (
    <Table label="Orders">
      <thead><tr><th className={th}>Reference</th><th className={th}>Status</th><th className={`${th} text-right`}>Packs</th><th className={`${th} text-right`}>Value</th><th className={th}>Placed</th></tr></thead>
      <tbody>{orders.map(o => (
        <tr key={o.id} className="cursor-pointer hover:bg-[#FAFAF7]" onClick={() => navigate(`/distributor/orders/${o.id}`)}>
          <td className={td}><a href={`/distributor/orders/${o.id}`} onClick={e => e.preventDefault()} className="font-mono text-xs font-semibold text-[#285B3B] hover:underline">{o.reference}</a></td>
          <td className={td}><StatusBadge status={o.status} label={statusLabel[o.status]} /></td>
          <td className={`${td} text-right tabular-nums`}>{o.totalPacks}</td><td className={`${td} text-right tabular-nums`}>{formatMoney(o.subtotalMinor, o.currency)}</td>
          <td className={`${td} whitespace-nowrap text-xs`}>{formatDate(o.createdAt, true)}</td>
        </tr>))}</tbody>
    </Table>
  );
}

function Orders() {
  const { data, error, loading, reload } = useLoad(() => consoleApi.myOrders(), [], signIn);
  const [status, setStatus] = useState<'' | OrderStatus>('');
  const list = (data?.orders ?? []).filter(o => !status || o.status === status);
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Wholesale" title="Order history" description="Every wholesale order you have submitted, with its current review status." />
      <Card padded={false}>
        <div className="border-b border-[#EEEFE8] p-4"><Tabs label="Status" value={status} onChange={setStatus} items={[{ id: '', label: 'All' }, ...(Object.keys(statusLabel) as OrderStatus[]).map(s => ({ id: s, label: statusLabel[s] }))]} /></div>
        {error ? <div className="p-4"><ErrorPanel message={error} retry={reload} /></div> : loading && !data ? <div className="p-4"><Loading /></div>
          : list.length ? <OrderTable orders={list} /> : <div className="p-5"><Empty icon={ClipboardList} title={status ? 'No orders with this status' : 'No orders yet'} /></div>}
      </Card>
    </div>
  );
}

function OrderView({ id }: { id: string }) {
  const { navigate } = useRouter();
  const notice = useNotice();
  const { data, error, loading, reload } = useLoad(() => consoleApi.myOrder(id), [id], signIn);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  async function cancel() {
    setBusy(true);
    try { await consoleApi.cancelMyOrder(id); notice('success', 'Order cancelled. Reserved stock has been released.'); reload(); }
    catch (failure) { notice('error', errorText(failure)); } finally { setBusy(false); setConfirm(false); }
  }
  if (error) return <ErrorPanel message={error} retry={reload} />;
  if (loading || !data) return <Loading rows={4} />;
  const o = data.order;
  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" onClick={() => navigate('/distributor/orders')}>← Order history</Button>
      <PageHeader eyebrow="Wholesale order" title={o.reference} description={`Placed ${formatDate(o.createdAt, true)} · tier ${o.tierName}`}
        actions={o.status === 'submitted' && <Button variant="outline" onClick={() => setConfirm(true)}>Cancel order</Button>} />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card><p className="text-xs text-[#5A6258]">Status</p><div className="mt-1"><StatusBadge status={o.status} label={statusLabel[o.status]} /></div></Card>
        <Card><p className="text-xs text-[#5A6258]">Subtotal</p><p className="text-lg font-semibold tabular-nums">{formatMoney(o.subtotalMinor, o.currency)}</p></Card>
        <Card><p className="text-xs text-[#5A6258]">Packs</p><p className="text-lg font-semibold tabular-nums">{o.totalPacks}</p></Card>
        <Card><p className="text-xs text-[#5A6258]">Units</p><p className="text-lg font-semibold tabular-nums">{o.totalUnits}</p></Card>
      </div>
      {o.staffNote && <div className={`rounded-2xl border p-4 text-sm ${o.status === 'rejected' ? 'border-[#E8B4B0] bg-[#FDF0EF] text-[#7A1F1A]' : 'border-[#BFD8B5] bg-[#F1F7EE] text-[#1D472D]'}`}><strong>Nature Field:</strong> {o.staffNote}</div>}
      <Card title="Items" padded={false}>
        <Table label="Order items">
          <thead><tr><th className={th}>Product</th><th className={`${th} text-right`}>Packs</th><th className={`${th} text-right`}>Units</th><th className={`${th} text-right`}>Pack price</th><th className={`${th} text-right`}>Total</th></tr></thead>
          <tbody>{o.lines.map(l => <tr key={l.id}><td className={td}><p className="font-semibold">{l.productName}</p><p className="text-xs text-[#6F786D]">{l.variantName} · <span className="font-mono">{l.sku}</span> · {l.packSize}/pack</p></td>
            <td className={`${td} text-right tabular-nums`}>{l.packs}</td><td className={`${td} text-right tabular-nums`}>{l.units}</td>
            <td className={`${td} text-right tabular-nums`}>{formatMoney(l.packPriceMinor, o.currency)}</td><td className={`${td} text-right font-semibold tabular-nums`}>{formatMoney(l.lineTotalMinor, o.currency)}</td></tr>)}</tbody>
        </Table>
      </Card>
      {o.note && <Card title="Your note"><p className="text-sm">{o.note}</p></Card>}
      <Confirm open={confirm} danger title={`Cancel ${o.reference}?`} confirmLabel="Cancel order" busy={busy} onClose={() => setConfirm(false)} onConfirm={() => void cancel()}
        message="The order is withdrawn and the reserved stock is released. This cannot be undone." />
    </div>
  );
}

const nav = [
  { path: '/distributor', label: 'Overview', icon: LayoutDashboard },
  { path: '/distributor/wholesale', label: 'Wholesale catalogue', icon: Store },
  { path: '/distributor/cart', label: 'Bulk cart', icon: ShoppingCart },
  { path: '/distributor/orders', label: 'Orders', icon: ClipboardList },
  { path: '/distributor/earnings', label: 'Earnings & transactions', icon: Wallet },
  { path: '/distributor/referrals', label: 'Referrals', icon: Users },
  { path: '/distributor/notifications', label: 'Notifications', icon: Bell },
  { path: '/distributor/support', label: 'Support', icon: LifeBuoy },
  { path: '/distributor/profile', label: 'Profile', icon: User },
];

function Centre({ path, me, account }: { path: string; me: Me; account: DistributorMe }) {
  const { navigate } = useRouter();
  const notice = useNotice();
  const cart = useCart();
  const orders = useLoad(() => consoleApi.myOrders(), [path], signIn);
  const section = path.startsWith('/distributor/orders') ? '/distributor/orders' : path.startsWith('/distributor/cashback') ? '/distributor/earnings' : path;
  const orderId = path.match(/^\/distributor\/orders\/([0-9a-f-]{36})$/)?.[1];
  return (
    <PortalShell me={me} workspace="distributor" name={account.businessName} signIn={signIn} path={section}
      nav={nav.map((item, i) => ({ ...item, group: i < 4 ? 'Wholesale' : i < 6 ? 'Business' : 'Your account', count: item.path === '/distributor/cart' ? cart.quote?.totalPacks : undefined }))}>
        {orderId ? <OrderView id={orderId} /> : path === '/distributor/wholesale' ? <Catalogue cart={cart} /> : path === '/distributor/cart' ? <CartPage cart={cart} />
          : path === '/distributor/orders' ? <Orders />
          : section === '/distributor/earnings' ? <EarningsPage />
          : path === '/distributor/referrals' ? <ReferralsPage />
          : path === '/distributor/notifications' ? <NotificationsPage signIn={signIn} />
          : path === '/distributor/support' ? <SupportPage portal="distributor" signIn={signIn} orderRefs={orders.data?.orders.map(o => o.reference) ?? []} />
          : path === '/distributor/profile' ? <DistributorProfilePage />
          : <Overview me={account} cart={cart} />}
    </PortalShell>
  );
}

function Gate({ path }: { path: string }) {
  const { navigate } = useRouter();
  const { data, error, loading, reload } = useLoad(() => Promise.all([consoleApi.me(), consoleApi.distributorMe().catch(failure => { if (isStatus(failure, 403)) return null; throw failure; })]), [], signIn);
  useEffect(() => {
    if (data && !data[1]) navigate(data[0].workspaces.find(w => w.id !== 'distributor')?.path ?? `${signIn}?reason=forbidden`, true);
  }, [data, navigate]);
  if (error) return <div className="mx-auto max-w-xl p-8"><ErrorPanel message={error} retry={reload} /></div>;
  if (loading || !data || !data[1]) return <div className="mx-auto max-w-xl p-8"><Loading label="Opening distributor centre…" rows={3} /></div>;
  return <Centre path={path} me={data[0]} account={data[1]} />;
}

export function DistributorCentre({ path }: { path: string }) {
  return <NoticeProvider><Gate path={path} /></NoticeProvider>;
}
