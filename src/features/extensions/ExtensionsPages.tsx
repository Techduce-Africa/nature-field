import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Boxes,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Layers,
  Minus,
  Package,
  Plus,
  ShoppingCart,
} from 'lucide-react';
import { useAppState } from '../../app/AppStateContext';
import { useRouter } from '../../app/router';
import { NotFoundRecovery } from '../../components/shared';
import {
  Breadcrumbs,
  Button,
  GovernanceBanner,
  PageHeader,
  StatCard,
  StatusBadge,
  toneForStatus,
} from '../../components/ui';
import { formatNgn } from '../../utils/commerce';

declare const __NF_INSPECTOR__: boolean;

const CASE_PACK_SIZE = 12;
const MINIMUM_BULK_CARTONS = 5;

function getWholesaleUnitRateNgn(retailPrice: number, cartons: number): number {
  const factor = cartons >= 20 ? 0.78 : cartons >= 5 ? 0.85 : 0.92;
  return Math.round(retailPrice * factor);
}

// SC-031 Wholesale Shop (X)
export function WholesaleShopXPage() {
  const { navigate } = useRouter();
  const { products, wholesaleRulesX } = useAppState();
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter(
      (p) =>
        p.published &&
        (!q || p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q))
    );
  }, [products, search]);

  return (
    <div className="space-y-6">
      <PageHeader
        screenId="SC-031"
        scope="X"
        title="Wholesale Shop (Optional Extension Concept)"
        subtitle="Segregated private B2B wholesale catalogue preview displaying case-pack structure and illustrative tier bands."
        actions={
          <Button variant="secondary" onClick={() => navigate('/extensions/bulk-cart')}>
            <ShoppingCart className="w-4 h-4" />
            <span>Open Bulk Cart</span>
          </Button>
        }
      />

      <GovernanceBanner
        tone="warning"
        title="Optional Scope Flag (X) — Not Baseline Scope"
        message="Wholesale case-pack pricing, MOQ carton minimums, and B2B price tiers shown here are illustrative concepts excluded from baseline distributor portal navigation unless explicitly signed off by New Nature Beauty Cosmetics Ltd."
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {wholesaleRulesX.map((rule) => (
          <div key={rule.id} className="rounded-xl border border-[#F2B8B5] bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-sm text-[#1D472D]">{rule.tierName}</span>
              <StatusBadge label={rule.status} tone="warning" />
            </div>
            <p className="mt-1.5 text-xs text-[#5A6258]">
              Proposed MOQ: <span className="font-mono font-semibold">{rule.moqCartons} cartons</span> · {rule.illustrativeDiscountNote}
            </p>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter wholesale case SKUs..."
          aria-label="Filter wholesale case SKUs"
          className="w-full max-w-sm rounded-lg border border-[#CFD2C4] bg-white px-3.5 py-2 text-sm text-[#252B25]"
        />
        <span className="text-xs text-[#5A6258]">
          Showing {filtered.length} case-pack concept SKUs (12 units / carton illustrative)
        </span>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((product) => {
          const baseVariant = product.variants[0];
          const cartonRate = getWholesaleUnitRateNgn(baseVariant.illustrativePriceNgn, 5) * CASE_PACK_SIZE;
          return (
            <div
              key={product.id}
              className="flex flex-col rounded-2xl border border-[#E4E5DC] bg-white p-4 shadow-xs"
            >
              <div className="aspect-[4/3] overflow-hidden rounded-xl bg-[#F5F1E5]">
                <img
                  src={product.image}
                  alt={product.name}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="mt-3 flex-1 space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[11px] text-[#5A6258]">
                  <span>{product.category}</span>
                  <span className="font-mono">{baseVariant.sku}-CS{CASE_PACK_SIZE}</span>
                </div>
                <h3 className="font-editorial text-lg font-semibold text-[#1D472D]">
                  {product.name}
                </h3>
                <p className="text-xs text-[#5A6258]">
                  Case Pack: {CASE_PACK_SIZE} x {baseVariant.label} · Tier A MOQ: {MINIMUM_BULK_CARTONS} cartons
                </p>
                <p className="pt-1 font-mono text-base font-semibold text-[#1D472D] tabular-nums">
                  {formatNgn(cartonRate)} / carton <span className="text-xs font-normal text-[#5A6258]">(Illustrative)</span>
                </p>
              </div>
              <div className="mt-4 flex gap-2">
                <Button
                  size="sm"
                  className="flex-1"
                  onClick={() => navigate(`/extensions/wholesale-product/${product.id}`)}
                >
                  Inspect Case Pack (SC-032)
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// SC-032 Wholesale Product (X)
export function WholesaleProductXPage({ id }: { id: string }) {
  const { navigate } = useRouter();
  const { products, pushToast, simulation, changePreviewBulkQuantity } = useAppState();
  const preview = __NF_INSPECTOR__ && simulation;
  const product = products.find((p) => p.id === id);
  const [selectedVariantId, setSelectedVariantId] = useState(product?.variants[0]?.id ?? '');
  const [cartons, setCartons] = useState(5);

  if (!product) {
    return (
      <NotFoundRecovery
        entityLabel="Wholesale Product"
        identifier={id}
        backLabel="Wholesale Shop (X)"
        backRoute="/extensions/wholesale-shop"
        secondaryLabel="Retail Shop"
        secondaryRoute="/shop"
      />
    );
  }

  const variant = product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0];
  const unitRate = getWholesaleUnitRateNgn(variant.illustrativePriceNgn, cartons);
  const cartonPrice = unitRate * CASE_PACK_SIZE;
  const lineTotal = cartonPrice * cartons;
  const moqMet = cartons >= MINIMUM_BULK_CARTONS;

  return (
    <div className="space-y-6">
      <Breadcrumbs
        onNavigate={navigate}
        items={[
          { label: 'Wholesale Shop (X)', to: '/extensions/wholesale-shop' },
          { label: product.name },
        ]}
      />

      <PageHeader
        screenId="SC-032"
        scope="X"
        title={`${product.name} — Case Pack Specification`}
        subtitle="Illustrative case-pack configuration, MOQ threshold, and tier breakdown (Optional Extension X)."
      />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#E4E5DC] bg-[#F5F1E5] p-6">
          <img
            src={product.image}
            alt={product.name}
            className="mx-auto aspect-[4/3] w-full max-w-md rounded-xl object-cover"
          />
          <p className="mt-3 text-center text-xs text-[#5A6258]">
            Illustrative packaging reference · Master carton label &amp; barcode specification TBC
          </p>
        </div>

        <div className="space-y-5 rounded-2xl border border-[#E4E5DC] bg-white p-6">
          <div>
            <StatusBadge label="Optional Extension Concept (X)" tone="warning" />
            <h2 className="mt-2 font-editorial text-2xl font-semibold text-[#1D472D]">
              {product.name}
            </h2>
            <p className="mt-1 text-xs font-mono text-[#5A6258]">
              Master Case SKU: {variant.sku}-CS{CASE_PACK_SIZE} ({CASE_PACK_SIZE} units/carton)
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#5A6258] mb-2">
              Select Unit Size Configuration
            </p>
            <div className="flex flex-wrap gap-2">
              {product.variants.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setSelectedVariantId(v.id)}
                  className={`rounded-lg border px-3 py-2 text-xs font-medium cursor-pointer ${
                    v.id === variant.id
                      ? 'border-[#285B3B] bg-[#285B3B] text-white'
                      : 'border-[#CFD2C4] bg-white text-[#252B25] hover:bg-[#F5F1E5]'
                  }`}
                >
                  {v.label} ({formatNgn(v.illustrativePriceNgn)} retail ref)
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#E4E5DC] bg-[#F7F7F3] p-4 space-y-2 text-xs">
            <p className="font-semibold text-[#1D472D]">Illustrative Carton Tier Schedule (Unapproved)</p>
            <div className="flex justify-between">
              <span>Sample Pack (1–4 cartons, below MOQ)</span>
              <span className="font-mono">{formatNgn(getWholesaleUnitRateNgn(variant.illustrativePriceNgn, 1) * CASE_PACK_SIZE)} / ctn</span>
            </div>
            <div className="flex justify-between">
              <span>Tier A — Starter Salon (5–19 cartons)</span>
              <span className="font-mono font-semibold text-[#1D472D]">{formatNgn(getWholesaleUnitRateNgn(variant.illustrativePriceNgn, 5) * CASE_PACK_SIZE)} / ctn</span>
            </div>
            <div className="flex justify-between">
              <span>Tier B — Regional Bulk (20+ cartons)</span>
              <span className="font-mono font-semibold text-[#1D472D]">{formatNgn(getWholesaleUnitRateNgn(variant.illustrativePriceNgn, 20) * CASE_PACK_SIZE)} / ctn</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#E4E5DC] pt-4">
            <div>
              <label htmlFor="case-qty" className="block text-xs font-medium text-[#5A6258]">
                Carton Quantity (MOQ: {MINIMUM_BULK_CARTONS})
              </label>
              <div className="mt-1.5 inline-flex items-center rounded-lg border border-[#CFD2C4]">
                <button
                  type="button"
                  onClick={() => setCartons((c) => Math.max(1, c - 1))}
                  aria-label="Decrease cartons"
                  className="p-2 text-[#252B25] hover:bg-[#F5F1E5] cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <input
                  id="case-qty"
                  type="number"
                  min={1}
                  max={100}
                  value={cartons}
                  onChange={(e) => setCartons(Math.max(1, Number(e.target.value) || 1))}
                  className="w-16 text-center text-sm font-mono font-semibold text-[#1D472D] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setCartons((c) => Math.min(100, c + 1))}
                  aria-label="Increase cartons"
                  className="p-2 text-[#252B25] hover:bg-[#F5F1E5] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="text-right">
              <p className="text-xs text-[#5A6258]">Estimated Case Total ({cartons * CASE_PACK_SIZE} units)</p>
              <p className="font-mono text-xl font-semibold text-[#1D472D] tabular-nums">
                {formatNgn(lineTotal)}
              </p>
            </div>
          </div>

          {!preview && !moqMet && (
            <div className="flex items-start gap-2 rounded-lg border border-[#F7D89C] bg-[#FEF6E7] p-3 text-xs text-[#7A4606]">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>Minimum order quantity concept is {MINIMUM_BULK_CARTONS} cartons before wholesale submission is unlocked.</span>
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            <Button
              disabled={!preview && !moqMet}
              onClick={() => {
                if (preview) changePreviewBulkQuantity(product.id, variant.id, cartons);
                else pushToast('Case pack added to Bulk Cart concept', 'success', `${cartons} cartons`);
                navigate('/extensions/bulk-cart');
              }}
            >
              <Boxes className="w-4 h-4" />
              <span>Stage in Bulk Cart</span>
            </Button>
            <Button variant="outline" onClick={() => navigate('/extensions/wholesale-shop')}>
              Back to Wholesale Catalogue
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

// SC-033 Bulk Cart (X)
export function BulkCartXPage() {
  const { navigate } = useRouter();
  const { products, pushToast, simulation, previewBulkCart, changePreviewBulkQuantity } = useAppState();
  const preview = __NF_INSPECTOR__ && simulation;
  const [conceptLines, setLines] = useState([
    { productId: 'nf-prod-01', cartons: 3 },
    { productId: 'nf-prod-02', cartons: 2 },
  ]);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const lines = preview ? previewBulkCart.map(line => ({
    productId: line.productId, variantId: line.variantId, cartons: line.quantity,
  })) : conceptLines.map(line => ({ ...line, variantId: undefined }));
  const totalCartons = lines.reduce((sum, l) => sum + l.cartons, 0);
  const moqMet = totalCartons >= MINIMUM_BULK_CARTONS;

  const detailedLines = lines.flatMap((line) => {
    const product = products.find((p) => p.id === line.productId);
    const variant = line.variantId ? product?.variants.find(v => v.id === line.variantId) : product?.variants[0];
    if (!product || !variant) return [];
    const cartonCost = getWholesaleUnitRateNgn(variant.illustrativePriceNgn, totalCartons) * CASE_PACK_SIZE;
    return [{
      ...line,
      product,
      variant,
      cartonCost,
      lineTotal: cartonCost * line.cartons,
    }];
  });

  const subtotal = detailedLines.reduce((s, l) => s + l.lineTotal, 0);
  const changeQuantity = (line: typeof detailedLines[number], delta: number) => {
    if (preview) changePreviewBulkQuantity(line.productId, line.variant.id, delta);
    else setLines(prev => prev.map(item => item.productId === line.productId
      ? { ...item, cartons: item.cartons + delta } : item).filter(item => item.cartons > 0));
  };

  return (
    <div className="space-y-6">
      <PageHeader
        screenId="SC-033"
        scope="X"
        title="Bulk Cart & Carton MOQ (Optional Extension)"
        subtitle={preview ? 'Tab-local cart. Pack sizes, discounts and totals are illustrative fixtures, not approved wholesale terms.' : 'Demonstrates interactive carton-level minimum order validation and server-side wholesale quote staging.'}
      />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          {detailedLines.map((line) => (
            <div
              key={line.variant.id}
              className="flex flex-col gap-4 rounded-2xl border border-[#E4E5DC] bg-white p-4 sm:flex-row sm:items-center"
            >
              <img
                src={line.product.image}
                alt={line.product.name}
                className="h-20 w-20 rounded-xl object-cover bg-[#F5F1E5]"
              />
              <div className="flex-1">
                <p className="font-semibold text-[#1D472D]">{line.product.name}</p>
                {preview && <p className="text-xs text-[#5A6258]">{line.variant.label}</p>}
                <p className="text-xs text-[#5A6258]">
                  {CASE_PACK_SIZE} units / carton · {formatNgn(line.cartonCost)} per carton (illustrative)
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="inline-flex items-center rounded-lg border border-[#CFD2C4]">
                  <button
                    type="button"
                    onClick={() => changeQuantity(line, -1)}
                    aria-label={`Remove carton of ${line.product.name}`}
                    className="p-2 hover:bg-[#F5F1E5] cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-3 font-mono text-sm font-semibold tabular-nums">
                    {line.cartons} ctn
                  </span>
                  <button
                    type="button"
                    onClick={() => changeQuantity(line, 1)}
                    aria-label={`Add carton of ${line.product.name}`}
                    className="p-2 hover:bg-[#F5F1E5] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
                <span className="w-28 text-right font-mono text-sm font-semibold text-[#1D472D] tabular-nums">
                  {formatNgn(line.lineTotal)}
                </span>
              </div>
            </div>
          ))}

          {lines.length === 0 && (
            <div className="rounded-2xl border border-[#E4E5DC] bg-white p-8 text-center">
              <p className="text-sm text-[#5A6258]">No wholesale cartons staged.</p>
              <Button className="mt-4" onClick={() => navigate('/extensions/wholesale-shop')}>
                Browse Wholesale Catalogue
              </Button>
            </div>
          )}
        </div>

        <aside className="h-fit rounded-2xl border border-[#E4E5DC] bg-white p-5 space-y-4">
          <h2 className="font-editorial text-lg font-semibold text-[#1D472D]">
            Bulk Order Summary (Concept)
          </h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-[#5A6258]">Total Cartons</span>
              <span className="font-mono font-semibold tabular-nums">{totalCartons} cartons</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5A6258]">{preview ? 'Illustrative MOQ' : 'Required MOQ'}</span>
              <span className="font-mono">{MINIMUM_BULK_CARTONS} cartons</span>
            </div>
            <div className="flex justify-between border-t border-[#E4E5DC] pt-2 font-semibold text-[#1D472D]">
              <span>Illustrative Subtotal</span>
              <span className="font-mono tabular-nums">{formatNgn(subtotal)}</span>
            </div>
          </div>

          {preview ? (
            <p role="status" className="text-xs text-[#5A6258]">Wholesale submission, payment and stock reservations are disabled. No order will be created.</p>
          ) : !moqMet ? (
            <div className="rounded-lg border border-[#F7D89C] bg-[#FEF6E7] p-3 text-xs text-[#7A4606]">
              Add {MINIMUM_BULK_CARTONS - totalCartons} more carton(s) to satisfy the proposed {MINIMUM_BULK_CARTONS}-carton MOQ.
            </div>
          ) : (
            <div className="rounded-lg border border-[#B7E4C7] bg-[#ECFDF3] p-3 text-xs text-[#156839] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Minimum {MINIMUM_BULK_CARTONS}-carton threshold satisfied.</span>
            </div>
          )}

          <Button
            className="w-full"
            disabled={preview || !moqMet || lines.length === 0}
            onClick={() => {
              const ref = `NF-BULK-X-${Math.floor(100 + Math.random() * 899)}`;
              setSubmittedRef(ref);
              pushToast('Concept wholesale request staged', 'success', ref);
            }}
          >
            {preview ? 'Wholesale submission disabled' : 'Submit Concept Bulk Request'}
          </Button>

          {submittedRef && (
            <div className="rounded-lg border border-[#E4E5DC] bg-[#F5F1E5] p-3 text-xs text-[#1D472D]">
              Concept reference created: <span className="font-mono font-semibold">{submittedRef}</span> (demo only — requires Optional X backend approval).
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

// SC-041 Resources (X)
export function ResourcesXPage() {
  const { pushToast } = useAppState();
  const kits = [
    { id: 'kit-01', title: 'Salon Consultation Checklist (Draft Kit)', format: 'PDF Template · TBC', size: '1.2 MB (Concept)' },
    { id: 'kit-02', title: 'Approved Social Display Guidelines', format: 'Brand Spec · Pending Logo Lock', size: '3.4 MB (Concept)' },
    { id: 'kit-03', title: 'Washday Merchandising Display Card', format: 'Print Layout · Concept', size: '2.1 MB (Concept)' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        screenId="SC-041"
        scope="X"
        title="Distributor Resources & Toolkits (Optional Extension)"
        subtitle="Segregated concept repository for partner training decks and approved brand assets."
      />
      <GovernanceBanner
        tone="warning"
        title="Optional Extension (X)"
        message="Downloadable marketing kits require formal brand artwork approval and legal claim sign-off before distribution."
      />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {kits.map((kit) => (
          <div key={kit.id} className="rounded-2xl border border-[#E4E5DC] bg-white p-5 space-y-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F5F1E5] text-[#285B3B]">
              <Layers className="w-5 h-5" />
            </div>
            <h3 className="font-editorial text-lg font-semibold text-[#1D472D]">{kit.title}</h3>
            <p className="text-xs text-[#5A6258]">{kit.format} · {kit.size}</p>
            <Button
              size="sm"
              variant="outline"
              onClick={() => pushToast('Concept asset placeholder only', 'info', 'Real brand files pending client delivery')}
            >
              <Download className="w-3.5 h-3.5" />
              <span>Preview Placeholder</span>
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}

// SC-050 Wholesale Rules (X)
export function WholesaleRulesXPage() {
  const { wholesaleRulesX } = useAppState();
  return (
    <div className="space-y-6">
      <PageHeader
        screenId="SC-050"
        scope="X"
        title="Wholesale Rules Configuration (Optional Extension)"
        subtitle="Admin governance concept for versioned case-pack tiers and minimum carton quantities."
      />
      <GovernanceBanner
        tone="warning"
        title="Optional Scope (X)"
        message="Wholesale rules require separate commercial approval and Finance sign-off prior to backend implementation."
      />
      <div className="overflow-x-auto rounded-2xl border border-[#E4E5DC] bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#E4E5DC] bg-[#F7F7F3] text-xs uppercase text-[#5A6258]">
            <tr>
              <th className="px-4 py-3">Tier Name</th>
              <th className="px-4 py-3">MOQ Cartons</th>
              <th className="px-4 py-3">Version</th>
              <th className="px-4 py-3">Commercial Note</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E5DC]">
            {wholesaleRulesX.map((rule) => (
              <tr key={rule.id}>
                <td className="px-4 py-3.5 font-medium text-[#1D472D]">{rule.tierName}</td>
                <td className="px-4 py-3.5 font-mono tabular-nums">{rule.moqCartons}</td>
                <td className="px-4 py-3.5 font-mono text-xs">{rule.version}</td>
                <td className="px-4 py-3.5 text-xs text-[#5A6258]">{rule.illustrativeDiscountNote}</td>
                <td className="px-4 py-3.5">
                  <StatusBadge label={rule.status} tone="warning" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// SC-051 Bulk Orders (X)
export function BulkOrdersXPage() {
  const { bulkOrdersX } = useAppState();
  return (
    <div className="space-y-6">
      <PageHeader
        screenId="SC-051"
        scope="X"
        title="Bulk Orders Queue (Optional Extension)"
        subtitle="Segregated operations queue concept for multi-carton B2B wholesale orders."
      />
      <div className="overflow-x-auto rounded-2xl border border-[#E4E5DC] bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#E4E5DC] bg-[#F7F7F3] text-xs uppercase text-[#5A6258]">
            <tr>
              <th className="px-4 py-3">Reference</th>
              <th className="px-4 py-3">Distributor Account</th>
              <th className="px-4 py-3">Cartons</th>
              <th className="px-4 py-3">Illustrative Value</th>
              <th className="px-4 py-3">Concept Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E5DC]">
            {bulkOrdersX.map((row) => (
              <tr key={row.id}>
                <td className="px-4 py-3.5 font-mono text-xs font-semibold text-[#1D472D]">
                  {row.reference}
                </td>
                <td className="px-4 py-3.5">{row.distributorName}</td>
                <td className="px-4 py-3.5 font-mono tabular-nums">{row.cartonsCount} cartons</td>
                <td className="px-4 py-3.5 font-mono tabular-nums">
                  {formatNgn(row.illustrativeTotalNgn)}
                </td>
                <td className="px-4 py-3.5">
                  <StatusBadge label={row.status} tone={toneForStatus(row.status)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// SC-057 Distributor Activity Reports (X)
export function DistributorActivityReportsXPage() {
  const { distributors, pushToast } = useAppState();
  return (
    <div className="space-y-6">
      <PageHeader
        screenId="SC-057"
        scope="X"
        title="Distributor Activity & Cohort Reports (Optional Extension)"
        subtitle="Segregated analytics concept for territory cohorts and CSV export formatting."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => pushToast('CSV export concept only', 'info', 'Backend report endpoint scoped under Optional X')}
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Export Cohort CSV (Concept)</span>
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Sample Active Partners" value={distributors.filter((d) => d.status === 'Active').length} />
        <StatCard label="Pending KYC Cohort" value={distributors.filter((d) => d.status === 'Pending KYC').length} />
        <StatCard label="Territories Sampled" value={4} hint="Lagos, Enugu, Kaduna, Oyo (Illustrative)" />
      </div>

      <div className="rounded-2xl border border-[#E4E5DC] bg-white p-6">
        <h2 className="font-editorial text-lg font-semibold text-[#1D472D] flex items-center gap-2">
          <Package className="w-5 h-5 text-[#285B3B]" />
          <span>Territory Cohort Matrix (Illustrative Concept)</span>
        </h2>
        <div className="mt-4 space-y-3">
          {distributors.map((d) => (
            <div key={d.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E4E5DC] p-3.5 text-sm">
              <div>
                <p className="font-semibold text-[#1D472D]">{d.businessName}</p>
                <p className="text-xs text-[#5A6258]">{d.territory} · Joined {d.joinedAt}</p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge label={`Level ${d.level}`} tone="info" />
                <StatusBadge label={d.status} tone={toneForStatus(d.status)} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
