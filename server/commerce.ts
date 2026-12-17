import { randomInt } from 'node:crypto';
import type { Router } from 'express';
import { z } from 'zod';
import type { Database } from './db';
import { Prisma } from './generated/prisma/client';
import { ApiError, idParam, parse, recordAudit, wrap, type ApiContext } from './http';
import type { Identity } from './identity';
import { accrueWholesaleRewards } from './engagement';
import { notify, notifyAdmins } from './notify';
import { canTransition, MAX_STORED_INTEGER, wholesaleQuote, type QuoteLineInput } from './wholesaleRules';
import { catalogueCsvRoutes } from './catalogueCsv';
import { classifyLocation, zoneForState, normaliseState, NG_ZONES, countryName } from './geography';

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const money = z.number().int().min(0).max(MAX_STORED_INTEGER);
const variantInput = z.strictObject({
  id: z.string().uuid().optional(),
  sku: z.string().trim().min(2).max(60).regex(/^[A-Za-z0-9._-]+$/, 'Use letters, numbers, dot, dash or underscore.'),
  name: z.string().trim().min(1).max(100),
  retailPriceMinor: money.nullable(),
  lowStockAt: z.number().int().min(0).max(1_000_000).nullable(),
  active: z.boolean(),
});
const productInput = z.strictObject({
  name: z.string().trim().min(2).max(150),
  slug: z.string().trim().min(2).max(120).regex(slugPattern, 'Use lowercase words separated by dashes.'),
  description: z.string().trim().max(4000),
  category: z.string().trim().max(60),
  status: z.enum(['draft', 'active', 'archived']),
  mediaIds: z.array(z.string().uuid()).max(12),
  variants: z.array(variantInput).min(1, 'Add at least one SKU.').max(50),
  expectedUpdatedAt: z.string().datetime().optional(),
});

const variantSelect = {
  id: true, sku: true, name: true, retailPriceMinor: true, stockOnHand: true, stockReserved: true,
  lowStockAt: true, active: true, updatedAt: true,
} as const;

export function stockState(v: { stockOnHand: number; stockReserved: number; lowStockAt: number | null }) {
  const available = v.stockOnHand - v.stockReserved;
  return { available, state: available <= 0 ? 'out' : v.lowStockAt !== null && available <= v.lowStockAt ? 'low' : 'in' };
}

function uniqueViolation(error: unknown, message: string): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw new ApiError(409, 'DUPLICATE', message);
  throw error;
}

export async function mediaUrls(db: Database | Prisma.TransactionClient, ids: string[]) {
  if (!ids.length) return [];
  const assets = await db.mediaAsset.findMany({ where: { id: { in: ids }, visibility: 'public', kind: 'image' }, select: { id: true, altText: true, title: true } });
  return ids.flatMap(id => assets.filter(a => a.id === id)).map(a => ({ id: a.id, url: `/api/foundation/v1/media/${a.id}/file`, alt: a.altText || a.title }));
}

export function commerceRoutes(router: Router, db: Database, ctx: ApiContext, auth: Identity) {
  // ---------- Public storefront catalogue ----------
  router.get('/catalogue/products', wrap(async (_req, res) => {
    const products = await db.product.findMany({ where: { status: 'active' }, orderBy: { name: 'asc' },
      include: { variants: { where: { active: true }, select: variantSelect, orderBy: { name: 'asc' } } } });
    res.json({ products: await Promise.all(products.map(async p => ({
      id: p.id, name: p.name, slug: p.slug, description: p.description, category: p.category,
      images: await mediaUrls(db, p.mediaIds),
      variants: p.variants.map(v => ({ id: v.id, sku: v.sku, name: v.name, retailPriceMinor: v.retailPriceMinor,
        availability: stockState(v).state, available: Math.max(0, stockState(v).available) })),
    }))) });
  }));

  // ---------- Staff: overview ----------
  router.get('/admin/overview', wrap(async (req, res) => {
    const actor = await ctx.staff(req);
    const dormantCutoff = new Date(Date.now() - 60 * 86400000);
    const [products, activeProducts, variants, distributors, orderGroups, posts, media, recentOrders, dormantCount] = await Promise.all([
      db.product.count(), db.product.count({ where: { status: 'active' } }),
      db.productVariant.findMany({ where: { active: true }, select: { stockOnHand: true, stockReserved: true, lowStockAt: true } }),
      db.distributorAccess.groupBy({ by: ['status'], _count: { _all: true } }),
      db.wholesaleOrder.groupBy({ by: ['status'], _count: { _all: true }, _sum: { subtotalMinor: true } }),
      db.contentPost.groupBy({ by: ['status'], _count: { _all: true } }),
      db.mediaAsset.aggregate({ _count: { _all: true }, _sum: { sizeBytes: true } }),
      db.wholesaleOrder.findMany({ orderBy: { createdAt: 'desc' }, take: 6,
        select: { id: true, reference: true, status: true, subtotalMinor: true, currency: true, createdAt: true, distributor: { select: { businessName: true } } } }),
      db.distributorAccess.count({ where: { status: 'active', orders: { none: { createdAt: { gte: dormantCutoff } } } } }),
    ]);
    const stock = { in: 0, low: 0, out: 0 };
    for (const v of variants) stock[stockState(v).state as keyof typeof stock] += 1;
    const days = [...Array(14)].map((_, i) => new Date(Date.now() - (13 - i) * 86400000).toISOString().slice(0, 10));
    const since = new Date(`${days[0]}T00:00:00Z`);
    const daily = await db.wholesaleOrder.findMany({ where: { createdAt: { gte: since }, status: { notIn: ['rejected', 'cancelled'] } }, select: { createdAt: true, subtotalMinor: true } });
    res.json({
      viewer: { email: actor.email, role: actor.role },
      catalogue: { products, activeProducts, skus: variants.length, stock },
      distributors: { ...Object.fromEntries(distributors.map(d => [d.status, d._count._all])), dormant: dormantCount },
      wholesaleOrders: Object.fromEntries(orderGroups.map(g => [g.status, { count: g._count._all, valueMinor: g._sum.subtotalMinor ?? 0 }])),
      content: Object.fromEntries(posts.map(p => [p.status, p._count._all])),
      media: { files: media._count._all, bytes: media._sum.sizeBytes ?? 0 },
      orderTrend: days.map(day => ({ day, valueMinor: daily.filter(o => o.createdAt.toISOString().startsWith(day)).reduce((s, o) => s + o.subtotalMinor, 0),
        count: daily.filter(o => o.createdAt.toISOString().startsWith(day)).length })),
      recentOrders,
    });
  }));

  // ---------- Staff: catalogue ----------
  catalogueCsvRoutes(router, db, ctx);
  router.get('/admin/products', wrap(async (req, res) => {
    await ctx.staff(req);
    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 80) : '';
    const status = ['draft', 'active', 'archived'].includes(String(req.query.status)) ? String(req.query.status) as 'draft' : undefined;
    const category = typeof req.query.category === 'string' && req.query.category ? req.query.category : undefined;
    const products = await db.product.findMany({
      where: { status, category, ...(q ? { OR: [{ name: { contains: q, mode: 'insensitive' } }, { variants: { some: { sku: { contains: q, mode: 'insensitive' } } } }] } : {}) },
      orderBy: { updatedAt: 'desc' }, take: 200,
      include: { variants: { select: variantSelect, orderBy: { name: 'asc' } } },
    });
    const categories = await db.product.findMany({ distinct: ['category'], select: { category: true }, where: { category: { not: '' } } });
    res.json({
      categories: categories.map(c => c.category).sort(),
      products: await Promise.all(products.map(async p => ({ ...p, images: await mediaUrls(db, p.mediaIds.slice(0, 1)),
        variants: p.variants.map(v => ({ ...v, ...stockState(v) })) }))),
    });
  }));

  router.get('/admin/products/:id', wrap(async (req, res) => {
    await ctx.staff(req);
    const product = await db.product.findUnique({ where: { id: idParam(req) }, include: { variants: { select: variantSelect, orderBy: { name: 'asc' } } } });
    if (!product) throw new ApiError(404, 'NOT_FOUND', 'Product not found.');
    res.json({ product: { ...product, images: await mediaUrls(db, product.mediaIds), variants: product.variants.map(v => ({ ...v, ...stockState(v) })) } });
  }));

  async function saveProduct(actorId: string, correlationId: string, data: z.infer<typeof productInput>, id?: string) {
    const skus = data.variants.map(v => v.sku.toUpperCase());
    if (new Set(skus).size !== skus.length) throw new ApiError(400, 'INVALID_PRODUCT', 'Each SKU must be unique.');
    return db.$transaction(async tx => {
      if (id) {
        const current = await tx.product.findUnique({ where: { id }, include: { variants: { select: { id: true } } } });
        if (!current) throw new ApiError(404, 'NOT_FOUND', 'Product not found.');
        if (data.expectedUpdatedAt && current.updatedAt.toISOString() !== data.expectedUpdatedAt) {
          throw new ApiError(409, 'STALE_PRODUCT', 'This product was changed by someone else. Reload before saving.');
        }
        const keep = new Set(data.variants.flatMap(v => v.id ? [v.id] : []));
        const unknown = [...keep].filter(v => !current.variants.some(c => c.id === v));
        if (unknown.length) throw new ApiError(400, 'INVALID_PRODUCT', 'A SKU does not belong to this product.');
        const removed = current.variants.filter(v => !keep.has(v.id)).map(v => v.id);
        if (removed.length) {
          const used = await tx.wholesaleOrderLine.count({ where: { variantId: { in: removed } } });
          if (used) throw new ApiError(409, 'SKU_IN_USE', 'SKUs used in orders cannot be removed. Mark them inactive instead.');
          await tx.productVariant.deleteMany({ where: { id: { in: removed } } });
        }
      }
      const { variants, expectedUpdatedAt: _, ...fields } = data;
      const product = id ? await tx.product.update({ where: { id }, data: fields }) : await tx.product.create({ data: fields });
      for (const v of variants) {
        const values = { sku: v.sku.toUpperCase(), name: v.name, retailPriceMinor: v.retailPriceMinor, lowStockAt: v.lowStockAt, active: v.active };
        if (v.id) await tx.productVariant.update({ where: { id: v.id }, data: values });
        else await tx.productVariant.create({ data: { ...values, productId: product.id } });
      }
      await recordAudit(tx, actorId, id ? 'product.updated' : 'product.created', product.id, correlationId);
      return product;
    }).catch(error => uniqueViolation(error, 'That slug or SKU is already used by another product.'));
  }

  router.post('/admin/products', wrap(async (req, res) => {
    const actor = await ctx.staff(req, 'catalogue.manage');
    const product = await saveProduct(actor.id, res.locals.correlationId, parse(productInput, req.body, 'INVALID_PRODUCT'));
    res.status(201).json({ id: product.id });
  }));
  router.put('/admin/products/:id', wrap(async (req, res) => {
    const actor = await ctx.staff(req, 'catalogue.manage');
    const product = await saveProduct(actor.id, res.locals.correlationId, parse(productInput, req.body, 'INVALID_PRODUCT'), idParam(req));
    res.json({ id: product.id });
  }));

  // ---------- Staff: inventory ----------
  router.get('/admin/inventory', wrap(async (req, res) => {
    await ctx.staff(req);
    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 80) : '';
    const variants = await db.productVariant.findMany({
      where: q ? { OR: [{ sku: { contains: q, mode: 'insensitive' } }, { product: { name: { contains: q, mode: 'insensitive' } } }] } : {},
      select: { ...variantSelect, product: { select: { id: true, name: true, status: true } } }, orderBy: { sku: 'asc' }, take: 500,
    });
    const filter = String(req.query.state ?? '');
    res.json({ items: variants.map(v => ({ ...v, ...stockState(v) })).filter(v => !['in', 'low', 'out'].includes(filter) || v.state === filter) });
  }));
  router.get('/admin/variants/:id/movements', wrap(async (req, res) => {
    await ctx.staff(req);
    res.json({ movements: await db.stockMovement.findMany({ where: { variantId: idParam(req) }, orderBy: { createdAt: 'desc' }, take: 100 }) });
  }));
  router.post('/admin/variants/:id/stock', wrap(async (req, res) => {
    const actor = await ctx.staff(req, 'inventory.manage');
    const input = parse(z.strictObject({
      type: z.enum(['receive', 'adjust', 'count']),
      quantity: z.number().int().min(-1_000_000).max(1_000_000),
      reason: z.string().trim().min(3, 'Give a reason for this stock change.').max(300),
    }), req.body, 'INVALID_STOCK');
    const id = idParam(req);
    const result = await db.$transaction(async tx => {
      const [variant] = await tx.$queryRaw<{ stockOnHand: number; stockReserved: number }[]>`
        SELECT "stockOnHand", "stockReserved" FROM "ProductVariant" WHERE id = ${id} FOR UPDATE`;
      if (!variant) throw new ApiError(404, 'NOT_FOUND', 'SKU not found.');
      const onHand = input.type === 'count' ? input.quantity : variant.stockOnHand + input.quantity;
      if (input.type === 'receive' && input.quantity <= 0) throw new ApiError(400, 'INVALID_STOCK', 'Received quantity must be positive.');
      if (onHand < 0) throw new ApiError(400, 'INVALID_STOCK', 'Stock on hand cannot fall below zero.');
      if (onHand > MAX_STORED_INTEGER) throw new ApiError(400, 'INVALID_STOCK', 'Stock on hand is too large.');
      if (onHand < variant.stockReserved) throw new ApiError(409, 'RESERVED_STOCK', `${variant.stockReserved} units are reserved for open orders.`);
      await tx.productVariant.update({ where: { id }, data: { stockOnHand: onHand } });
      const movement = await tx.stockMovement.create({ data: { variantId: id, type: input.type, quantity: onHand - variant.stockOnHand,
        onHandAfter: onHand, reservedAfter: variant.stockReserved, reason: input.reason, actorId: actor.id } });
      await recordAudit(tx, actor.id, `stock.${input.type}`, id, res.locals.correlationId);
      return movement;
    });
    res.status(201).json({ movement: result });
  }));

  // ---------- Staff: distributors ----------
  router.get('/admin/distributors', wrap(async (req, res) => {
    await ctx.staff(req);
    const stateFilter = typeof req.query.state === 'string' && req.query.state ? req.query.state : undefined;
    const dormantOnly = req.query.dormant === 'true';
    const dormantCutoff = new Date(Date.now() - 60 * 86400000);
    const distributors = await db.distributorAccess.findMany({
      where: {
        ...(stateFilter ? { state: { equals: stateFilter, mode: 'insensitive' } } : {}),
        ...(dormantOnly ? { status: 'active', orders: { none: { createdAt: { gte: dormantCutoff } } } } : {}),
      },
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { email: true } }, tier: { select: { id: true, name: true } },
        orders: { select: { subtotalMinor: true, status: true, createdAt: true } } } });
    const states = await db.distributorAccess.findMany({ distinct: ['state'], select: { state: true }, where: { state: { not: '' } }, orderBy: { state: 'asc' } });
    res.json({ distributors: distributors.map(d => ({
      id: d.userId, email: d.user.email, businessName: d.businessName, status: d.status, state: d.state,
      tier: d.tier, createdAt: d.createdAt, orderCount: d.orders.length,
      lastOrderAt: d.orders.length ? d.orders.reduce((m, o) => o.createdAt > m ? o.createdAt : m, d.orders[0].createdAt).toISOString() : null,
      orderValueMinor: d.orders.filter(o => !['rejected', 'cancelled'].includes(o.status)).reduce((s, o) => s + o.subtotalMinor, 0) })),
      states: states.map(s => s.state) });
  }));

  router.get('/admin/analytics/territory', wrap(async (req, res) => {
    await ctx.staff(req);
    const orders = await db.wholesaleOrder.findMany({
      where: { status: { notIn: ['rejected', 'cancelled'] } },
      select: { subtotalMinor: true, totalUnits: true, currency: true, distributor: { select: { state: true, businessName: true } } },
    });
    const currency = orders[0]?.currency ?? 'NGN';
    const byState = new Map<string, { state: string; orderCount: number; valueMinor: number; units: number; distributors: Set<string> }>();
    for (const o of orders) {
      const state = o.distributor.state || 'Unknown';
      const row = byState.get(state) ?? { state, orderCount: 0, valueMinor: 0, units: 0, distributors: new Set() };
      row.orderCount += 1; row.valueMinor += o.subtotalMinor; row.units += o.totalUnits;
      row.distributors.add(o.distributor.businessName);
      byState.set(state, row);
    }
    const territories = [...byState.values()].map(r => ({ ...r, distributorCount: r.distributors.size, distributors: undefined }))
      .sort((a, b) => b.valueMinor - a.valueMinor);
    res.json({ currency, territories });
  }));

  // ---------- Distributor intelligence: summary stats ----------
  router.get('/admin/analytics/intelligence', wrap(async (req, res) => {
    await ctx.staff(req, 'distributors.manage');
    const dormantCutoff60 = new Date(Date.now() - 60 * 86400000);
    const dormantCutoff30 = new Date(Date.now() - 30 * 86400000);
    const dormantCutoff90 = new Date(Date.now() - 90 * 86400000);
    const [allDistributors, orders, orderLines] = await Promise.all([
      db.distributorAccess.findMany({
        select: {
          userId: true, businessName: true, status: true, state: true, city: true, country: true, phone: true,
          createdAt: true, user: { select: { email: true, name: true } },
          orders: { select: { id: true, createdAt: true, status: true, subtotalMinor: true, currency: true, totalUnits: true }, orderBy: { createdAt: 'desc' } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      db.wholesaleOrder.findMany({
        where: { status: { notIn: ['rejected', 'cancelled'] } },
        select: { id: true, subtotalMinor: true, totalUnits: true, currency: true, status: true, createdAt: true,
          distributor: { select: { userId: true, businessName: true, state: true, country: true, city: true } },
          lines: { select: { productName: true, variantName: true, sku: true, units: true, lineTotalMinor: true, packs: true } },
        },
      }),
      db.wholesaleOrderLine.findMany({
        select: { productName: true, variantName: true, sku: true, units: true, lineTotalMinor: true, packs: true,
          order: { select: { status: true, distributor: { select: { state: true, country: true, city: true } } } },
        },
        where: { order: { status: { notIn: ['rejected', 'cancelled'] } } },
      }),
    ]);

    const currency = orders[0]?.currency ?? 'NGN';

    // Distributor segments
    const now = Date.now();
    const distributorStats = allDistributors.map(d => {
      const loc = classifyLocation(d.state, d.country);
      const qualifyingOrders = d.orders.filter(o => !['rejected', 'cancelled'].includes(o.status));
      const lastOrderDate = qualifyingOrders[0]?.createdAt ?? null;
      const totalValue = qualifyingOrders.reduce((s, o) => s + o.subtotalMinor, 0);
      const msInactive = lastOrderDate ? now - lastOrderDate.getTime() : Infinity;
      const dormant30 = !lastOrderDate || msInactive > 30 * 86400000;
      const dormant60 = !lastOrderDate || msInactive > 60 * 86400000;
      const dormant90 = !lastOrderDate || msInactive > 90 * 86400000;
      const neverOrdered = qualifyingOrders.length === 0;
      return { ...d, loc, qualifyingOrders, lastOrderDate, totalValue, dormant30, dormant60, dormant90, neverOrdered };
    });

    // Geographic breakdown
    type GeoRow = { key: string; label: string; group: string; distributorCount: number; activeCount: number; orderCount: number; valueMinor: number; units: number; dormantCount: number; neverOrderedCount: number };
    const byZone = new Map<string, GeoRow>();
    const byState = new Map<string, GeoRow>();
    const byCountry = new Map<string, GeoRow>();
    let diasporaCount = 0, unassignedCount = 0, nigeriaCount = 0;

    for (const d of distributorStats) {
      const { group, canonicalState, zone, country } = d.loc;
      const isActive = d.qualifyingOrders.length > 0;
      const orderCount = d.qualifyingOrders.length;
      const val = d.totalValue;
      const units = d.qualifyingOrders.reduce((s, o) => s + o.totalUnits, 0);

      if (group === 'diaspora') {
        diasporaCount++;
        const cKey = country;
        const cRow = byCountry.get(cKey) ?? { key: cKey, label: countryName(cKey), group: 'diaspora', distributorCount: 0, activeCount: 0, orderCount: 0, valueMinor: 0, units: 0, dormantCount: 0, neverOrderedCount: 0 };
        cRow.distributorCount++; if (isActive) cRow.activeCount++; cRow.orderCount += orderCount; cRow.valueMinor += val; cRow.units += units;
        if (d.dormant60) cRow.dormantCount++; if (d.neverOrdered) cRow.neverOrderedCount++;
        byCountry.set(cKey, cRow);
      } else if (group === 'nigeria') {
        nigeriaCount++;
        if (zone) {
          const zRow = byZone.get(zone) ?? { key: zone, label: zone, group: 'zone', distributorCount: 0, activeCount: 0, orderCount: 0, valueMinor: 0, units: 0, dormantCount: 0, neverOrderedCount: 0 };
          zRow.distributorCount++; if (isActive) zRow.activeCount++; zRow.orderCount += orderCount; zRow.valueMinor += val; zRow.units += units;
          if (d.dormant60) zRow.dormantCount++; if (d.neverOrdered) zRow.neverOrderedCount++;
          byZone.set(zone, zRow);
        }
        if (canonicalState) {
          const sRow = byState.get(canonicalState) ?? { key: canonicalState, label: canonicalState, group: 'state', distributorCount: 0, activeCount: 0, orderCount: 0, valueMinor: 0, units: 0, dormantCount: 0, neverOrderedCount: 0 };
          sRow.distributorCount++; if (isActive) sRow.activeCount++; sRow.orderCount += orderCount; sRow.valueMinor += val; sRow.units += units;
          if (d.dormant60) sRow.dormantCount++; if (d.neverOrdered) sRow.neverOrderedCount++;
          byState.set(canonicalState, sRow);
        }
      } else {
        unassignedCount++;
      }
    }

    // Territory coverage: zones/states with no distributor
    const coveredZones = new Set(byZone.keys());
    const coveredStates = new Set(byState.keys());
    const uncoveredZones = Object.keys(NG_ZONES).filter(z => !coveredZones.has(z));
    const uncoveredStates = Object.values(NG_ZONES).flat().filter(s => !coveredStates.has(s));

    // Summary
    const totalDistributors = allDistributors.length;
    const activeDistributors = distributorStats.filter(d => d.qualifyingOrders.length > 0).length;
    const dormant60Count = distributorStats.filter(d => d.dormant60 && !d.neverOrdered).length;
    const neverOrderedCount = distributorStats.filter(d => d.neverOrdered).length;
    const totalOrderValue = orders.reduce((s, o) => s + o.subtotalMinor, 0);
    const totalOrders = orders.length;
    const avgOrderValue = totalOrders ? Math.round(totalOrderValue / totalOrders) : 0;
    const totalUnits = orders.reduce((s, o) => s + o.totalUnits, 0);
    const coveredTerritoryCount = byState.size + byCountry.size;

    res.json({
      currency,
      summary: {
        totalDistributors, activeDistributors, dormant60: dormant60Count, neverOrdered: neverOrderedCount,
        nigeria: nigeriaCount, diaspora: diasporaCount, unassigned: unassignedCount,
        totalOrders, totalOrderValue, avgOrderValue, totalUnits,
        coveredTerritoryCount, uncoveredZoneCount: uncoveredZones.length, uncoveredStateCount: uncoveredStates.length,
      },
      zones: [...byZone.values()].sort((a, b) => b.valueMinor - a.valueMinor),
      states: [...byState.values()].sort((a, b) => b.valueMinor - a.valueMinor),
      countries: [...byCountry.values()].sort((a, b) => b.valueMinor - a.valueMinor),
      uncoveredZones,
      uncoveredStates,
    });
  }));

  // ---------- Products by location ----------
  router.get('/admin/analytics/products-by-location', wrap(async (req, res) => {
    await ctx.staff(req, 'distributors.manage');
    const { state: stateFilter, zone: zoneFilter, country: countryFilter, productName: productFilter } = req.query as Record<string, string>;

    const lines = await db.wholesaleOrderLine.findMany({
      where: { order: { status: { notIn: ['rejected', 'cancelled'] } } },
      select: {
        productName: true, variantName: true, sku: true, units: true, lineTotalMinor: true, packs: true,
        order: {
          select: {
            currency: true, status: true,
            distributor: { select: { state: true, country: true, city: true } },
          },
        },
      },
    });

    const currency = lines[0]?.order.currency ?? 'NGN';

    type ProductRow = { productName: string; variantName: string; sku: string; units: number; orders: Set<string>; valueMinor: number };
    const byProduct = new Map<string, ProductRow>();

    for (const line of lines) {
      const dist = line.order.distributor;
      const loc = classifyLocation(dist.state, dist.country);

      // Apply filters
      if (countryFilter && loc.country !== countryFilter) continue;
      if (stateFilter) {
        const canon = normaliseState(stateFilter);
        if (loc.canonicalState !== canon) continue;
      }
      if (zoneFilter && loc.zone !== zoneFilter) continue;
      if (productFilter && !line.productName.toLowerCase().includes(productFilter.toLowerCase())) continue;

      const key = `${line.productName}|||${line.variantName}`;
      const row = byProduct.get(key) ?? { productName: line.productName, variantName: line.variantName, sku: line.sku, units: 0, orders: new Set(), valueMinor: 0 };
      row.units += line.units;
      row.orders.add(line.sku + '---' + JSON.stringify(dist)); // approximate unique order count
      row.valueMinor += line.lineTotalMinor;
      byProduct.set(key, row);
    }

    const totalValue = [...byProduct.values()].reduce((s, r) => s + r.valueMinor, 0);
    const products = [...byProduct.values()]
      .map(r => ({ ...r, orderCount: r.orders.size, orders: undefined, sharePercent: totalValue ? Math.round((r.valueMinor / totalValue) * 100) : 0 }))
      .sort((a, b) => b.valueMinor - a.valueMinor);

    res.json({ currency, products, totalValue });
  }));

  // ---------- Distributor leaderboard ----------
  router.get('/admin/analytics/leaderboard', wrap(async (req, res) => {
    await ctx.staff(req, 'distributors.manage');
    const { sortBy = 'value', state: stateFilter, zone: zoneFilter, country: countryFilter, period } = req.query as Record<string, string>;

    let dateFrom: Date | undefined;
    if (period === '30d') dateFrom = new Date(Date.now() - 30 * 86400000);
    else if (period === '60d') dateFrom = new Date(Date.now() - 60 * 86400000);
    else if (period === '90d') dateFrom = new Date(Date.now() - 90 * 86400000);
    else if (period === '7d') dateFrom = new Date(Date.now() - 7 * 86400000);

    const distributors = await db.distributorAccess.findMany({
      select: {
        userId: true, businessName: true, status: true, state: true, city: true, country: true, phone: true, tierId: true,
        createdAt: true, user: { select: { email: true, name: true } },
        tier: { select: { name: true } },
        orders: {
          where: {
            status: { notIn: ['rejected', 'cancelled'] },
            ...(dateFrom ? { createdAt: { gte: dateFrom } } : {}),
          },
          select: { id: true, subtotalMinor: true, totalUnits: true, currency: true, status: true, createdAt: true },
        },
      },
    });

    const currency = 'NGN';
    type LeaderboardRow = {
      userId: string; businessName: string; status: string;
      location: { state: string; city: string; country: string; zone: string | null; canonicalState: string | null };
      email: string; phone: string; tierName: string | null;
      totalValue: number; totalUnits: number; orderCount: number; avgOrder: number;
      lastOrderDate: Date | null; joinedAt: Date; currency: string;
    };
    const rows: LeaderboardRow[] = [];
    for (const d of distributors) {
      const loc = classifyLocation(d.state, d.country);
      if (countryFilter && loc.country !== countryFilter) continue;
      if (stateFilter && loc.canonicalState !== normaliseState(stateFilter)) continue;
      if (zoneFilter && loc.zone !== zoneFilter) continue;

      const totalValue = d.orders.reduce((s, o) => s + o.subtotalMinor, 0);
      const totalUnits = d.orders.reduce((s, o) => s + o.totalUnits, 0);
      const orderCount = d.orders.length;
      const avgOrder = orderCount ? Math.round(totalValue / orderCount) : 0;
      const lastOrder = [...d.orders].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
      rows.push({
        userId: d.userId, businessName: d.businessName, status: d.status,
        location: { state: d.state, city: d.city, country: d.country, zone: loc.zone, canonicalState: loc.canonicalState },
        email: d.user.email, phone: d.phone, tierName: d.tier?.name ?? null,
        totalValue, totalUnits, orderCount, avgOrder,
        lastOrderDate: lastOrder?.createdAt ?? null,
        joinedAt: d.createdAt,
        currency,
      });
    }

    rows.sort((a, b) => {
      if (sortBy === 'orders') return b.orderCount - a.orderCount;
      if (sortBy === 'units') return b.totalUnits - a.totalUnits;
      if (sortBy === 'avg') return b.avgOrder - a.avgOrder;
      return b.totalValue - a.totalValue;
    });

    res.json({ currency, distributors: rows });
  }));

  // ---------- Check-ins ----------
  router.post('/admin/distributors/:id/checkins', wrap(async (req, res) => {
    const actor = await ctx.staff(req, 'distributors.manage');
    const id = idParam(req);
    await db.distributorAccess.findUniqueOrThrow({ where: { userId: id } });
    const input = parse(z.strictObject({
      checkInType: z.enum(['general', 'sales_followup', 'dormancy_followup', 'product_demand', 'support', 'territory_development', 'onboarding_followup']),
      outcome: z.enum(['contacted', 'no_response', 'interested', 'requires_support', 'requires_training', 'follow_up_required', 'resolved', '']).default(''),
      notes: z.string().trim().max(1000).default(''),
      followUpDate: z.string().datetime().optional(),
    }), req.body, 'INVALID_CHECKIN');

    const checkIn = await db.$transaction(async tx => {
      const record = await tx.distributorCheckIn.create({
        data: {
          distributorId: id, staffId: actor.id,
          checkInType: input.checkInType, outcome: input.outcome, notes: input.notes,
          followUpDate: input.followUpDate ? new Date(input.followUpDate) : null,
        },
        include: { staff: { include: { user: { select: { name: true, email: true } } } } },
      });
      await recordAudit(tx, actor.id, 'distributor.checkin', id, res.locals.correlationId);
      return record;
    });
    res.json({ checkIn: { ...checkIn, staffName: checkIn.staff.user.name, staffEmail: checkIn.staff.user.email, staff: undefined } });
  }));

  router.get('/admin/distributors/:id/checkins', wrap(async (req, res) => {
    await ctx.staff(req, 'distributors.manage');
    const id = idParam(req);
    const checkIns = await db.distributorCheckIn.findMany({
      where: { distributorId: id },
      include: { staff: { include: { user: { select: { name: true, email: true } } } } },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    res.json({ checkIns: checkIns.map(c => ({ ...c, staffName: c.staff.user.name, staffEmail: c.staff.user.email, staff: undefined })) });
  }));

  // ---------- Territory opportunity gaps ----------
  router.get('/admin/analytics/opportunities', wrap(async (req, res) => {
    await ctx.staff(req, 'distributors.manage');
    const distributors = await db.distributorAccess.findMany({
      select: { userId: true, businessName: true, state: true, country: true, orders: { select: { id: true }, where: { status: { notIn: ['rejected', 'cancelled'] } } } },
    });

    const statesWithDist = new Set<string>();
    const statesWithOrders = new Set<string>();
    for (const d of distributors) {
      const loc = classifyLocation(d.state, d.country);
      if (loc.canonicalState) {
        statesWithDist.add(loc.canonicalState);
        if (d.orders.length > 0) statesWithOrders.add(loc.canonicalState);
      }
    }

    const allNgStates = Object.values(NG_ZONES).flat();
    const noDistributor = allNgStates.filter(s => !statesWithDist.has(s));
    const noOrders = [...statesWithDist].filter(s => !statesWithOrders.has(s));

    res.json({
      noDistributor: noDistributor.map(s => ({ state: s, zone: zoneForState(s) })),
      noOrders: noOrders.map(s => ({ state: s, zone: zoneForState(s) })),
    });
  }));

  router.post('/admin/distributors', wrap(async (req, res) => {
    const actor = await ctx.staff(req, 'distributors.manage');
    const input = parse(z.strictObject({
      email: z.string().trim().toLowerCase().email().max(200),
      businessName: z.string().trim().min(2).max(120),
      initialPassword: z.string().min(20, 'Initial password must be at least 20 characters.').max(128),
      tierId: z.string().uuid().nullable(),
    }), req.body, 'INVALID_DISTRIBUTOR');
    let user = await db.user.findUnique({ where: { email: input.email }, include: { distributor: true } });
    if (user?.distributor) throw new ApiError(409, 'DUPLICATE', 'This person already has distributor access.');
    if (!user) {
      await auth.api.signUpEmail({ body: { email: input.email, password: input.initialPassword, name: input.businessName } });
      user = await db.user.findUniqueOrThrow({ where: { email: input.email }, include: { distributor: true } });
    }
    const userId = user.id;
    await db.$transaction(async tx => {
      await tx.distributorAccess.create({ data: { userId, businessName: input.businessName, tierId: input.tierId } });
      await recordAudit(tx, actor.id, 'distributor.created', userId, res.locals.correlationId);
    });
    res.status(201).json({ id: userId });
  }));
  router.patch('/admin/distributors/:id', wrap(async (req, res) => {
    const actor = await ctx.staff(req, 'distributors.manage');
    const id = req.params.id;
    const input = parse(z.strictObject({
      businessName: z.string().trim().min(2).max(120).optional(),
      status: z.enum(['active', 'suspended']).optional(),
      tierId: z.string().uuid().nullable().optional(),
    }), req.body, 'INVALID_DISTRIBUTOR');
    await db.$transaction(async tx => {
      const updated = await tx.distributorAccess.updateMany({ where: { userId: id }, data: input });
      if (!updated.count) throw new ApiError(404, 'NOT_FOUND', 'Distributor not found.');
      if (input.status === 'suspended') await tx.session.deleteMany({ where: { userId: id } });
      await recordAudit(tx, actor.id, 'distributor.updated', id, res.locals.correlationId);
    });
    res.json({ ok: true });
  }));

  // ---------- Staff: wholesale rules ----------
  async function settings(client: Database | Prisma.TransactionClient = db) {
    return client.wholesaleSettings.upsert({ where: { id: 1 }, create: { id: 1 }, update: {} });
  }
  router.get('/admin/wholesale', wrap(async (req, res) => {
    await ctx.staff(req);
    const [config, tiers, variants] = await Promise.all([
      settings(),
      db.wholesaleTier.findMany({ orderBy: { name: 'asc' }, include: { offers: true, _count: { select: { distributors: true } } } }),
      db.productVariant.findMany({ select: { id: true, sku: true, name: true, active: true, product: { select: { name: true, status: true } } }, orderBy: { sku: 'asc' } }),
    ]);
    const outstanding: string[] = [];
    if (!tiers.length) outstanding.push('Create at least one approved wholesale tier.');
    if (tiers.length && tiers.every(t => !t.offers.length)) outstanding.push('Enter approved pack sizes, minimum packs and pack prices for each tier.');
    if (config.minOrderMinor === null) outstanding.push('Minimum order value is not set (no minimum is enforced until it is).');
    if (!config.enabled) outstanding.push('Wholesale ordering is switched off.');
    res.json({ settings: config, tiers, variants, outstanding });
  }));
  router.put('/admin/wholesale/settings', wrap(async (req, res) => {
    const actor = await ctx.staff(req, 'wholesale.configure');
    const input = parse(z.strictObject({ enabled: z.boolean(), minOrderMinor: money.nullable() }), req.body, 'INVALID_SETTINGS');
    const current = await settings();
    const updated = await db.$transaction(async tx => {
      const next = await tx.wholesaleSettings.update({ where: { id: 1 }, data: { ...input, version: current.version + 1, updatedById: actor.id } });
      await recordAudit(tx, actor.id, 'wholesale.settings.updated', 'wholesale-settings', res.locals.correlationId);
      return next;
    });
    res.json({ settings: updated });
  }));
  const tierInput = z.strictObject({ name: z.string().trim().min(2).max(80), description: z.string().trim().max(300), active: z.boolean() });
  router.post('/admin/wholesale/tiers', wrap(async (req, res) => {
    const actor = await ctx.staff(req, 'wholesale.configure');
    const input = parse(tierInput, req.body, 'INVALID_TIER');
    const tier = await db.$transaction(async tx => {
      const tier = await tx.wholesaleTier.create({ data: input });
      await recordAudit(tx, actor.id, 'wholesale.tier.created', tier.id, res.locals.correlationId);
      return tier;
    }).catch(error => uniqueViolation(error, 'A tier with this name already exists.'));
    res.status(201).json({ tier });
  }));
  router.put('/admin/wholesale/tiers/:id', wrap(async (req, res) => {
    const actor = await ctx.staff(req, 'wholesale.configure');
    const input = parse(tierInput.extend({ offers: z.array(z.strictObject({
      variantId: z.string().uuid(), packSize: z.number().int().min(1).max(10_000), minPacks: z.number().int().min(1).max(100_000),
      packPriceMinor: money.refine(v => v > 0, 'Pack price must be greater than zero.'), active: z.boolean(),
    })).max(500) }), req.body, 'INVALID_TIER');
    const id = idParam(req);
    if (new Set(input.offers.map(o => o.variantId)).size !== input.offers.length) throw new ApiError(400, 'INVALID_TIER', 'Each SKU can have only one offer per tier.');
    await db.$transaction(async tx => {
      const tier = await tx.wholesaleTier.findUnique({ where: { id } });
      if (!tier) throw new ApiError(404, 'NOT_FOUND', 'Tier not found.');
      const { offers, ...fields } = input;
      await tx.wholesaleTier.update({ where: { id }, data: { ...fields, version: tier.version + 1 } });
      await tx.wholesaleOffer.deleteMany({ where: { tierId: id, variantId: { notIn: offers.map(o => o.variantId) } } });
      for (const offer of offers) {
        await tx.wholesaleOffer.upsert({ where: { tierId_variantId: { tierId: id, variantId: offer.variantId } },
          create: { ...offer, tierId: id }, update: offer });
      }
      await recordAudit(tx, actor.id, 'wholesale.tier.updated', id, res.locals.correlationId);
    }).catch(error => uniqueViolation(error, 'A tier with this name already exists.'));
    res.json({ ok: true });
  }));

  // ---------- Distributor: wholesale shopping ----------
  async function distributorQuote(distributorId: string, tierId: string | null, client: Database | Prisma.TransactionClient = db) {
    const [config, tier, items] = await Promise.all([
      settings(client),
      tierId ? client.wholesaleTier.findUnique({ where: { id: tierId } }) : null,
      client.wholesaleCartItem.findMany({ where: { distributorId }, orderBy: { updatedAt: 'asc' }, include: { variant: {
        include: { product: true, offers: { where: { tierId: tierId ?? '' } } } } } }),
    ]);
    const inputs: QuoteLineInput[] = items.map(item => ({
      variantId: item.variantId, sku: item.variant.sku, productName: item.variant.product.name, variantName: item.variant.name,
      packs: item.packs, productActive: item.variant.product.status === 'active', variantActive: item.variant.active,
      available: item.variant.stockOnHand - item.variant.stockReserved, offer: item.variant.offers[0] ?? null,
    }));
    return { quote: wholesaleQuote(inputs, config, tier), config, tier };
  }

  router.get('/distributor/me', wrap(async (req, res) => {
    const d = await ctx.distributor(req);
    const tier = d.tierId ? await db.wholesaleTier.findUnique({ where: { id: d.tierId }, select: { name: true, active: true } }) : null;
    const orders = await db.wholesaleOrder.groupBy({ by: ['status'], where: { distributorId: d.id }, _count: { _all: true }, _sum: { subtotalMinor: true } });
    res.json({ email: d.email, businessName: d.businessName, tier,
      orders: Object.fromEntries(orders.map(o => [o.status, { count: o._count._all, valueMinor: o._sum.subtotalMinor ?? 0 }])) });
  }));
  router.get('/distributor/wholesale/catalogue', wrap(async (req, res) => {
    const d = await ctx.distributor(req);
    const config = await settings();
    if (!d.tierId) return res.json({ enabled: config.enabled, currency: config.currency, tier: null, products: [] });
    const tier = await db.wholesaleTier.findUnique({ where: { id: d.tierId } });
    const offers = tier?.active ? await db.wholesaleOffer.findMany({ where: { tierId: d.tierId, active: true, variant: { active: true, product: { status: 'active' } } },
      include: { variant: { include: { product: true } } } }) : [];
    const byProduct = new Map<string, { id: string; name: string; slug: string; category: string; description: string; mediaIds: string[]; skus: object[] }>();
    for (const o of offers) {
      const p = o.variant.product;
      const entry = byProduct.get(p.id) ?? { id: p.id, name: p.name, slug: p.slug, category: p.category, description: p.description, mediaIds: p.mediaIds, skus: [] };
      const available = o.variant.stockOnHand - o.variant.stockReserved;
      entry.skus.push({ variantId: o.variantId, sku: o.variant.sku, name: o.variant.name, packSize: o.packSize, minPacks: o.minPacks,
        packPriceMinor: o.packPriceMinor, availablePacks: Math.max(0, Math.floor(available / o.packSize)) });
      byProduct.set(p.id, entry);
    }
    const products = await Promise.all([...byProduct.values()].map(async ({ mediaIds, ...p }) => ({ ...p, images: await mediaUrls(db, mediaIds.slice(0, 1)) })));
    res.json({ enabled: config.enabled, currency: config.currency, tier: tier ? { name: tier.name, active: tier.active } : null,
      products: products.sort((a, b) => a.name.localeCompare(b.name)) });
  }));
  router.get('/distributor/wholesale/cart', wrap(async (req, res) => {
    const d = await ctx.distributor(req);
    const { quote, config } = await distributorQuote(d.id, d.tierId);
    res.json({ currency: config.currency, ...quote });
  }));
  router.put('/distributor/wholesale/cart/:variantId', wrap(async (req, res) => {
    const d = await ctx.distributor(req);
    const { packs } = parse(z.strictObject({ packs: z.number().int().min(0).max(100_000) }), req.body, 'INVALID_CART');
    const variantId = req.params.variantId;
    if (!/^[a-f0-9-]{36}$/.test(variantId)) throw new ApiError(404, 'NOT_FOUND', 'SKU not found.');
    if (packs === 0) await db.wholesaleCartItem.deleteMany({ where: { distributorId: d.id, variantId } });
    else {
      const offer = d.tierId ? await db.wholesaleOffer.findUnique({ where: { tierId_variantId: { tierId: d.tierId, variantId } } }) : null;
      if (!offer?.active) throw new ApiError(403, 'NOT_OFFERED', 'This SKU is not offered on your wholesale terms.');
      await db.wholesaleCartItem.upsert({ where: { distributorId_variantId: { distributorId: d.id, variantId } },
        create: { distributorId: d.id, variantId, packs }, update: { packs } });
    }
    const { quote, config } = await distributorQuote(d.id, d.tierId);
    res.json({ currency: config.currency, ...quote });
  }));

  const orderSelect = { id: true, reference: true, status: true, tierName: true, currency: true, totalPacks: true, totalUnits: true,
    subtotalMinor: true, note: true, staffNote: true, createdAt: true, updatedAt: true } as const;

  router.post('/distributor/wholesale/orders', wrap(async (req, res) => {
    const d = await ctx.distributor(req);
    const key = z.string().regex(/^[a-zA-Z0-9_-]{16,80}$/).safeParse(req.get('Idempotency-Key'));
    if (!key.success) throw new ApiError(400, 'INVALID_REQUEST_KEY', 'A valid request key is required.');
    const { note } = parse(z.strictObject({ note: z.string().trim().max(500) }), req.body, 'INVALID_ORDER');
    const existing = await db.wholesaleOrder.findUnique({ where: { distributorId_requestKey: { distributorId: d.id, requestKey: key.data } }, select: orderSelect });
    if (existing) return res.json({ order: existing, replayed: true });
    const order = await db.$transaction(async tx => {
      const access = await tx.distributorAccess.findUnique({ where: { userId: d.id } });
      if (!access || access.status !== 'active') throw new ApiError(403, 'DISTRIBUTOR_ACCESS_DENIED', 'Active distributor access is required.');
      const { quote, config: current, tier } = await distributorQuote(d.id, access.tierId, tx);
      if (!quote.canSubmit || !tier) {
        throw new ApiError(409, 'CART_INVALID', [...quote.issues, ...quote.lines.flatMap(l => l.issues.map(i => `${l.sku}: ${i}`))].join(' '));
      }
      for (const line of quote.lines) {
        const reserved = await tx.$executeRaw`UPDATE "ProductVariant" SET "stockReserved" = "stockReserved" + ${line.units}, "updatedAt" = now()
          WHERE id = ${line.variantId} AND "stockOnHand" - "stockReserved" >= ${line.units}`;
        if (!reserved) throw new ApiError(409, 'STOCK_CHANGED', `${line.sku}: stock changed while you were ordering. Review your cart.`);
      }
      const reference = `NF-WS-${new Date().toISOString().slice(2, 10).replace(/-/g, '')}-${randomInt(100000, 999999)}`;
      const created = await tx.wholesaleOrder.create({ data: {
        reference, distributorId: d.id, requestKey: key.data, tierName: tier.name, settingsVersion: current.version, tierVersion: tier.version,
        currency: current.currency, totalPacks: quote.totalPacks, totalUnits: quote.totalUnits, subtotalMinor: quote.subtotalMinor, note,
        lines: { create: quote.lines.map(l => ({ variantId: l.variantId, sku: l.sku, productName: l.productName, variantName: l.variantName,
          packs: l.packs, packSize: l.offer!.packSize, units: l.units, packPriceMinor: l.offer!.packPriceMinor, lineTotalMinor: l.lineTotalMinor })) },
      }, select: orderSelect });
      for (const line of quote.lines) {
        const v = await tx.productVariant.findUniqueOrThrow({ where: { id: line.variantId } });
        await tx.stockMovement.create({ data: { variantId: line.variantId, type: 'reserve', quantity: line.units, onHandAfter: v.stockOnHand,
          reservedAfter: v.stockReserved, reference, actorId: d.id, reason: 'Wholesale order submitted' } });
      }
      await tx.wholesaleCartItem.deleteMany({ where: { distributorId: d.id } });
      await notifyAdmins(tx, { kind: 'wholesale_order', title: `New wholesale order ${reference}`, body: `${d.businessName} - ${quote.totalPacks} packs`, link: `/admin/orders` });
      return created;
    }, { isolationLevel: 'Serializable' }).catch(async error => {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        const replay = await db.wholesaleOrder.findUnique({ where: { distributorId_requestKey: { distributorId: d.id, requestKey: key.data } }, select: orderSelect });
        if (replay) return replay;
      }
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034') {
        throw new ApiError(409, 'CART_CHANGED', 'The cart, stock or wholesale terms changed while ordering. Review your cart and try again.');
      }
      throw error;
    });
    res.status(201).json({ order });
  }));
  router.get('/distributor/wholesale/orders', wrap(async (req, res) => {
    const d = await ctx.distributor(req);
    res.json({ orders: await db.wholesaleOrder.findMany({ where: { distributorId: d.id }, orderBy: { createdAt: 'desc' }, select: orderSelect, take: 200 }) });
  }));
  router.get('/distributor/wholesale/orders/:id', wrap(async (req, res) => {
    const d = await ctx.distributor(req);
    const order = await db.wholesaleOrder.findFirst({ where: { id: idParam(req), distributorId: d.id }, select: { ...orderSelect, lines: true } });
    if (!order) throw new ApiError(404, 'NOT_FOUND', 'Order not found.');
    res.json({ order });
  }));

  async function transition(orderId: string, to: 'approved' | 'fulfilled' | 'rejected' | 'cancelled', actorId: string, staffNote: string | undefined,
    guard?: (order: { distributorId: string; status: string }) => void) {
    return db.$transaction(async tx => {
      const [locked] = await tx.$queryRaw<{ status: string; distributorId: string; reference: string }[]>`
        SELECT status, "distributorId", reference FROM "WholesaleOrder" WHERE id = ${orderId} FOR UPDATE`;
      if (!locked) throw new ApiError(404, 'NOT_FOUND', 'Order not found.');
      guard?.(locked);
      if (!canTransition(locked.status, to)) throw new ApiError(409, 'INVALID_TRANSITION', `A ${locked.status} order cannot be ${to}.`);
      const lines = await tx.wholesaleOrderLine.findMany({ where: { orderId } });
      if (to !== 'approved') {
        for (const line of lines) {
          const consume = to === 'fulfilled';
          const v = await tx.productVariant.update({ where: { id: line.variantId }, data: {
            stockReserved: { decrement: line.units }, ...(consume ? { stockOnHand: { decrement: line.units } } : {}) } });
          await tx.stockMovement.create({ data: { variantId: line.variantId, type: consume ? 'fulfil' : 'release',
            quantity: consume ? -line.units : line.units, onHandAfter: v.stockOnHand, reservedAfter: v.stockReserved,
            reference: locked.reference, actorId, reason: `Wholesale order ${to}` } });
        }
      }
      const updated = await tx.wholesaleOrder.update({ where: { id: orderId }, data: { status: to, ...(staffNote !== undefined ? { staffNote } : {}) }, select: orderSelect });
      if (to === 'fulfilled') await accrueWholesaleRewards(tx, orderId);
      if (actorId !== locked.distributorId) await notify(tx, locked.distributorId, { kind: 'order', title: `Order ${locked.reference}: ${to}`, body: staffNote ?? '', link: `/distributor/orders/${orderId}` });
      return updated;
    });
  }

  router.post('/distributor/wholesale/orders/:id/cancel', wrap(async (req, res) => {
    const d = await ctx.distributor(req);
    const order = await transition(idParam(req), 'cancelled', d.id, undefined, o => {
      if (o.distributorId !== d.id) throw new ApiError(404, 'NOT_FOUND', 'Order not found.');
      if (o.status !== 'submitted') throw new ApiError(409, 'INVALID_TRANSITION', 'Only orders awaiting review can be cancelled. Contact Nature Field to change an approved order.');
    });
    res.json({ order });
  }));

  // ---------- Staff: wholesale orders ----------
  router.get('/admin/wholesale/orders', wrap(async (req, res) => {
    await ctx.staff(req);
    const status = ['submitted', 'approved', 'fulfilled', 'rejected', 'cancelled'].includes(String(req.query.status)) ? String(req.query.status) as 'submitted' : undefined;
    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 60) : '';
    res.json({ orders: await db.wholesaleOrder.findMany({
      where: { status, ...(q ? { OR: [{ reference: { contains: q, mode: 'insensitive' } }, { distributor: { businessName: { contains: q, mode: 'insensitive' } } }] } : {}) },
      orderBy: { createdAt: 'desc' }, take: 200, select: { ...orderSelect, distributor: { select: { businessName: true, user: { select: { email: true } } } } } }) });
  }));
  router.get('/admin/wholesale/orders/:id', wrap(async (req, res) => {
    await ctx.staff(req);
    const id = idParam(req);
    const order = await db.wholesaleOrder.findUnique({ where: { id }, select: { ...orderSelect, settingsVersion: true, tierVersion: true, lines: true,
      distributor: { select: { businessName: true, user: { select: { email: true } } } } } });
    if (!order) throw new ApiError(404, 'NOT_FOUND', 'Order not found.');
    const movements = await db.stockMovement.findMany({ where: { reference: order.reference }, orderBy: { createdAt: 'asc' } });
    res.json({ order, movements });
  }));
  router.post('/admin/wholesale/orders/:id/transition', wrap(async (req, res) => {
    const actor = await ctx.staff(req, 'orders.manage');
    const input = parse(z.strictObject({ to: z.enum(['approved', 'fulfilled', 'rejected', 'cancelled']), note: z.string().trim().max(500) }), req.body, 'INVALID_TRANSITION');
    if (input.to === 'rejected' && !input.note) throw new ApiError(400, 'INVALID_TRANSITION', 'Give the distributor a reason for rejecting the order.');
    const id = idParam(req);
    const order = await transition(id, input.to, actor.id, input.note || undefined);
    await db.$transaction(tx => recordAudit(tx, actor.id, `wholesale.order.${input.to}`, id, res.locals.correlationId));
    res.json({ order });
  }));
}
