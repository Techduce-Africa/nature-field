import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Layers, Search } from 'lucide-react';
import { useRouter } from '../../app/router';
import { BASELINE_SCREENS, EXTENSION_SCREENS, SCREEN_REGISTRY } from '../../data/screenRegistry';
import { Button, GovernanceBanner, PageHeader, StatCard, StatusBadge } from '../../components/ui';
import { ScopeFlag } from '../../types';

const DEMO_ROUTE_OVERRIDES: Record<string, string> = {
  '/learn/:slug': '/learn/moisture-retention-loc-guide',
  '/shop/category/:slug': '/shop/category/Hair%20Shampoo',
  '/product/:slug': '/product/nature-field-12-in-1-scalp-spray',
  '/checkout/confirmation/:ref': '/checkout/confirmation/NF-ORD-2026-1042',
  '/account/orders/:ref': '/account/orders/NF-ORD-2026-1042',
  '/distributor/orders/:ref': '/distributor/orders/NF-DST-2026-2011',
  '/distributor/referrals/:id': '/distributor/referrals/ref-01',
  '/extensions/wholesale-product/:id': '/extensions/wholesale-product/nf-prod-01',
};

function resolveRunnableRoute(pattern: string): string {
  return DEMO_ROUTE_OVERRIDES[pattern] ?? pattern;
}

export function ScreenMapPage() {
  const { navigate } = useRouter();
  const [portalFilter, setPortalFilter] = useState<'all' | 'public' | 'commerce' | 'customer' | 'distributor' | 'admin'>('all');
  const [scopeFilter, setScopeFilter] = useState<'all' | ScopeFlag>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SCREEN_REGISTRY.filter((s) => {
      if (portalFilter !== 'all' && s.portal !== portalFilter) return false;
      if (scopeFilter !== 'all' && s.scope !== scopeFilter) return false;
      if (q) {
        const hay = `${s.id} ${s.name} ${s.primaryRole} ${s.proposedRoute} ${s.requiredBehaviour}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [portalFilter, query, scopeFilter]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-8">
      <PageHeader
        title="Nature Field: Canonical 60-Screen Inventory and Route Explorer"
        subtitle="PRD v4.2 alignment register showing all 53 Baseline (E/B) screens and 7 segregated Optional Extension (X) screens with 1-click navigation."
      />

      <GovernanceBanner
        title="Screen ID Mismatch Reconciliation Applied"
        message="All SC-001 through SC-060 definitions follow PRD v4.2 canonical mapping and the Screen ID Mismatch Register corrections (SC-029–SC-043, SC-050–SC-054, SC-057)."
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Canonical Total" value={SCREEN_REGISTRY.length} hint="SC-001 to SC-060" />
        <StatCard label="Baseline Screens (E + B)" value={BASELINE_SCREENS.length} hint="Connected primary portals" />
        <StatCard label="Optional Extensions (X)" value={EXTENSION_SCREENS.length} hint="Segregated concept area" />
        <StatCard label="Mapped Interactive Routes" value="60 / 60" hint="100% navigable in SPA" />
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-[#E4E5DC] bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['all', 'All Portals'],
              ['public', 'A: Public (14)'],
              ['commerce', 'B: Ecommerce (7)'],
              ['customer', 'C: Customer (7)'],
              ['distributor', 'D: Distributor (15)'],
              ['admin', 'E: Admin (17)'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setPortalFilter(key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
                portalFilter === key
                  ? 'bg-[#285B3B] text-white'
                  : 'bg-[#F5F1E5] text-[#252B25] hover:bg-[#EAE3D0]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-[#7D857B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter SC ID, title, route..."
              aria-label="Filter canonical screen inventory"
              className="rounded-lg border border-[#CFD2C4] bg-white pl-9 pr-3 py-1.5 text-xs text-[#252B25]"
            />
          </div>
          <select
            value={scopeFilter}
            onChange={(e) => setScopeFilter(e.target.value as 'all' | ScopeFlag)}
            aria-label="Filter by scope flag"
            className="rounded-lg border border-[#CFD2C4] bg-white px-2.5 py-1.5 text-xs text-[#252B25]"
          >
            <option value="all">All Scopes</option>
            <option value="E">Scope E (Ecommerce)</option>
            <option value="B">Scope B (Baseline)</option>
            <option value="X">Scope X (Optional Ext.)</option>
          </select>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-[#E4E5DC] bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#E4E5DC] bg-[#F7F7F3] text-xs uppercase text-[#5A6258]">
            <tr>
              <th className="px-4 py-3">ID</th>
              <th className="px-4 py-3">Canonical PRD Screen</th>
              <th className="px-4 py-3">Portal</th>
              <th className="px-4 py-3">Scope</th>
              <th className="px-4 py-3">Layout Family</th>
              <th className="px-4 py-3">Route</th>
              <th className="px-4 py-3 text-right">Open</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E5DC]">
            {filtered.map((screen) => {
              const target = resolveRunnableRoute(screen.proposedRoute);
              return (
                <tr key={screen.id} className="hover:bg-[#FAF8F2]">
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-[#1D472D] whitespace-nowrap">
                    {screen.id}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-[#1D472D]">{screen.name}</p>
                    <p className="text-xs text-[#5A6258]">{screen.requiredBehaviour}</p>
                  </td>
                  <td className="px-4 py-3 text-xs capitalize text-[#252B25]">
                    {screen.portal}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge
                      label={screen.isOptionalExtension ? 'Optional (X)' : `Scope ${screen.scope}`}
                      tone={screen.isOptionalExtension ? 'warning' : 'success'}
                    />
                  </td>
                  <td className="px-4 py-3 text-xs text-[#5A6258]">{screen.layoutFamily}</td>
                  <td className="px-4 py-3 font-mono text-xs text-[#5A6258]">
                    {screen.proposedRoute}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button size="sm" variant="outline" onClick={() => navigate(target)}>
                      <span>Open</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between rounded-xl border border-[#E4E5DC] bg-[#F5F1E5] px-5 py-4 text-xs text-[#1D472D]">
        <span className="flex items-center gap-2 font-medium">
          <CheckCircle2 className="w-4 h-4 text-[#285B3B]" />
          <span>Showing {filtered.length} of {SCREEN_REGISTRY.length} PRD v4.2 canonical screens.</span>
        </span>
        <span className="flex items-center gap-1.5 text-[#5A6258]">
          <Layers className="w-3.5 h-3.5" />
          <span>7 Optional (X) screens segregated from baseline portal menus</span>
        </span>
      </div>
    </div>
  );
}
