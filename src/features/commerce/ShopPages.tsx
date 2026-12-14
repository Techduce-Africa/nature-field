import { useEffect, useState } from 'react';
import { Check, Minus, Plus, Search, ShoppingBag, SlidersHorizontal } from 'lucide-react';
import { useAppState } from '../../app/AppStateContext';
import { useRouter } from '../../app/router';
import { ProductCard } from '../../components/ProductCard';
import type { Product } from '../../types';
import { NotFoundRecovery } from '../../components/shared';
import {
  Breadcrumbs,
  Button,
  EmptyState,
  GovernanceBanner,
  PageHeader,
  StatusBadge,
  inputClassName,
} from '../../components/ui';
import {
  SortOption,
  filterAndSortProducts,
  formatNgn,
  getDefaultVariant,
} from '../../utils/commerce';

declare const __NF_DEMO__: boolean;
declare const __NF_INSPECTOR__: boolean;

function isLocalPreview(simulation: boolean) {
  return __NF_DEMO__ || (__NF_INSPECTOR__ && simulation);
}

const CATEGORIES = [
  'All',
  'Organic',
  'Hair Shampoo',
  'Hair Conditioner',
  'Hair Cream',
  'Styling & Care',
];

const CATEGORY_DESCRIPTIONS: Record<string, string> = {
  Organic: 'Botanical care and scalp-focused products for daily moisture and a considered routine.',
  'Hair Shampoo': 'Cleanse, soften and refresh natural, relaxed or chemically treated hair.',
  'Hair Conditioner': 'Moisturise, soften and detangle with leave-in or rinse-out conditioner options.',
  'Hair Cream': 'Nourish the scalp and support daily moisture and styling.',
  'Styling & Care': 'Define and maintain natural hair with controlled, everyday styling care.',
};

const HAIR_NEEDS = [
  'All',
  'Dry Scalp',
  'Dryness',
  'Moisture Balance',
  'Protective Styles',
  'Coily & Curly Hair',
  'LOC Method',
  'Detangling',
];

export interface ConnectedCatalogue {
  products: Product[];
  addToCart: (productId: string, variantId: string, quantity: number) => void;
  orderingEnabled: boolean;
  pendingVariantId: string | null;
  query: string;
}

// Shared Catalogue Experience for SC-015 (Shop) & SC-016 (Category)
export function ShopCataloguePage({ initialCategory, connected }: { initialCategory?: string; connected?: ConnectedCatalogue }) {
  const state = useAppState();
  const { products, addToCart, simulation } = connected ? { ...state, products: connected.products, addToCart: connected.addToCart } : state;
  const { search, navigate } = useRouter();
  const orderingEnabled = connected ? connected.orderingEnabled : isLocalPreview(simulation);
  const categories = [...new Set([...CATEGORIES, ...products.map(p => p.category).filter(Boolean)])];
  const priceLimit = connected ? Math.max(10000, ...products.flatMap(p => p.variants.map(v => Math.ceil(v.illustrativePriceNgn / 1000) * 1000))) : 10000;

  const [query, setQuery] = useState(connected?.query ?? '');
  const [category, setCategory] = useState(initialCategory ?? 'All');
  const [hairNeed, setHairNeed] = useState('All');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [maxPrice, setMaxPrice] = useState<number>(priceLimit);
  const [sortBy, setSortBy] = useState<SortOption>(connected ? 'name-asc' : 'featured');
  const [page, setPage] = useState(1);
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  useEffect(() => {
    setCategory(initialCategory ?? 'All');
    setPage(1);
  }, [initialCategory]);

  useEffect(() => setMaxPrice(priceLimit), [priceLimit]);

  useEffect(() => {
    if (search.includes('focus=needs')) {
      setShowMobileFilters(true);
    }
  }, [search]);

  const filtered = filterAndSortProducts(products, {
    query,
    category,
    hairNeed,
    inStockOnly,
    maxPriceNgn: maxPrice,
    sortBy,
  });

  const perPage = 6;
  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * perPage, safePage * perPage);

  const resetFilters = () => {
    setQuery('');
    setCategory(initialCategory ?? 'All');
    setHairNeed('All');
    setInStockOnly(false);
    setMaxPrice(priceLimit);
    setSortBy(connected ? 'name-asc' : 'featured');
    setPage(1);
  };

  const isCategoryScreen = Boolean(initialCategory);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <Breadcrumbs
        items={
          isCategoryScreen
            ? [
                { label: 'Home', to: '/' },
                { label: 'Shop', to: '/shop' },
                { label: initialCategory! },
              ]
            : [{ label: 'Home', to: '/' }, { label: 'Shop' }]
        }
        onNavigate={navigate}
      />

      <PageHeader
        screenId={isCategoryScreen ? 'SC-016' : 'SC-015'}
        scope="E"
        title={isCategoryScreen ? `${initialCategory}` : 'Natural care, thoughtfully made'}
        subtitle="Explore the Nature Field collection by haircare need, formula and everyday routine."
        actions={
          <Button
            variant="outline"
            size="sm"
            className="lg:hidden"
            onClick={() => setShowMobileFilters((v) => !v)}
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>{showMobileFilters ? 'Hide Filters' : 'Filters'}</span>
          </Button>
        }
      />

      {isCategoryScreen && (
        <section className="mb-8 border-y border-[#E4E5DC] py-6">
          <p className="max-w-2xl text-sm leading-7 text-[#5A6258]">
            {CATEGORY_DESCRIPTIONS[String(initialCategory)] ??
              'Explore the Nature Field collection for your routine.'}
          </p>
        </section>
      )}

      {!isCategoryScreen && (
        <section className="relative isolate mb-10 overflow-hidden rounded-[16px] bg-[#1D472D] text-white">
          <img
            src="/assets/revamp/nf-source-1.jpg"
            alt=""
            className="absolute inset-0 -z-10 h-full w-full object-cover object-[65%_35%]"
          />
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(16,43,28,0.96)_0%,rgba(16,43,28,0.88)_45%,rgba(16,43,28,0.35)_100%)]" />
          <div className="px-6 py-8 sm:px-10 sm:py-9">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#A4B07C]">
              Shop the collection
            </p>
            <h2 className="mt-3 max-w-lg font-editorial text-4xl font-medium leading-[1.06] sm:text-5xl">
              Care for every part of your washday.
            </h2>
            <p className="mt-5 max-w-lg text-sm leading-7 text-[#DDE5D5]">
              Cleanse, condition, treat and style with products selected for natural, relaxed and protective hair routines.
            </p>
          </div>
        </section>
      )}

      <div className="mb-8 grid grid-cols-2 gap-px overflow-hidden rounded-[12px] bg-[#E4E5DC] sm:grid-cols-3 lg:grid-cols-6">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => {
              cat === 'All' ? navigate('/shop') : navigate(`/shop/category/${encodeURIComponent(cat)}`);
            }}
            className={`min-h-20 bg-white px-3 py-4 text-sm font-semibold transition-colors hover:bg-[#F5F1E5] ${
              category === cat ? 'text-[#285B3B]' : 'text-[#3F463D]'
            }`}
          >
            {cat === 'All' ? 'All care' : cat}
          </button>
        ))}
      </div>

      {isCategoryScreen && (
        <div className="mb-6 flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() =>
                cat === 'All'
                  ? navigate('/shop')
                  : navigate(`/shop/category/${encodeURIComponent(cat)}`)
              }
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                category === cat
                  ? 'border-[#285B3B] bg-[#285B3B] text-white'
                  : 'border-[#E4E5DC] bg-white hover:bg-[#F5F1E5]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[260px_1fr]">
        {/* Filter Sidebar */}
        <aside
          className={`${
            showMobileFilters ? 'block' : 'hidden'
          } lg:block space-y-6 rounded-2xl border border-[#E4E5DC] bg-white p-5 h-fit`}
        >
          <div className="flex items-center justify-between border-b border-[#E4E5DC] pb-3">
            <h2 className="text-sm font-semibold text-[#1D472D]">Filter Products</h2>
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-medium text-[#C34740] hover:underline cursor-pointer"
            >
              Reset
            </button>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6F734B]">Category</p>
            <div className="space-y-1">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setCategory(cat);
                    setPage(1);
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                    category === cat
                      ? 'bg-[#F5F1E5] text-[#1D472D] font-semibold'
                      : 'text-[#5A6258] hover:bg-[#F7F7F3]'
                  }`}
                >
                  <span>{cat}</span>
                  {category === cat && <Check className="w-3.5 h-3.5 text-[#285B3B]" />}
                </button>
              ))}
            </div>
          </div>

          {(!connected || products.some(p => p.hairNeeds.length)) && <div className="space-y-2 border-t border-[#E4E5DC] pt-4">
            <label
              htmlFor="shop-hair-need"
              className="block text-xs font-semibold uppercase tracking-wider text-[#6F734B]"
            >
              Haircare Need
            </label>
            <select
              id="shop-hair-need"
              value={hairNeed}
              onChange={(e) => {
                setHairNeed(e.target.value);
                setPage(1);
              }}
              className={inputClassName}
            >
              {HAIR_NEEDS.map((need) => (
                <option key={need} value={need}>
                  {need}
                </option>
              ))}
            </select>
          </div>}

          <div className="space-y-2 border-t border-[#E4E5DC] pt-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold uppercase tracking-wider text-[#6F734B]">
                Max Starting Price
              </span>
              <span className="font-mono font-semibold text-[#1D472D]">
                {formatNgn(maxPrice)}
              </span>
            </div>
            <input
              type="range"
              min={connected ? 0 : 2500}
              max={priceLimit}
              step={500}
              value={maxPrice}
              onChange={(e) => {
                setMaxPrice(Number(e.target.value));
                setPage(1);
              }}
              className="w-full accent-[#285B3B]"
              aria-label="Maximum product starting price"
            />
          </div>

          <div className="border-t border-[#E4E5DC] pt-4">
            <label className="flex items-center gap-2.5 text-xs font-medium text-[#252B25] cursor-pointer">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => {
                  setInStockOnly(e.target.checked);
                  setPage(1);
                }}
                className="accent-[#285B3B]"
              />
              <span>In stock items only</span>
            </label>
          </div>
        </aside>

        {/* Main Grid Area */}
        <div className="space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-[#E4E5DC] bg-white p-3.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#5A6258] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search products, needs, or SKU (e.g. 0003-6)..."
                aria-label="Filter shop products"
                className={`${inputClassName} pl-9`}
              />
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <span className="text-xs text-[#5A6258] whitespace-nowrap">
                <strong className="text-[#1D472D] font-mono">{filtered.length}</strong> products
              </span>
              <select
                aria-label="Sort products"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="rounded-lg border border-[#CFD2C4] bg-white px-3 py-2 text-xs font-medium text-[#252B25] focus:border-[#285B3B] focus:outline-none"
              >
                {!connected && <option value="featured">Sort: Featured</option>}
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="name-asc">Name: A to Z</option>
              </select>
            </div>
          </div>

          {paged.length === 0 ? (
            <EmptyState
              icon={<Search className="w-5 h-5" />}
              title="No matching products found"
              description="Try clearing your search term, raising the price slider, or switching categories."
              actionLabel="Reset All Filters"
              onAction={resetFilters}
            />
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {paged.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onOpen={(slug) => navigate(`/product/${slug}`)}
                  onAddToCart={(pid, vid) => addToCart(pid, vid, 1)}
                  orderingEnabled={orderingEnabled}
                  pendingVariantId={connected?.pendingVariantId}
                />
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-2">
              <Button
                size="sm"
                variant="outline"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setPage(n)}
                  className={`h-9 w-9 rounded-lg text-xs font-mono font-semibold cursor-pointer ${
                    n === safePage
                      ? 'bg-[#285B3B] text-white'
                      : 'border border-[#E4E5DC] bg-white text-[#252B25] hover:bg-[#F5F1E5]'
                  }`}
                >
                  {n}
                </button>
              ))}
              <Button
                size="sm"
                variant="outline"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// SC-017 Product Detail
export function ProductDetailPage({ slug, connected }: { slug: string; connected?: ConnectedCatalogue }) {
  const state = useAppState();
  const { products, addToCart, simulation } = connected ? { ...state, products: connected.products, addToCart: connected.addToCart } : state;
  const { navigate } = useRouter();
  const orderingEnabled = connected ? connected.orderingEnabled : isLocalPreview(simulation);

  const product = products.find((p) => p.slug === slug);

  const [selectedVariantId, setSelectedVariantId] = useState(
    () => (product?.variants.length ? getDefaultVariant(product).id : '')
  );
  const [qty, setQty] = useState(1);
  const [activeImage, setActiveImage] = useState(() => product?.image ?? '');
  const [activeTab, setActiveTab] = useState<'description' | 'ingredients' | 'usage'>('description');

  useEffect(() => {
    if (!product?.variants.length) return;
    const v = getDefaultVariant(product);
    setSelectedVariantId(v.id);
    setQty(1);
    setActiveImage(product.image);
  }, [product]);

  if (!product?.variants.length) {
    return (
      <NotFoundRecovery
        entityLabel="Product"
        identifier={slug}
        backLabel="Browse Shop"
        backRoute="/shop"
        secondaryLabel="Go to Homepage"
        secondaryRoute="/"
      />
    );
  }

  const defaultVariant = getDefaultVariant(product);
  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? defaultVariant;
  const related = products
    .filter((p) => p.published && p.id !== product.id)
    .slice(0, 3);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-12">
      <Breadcrumbs
        items={[
          { label: 'Home', to: '/' },
          { label: 'Shop', to: '/shop' },
          {
            label: product.category,
            to: `/shop/category/${encodeURIComponent(product.category)}`,
          },
          { label: product.name },
        ]}
        onNavigate={navigate}
      />

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Gallery */}
        <div className="lg:col-span-6 space-y-4">
          <div className="overflow-hidden rounded-2xl border border-[#E4E5DC] bg-[#F5F1E5] aspect-[4/3] p-5 flex items-center justify-center">
            <img
              src={activeImage}
              alt={`${product.name} visual`}
              onError={(event) => {
                event.currentTarget.onerror = null;
                event.currentTarget.src = '/assets/revamp/nf-product-image-gap.svg';
              }}
              className="h-full w-auto max-w-full rounded-xl object-contain shadow-sm ring-1 ring-black/8"
            />
          </div>
          <div className="flex flex-wrap gap-3">
            {product.gallery.map((imgUrl, idx) => (
              <button
                key={`${imgUrl}-${idx}`}
                type="button"
                onClick={() => setActiveImage(imgUrl)}
                className={`h-20 w-20 overflow-hidden rounded-xl border bg-[#F5F1E5] cursor-pointer ${
                  activeImage === imgUrl
                    ? 'border-2 border-[#285B3B]'
                    : 'border-[#E4E5DC] hover:border-[#A4B07C]'
                }`}
              >
                <img src={imgUrl} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        </div>

        {/* Contiguous Purchase Module */}
        <div className="lg:col-span-6">
          <div className="rounded-2xl border border-[#E4E5DC] bg-white p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A6258]">
              <span className="font-mono font-medium text-[#285B3B]">SKU: {selectedVariant.sku}</span>
              <StatusBadge
                label={
                  selectedVariant.inStock
                    ? 'Catalogue availability: In Stock'
                    : 'Out of Stock'
                }
                tone={selectedVariant.inStock ? 'success' : 'danger'}
              />
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6F734B]">
                {product.category}
              </p>
              <h1 className="mt-1 font-editorial text-3xl font-semibold text-[#1D472D]">
                {product.name}
              </h1>
              <p className="mt-2 text-sm text-[#5A6258]">{product.shortSummary}</p>
            </div>

            <div className="border-y border-[#E4E5DC] py-4">
              <p className="font-mono text-3xl font-semibold text-[#1D472D] tabular-nums">
                {selectedVariant.retailAvailable === false ? 'Not sold online' : formatNgn(selectedVariant.illustrativePriceNgn)}
              </p>
              <p className="mt-0.5 text-xs text-[#5A6258]">
                {connected ? 'Unit price · Delivery charges and available payment methods appear at checkout' : 'Illustrative unit price · Online ordering and delivery estimates are unavailable'}
              </p>
            </div>

            {/* Variants */}
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#5A6258]">
                Select Size / Variant
              </p>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedVariantId(v.id)}
                    className={`rounded-lg border px-4 py-2 text-xs font-medium cursor-pointer ${
                      selectedVariant.id === v.id
                        ? 'border-[#285B3B] bg-[#285B3B] text-white'
                        : 'border-[#CFD2C4] bg-white text-[#252B25] hover:bg-[#F5F1E5]'
                    }`}
                  >
                    {v.label}, {v.retailAvailable === false ? 'Not sold online' : formatNgn(v.illustrativePriceNgn)}
                  </button>
                ))}
              </div>
            </div>

            {orderingEnabled ? (
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <div className="inline-flex items-center rounded-lg border border-[#CFD2C4] bg-white">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="p-2.5 text-[#252B25] hover:bg-[#F5F1E5] cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-10 text-center font-mono text-sm font-semibold tabular-nums">
                    {qty}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(20, q + 1))}
                    aria-label="Increase quantity"
                    className="p-2.5 text-[#252B25] hover:bg-[#F5F1E5] cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                <Button
                  size="lg"
                  className="flex-1"
                  disabled={!selectedVariant.inStock || connected?.pendingVariantId === selectedVariant.id}
                  onClick={() => addToCart(product.id, selectedVariant.id, qty)}
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>{selectedVariant.inStock ? 'Add to Shopping Bag' : 'Currently Out of Stock'}</span>
                </Button>
              </div>
            ) : (
              <div role="status" className="rounded-xl border border-[#E4E5DC] bg-[#F7F7F3] p-4">
                <p className="text-sm font-semibold text-[#1D472D]">Online ordering is unavailable</p>
                <p className="mt-1 text-xs leading-5 text-[#5A6258]">
                  {connected ? 'Ordering is currently closed. You can browse the catalogue and contact us for help.' : 'Product prices and catalogue availability are illustrative. No order can be placed here.'}
                </p>
                <a
                  href={`mailto:info@naturefield.com.ng?subject=${encodeURIComponent(`Question about ${product.name}`)}`}
                  className="mt-3 inline-flex min-h-11 items-center font-semibold text-[#285B3B] underline underline-offset-4"
                >
                  Email a product enquiry
                </a>
              </div>
            )}

            <div className="pt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A6258]">
              {!!product.hairNeeds.length && <span>Hair needs: {product.hairNeeds.join(' · ')}</span>}
              {orderingEnabled && <button
                type="button"
                onClick={() => navigate('/cart')}
                className="font-semibold text-[#285B3B] hover:underline cursor-pointer"
              >
                View Cart →
              </button>}
            </div>
          </div>
        </div>
      </div>

      {/* Product Information Tabs */}
      <div className="rounded-2xl border border-[#E4E5DC] bg-white p-6 sm:p-8">
        <div className="flex flex-wrap gap-2 border-b border-[#E4E5DC] pb-4 mb-5">
          {[
            { id: 'description' as const, label: 'Description' },
            { id: 'ingredients' as const, label: 'Ingredients (TBC)' },
            { id: 'usage' as const, label: 'How to Use' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-[#285B3B] text-white'
                  : 'bg-[#F5F1E5] text-[#1D472D] hover:bg-[#EAE3D0]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'description' && (
          <p className="text-sm leading-relaxed text-[#3F463D] max-w-3xl">{product.description}</p>
        )}
        {activeTab === 'ingredients' && (
          <div className="space-y-3 max-w-3xl">
            <p className="text-sm text-[#3F463D]">{product.ingredientsNote}</p>
            {!connected && <GovernanceBanner
              title="Ingredient Governance"
              message="No unverified clinical, medical, or regulatory claims may be published prior to client formulation sign-off."
            />}
          </div>
        )}
        {activeTab === 'usage' && (
          <ol className="list-decimal pl-5 space-y-2 text-sm text-[#3F463D] max-w-3xl">
            {!product.usageSteps.length && <li>Usage guidance has not been provided yet.</li>}
            {product.usageSteps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        )}
      </div>

      {/* Related Products */}
      <section>
        <h2 className="font-editorial text-2xl font-semibold text-[#1D472D] mb-6">
          Complement Your Routine
        </h2>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          {related.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              onOpen={(s) => navigate(`/product/${s}`)}
              onAddToCart={(pid, vid) => addToCart(pid, vid, 1)}
              orderingEnabled={orderingEnabled}
              pendingVariantId={connected?.pendingVariantId}
            />
          ))}
        </div>
      </section>
    </div>
  );
}

// SC-018 Global Search
export function SearchPage() {
  const { products, articles, addToCart, simulation } = useAppState();
  const { navigate } = useRouter();
  const orderingEnabled = isLocalPreview(simulation);
  const [query, setQuery] = useState('');

  const matchingProducts = filterAndSortProducts(products, { query });
  const matchingArticles = articles.filter(
    (a) =>
      !query.trim() ||
      a.title.toLowerCase().includes(query.toLowerCase()) ||
      a.excerpt.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-8">
      <PageHeader
        screenId="SC-018"
        scope="E"
        title="Search Catalogue & Journal"
        subtitle="Find published haircare products by name, hair need, SKU, or explore wash-day guides."
      />

      <div className="relative">
        <Search className="w-5 h-5 text-[#5A6258] absolute left-4 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search e.g. Shampoo, Shea, Protective Styles, 0003-6..."
          className={`${inputClassName} pl-11 py-3.5 text-base`}
        />
      </div>

      {matchingProducts.length === 0 && matchingArticles.length === 0 ? (
        <EmptyState
          icon={<Search className="w-5 h-5" />}
          title={`No results for "${query}"`}
          description="Try searching by product type (Shampoo, Conditioner, Oil, Cream) or clear your query to browse all items."
          actionLabel="Clear Search"
          onAction={() => setQuery('')}
        />
      ) : (
        <div className="space-y-10">
          <section>
            <h2 className="font-editorial text-xl font-semibold text-[#1D472D] mb-4">
              Products ({matchingProducts.length})
            </h2>
            {matchingProducts.length === 0 ? (
              <p className="text-sm text-[#5A6258]">No matching products for this query.</p>
            ) : (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {matchingProducts.map((p) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    onOpen={(s) => navigate(`/product/${s}`)}
                    onAddToCart={(pid, vid) => addToCart(pid, vid, 1)}
                    orderingEnabled={orderingEnabled}
                  />
                ))}
              </div>
            )}
          </section>

          <section>
            <h2 className="font-editorial text-xl font-semibold text-[#1D472D] mb-4">
              Journal Articles ({matchingArticles.length})
            </h2>
            {matchingArticles.length === 0 ? (
              <p className="text-sm text-[#5A6258]">No matching educational articles.</p>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {matchingArticles.map((art) => (
                  <button
                    key={art.id}
                    type="button"
                    onClick={() => navigate(`/learn/${art.slug}`)}
                    className="rounded-xl border border-[#E4E5DC] bg-white p-4 text-left hover:border-[#A4B07C] cursor-pointer"
                  >
                    <p className="text-[11px] font-semibold uppercase text-[#6F734B]">
                      {art.category}
                    </p>
                    <p className="mt-1 font-semibold text-sm text-[#1D472D]">{art.title}</p>
                    <p className="mt-1 text-xs text-[#5A6258] line-clamp-2">{art.excerpt}</p>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
