import { useState, type FormEvent } from 'react';
import { AlertTriangle, ChevronRight, Globe, Mail, MapPin, MessageSquare, Phone } from 'lucide-react';
import { Button } from '../../../components/ui';
import { consoleApi, formatDate, formatMoney, type GeoRow, type LeaderboardRow } from '../api';
import { Badge, Card, Empty, ErrorPanel, Loading, PageHeader, Table, Tabs, TextArea, td, th, useLoad, useNotice } from '../kit';

function pct(a: number, b: number) { return b ? Math.round((a / b) * 100) : 0; }

const CHECK_IN_TYPES: Record<string, string> = {
  general: 'General relationship check-in',
  sales_followup: 'Sales performance follow-up',
  dormancy_followup: 'Dormancy follow-up',
  product_demand: 'Product demand discussion',
  support: 'Support issue',
  territory_development: 'Territory development',
  onboarding_followup: 'Onboarding follow-up',
};
const OUTCOMES: Record<string, string> = {
  '': 'Not recorded',
  contacted: 'Contacted successfully',
  no_response: 'No response',
  interested: 'Interested in placing an order',
  requires_support: 'Requires support',
  requires_training: 'Requires training',
  follow_up_required: 'Follow-up required',
  resolved: 'Resolved',
};

const NG_ZONES: Record<string, string[]> = {
  'South West':    ['Lagos', 'Ogun', 'Oyo', 'Osun', 'Ondo', 'Ekiti'],
  'South South':   ['Rivers', 'Delta', 'Edo', 'Cross River', 'Akwa Ibom', 'Bayelsa'],
  'South East':    ['Anambra', 'Imo', 'Abia', 'Enugu', 'Ebonyi'],
  'North Central': ['Kogi', 'Kwara', 'Niger', 'Benue', 'Plateau', 'Nasarawa', 'FCT'],
  'North East':    ['Adamawa', 'Taraba', 'Gombe', 'Bauchi', 'Borno', 'Yobe'],
  'North West':    ['Kano', 'Kaduna', 'Katsina', 'Jigawa', 'Sokoto', 'Kebbi', 'Zamfara'],
};

// ---------- KPI card ----------
function KPI({ label, value, sub, tone = 'neutral' }: { label: string; value: string | number; sub?: string; tone?: 'green' | 'amber' | 'red' | 'neutral' }) {
  const bg = tone === 'red' ? 'bg-[#FFF5F5] border-[#FECACA]' : tone === 'amber' ? 'bg-[#FFFBEB] border-[#FDE68A]' : tone === 'green' ? 'bg-[#F1F7EE] border-[#9EBF9A]' : 'bg-white border-[#E4E5DC]';
  return (
    <div className={`rounded-xl border p-4 ${bg}`}>
      <p className="text-xs font-medium text-[#5A6258]">{label}</p>
      <p className="mt-1 text-2xl font-bold text-[#1D2B1F]">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-[#8A9186]">{sub}</p>}
    </div>
  );
}

// ---------- Geo card row ----------
function GeoCard({ row, rank, currency, onClick }: { row: GeoRow; rank: number; currency: string; onClick?: () => void }) {
  const rankStyle = rank === 1 ? 'bg-[#F5A623] text-[#7A4F01]' : rank === 2 ? 'bg-[#9EA9AC] text-[#374347]' : rank === 3 ? 'bg-[#C07940] text-[#5C3415]' : 'bg-[#E9EAE3] text-[#5A6258]';
  const pctActive = pct(row.activeCount, row.distributorCount);
  return (
    <button type="button" onClick={onClick}
      className="group flex w-full items-start gap-3 rounded-xl border border-[#E4E5DC] bg-white p-3.5 text-left transition-all hover:border-[#9EBF9A] hover:shadow-sm">
      <div className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${rankStyle}`}>{rank}</div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold text-[#1D2B1F]">{row.label}</span>
          <span className="text-sm font-bold text-[#1D472D]">{formatMoney(row.valueMinor, currency)}</span>
        </div>
        <div className="mt-1.5 flex flex-wrap gap-x-3 text-[11px] text-[#8A9186]">
          <span>{row.distributorCount} distributor{row.distributorCount !== 1 ? 's' : ''}</span>
          <span>·</span>
          <span>{pctActive}% active</span>
          <span>·</span>
          <span>{row.orderCount} order{row.orderCount !== 1 ? 's' : ''}</span>
          {row.dormantCount > 0 && <><span>·</span><span className="text-[#D49A23]">{row.dormantCount} dormant</span></>}
        </div>
      </div>
      <ChevronRight aria-hidden className="mt-1 size-4 shrink-0 text-[#C9CDBF] opacity-0 transition-opacity group-hover:opacity-100" />
    </button>
  );
}

// ---------- Overview tab ----------
function OverviewTab({ currency }: { currency: string }) {
  const { data, error, loading, reload } = useLoad(() => consoleApi.intelligenceOverview(), []);
  const { data: gaps } = useLoad(() => consoleApi.opportunityGaps(), []);

  if (error) return <ErrorPanel message={error} retry={reload} />;
  if (loading || !data) return <Loading rows={6} />;
  const s = data.summary;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <KPI label="Total distributors" value={s.totalDistributors} sub={`${s.activeDistributors} with orders`} tone="neutral" />
        <KPI label="Total order value" value={formatMoney(s.totalOrderValue, currency)} sub={`${s.totalOrders} orders`} tone="green" />
        <KPI label="Dormant (60+ days)" value={s.dormant60} sub="No orders in 60 days" tone={s.dormant60 > 0 ? 'amber' : 'neutral'} />
        <KPI label="Never ordered" value={s.neverOrdered} sub="Registered, 0 orders" tone={s.neverOrdered > 0 ? 'amber' : 'neutral'} />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <KPI label="Nigeria" value={s.nigeria} />
        <KPI label="Diaspora" value={s.diaspora} />
        <KPI label="Avg order value" value={formatMoney(s.avgOrderValue, currency)} />
        <KPI label="Territories covered" value={s.coveredTerritoryCount} sub={`${s.uncoveredStateCount} states uncovered`} />
      </div>

      {data.zones.length > 0 && (
        <Card title="Geopolitical zones" description="Wholesale performance ranked by zone.">
          <div className="space-y-2">
            {data.zones.map((z, i) => <GeoCard key={z.key} row={z} rank={i + 1} currency={currency} />)}
          </div>
        </Card>
      )}

      {gaps && (gaps.noDistributor.length > 0 || gaps.noOrders.length > 0) && (
        <Card title="Territory opportunities" description="States where the network can grow.">
          <div className="space-y-3">
            {gaps.noOrders.length > 0 && (
              <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-3">
                <p className="flex items-center gap-2 text-sm font-semibold text-[#92400E]">
                  <AlertTriangle aria-hidden className="size-4" /> {gaps.noOrders.length} state{gaps.noOrders.length !== 1 ? 's' : ''} with distributors but no orders
                </p>
                <p className="mt-1 text-xs text-[#92400E]">{gaps.noOrders.map(g => g.state).join(' · ')}</p>
              </div>
            )}
            {gaps.noDistributor.length > 0 && (
              <div className="rounded-xl border border-[#E4E5DC] bg-[#FAFAF7] p-3">
                <p className="flex items-center gap-2 text-sm font-semibold text-[#5A6258]">
                  <MapPin aria-hidden className="size-4" /> {gaps.noDistributor.length} state{gaps.noDistributor.length !== 1 ? 's' : ''} with no distributor coverage
                </p>
                <p className="mt-1 text-xs text-[#8A9186]">{gaps.noDistributor.map(g => g.state).join(' · ')}</p>
              </div>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}

// ---------- Territory Explorer tab ----------
function TerritoryExplorerTab({ currency }: { currency: string }) {
  const { data, error, loading, reload } = useLoad(() => consoleApi.intelligenceOverview(), []);
  const [selectedZone, setSelectedZone] = useState<string | null>(null);
  const [view, setView] = useState<'nigeria' | 'diaspora'>('nigeria');

  if (error) return <ErrorPanel message={error} retry={reload} />;
  if (loading || !data) return <Loading rows={6} />;

  const statesForZone = selectedZone ? NG_ZONES[selectedZone] ?? [] : [];
  const stateRows = data.states.filter(s => statesForZone.includes(s.key));

  return (
    <div className="space-y-5">
      <div className="flex gap-2">
        <button onClick={() => setView('nigeria')} type="button"
          className={`flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition-colors ${view === 'nigeria' ? 'border-[#285B3B] bg-[#285B3B] text-white' : 'border-[#E4E5DC] bg-white text-[#5A6258] hover:border-[#9EBF9A]'}`}>
          <MapPin aria-hidden className="size-4" /> Nigeria ({data.summary.nigeria})
        </button>
        <button onClick={() => setView('diaspora')} type="button"
          className={`flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition-colors ${view === 'diaspora' ? 'border-[#285B3B] bg-[#285B3B] text-white' : 'border-[#E4E5DC] bg-white text-[#5A6258] hover:border-[#9EBF9A]'}`}>
          <Globe aria-hidden className="size-4" /> Diaspora ({data.summary.diaspora})
        </button>
      </div>

      {view === 'nigeria' && (
        <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#8A9186]">Geopolitical Zones</p>
            {Object.keys(NG_ZONES).map(zone => {
              const row = data.zones.find(z => z.key === zone);
              const isActive = selectedZone === zone;
              return (
                <button key={zone} type="button" onClick={() => setSelectedZone(isActive ? null : zone)}
                  className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-sm transition-all ${isActive ? 'border-[#285B3B] bg-[#285B3B] text-white' : 'border-[#E4E5DC] bg-white text-[#2F362F] hover:border-[#9EBF9A]'}`}>
                  <span className="font-medium">{zone}</span>
                  <span className={`text-xs ${isActive ? 'text-[#B9C9B5]' : 'text-[#8A9186]'}`}>
                    {row ? `${row.distributorCount}d · ${formatMoney(row.valueMinor, currency)}` : 'No data'}
                  </span>
                </button>
              );
            })}
          </div>
          <div>
            {!selectedZone ? (
              <div className="rounded-2xl border border-dashed border-[#C9CDBF] p-8 text-center">
                <MapPin aria-hidden className="mx-auto mb-2 size-8 text-[#C9CDBF]" />
                <p className="text-sm text-[#5A6258]">Select a geopolitical zone to see state breakdown.</p>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#8A9186]">{selectedZone} — States</p>
                {statesForZone.map((state, i) => {
                  const row = stateRows.find(r => r.key === state);
                  if (!row) return (
                    <div key={state} className="flex items-center justify-between rounded-xl border border-dashed border-[#E4E5DC] px-3.5 py-3 text-sm text-[#8A9186]">
                      <span>{state}</span><span>No distributor</span>
                    </div>
                  );
                  return <GeoCard key={state} row={row} rank={i + 1} currency={currency} />;
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {view === 'diaspora' && (
        <div className="space-y-2">
          {data.countries.length === 0
            ? <Empty title="No diaspora distributors" text="No international distributors recorded yet." />
            : data.countries.map((c, i) => <GeoCard key={c.key} row={c} rank={i + 1} currency={currency} />)
          }
        </div>
      )}
    </div>
  );
}

// ---------- Product Intelligence tab ----------
function ProductIntelligenceTab({ currency }: { currency: string }) {
  const [filters, setFilters] = useState({ zone: '', state: '', country: '', productName: '' });
  const applied = { zone: filters.zone || undefined, state: filters.state || undefined, country: filters.country || undefined, productName: filters.productName || undefined };
  const { data, error, loading, reload } = useLoad(
    () => consoleApi.productsByLocation(applied),
    [filters.zone, filters.state, filters.country, filters.productName],
  );
  const activeFilters = Object.values(applied).filter(Boolean).length;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div>
          <label className="mb-1 block text-xs font-medium text-[#5A6258]">Zone</label>
          <select value={filters.zone} onChange={e => setFilters(f => ({ ...f, zone: e.target.value, state: '' }))}
            className="w-full rounded-lg border border-[#C9CDBF] bg-white px-3 py-2 text-sm focus:border-[#285B3B] focus:outline-none">
            <option value="">All zones</option>
            {Object.keys(NG_ZONES).map(z => <option key={z} value={z}>{z}</option>)}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-[#5A6258]">State</label>
          <select value={filters.state} onChange={e => setFilters(f => ({ ...f, state: e.target.value }))}
            className="w-full rounded-lg border border-[#C9CDBF] bg-white px-3 py-2 text-sm focus:border-[#285B3B] focus:outline-none">
            <option value="">All states</option>
            {(filters.zone ? NG_ZONES[filters.zone] ?? [] : Object.values(NG_ZONES).flat()).map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-[#5A6258]">Country (diaspora)</label>
          <input value={filters.country} onChange={e => setFilters(f => ({ ...f, country: e.target.value.toUpperCase().slice(0, 2) }))} placeholder="e.g. GB"
            className="w-full rounded-lg border border-[#C9CDBF] bg-white px-3 py-2 text-sm focus:border-[#285B3B] focus:outline-none" />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-[#5A6258]">Product</label>
          <input value={filters.productName} onChange={e => setFilters(f => ({ ...f, productName: e.target.value }))} placeholder="Search product…"
            className="w-full rounded-lg border border-[#C9CDBF] bg-white px-3 py-2 text-sm focus:border-[#285B3B] focus:outline-none" />
        </div>
      </div>
      {activeFilters > 0 && (
        <button type="button" onClick={() => setFilters({ zone: '', state: '', country: '', productName: '' })}
          className="text-xs text-[#285B3B] underline underline-offset-2">Clear {activeFilters} filter{activeFilters !== 1 ? 's' : ''}</button>
      )}

      {error ? <ErrorPanel message={error} retry={reload} />
        : loading ? <Loading rows={4} />
        : !data?.products.length ? <Empty title="No product sales data" text="No sales match the selected filters." />
        : (
          <div className="overflow-x-auto">
            <Table label="Product performance by location">
              <thead>
                <tr>
                  <th className={th}>#</th>
                  <th className={th}>Product</th>
                  <th className={th}>Variant / SKU</th>
                  <th className={`${th} text-right`}>Units</th>
                  <th className={`${th} text-right`}>Orders</th>
                  <th className={`${th} text-right`}>Value</th>
                  <th className={`${th} text-right`}>Share</th>
                </tr>
              </thead>
              <tbody>
                {data.products.map((p, i) => (
                  <tr key={p.sku + i} className="border-t border-[#F0F1EC]">
                    <td className={td}><span className="text-[#8A9186]">{i + 1}</span></td>
                    <td className={td}><span className="font-medium text-[#1D2B1F]">{p.productName}</span></td>
                    <td className={td}><span className="text-[#5A6258]">{p.variantName} <span className="font-mono text-[11px] text-[#8A9186]">{p.sku}</span></span></td>
                    <td className={`${td} text-right`}>{p.units.toLocaleString()}</td>
                    <td className={`${td} text-right`}>{p.orderCount}</td>
                    <td className={`${td} text-right font-semibold`}>{formatMoney(p.valueMinor, data.currency)}</td>
                    <td className={`${td} text-right`}>
                      <div className="flex items-center justify-end gap-2">
                        <div className="h-1.5 w-16 overflow-hidden rounded-full bg-[#F0F1EC]">
                          <div className="h-1.5 rounded-full bg-[#285B3B]" style={{ width: `${p.sharePercent}%` }} />
                        </div>
                        <span className="w-8 text-right text-xs">{p.sharePercent}%</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
        )}
    </div>
  );
}

// ---------- Leaderboard tab ----------
const SORT_OPTIONS = [
  { value: 'value', label: 'Total value' },
  { value: 'orders', label: 'Order count' },
  { value: 'units', label: 'Units sold' },
  { value: 'avg', label: 'Avg order value' },
];
const PERIOD_OPTIONS = [
  { value: '', label: 'All time' },
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: '60d', label: 'Last 60 days' },
  { value: '90d', label: 'Last 90 days' },
];

function ActivityChip({ d }: { d: LeaderboardRow }) {
  if (d.orderCount === 0) return <Badge tone="grey">No orders</Badge>;
  if (!d.lastOrderDate) return <Badge tone="grey">Inactive</Badge>;
  const daysAgo = Math.floor((Date.now() - new Date(d.lastOrderDate).getTime()) / 86400000);
  if (daysAgo > 60) return <Badge tone="amber">Dormant</Badge>;
  if (daysAgo > 30) return <Badge tone="amber">Quiet</Badge>;
  return <Badge tone="green">Active</Badge>;
}

function LeaderboardTab({ currency }: { currency: string }) {
  const [sort, setSort] = useState('value');
  const [period, setPeriod] = useState('');
  const [zone, setZone] = useState('');
  const { data, error, loading, reload } = useLoad(
    () => consoleApi.distributorLeaderboard({ sortBy: sort, period: period || undefined, zone: zone || undefined }),
    [sort, period, zone],
  );
  const [selected, setSelected] = useState<LeaderboardRow | null>(null);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <div>
          <label className="mb-1 block text-xs font-medium text-[#5A6258]">Rank by</label>
          <select value={sort} onChange={e => setSort(e.target.value)} className="rounded-lg border border-[#C9CDBF] bg-white px-3 py-2 text-sm focus:border-[#285B3B] focus:outline-none">
            {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-[#5A6258]">Period</label>
          <select value={period} onChange={e => setPeriod(e.target.value)} className="rounded-lg border border-[#C9CDBF] bg-white px-3 py-2 text-sm focus:border-[#285B3B] focus:outline-none">
            {PERIOD_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-[#5A6258]">Zone</label>
          <select value={zone} onChange={e => setZone(e.target.value)} className="rounded-lg border border-[#C9CDBF] bg-white px-3 py-2 text-sm focus:border-[#285B3B] focus:outline-none">
            <option value="">All zones</option>
            {Object.keys(NG_ZONES).map(z => <option key={z} value={z}>{z}</option>)}
          </select>
        </div>
      </div>

      {error ? <ErrorPanel message={error} retry={reload} />
        : loading ? <Loading rows={6} />
        : !data?.distributors.length ? <Empty title="No distributors" text="No distributors match the current filters." />
        : (
          <div className="overflow-x-auto">
            <Table label="Distributor leaderboard">
              <thead>
                <tr>
                  <th className={th}>#</th>
                  <th className={th}>Distributor</th>
                  <th className={th}>Location</th>
                  <th className={th}>Status</th>
                  <th className={`${th} text-right`}>Orders</th>
                  <th className={`${th} text-right`}>Value</th>
                  <th className={th}>Last order</th>
                  <th className={th}></th>
                </tr>
              </thead>
              <tbody>
                {data.distributors.map((d, i) => (
                  <tr key={d.userId} className="border-t border-[#F0F1EC] hover:bg-[#FAFAF7]">
                    <td className={td}><span className={`text-sm font-bold ${i < 3 ? 'text-[#285B3B]' : 'text-[#8A9186]'}`}>{i + 1}</span></td>
                    <td className={td}>
                      <p className="font-medium text-[#1D2B1F]">{d.businessName}</p>
                      <p className="text-xs text-[#8A9186]">{d.email}</p>
                    </td>
                    <td className={td}><span className="text-sm text-[#5A6258]">{d.location.canonicalState || d.location.state || '—'}{d.location.zone ? ` · ${d.location.zone}` : ''}</span></td>
                    <td className={td}><ActivityChip d={d} /></td>
                    <td className={`${td} text-right font-medium`}>{d.orderCount}</td>
                    <td className={`${td} text-right font-semibold text-[#1D472D]`}>{formatMoney(d.totalValue, d.currency)}</td>
                    <td className={td}><span className="text-sm text-[#5A6258]">{d.lastOrderDate ? formatDate(d.lastOrderDate) : 'Never'}</span></td>
                    <td className={td}>
                      <button type="button" onClick={() => setSelected(d)} className="rounded-lg px-2 py-1 text-xs font-medium text-[#285B3B] hover:bg-[#F1F7EE]">View</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
        )}

      {selected && <DistributorPanel distributor={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}

// ---------- Distributor panel ----------
function DistributorPanel({ distributor: d, onClose }: { distributor: LeaderboardRow; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-end bg-black/40 p-4 sm:items-start" onClick={onClose}>
      <div className="w-full max-w-sm overflow-auto rounded-2xl bg-white shadow-2xl sm:mt-16 max-h-[90vh]" onClick={e => e.stopPropagation()}>
        <div className="border-b border-[#F0F1EC] p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#285B3B]">Distributor</p>
              <h2 className="mt-0.5 font-editorial text-lg font-semibold text-[#1D472D]">{d.businessName}</h2>
              <p className="text-sm text-[#5A6258]">{d.location.canonicalState || d.location.state || '—'}{d.location.zone ? `, ${d.location.zone}` : ''}</p>
            </div>
            <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-[#8A9186] hover:bg-[#F5F6F1]">✕</button>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {d.phone && (
              <a href={`tel:${d.phone}`} className="flex items-center gap-1.5 rounded-lg border border-[#C9CDBF] px-3 py-1.5 text-sm text-[#1D2B1F] hover:bg-[#F5F6F1]">
                <Phone aria-hidden className="size-3.5" /> Call
              </a>
            )}
            {d.email && (
              <a href={`mailto:${d.email}`} className="flex items-center gap-1.5 rounded-lg border border-[#C9CDBF] px-3 py-1.5 text-sm text-[#1D2B1F] hover:bg-[#F5F6F1]">
                <Mail aria-hidden className="size-3.5" /> Email
              </a>
            )}
            {d.phone && (
              <a href={`https://wa.me/${d.phone.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-1.5 rounded-lg border border-[#C9CDBF] px-3 py-1.5 text-sm text-[#1D2B1F] hover:bg-[#F5F6F1]">
                <MessageSquare aria-hidden className="size-3.5" /> WhatsApp
              </a>
            )}
          </div>
        </div>
        <div className="grid grid-cols-3 divide-x divide-[#F0F1EC] border-b border-[#F0F1EC]">
          <div className="p-3 text-center">
            <p className="text-xs text-[#8A9186]">Orders</p>
            <p className="mt-0.5 text-lg font-bold text-[#1D2B1F]">{d.orderCount}</p>
          </div>
          <div className="p-3 text-center">
            <p className="text-xs text-[#8A9186]">Value</p>
            <p className="mt-0.5 text-lg font-bold text-[#1D2B1F]">{formatMoney(d.totalValue, d.currency)}</p>
          </div>
          <div className="p-3 text-center">
            <p className="text-xs text-[#8A9186]">Avg</p>
            <p className="mt-0.5 text-lg font-bold text-[#1D2B1F]">{formatMoney(d.avgOrder, d.currency)}</p>
          </div>
        </div>
        <div className="space-y-1.5 p-4 text-sm text-[#5A6258]">
          <p><span className="font-medium text-[#1D2B1F]">Last order:</span> {d.lastOrderDate ? formatDate(d.lastOrderDate) : 'Never'}</p>
          <p><span className="font-medium text-[#1D2B1F]">Joined:</span> {formatDate(d.joinedAt)}</p>
          {d.tierName && <p><span className="font-medium text-[#1D2B1F]">Tier:</span> {d.tierName}</p>}
        </div>
        <CheckInSection distributorId={d.userId} distributorName={d.businessName} />
      </div>
    </div>
  );
}

// ---------- Check-in section ----------
function CheckInSection({ distributorId, distributorName }: { distributorId: string; distributorName: string }) {
  const { data, reload } = useLoad(() => consoleApi.getCheckIns(distributorId), [distributorId]);
  const [form, setForm] = useState({ checkInType: 'general', outcome: '' as string, notes: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const notice = useNotice();

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setErr('');
    try {
      await consoleApi.createCheckIn(distributorId, form);
      notice('success', 'Check-in recorded.');
      setForm({ checkInType: 'general', outcome: '', notes: '' });
      reload();
    } catch (failure: unknown) {
      setErr(failure instanceof Error ? failure.message : String(failure));
    } finally { setBusy(false); }
  }

  return (
    <div className="space-y-3 border-t border-[#F0F1EC] p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-[#8A9186]">Check-in with {distributorName}</p>
      <form onSubmit={e => void submit(e)} className="space-y-3">
        <div>
          <label className="mb-1 block text-xs font-medium text-[#5A6258]">Type</label>
          <select value={form.checkInType} onChange={e => setForm(f => ({ ...f, checkInType: e.target.value }))}
            className="w-full rounded-lg border border-[#C9CDBF] bg-white px-3 py-2 text-sm focus:border-[#285B3B] focus:outline-none">
            {Object.entries(CHECK_IN_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-[#5A6258]">Outcome</label>
          <select value={form.outcome} onChange={e => setForm(f => ({ ...f, outcome: e.target.value }))}
            className="w-full rounded-lg border border-[#C9CDBF] bg-white px-3 py-2 text-sm focus:border-[#285B3B] focus:outline-none">
            {Object.entries(OUTCOMES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <TextArea label="Notes" rows={3} maxLength={1000} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
        {err && <p className="text-xs text-red-600">{err}</p>}
        <Button type="submit" size="sm" disabled={busy}>{busy ? 'Saving…' : 'Record check-in'}</Button>
      </form>
      {data && data.checkIns.length > 0 && (
        <div className="space-y-2 pt-2">
          <p className="text-xs font-semibold text-[#8A9186]">History ({data.checkIns.length})</p>
          {data.checkIns.slice(0, 5).map(c => (
            <div key={c.id} className="rounded-lg border border-[#F0F1EC] p-2.5 text-xs">
              <div className="flex items-start justify-between gap-2">
                <span className="font-medium text-[#1D2B1F]">{CHECK_IN_TYPES[c.checkInType] ?? c.checkInType}</span>
                <span className="text-[#8A9186]">{formatDate(c.createdAt)}</span>
              </div>
              {c.outcome && <p className="mt-0.5 text-[#5A6258]">{OUTCOMES[c.outcome] ?? c.outcome}</p>}
              {c.notes && <p className="mt-1 text-[#2F362F]">{c.notes}</p>}
              <p className="mt-1 text-[#8A9186]">by {c.staffName}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------- Engagement tab ----------
function EngagementTab() {
  const [q, setQ] = useState('');
  const { data, error, loading } = useLoad(() => consoleApi.distributorLeaderboard({}), []);
  const [selected, setSelected] = useState<LeaderboardRow | null>(null);

  const filtered = (data?.distributors ?? []).filter(d =>
    !q || d.businessName.toLowerCase().includes(q.toLowerCase()) || d.email.toLowerCase().includes(q.toLowerCase())
  );

  const dormant = filtered.filter(d => {
    if (d.orderCount === 0) return false;
    if (!d.lastOrderDate) return true;
    return Date.now() - new Date(d.lastOrderDate).getTime() > 60 * 86400000;
  });
  const neverOrdered = filtered.filter(d => d.orderCount === 0);

  return (
    <div className="space-y-5">
      <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search distributor by name or email…"
        className="w-full rounded-xl border border-[#C9CDBF] bg-white px-4 py-2.5 text-sm focus:border-[#285B3B] focus:outline-none" />

      {error ? <ErrorPanel message={error} /> : loading ? <Loading rows={4} /> : (
        <>
          {dormant.length > 0 && (
            <Card title={`Dormant distributors — ${dormant.length}`} description="No order in 60+ days. Priority for follow-up.">
              <div className="space-y-2">
                {dormant.slice(0, 20).map(d => (
                  <div key={d.userId} className="flex items-center justify-between gap-3 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-3">
                    <div>
                      <p className="font-medium text-[#92400E]">{d.businessName}</p>
                      <p className="text-xs text-[#92400E]">{d.location.canonicalState || d.location.state || '—'} · Last order {d.lastOrderDate ? formatDate(d.lastOrderDate) : '—'}</p>
                    </div>
                    <div className="flex gap-2">
                      {d.phone && (
                        <a href={`https://wa.me/${d.phone.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer"
                          className="rounded-lg border border-[#FDE68A] px-2.5 py-1.5 text-xs font-medium text-[#92400E] hover:bg-[#FEF3C7]">
                          <MessageSquare aria-hidden className="mr-1 inline size-3.5" />WhatsApp
                        </a>
                      )}
                      <button type="button" onClick={() => setSelected(d)} className="rounded-lg bg-[#285B3B] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-[#1D472D]">Check in</button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {neverOrdered.length > 0 && (
            <Card title={`Never ordered — ${neverOrdered.length}`} description="Registered distributors who have not placed any wholesale order.">
              <div className="space-y-2">
                {neverOrdered.slice(0, 10).map(d => (
                  <div key={d.userId} className="flex items-center justify-between gap-3 rounded-xl border border-[#E4E5DC] px-3.5 py-3">
                    <div>
                      <p className="font-medium text-[#1D2B1F]">{d.businessName}</p>
                      <p className="text-xs text-[#8A9186]">{d.location.canonicalState || d.location.state || '—'} · Joined {formatDate(d.joinedAt)}</p>
                    </div>
                    <div className="flex gap-2">
                      {d.email && (
                        <a href={`mailto:${d.email}`} className="rounded-lg border border-[#E4E5DC] px-2.5 py-1.5 text-xs font-medium text-[#1D2B1F] hover:bg-[#F5F6F1]">
                          <Mail aria-hidden className="mr-1 inline size-3.5" />Email
                        </a>
                      )}
                      <button type="button" onClick={() => setSelected(d)} className="rounded-lg border border-[#285B3B] px-2.5 py-1.5 text-xs font-medium text-[#285B3B] hover:bg-[#F1F7EE]">Check in</button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {dormant.length === 0 && neverOrdered.length === 0 && (
            <Empty title="All distributors are active" text="No dormant or inactive distributors match the current search." />
          )}
        </>
      )}

      {selected && <DistributorPanel distributor={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}

// ---------- Main page ----------
type Tab = 'overview' | 'territory' | 'products' | 'leaderboard' | 'engagement';
const TABS: { id: Tab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'territory', label: 'Territory explorer' },
  { id: 'products', label: 'Product intelligence' },
  { id: 'leaderboard', label: 'Leaderboard' },
  { id: 'engagement', label: 'Engagement' },
];

export function IntelligencePage() {
  const [tab, setTab] = useState<Tab>('overview');
  const currency = 'NGN';
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Distributor Intelligence"
        title="Territory & Performance Centre"
        description="National distributor performance, geographic breakdowns, product demand by location, and distributor engagement tools."
      />
      <Tabs label="Intelligence sections" value={tab} onChange={setTab} items={TABS} />
      {tab === 'overview' && <OverviewTab currency={currency} />}
      {tab === 'territory' && <TerritoryExplorerTab currency={currency} />}
      {tab === 'products' && <ProductIntelligenceTab currency={currency} />}
      {tab === 'leaderboard' && <LeaderboardTab currency={currency} />}
      {tab === 'engagement' && <EngagementTab />}
    </div>
  );
}
