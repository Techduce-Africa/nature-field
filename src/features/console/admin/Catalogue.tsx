import React, { useMemo, useState } from 'react';
import { ArrowDownUp, Boxes, Download, FileSpreadsheet, GripVertical, History, ImagePlus, Package, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import { useRouter } from '../../../app/router';
import { Button } from '../../../components/ui';
import { consoleApi, errorText, formatDate, formatMoney, fromMinor, toMinor, type CatalogueImport, type InventoryItem, type Movement, type Product, type ProductImage } from '../api';
import { ManageButton, useConsole } from '../AdminConsole';
import {
  Badge, Card, Drawer, Empty, ErrorPanel, inputClass, Loading, Modal, PageHeader, Pager, Select, SortHeader, StatusBadge, stockLabel, Table, Tabs, td,
  TextArea, TextInput, th, useDebounced, useLoad, useNotice, usePaged, useSorted,
} from '../kit';
import { MediaPicker } from './Media';

interface VariantDraft { key: string; id?: string; sku: string; name: string; price: string; lowStockAt: string; active: boolean; stock?: string }
interface ProductDraft { id?: string; name: string; slug: string; description: string; category: string; status: Product['status']; images: ProductImage[]; variants: VariantDraft[]; updatedAt?: string }

const slugify = (v: string) => v.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 120);
const blankVariant = (): VariantDraft => ({ key: crypto.randomUUID(), sku: '', name: 'Standard', price: '', lowStockAt: '', active: true });
const toDraft = (p?: Product): ProductDraft => p ? {
  id: p.id, name: p.name, slug: p.slug, description: p.description, category: p.category, status: p.status, images: p.images, updatedAt: p.updatedAt,
  variants: p.variants.map(v => ({ key: v.id, id: v.id, sku: v.sku, name: v.name, price: fromMinor(v.retailPriceMinor), lowStockAt: v.lowStockAt?.toString() ?? '', active: v.active, stock: `${v.available} available · ${v.stockReserved} reserved` })),
} : { name: '', slug: '', description: '', category: '', status: 'draft', images: [], variants: [blankVariant()] };

function ProductEditor({ initial, categories, onClose, onSaved }: { initial: ProductDraft; categories: string[]; onClose: () => void; onSaved: () => void }) {
  const notice = useNotice();
  const { canManage } = useConsole();
  const [draft, setDraft] = useState(initial);
  const [slugTouched, setSlugTouched] = useState(!!initial.id);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [picker, setPicker] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);
  React.useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  const close = () => {
    if (!busy && (!dirty || window.confirm('Discard unsaved product changes?'))) onClose();
  };
  const set = (patch: Partial<ProductDraft>) => setDraft(d => ({ ...d, ...patch }));
  const setVariant = (key: string, patch: Partial<VariantDraft>) => set({ variants: draft.variants.map(v => v.key === key ? { ...v, ...patch } : v) });

  async function save() {
    const next: Record<string, string> = {};
    if (draft.name.trim().length < 2) next.name = 'Enter a product name.';
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(draft.slug)) next.slug = 'Use lowercase words separated by dashes.';
    draft.variants.forEach(v => {
      if (!/^[A-Za-z0-9._-]{2,60}$/.test(v.sku.trim())) next[`sku-${v.key}`] = 'Enter a SKU (letters, numbers, . _ -).';
      if (Number.isNaN(toMinor(v.price))) next[`price-${v.key}`] = 'Enter a valid price or leave blank.';
      if (v.lowStockAt && !/^\d+$/.test(v.lowStockAt)) next[`low-${v.key}`] = 'Whole number.';
    });
    setErrors(next);
    if (Object.keys(next).length) { notice('error', 'Check the highlighted fields.'); return; }
    setBusy(true);
    try {
      await consoleApi.saveProduct({
        name: draft.name.trim(), slug: draft.slug, description: draft.description.trim(), category: draft.category.trim(), status: draft.status,
        mediaIds: draft.images.map(i => i.id), expectedUpdatedAt: draft.updatedAt,
        variants: draft.variants.map(v => ({ ...(v.id ? { id: v.id } : {}), sku: v.sku.trim(), name: v.name.trim() || 'Standard',
          retailPriceMinor: toMinor(v.price), lowStockAt: v.lowStockAt ? Number(v.lowStockAt) : null, active: v.active })),
      }, draft.id);
      notice('success', draft.id ? 'Product saved.' : 'Product created. Receive stock from Inventory.');
      onSaved();
    } catch (failure) { notice('error', errorText(failure)); } finally { setBusy(false); }
  }

  return (
    <Drawer open wide title={draft.id ? draft.name || 'Edit product' : 'New product'} description={draft.id ? `Last updated ${formatDate(draft.updatedAt, true)}` : 'Products start as drafts and appear in the shop when active.'}
      onClose={close} footer={<><Button variant="outline" onClick={close}>Cancel</Button>{canManage && <Button loading={busy} onClick={() => void save()}>{draft.id ? 'Save changes' : 'Create product'}</Button>}</>}>
      <fieldset disabled={!canManage} className="space-y-6">
        <Card title="Details">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput label="Product name" value={draft.name} error={errors.name} onChange={e => set({ name: e.target.value, ...(slugTouched ? {} : { slug: slugify(e.target.value) }) })} />
            <TextInput label="URL slug" value={draft.slug} error={errors.slug} hint={`/product/${draft.slug || '…'}`} onChange={e => { setSlugTouched(true); set({ slug: slugify(e.target.value) }); }} />
            <div>
              <TextInput label="Category" list="product-categories" value={draft.category} onChange={e => set({ category: e.target.value })} />
              <datalist id="product-categories">{categories.map(c => <option key={c} value={c} />)}</datalist>
            </div>
            <Select label="Status" value={draft.status} onChange={e => set({ status: e.target.value as Product['status'] })} hint="Only active products appear in the shop and wholesale catalogue.">
              <option value="draft">Draft</option><option value="active">Active</option><option value="archived">Archived</option></Select>
            <div className="sm:col-span-2"><TextArea label="Description" rows={5} value={draft.description} onChange={e => set({ description: e.target.value })} /></div>
          </div>
        </Card>
        <Card title="Images" description="Drag to reorder. The first image is the main product image." actions={canManage && <Button size="sm" variant="outline" onClick={() => setPicker(true)}><ImagePlus aria-hidden className="size-4" />Add images</Button>}>
          {draft.images.length ? <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5">{draft.images.map((img, i) => (
            <li key={img.id} draggable={canManage} onDragStart={() => setDragIndex(i)} onDragOver={e => e.preventDefault()}
              onDrop={() => { if (dragIndex === null) return; const list = [...draft.images]; const [m] = list.splice(dragIndex, 1); list.splice(i, 0, m); set({ images: list }); setDragIndex(null); }}
              className="group relative overflow-hidden rounded-xl border border-[#E4E5DC] bg-white">
              <img src={img.url} alt={img.alt} className="aspect-square w-full object-cover" />
              {i === 0 && <span className="absolute left-1.5 top-1.5"><Badge tone="green">Main</Badge></span>}
              {canManage && <button type="button" aria-label={`Remove ${img.alt || 'image'}`} onClick={() => set({ images: draft.images.filter(x => x.id !== img.id) })}
                className="absolute right-1.5 top-1.5 grid size-7 place-items-center rounded-full bg-white/90 text-[#A32A24] shadow"><X aria-hidden className="size-4" /></button>}
              <span className="absolute bottom-1.5 right-1.5 hidden rounded bg-white/90 p-0.5 group-hover:block"><GripVertical aria-hidden className="size-4 text-[#5A6258]" /></span>
            </li>))}</ul> : <p className="text-sm text-[#5A6258]">No images yet. Public images from the media library can be used.</p>}
        </Card>
        <Card title="SKUs & pricing" description="Retail price is shown on the storefront. Leave blank if not yet approved. Stock is changed from Inventory."
          actions={canManage && <Button size="sm" variant="outline" onClick={() => set({ variants: [...draft.variants, blankVariant()] })}><Plus aria-hidden className="size-4" />Add SKU</Button>}>
          <div className="space-y-3">{draft.variants.map(v => (
            <div key={v.key} className="rounded-xl border border-[#E4E5DC] bg-[#FBFBF8] p-3">
              <div className="grid gap-3 sm:grid-cols-[1fr_1fr_8rem_7rem_auto]">
                <TextInput label="SKU" value={v.sku} error={errors[`sku-${v.key}`]} onChange={e => setVariant(v.key, { sku: e.target.value.toUpperCase() })} />
                <TextInput label="Variant name" value={v.name} placeholder="e.g. 500 ml" onChange={e => setVariant(v.key, { name: e.target.value })} />
                <TextInput label="Retail price (₦)" inputMode="decimal" value={v.price} error={errors[`price-${v.key}`]} placeholder="Not set" onChange={e => setVariant(v.key, { price: e.target.value })} />
                <TextInput label="Low-stock at" inputMode="numeric" value={v.lowStockAt} error={errors[`low-${v.key}`]} placeholder="Off" onChange={e => setVariant(v.key, { lowStockAt: e.target.value })} />
                <div className="flex items-end gap-2 pb-1">
                  <label className="flex items-center gap-2 text-xs font-semibold"><input type="checkbox" className="size-4 accent-[#285B3B]" checked={v.active} onChange={e => setVariant(v.key, { active: e.target.checked })} />Active</label>
                  {draft.variants.length > 1 && <button type="button" aria-label={`Remove SKU ${v.sku || ''}`} className="rounded-lg p-2 text-[#A32A24] hover:bg-[#FBE9E7]"
                    onClick={() => set({ variants: draft.variants.filter(x => x.key !== v.key) })}><Trash2 aria-hidden className="size-4" /></button>}
                </div>
              </div>
              {v.stock && <p className="mt-2 text-xs text-[#5A6258]">Stock: {v.stock}</p>}
            </div>))}</div>
        </Card>
      </fieldset>
      <MediaPicker open={picker} kind="image" multiple onClose={() => setPicker(false)} onPick={assets => {
        const fresh = assets.filter(a => !draft.images.some(i => i.id === a.id));
        const priv = fresh.filter(a => a.visibility === 'private');
        if (priv.length) notice('error', 'Private images cannot be shown on the storefront. Make them public first.');
        set({ images: [...draft.images, ...fresh.filter(a => a.visibility === 'public').map(a => ({ id: a.id, url: a.url, alt: a.altText || a.title }))].slice(0, 12) });
        setPicker(false);
      }} />
    </Drawer>
  );
}

const templateCsv = 'product_slug,product_name,category,product_status,description,sku,variant_name,retail_price,stock_on_hand,low_stock_at,sku_active\r\n'
  + 'example-hair-oil,Example Hair Oil,Hair oils,draft,Short product description,NF-EXAMPLE-100,100 ml,4500.00,24,5,yes\r\n';

function CatalogueImportDrawer({ onClose, onApplied }: { onClose: () => void; onApplied: () => void }) {
  const notice = useNotice();
  const { canManage } = useConsole();
  const [csv, setCsv] = useState('');
  const [fileName, setFileName] = useState('');
  const [reason, setReason] = useState('');
  const [result, setResult] = useState<CatalogueImport | null>(null);
  const [busy, setBusy] = useState<'' | 'preview' | 'apply'>('');
  const [error, setError] = useState('');
  async function pick(file: File | undefined) {
    setResult(null); setError('');
    if (!file) return;
    if (!/\.csv$/i.test(file.name)) { setError('Choose a .csv file. In Excel or Google Sheets use "Save as / Download → CSV".'); return; }
    if (file.size > 850_000) { setError('The file is too large. Split it into smaller files.'); return; }
    setFileName(file.name);
    setCsv(await file.text());
  }
  async function run(apply: boolean) {
    if (!csv) { setError('Choose a CSV file first.'); return; }
    if (apply && result?.summary.stockChanges && reason.trim().length < 3) { setError('Give a reason for the stock changes.'); return; }
    setBusy(apply ? 'apply' : 'preview'); setError('');
    try {
      const next = await consoleApi.importCatalogue({ csv, apply, ...(reason.trim() ? { reason: reason.trim() } : {}) });
      setResult(next);
      if (apply) { notice('success', `Import applied: ${next.summary.skus.create} new and ${next.summary.skus.update} updated SKUs.`); onApplied(); }
    } catch (failure) { setError(errorText(failure)); } finally { setBusy(''); }
  }
  const s = result?.summary;
  const changed = result?.rows.filter(r => r.errors.length || r.action !== 'unchanged') ?? [];
  const canApply = canManage && result && !result.applied && !s?.errors && (s!.skus.create + s!.skus.update + s!.products.create + s!.products.update) > 0
    && (!s!.stockChanges || result.inventoryPermission);
  return (
    <Drawer open wide title="Import or export catalogue" description="Update products, SKUs, retail prices, stock and low-stock alerts in bulk from a spreadsheet."
      onClose={() => { if (!busy) onClose(); }}
      footer={<><Button variant="outline" onClick={onClose} disabled={!!busy}>Close</Button>
        {canManage && <Button variant="outline" loading={busy === 'preview'} disabled={!csv || !!busy} onClick={() => void run(false)}>Preview changes</Button>}
        {canManage && <Button loading={busy === 'apply'} disabled={!canApply || !!busy} onClick={() => void run(true)}>Apply import</Button>}</>}>
      <div className="space-y-6">
        <Card title="1. Download" description="Export the current catalogue, edit it in a spreadsheet, then import it back. Rows are matched by SKU; products by slug.">
          <div className="flex flex-wrap gap-2">
            <a className="inline-flex items-center gap-2 rounded-xl border border-[#D7D9CF] bg-white px-4 py-2 text-sm font-semibold text-[#1F241F] hover:bg-[#F4F5EF]" href={consoleApi.catalogueExportUrl} download>
              <Download aria-hidden className="size-4" />Export current catalogue</a>
            <a className="inline-flex items-center gap-2 rounded-xl border border-[#D7D9CF] bg-white px-4 py-2 text-sm font-semibold text-[#1F241F] hover:bg-[#F4F5EF]"
              href={`data:text/csv;charset=utf-8,${encodeURIComponent(templateCsv)}`} download="nature-field-catalogue-template.csv">
              <FileSpreadsheet aria-hidden className="size-4" />Download blank template</a>
          </div>
          <ul className="mt-4 list-disc space-y-1 pl-5 text-xs text-[#5A6258]">
            <li><b>retail_price</b> is in Naira (e.g. 4500.00). Leave it blank to keep the price as “not set”.</li>
            <li><b>stock_on_hand</b> sets the counted quantity. Leave blank to keep stock unchanged. Each change is recorded as a stock movement.</li>
            <li><b>low_stock_at</b> blank turns the low-stock alert off. <b>sku_active</b> is yes or no.</li>
            <li>Products or SKUs missing from the file are not changed or deleted.</li>
          </ul>
        </Card>
        {canManage && <Card title="2. Upload and preview">
          <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-[#D7D9CF] bg-[#FBFBF8] p-6 text-center text-sm hover:border-[#285B3B]">
            <Upload aria-hidden className="size-6 text-[#285B3B]" />
            <span className="font-semibold">{fileName || 'Choose a CSV file'}</span>
            <span className="text-xs text-[#5A6258]">Up to 2,000 rows. Nothing changes until you press Apply import.</span>
            <input type="file" accept=".csv,text/csv" className="sr-only" aria-label="Catalogue CSV file" onChange={e => void pick(e.target.files?.[0])} />
          </label>
          {error && <p role="alert" className="mt-3 rounded-lg bg-[#FBE9E7] p-3 text-sm text-[#A32A24]">{error}</p>}
        </Card>}
        {result && s && <Card title={result.applied ? 'Import applied' : '3. Review changes'}
          description={result.applied ? 'The catalogue, storefront and wholesale catalogue now reflect these changes.' : s.errors ? 'Fix the rows marked in red, save the file and choose it again.' : 'Check the changes below, then press Apply import.'}>
          <div className="grid gap-3 sm:grid-cols-4">
            {[['New products', s.products.create], ['Updated products', s.products.update], ['New SKUs', s.skus.create], ['Updated SKUs', s.skus.update]].map(([label, n]) => (
              <div key={label} className="rounded-xl bg-[#F4F5EF] p-3"><p className="text-xs text-[#5A6258]">{label}</p><p className="text-xl font-semibold tabular-nums">{n}</p></div>))}
          </div>
          <p className="mt-3 text-sm text-[#5A6258]">{s.rows} rows · {s.skus.unchanged} unchanged · {s.stockChanges} stock change{s.stockChanges === 1 ? '' : 's'}
            {s.errors ? <> · <span className="font-semibold text-[#A32A24]">{s.errors} problem{s.errors === 1 ? '' : 's'}</span></> : null}</p>
          {!result.applied && s.stockChanges > 0 && (result.inventoryPermission
            ? <div className="mt-4"><TextInput label="Reason for stock changes" value={reason} placeholder="e.g. Monthly stock count — Ikeja warehouse" onChange={e => setReason(e.target.value)} /></div>
            : <p className="mt-4 rounded-lg bg-[#FFF4DF] p-3 text-sm text-[#6A4305]">Your role cannot change stock. Remove the stock_on_hand values or ask an inventory manager to import this file.</p>)}
          {changed.length ? <ul className="mt-4 max-h-[26rem] divide-y divide-[#EEEFE8] overflow-auto rounded-xl border border-[#E4E5DC]">
            {changed.map(r => (
              <li key={r.line} className={`p-3 text-sm ${r.errors.length ? 'bg-[#FDF3F1]' : ''}`}>
                <div className="flex flex-wrap items-center gap-2"><span className="text-xs text-[#8A9186]">Line {r.line}</span><b>{r.sku || '—'}</b><span className="text-xs text-[#5A6258]">{r.slug}</span>
                  {r.errors.length ? <Badge tone="red">Problem</Badge> : <Badge tone={r.action === 'create' ? 'green' : 'blue'}>{r.action === 'create' ? 'New' : 'Update'}</Badge>}</div>
                {[...r.errors.map(e => ['e', e]), ...r.changes.map(c => ['c', c])].map(([k, t], i) => (
                  <p key={i} className={`mt-1 text-xs ${k === 'e' ? 'font-semibold text-[#A32A24]' : 'text-[#3F463E]'}`}>{t}</p>))}
              </li>))}
          </ul> : <p className="mt-4 text-sm text-[#5A6258]">No differences from the current catalogue.</p>}
        </Card>}
      </div>
    </Drawer>
  );
}

export function ProductsPage() {
  const { search } = useRouter();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<'' | Product['status']>('');
  const [category, setCategory] = useState('');
  const query = useDebounced(q.trim());
  const { data, error, loading, reload } = useLoad(() => consoleApi.products({ q: query, status, category }), [query, status, category]);
  const [editing, setEditing] = useState<ProductDraft | null>(null);
  const [opening, setOpening] = useState(false);
  const [importing, setImporting] = useState(false);
  const notice = useNotice();
  const { sorted, sort, onSort } = useSorted(data?.products ?? [], 'updated' as 'name' | 'updated' | 'stock' | 'status',
    (p, k) => k === 'name' ? p.name : k === 'status' ? p.status : k === 'stock' ? p.variants.reduce((s, v) => s + v.available, 0) : Date.parse(p.updatedAt), -1);
  const paged = usePaged(sorted, 20);
  async function open(id: string) {
    setOpening(true);
    try { setEditing(toDraft((await consoleApi.product(id)).product)); } catch (failure) { notice('error', errorText(failure)); } finally { setOpening(false); }
  }
  React.useEffect(() => { const id = new URLSearchParams(search).get('product'); if (id) void open(id); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const gaps = useMemo(() => {
    const active = (data?.products ?? []).filter(p => p.status === 'active');
    const skus = active.flatMap(p => p.variants.filter(v => v.active));
    return { noImage: active.filter(p => !p.images.length).length, noPrice: skus.filter(v => v.retailPriceMinor === null).length, noStock: skus.filter(v => v.state === 'out').length };
  }, [data]);
  const filtered = !!(q || status || category);
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Catalogue" title="Products" description="Manage product information, SKUs, retail prices and images."
        actions={<><Button variant="outline" onClick={() => setImporting(true)}><FileSpreadsheet aria-hidden className="size-4" />Import / export</Button>
          <ManageButton onClick={() => setEditing(toDraft())}><Plus aria-hidden className="size-4" />New product</ManageButton></>} />
      {!filtered && data && (gaps.noImage + gaps.noPrice + gaps.noStock > 0) && (
        <div role="status" className="rounded-2xl border border-[#EED29A] bg-[#FDF3DD] p-4 text-sm text-[#6A4305]">
          <p className="font-semibold">Shop readiness: some active products need attention</p>
          <ul className="mt-1 flex flex-wrap gap-x-5 gap-y-1">
            {gaps.noImage > 0 && <li>{gaps.noImage} without a photo</li>}
            {gaps.noPrice > 0 && <li>{gaps.noPrice} SKU{gaps.noPrice === 1 ? '' : 's'} without a retail price (not purchasable)</li>}
            {gaps.noStock > 0 && <li>{gaps.noStock} SKU{gaps.noStock === 1 ? '' : 's'} out of stock — set quantities in Inventory or by CSV import</li>}
          </ul>
        </div>)}
      <Card padded={false}>
        <div className="flex flex-col gap-3 border-b border-[#EEEFE8] p-4 lg:flex-row lg:items-center">
          <label className="relative flex-1"><span className="sr-only">Search products</span><Search aria-hidden className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8A9186]" />
            <input className={`${inputClass} pl-9`} placeholder="Search by product name or SKU" value={q} onChange={e => setQ(e.target.value)} /></label>
          <select aria-label="Category" className={`${inputClass} lg:w-48`} value={category} onChange={e => setCategory(e.target.value)}>
            <option value="">All categories</option>{data?.categories.map(c => <option key={c}>{c}</option>)}</select>
          <Tabs label="Status" value={status} onChange={setStatus} items={[{ id: '', label: 'All' }, { id: 'active', label: 'Active' }, { id: 'draft', label: 'Draft' }, { id: 'archived', label: 'Archived' }]} />
        </div>
        {error ? <div className="p-4"><ErrorPanel message={error} retry={reload} /></div> : loading && !data ? <div className="p-4"><Loading /></div> : sorted.length ? <>
          <Table label="Products">
            <thead><tr><th className={`${th} w-14`}><span className="sr-only">Image</span></th><SortHeader label="Product" sortKey="name" sort={sort} onSort={onSort} />
              <th className={th}>SKUs</th><SortHeader label="Available" sortKey="stock" sort={sort} onSort={onSort} align="right" />
              <th className={`${th} text-right`}>Retail price</th><SortHeader label="Status" sortKey="status" sort={sort} onSort={onSort} /><SortHeader label="Updated" sortKey="updated" sort={sort} onSort={onSort} /></tr></thead>
            <tbody>{paged.slice.map(p => {
              const prices = p.variants.map(v => v.retailPriceMinor).filter((v): v is number => v !== null);
              const worst = p.variants.some(v => v.active && v.state === 'out') ? 'out' : p.variants.some(v => v.active && v.state === 'low') ? 'low' : null;
              return (
                <tr key={p.id} className="cursor-pointer hover:bg-[#FAFAF7]" onClick={() => void open(p.id)}>
                  <td className={td}>{p.images[0] ? <img src={p.images[0].url} alt="" className="size-10 rounded-lg object-cover" /> : <span className="grid size-10 place-items-center rounded-lg bg-[#F0F1EC]"><Package aria-hidden className="size-4 text-[#8A9186]" /></span>}</td>
                  <td className={td}><button type="button" className="text-left font-semibold text-[#1F241F] hover:underline" onClick={e => { e.stopPropagation(); void open(p.id); }}>{p.name}</button><p className="text-xs text-[#6F786D]">{p.category || 'Uncategorised'}</p></td>
                  <td className={`${td} text-xs`}>{p.variants.map(v => v.sku).slice(0, 3).join(', ')}{p.variants.length > 3 && ` +${p.variants.length - 3}`}</td>
                  <td className={`${td} text-right tabular-nums`}>{p.variants.reduce((s, v) => s + v.available, 0)}{worst && <span className="ml-2"><StatusBadge status={worst} label={stockLabel[worst]} /></span>}</td>
                  <td className={`${td} text-right tabular-nums`}>{prices.length ? formatMoney(Math.min(...prices)) + (prices.length > 1 && Math.max(...prices) !== Math.min(...prices) ? '+' : '') : <span className="text-[#8A9186]">Not set</span>}</td>
                  <td className={td}><StatusBadge status={p.status} /></td><td className={`${td} whitespace-nowrap text-xs`}>{formatDate(p.updatedAt)}</td>
                </tr>);
            })}</tbody>
          </Table><Pager {...paged} /></> : <div className="p-5"><Empty icon={Package} title={q || status || category ? 'No products match these filters' : 'No products yet'}
            text="Create a product, add its SKUs, then receive stock from Inventory." action={<ManageButton onClick={() => setEditing(toDraft())}>New product</ManageButton>} /></div>}
      </Card>
      {opening && <div className="fixed inset-0 z-40 grid place-items-center bg-black/10"><Loading rows={1} label="Opening product" /></div>}
      {importing && <CatalogueImportDrawer onClose={() => setImporting(false)} onApplied={reload} />}
      {editing && <ProductEditor key={editing.id ?? 'new'} initial={editing} categories={data?.categories ?? []} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
    </div>
  );
}

const movementLabel: Record<string, string> = { receive: 'Received', adjust: 'Adjusted', count: 'Stock count', reserve: 'Reserved for order', release: 'Released', fulfil: 'Fulfilled' };

function StockModal({ item, onClose, onSaved }: { item: InventoryItem; onClose: () => void; onSaved: () => void }) {
  const notice = useNotice();
  const [type, setType] = useState<'receive' | 'adjust' | 'count'>('receive');
  const [quantity, setQuantity] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const n = Number(quantity);
  const resulting = !quantity || !Number.isInteger(n) ? null : type === 'count' ? n : item.stockOnHand + n;
  async function submit() {
    if (!quantity || !Number.isInteger(n)) return setError('Enter a whole number.');
    if (type === 'receive' && n <= 0) return setError('Received quantity must be positive.');
    if (reason.trim().length < 3) return setError('Give a reason for this change.');
    setBusy(true); setError('');
    try { await consoleApi.adjustStock(item.id, { type, quantity: n, reason: reason.trim() }); notice('success', `Stock updated for ${item.sku}.`); onSaved(); }
    catch (failure) { setError(errorText(failure)); } finally { setBusy(false); }
  }
  return (
    <Modal open title={`Update stock · ${item.sku}`} onClose={onClose} footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button loading={busy} onClick={() => void submit()}>Record change</Button></>}>
      <div className="space-y-4">
        <p className="text-xs text-[#5A6258]">{item.product.name} · {item.name}. On hand {item.stockOnHand}, reserved {item.stockReserved}, available {item.available}.</p>
        <Tabs label="Change type" value={type} onChange={setType} items={[{ id: 'receive', label: 'Receive' }, { id: 'adjust', label: 'Adjust ±' }, { id: 'count', label: 'Stock count' }]} />
        <TextInput label={type === 'count' ? 'Counted quantity on hand' : type === 'receive' ? 'Quantity received' : 'Change (use − for a reduction)'} inputMode="numeric" value={quantity} onChange={e => setQuantity(e.target.value)} />
        <TextInput label="Reason" placeholder={type === 'receive' ? 'e.g. Supplier delivery PO-1042' : 'e.g. Damaged in storage'} value={reason} onChange={e => setReason(e.target.value)} />
        {resulting !== null && <p className={`rounded-lg p-2 text-xs ${resulting < item.stockReserved ? 'bg-[#FDF0EF] text-[#A32A24]' : 'bg-[#F5F6F1] text-[#2F362F]'}`}>On hand after change: <strong>{resulting}</strong>{resulting < item.stockReserved && ` — below the ${item.stockReserved} units reserved for open orders`}</p>}
        {error && <p role="alert" className="text-sm text-[#A32A24]">{error}</p>}
      </div>
    </Modal>
  );
}

function Ledger({ item, onClose }: { item: InventoryItem; onClose: () => void }) {
  const { data, error, loading, reload } = useLoad(() => consoleApi.movements(item.id), [item.id]);
  return (
    <Drawer open title={`Stock history · ${item.sku}`} description={`${item.product.name} · ${item.name}`} onClose={onClose}>
      {error ? <ErrorPanel message={error} retry={reload} /> : loading ? <Loading /> : data?.movements.length ? (
        <ol className="space-y-2">{data.movements.map((m: Movement) => (
          <li key={m.id} className="rounded-xl border border-[#E4E5DC] bg-white p-3 text-sm">
            <div className="flex items-center justify-between gap-2"><span className="font-semibold">{movementLabel[m.type] ?? m.type}</span>
              <span className={`tabular-nums font-semibold ${m.quantity < 0 ? 'text-[#A32A24]' : 'text-[#285B3B]'}`}>{m.quantity > 0 ? '+' : ''}{m.quantity}</span></div>
            <p className="mt-1 text-xs text-[#5A6258]">{m.reason}{m.reference && ` · ${m.reference}`}</p>
            <p className="mt-1 text-[11px] text-[#8A9186]">{formatDate(m.createdAt, true)} · on hand {m.onHandAfter} · reserved {m.reservedAfter}</p>
          </li>))}</ol>
      ) : <Empty icon={History} title="No stock movements yet" />}
    </Drawer>
  );
}

export function InventoryPage() {
  const { canManage } = useConsole();
  const [q, setQ] = useState('');
  const [state, setState] = useState<'' | 'in' | 'low' | 'out'>('');
  const query = useDebounced(q.trim());
  const { data, error, loading, reload } = useLoad(() => consoleApi.inventory({ q: query, state }), [query, state]);
  const [adjust, setAdjust] = useState<InventoryItem | null>(null);
  const [ledger, setLedger] = useState<InventoryItem | null>(null);
  const items = useMemo(() => data?.items ?? [], [data]);
  const { sorted, sort, onSort } = useSorted(items, 'sku' as 'sku' | 'product' | 'onHand' | 'reserved' | 'available',
    (v, k) => k === 'sku' ? v.sku : k === 'product' ? v.product.name : k === 'onHand' ? v.stockOnHand : k === 'reserved' ? v.stockReserved : v.available);
  const paged = usePaged(sorted, 25);
  const totals = items.reduce((t, v) => ({ onHand: t.onHand + v.stockOnHand, reserved: t.reserved + v.stockReserved }), { onHand: 0, reserved: 0 });
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Catalogue" title="Inventory" description="Every stock change is recorded with a reason. Wholesale orders reserve stock on submission and consume it on fulfilment." />
      <div className="grid grid-cols-3 gap-3">
        <Card><p className="text-xs text-[#5A6258]">Units on hand</p><p className="text-xl font-semibold tabular-nums">{totals.onHand.toLocaleString()}</p></Card>
        <Card><p className="text-xs text-[#5A6258]">Reserved for orders</p><p className="text-xl font-semibold tabular-nums">{totals.reserved.toLocaleString()}</p></Card>
        <Card><p className="text-xs text-[#5A6258]">SKUs shown</p><p className="text-xl font-semibold tabular-nums">{items.length}</p></Card>
      </div>
      <Card padded={false}>
        <div className="flex flex-col gap-3 border-b border-[#EEEFE8] p-4 lg:flex-row lg:items-center">
          <label className="relative flex-1"><span className="sr-only">Search inventory</span><Search aria-hidden className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8A9186]" />
            <input className={`${inputClass} pl-9`} placeholder="Search by SKU or product" value={q} onChange={e => setQ(e.target.value)} /></label>
          <Tabs label="Stock state" value={state} onChange={setState} items={[{ id: '', label: 'All' }, { id: 'in', label: 'In stock' }, { id: 'low', label: 'Low' }, { id: 'out', label: 'Out' }]} />
        </div>
        {error ? <div className="p-4"><ErrorPanel message={error} retry={reload} /></div> : loading && !data ? <div className="p-4"><Loading /></div> : sorted.length ? <>
          <Table label="Inventory">
            <thead><tr><SortHeader label="SKU" sortKey="sku" sort={sort} onSort={onSort} /><SortHeader label="Product" sortKey="product" sort={sort} onSort={onSort} />
              <SortHeader label="On hand" sortKey="onHand" sort={sort} onSort={onSort} align="right" /><SortHeader label="Reserved" sortKey="reserved" sort={sort} onSort={onSort} align="right" />
              <SortHeader label="Available" sortKey="available" sort={sort} onSort={onSort} align="right" /><th className={th}>State</th><th className={`${th} text-right`}>Actions</th></tr></thead>
            <tbody>{paged.slice.map(v => (
              <tr key={v.id} className={v.active ? '' : 'opacity-60'}>
                <td className={`${td} font-mono text-xs`}>{v.sku}</td>
                <td className={td}>{v.product.name}<p className="text-xs text-[#6F786D]">{v.name}{!v.active && ' · inactive'}</p></td>
                <td className={`${td} text-right tabular-nums`}>{v.stockOnHand}</td><td className={`${td} text-right tabular-nums`}>{v.stockReserved}</td>
                <td className={`${td} text-right font-semibold tabular-nums`}>{v.available}</td>
                <td className={td}><StatusBadge status={v.state} label={stockLabel[v.state]} /></td>
                <td className={`${td} text-right`}><div className="flex justify-end gap-1">
                  <Button size="sm" variant="ghost" onClick={() => setLedger(v)} aria-label={`History for ${v.sku}`}><History aria-hidden className="size-4" /></Button>
                  {canManage && <Button size="sm" variant="outline" onClick={() => setAdjust(v)}><ArrowDownUp aria-hidden className="size-3.5" />Update</Button>}
                </div></td>
              </tr>))}</tbody>
          </Table><Pager {...paged} /></> : <div className="p-5"><Empty icon={Boxes} title="No SKUs found" text="Create products with SKUs to manage stock here." /></div>}
      </Card>
      {adjust && <StockModal item={adjust} onClose={() => setAdjust(null)} onSaved={() => { setAdjust(null); reload(); }} />}
      {ledger && <Ledger item={ledger} onClose={() => setLedger(null)} />}
    </div>
  );
}
