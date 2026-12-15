import type { Router } from 'express';
import { z } from 'zod';
import type { Database } from './db';
import { Prisma } from './generated/prisma/client';
import { ApiError, parse, recordAudit, wrap, type ApiContext } from './http';
import { MAX_STORED_INTEGER } from './wholesaleRules';

export const CATALOGUE_COLUMNS = [
  'product_slug', 'product_name', 'category', 'product_status', 'description',
  'sku', 'variant_name', 'retail_price', 'stock_on_hand', 'low_stock_at', 'sku_active',
] as const;
type Column = typeof CATALOGUE_COLUMNS[number];
const MAX_ROWS = 2000;
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const skuPattern = /^[A-Za-z0-9._-]{2,60}$/;
const statuses = ['draft', 'active', 'archived'] as const;

/** RFC 4180 parser: quoted fields, escaped quotes, CRLF/LF and embedded newlines. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  const src = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"' && field === '') quoted = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      row.push(field); rows.push(row); row = []; field = '';
    } else field += c;
  }
  if (quoted) throw new ApiError(400, 'INVALID_CSV', 'The file has an unclosed quoted value.');
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows.filter(r => r.some(v => v.trim() !== ''));
}

// Spreadsheet apps execute cells starting with these characters as formulas.
const formulaStart = /^[=+\-@\t\r]/;
function cell(value: string | number | null) {
  let text = value === null ? '' : String(value);
  if (formulaStart.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}
const unescapeFormula = (v: string) => (/^'[=+\-@\t\r]/.test(v) ? v.slice(1) : v);

export function toMajor(minor: number | null) {
  return minor === null ? '' : (minor / 100).toFixed(2);
}

type RowPlan = { line: number; slug: string; sku: string; action: 'create' | 'update' | 'unchanged'; changes: string[]; errors: string[] };
type ProductDraft = { slug: string; name?: string; category?: string; status?: typeof statuses[number]; description?: string; lines: number[] };
type VariantDraft = {
  line: number; slug: string; sku: string; name?: string; retailPriceMinor?: number | null;
  stockOnHand?: number; lowStockAt?: number | null; active?: boolean;
};

async function buildPlan(db: Database | Prisma.TransactionClient, csv: string) {
  const table = parseCsv(csv);
  if (!table.length) throw new ApiError(400, 'INVALID_CSV', 'The file is empty.');
  const header = table[0].map(h => h.trim().toLowerCase());
  const unknown = header.filter(h => !(CATALOGUE_COLUMNS as readonly string[]).includes(h));
  if (unknown.length) throw new ApiError(400, 'INVALID_CSV', `Unknown column(s): ${unknown.join(', ')}. Download the template to see the expected columns.`);
  for (const required of ['product_slug', 'sku'] as const) {
    if (!header.includes(required)) throw new ApiError(400, 'INVALID_CSV', `The "${required}" column is required.`);
  }
  if (new Set(header).size !== header.length) throw new ApiError(400, 'INVALID_CSV', 'Each column may appear only once.');
  const body = table.slice(1);
  if (!body.length) throw new ApiError(400, 'INVALID_CSV', 'The file has no product rows.');
  if (body.length > MAX_ROWS) throw new ApiError(400, 'INVALID_CSV', `Import at most ${MAX_ROWS} rows at a time.`);

  const has = (c: Column) => header.includes(c);
  const rows: RowPlan[] = [];
  const products = new Map<string, ProductDraft>();
  const variants: VariantDraft[] = [];
  const seenSkus = new Map<string, number>();

  body.forEach((raw, index) => {
    const line = index + 2;
    const get = (c: Column) => {
      const i = header.indexOf(c);
      return i < 0 ? '' : unescapeFormula((raw[i] ?? '').trim());
    };
    const errors: string[] = [];
    const slug = get('product_slug').toLowerCase();
    const sku = get('sku').toUpperCase();
    if (raw.length > header.length) errors.push('This row has more values than there are columns.');
    if (!slugPattern.test(slug) || slug.length > 120) errors.push('product_slug must be lowercase words separated by dashes.');
    if (!skuPattern.test(sku)) errors.push('sku must be 2–60 letters, numbers, dots, dashes or underscores.');
    if (seenSkus.has(sku)) errors.push(`SKU ${sku} already appears on line ${seenSkus.get(sku)}.`);
    else seenSkus.set(sku, line);

    const product = products.get(slug) ?? { slug, lines: [] };
    product.lines.push(line);
    const setProduct = <K extends 'name' | 'category' | 'status' | 'description'>(key: K, value: ProductDraft[K] | undefined, label: string) => {
      if (value === undefined || value === '') return;
      if (product[key] !== undefined && product[key] !== value) errors.push(`${label} differs from an earlier row for ${slug}.`);
      else product[key] = value;
    };
    const name = get('product_name');
    if (name && (name.length < 2 || name.length > 150)) errors.push('product_name must be 2–150 characters.');
    setProduct('name', name, 'product_name');
    const category = get('category');
    if (category.length > 60) errors.push('category must be at most 60 characters.');
    setProduct('category', category, 'category');
    const status = get('product_status').toLowerCase();
    if (status && !(statuses as readonly string[]).includes(status)) errors.push('product_status must be draft, active or archived.');
    else setProduct('status', status as ProductDraft['status'], 'product_status');
    const description = get('description');
    if (description.length > 4000) errors.push('description must be at most 4000 characters.');
    setProduct('description', description, 'description');
    products.set(slug, product);

    const variantName = get('variant_name');
    if (variantName.length > 100) errors.push('variant_name must be at most 100 characters.');
    const priceText = get('retail_price').replace(/,/g, '');
    let retailPriceMinor: number | null = null;
    if (priceText) {
      if (!/^\d+(\.\d{1,2})?$/.test(priceText)) errors.push('retail_price must be a positive amount with up to 2 decimal places.');
      else {
        retailPriceMinor = Math.round(Number(priceText) * 100);
        if (retailPriceMinor > MAX_STORED_INTEGER) errors.push('retail_price is too large.');
      }
    }
    const integer = (c: Column, label: string) => {
      const v = get(c).replace(/,/g, '');
      if (!v) return undefined;
      if (!/^\d+$/.test(v) || Number(v) > Math.min(MAX_STORED_INTEGER, 1_000_000_000)) { errors.push(`${label} must be a whole number of zero or more.`); return undefined; }
      return Number(v);
    };
    const stockOnHand = integer('stock_on_hand', 'stock_on_hand');
    // A missing column leaves the value unchanged; a blank cell in a present column clears it.
    const lowStockAt = has('low_stock_at') ? integer('low_stock_at', 'low_stock_at') ?? null : undefined;
    const activeText = get('sku_active').toLowerCase();
    let active: boolean | undefined;
    if (['yes', 'true', '1', 'active'].includes(activeText)) active = true;
    else if (['no', 'false', '0', 'inactive'].includes(activeText)) active = false;
    else if (activeText) errors.push('sku_active must be yes or no.');

    variants.push({ line, slug, sku, name: variantName || undefined, retailPriceMinor: has('retail_price') ? retailPriceMinor : undefined, stockOnHand, lowStockAt, active });
    rows.push({ line, slug, sku, action: 'unchanged', changes: [], errors });
  });

  const slugs = [...products.keys()];
  const existingProducts = await db.product.findMany({ where: { slug: { in: slugs } } });
  const upperSkus = variants.map(v => v.sku);
  const matches = upperSkus.length ? await db.$queryRaw<{ id: string }[]>`SELECT id FROM "ProductVariant" WHERE upper(sku) = ANY(${upperSkus})` : [];
  const existingVariants = await db.productVariant.findMany({ where: { id: { in: matches.map(m => m.id) } }, include: { product: { select: { slug: true } } } });
  const productBySlug = new Map(existingProducts.map(p => [p.slug, p]));
  // SKUs are matched case-insensitively so older mixed-case SKUs are updated rather than duplicated.
  const variantBySku = new Map(existingVariants.map(v => [v.sku.toUpperCase(), v]));
  const rowByLine = new Map(rows.map(r => [r.line, r]));

  const productChanges = new Map<string, { action: 'create' | 'update' | 'unchanged'; data: Partial<ProductDraft> }>();
  for (const draft of products.values()) {
    const current = productBySlug.get(draft.slug);
    const first = rowByLine.get(draft.lines[0])!;
    if (!current) {
      if (!draft.name) first.errors.push(`product_name is required to create the new product ${draft.slug}.`);
      productChanges.set(draft.slug, { action: 'create', data: draft });
      first.changes.push(`New product "${draft.name ?? draft.slug}" (${draft.status ?? 'draft'})`);
      continue;
    }
    const data: Partial<ProductDraft> = {};
    for (const key of ['name', 'category', 'status', 'description'] as const) {
      if (draft[key] !== undefined && draft[key] !== current[key]) {
        (data as Record<string, unknown>)[key] = draft[key];
        first.changes.push(key === 'description' ? 'Product description updated' : `Product ${key}: ${current[key] || '—'} → ${draft[key]}`);
      }
    }
    productChanges.set(draft.slug, { action: Object.keys(data).length ? 'update' : 'unchanged', data });
  }

  let stockChanges = 0;
  for (const v of variants) {
    const row = rowByLine.get(v.line)!;
    const current = variantBySku.get(v.sku);
    if (!current) {
      if (!v.name) row.errors.push(`variant_name is required to create the new SKU ${v.sku}.`);
      row.action = 'create';
      row.changes.push(`New SKU ${v.sku}${v.retailPriceMinor == null ? ' (price pending)' : ''}`);
      if (v.stockOnHand) { row.changes.push(`Opening stock ${v.stockOnHand}`); stockChanges++; }
      continue;
    }
    if (current.product.slug !== v.slug) {
      row.errors.push(`SKU ${v.sku} belongs to product ${current.product.slug}. SKUs cannot be moved between products by import.`);
      continue;
    }
    if (v.name && v.name !== current.name) row.changes.push(`Name: ${current.name} → ${v.name}`);
    if (v.retailPriceMinor !== undefined && v.retailPriceMinor !== current.retailPriceMinor) row.changes.push(`Retail price: ${toMajor(current.retailPriceMinor) || 'pending'} → ${toMajor(v.retailPriceMinor) || 'pending'}`);
    if (v.lowStockAt !== undefined && v.lowStockAt !== current.lowStockAt) row.changes.push(`Low-stock alert: ${current.lowStockAt ?? 'off'} → ${v.lowStockAt ?? 'off'}`);
    if (v.active !== undefined && v.active !== current.active) row.changes.push(v.active ? 'SKU reactivated' : 'SKU deactivated');
    if (v.stockOnHand !== undefined && v.stockOnHand !== current.stockOnHand) {
      if (v.stockOnHand < current.stockReserved) row.errors.push(`stock_on_hand cannot be below the ${current.stockReserved} units reserved for open orders.`);
      row.changes.push(`Stock on hand: ${current.stockOnHand} → ${v.stockOnHand}`);
      stockChanges++;
    }
    row.action = row.changes.length ? 'update' : 'unchanged';
  }

  const errorCount = rows.reduce((n, r) => n + r.errors.length, 0);
  const count = (action: string, list: { action: string }[]) => list.filter(x => x.action === action).length;
  const productList = [...productChanges.values()];
  return {
    rows, productChanges, variants, variantBySku, productBySlug, hasStockColumn: has('stock_on_hand'),
    summary: {
      rows: rows.length, errors: errorCount, stockChanges,
      products: { create: count('create', productList), update: count('update', productList), unchanged: count('unchanged', productList) },
      skus: { create: count('create', rows), update: count('update', rows), unchanged: count('unchanged', rows) },
    },
  };
}

export function catalogueCsvRoutes(router: Router, db: Database, ctx: ApiContext) {
  router.get('/admin/products/export.csv', wrap(async (req, res) => {
    await ctx.staff(req);
    const products = await db.product.findMany({ orderBy: { name: 'asc' }, include: { variants: { orderBy: { sku: 'asc' } } } });
    const lines = [CATALOGUE_COLUMNS.join(',')];
    for (const p of products) for (const v of p.variants) {
      lines.push([p.slug, p.name, p.category, p.status, p.description, v.sku, v.name, toMajor(v.retailPriceMinor),
        v.stockOnHand, v.lowStockAt, v.active ? 'yes' : 'no'].map(cell).join(','));
    }
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="nature-field-catalogue-${new Date().toISOString().slice(0, 10)}.csv"`);
    res.setHeader('Cache-Control', 'no-store');
    res.send(`\uFEFF${lines.join('\r\n')}\r\n`);
  }));

  router.post('/admin/products/import', wrap(async (req, res) => {
    const actor = await ctx.staff(req, 'catalogue.manage');
    const input = parse(z.strictObject({
      csv: z.string().min(1, 'Choose a CSV file.').max(900_000, 'The file is too large. Split it into smaller files.'),
      apply: z.boolean(),
      reason: z.string().trim().max(300).optional(),
    }), req.body, 'INVALID_CSV');
    const preview = await buildPlan(db, input.csv);
    const needsInventory = preview.summary.stockChanges > 0 && !actor.permissions.includes('inventory.manage');
    const respond = (applied: boolean, plan: typeof preview) => ({ applied, summary: plan.summary, rows: plan.rows, inventoryPermission: !needsInventory });
    if (!input.apply) return void res.json(respond(false, preview));
    if (preview.summary.errors) throw new ApiError(400, 'INVALID_CSV', 'Fix the highlighted rows before importing.');
    if (needsInventory) throw new ApiError(403, 'ACCESS_DENIED', 'Your role cannot change stock. Remove the stock_on_hand values or ask an inventory manager.');
    const reason = input.reason && input.reason.length >= 3 ? input.reason : '';
    if (preview.summary.stockChanges && !reason) throw new ApiError(400, 'INVALID_CSV', 'Give a reason for the stock changes in this import.');

    const plan = await db.$transaction(async tx => {
      const skus = preview.variants.map(v => v.sku);
      await tx.$queryRaw`SELECT id FROM "ProductVariant" WHERE upper(sku) = ANY(${skus}) FOR UPDATE`;
      // Re-plan inside the transaction so stock figures reflect locked rows.
      const current = await buildPlan(tx, input.csv);
      if (current.summary.errors) throw new ApiError(409, 'STALE_IMPORT', 'The catalogue changed while you were reviewing. Preview the file again.');
      const productIds = new Map<string, string>();
      for (const [slug, change] of current.productChanges) {
        const existing = current.productBySlug.get(slug);
        const { lines: _l, slug: _s, ...data } = change.data as ProductDraft;
        if (!existing) {
          const created = await tx.product.create({ data: { slug, name: data.name!, category: data.category ?? '', status: data.status ?? 'draft', description: data.description ?? '', mediaIds: [] } });
          productIds.set(slug, created.id);
          await recordAudit(tx, actor.id, 'product.created', created.id, res.locals.correlationId);
        } else {
          productIds.set(slug, existing.id);
          if (change.action === 'update') {
            await tx.product.update({ where: { id: existing.id }, data });
            await recordAudit(tx, actor.id, 'product.updated', existing.id, res.locals.correlationId);
          }
        }
      }
      for (const v of current.variants) {
        const existing = current.variantBySku.get(v.sku);
        const values = {
          ...(v.retailPriceMinor !== undefined ? { retailPriceMinor: v.retailPriceMinor } : {}), ...(v.lowStockAt !== undefined ? { lowStockAt: v.lowStockAt } : {}),
          ...(v.name ? { name: v.name } : {}), ...(v.active !== undefined ? { active: v.active } : {}),
        };
        if (!existing) {
          const created = await tx.productVariant.create({ data: { ...values, name: v.name!, sku: v.sku, productId: productIds.get(v.slug)!, stockOnHand: v.stockOnHand ?? 0 } });
          if (v.stockOnHand) await tx.stockMovement.create({ data: { variantId: created.id, type: 'count', quantity: v.stockOnHand,
            onHandAfter: v.stockOnHand, reservedAfter: 0, reason: `CSV import: ${reason}`.slice(0, 300), reference: 'csv-import', actorId: actor.id } });
          continue;
        }
        const row = current.rows.find(r => r.line === v.line)!;
        if (row.action !== 'update') continue;
        const stockChanged = v.stockOnHand !== undefined && v.stockOnHand !== existing.stockOnHand;
        await tx.productVariant.update({ where: { id: existing.id }, data: { ...values, ...(stockChanged ? { stockOnHand: v.stockOnHand } : {}) } });
        if (stockChanged) {
          await tx.stockMovement.create({ data: { variantId: existing.id, type: 'count', quantity: v.stockOnHand! - existing.stockOnHand,
            onHandAfter: v.stockOnHand!, reservedAfter: existing.stockReserved, reason: `CSV import: ${reason}`.slice(0, 300), reference: 'csv-import', actorId: actor.id } });
          await recordAudit(tx, actor.id, 'stock.count', existing.id, res.locals.correlationId);
        }
      }
      await recordAudit(tx, actor.id, 'catalogue.imported', actor.id, res.locals.correlationId);
      return current;
    }, { timeout: 60_000, maxWait: 10_000 }).catch(error => {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ApiError(409, 'STALE_IMPORT', 'A product or SKU in this file was created by someone else meanwhile. Preview the file again.');
      }
      throw error;
    });
    res.json(respond(true, plan));
  }));
}
