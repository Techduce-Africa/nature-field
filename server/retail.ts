import { randomInt, randomUUID } from 'node:crypto';
import type { Router } from 'express';
import { z } from 'zod';
import { mediaUrls, stockState } from './commerce';
import type { Database } from './db';
import { Prisma } from './generated/prisma/client';
import { ApiError, idParam, userIdParam, parse, recordAudit, wrap, type ApiContext } from './http';
import type { Identity } from './identity';
import { notify, notifyAdmins } from './notify';
import { deliveryZoneFor, readSetting } from './platformSettings';
import { MAX_STORED_INTEGER } from './wholesaleRules';

type Client = Database | Prisma.TransactionClient;
export type RetailStatus = 'pending_payment' | 'paid' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
export const paymentMethods = { bank_transfer: 'Bank transfer', pay_on_delivery: 'Pay on delivery', whatsapp: 'WhatsApp' } as const;
type PaymentMethod = keyof typeof paymentMethods;
const MAX_LINE_QUANTITY = 1000;
const MAX_RECEIPT_BYTES = 2 * 1024 * 1024; // 2 MB
const DEFAULT_WHATSAPP_TEMPLATE = `Hi! I'd like to confirm my Nature Field order 🌿

*Reference:* {reference}
*Items:*
{items}

*Total:* {total}

Please confirm receipt. Thank you!`;

const retailTransitions: Record<RetailStatus, RetailStatus[]> = {
  pending_payment: ['paid', 'processing', 'cancelled'],
  paid: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};
export const statusText: Record<RetailStatus, string> = {
  pending_payment: 'Awaiting payment', paid: 'Paid', processing: 'Being prepared', shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled',
};

const addressInput = z.strictObject({
  label: z.string().trim().max(40),
  recipient: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(7).max(30).regex(/^[0-9+()\s-]+$/, 'Use digits, spaces, +, - or brackets.'),
  line1: z.string().trim().min(3).max(150),
  line2: z.string().trim().max(150),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  postalCode: z.string().trim().max(20),
  isDefault: z.boolean(),
});
const optionalMoney = z.number().int().min(0).max(MAX_STORED_INTEGER).nullable();

async function retailSettings(client: Client) {
  return client.retailSettings.upsert({ where: { id: 1 }, create: { id: 1 }, update: {} });
}

function enabledMethods(s: { bankTransferEnabled: boolean; payOnDeliveryEnabled: boolean; checkoutMode: string; whatsappEnabled: boolean }) {
  const mode = s.checkoutMode || 'gateway';
  const methods: PaymentMethod[] = [];
  if (mode === 'gateway' || mode === 'hybrid') {
    if (s.bankTransferEnabled) methods.push('bank_transfer');
    if (s.payOnDeliveryEnabled) methods.push('pay_on_delivery');
  }
  if ((mode === 'whatsapp' || mode === 'hybrid') && s.whatsappEnabled) {
    methods.push('whatsapp');
  }
  return methods;
}

export async function retailQuote(client: Client, customerId: string, deliveryState: string | null = null) {
  const [config, items, delivery] = await Promise.all([
    retailSettings(client),
    client.retailCartItem.findMany({ where: { customerId }, orderBy: { updatedAt: 'asc' }, include: { variant: { include: { product: true } } } }),
    readSetting(client, 'delivery'),
  ]);
  const lines = await Promise.all(items.map(async item => {
    const v = item.variant;
    const available = Math.max(0, v.stockOnHand - v.stockReserved);
    const issues: string[] = [];
    if (v.product.status !== 'active' || !v.active) issues.push('No longer available.');
    else if (v.retailPriceMinor === null) issues.push('Not currently sold online.');
    else if (item.quantity > available) issues.push(available ? `Only ${available} available.` : 'Out of stock.');
    const unitPriceMinor = v.retailPriceMinor ?? 0;
    return {
      variantId: v.id, sku: v.sku, productName: v.product.name, productSlug: v.product.slug, variantName: v.name, quantity: item.quantity,
      unitPriceMinor, lineTotalMinor: unitPriceMinor * item.quantity, available, issues,
      image: (await mediaUrls(client, v.product.mediaIds.slice(0, 1)))[0]?.url ?? null,
    };
  }));
  const subtotalMinor = lines.reduce((n, l) => n + (l.issues.length ? 0 : l.lineTotalMinor), 0);
  const totalItems = lines.reduce((n, l) => n + l.quantity, 0);
  const issues: string[] = [];
  if (subtotalMinor > MAX_STORED_INTEGER || lines.some(l => l.lineTotalMinor > MAX_STORED_INTEGER)) issues.push('Order total is too large. Reduce the quantities.');
  if (!config.enabled) issues.push('Online ordering is currently closed.');
  // Active delivery zones take precedence over the flat delivery charge once the delivery state is known.
  const zones = delivery.value.zones.filter(z => z.active);
  const zone = deliveryState && zones.length ? deliveryZoneFor(zones, deliveryState) : null;
  if (deliveryState && zones.length && !zone) issues.push(`Delivery to ${deliveryState} is not available yet.`);
  else if (zone && zone.feeMinor === null) issues.push(`Delivery charges for ${zone.name} have not been configured yet, so checkout is unavailable.`);
  else if (!zone && config.flatShippingMinor === null) issues.push('Delivery charges have not been configured yet, so checkout is unavailable.');
  const methods = enabledMethods(config);
  if (!methods.length) issues.push('No payment method is available yet.');
  if (!lines.length) issues.push('Your cart is empty.');
  const free = config.freeShippingFromMinor !== null && subtotalMinor >= config.freeShippingFromMinor;
  const baseFee = zone ? zone.feeMinor : config.flatShippingMinor;
  const shippingMinor = baseFee === null || !lines.length ? 0 : free ? 0 : baseFee;
  if (subtotalMinor + shippingMinor > MAX_STORED_INTEGER) issues.push('Order total including delivery is too large. Reduce the quantities.');
  return {
    currency: config.currency, settingsVersion: config.version, lines, totalItems, subtotalMinor, shippingMinor,
    totalMinor: subtotalMinor + shippingMinor, freeShippingFromMinor: config.freeShippingFromMinor,
    delivery: { zone: zone ? { name: zone.name, etaText: zone.etaText } : null, zonesConfigured: zones.length > 0, state: deliveryState },
    paymentMethods: methods.map(id => ({ id, label: paymentMethods[id] })), issues,
    canCheckout: !issues.length && lines.every(l => !l.issues.length),
  };
}

const orderSelect = {
  id: true, reference: true, status: true, paymentMethod: true, paymentStatus: true, currency: true, totalItems: true, subtotalMinor: true,
  shippingMinor: true, totalMinor: true, shippingAddress: true, note: true, staffNote: true, trackingNumber: true, createdAt: true, updatedAt: true,
} as const;

export function retailRoutes(router: Router, db: Database, ctx: ApiContext, auth: Identity) {
  const registrations = new Map<string, { count: number; expiresAt: number }>();
  router.post('/customer/register', wrap(async (req, res) => {
    const now = Date.now();
    for (const [ip, attempts] of registrations) if (attempts.expiresAt <= now) registrations.delete(ip);
    const ip = req.ip ?? 'unknown';
    const attempts = registrations.get(ip) ?? { count: 0, expiresAt: now + 60_000 };
    if (attempts.count >= 8 || (registrations.size >= 10_000 && !registrations.has(ip)))
      throw new ApiError(429, 'TOO_MANY_REQUESTS', 'Too many registration attempts. Wait a minute and try again.');
    attempts.count += 1;
    registrations.set(ip, attempts);
    const input = parse(z.strictObject({ name: z.string().trim().min(2).max(100), email: z.email().max(254).transform(v => v.toLowerCase()),
      password: z.string().min(6).max(128), consent: z.literal(true) }), req.body, 'INVALID_REGISTRATION');
    const { password: credentials } = await auth.$context;
    const password = await credentials.hash(input.password);
    await db.$transaction(async tx => {
      const id = randomUUID();
      await tx.user.create({ data: { id, name: input.name, email: input.email, emailVerified: false, createdAt: new Date(), updatedAt: new Date(),
        accounts: { create: { id: randomUUID(), accountId: id, providerId: 'credential', password, createdAt: new Date(), updatedAt: new Date() } } } });
      await tx.customerAccess.create({ data: { userId: id, displayName: input.name, active: true } });
    }).catch(error => {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002')
        throw new ApiError(409, 'REGISTRATION_UNAVAILABLE', 'An account cannot be created with these details. Sign in or contact support.');
      throw error;
    });
    res.status(201).json({ registered: true });
  }));
  // ---------- Public storefront ----------
  router.get('/shop/settings', wrap(async (_req, res) => {
    const s = await retailSettings(db);
    const methods = enabledMethods(s);
    res.json({
      enabled: s.enabled, currency: s.currency,
      paymentMethods: methods.map(id => ({ id, label: paymentMethods[id] })),
      flatShippingMinor: s.flatShippingMinor, freeShippingFromMinor: s.freeShippingFromMinor,
      checkoutMode: s.checkoutMode,
      whatsappNumber: methods.includes('whatsapp') ? s.whatsappNumber : '',
      whatsappTemplate: methods.includes('whatsapp') ? (s.whatsappTemplate || DEFAULT_WHATSAPP_TEMPLATE) : '',
    });
  }));
  router.get('/shop/products/:slug', wrap(async (req, res) => {
    const slug = String(req.params.slug ?? '').slice(0, 120);
    const p = await db.product.findFirst({ where: { slug, status: 'active' },
      include: { variants: { where: { active: true }, orderBy: { name: 'asc' } } } });
    if (!p) throw new ApiError(404, 'NOT_FOUND', 'Product not found.');
    res.json({ product: { id: p.id, name: p.name, slug: p.slug, description: p.description, category: p.category, images: await mediaUrls(db, p.mediaIds),
      variants: p.variants.map(v => ({ id: v.id, sku: v.sku, name: v.name, retailPriceMinor: v.retailPriceMinor, availability: stockState(v).state,
        available: Math.max(0, stockState(v).available) })) } });
  }));

  // ---------- Customer account ----------
  router.get('/customer/overview', wrap(async (req, res) => {
    const c = await ctx.customer(req);
    const [access, groups, recent, unread, openTickets, addresses, cart] = await Promise.all([
      db.customerAccess.findUniqueOrThrow({ where: { userId: c.id }, select: { phone: true } }),
      db.retailOrder.groupBy({ by: ['status'], where: { customerId: c.id }, _count: { _all: true }, _sum: { totalMinor: true } }),
      db.retailOrder.findMany({ where: { customerId: c.id }, orderBy: { createdAt: 'desc' }, take: 5, select: orderSelect }),
      db.notification.count({ where: { userId: c.id, readAt: null } }),
      db.supportTicket.count({ where: { userId: c.id, status: { not: 'closed' } } }),
      db.customerAddress.count({ where: { customerId: c.id } }),
      db.retailCartItem.aggregate({ where: { customerId: c.id }, _sum: { quantity: true } }),
    ]);
    const settings = await retailSettings(db);
    res.json({
      email: c.email, displayName: c.displayName, phone: access.phone, currency: settings.currency,
      orders: Object.fromEntries(groups.map(g => [g.status, { count: g._count._all, valueMinor: g._sum.totalMinor ?? 0 }])),
      recentOrders: recent, unreadNotifications: unread, openTickets, addresses, cartItems: cart._sum.quantity ?? 0,
    });
  }));
  router.put('/customer/account', wrap(async (req, res) => {
    const c = await ctx.customer(req);
    const input = parse(z.strictObject({ displayName: z.string().trim().min(1).max(100), phone: z.string().trim().max(30).regex(/^[0-9+()\s-]*$/, 'Use digits, spaces, +, - or brackets.') }),
      req.body, 'INVALID_ACCOUNT');
    await db.customerAccess.update({ where: { userId: c.id }, data: input });
    res.json({ email: c.email, ...input });
  }));

  // Addresses
  router.get('/customer/addresses', wrap(async (req, res) => {
    const c = await ctx.customer(req);
    res.json({ addresses: await db.customerAddress.findMany({ where: { customerId: c.id }, orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }] }) });
  }));
  router.post('/customer/addresses', wrap(async (req, res) => {
    const c = await ctx.customer(req);
    const input = parse(addressInput, req.body, 'INVALID_ADDRESS');
    const address = await db.$transaction(async tx => {
      if (await tx.customerAddress.count({ where: { customerId: c.id } }) >= 20) throw new ApiError(409, 'TOO_MANY_ADDRESSES', 'You can save up to 20 addresses.');
      const first = !(await tx.customerAddress.count({ where: { customerId: c.id } }));
      if (input.isDefault) await tx.customerAddress.updateMany({ where: { customerId: c.id }, data: { isDefault: false } });
      return tx.customerAddress.create({ data: { ...input, isDefault: input.isDefault || first, customerId: c.id } });
    });
    res.status(201).json({ address });
  }));
  router.put('/customer/addresses/:id', wrap(async (req, res) => {
    const c = await ctx.customer(req);
    const id = idParam(req);
    const input = parse(addressInput, req.body, 'INVALID_ADDRESS');
    const address = await db.$transaction(async tx => {
      const existing = await tx.customerAddress.findFirst({ where: { id, customerId: c.id } });
      if (!existing) throw new ApiError(404, 'NOT_FOUND', 'Address not found.');
      if (input.isDefault) await tx.customerAddress.updateMany({ where: { customerId: c.id, id: { not: id } }, data: { isDefault: false } });
      return tx.customerAddress.update({ where: { id }, data: { ...input, isDefault: input.isDefault || existing.isDefault } });
    });
    res.json({ address });
  }));
  router.delete('/customer/addresses/:id', wrap(async (req, res) => {
    const c = await ctx.customer(req);
    const id = idParam(req);
    await db.$transaction(async tx => {
      const existing = await tx.customerAddress.findFirst({ where: { id, customerId: c.id } });
      if (!existing) throw new ApiError(404, 'NOT_FOUND', 'Address not found.');
      await tx.customerAddress.delete({ where: { id } });
      if (existing.isDefault) {
        const next = await tx.customerAddress.findFirst({ where: { customerId: c.id }, orderBy: { createdAt: 'asc' } });
        if (next) await tx.customerAddress.update({ where: { id: next.id }, data: { isDefault: true } });
      }
    });
    res.json({ ok: true });
  }));

  // Cart
  router.get('/customer/cart', wrap(async (req, res) => {
    const c = await ctx.customer(req);
    const addressId = typeof req.query.addressId === 'string' && /^[a-f0-9-]{36}$/.test(req.query.addressId) ? req.query.addressId : null;
    const address = addressId ? await db.customerAddress.findFirst({ where: { id: addressId, customerId: c.id }, select: { state: true } }) : null;
    res.json(await retailQuote(db, c.id, address?.state ?? null));
  }));
  router.put('/customer/cart/:variantId', wrap(async (req, res) => {
    const c = await ctx.customer(req);
    const { quantity } = parse(z.strictObject({ quantity: z.number().int().min(0).max(MAX_LINE_QUANTITY) }), req.body, 'INVALID_CART');
    const variantId = req.params.variantId;
    if (!/^[a-f0-9-]{36}$/.test(variantId ?? '')) throw new ApiError(404, 'NOT_FOUND', 'Product option not found.');
    if (quantity === 0) await db.retailCartItem.deleteMany({ where: { customerId: c.id, variantId } });
    else {
      const v = await db.productVariant.findUnique({ where: { id: variantId }, include: { product: { select: { status: true } } } });
      if (!v || !v.active || v.product.status !== 'active' || v.retailPriceMinor === null) throw new ApiError(409, 'NOT_FOR_SALE', 'This product option is not available to buy online.');
      const available = v.stockOnHand - v.stockReserved;
      if (quantity > available) throw new ApiError(409, 'INSUFFICIENT_STOCK', available > 0 ? `Only ${available} available.` : 'This option is out of stock.');
      await db.retailCartItem.upsert({ where: { customerId_variantId: { customerId: c.id, variantId } },
        create: { customerId: c.id, variantId, quantity }, update: { quantity } });
    }
    res.json(await retailQuote(db, c.id));
  }));

  // Checkout
  router.post('/customer/orders', wrap(async (req, res) => {
    const c = await ctx.customer(req);
    const key = z.string().regex(/^[a-zA-Z0-9_-]{16,80}$/).safeParse(req.get('Idempotency-Key'));
    if (!key.success) throw new ApiError(400, 'INVALID_REQUEST_KEY', 'A valid request key is required.');
    const input = parse(z.strictObject({ addressId: z.string().uuid(), paymentMethod: z.enum(['bank_transfer', 'pay_on_delivery', 'whatsapp']), note: z.string().trim().max(500) }),
      req.body, 'INVALID_ORDER');
    const existing = await db.retailOrder.findUnique({ where: { customerId_requestKey: { customerId: c.id, requestKey: key.data } }, select: orderSelect });
    if (existing) return res.json({ order: existing, replayed: true });
    const order = await db.$transaction(async tx => {
      const address = await tx.customerAddress.findFirst({ where: { id: input.addressId, customerId: c.id } });
      if (!address) throw new ApiError(400, 'INVALID_ADDRESS', 'Choose a delivery address.');
      const quote = await retailQuote(tx, c.id, address.state);
      if (!quote.canCheckout) throw new ApiError(409, 'CART_INVALID', [...quote.issues, ...quote.lines.flatMap(l => l.issues.map(i => `${l.productName} (${l.variantName}): ${i}`))].join(' '));
      if (!quote.paymentMethods.some(m => m.id === input.paymentMethod)) throw new ApiError(409, 'PAYMENT_UNAVAILABLE', 'That payment method is not available.');
      for (const line of quote.lines) {
        const reserved = await tx.$executeRaw`UPDATE "ProductVariant" SET "stockReserved" = "stockReserved" + ${line.quantity}, "updatedAt" = now()
          WHERE id = ${line.variantId} AND "stockOnHand" - "stockReserved" >= ${line.quantity}`;
        if (!reserved) throw new ApiError(409, 'STOCK_CHANGED', `${line.productName}: stock changed while you were checking out. Review your cart.`);
      }
      const reference = `NF-RT-${new Date().toISOString().slice(2, 10).replace(/-/g, '')}-${randomInt(100000, 999999)}`;
      const { id: _id, customerId: _c, createdAt: _ca, updatedAt: _ua, isDefault: _d, ...snapshot } = address;
      const created = await tx.retailOrder.create({ data: {
        reference, customerId: c.id, requestKey: key.data, paymentMethod: input.paymentMethod, settingsVersion: quote.settingsVersion,
        currency: quote.currency, totalItems: quote.totalItems, subtotalMinor: quote.subtotalMinor, shippingMinor: quote.shippingMinor,
        totalMinor: quote.totalMinor, shippingAddress: snapshot, note: input.note,
        lines: { create: quote.lines.map(l => ({ variantId: l.variantId, sku: l.sku, productName: l.productName, variantName: l.variantName,
          quantity: l.quantity, unitPriceMinor: l.unitPriceMinor, lineTotalMinor: l.lineTotalMinor })) },
      }, select: orderSelect });
      for (const line of quote.lines) {
        const v = await tx.productVariant.findUniqueOrThrow({ where: { id: line.variantId } });
        await tx.stockMovement.create({ data: { variantId: line.variantId, type: 'reserve', quantity: line.quantity, onHandAfter: v.stockOnHand,
          reservedAfter: v.stockReserved, reference, actorId: c.id, reason: 'Retail order placed' } });
      }
      await tx.payment.create({ data: { orderType: 'retail', orderId: created.id, orderRef: reference, method: input.paymentMethod,
        amountMinor: quote.totalMinor, currency: quote.currency, status: 'awaiting' } });
      await tx.retailCartItem.deleteMany({ where: { customerId: c.id } });
      const orderBody = input.paymentMethod === 'bank_transfer'
        ? 'Complete your bank transfer using the details on the order page.'
        : input.paymentMethod === 'whatsapp'
          ? 'Open WhatsApp to confirm your order and arrange payment with our team.'
          : 'We will prepare your order for delivery.';
      await notify(tx, c.id, { kind: 'order', title: `Order ${reference} received`, body: orderBody, link: `/account/orders/${created.id}` });
      await notifyAdmins(tx, { kind: 'retail_order', title: `New retail order ${reference}`, body: `${c.displayName} · ${quote.totalItems} items`, link: `/admin/retail-orders` });
      return created;
    }, { isolationLevel: 'Serializable' }).catch(async error => {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        const replay = await db.retailOrder.findUnique({ where: { customerId_requestKey: { customerId: c.id, requestKey: key.data } }, select: orderSelect });
        if (replay) return replay;
      }
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034') {
        throw new ApiError(409, 'CART_CHANGED', 'Your cart or stock changed while checking out. Review your cart and try again.');
      }
      throw error;
    });
    res.status(201).json({ order });
  }));
  router.get('/customer/orders', wrap(async (req, res) => {
    const c = await ctx.customer(req);
    res.json({ orders: await db.retailOrder.findMany({ where: { customerId: c.id }, orderBy: { createdAt: 'desc' }, take: 200, select: orderSelect }) });
  }));
  router.get('/customer/orders/:id', wrap(async (req, res) => {
    const c = await ctx.customer(req);
    const order = await db.retailOrder.findFirst({ where: { id: idParam(req), customerId: c.id }, select: { ...orderSelect, lines: true } });
    if (!order) throw new ApiError(404, 'NOT_FOUND', 'Order not found.');
    const [payments, settings] = await Promise.all([
      db.payment.findMany({ where: { orderType: 'retail', orderId: order.id }, orderBy: { createdAt: 'asc' },
        select: { id: true, method: true, amountMinor: true, currency: true, status: true, createdAt: true } }),
      retailSettings(db),
    ]);
    res.json({ order, payments, bankTransferDetails: order.paymentMethod === 'bank_transfer' && order.paymentStatus === 'awaiting' ? settings.bankTransferDetails : '' });
  }));
  router.post('/customer/orders/:id/cancel', wrap(async (req, res) => {
    const c = await ctx.customer(req);
    const order = await transition(idParam(req), 'cancelled', c.id, {}, o => {
      if (o.customerId !== c.id) throw new ApiError(404, 'NOT_FOUND', 'Order not found.');
      if (o.status !== 'pending_payment') throw new ApiError(409, 'INVALID_TRANSITION', 'Only orders awaiting payment can be cancelled online. Contact support for help.');
    });
    res.json({ order });
  }));

  async function transition(orderId: string, to: RetailStatus, actorId: string, fields: { staffNote?: string; trackingNumber?: string },
    guard?: (o: { customerId: string; status: RetailStatus; paymentMethod: string; paymentStatus: string }) => void) {
    return db.$transaction(async tx => {
      const [locked] = await tx.$queryRaw<{ status: RetailStatus; customerId: string; reference: string; paymentMethod: string; paymentStatus: string }[]>`
        SELECT status::text AS status, "customerId", reference, "paymentMethod", "paymentStatus"::text AS "paymentStatus" FROM "RetailOrder" WHERE id = ${orderId} FOR UPDATE`;
      if (!locked) throw new ApiError(404, 'NOT_FOUND', 'Order not found.');
      guard?.(locked);
      if (!retailTransitions[locked.status].includes(to)) throw new ApiError(409, 'INVALID_TRANSITION', `A ${statusText[locked.status].toLowerCase()} order cannot move to ${statusText[to].toLowerCase()}.`);
      if (to === 'processing' && locked.status === 'pending_payment' && locked.paymentMethod !== 'pay_on_delivery' && locked.paymentStatus !== 'paid') {
        throw new ApiError(409, 'PAYMENT_REQUIRED', 'Record the payment before preparing this order.');
      }
      if (to === 'delivered' && locked.paymentStatus !== 'paid') throw new ApiError(409, 'PAYMENT_REQUIRED', 'Record the received payment before marking delivery complete.');
      const lines = await tx.retailOrderLine.findMany({ where: { orderId } });
      if (to === 'shipped' || to === 'cancelled') {
        const consume = to === 'shipped';
        for (const line of lines) {
          const v = await tx.productVariant.update({ where: { id: line.variantId }, data: {
            stockReserved: { decrement: line.quantity }, ...(consume ? { stockOnHand: { decrement: line.quantity } } : {}) } });
          await tx.stockMovement.create({ data: { variantId: line.variantId, type: consume ? 'fulfil' : 'release',
            quantity: consume ? -line.quantity : line.quantity, onHandAfter: v.stockOnHand, reservedAfter: v.stockReserved,
            reference: locked.reference, actorId, reason: `Retail order ${to}` } });
        }
      }
      if (to === 'cancelled' && locked.paymentStatus === 'awaiting') {
        await tx.payment.updateMany({ where: { orderType: 'retail', orderId, status: 'awaiting' }, data: { status: 'failed', note: 'Order cancelled before payment' } });
      }
      const updated = await tx.retailOrder.update({ where: { id: orderId }, data: {
        status: to, ...(to === 'cancelled' && locked.paymentStatus === 'awaiting' ? { paymentStatus: 'failed' } : {}),
        ...(fields.staffNote !== undefined ? { staffNote: fields.staffNote } : {}), ...(fields.trackingNumber !== undefined ? { trackingNumber: fields.trackingNumber } : {}),
      }, select: orderSelect });
      await notify(tx, locked.customerId, { kind: 'order', title: `Order ${locked.reference}: ${statusText[to]}`,
        body: to === 'shipped' && updated.trackingNumber ? `Tracking number ${updated.trackingNumber}.` : fields.staffNote ?? '', link: `/account/orders/${orderId}` });
      return updated;
    });
  }

  // ---------- Staff: retail operations ----------
  router.get('/admin/retail/settings', wrap(async (req, res) => {
    await ctx.staff(req);
    res.json({ settings: await retailSettings(db) });
  }));
  router.put('/admin/retail/settings', wrap(async (req, res) => {
    const actor = await ctx.staff(req, 'settings.commerce');
    const input = parse(z.strictObject({
      enabled: z.boolean(), flatShippingMinor: optionalMoney, freeShippingFromMinor: optionalMoney,
      bankTransferEnabled: z.boolean(), bankTransferDetails: z.string().trim().max(1000), payOnDeliveryEnabled: z.boolean(),
      checkoutMode: z.enum(['gateway', 'whatsapp', 'hybrid']).optional(),
      whatsappNumber: z.string().trim().max(30).optional(),
      whatsappEnabled: z.boolean().optional(),
      whatsappTemplate: z.string().trim().max(2000).optional(),
    }), req.body, 'INVALID_SETTINGS');
    if (input.bankTransferEnabled && !input.bankTransferDetails) throw new ApiError(400, 'INVALID_SETTINGS', 'Add the bank account details customers should pay into.');
    if (input.whatsappEnabled && !input.whatsappNumber) throw new ApiError(400, 'INVALID_SETTINGS', 'Add the WhatsApp business number before enabling WhatsApp checkout.');
    const settings = await db.$transaction(async tx => {
      const current = await retailSettings(tx);
      const { whatsappNumber, whatsappEnabled, ...rest } = input;
      const numberChanged = whatsappNumber !== undefined && whatsappNumber !== current.whatsappNumber;
      const saved = await tx.retailSettings.update({ where: { id: 1 }, data: {
        ...rest,
        ...(whatsappNumber !== undefined ? { whatsappNumber } : {}),
        ...(whatsappEnabled !== undefined ? { whatsappEnabled } : {}),
        ...(numberChanged ? { whatsappConfirmedAt: new Date() } : {}),
        version: current.version + 1, updatedById: actor.id,
      } });
      await recordAudit(tx, actor.id, 'retail.settings.updated', 'retail-settings', res.locals.correlationId);
      return saved;
    });
    res.json({ settings });
  }));
  // Verify a WhatsApp order payment with optional receipt upload
  router.post('/admin/retail/orders/:id/whatsapp-payment', wrap(async (req, res) => {
    const actor = await ctx.staff(req, 'payments.manage');
    const input = parse(z.strictObject({
      bankName: z.string().trim().min(1).max(100),
      note: z.string().trim().max(500).optional(),
      receiptMime: z.string().trim().max(50).optional(),
      receiptData: z.string().max(Math.ceil(MAX_RECEIPT_BYTES * 4 / 3) + 10).optional(),
    }), req.body, 'INVALID_PAYMENT');
    const id = idParam(req);
    const actorUser = await db.user.findUnique({ where: { id: actor.id }, select: { name: true } });
    const actorName = actorUser?.name ?? 'Staff';
    const order = await db.$transaction(async tx => {
      const [locked] = await tx.$queryRaw<{ status: RetailStatus; paymentStatus: string; reference: string; customerId: string; totalMinor: number; currency: string; paymentMethod: string }[]>`
        SELECT status::text AS status, "paymentStatus"::text AS "paymentStatus", reference, "customerId", "totalMinor", currency, "paymentMethod" FROM "RetailOrder" WHERE id = ${id} FOR UPDATE`;
      if (!locked) throw new ApiError(404, 'NOT_FOUND', 'Order not found.');
      if (locked.paymentMethod !== 'whatsapp') throw new ApiError(409, 'INVALID_PAYMENT', 'This route is only for WhatsApp orders.');
      if (locked.paymentStatus !== 'awaiting' || locked.status === 'cancelled') throw new ApiError(409, 'INVALID_PAYMENT', 'This order is not awaiting payment.');
      let receiptBuf: Uint8Array<ArrayBuffer> | null = null;
      if (input.receiptData) {
        const rawBuf = Buffer.from(input.receiptData, 'base64');
        if (rawBuf.length > MAX_RECEIPT_BYTES) throw new ApiError(413, 'FILE_TOO_LARGE', 'Receipt must be under 2 MB.');
        receiptBuf = rawBuf as unknown as Uint8Array<ArrayBuffer>;
      }
      const auditSuffix = `\n\nVerified by ${actorName} · ${input.bankName} · ${new Date().toLocaleString('en-GB', { timeZone: 'Africa/Lagos', hour12: false })} WAT`;
      const proofNote = (input.note ?? '') + auditSuffix;
      await tx.paymentProof.upsert({
        where: { orderId: id },
        create: { orderId: id, bankName: input.bankName, note: proofNote, receiptMime: input.receiptMime ?? '', receiptData: receiptBuf ?? undefined, verifiedById: actor.id },
        update: { bankName: input.bankName, note: proofNote, receiptMime: input.receiptMime ?? '', receiptData: receiptBuf ?? undefined, verifiedById: actor.id, verifiedAt: new Date() },
      });
      await tx.payment.updateMany({ where: { orderType: 'retail', orderId: id, status: 'awaiting' }, data: { status: 'failed', note: 'Superseded by WhatsApp payment verification' } });
      await tx.payment.create({ data: { orderType: 'retail', orderId: id, orderRef: locked.reference, method: 'whatsapp',
        amountMinor: locked.totalMinor, currency: locked.currency, status: 'paid',
        note: `${input.bankName}${input.note ? ` · ${input.note}` : ''}`, recordedById: actor.id } });
      const updated = await tx.retailOrder.update({ where: { id }, data: { paymentStatus: 'paid', status: 'paid', staffNote: `Payment verified via WhatsApp · ${input.bankName}` }, select: orderSelect });
      await notify(tx, locked.customerId, { kind: 'payment', title: `Payment received for ${locked.reference}`, link: `/account/orders/${id}` });
      await recordAudit(tx, actor.id, 'retail.payment.whatsapp_verified', id, res.locals.correlationId);
      return updated;
    });
    res.json({ order });
  }));
  // Serve the receipt image for a WhatsApp payment proof
  router.get('/admin/retail/orders/:id/receipt', wrap(async (req, res) => {
    await ctx.staff(req);
    const id = idParam(req);
    const proof = await db.paymentProof.findUnique({ where: { orderId: id }, select: { receiptMime: true, receiptData: true } });
    if (!proof?.receiptData || !proof.receiptMime) throw new ApiError(404, 'NOT_FOUND', 'No receipt for this order.');
    res.setHeader('Content-Type', proof.receiptMime);
    res.setHeader('Cache-Control', 'private, max-age=3600');
    res.send(proof.receiptData);
  }));
  router.get('/admin/retail/orders', wrap(async (req, res) => {
    await ctx.staff(req);
    const status = Object.keys(retailTransitions).includes(String(req.query.status)) ? String(req.query.status) as RetailStatus : undefined;
    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 60) : '';
    res.json({ orders: await db.retailOrder.findMany({
      where: { status, ...(q ? { OR: [{ reference: { contains: q, mode: 'insensitive' } }, { customer: { displayName: { contains: q, mode: 'insensitive' } } },
        { customer: { user: { email: { contains: q, mode: 'insensitive' } } } }] } : {}) },
      orderBy: { createdAt: 'desc' }, take: 200, select: { ...orderSelect, customer: { select: { displayName: true, user: { select: { email: true } } } } } }) });
  }));
  router.get('/admin/retail/orders/:id', wrap(async (req, res) => {
    await ctx.staff(req);
    const id = idParam(req);
    const order = await db.retailOrder.findUnique({ where: { id }, select: { ...orderSelect, lines: true, customer: { select: { displayName: true, phone: true, user: { select: { email: true } } } } } });
    if (!order) throw new ApiError(404, 'NOT_FOUND', 'Order not found.');
    const [movements, payments, rawProof] = await Promise.all([
      db.stockMovement.findMany({ where: { reference: order.reference }, orderBy: { createdAt: 'asc' } }),
      db.payment.findMany({ where: { orderType: 'retail', orderId: id }, orderBy: { createdAt: 'asc' } }),
      db.paymentProof.findUnique({ where: { orderId: id } }),
    ]);
    const proof = rawProof ? {
      id: rawProof.id, bankName: rawProof.bankName, note: rawProof.note, verifiedAt: rawProof.verifiedAt,
      hasReceipt: !!(rawProof.receiptData && rawProof.receiptMime),
      receiptDataUrl: rawProof.receiptData && rawProof.receiptMime
        ? `data:${rawProof.receiptMime};base64,${Buffer.from(rawProof.receiptData).toString('base64')}`
        : null,
    } : null;
    res.json({ order, movements, payments, next: retailTransitions[order.status as RetailStatus], proof });
  }));
  router.post('/admin/retail/orders/:id/transition', wrap(async (req, res) => {
    const actor = await ctx.staff(req, 'orders.manage');
    const input = parse(z.strictObject({ to: z.enum(['processing', 'shipped', 'delivered', 'cancelled']), note: z.string().trim().max(500), trackingNumber: z.string().trim().max(80).optional() }),
      req.body, 'INVALID_TRANSITION');
    if (input.to === 'cancelled' && !input.note) throw new ApiError(400, 'INVALID_TRANSITION', 'Give the customer a reason for cancelling the order.');
    const id = idParam(req);
    const order = await transition(id, input.to, actor.id, { staffNote: input.note || undefined, trackingNumber: input.trackingNumber });
    await db.$transaction(tx => recordAudit(tx, actor.id, `retail.order.${input.to}`, id, res.locals.correlationId));
    res.json({ order });
  }));
  // Staff confirm a received bank transfer or cash on delivery. No online gateway is configured.
  router.post('/admin/retail/orders/:id/payment', wrap(async (req, res) => {
    const actor = await ctx.staff(req, 'payments.manage');
    const input = parse(z.strictObject({ status: z.enum(['paid', 'refunded']), providerRef: z.string().trim().max(120), note: z.string().trim().max(300) }),
      req.body, 'INVALID_PAYMENT');
    const id = idParam(req);
    const order = await db.$transaction(async tx => {
      const [locked] = await tx.$queryRaw<{ status: RetailStatus; paymentStatus: string; reference: string; customerId: string; totalMinor: number; currency: string; paymentMethod: string }[]>`
        SELECT status::text AS status, "paymentStatus"::text AS "paymentStatus", reference, "customerId", "totalMinor", currency, "paymentMethod" FROM "RetailOrder" WHERE id = ${id} FOR UPDATE`;
      if (!locked) throw new ApiError(404, 'NOT_FOUND', 'Order not found.');
      if (input.status === 'paid' && (locked.paymentStatus !== 'awaiting' || locked.status === 'cancelled')) throw new ApiError(409, 'INVALID_PAYMENT', 'This order is not awaiting payment.');
      if (input.status === 'refunded' && locked.paymentStatus !== 'paid') throw new ApiError(409, 'INVALID_PAYMENT', 'Only a paid order can be refunded.');
      if (input.status === 'refunded' && locked.status !== 'cancelled') throw new ApiError(409, 'INVALID_PAYMENT', 'Cancel the order before recording a refund.');
      await tx.payment.updateMany({ where: { orderType: 'retail', orderId: id, status: 'awaiting' }, data: { status: 'failed', note: 'Superseded by recorded payment' } });
      await tx.payment.create({ data: { orderType: 'retail', orderId: id, orderRef: locked.reference, method: locked.paymentMethod,
        providerRef: input.providerRef || null, amountMinor: locked.totalMinor, currency: locked.currency, status: input.status, note: input.note, recordedById: actor.id } });
      const updated = await tx.retailOrder.update({ where: { id }, data: { paymentStatus: input.status,
        ...(input.status === 'paid' && locked.status === 'pending_payment' ? { status: 'paid' } : {}) }, select: orderSelect });
      await notify(tx, locked.customerId, { kind: 'payment', title: input.status === 'paid' ? `Payment received for ${locked.reference}` : `Refund recorded for ${locked.reference}`,
        link: `/account/orders/${id}` });
      await recordAudit(tx, actor.id, `retail.payment.${input.status}`, id, res.locals.correlationId);
      return updated;
    }).catch(error => {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw new ApiError(409, 'DUPLICATE', 'That payment reference has already been recorded.');
      throw error;
    });
    res.json({ order });
  }));

  // Customers
  router.get('/admin/customers', wrap(async (req, res) => {
    await ctx.staff(req);
    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 60) : '';
    const customers = await db.customerAccess.findMany({
      where: q ? { OR: [{ displayName: { contains: q, mode: 'insensitive' } }, { user: { email: { contains: q, mode: 'insensitive' } } }] } : {},
      take: 300, orderBy: { user: { createdAt: 'desc' } },
      select: { userId: true, displayName: true, phone: true, active: true, user: { select: { email: true, createdAt: true } } },
    });
    const totals = await db.retailOrder.groupBy({ by: ['customerId'], where: { customerId: { in: customers.map(c => c.userId) }, status: { not: 'cancelled' } },
      _count: { _all: true }, _sum: { totalMinor: true }, _max: { createdAt: true } });
    const byId = new Map(totals.map(t => [t.customerId, t]));
    res.json({ customers: customers.map(c => ({ id: c.userId, email: c.user.email, displayName: c.displayName, phone: c.phone, active: c.active,
      joinedAt: c.user.createdAt, orderCount: byId.get(c.userId)?._count._all ?? 0, orderValueMinor: byId.get(c.userId)?._sum.totalMinor ?? 0,
      lastOrderAt: byId.get(c.userId)?._max.createdAt ?? null })) });
  }));
  router.get('/admin/customers/:id', wrap(async (req, res) => {
    await ctx.staff(req);
    const id = userIdParam(req);
    const c = await db.customerAccess.findUnique({ where: { userId: id }, select: { userId: true, displayName: true, phone: true, active: true,
      user: { select: { email: true, createdAt: true } }, addresses: true, orders: { orderBy: { createdAt: 'desc' }, take: 50, select: orderSelect } } });
    if (!c) throw new ApiError(404, 'NOT_FOUND', 'Customer not found.');
    const tickets = await db.supportTicket.findMany({ where: { userId: id }, orderBy: { updatedAt: 'desc' }, take: 20,
      select: { id: true, reference: true, subject: true, status: true, updatedAt: true } });
    res.json({ customer: { id: c.userId, email: c.user.email, displayName: c.displayName, phone: c.phone, active: c.active, joinedAt: c.user.createdAt,
      addresses: c.addresses, orders: c.orders, tickets } });
  }));
  router.patch('/admin/customers/:id', wrap(async (req, res) => {
    const actor = await ctx.staff(req, 'customers.manage');
    const id = userIdParam(req);
    const { active } = parse(z.strictObject({ active: z.boolean() }), req.body, 'INVALID_CUSTOMER');
    await db.$transaction(async tx => {
      const updated = await tx.customerAccess.updateMany({ where: { userId: id }, data: { active } });
      if (!updated.count) throw new ApiError(404, 'NOT_FOUND', 'Customer not found.');
      if (!active) await tx.session.deleteMany({ where: { userId: id } });
      await recordAudit(tx, actor.id, active ? 'customer.activated' : 'customer.suspended', id, res.locals.correlationId);
    });
    res.json({ ok: true });
  }));
}
