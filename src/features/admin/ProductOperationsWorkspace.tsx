import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Boxes,
  ImageOff,
  Package,
  Pencil,
  Plus,
  Search,
} from 'lucide-react';
import { useAppState } from '../../app/AppStateContext';
import { useRouter } from '../../app/router';
import { InlineErrorAlert } from '../../components/shared';
import {
  Button,
  FormField,
  GovernanceBanner,
  Modal,
  PageHeader,
  StatusBadge,
  inputClassName,
  toneForStatus,
} from '../../components/ui';
import type {
  CreateProductDraftInput,
  PreviewProductVariantFields,
  ProductDraftFields,
} from '../../services/contracts';
import type { Order, Product, ProductVariant } from '../../types';
import { formatNgn } from '../../utils/commerce';

type Workspace = 'catalogue' | 'inventory';
type ProductEditSection =
  | 'basic'
  | 'media'
  | 'categories'
  | 'variants'
  | 'sku'
  | 'pricing'
  | 'inventory'
  | 'publishing';
type VariantEditor = {
  id?: string;
  sku: string;
  label: string;
  sizeText: string;
  illustrativePriceNgn: string;
};

const categories: Product['category'][] = [
  'Organic',
  'Hair Shampoo',
  'Hair Conditioner',
  'Hair Cream',
  'Styling & Care',
];

const productEditSections: { id: ProductEditSection; label: string }[] = [
  { id: 'basic', label: 'Basic information' },
  { id: 'media', label: 'Media' },
  { id: 'categories', label: 'Categories' },
  { id: 'variants', label: 'Attributes & variants' },
  { id: 'sku', label: 'SKU' },
  { id: 'pricing', label: 'Pricing' },
  { id: 'inventory', label: 'Inventory' },
  { id: 'publishing', label: 'Publishing' },
];

const emptyProductFields: ProductDraftFields = {
  name: '',
  category: 'Hair Shampoo',
  shortSummary: '',
  description: '',
  ingredientsNote: '',
  usageSteps: [],
};

function makePreviewId() {
  return `nf-preview-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function makePreviewSlug(name: string) {
  const slug = name.trim().toLocaleLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `${slug || 'product'}-preview-${Date.now()}`;
}

function ordersForProduct(orders: Order[], product: Product, variant?: ProductVariant) {
  return orders.flatMap((order) => {
    const lines = order.items.filter((item) => {
      if (item.productId) {
        return item.productId === product.id && (!variant || item.sku === variant.sku);
      }
      return variant
        ? item.sku === variant.sku
        : product.variants.some((candidate) => candidate.sku === item.sku);
    });
    return lines.map((item) => ({ order, item }));
  });
}

export function ProductOperationsWorkspace() {
  const {
    products,
    orders,
    previewInventoryMovements,
    simulation,
    isBusy,
    lastError,
    clearError,
    createProductDraft,
    saveProductDraft,
    addProductVariant,
    updateProductVariantDetails,
    recordPreviewStockAdjustment,
    toggleProductPublished,
  } = useAppState();
  const { pathname, search, navigate } = useRouter();
  const workspace: Workspace =
    new URLSearchParams(search).get('workspace') === 'inventory' ? 'inventory' : 'catalogue';
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [publicationFilter, setPublicationFilter] = useState('all');
  const [selectedProductId, setSelectedProductId] = useState('');
  const [selectedVariantId, setSelectedVariantId] = useState('');
  const [productFields, setProductFields] = useState<ProductDraftFields>(emptyProductFields);
  const [productErrors, setProductErrors] = useState<Record<string, string | undefined>>({});
  const [productEditorOpen, setProductEditorOpen] = useState(false);
  const [activeEditSection, setActiveEditSection] = useState<ProductEditSection>('basic');
  const [discardPromptOpen, setDiscardPromptOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [createFields, setCreateFields] = useState<ProductDraftFields>(emptyProductFields);
  const [createErrors, setCreateErrors] = useState<Record<string, string | undefined>>({});
  const [variantEditor, setVariantEditor] = useState<VariantEditor | null>(null);
  const [variantErrors, setVariantErrors] = useState<Record<string, string | undefined>>({});
  const [stockDelta, setStockDelta] = useState('');
  const [stockReason, setStockReason] = useState('');
  const [stockErrors, setStockErrors] = useState<Record<string, string | undefined>>({});
  const [stockMessage, setStockMessage] = useState('');
  const [detailMessage, setDetailMessage] = useState('');

  const selectedProduct =
    products.find((product) => product.id === selectedProductId) ?? products[0];
  const selectedVariant =
    selectedProduct?.variants.find((variant) => variant.id === selectedVariantId) ??
    selectedProduct?.variants[0];

  useEffect(() => {
    if (!selectedProductId || !products.some((product) => product.id === selectedProductId)) {
      setSelectedProductId(products[0]?.id ?? '');
    }
  }, [products, selectedProductId]);

  useEffect(() => {
    if (!selectedProduct) return;
    setProductFields({
      name: selectedProduct.name,
      category: selectedProduct.category,
      shortSummary: selectedProduct.shortSummary,
      description: selectedProduct.description,
      ingredientsNote: selectedProduct.ingredientsNote,
      usageSteps: selectedProduct.usageSteps,
    });
    setSelectedVariantId((current) =>
      selectedProduct.variants.some((variant) => variant.id === current)
        ? current
        : selectedProduct.variants[0]?.id ?? ''
    );
    setDetailMessage('');
  }, [selectedProduct?.id]);

  useEffect(() => {
    const sku = new URLSearchParams(search).get('sku');
    if (!sku) return;
    for (const product of products) {
      const variant = product.variants.find((candidate) => candidate.sku === sku);
      if (variant) {
        setSelectedProductId(product.id);
        setSelectedVariantId(variant.id);
        break;
      }
    }
  }, [products, search]);

  const filteredProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    return products.filter((product) => {
      const matchesQuery =
        !normalizedQuery ||
        [
          product.name,
          product.category,
          product.shortSummary,
          ...product.variants.flatMap((variant) => [variant.sku, variant.label, variant.sizeText]),
        ].some((value) => value.toLocaleLowerCase().includes(normalizedQuery));
      const matchesCategory = categoryFilter === 'all' || product.category === categoryFilter;
      const matchesPublication =
        publicationFilter === 'all' ||
        (publicationFilter === 'visible' && product.published) ||
        (publicationFilter === 'draft' && !product.published);
      return matchesQuery && matchesCategory && matchesPublication;
    });
  }, [categoryFilter, products, publicationFilter, query]);

  const inventoryRows = useMemo(
    () =>
      products.flatMap((product) =>
        product.variants.map((variant) => ({ product, variant }))
      ).filter(({ product, variant }) => {
        const normalizedQuery = query.trim().toLocaleLowerCase();
        return (
          (!normalizedQuery ||
            [product.name, product.category, variant.sku, variant.label, variant.sizeText]
              .some((value) => value.toLocaleLowerCase().includes(normalizedQuery))) &&
          (categoryFilter === 'all' || product.category === categoryFilter)
        );
      }),
    [categoryFilter, products, query]
  );
  const skuCount = products.reduce((total, product) => total + product.variants.length, 0);
  const recordedUnits = products.reduce(
    (total, product) => total + product.variants.reduce((sum, variant) => sum + variant.stockQty, 0),
    0
  );
  const zeroQuantityCount = products.reduce(
    (total, product) => total + product.variants.filter((variant) => variant.stockQty === 0).length,
    0
  );
  const productOrderLines = selectedProduct ? ordersForProduct(orders, selectedProduct) : [];
  const variantOrderLines =
    selectedProduct && selectedVariant
      ? ordersForProduct(orders, selectedProduct, selectedVariant)
      : [];
  const selectedMovements = selectedVariant
    ? previewInventoryMovements.filter((movement) => movement.variantId === selectedVariant.id)
    : [];
  const productHasChanges = Boolean(
    selectedProduct &&
      JSON.stringify(productFields) !==
        JSON.stringify({
          name: selectedProduct.name,
          category: selectedProduct.category,
          shortSummary: selectedProduct.shortSummary,
          description: selectedProduct.description,
          ingredientsNote: selectedProduct.ingredientsNote,
          usageSteps: selectedProduct.usageSteps,
        })
  );
  const selectedVariantFields = selectedProduct?.variants.find(
    (variant) => variant.id === variantEditor?.id
  );
  const variantHasChanges = Boolean(
    variantEditor &&
      (!variantEditor.id ||
        variantEditor.sku !== selectedVariantFields?.sku ||
        variantEditor.label !== selectedVariantFields?.label ||
        variantEditor.sizeText !== selectedVariantFields?.sizeText ||
        variantEditor.illustrativePriceNgn !== String(selectedVariantFields?.illustrativePriceNgn))
  );
  const productEditorHasChanges =
    productHasChanges || variantHasChanges || Boolean(stockDelta || stockReason);

  function setActiveWorkspace(nextWorkspace: Workspace) {
    const params = new URLSearchParams(search);
    if (nextWorkspace === 'catalogue') params.delete('workspace');
    else params.set('workspace', nextWorkspace);
    const queryString = params.toString();
    navigate(`${pathname}${queryString ? `?${queryString}` : ''}`);
  }

  function openVariantEditor(variant?: ProductVariant) {
    if (!selectedProduct) return;
    clearError();
    setVariantErrors({});
    setVariantEditor({
      id: variant?.id,
      sku: variant?.sku ?? '',
      label: variant?.label ?? '',
      sizeText: variant?.sizeText ?? '',
      illustrativePriceNgn: variant ? String(variant.illustrativePriceNgn) : '',
    });
  }

  function selectEditorVariant(variant?: ProductVariant) {
    if (variantHasChanges) {
      setDiscardPromptOpen(true);
      return;
    }
    if (variant) setSelectedVariantId(variant.id);
    openVariantEditor(variant);
  }

  function openProductEditor(section: ProductEditSection = 'basic', variant?: ProductVariant) {
    if (!selectedProduct) return;
    setProductFields({
      name: selectedProduct.name,
      category: selectedProduct.category,
      shortSummary: selectedProduct.shortSummary,
      description: selectedProduct.description,
      ingredientsNote: selectedProduct.ingredientsNote,
      usageSteps: selectedProduct.usageSteps,
    });
    setProductErrors({});
    setVariantErrors({});
    setDetailMessage('');
    setDiscardPromptOpen(false);
    setActiveEditSection(section);
    if (variant) openVariantEditor(variant);
    else if (selectedVariant) openVariantEditor(selectedVariant);
    else setVariantEditor(null);
    setProductEditorOpen(true);
  }

  function requestProductEditorClose() {
    if (productEditorHasChanges) {
      setDiscardPromptOpen(true);
      return;
    }
    setProductEditorOpen(false);
    setDiscardPromptOpen(false);
  }

  function discardProductEditorChanges() {
    if (selectedProduct) {
      setProductFields({
        name: selectedProduct.name,
        category: selectedProduct.category,
        shortSummary: selectedProduct.shortSummary,
        description: selectedProduct.description,
        ingredientsNote: selectedProduct.ingredientsNote,
        usageSteps: selectedProduct.usageSteps,
      });
      if (selectedVariant) openVariantEditor(selectedVariant);
      else setVariantEditor(null);
    }
    setStockDelta('');
    setStockReason('');
    setProductErrors({});
    setVariantErrors({});
    setDiscardPromptOpen(false);
    setProductEditorOpen(false);
  }

  async function saveProductDetails(event: React.FormEvent) {
    event.preventDefault();
    if (!selectedProduct) return;
    clearError();
    setDetailMessage('');

    const errors = {
      name: productFields.name.trim() ? undefined : 'Enter a product name.',
      shortSummary: productFields.shortSummary.trim() ? undefined : 'Enter a short description.',
      description: productFields.description.trim() ? undefined : 'Enter a product description.',
    };
    setProductErrors(errors);
    if (Object.values(errors).some(Boolean)) {
      setActiveEditSection('basic');
      return;
    }

    let variantFields: PreviewProductVariantFields | undefined;
    if (variantEditor) {
      const price = Number(variantEditor.illustrativePriceNgn.trim());
      const currentSku =
        selectedProduct.variants.find((variant) => variant.id === variantEditor.id)?.sku ?? '';
      const skuTaken = products.some((product) =>
        product.variants.some(
          (variant) =>
            variant.id !== variantEditor.id &&
            variant.sku.toLocaleLowerCase() === variantEditor.sku.trim().toLocaleLowerCase()
        )
      );
      const variantValidation = {
        sku: !variantEditor.sku.trim()
          ? 'Enter a SKU.'
          : skuTaken && currentSku.toLocaleLowerCase() !== variantEditor.sku.trim().toLocaleLowerCase()
            ? 'SKU must be unique across the preview catalogue.'
            : undefined,
        label: variantEditor.label.trim() ? undefined : 'Enter a variant label.',
        sizeText: variantEditor.sizeText.trim() ? undefined : 'Enter the size or format.',
        price:
          !variantEditor.illustrativePriceNgn.trim() ||
          !Number.isSafeInteger(price) ||
          price < 500
            ? 'Enter a whole-number illustrative price of at least ₦500.'
            : undefined,
      };
      setVariantErrors(variantValidation);
      if (Object.values(variantValidation).some(Boolean)) {
        setActiveEditSection(
          variantValidation.price
            ? 'pricing'
            : variantValidation.label || variantValidation.sizeText
              ? 'variants'
              : 'sku'
        );
        return;
      }
      variantFields = {
        sku: variantEditor.sku,
        label: variantEditor.label,
        sizeText: variantEditor.sizeText,
        illustrativePriceNgn: price,
      };
    }

    const productOk = await saveProductDraft(selectedProduct.id, productFields);
    if (!productOk) return;
    if (variantEditor && variantFields && variantHasChanges) {
      const addingVariant = !variantEditor.id;
      const variantId = variantEditor.id ?? makePreviewId();
      const variantOk = variantEditor.id
        ? await updateProductVariantDetails(selectedProduct.id, variantEditor.id, variantFields)
        : await addProductVariant(selectedProduct.id, variantId, variantFields);
      if (!variantOk) return;
      if (addingVariant) {
        setSelectedVariantId(variantId);
        setVariantEditor((current) => current ? { ...current, id: variantId } : current);
      }
    }
    setProductErrors({});
    setVariantErrors({});
    setDetailMessage('Changes saved to this tab-local development preview.');
  }

  async function createPreviewDraft(event: React.FormEvent) {
    event.preventDefault();
    clearError();
    const name = createFields.name.trim();
    const errors = {
      name: name ? undefined : 'Enter a product name.',
      shortSummary: createFields.shortSummary.trim() ? undefined : 'Enter a short description.',
      description: createFields.description.trim() ? undefined : 'Enter a product description.',
    };
    setCreateErrors(errors);
    if (Object.values(errors).some(Boolean)) return;
    const input: CreateProductDraftInput = {
      ...createFields,
      name,
      id: makePreviewId(),
      slug: makePreviewSlug(name),
    };
    const ok = await createProductDraft(input);
    if (ok) {
      setSelectedProductId(input.id);
      setCreateOpen(false);
      setCreateFields(emptyProductFields);
      setCreateErrors({});
      setActiveWorkspace('catalogue');
    }
  }

  async function adjustRecordedQuantity(event?: React.FormEvent) {
    event?.preventDefault();
    if (!selectedProduct || !selectedVariant) return;
    const delta = Number(stockDelta.trim());
    const errors = {
      delta:
        !stockDelta.trim() || !Number.isSafeInteger(delta) || delta === 0
          ? 'Enter a non-zero whole-number change.'
          : selectedVariant.stockQty + delta < 0
            ? 'The change cannot result in a negative recorded quantity.'
            : undefined,
      reason: stockReason.trim() ? undefined : 'Add a reason for this preview-only change.',
    };
    setStockErrors(errors);
    setStockMessage('');
    clearError();
    if (Object.values(errors).some(Boolean)) return;
    const ok = await recordPreviewStockAdjustment(
      selectedProduct.id,
      selectedVariant.id,
      delta,
      stockReason
    );
    if (ok) {
      setStockDelta('');
      setStockReason('');
      setStockErrors({});
      setStockMessage('Preview movement recorded. No live inventory, reservation, or order was changed.');
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        screenId="SC-046"
        scope="E"
        title="Product operations"
        subtitle="A shared catalogue and inventory workspace. Product records, order-line references and storefront previews use the same local sample data."
        actions={
          <Button size="sm" onClick={() => { setCreateFields(emptyProductFields); setCreateErrors({}); setCreateOpen(true); }} disabled={!simulation}>
            <Plus aria-hidden="true" className="size-4" />
            Create preview draft
          </Button>
        }
      />

      <GovernanceBanner
        tone="warning"
        title="Isolated development preview"
        message="Fictional records and changes are stored in this tab's preview storage only. No live catalogue publication, offer, stock movement, order, payment, reservation, or wholesale transaction is created."
      />
      <InlineErrorAlert message={lastError} onDismiss={clearError} />

      <nav aria-label="Product operations workspace" className="flex flex-wrap gap-2 border-b border-[#D9DED2] pb-3">
        <button
          type="button"
          aria-current={workspace === 'catalogue' ? 'page' : undefined}
          onClick={() => setActiveWorkspace('catalogue')}
          className={`min-h-10 rounded-lg px-4 text-sm font-semibold ${workspace === 'catalogue' ? 'bg-[#1D472D] text-white' : 'bg-white text-[#465044] hover:bg-[#F1F4EE]'}`}
        >
          Catalogue
        </button>
        <button
          type="button"
          aria-current={workspace === 'inventory' ? 'page' : undefined}
          onClick={() => setActiveWorkspace('inventory')}
          className={`min-h-10 rounded-lg px-4 text-sm font-semibold ${workspace === 'inventory' ? 'bg-[#1D472D] text-white' : 'bg-white text-[#465044] hover:bg-[#F1F4EE]'}`}
        >
          Inventory &amp; order links
        </button>
        <div className="ml-auto flex flex-wrap items-center gap-2 text-xs text-[#5A6258]">
          <span>{products.length} sample products</span>
          <span aria-hidden="true">·</span>
          <span>{skuCount} SKU variants</span>
        </div>
      </nav>

      {workspace === 'catalogue' ? (
        <div className="grid gap-5 xl:grid-cols-[minmax(19rem,0.82fr)_minmax(0,1.18fr)]">
          <section aria-label="Product catalogue" className="min-w-0 overflow-hidden rounded-2xl border border-[#DEE3D8] bg-white">
            <div className="space-y-3 border-b border-[#E6E9E2] p-4">
              <h2 className="font-semibold text-[#1D472D]">Catalogue records</h2>
              <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
                <label className="relative block">
                  <span className="sr-only">Search catalogue records</span>
                  <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#6B7469]" />
                  <input
                    type="search"
                    aria-label="Search catalogue records"
                    className={`${inputClassName} pl-9`}
                    placeholder="Product, category, size, SKU"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                  />
                </label>
                <select
                  aria-label="Catalogue category filter"
                  className={inputClassName}
                  value={categoryFilter}
                  onChange={(event) => setCategoryFilter(event.target.value)}
                >
                  <option value="all">All categories</option>
                  {categories.map((category) => <option key={category}>{category}</option>)}
                </select>
                <select
                  aria-label="Catalogue visibility filter"
                  className="sm:col-span-2"
                  value={publicationFilter}
                  onChange={(event) => setPublicationFilter(event.target.value)}
                >
                  <option value="all">All preview visibility</option>
                  <option value="visible">Visible in preview</option>
                  <option value="draft">Hidden / draft</option>
                </select>
              </div>
              <p aria-live="polite" className="text-xs text-[#667063]">
                {filteredProducts.length} of {products.length} product records
              </p>
            </div>

            {filteredProducts.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#667063]">No product records match these filters.</div>
            ) : (
              <ul className="divide-y divide-[#EEF0EB]">
                {filteredProducts.map((product) => {
                  const active = selectedProduct?.id === product.id;
                  return (
                    <li key={product.id}>
                      <button
                        type="button"
                        aria-pressed={active}
                        onClick={() => setSelectedProductId(product.id)}
                        className={`flex min-h-[5.5rem] w-full items-center gap-3 p-3 text-left hover:bg-[#F7F9F5] focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#285B3B] ${active ? 'bg-[#F1F5EF]' : ''}`}
                      >
                        {product.image ? (
                          <img src={product.image} alt="" className="size-14 shrink-0 rounded-lg bg-[#F0F2ED] object-contain p-1" />
                        ) : (
                          <span className="grid size-14 shrink-0 place-items-center rounded-lg bg-[#F0F2ED] text-[#7C8779]"><ImageOff aria-hidden="true" className="size-5" /></span>
                        )}
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-2">
                            <span className="truncate font-semibold text-[#24352A]">{product.name}</span>
                            {product.previewDraft && <span className="rounded-full bg-[#FFF2D7] px-2 py-0.5 text-[10px] font-semibold text-[#78520D]">Preview draft</span>}
                          </span>
                          <span className="mt-1 block text-xs text-[#667063]">{product.category} · {product.variants.length} SKU variants</span>
                          <span className="mt-1 block text-[11px] text-[#667063]">
                            {product.variants.filter((variant) => variant.stockQty > 0).length} with positive recorded quantity · {product.variants.filter((variant) => variant.stockQty === 0).length} at zero
                          </span>
                        </span>
                        <StatusBadge label={product.published && !product.previewDraft ? 'Visible in preview' : 'Hidden in preview'} tone={product.published && !product.previewDraft ? 'success' : 'neutral'} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {selectedProduct ? (
            <section aria-label="Selected product workspace" className="min-w-0 space-y-4 rounded-2xl border border-[#DEE3D8] bg-white p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E6E9E2] pb-4">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#71806F]">Product record · {selectedProduct.category}</p>
                  <h2 className="mt-1 break-words font-editorial text-2xl font-semibold text-[#1D472D]">{selectedProduct.name}</h2>
                  <p className="mt-1 text-xs text-[#667063]">{selectedProduct.variants.length} variants · {productOrderLines.length} matching sample order lines</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" onClick={() => openProductEditor()}>
                    <Pencil aria-hidden="true" className="size-4" /> Edit Product
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setActiveWorkspace('inventory')}>
                    <Boxes aria-hidden="true" className="size-4" /> Inventory
                  </Button>
                  {selectedProduct.published && selectedProduct.variants.length > 0 && (
                    <Button size="sm" variant="outline" onClick={() => navigate(`/product/${selectedProduct.slug}`)}>
                      Storefront preview <ArrowUpRight aria-hidden="true" className="size-4" />
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant={selectedProduct.published ? 'outline' : 'secondary'}
                    disabled={!simulation || isBusy || selectedProduct.previewDraft || !selectedProduct.image || selectedProduct.variants.length === 0}
                    onClick={() => void toggleProductPublished(selectedProduct.id)}
                  >
                    {selectedProduct.published ? 'Hide from preview' : 'Show in preview'}
                  </Button>
                </div>
              </div>

              {selectedProduct.previewDraft && (
                <p className="rounded-lg border border-[#E7D7AE] bg-[#FFF9EA] p-3 text-xs leading-5 text-[#6E5114]">
                  This new record is a local draft. Media rights, approved claims/compliance evidence, and a publication workflow are not connected; it cannot be made visible in the storefront preview.
                </p>
              )}

              <section aria-label="Product content summary" className="grid gap-3 rounded-xl bg-[#F8F9F6] p-4 sm:grid-cols-2">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[#71806F]">Short description</h3>
                  <p className="mt-1 text-sm leading-6 text-[#3D473C]">{selectedProduct.shortSummary || 'No short description yet.'}</p>
                </div>
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[#71806F]">Product description</h3>
                  <p className="mt-1 line-clamp-3 text-sm leading-6 text-[#3D473C]">{selectedProduct.description || 'No product description yet.'}</p>
                </div>
                {detailMessage && <p role="status" className="text-xs text-[#27653B] sm:col-span-2">{detailMessage}</p>}
              </section>

              <div className="grid gap-4 border-t border-[#E6E9E2] pt-4 lg:grid-cols-2">
                <section aria-label="Product variants" className="min-w-0">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-[#24352A]">Variants &amp; SKU</h3>
                      <p className="text-[11px] text-[#667063]">Illustrative prices · no offer service</p>
                    </div>
                    <Button size="sm" variant="outline" disabled={!simulation || isBusy} onClick={() => { openProductEditor('variants'); openVariantEditor(); }}>
                      <Plus aria-hidden="true" className="size-4" /> Add SKU
                    </Button>
                  </div>
                  {selectedProduct.variants.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-[#CFD6CA] p-4 text-sm text-[#667063]">No SKU variants yet. Add a preview SKU before a product can be considered for storefront review.</p>
                  ) : (
                    <div className="space-y-2">
                      {selectedProduct.variants.map((variant) => (
                        <article key={variant.id} className={`rounded-xl border p-3 ${variant.id === selectedVariantId ? 'border-[#7E9A80] bg-[#F6F9F5]' : 'border-[#E6E9E2]'}`}>
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <button type="button" className="min-w-0 text-left" onClick={() => setSelectedVariantId(variant.id)}>
                              <span className="block font-mono text-xs font-semibold text-[#1D472D]">{variant.sku}</span>
                              <span className="mt-1 block text-sm font-medium text-[#2F3A30]">{variant.label} · {variant.sizeText}</span>
                            </button>
                            <Button size="sm" variant="outline" disabled={!simulation || isBusy} onClick={() => openProductEditor('sku', variant)}>Edit SKU</Button>
                          </div>
                          <div className="mt-2 flex flex-wrap justify-between gap-2 text-xs text-[#5D675B]">
                            <span>Illustrative: {formatNgn(variant.illustrativePriceNgn)}</span>
                            <span>{variant.stockQty} recorded units · {variant.inStock ? 'positive quantity' : 'zero quantity'}</span>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </section>

                <section aria-label="Product media and publication" className="space-y-3">
                  <h3 className="font-semibold text-[#24352A]">Media &amp; publication readiness</h3>
                  <div className="flex items-center gap-3 rounded-xl border border-[#E6E9E2] bg-[#F8F9F6] p-3">
                    {selectedProduct.image ? <img src={selectedProduct.image} alt="" className="size-14 rounded-lg bg-white object-contain p-1" /> : <span className="grid size-14 place-items-center rounded-lg bg-white text-[#7C8779]"><ImageOff aria-hidden="true" className="size-5" /></span>}
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#303B30]">{selectedProduct.image ? 'Existing sample image' : 'No product media attached'}</p>
                      <p className="text-xs text-[#667063]">{selectedProduct.gallery.length} gallery images · media is read-only</p>
                    </div>
                  </div>
                  <p className="text-xs leading-5 text-[#667063]">Upload, rights checks, alt text, image processing, crops, regulatory evidence and versioned publication require managed services and approved content. Those actions are intentionally unavailable.</p>
                  <p className="text-xs leading-5 text-[#667063]">Current preview visibility is a local fixture toggle only; it is not a production publish action.</p>
                </section>
              </div>

              <section aria-label="Related order lines" className="border-t border-[#E6E9E2] pt-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-[#24352A]">Order-line references</h3>
                    <p className="text-[11px] text-[#667063]">Sample orders match product IDs and SKUs; this is not a reservation or stock deduction.</p>
                  </div>
                  {productOrderLines.length > 0 && <Button size="sm" variant="outline" onClick={() => navigate('/admin/orders')}>Open order queue <ArrowUpRight aria-hidden="true" className="size-4" /></Button>}
                </div>
                {productOrderLines.length === 0 ? (
                  <p className="rounded-lg bg-[#F8F9F6] p-3 text-sm text-[#667063]">No matching sample order lines.</p>
                ) : (
                  <ul className="divide-y divide-[#EEF0EB]">
                    {productOrderLines.slice(0, 5).map(({ order, item }) => (
                      <li key={`${order.id}-${item.sku}`} className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs">
                        <span><span className="font-mono font-semibold text-[#1D472D]">{order.reference}</span> · {item.sku} × {item.quantity}</span>
                        <span className="flex flex-wrap items-center gap-2"><StatusBadge label={order.paymentStatus} tone={toneForStatus(order.paymentStatus)} /><StatusBadge label={order.status} tone={toneForStatus(order.status)} /><Button size="sm" variant="outline" onClick={() => navigate(`/admin/orders?order=${encodeURIComponent(order.reference)}`)}>Open order</Button></span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </section>
          ) : (
            <div className="rounded-2xl border border-dashed border-[#CFD6CA] bg-white p-8 text-center text-sm text-[#667063]">Create or select a product record to inspect its workspace.</div>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <section className="rounded-xl border border-[#DEE3D8] bg-white p-4">
              <p className="text-xs text-[#667063]">SKU variants</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-[#1D472D]">{skuCount}</p>
            </section>
            <section className="rounded-xl border border-[#DEE3D8] bg-white p-4">
              <p className="text-xs text-[#667063]">Recorded units</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-[#1D472D]">{recordedUnits.toLocaleString()}</p>
              <p className="mt-1 text-[11px] text-[#667063]">Fixture quantities; availability is not authoritative.</p>
            </section>
            <section className="rounded-xl border border-[#DEE3D8] bg-white p-4">
              <p className="text-xs text-[#667063]">SKUs at zero recorded units</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-[#1D472D]">{zeroQuantityCount}</p>
              <p className="mt-1 text-[11px] text-[#667063]">Low-stock threshold is not configured.</p>
            </section>
          </div>

          <div className="grid gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(19rem,0.8fr)]">
            <section aria-label="Inventory visibility" className="min-w-0 overflow-hidden rounded-2xl border border-[#DEE3D8] bg-white">
              <div className="space-y-3 border-b border-[#E6E9E2] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-semibold text-[#1D472D]">Recorded quantity by SKU</h2>
                    <p className="mt-1 text-xs text-[#667063]">No locations, reserved quantity or low-stock policy are configured.</p>
                  </div>
                  <div className="relative w-full max-w-sm">
                    <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#6B7469]" />
                    <input type="search" aria-label="Search inventory SKUs" className={`${inputClassName} pl-9`} placeholder="Search product or SKU" value={query} onChange={(event) => setQuery(event.target.value)} />
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <select aria-label="Inventory category filter" className={inputClassName} value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
                    <option value="all">All categories</option>
                    {categories.map((category) => <option key={category}>{category}</option>)}
                  </select>
                  <Button size="sm" variant="outline" onClick={() => { setQuery(''); setCategoryFilter('all'); }}>Reset search</Button>
                </div>
              </div>
              {inventoryRows.length === 0 ? (
                <div className="p-8 text-center text-sm text-[#667063]">No SKU records match this inventory view.</div>
              ) : (
                <div className="divide-y divide-[#EEF0EB]">
                  {inventoryRows.map(({ product, variant }) => {
                    const active = selectedVariant?.id === variant.id;
                    const linkedLines = ordersForProduct(orders, product, variant);
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => { setSelectedProductId(product.id); setSelectedVariantId(variant.id); }}
                        className={`grid w-full grid-cols-[minmax(0,1fr)_auto] gap-3 p-4 text-left hover:bg-[#F7F9F5] focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#285B3B] sm:grid-cols-[minmax(0,1.4fr)_minmax(7rem,0.7fr)_minmax(6rem,0.55fr)_auto] ${active ? 'bg-[#F1F5EF]' : ''}`}
                      >
                        <span className="min-w-0">
                          <span className="block truncate font-semibold text-[#29372C]">{product.name}</span>
                          <span className="mt-1 block text-xs text-[#667063]">{variant.label} · {product.category}</span>
                          <span className="mt-1 block font-mono text-[11px] text-[#667063]">{variant.sku}</span>
                        </span>
                        <span className="text-right font-mono text-sm font-semibold tabular-nums text-[#1D472D] sm:text-left">{variant.stockQty} <span className="font-sans text-xs font-normal text-[#667063]">recorded</span></span>
                        <span className="col-start-1 text-xs text-[#667063] sm:col-auto">{linkedLines.length} sample order lines</span>
                        <span className="col-start-2 row-start-2 self-center sm:col-auto sm:row-auto"><ArrowUpRight aria-hidden="true" className="size-4 text-[#49624C]" /></span>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            <aside aria-label="Selected SKU inventory detail" className="min-w-0 space-y-4 rounded-2xl border border-[#DEE3D8] bg-white p-4 sm:p-5">
              {selectedProduct && selectedVariant ? (
                <>
                  <div className="border-b border-[#E6E9E2] pb-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#71806F]">Selected SKU</p>
                    <h2 className="mt-1 font-semibold text-[#1D472D]">{selectedProduct.name}</h2>
                    <p className="mt-1 font-mono text-xs text-[#667063]">{selectedVariant.sku} · {selectedVariant.label}</p>
                    <p className="mt-3 font-mono text-3xl font-semibold tabular-nums text-[#1D472D]">{selectedVariant.stockQty}</p>
                    <p className="text-xs text-[#667063]">recorded units · not available-to-promise stock</p>
                  </div>

                  <form onSubmit={adjustRecordedQuantity} className="space-y-3 rounded-xl bg-[#F7F9F5] p-3">
                    <div>
                      <h3 className="font-semibold text-[#29372C]">Preview quantity adjustment</h3>
                      <p className="mt-1 text-[11px] leading-4 text-[#667063]">Relative change only. This local simulation does not create receipts, reservations, shipments, or reconciliations.</p>
                    </div>
                    <FormField label="Change in units (+ / −)" htmlFor="stock-delta" error={stockErrors.delta}>
                      <input id="stock-delta" type="number" step="any" className={inputClassName} value={stockDelta} onChange={(event) => { setStockDelta(event.target.value); setStockErrors((current) => ({ ...current, delta: undefined })); setStockMessage(''); }} disabled={!simulation || isBusy} aria-invalid={Boolean(stockErrors.delta)} />
                    </FormField>
                    <FormField label="Reason" htmlFor="stock-reason" error={stockErrors.reason}>
                      <input id="stock-reason" className={inputClassName} value={stockReason} onChange={(event) => { setStockReason(event.target.value); setStockErrors((current) => ({ ...current, reason: undefined })); setStockMessage(''); }} disabled={!simulation || isBusy} aria-invalid={Boolean(stockErrors.reason)} />
                    </FormField>
                    {stockMessage && <p role="status" className="text-xs text-[#27653B]">{stockMessage}</p>}
                    <Button type="submit" size="sm" loading={isBusy} disabled={!simulation}>Record preview change</Button>
                  </form>

                  <section aria-label="Order references for selected SKU">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-semibold text-[#29372C]">Related sample orders</h3>
                      <span className="text-xs text-[#667063]">{variantOrderLines.length} lines</span>
                    </div>
                    {variantOrderLines.length === 0 ? (
                      <p className="mt-2 rounded-lg bg-[#F8F9F6] p-3 text-xs text-[#667063]">No matching order-line fixtures.</p>
                    ) : (
                      <ul className="mt-2 divide-y divide-[#EEF0EB]">
                        {variantOrderLines.slice(0, 4).map(({ order, item }) => (
                          <li key={`${order.id}-${item.sku}`} className="py-2 text-xs">
                            <div className="flex flex-wrap justify-between gap-2">
                              <button type="button" className="font-mono font-semibold text-[#1D472D] underline" onClick={() => navigate(`/admin/orders?order=${encodeURIComponent(order.reference)}`)}>{order.reference}</button>
                              <span>{item.quantity} ordered</span>
                            </div>
                            <div className="mt-1 flex flex-wrap gap-2"><StatusBadge label={order.paymentStatus} tone={toneForStatus(order.paymentStatus)} /><StatusBadge label={order.status} tone={toneForStatus(order.status)} /></div>
                          </li>
                        ))}
                      </ul>
                    )}
                    <p className="mt-2 text-[11px] leading-4 text-[#667063]">Order references do not reveal stock allocation or prove that fixture quantities were deducted.</p>
                  </section>

                  <section aria-label="Preview movement history">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-semibold text-[#29372C]">Preview movement history</h3>
                      <span className="text-xs text-[#667063]">{selectedMovements.length}</span>
                    </div>
                    {selectedMovements.length === 0 ? (
                      <p className="mt-2 rounded-lg border border-dashed border-[#CFD6CA] p-3 text-xs text-[#667063]">No preview adjustments have been recorded for this SKU.</p>
                    ) : (
                      <ul className="mt-2 max-h-56 divide-y divide-[#EEF0EB] overflow-y-auto">
                        {selectedMovements.map((movement) => (
                          <li key={movement.id} className="py-2 text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-[#1D472D]">{movement.reference}</span>
                              <span className={`inline-flex items-center gap-1 font-mono font-semibold ${movement.delta > 0 ? 'text-[#27653B]' : 'text-[#9C433C]'}`}>
                                {movement.delta > 0 ? <ArrowUp aria-hidden="true" className="size-3" /> : <ArrowDown aria-hidden="true" className="size-3" />}
                                {movement.delta > 0 ? '+' : ''}{movement.delta}
                              </span>
                            </div>
                            <p className="mt-1 text-[#667063]">{movement.reason} · {movement.quantityBefore} → {movement.quantityAfter}</p>
                            <p className="mt-1 text-[10px] text-[#7A8377]">{new Date(movement.timestamp).toLocaleString()} · {movement.actor} · preview only</p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                </>
              ) : (
                <div className="py-8 text-center text-sm text-[#667063]"><Package aria-hidden="true" className="mx-auto mb-2 size-6" />Add or select a SKU variant to inspect its quantity and sample order references.</div>
              )}
            </aside>
          </div>
        </div>
      )}

      <Modal open={createOpen} title="Create product preview draft" onClose={() => setCreateOpen(false)}>
        <form className="space-y-3" onSubmit={createPreviewDraft}>
          <p className="rounded-lg bg-[#FFF9EA] p-3 text-xs leading-5 text-[#6E5114]">Creates a non-published product record in this browser tab only. Media and approval workflows are not connected.</p>
          <FormField label="Product name" htmlFor="new-product-name" error={createErrors.name}>
            <input id="new-product-name" className={inputClassName} value={createFields.name} onChange={(event) => { setCreateFields((current) => ({ ...current, name: event.target.value })); setCreateErrors((current) => ({ ...current, name: undefined })); }} aria-invalid={Boolean(createErrors.name)} />
          </FormField>
          <FormField label="Category" htmlFor="new-product-category">
            <select id="new-product-category" className={inputClassName} value={createFields.category} onChange={(event) => setCreateFields((current) => ({ ...current, category: event.target.value as Product['category'] }))}>
              {categories.map((category) => <option key={category}>{category}</option>)}
            </select>
          </FormField>
          <FormField label="Short description" htmlFor="new-product-summary" error={createErrors.shortSummary}>
            <input id="new-product-summary" className={inputClassName} value={createFields.shortSummary} onChange={(event) => { setCreateFields((current) => ({ ...current, shortSummary: event.target.value })); setCreateErrors((current) => ({ ...current, shortSummary: undefined })); }} aria-invalid={Boolean(createErrors.shortSummary)} />
          </FormField>
          <FormField label="Product description" htmlFor="new-product-description" error={createErrors.description}>
            <textarea id="new-product-description" className={`${inputClassName} min-h-24`} value={createFields.description} onChange={(event) => { setCreateFields((current) => ({ ...current, description: event.target.value })); setCreateErrors((current) => ({ ...current, description: undefined })); }} aria-invalid={Boolean(createErrors.description)} />
          </FormField>
          <FormField label="Ingredients note" htmlFor="new-product-ingredients">
            <textarea id="new-product-ingredients" className={`${inputClassName} min-h-20`} value={createFields.ingredientsNote} onChange={(event) => setCreateFields((current) => ({ ...current, ingredientsNote: event.target.value }))} />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" loading={isBusy} disabled={!simulation}>Save draft</Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={productEditorOpen && Boolean(selectedProduct)}
        title={`Edit product · ${selectedProduct?.name ?? ''}`}
        onClose={requestProductEditorClose}
        variant="responsive-editor"
        footer={
          <>
            <p className="mr-auto text-xs text-[#667063]">
              {productEditorHasChanges ? 'Unsaved changes' : 'All changes saved'}
            </p>
            <Button type="button" size="lg" variant="outline" onClick={requestProductEditorClose}>Cancel</Button>
            <Button type="submit" size="lg" form="product-editor-form" loading={isBusy} disabled={!simulation}>
              Save Changes
            </Button>
          </>
        }
      >
        {selectedProduct && (
          <div className="space-y-4">
            <p className="rounded-lg border border-[#E7D7AE] bg-[#FFF9EA] p-3 text-xs leading-5 text-[#6E5114]">
              Local development preview only. Product text and SKU edits are saved to this tab. Prices remain illustrative; media uploads and live publication are not connected.
            </p>
            <InlineErrorAlert message={lastError} onDismiss={clearError} />
            {detailMessage && <p role="status" className="rounded-lg bg-[#EDF7EE] p-3 text-sm text-[#27653B]">{detailMessage}</p>}
            {discardPromptOpen && (
              <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E3C47E] bg-[#FFF8E8] p-3 text-sm">
                <span>You have unsaved changes. Discard them and close the editor?</span>
                <span className="flex gap-2">
                  <Button type="button" size="sm" variant="outline" onClick={() => setDiscardPromptOpen(false)}>Keep editing</Button>
                  <Button type="button" size="sm" onClick={discardProductEditorChanges}>Discard changes</Button>
                </span>
              </div>
            )}
            <nav aria-label="Product edit sections" role="tablist" className="-mx-1 flex gap-1 overflow-x-auto border-b border-[#E6E9E2] px-1 pb-2">
              {productEditSections.map((section) => (
                <button
                  key={section.id}
                  id={`product-edit-tab-${section.id}`}
                  type="button"
                  role="tab"
                  aria-selected={activeEditSection === section.id}
                  aria-controls="product-edit-panel"
                  onClick={() => setActiveEditSection(section.id)}
                  className={`min-h-11 shrink-0 rounded-lg px-3 text-xs font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#285B3B] ${activeEditSection === section.id ? 'bg-[#1D472D] text-white' : 'text-[#465044] hover:bg-[#F1F4EE]'}`}
                >
                  {section.label}
                </button>
              ))}
            </nav>

            <form id="product-editor-form" onSubmit={saveProductDetails}>
              <section
                id="product-edit-panel"
                role="tabpanel"
                aria-labelledby={`product-edit-tab-${activeEditSection}`}
                tabIndex={0}
                className="min-h-[18rem] space-y-4 pb-4 outline-none"
              >
                {activeEditSection === 'basic' && (
                  <>
                    <div>
                      <h3 className="text-base font-semibold text-[#1D472D]">Basic information</h3>
                      <p className="mt-1 text-xs text-[#667063]">Product copy used by the local storefront preview.</p>
                    </div>
                    <FormField label="Product name" htmlFor="product-name" error={productErrors.name}>
                      <input id="product-name" className={inputClassName} value={productFields.name} onChange={(event) => { setProductFields((current) => ({ ...current, name: event.target.value })); setProductErrors((current) => ({ ...current, name: undefined })); }} disabled={!simulation || isBusy} aria-invalid={Boolean(productErrors.name)} />
                    </FormField>
                    <FormField label="Short description" htmlFor="product-summary" error={productErrors.shortSummary}>
                      <input id="product-summary" className={inputClassName} value={productFields.shortSummary} onChange={(event) => { setProductFields((current) => ({ ...current, shortSummary: event.target.value })); setProductErrors((current) => ({ ...current, shortSummary: undefined })); }} disabled={!simulation || isBusy} aria-invalid={Boolean(productErrors.shortSummary)} />
                    </FormField>
                    <FormField label="Product description" htmlFor="product-description" error={productErrors.description}>
                      <textarea id="product-description" className={`${inputClassName} min-h-28`} value={productFields.description} onChange={(event) => { setProductFields((current) => ({ ...current, description: event.target.value })); setProductErrors((current) => ({ ...current, description: undefined })); }} disabled={!simulation || isBusy} aria-invalid={Boolean(productErrors.description)} />
                    </FormField>
                    <FormField label="Ingredients note" htmlFor="product-ingredients" helper="Sample content only; approved ingredient and claim data remains a business dependency.">
                      <textarea id="product-ingredients" className={`${inputClassName} min-h-24`} value={productFields.ingredientsNote} onChange={(event) => setProductFields((current) => ({ ...current, ingredientsNote: event.target.value }))} disabled={!simulation || isBusy} />
                    </FormField>
                    <FormField label="Usage steps (one per line)" htmlFor="product-usage">
                      <textarea id="product-usage" className={`${inputClassName} min-h-24`} value={productFields.usageSteps.join('\n')} onChange={(event) => setProductFields((current) => ({ ...current, usageSteps: event.target.value.split('\n') }))} disabled={!simulation || isBusy} />
                    </FormField>
                  </>
                )}

                {activeEditSection === 'media' && (
                  <section aria-label="Product media" className="space-y-4">
                    <div>
                      <h3 className="text-base font-semibold text-[#1D472D]">Media</h3>
                      <p className="mt-1 text-xs text-[#667063]">Existing sample assets are visible for review and remain read-only.</p>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {[selectedProduct.image, ...selectedProduct.gallery].filter(Boolean).map((image, index) => (
                        <figure key={`${image}-${index}`} className="rounded-xl border border-[#E6E9E2] bg-[#F8F9F6] p-3">
                          <img src={image} alt="" className="h-36 w-full rounded-lg bg-white object-contain p-2" />
                          <figcaption className="mt-2 text-xs text-[#667063]">{index === 0 ? 'Primary sample image' : `Gallery sample ${index}`}</figcaption>
                        </figure>
                      ))}
                    </div>
                    <p className="rounded-lg bg-[#F8F9F6] p-3 text-xs leading-5 text-[#667063]">
                      Uploads, rights checks, alt text, image processing, crops and approved claims require managed media and compliance services; those actions are unavailable here.
                    </p>
                  </section>
                )}

                {activeEditSection === 'categories' && (
                  <section className="space-y-4">
                    <div>
                      <h3 className="text-base font-semibold text-[#1D472D]">Categories</h3>
                      <p className="mt-1 text-xs text-[#667063]">The current product model supports one category.</p>
                    </div>
                    <FormField label="Product category" htmlFor="product-category">
                      <select id="product-category" className={inputClassName} value={productFields.category} onChange={(event) => setProductFields((current) => ({ ...current, category: event.target.value as Product['category'] }))} disabled={!simulation || isBusy}>
                        {categories.map((category) => <option key={category}>{category}</option>)}
                      </select>
                    </FormField>
                  </section>
                )}

                {activeEditSection === 'variants' && (
                  <section className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-base font-semibold text-[#1D472D]">Attributes &amp; variants</h3>
                        <p className="mt-1 text-xs text-[#667063]">Select a variant to edit its format, SKU and illustrative price.</p>
                      </div>
                      <Button type="button" size="sm" variant="outline" disabled={!simulation || isBusy} onClick={() => { openVariantEditor(); setActiveEditSection('sku'); }}>
                        <Plus aria-hidden="true" className="size-4" /> Add variant
                      </Button>
                    </div>
                    {selectedProduct.variants.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-[#CFD6CA] p-4 text-sm text-[#667063]">No variants exist yet. Add a preview variant to enter its attributes, SKU and illustrative price.</p>
                    ) : (
                      <div className="grid gap-2 sm:grid-cols-2">
                        {selectedProduct.variants.map((variant) => (
                          <button
                            key={variant.id}
                            type="button"
                            aria-pressed={variantEditor?.id === variant.id}
                            onClick={() => selectEditorVariant(variant)}
                            className={`min-h-16 rounded-xl border p-3 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#285B3B] ${variantEditor?.id === variant.id ? 'border-[#7E9A80] bg-[#F1F5EF]' : 'border-[#E6E9E2] hover:bg-[#F8F9F6]'}`}
                          >
                            <span className="block font-semibold text-[#29372C]">{variant.label} · {variant.sizeText}</span>
                            <span className="mt-1 block font-mono text-xs text-[#667063]">{variant.sku} · {variant.stockQty} recorded units</span>
                          </button>
                        ))}
                      </div>
                    )}
                    {variantEditor && (
                      <div className="grid gap-3 sm:grid-cols-2">
                        <FormField label="Variant label" htmlFor="preview-variant-label" error={variantErrors.label}>
                          <input id="preview-variant-label" className={inputClassName} value={variantEditor.label} onChange={(event) => { setVariantEditor((current) => current && ({ ...current, label: event.target.value })); setVariantErrors((current) => ({ ...current, label: undefined })); }} disabled={isBusy} aria-invalid={Boolean(variantErrors.label)} />
                        </FormField>
                        <FormField label="Size or format" htmlFor="preview-variant-size" error={variantErrors.sizeText}>
                          <input id="preview-variant-size" className={inputClassName} value={variantEditor.sizeText} onChange={(event) => { setVariantEditor((current) => current && ({ ...current, sizeText: event.target.value })); setVariantErrors((current) => ({ ...current, sizeText: undefined })); }} disabled={isBusy} aria-invalid={Boolean(variantErrors.sizeText)} />
                        </FormField>
                      </div>
                    )}
                  </section>
                )}

                {activeEditSection === 'sku' && (
                  <section className="space-y-4">
                    <div>
                      <h3 className="text-base font-semibold text-[#1D472D]">SKU</h3>
                      <p className="mt-1 text-xs text-[#667063]">SKU edits are isolated preview data; existing fixture identifiers are preserved unless changed.</p>
                    </div>
                    <FormField label="Variant to edit" htmlFor="product-variant-select">
                      <select id="product-variant-select" className={inputClassName} value={variantEditor?.id ?? ''} onChange={(event) => { const variant = selectedProduct.variants.find((candidate) => candidate.id === event.target.value); selectEditorVariant(variant); }} disabled={isBusy}>
                        <option value="">New SKU variant</option>
                        {selectedProduct.variants.map((variant) => <option key={variant.id} value={variant.id}>{variant.sku} · {variant.label}</option>)}
                      </select>
                    </FormField>
                    {variantEditor ? (
                      <FormField label="SKU" htmlFor="preview-sku" error={variantErrors.sku}>
                        <input id="preview-sku" className={inputClassName} value={variantEditor.sku} onChange={(event) => { setVariantEditor((current) => current && ({ ...current, sku: event.target.value })); setVariantErrors((current) => ({ ...current, sku: undefined })); }} disabled={isBusy} aria-invalid={Boolean(variantErrors.sku)} />
                      </FormField>
                    ) : (
                      <p className="rounded-lg bg-[#F8F9F6] p-3 text-sm text-[#667063]">Choose an existing variant or add a new one to edit its SKU.</p>
                    )}
                  </section>
                )}

                {activeEditSection === 'pricing' && (
                  <section className="space-y-4">
                    <div>
                      <h3 className="text-base font-semibold text-[#1D472D]">Pricing</h3>
                      <p className="mt-1 text-xs text-[#667063]">No commercial offer or distributor price service is connected.</p>
                    </div>
                    {variantEditor ? (
                      <FormField label="Illustrative unit price (NGN)" htmlFor="preview-variant-price" helper="The current local demo adapter enforces a ₦500 minimum; this is not an approved price." error={variantErrors.price}>
                        <input id="preview-variant-price" type="number" step="any" className={inputClassName} value={variantEditor.illustrativePriceNgn} onChange={(event) => { setVariantEditor((current) => current && ({ ...current, illustrativePriceNgn: event.target.value })); setVariantErrors((current) => ({ ...current, price: undefined })); }} disabled={isBusy} aria-invalid={Boolean(variantErrors.price)} />
                      </FormField>
                    ) : (
                      <p className="rounded-lg bg-[#F8F9F6] p-3 text-sm text-[#667063]">Select or add a variant before editing its illustrative price.</p>
                    )}
                  </section>
                )}

                {activeEditSection === 'inventory' && (
                  <section className="space-y-4">
                    <div>
                      <h3 className="text-base font-semibold text-[#1D472D]">Inventory</h3>
                      <p className="mt-1 text-xs leading-5 text-[#667063]">Preview adjustments do not create receipts, reservations, shipments, reconciliations or live stock changes.</p>
                    </div>
                    {selectedVariant ? (
                      <>
                        <p className="rounded-xl bg-[#F8F9F6] p-4 text-sm">
                          <span className="font-mono font-semibold text-[#1D472D]">{selectedVariant.sku}</span>
                          <span className="block pt-1 text-2xl font-semibold tabular-nums text-[#1D472D]">{selectedVariant.stockQty} recorded units</span>
                          <span className="block text-xs text-[#667063]">Not available-to-promise stock.</span>
                        </p>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <FormField label="Change in units (+ / −)" htmlFor="editor-stock-delta" error={stockErrors.delta}>
                            <input id="editor-stock-delta" type="number" step="any" className={inputClassName} value={stockDelta} onChange={(event) => { setStockDelta(event.target.value); setStockErrors((current) => ({ ...current, delta: undefined })); setStockMessage(''); }} disabled={!simulation || isBusy || productHasChanges || variantHasChanges} aria-invalid={Boolean(stockErrors.delta)} />
                          </FormField>
                          <FormField label="Reason" htmlFor="editor-stock-reason" error={stockErrors.reason}>
                            <input id="editor-stock-reason" className={inputClassName} value={stockReason} onChange={(event) => { setStockReason(event.target.value); setStockErrors((current) => ({ ...current, reason: undefined })); setStockMessage(''); }} disabled={!simulation || isBusy || productHasChanges || variantHasChanges} aria-invalid={Boolean(stockErrors.reason)} />
                          </FormField>
                        </div>
                        <Button type="button" size="sm" loading={isBusy} disabled={!simulation || productHasChanges || variantHasChanges} onClick={() => void adjustRecordedQuantity()}>Record preview change</Button>
                        {stockMessage && <p role="status" className="text-sm text-[#27653B]">{stockMessage}</p>}
                        {selectedMovements.length > 0 && (
                          <section aria-label="Recent preview movement history" className="space-y-2">
                            <h4 className="font-semibold text-[#29372C]">Recent preview movements</h4>
                            {selectedMovements.slice(0, 5).map((movement) => (
                              <p key={movement.id} className="rounded-lg border border-[#E6E9E2] p-3 text-xs">
                                <span className="font-mono text-[#1D472D]">{movement.reference}</span> · {movement.delta > 0 ? '+' : ''}{movement.delta} · {movement.reason} · {movement.quantityBefore} → {movement.quantityAfter}
                              </p>
                            ))}
                          </section>
                        )}
                      </>
                    ) : (
                      <p className="rounded-lg bg-[#F8F9F6] p-3 text-sm text-[#667063]">Add a SKU variant before recording preview quantity changes.</p>
                    )}
                  </section>
                )}

                {activeEditSection === 'publishing' && (
                  <section className="space-y-4">
                    <div>
                      <h3 className="text-base font-semibold text-[#1D472D]">Publishing</h3>
                      <p className="mt-1 text-xs text-[#667063]">This changes local preview visibility only; it is not production publication.</p>
                    </div>
                    <p className="rounded-xl bg-[#F8F9F6] p-4 text-sm">
                      Current status: <strong>{selectedProduct.published && !selectedProduct.previewDraft ? 'Visible in preview' : 'Hidden in preview'}</strong>
                    </p>
                    {selectedProduct.previewDraft && (
                      <p className="rounded-lg bg-[#FFF9EA] p-3 text-xs leading-5 text-[#6E5114]">This local draft cannot be shown in the storefront until media rights, approved claims/compliance evidence and a publication workflow are provided.</p>
                    )}
                    <Button type="button" variant="outline" disabled={!simulation || isBusy || productHasChanges || variantHasChanges || selectedProduct.previewDraft || !selectedProduct.image || selectedProduct.variants.length === 0} onClick={() => void toggleProductPublished(selectedProduct.id)}>
                      {selectedProduct.published ? 'Hide from preview' : 'Show in preview'}
                    </Button>
                  </section>
                )}
              </section>
            </form>
          </div>
        )}
      </Modal>
    </div>
  );
}
