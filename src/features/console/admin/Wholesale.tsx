import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ClipboardList, KeyRound, Plus, Search, Store, Users } from 'lucide-react';
import { useRouter } from '../../../app/router';
import { Button } from '../../../components/ui';
import {
  consoleApi, errorText, formatDate, formatMoney, fromMinor, toMinor, type Distributor, type Offer, type Order, type OrderStatus, type Tier, type WholesaleAdmin,
} from '../api';
import { ManageButton, useConsole } from '../AdminConsole';
import {
  Badge, Card, Confirm, Drawer, Empty, ErrorPanel, inputClass, Loading, Modal, PageHeader, Pager, Select, SortHeader, StatusBadge, Table, Tabs, td,
  TextArea, TextInput, th, Toggle, useDebounced, useLoad, useNotice, usePaged, useSorted,
} from '../kit';

function generatePassword() {
  const bytes = new Uint8Array(18);
  crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes)).replace(/[+/=]/g, '').slice(0, 24);
}

function NewDistributor({ tiers, onClose, onSaved }: { tiers: Tier[]; onClose: () => void; onSaved: () => void }) {
  const notice = useNotice();
  const [form, setForm] = useState({ email: '', businessName: '', initialPassword: generatePassword(), tierId: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function save() {
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) return setError('Enter a valid email address.');
    if (form.businessName.trim().length < 2) return setError('Enter the business name.');
    if (form.initialPassword.length < 20) return setError('The initial password must be at least 20 characters.');
    setBusy(true); setError('');
    try {
      await consoleApi.createDistributor({ ...form, email: form.email.trim(), businessName: form.businessName.trim(), tierId: form.tierId || null });
      notice('success', 'Distributor account created. Share the initial password through a secure channel.');
      onSaved();
    } catch (failure) { setError(errorText(failure)); } finally { setBusy(false); }
  }
  return (
    <Drawer open title="Add distributor" description="Creates the sign-in account and distributor access." onClose={onClose}
      footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button loading={busy} onClick={() => void save()}>Create distributor</Button></>}>
      <div className="space-y-4">
        <TextInput label="Business name" value={form.businessName} onChange={e => setForm({ ...form, businessName: e.target.value })} />
        <TextInput label="Sign-in email" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
        <div>
          <TextInput label="Initial password" value={form.initialPassword} onChange={e => setForm({ ...form, initialPassword: e.target.value })}
            hint="Generated securely. Copy it now and share it privately — it will not be shown again." />
          <Button size="sm" variant="ghost" className="mt-1" onClick={() => setForm({ ...form, initialPassword: generatePassword() })}><KeyRound aria-hidden className="size-3.5" />Generate another</Button>
        </div>
        <Select label="Wholesale tier" value={form.tierId} onChange={e => setForm({ ...form, tierId: e.target.value })} hint="Distributors without a tier can sign in but cannot order wholesale.">
          <option value="">No tier yet</option>{tiers.map(t => <option key={t.id} value={t.id}>{t.name}{t.active ? '' : ' (inactive)'}</option>)}</Select>
        {error && <p role="alert" className="rounded-lg bg-[#FDF0EF] p-3 text-sm text-[#A32A24]">{error}</p>}
      </div>
    </Drawer>
  );
}

export function DistributorsPage() {
  const notice = useNotice();
  const { canManage } = useConsole();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<'' | 'active' | 'suspended'>('');
  const [stateFilter, setStateFilter] = useState('');
  const [dormantOnly, setDormantOnly] = useState(false);
  const [creating, setCreating] = useState(false);
  const [suspend, setSuspend] = useState<Distributor | null>(null);
  const [busy, setBusy] = useState(false);
  const { data, error, loading, reload } = useLoad(() => Promise.all([consoleApi.distributors(), consoleApi.wholesale()]), []);
  const dormantCutoff = Date.now() - 60 * 86400000;
  const query = q.trim().toLowerCase();
  const list = useMemo(() => (data?.[0].distributors ?? []).filter(d =>
    (!status || d.status === status) &&
    (!stateFilter || d.state.toLowerCase() === stateFilter.toLowerCase()) &&
    (!dormantOnly || (d.status === 'active' && (!d.lastOrderAt || Date.parse(d.lastOrderAt) < dormantCutoff))) &&
    (!query || d.businessName.toLowerCase().includes(query) || d.email.toLowerCase().includes(query))),
    [data, status, stateFilter, dormantOnly, query, dormantCutoff]);
  const { sorted, sort, onSort } = useSorted(list, 'name' as 'name' | 'orders' | 'value' | 'joined' | 'lastOrder',
    (d, k) => k === 'name' ? d.businessName : k === 'orders' ? d.orderCount : k === 'value' ? d.orderValueMinor : k === 'lastOrder' ? (d.lastOrderAt ? Date.parse(d.lastOrderAt) : 0) : Date.parse(d.createdAt));
  const paged = usePaged(sorted, 20);
  const tiers = data?.[1].tiers ?? [];
  const states = data?.[0].states ?? [];
  async function update(d: Distributor, patch: Parameters<typeof consoleApi.updateDistributor>[1], message: string) {
    setBusy(true);
    try { await consoleApi.updateDistributor(d.id, patch); notice('success', message); reload(); }
    catch (failure) { notice('error', errorText(failure)); } finally { setBusy(false); setSuspend(null); }
  }
  const dormantCount = (data?.[0].distributors ?? []).filter(d => d.status === 'active' && (!d.lastOrderAt || Date.parse(d.lastOrderAt) < dormantCutoff)).length;
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Commerce" title="Distributors" description="Distributor accounts, wholesale tier assignment and access status."
        actions={<ManageButton onClick={() => setCreating(true)}><Plus aria-hidden className="size-4" />Add distributor</ManageButton>} />
      {dormantCount > 0 && !dormantOnly && (
        <button type="button" onClick={() => { setDormantOnly(true); setStatus(''); }}
          className="flex w-full items-center gap-3 rounded-2xl border border-[#EED29A] bg-[#FFF8E8] p-4 text-left text-sm text-[#6A4305] hover:bg-[#FFF3D0] transition-colors">
          <AlertTriangle aria-hidden className="size-5 shrink-0 text-[#D49A23]" />
          <span><strong>{dormantCount} distributor{dormantCount === 1 ? '' : 's'}</strong> {dormantCount === 1 ? 'has' : 'have'} not placed an order in 60 days. Click to view them.</span>
        </button>
      )}
      <Card padded={false}>
        <div className="flex flex-col gap-3 border-b border-[#EEEFE8] p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <label className="relative flex-1"><span className="sr-only">Search distributors</span><Search aria-hidden className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8A9186]" />
              <input className={`${inputClass} pl-9`} placeholder="Search by business or email" value={q} onChange={e => setQ(e.target.value)} /></label>
            {states.length > 0 && <select aria-label="Filter by state" className={`${inputClass} sm:w-44`} value={stateFilter} onChange={e => setStateFilter(e.target.value)}>
              <option value="">All states</option>{states.map(s => <option key={s} value={s}>{s}</option>)}</select>}
            <Tabs label="Status" value={status} onChange={v => { setStatus(v); if (v) setDormantOnly(false); }} items={[{ id: '', label: 'All' }, { id: 'active', label: 'Active' }, { id: 'suspended', label: 'Suspended' }]} />
          </div>
          {dormantOnly && <div className="flex items-center gap-2 rounded-lg bg-[#FFF8E8] px-3 py-2 text-xs text-[#6A4305]">
            <AlertTriangle aria-hidden className="size-3.5" />Showing dormant distributors only (no order in 60+ days)
            <button type="button" className="ml-auto underline" onClick={() => setDormantOnly(false)}>Clear filter</button>
          </div>}
        </div>
        {error ? <div className="p-4"><ErrorPanel message={error} retry={reload} /></div> : loading && !data ? <div className="p-4"><Loading /></div> : sorted.length ? <>
          <Table label="Distributors">
            <thead><tr><SortHeader label="Distributor" sortKey="name" sort={sort} onSort={onSort} /><th className={th}>State</th><th className={th}>Tier</th><th className={th}>Status</th>
              <SortHeader label="Orders" sortKey="orders" sort={sort} onSort={onSort} align="right" /><SortHeader label="Value" sortKey="value" sort={sort} onSort={onSort} align="right" />
              <SortHeader label="Last order" sortKey="lastOrder" sort={sort} onSort={onSort} /><th className={`${th} text-right`}>Access</th></tr></thead>
            <tbody>{paged.slice.map(d => {
              const isDormant = d.status === 'active' && (!d.lastOrderAt || Date.parse(d.lastOrderAt) < dormantCutoff);
              return (
                <tr key={d.id} className={isDormant ? 'bg-[#FFFBF0]' : ''}>
                  <td className={td}><p className="font-semibold">{d.businessName}</p><p className="text-xs text-[#6F786D]">{d.email}</p></td>
                  <td className={td}><span className="text-xs text-[#5A6258]">{d.state || '—'}</span></td>
                  <td className={td}>{canManage ? <select aria-label={`Tier for ${d.businessName}`} disabled={busy} className="rounded-md border border-[#C9CDBF] bg-white px-2 py-1 text-xs"
                    value={d.tier?.id ?? ''} onChange={e => void update(d, { tierId: e.target.value || null }, `Tier updated for ${d.businessName}.`)}>
                    <option value="">No tier</option>{tiers.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select> : d.tier?.name ?? '—'}</td>
                  <td className={td}><StatusBadge status={d.status} /></td>
                  <td className={`${td} text-right tabular-nums`}>{d.orderCount}</td><td className={`${td} text-right tabular-nums`}>{formatMoney(d.orderValueMinor)}</td>
                  <td className={td}>{d.lastOrderAt ? <span className="text-xs text-[#5A6258]">{formatDate(d.lastOrderAt)}</span> : <span className="text-xs text-[#B7791F]">Never ordered</span>}</td>
                  <td className={`${td} text-right`}>{canManage && (d.status === 'active'
                    ? <Button size="sm" variant="outline" onClick={() => setSuspend(d)}>Suspend</Button>
                    : <Button size="sm" variant="outline" loading={busy} onClick={() => void update(d, { status: 'active' }, `${d.businessName} reactivated.`)}>Reactivate</Button>)}</td>
                </tr>);
            })}</tbody>
          </Table><Pager {...paged} /></> : <div className="p-5"><Empty icon={Users} title={q || status || stateFilter || dormantOnly ? 'No distributors match these filters' : 'No distributors yet'} text="Add a distributor to give them access to the distributor centre." /></div>}
      </Card>
      {creating && <NewDistributor tiers={tiers} onClose={() => setCreating(false)} onSaved={() => { setCreating(false); reload(); }} />}
      <Confirm open={!!suspend} danger title={`Suspend ${suspend?.businessName}?`} confirmLabel="Suspend access" busy={busy} onClose={() => setSuspend(null)}
        onConfirm={() => suspend && void update(suspend, { status: 'suspended' }, `${suspend.businessName} suspended and signed out.`)}
        message="They will be signed out immediately and cannot sign in or place orders until reactivated. Existing orders are kept." />
    </div>
  );
}

interface OfferDraft { enabled: boolean; packSize: string; minPacks: string; packPrice: string; active: boolean }

function TierEditor({ tier, variants, onClose, onSaved }: { tier: Tier; variants: WholesaleAdmin['variants']; onClose: () => void; onSaved: () => void }) {
  const notice = useNotice();
  const { canManage } = useConsole();
  const [fields, setFields] = useState({ name: tier.name, description: tier.description, active: tier.active });
  const [offers, setOffers] = useState<Record<string, OfferDraft>>(() => Object.fromEntries(variants.map(v => {
    const o = tier.offers.find(x => x.variantId === v.id);
    return [v.id, o ? { enabled: true, packSize: String(o.packSize), minPacks: String(o.minPacks), packPrice: fromMinor(o.packPriceMinor), active: o.active }
      : { enabled: false, packSize: '', minPacks: '', packPrice: '', active: true }];
  })));
  const [q, setQ] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const shown = variants.filter(v => !q || `${v.sku} ${v.product.name} ${v.name}`.toLowerCase().includes(q.toLowerCase()));
  async function save() {
    const next: Record<string, string> = {};
    const list: Offer[] = [];
    for (const v of variants) {
      const o = offers[v.id];
      if (!o.enabled) continue;
      const packSize = Number(o.packSize), minPacks = Number(o.minPacks), price = toMinor(o.packPrice);
      if (!Number.isInteger(packSize) || packSize < 1) next[v.id] = 'Units per pack must be a whole number ≥ 1.';
      else if (!Number.isInteger(minPacks) || minPacks < 1) next[v.id] = 'Minimum packs must be a whole number ≥ 1.';
      else if (price === null || Number.isNaN(price) || price <= 0) next[v.id] = 'Enter the approved pack price.';
      else list.push({ variantId: v.id, packSize, minPacks, packPriceMinor: price, active: o.active });
    }
    if (fields.name.trim().length < 2) next.name = 'Enter a tier name.';
    setErrors(next);
    if (Object.keys(next).length) { notice('error', 'Check the highlighted SKUs.'); return; }
    setBusy(true);
    try { await consoleApi.saveTier(tier.id, { ...fields, name: fields.name.trim(), description: fields.description.trim(), offers: list }); notice('success', `${fields.name} saved (version ${tier.version + 1}).`); onSaved(); }
    catch (failure) { notice('error', errorText(failure)); } finally { setBusy(false); }
  }
  const enabledCount = Object.values(offers).filter(o => o.enabled).length;
  return (
    <Drawer open wide title={`Tier: ${tier.name}`} description={`Version ${tier.version} · ${tier._count.distributors} distributor(s) · ${enabledCount} SKU offer(s)`} onClose={onClose}
      footer={<><Button variant="outline" onClick={onClose}>Cancel</Button>{canManage && <Button loading={busy} onClick={() => void save()}>Save tier</Button>}</>}>
      <fieldset disabled={!canManage} className="space-y-5">
        <Card title="Tier details">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput label="Tier name" value={fields.name} error={errors.name} onChange={e => setFields({ ...fields, name: e.target.value })} />
            <div className="flex items-end pb-2"><Toggle label="Tier active" checked={fields.active} onChange={active => setFields({ ...fields, active })} description="Inactive tiers cannot order." /></div>
            <div className="sm:col-span-2"><TextArea label="Eligibility notes" rows={2} value={fields.description} onChange={e => setFields({ ...fields, description: e.target.value })}
              hint="Record the approved eligibility criteria for this tier." /></div>
          </div>
        </Card>
        <Card title="SKU offers" description="Enter only commercially approved values. SKUs without an offer are not orderable for this tier.">
          <input className={`${inputClass} mb-3`} placeholder="Filter SKUs" aria-label="Filter SKUs" value={q} onChange={e => setQ(e.target.value)} />
          {shown.length ? <div className="space-y-2">{shown.map(v => {
            const o = offers[v.id];
            const set = (patch: Partial<OfferDraft>) => setOffers(all => ({ ...all, [v.id]: { ...all[v.id], ...patch } }));
            return (
              <div key={v.id} className={`rounded-xl border p-3 ${o.enabled ? 'border-[#BFD8B5] bg-white' : 'border-[#E4E5DC] bg-[#FBFBF8]'}`}>
                <label className="flex items-center gap-3 text-sm"><input type="checkbox" className="size-4 accent-[#285B3B]" checked={o.enabled} onChange={e => set({ enabled: e.target.checked })} />
                  <span className="font-mono text-xs">{v.sku}</span><span className="font-semibold">{v.product.name}</span><span className="text-[#6F786D]">{v.name}</span>
                  {(!v.active || v.product.status !== 'active') && <Badge tone="amber">Not active in catalogue</Badge>}</label>
                {o.enabled && <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_1fr_auto]">
                  <TextInput label="Units per pack" inputMode="numeric" value={o.packSize} onChange={e => set({ packSize: e.target.value })} />
                  <TextInput label="Minimum packs" inputMode="numeric" value={o.minPacks} onChange={e => set({ minPacks: e.target.value })} />
                  <TextInput label="Price per pack (₦)" inputMode="decimal" value={o.packPrice} onChange={e => set({ packPrice: e.target.value })} />
                  <label className="flex items-end gap-2 pb-3 text-xs font-semibold"><input type="checkbox" className="size-4 accent-[#285B3B]" checked={o.active} onChange={e => set({ active: e.target.checked })} />Offer active</label>
                </div>}
                {errors[v.id] && <p role="alert" className="mt-2 text-xs text-[#A32A24]">{errors[v.id]}</p>}
              </div>);
          })}</div> : <Empty title="No SKUs" text="Create products and SKUs first." />}
        </Card>
      </fieldset>
    </Drawer>
  );
}

export function WholesaleRulesPage() {
  const notice = useNotice();
  const { canManage } = useConsole();
  const { data, error, loading, reload } = useLoad(() => consoleApi.wholesale(), []);
  const [settings, setSettings] = useState<{ enabled: boolean; minOrder: string } | null>(null);
  const [newTier, setNewTier] = useState<{ name: string; description: string } | null>(null);
  const [editing, setEditing] = useState<Tier | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (data) setSettings({ enabled: data.settings.enabled, minOrder: fromMinor(data.settings.minOrderMinor) }); }, [data]);
  async function saveSettings() {
    if (!settings) return;
    const minOrderMinor = toMinor(settings.minOrder);
    if (Number.isNaN(minOrderMinor)) { notice('error', 'Enter a valid minimum order value or leave it blank.'); return; }
    setBusy(true);
    try { await consoleApi.saveWholesaleSettings({ enabled: settings.enabled, minOrderMinor }); notice('success', 'Wholesale settings saved.'); reload(); }
    catch (failure) { notice('error', errorText(failure)); } finally { setBusy(false); }
  }
  async function createTier() {
    if (!newTier || newTier.name.trim().length < 2) { notice('error', 'Enter a tier name.'); return; }
    setBusy(true);
    try { const { tier } = await consoleApi.createTier({ name: newTier.name.trim(), description: newTier.description.trim(), active: true }); setNewTier(null); reload(); setEditing({ ...tier, offers: [], _count: { distributors: 0 } }); }
    catch (failure) { notice('error', errorText(failure)); } finally { setBusy(false); }
  }
  if (error) return <ErrorPanel message={error} retry={reload} />;
  if (loading && !data || !data || !settings) return <Loading rows={5} />;
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Commerce" title="Wholesale rules" description="Tiers, pack sizes, minimum quantities and pack prices used by the server to price and validate every bulk order."
        actions={<ManageButton onClick={() => setNewTier({ name: '', description: '' })}><Plus aria-hidden className="size-4" />New tier</ManageButton>} />
      {data.outstanding.length > 0 && (
        <div className="rounded-2xl border border-[#EED29A] bg-[#FFF8E8] p-4 text-sm text-[#6A4305]">
          <p className="flex items-center gap-2 font-semibold"><AlertTriangle aria-hidden className="size-4" />Business input required</p>
          <ul className="mt-2 list-disc space-y-1 pl-6">{data.outstanding.map(o => <li key={o}>{o}</li>)}</ul>
          <p className="mt-2 text-xs">Nature Field has not supplied approved wholesale values. No defaults are assumed — enter only signed-off commercial terms.</p>
        </div>)}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Ordering settings" description={`Version ${data.settings.version} · updated ${formatDate(data.settings.updatedAt, true)}`}>
          <fieldset disabled={!canManage} className="space-y-4">
            <Toggle label="Wholesale ordering enabled" checked={settings.enabled} onChange={enabled => setSettings({ ...settings, enabled })} description="When off, distributors can browse but cannot submit orders." />
            <TextInput label="Minimum order value (₦)" inputMode="decimal" placeholder="Not enforced" value={settings.minOrder} onChange={e => setSettings({ ...settings, minOrder: e.target.value })}
              hint="Leave blank until a minimum is approved." />
            {canManage && <Button loading={busy} onClick={() => void saveSettings()}>Save settings</Button>}
          </fieldset>
        </Card>
        <Card title="Tiers" description="Assign tiers to distributors from the Distributors page." className="lg:col-span-2" padded={false}>
          {data.tiers.length ? <ul className="divide-y divide-[#F0F1EC]">{data.tiers.map(t => (
            <li key={t.id}><button type="button" onClick={() => setEditing(t)} className="flex w-full flex-wrap items-center gap-3 px-5 py-4 text-left hover:bg-[#FAFAF7]">
              <span className="min-w-0 flex-1"><span className="block font-semibold">{t.name}</span><span className="block truncate text-xs text-[#6F786D]">{t.description || 'No eligibility notes'}</span></span>
              <Badge tone={t.offers.length ? 'green' : 'amber'}>{t.offers.length} SKU offer{t.offers.length === 1 ? '' : 's'}</Badge>
              <Badge>{t._count.distributors} distributor{t._count.distributors === 1 ? '' : 's'}</Badge>
              <StatusBadge status={t.active ? 'active' : 'inactive'} label={t.active ? 'Active' : 'Inactive'} /><span className="text-xs text-[#8A9186]">v{t.version}</span>
            </button></li>))}</ul> : <div className="p-5"><Empty icon={Store} title="No tiers yet" text="Create a tier for each approved distributor pricing level." /></div>}
        </Card>
      </div>
      <Modal open={!!newTier} title="New wholesale tier" onClose={() => setNewTier(null)} footer={<><Button variant="outline" onClick={() => setNewTier(null)}>Cancel</Button><Button loading={busy} onClick={() => void createTier()}>Create and add offers</Button></>}>
        {newTier && <div className="space-y-4"><TextInput label="Tier name" value={newTier.name} onChange={e => setNewTier({ ...newTier, name: e.target.value })} />
          <TextArea label="Eligibility notes" rows={2} value={newTier.description} onChange={e => setNewTier({ ...newTier, description: e.target.value })} /></div>}
      </Modal>
      {editing && <TierEditor key={editing.id} tier={editing} variants={data.variants} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
    </div>
  );
}

const nextActions: Record<OrderStatus, { to: 'approved' | 'fulfilled' | 'rejected' | 'cancelled'; label: string; variant: 'primary' | 'outline' | 'danger' }[]> = {
  submitted: [{ to: 'approved', label: 'Approve', variant: 'primary' }, { to: 'rejected', label: 'Reject', variant: 'danger' }, { to: 'cancelled', label: 'Cancel', variant: 'outline' }],
  approved: [{ to: 'fulfilled', label: 'Mark fulfilled', variant: 'primary' }, { to: 'cancelled', label: 'Cancel', variant: 'outline' }],
  fulfilled: [], rejected: [], cancelled: [],
};
const effect: Record<string, string> = { approved: 'Stock stays reserved until fulfilment.', fulfilled: 'Reserved stock is consumed from on-hand inventory.',
  rejected: 'Reserved stock is released. The distributor sees your reason.', cancelled: 'Reserved stock is released.' };

function OrderDetailDrawer({ id, onClose, onChanged }: { id: string; onClose: () => void; onChanged: () => void }) {
  const notice = useNotice();
  const { canManage } = useConsole();
  const { data, error, loading, reload } = useLoad(() => consoleApi.order(id), [id]);
  const [action, setAction] = useState<(typeof nextActions)['submitted'][number] | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  async function run() {
    if (!action) return;
    if (action.to === 'rejected' && !note.trim()) { notice('error', 'Give the distributor a reason.'); return; }
    setBusy(true);
    try { await consoleApi.transitionOrder(id, action.to, note.trim()); notice('success', `Order ${action.to}.`); setAction(null); setNote(''); reload(); onChanged(); }
    catch (failure) { notice('error', errorText(failure)); } finally { setBusy(false); }
  }
  const o = data?.order;
  return (
    <Drawer open wide title={o ? o.reference : 'Order'} description={o ? `${o.distributor?.businessName} · ${o.distributor?.user.email}` : undefined} onClose={onClose}
      footer={o && canManage && nextActions[o.status].map(a => <Button key={a.to} variant={a.variant} onClick={() => { setAction(a); setNote(''); }}>{a.label}</Button>)}>
      {error ? <ErrorPanel message={error} retry={reload} /> : loading || !o ? <Loading /> : (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Card><p className="text-xs text-[#5A6258]">Status</p><div className="mt-1"><StatusBadge status={o.status} /></div></Card>
            <Card><p className="text-xs text-[#5A6258]">Subtotal</p><p className="font-semibold tabular-nums">{formatMoney(o.subtotalMinor, o.currency)}</p></Card>
            <Card><p className="text-xs text-[#5A6258]">Packs / units</p><p className="font-semibold tabular-nums">{o.totalPacks} / {o.totalUnits}</p></Card>
            <Card><p className="text-xs text-[#5A6258]">Placed</p><p className="text-sm font-semibold">{formatDate(o.createdAt, true)}</p></Card>
          </div>
          <Card title="Order lines" description={`Priced on tier “${o.tierName}” (tier v${o.tierVersion}, settings v${o.settingsVersion}). Prices are fixed at submission.`} padded={false}>
            <Table label="Order lines">
              <thead><tr><th className={th}>SKU</th><th className={th}>Product</th><th className={`${th} text-right`}>Packs</th><th className={`${th} text-right`}>Units</th><th className={`${th} text-right`}>Pack price</th><th className={`${th} text-right`}>Line total</th></tr></thead>
              <tbody>{o.lines.map(l => <tr key={l.id}><td className={`${td} font-mono text-xs`}>{l.sku}</td><td className={td}>{l.productName}<p className="text-xs text-[#6F786D]">{l.variantName} · {l.packSize} per pack</p></td>
                <td className={`${td} text-right tabular-nums`}>{l.packs}</td><td className={`${td} text-right tabular-nums`}>{l.units}</td>
                <td className={`${td} text-right tabular-nums`}>{formatMoney(l.packPriceMinor, o.currency)}</td><td className={`${td} text-right font-semibold tabular-nums`}>{formatMoney(l.lineTotalMinor, o.currency)}</td></tr>)}</tbody>
            </Table>
          </Card>
          {(o.note || o.staffNote) && <Card title="Notes">{o.note && <p className="text-sm"><strong>Distributor:</strong> {o.note}</p>}{o.staffNote && <p className="mt-2 text-sm"><strong>Nature Field:</strong> {o.staffNote}</p>}</Card>}
          <Card title="Stock movements for this order">
            {data.movements.length ? <ul className="space-y-1.5 text-sm">{data.movements.map(m => <li key={m.id} className="flex justify-between gap-3">
              <span>{m.reason}</span><span className="tabular-nums text-[#5A6258]">{m.quantity > 0 ? '+' : ''}{m.quantity} · {formatDate(m.createdAt, true)}</span></li>)}</ul> : <p className="text-sm text-[#5A6258]">No movements recorded.</p>}
          </Card>
        </div>
      )}
      <Confirm open={!!action} title={`${action?.label} ${o?.reference}?`} confirmLabel={action?.label ?? ''} danger={action?.variant === 'danger'} busy={busy}
        onClose={() => setAction(null)} onConfirm={() => void run()} message={action ? effect[action.to] : ''}>
        <TextArea label={action?.to === 'rejected' ? 'Reason for the distributor (required)' : 'Note to distributor (optional)'} rows={3} value={note} onChange={e => setNote(e.target.value)} />
      </Confirm>
    </Drawer>
  );
}

export function OrdersPage() {
  const { search, navigate, pathname } = useRouter();
  const [status, setStatus] = useState<'' | OrderStatus>('');
  const [q, setQ] = useState('');
  const query = useDebounced(q.trim());
  const { data, error, loading, reload } = useLoad(() => consoleApi.orders({ q: query, status }), [query, status]);
  const openId = new URLSearchParams(search).get('order');
  const { sorted, sort, onSort } = useSorted(data?.orders ?? [], 'placed' as 'placed' | 'value' | 'distributor',
    (o: Order, k) => k === 'placed' ? Date.parse(o.createdAt) : k === 'value' ? o.subtotalMinor : o.distributor?.businessName ?? '', -1);
  const paged = usePaged(sorted, 20);
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Commerce" title="Wholesale orders" description="Review, approve and fulfil bulk orders submitted by distributors." />
      <Card padded={false}>
        <div className="flex flex-col gap-3 border-b border-[#EEEFE8] p-4 lg:flex-row lg:items-center">
          <label className="relative flex-1"><span className="sr-only">Search orders</span><Search aria-hidden className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8A9186]" />
            <input className={`${inputClass} pl-9`} placeholder="Search by reference or distributor" value={q} onChange={e => setQ(e.target.value)} /></label>
          <Tabs label="Status" value={status} onChange={setStatus} items={[{ id: '', label: 'All' }, { id: 'submitted', label: 'Awaiting review' }, { id: 'approved', label: 'Approved' },
            { id: 'fulfilled', label: 'Fulfilled' }, { id: 'rejected', label: 'Rejected' }, { id: 'cancelled', label: 'Cancelled' }]} />
        </div>
        {error ? <div className="p-4"><ErrorPanel message={error} retry={reload} /></div> : loading && !data ? <div className="p-4"><Loading /></div> : sorted.length ? <>
          <Table label="Wholesale orders">
            <thead><tr><th className={th}>Reference</th><SortHeader label="Distributor" sortKey="distributor" sort={sort} onSort={onSort} /><th className={th}>Status</th>
              <th className={`${th} text-right`}>Packs</th><SortHeader label="Value" sortKey="value" sort={sort} onSort={onSort} align="right" /><SortHeader label="Placed" sortKey="placed" sort={sort} onSort={onSort} /></tr></thead>
            <tbody>{paged.slice.map(o => (
              <tr key={o.id} className="cursor-pointer hover:bg-[#FAFAF7]" onClick={() => navigate(`${pathname}?order=${o.id}`)}>
                <td className={td}><a href={`?order=${o.id}`} onClick={e => { e.preventDefault(); }} className="font-mono text-xs font-semibold text-[#285B3B] underline-offset-4 hover:underline">{o.reference}</a></td>
                <td className={td}>{o.distributor?.businessName}<p className="text-xs text-[#6F786D]">{o.tierName}</p></td>
                <td className={td}><StatusBadge status={o.status} label={o.status === 'submitted' ? 'Awaiting review' : undefined} /></td>
                <td className={`${td} text-right tabular-nums`}>{o.totalPacks}</td><td className={`${td} text-right tabular-nums`}>{formatMoney(o.subtotalMinor, o.currency)}</td>
                <td className={`${td} whitespace-nowrap text-xs`}>{formatDate(o.createdAt, true)}</td>
              </tr>))}</tbody>
          </Table><Pager {...paged} /></> : <div className="p-5"><Empty icon={ClipboardList} title={q || status ? 'No orders match' : 'No wholesale orders yet'} /></div>}
      </Card>
      {openId && /^[0-9a-f-]{36}$/.test(openId) && <OrderDetailDrawer id={openId} onClose={() => navigate(pathname, true)} onChanged={reload} />}
    </div>
  );
}
