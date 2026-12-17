import React, { useMemo, useState } from 'react';
import { AlertTriangle, Boxes, ClipboardList, Download, FileText, HardDrive, MapPin, Package, Search, Users } from 'lucide-react';
import { useRouter } from '../../../app/router';
import { Button } from '../../../components/ui';
import { consoleApi, formatBytes, formatDate, formatMoney, type OrderStatus } from '../api';
import {
  Badge, Card, Empty, ErrorPanel, inputClass, Loading, Metric, PageHeader, Pager, StatusBadge, Table, td, th, useDebounced, useLoad, usePaged,
} from '../kit';

const orderStatuses: OrderStatus[] = ['submitted', 'approved', 'fulfilled', 'rejected', 'cancelled'];
const statusColour: Record<string, string> = { submitted: '#D49A23', approved: '#3D73A8', fulfilled: '#285B3B', rejected: '#A32A24', cancelled: '#9AA095',
  in: '#285B3B', low: '#D49A23', out: '#A32A24', draft: '#9AA095', scheduled: '#3D73A8', published: '#285B3B', archived: '#C9CDBF' };

function TrendChart({ data, currency }: { data: { day: string; valueMinor: number; count: number }[]; currency: string }) {
  const max = Math.max(1, ...data.map(d => d.valueMinor));
  const total = data.reduce((s, d) => s + d.valueMinor, 0);
  return (
    <figure>
      <figcaption className="sr-only">Wholesale order value per day for the last 14 days, total {formatMoney(total, currency)}</figcaption>
      <div className="flex h-44 items-end gap-1.5 sm:gap-2" aria-hidden>
        {data.map(d => (
          <div key={d.day} className="group relative flex h-full flex-1 flex-col justify-end">
            <div className="rounded-t-md bg-[#285B3B]/85 transition-colors group-hover:bg-[#1D472D]" style={{ height: `${Math.max(d.valueMinor ? 4 : 1.5, (d.valueMinor / max) * 100)}%`, opacity: d.valueMinor ? 1 : 0.25 }} />
            <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-[#1F241F] px-2 py-1 text-[11px] text-white group-hover:block">
              {new Date(d.day).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}: {formatMoney(d.valueMinor, currency)} · {d.count} order{d.count === 1 ? '' : 's'}
            </span>
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[10px] text-[#8A9186]" aria-hidden>
        <span>{new Date(data[0]?.day).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span><span>Today</span>
      </div>
    </figure>
  );
}

function Breakdown({ items, label }: { items: { key: string; label: string; value: number }[]; label: string }) {
  const total = items.reduce((s, i) => s + i.value, 0);
  return (
    <div>
      <div className="flex h-3 overflow-hidden rounded-full bg-[#F0F1EC]" role="img" aria-label={`${label}: ${items.map(i => `${i.label} ${i.value}`).join(', ')}`}>
        {total > 0 && items.map(i => i.value > 0 && <div key={i.key} style={{ width: `${(i.value / total) * 100}%`, background: statusColour[i.key] ?? '#9AA095' }} />)}
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
        {items.map(i => <li key={i.key} className="flex items-center justify-between gap-2"><span className="flex items-center gap-1.5 text-[#5A6258]">
          <span className="size-2 rounded-full" style={{ background: statusColour[i.key] ?? '#9AA095' }} />{i.label}</span><span className="font-semibold tabular-nums">{i.value}</span></li>)}
      </ul>
    </div>
  );
}

export function OverviewPage() {
  const { navigate } = useRouter();
  const { data, error, loading, reload } = useLoad(() => consoleApi.overview(), []);
  if (error) return <ErrorPanel message={error} retry={reload} />;
  if (loading || !data) return <Loading label="Loading overview" rows={6} />;
  const orders = data.wholesaleOrders;
  const open = (orders.submitted?.count ?? 0);
  const bookedValue = ['submitted', 'approved', 'fulfilled'].reduce((s, k) => s + (orders[k as OrderStatus]?.valueMinor ?? 0), 0);
  const currency = data.recentOrders[0]?.currency ?? 'NGN';
  const dormant = (data.distributors as Record<string, number>).dormant ?? 0;
  const attention = [
    open && { text: `${open} wholesale order${open === 1 ? '' : 's'} waiting for review`, to: '/admin/orders' },
    dormant > 0 && { text: `${dormant} active distributor${dormant === 1 ? '' : 's'} haven't placed an order in 60+ days`, to: '/admin/distributors' },
    data.catalogue.stock.out && { text: `${data.catalogue.stock.out} product SKU${data.catalogue.stock.out === 1 ? ' is' : 's are'} out of stock`, to: '/admin/inventory' },
    data.catalogue.stock.low && { text: `${data.catalogue.stock.low} SKU${data.catalogue.stock.low === 1 ? '' : 's'} ${data.catalogue.stock.low === 1 ? 'is' : 'are'} running low on stock`, to: '/admin/inventory' },
    (data.content.scheduled ?? 0) > 0 && { text: `${data.content.scheduled} content item${data.content.scheduled === 1 ? '' : 's'} scheduled for publishing`, to: '/admin/content' },
  ].filter(Boolean) as { text: string; to: string }[];
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Administration" title="Operations overview" description={`Live figures from the Nature Field database. Signed in as ${data.viewer.email}.`}
        actions={<Button variant="outline" size="sm" onClick={reload}>Refresh</Button>} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Metric label="Orders awaiting review" value={open} hint="Submitted wholesale orders" icon={ClipboardList} tone={open ? 'amber' : 'green'} />
        <Metric label="Booked wholesale value" value={formatMoney(bookedValue, currency)} hint="Submitted, approved & fulfilled" icon={Package} />
        <Metric label="Active distributors" value={data.distributors.active ?? 0} hint={`${data.distributors.suspended ?? 0} suspended`} icon={Users} tone="blue" />
        <Metric label="Active products" value={`${data.catalogue.activeProducts} / ${data.catalogue.products}`} hint={`${data.catalogue.skus} active SKUs`} icon={Boxes} />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Wholesale order value" description="Last 14 days, excluding rejected and cancelled orders" className="lg:col-span-2">
          <TrendChart data={data.orderTrend} currency={currency} />
        </Card>
        <Card title="Needs attention">
          {attention.length ? <ul className="space-y-2">{attention.map(a => (
            <li key={a.text}><button type="button" onClick={() => navigate(a.to)} className="flex w-full items-start gap-2 rounded-lg p-2 text-left text-sm hover:bg-[#F7F7F3]">
              <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0 text-[#B7791F]" />{a.text}</button></li>))}</ul>
            : <p className="text-sm text-[#5A6258]">Nothing needs attention right now.</p>}
        </Card>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <Card title="Stock health"><Breakdown label="Stock" items={[{ key: 'in', label: 'In stock', value: data.catalogue.stock.in }, { key: 'low', label: 'Low', value: data.catalogue.stock.low }, { key: 'out', label: 'Out', value: data.catalogue.stock.out }]} /></Card>
        <Card title="Order pipeline"><Breakdown label="Orders" items={orderStatuses.map(s => ({ key: s, label: s[0].toUpperCase() + s.slice(1), value: orders[s]?.count ?? 0 }))} /></Card>
        <Card title="Content & media">
          <Breakdown label="Content" items={(['published', 'scheduled', 'draft', 'archived'] as const).map(s => ({ key: s, label: s[0].toUpperCase() + s.slice(1), value: data.content[s] ?? 0 }))} />
          <p className="mt-4 flex items-center gap-2 border-t border-[#EEEFE8] pt-3 text-xs text-[#5A6258]"><HardDrive aria-hidden className="size-3.5" />{data.media.files} files · {formatBytes(data.media.bytes)}</p>
        </Card>
      </div>
      <Card title="Recent wholesale orders" padded={false} actions={<Button size="sm" variant="ghost" onClick={() => navigate('/admin/orders')}>View all</Button>}>
        {data.recentOrders.length ? (
          <Table label="Recent wholesale orders">
            <thead><tr><th className={th}>Reference</th><th className={th}>Distributor</th><th className={th}>Status</th><th className={`${th} text-right`}>Value</th><th className={th}>Placed</th></tr></thead>
            <tbody>{data.recentOrders.map(o => (
              <tr key={o.id} className="cursor-pointer hover:bg-[#FAFAF7]" onClick={() => navigate(`/admin/orders?order=${o.id}`)}>
                <td className={`${td} font-mono text-xs`}>{o.reference}</td><td className={td}>{o.distributor.businessName}</td>
                <td className={td}><StatusBadge status={o.status} /></td><td className={`${td} text-right tabular-nums`}>{formatMoney(o.subtotalMinor, o.currency)}</td>
                <td className={td}>{formatDate(o.createdAt)}</td></tr>))}</tbody>
          </Table>
        ) : <div className="p-5"><Empty icon={ClipboardList} title="No wholesale orders yet" text="Orders submitted by distributors appear here." /></div>}
      </Card>
    </div>
  );
}

function downloadCsv(name: string, rows: (string | number)[][]) {
  const csv = rows.map(r => r.map(v => {
    const s = String(v);
    const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
    return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  }).join(',')).join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}

export function ReportsPage() {
  const [range, setRange] = useState('30');
  const { data, error, loading, reload } = useLoad(() => consoleApi.orders({}), []);
  const report = useMemo(() => {
    const since = range === 'all' ? 0 : Date.now() - Number(range) * 86400000;
    const orders = (data?.orders ?? []).filter(o => Date.parse(o.createdAt) >= since);
    const booked = orders.filter(o => !['rejected', 'cancelled'].includes(o.status));
    const byDistributor = new Map<string, { name: string; count: number; value: number; packs: number }>();
    for (const o of booked) {
      const name = o.distributor?.businessName ?? 'Unknown';
      const row = byDistributor.get(name) ?? { name, count: 0, value: 0, packs: 0 };
      row.count += 1; row.value += o.subtotalMinor; row.packs += o.totalPacks;
      byDistributor.set(name, row);
    }
    return { orders, booked, value: booked.reduce((s, o) => s + o.subtotalMinor, 0), units: booked.reduce((s, o) => s + o.totalUnits, 0),
      fulfilled: orders.filter(o => o.status === 'fulfilled').length, distributors: [...byDistributor.values()].sort((a, b) => b.value - a.value) };
  }, [data, range]);
  const currency = data?.orders[0]?.currency ?? 'NGN';
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Business intelligence" title="Wholesale reports" description="Calculated from recorded wholesale orders (most recent 200). Rejected and cancelled orders are excluded from booked value."
        actions={<>
          <select aria-label="Reporting period" className={`${inputClass} w-auto`} value={range} onChange={e => setRange(e.target.value)}>
            <option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option><option value="all">All recorded</option>
          </select>
          <Button variant="outline" disabled={!report.orders.length} onClick={() => downloadCsv(`nature-field-wholesale-orders-${range}.csv`, [
            ['Reference', 'Distributor', 'Status', 'Tier', 'Packs', 'Units', 'Subtotal', 'Currency', 'Placed'],
            ...report.orders.map(o => [o.reference, o.distributor?.businessName ?? '', o.status, o.tierName, o.totalPacks, o.totalUnits, (o.subtotalMinor / 100).toFixed(2), o.currency, o.createdAt]),
          ])}><Download aria-hidden className="size-4" />Export CSV</Button>
        </>} />
      {error ? <ErrorPanel message={error} retry={reload} /> : loading ? <Loading /> : <>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Metric label="Booked value" value={formatMoney(report.value, currency)} />
          <Metric label="Booked orders" value={report.booked.length} hint={`${report.orders.length} total incl. rejected/cancelled`} />
          <Metric label="Units ordered" value={report.units.toLocaleString()} />
          <Metric label="Fulfilled orders" value={report.fulfilled} />
        </div>
        <Card title="Value by distributor" padded={false}>
          {report.distributors.length ? <Table label="Value by distributor">
            <thead><tr><th className={th}>Distributor</th><th className={`${th} text-right`}>Orders</th><th className={`${th} text-right`}>Packs</th><th className={`${th} text-right`}>Value</th><th className={th}>Share</th></tr></thead>
            <tbody>{report.distributors.map(d => <tr key={d.name}><td className={td}>{d.name}</td><td className={`${td} text-right tabular-nums`}>{d.count}</td>
              <td className={`${td} text-right tabular-nums`}>{d.packs}</td><td className={`${td} text-right tabular-nums`}>{formatMoney(d.value, currency)}</td>
              <td className={`${td} w-48`}><div className="h-2 rounded-full bg-[#F0F1EC]"><div className="h-2 rounded-full bg-[#285B3B]" style={{ width: `${report.value ? (d.value / report.value) * 100 : 0}%` }} /></div></td></tr>)}</tbody>
          </Table> : <div className="p-5"><Empty title="No booked orders in this period" /></div>}
        </Card>
        <Card title="Territory intelligence" description="Wholesale performance ranked by state — value, order volume, distributor reach and average order size.">
          <TerritorySection />
        </Card>
      </>}
    </div>
  );
}

const rankStyle = [
  { bg: 'bg-[#F5A623]', text: 'text-[#7A4F01]', bar: '#F5A623', label: '#' },
  { bg: 'bg-[#9EA9AC]', text: 'text-[#374347]', bar: '#9EA9AC', label: '#' },
  { bg: 'bg-[#C07940]', text: 'text-[#5C3415]', bar: '#C07940', label: '#' },
];
const defaultRank = { bg: 'bg-[#E9EAE3]', text: 'text-[#5A6258]', bar: '#285B3B', label: '#' };

function TerritoryPanel() {
  const { data, error, loading, reload } = useLoad(() => consoleApi.territoryAnalytics(), []);
  if (error) return <ErrorPanel message={error} retry={reload} />;
  if (loading || !data) return <Loading rows={4} />;
  if (!data.territories.length) return (
    <div className="rounded-2xl border border-dashed border-[#C9CDBF] p-8 text-center">
      <MapPin aria-hidden className="mx-auto mb-2 size-8 text-[#C9CDBF]" />
      <p className="font-medium text-[#5A6258]">No territory data yet</p>
      <p className="mt-1 text-sm text-[#8A9186]">Figures appear as soon as distributors start placing orders.</p>
    </div>
  );
  const max = Math.max(1, ...data.territories.map(t => t.valueMinor));
  const total = data.territories.reduce((s, t) => s + t.valueMinor, 0);
  return (
    <div className="space-y-2">
      {data.territories.map((t, i) => {
        const rank = rankStyle[i] ?? defaultRank;
        const pct = Math.round((t.valueMinor / max) * 100);
        const share = total ? Math.round((t.valueMinor / total) * 100) : 0;
        const avgOrder = t.orderCount ? Math.round(t.valueMinor / t.orderCount) : 0;
        return (
          <div key={t.state} className="group rounded-xl border border-[#EEEFE8] bg-white p-3 transition-shadow hover:shadow-sm">
            <div className="flex items-center gap-3">
              <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${rank.bg} ${rank.text}`}>
                {i + 1}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#1D2B1F]">{t.state}</span>
                  <span className="text-sm font-bold text-[#1D472D]">{formatMoney(t.valueMinor, data.currency)}</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#F0F1EC]">
                  <div className="h-1.5 rounded-full transition-all duration-500" style={{ width: `${pct}%`, background: rank.bar }} />
                </div>
                <div className="mt-1.5 flex items-center gap-3 text-[11px] text-[#8A9186]">
                  <span>{t.distributorCount} distributor{t.distributorCount === 1 ? '' : 's'}</span>
                  <span>·</span>
                  <span>{t.orderCount} order{t.orderCount === 1 ? '' : 's'}</span>
                  <span>·</span>
                  <span>avg {formatMoney(avgOrder, data.currency)}/order</span>
                  <span className="ml-auto font-medium text-[#5A6258]">{share}% of total</span>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function TerritorySection() {
  const { data, error, loading, reload } = useLoad(() => consoleApi.territoryAnalytics(), []);
  const totalValue = (data?.territories ?? []).reduce((s, t) => s + t.valueMinor, 0);
  const topState = data?.territories[0];
  const totalDist = (data?.territories ?? []).reduce((s, t) => s + t.distributorCount, 0);
  return (
    <div className="space-y-4">
      {!error && !loading && data && data.territories.length > 0 && (
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-xl bg-[#F1F7EE] p-3 text-center">
            <p className="text-xs font-medium text-[#5A6258]">Total territory value</p>
            <p className="mt-1 text-lg font-bold text-[#1D472D]">{formatMoney(totalValue, data.currency)}</p>
          </div>
          <div className="rounded-xl bg-[#F1F7EE] p-3 text-center">
            <p className="text-xs font-medium text-[#5A6258]">Leading state</p>
            <p className="mt-1 text-lg font-bold text-[#1D472D]">{topState?.state ?? '—'}</p>
          </div>
          <div className="rounded-xl bg-[#F1F7EE] p-3 text-center">
            <p className="text-xs font-medium text-[#5A6258]">Active territories</p>
            <p className="mt-1 text-lg font-bold text-[#1D472D]">{data.territories.length}</p>
          </div>
        </div>
      )}
      {error ? <ErrorPanel message={error} retry={reload} /> : loading ? <Loading rows={4} /> : <TerritoryPanel />}
    </div>
  );
}

const actionLabels: Record<string, string> = {
  'product.created': 'Added a new product',
  'product.updated': 'Updated a product',
  'product.deleted': 'Deleted a product',
  'stock.adjusted': 'Adjusted stock quantity',
  'wholesale.order.approved': 'Approved a wholesale order',
  'wholesale.order.fulfilled': 'Marked a wholesale order as fulfilled',
  'wholesale.order.rejected': 'Rejected a wholesale order',
  'wholesale.order.cancelled': 'Cancelled a wholesale order',
  'distributor.created': 'Added a new distributor',
  'distributor.updated': 'Updated distributor details',
  'distributor.suspended': 'Suspended distributor access',
  'distributor.reactivated': 'Reactivated distributor access',
  'content.published': 'Published content',
  'content.archived': 'Archived content',
  'content.draft': 'Saved a content draft',
  'media.uploaded': 'Uploaded a file',
  'media.deleted': 'Deleted a file',
  'workspace.switch': 'Switched workspace',
  'draft.created': 'Created a configuration draft',
  'draft.published': 'Published a configuration change',
  'kyc.verified': 'Completed a KYC check',
  'kyc.requested': 'Requested a KYC correction',
  'application.approved': 'Approved a distributor application',
  'application.rejected': 'Rejected a distributor application',
  'staff.invited': 'Invited a staff member',
  'staff.suspended': 'Suspended a staff account',
  'settings.updated': 'Updated business settings',
  'retail.order.transitioned': 'Updated a retail order status',
  'retail.payment.verified': 'Verified a retail payment',
};

function humanAction(action: string): string {
  if (action.startsWith('workspace.switch.')) return `Switched to ${action.split('.').pop()} workspace`;
  return actionLabels[action] ?? action.replace(/\./g, ' → ');
}

const actionGroups = [['', 'All activity'], ['product', 'Products'], ['stock', 'Stock'], ['wholesale', 'Wholesale'], ['distributor', 'Distributors'],
  ['content', 'Content'], ['media', 'Media'], ['workspace', 'Workspace switches'], ['draft', 'Configuration']] as const;

export function ActivityPage() {
  const [action, setAction] = useState('');
  const [q, setQ] = useState('');
  const query = useDebounced(q.trim().toLowerCase());
  const { data, error, loading, reload } = useLoad(() => consoleApi.activity(action), [action]);
  const events = useMemo(() => (data?.events ?? []).filter(e => !query || [e.actor, e.action, e.resourceId, e.correlationId].some(v => v.toLowerCase().includes(query))), [data, query]);
  const paged = usePaged(events, 25);
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Governance" title="Activity log" description="Append-only record of staff changes. The most recent 200 events for the selected area are shown." />
      <Card padded={false}>
        <div className="flex flex-col gap-3 border-b border-[#EEEFE8] p-4 sm:flex-row">
          <label className="relative flex-1"><span className="sr-only">Search activity</span><Search aria-hidden className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8A9186]" />
            <input className={`${inputClass} pl-9`} placeholder="Search by person, action, record or reference" value={q} onChange={e => setQ(e.target.value)} /></label>
          <select aria-label="Activity area" className={`${inputClass} sm:w-56`} value={action} onChange={e => setAction(e.target.value)}>
            {actionGroups.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
        </div>
        {error ? <div className="p-4"><ErrorPanel message={error} retry={reload} /></div> : loading ? <div className="p-4"><Loading /></div> : events.length ? <>
          <Table label="Activity">
            <thead><tr><th className={th}>When</th><th className={th}>Person</th><th className={th}>Action</th><th className={th}>Record</th><th className={th}>Reference</th></tr></thead>
            <tbody>{paged.slice.map(e => <tr key={e.id}><td className={`${td} whitespace-nowrap`}>{formatDate(e.occurredAt, true)}</td><td className={td}>{e.actor}</td>
              <td className={td}><Badge tone={e.action.includes('delete') || e.action.includes('reject') || e.action.includes('suspend') ? 'red' : e.action.includes('create') || e.action.includes('publish') || e.action.includes('approve') || e.action.includes('verified') ? 'green' : 'grey'}>{humanAction(e.action)}</Badge></td>
              <td className={`${td} font-mono text-[11px] text-[#5A6258]`}>{e.resourceId.slice(0, 18)}</td><td className={`${td} font-mono text-[11px] text-[#5A6258]`}>{e.correlationId.slice(0, 12)}</td></tr>)}</tbody>
          </Table><Pager {...paged} /></> : <div className="p-5"><Empty icon={FileText} title="No matching activity" /></div>}
      </Card>
    </div>
  );
}
