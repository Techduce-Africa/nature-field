import { randomBytes } from 'node:crypto';
import type { Request, Router } from 'express';
import { z } from 'zod';
import type { Database } from './db';
import { Prisma } from './generated/prisma/client';
import { ApiError, idParam, parse, recordAudit, wrap, type ApiContext } from './http';
import type { Identity } from './identity';
import { notify, notifyAdmins, reference } from './notify';
import { MAX_STORED_INTEGER } from './wholesaleRules';

const basisPoints = z.number().int().min(0).max(5000).nullable();

// Accrues configured cashback for the buyer and referral commission for their referrer when a
// wholesale order is fulfilled. Rates are business inputs; while unset, nothing is accrued.
export async function accrueWholesaleRewards(tx: Prisma.TransactionClient, orderId: string) {
  const [config, order] = await Promise.all([
    tx.wholesaleSettings.findUnique({ where: { id: 1 } }),
    tx.wholesaleOrder.findUnique({ where: { id: orderId }, include: { distributor: { select: { referredById: true, businessName: true } } } }),
  ]);
  if (!config || !order) return;
  const entries: { distributorId: string; type: 'cashback' | 'referral'; bps: number | null; description: string }[] = [
    { distributorId: order.distributorId, type: 'cashback', bps: config.cashbackBasisPoints, description: `Cashback on ${order.reference}` },
    ...(order.distributor.referredById ? [{ distributorId: order.distributor.referredById, type: 'referral' as const, bps: config.referralBasisPoints,
      description: `Referral commission: ${order.distributor.businessName} order ${order.reference}` }] : []),
  ];
  for (const entry of entries) {
    if (!entry.bps) continue;
    const amountMinor = Math.floor(order.subtotalMinor * entry.bps / 10_000);
    if (amountMinor <= 0) continue;
    await tx.distributorLedgerEntry.upsert({
      where: { distributorId_type_orderId: { distributorId: entry.distributorId, type: entry.type, orderId } },
      create: { distributorId: entry.distributorId, type: entry.type, amountMinor, currency: order.currency, orderId, orderRef: order.reference, description: entry.description },
      update: {},
    });
    await notify(tx, entry.distributorId, { kind: 'earning', title: `${entry.type === 'cashback' ? 'Cashback' : 'Referral commission'} pending`,
      body: entry.description, link: '/distributor/earnings' });
  }
}

export function engagementRoutes(router: Router, db: Database, ctx: ApiContext, _auth: Identity) {
  // ---------- Notifications (any signed-in user, own records only) ----------
  router.get('/notifications', wrap(async (req, res) => {
    const user = await ctx.sessionUser(req);
    const [notifications, unread] = await Promise.all([
      db.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: 'desc' }, take: 100 }),
      db.notification.count({ where: { userId: user.id, readAt: null } }),
    ]);
    res.json({ notifications, unread });
  }));
  router.post('/notifications/:id/read', wrap(async (req, res) => {
    const user = await ctx.sessionUser(req);
    await db.notification.updateMany({ where: { id: idParam(req), userId: user.id, readAt: null }, data: { readAt: new Date() } });
    res.json({ ok: true });
  }));
  router.post('/notifications/read-all', wrap(async (req, res) => {
    const user = await ctx.sessionUser(req);
    await db.notification.updateMany({ where: { userId: user.id, readAt: null }, data: { readAt: new Date() } });
    res.json({ ok: true });
  }));

  // ---------- Support (customers and distributors) ----------
  async function portalUser(req: Request, portal: 'customer' | 'distributor') {
    return portal === 'customer' ? ctx.customer(req) : ctx.distributor(req);
  }
  const portalParam = (req: Request) => {
    const portal = String(req.query.portal ?? req.body?.portal ?? '');
    if (portal !== 'customer' && portal !== 'distributor') throw new ApiError(400, 'INVALID_PORTAL', 'Choose the customer or distributor portal.');
    return portal;
  };
  const ticketSelect = { id: true, reference: true, subject: true, orderRef: true, status: true, portal: true, createdAt: true, updatedAt: true } as const;

  router.get('/support/tickets', wrap(async (req, res) => {
    const portal = portalParam(req);
    const user = await portalUser(req, portal);
    res.json({ tickets: await db.supportTicket.findMany({ where: { userId: user.id, portal }, orderBy: { updatedAt: 'desc' }, take: 100, select: ticketSelect }) });
  }));
  router.post('/support/tickets', wrap(async (req, res) => {
    const input = parse(z.strictObject({ portal: z.enum(['customer', 'distributor']), subject: z.string().trim().min(3).max(150),
      orderRef: z.string().trim().max(30), body: z.string().trim().min(5).max(3000) }), req.body, 'INVALID_TICKET');
    const user = await portalUser(req, input.portal);
    if (input.orderRef) {
      const owns = input.portal === 'customer'
        ? await db.retailOrder.count({ where: { reference: input.orderRef, customerId: user.id } })
        : await db.wholesaleOrder.count({ where: { reference: input.orderRef, distributorId: user.id } });
      if (!owns) throw new ApiError(400, 'INVALID_TICKET', 'That order reference is not on your account.');
    }
    const ticket = await db.$transaction(async tx => {
      const created = await tx.supportTicket.create({ data: { reference: reference('NF-SUP'), userId: user.id, portal: input.portal, subject: input.subject,
        orderRef: input.orderRef, messages: { create: { authorId: user.id, fromStaff: false, body: input.body } } }, select: ticketSelect });
      await notifyAdmins(tx, { kind: 'support', title: `New support request ${created.reference}`, body: input.subject, link: '/admin/support' });
      return created;
    });
    res.status(201).json({ ticket });
  }));
  router.get('/support/tickets/:id', wrap(async (req, res) => {
    const user = await ctx.sessionUser(req);
    const ticket = await db.supportTicket.findFirst({ where: { id: idParam(req), userId: user.id }, select: { ...ticketSelect,
      messages: { orderBy: { createdAt: 'asc' }, select: { id: true, fromStaff: true, body: true, createdAt: true } } } });
    if (!ticket) throw new ApiError(404, 'NOT_FOUND', 'Support request not found.');
    res.json({ ticket });
  }));
  router.post('/support/tickets/:id/messages', wrap(async (req, res) => {
    const user = await ctx.sessionUser(req);
    const { body } = parse(z.strictObject({ body: z.string().trim().min(1).max(3000) }), req.body, 'INVALID_MESSAGE');
    const id = idParam(req);
    await db.$transaction(async tx => {
      const ticket = await tx.supportTicket.findFirst({ where: { id, userId: user.id } });
      if (!ticket) throw new ApiError(404, 'NOT_FOUND', 'Support request not found.');
      await portalUser(req, ticket.portal as 'customer' | 'distributor');
      await tx.supportMessage.create({ data: { ticketId: id, authorId: user.id, fromStaff: false, body } });
      await tx.supportTicket.update({ where: { id }, data: { status: 'open' } });
      await notifyAdmins(tx, { kind: 'support', title: `Reply on ${ticket.reference}`, body: ticket.subject, link: '/admin/support' });
    });
    res.json({ ok: true });
  }));

  // ---------- Staff support desk ----------
  router.get('/admin/support', wrap(async (req, res) => {
    await ctx.staff(req);
    const status = ['open', 'answered', 'closed'].includes(String(req.query.status)) ? String(req.query.status) as 'open' : undefined;
    res.json({ tickets: await db.supportTicket.findMany({ where: { status }, orderBy: { updatedAt: 'desc' }, take: 200,
      select: { ...ticketSelect, user: { select: { email: true, name: true } }, _count: { select: { messages: true } } } }) });
  }));
  router.get('/admin/support/:id', wrap(async (req, res) => {
    await ctx.staff(req);
    const ticket = await db.supportTicket.findUnique({ where: { id: idParam(req) }, select: { ...ticketSelect, user: { select: { email: true, name: true } },
      messages: { orderBy: { createdAt: 'asc' }, select: { id: true, fromStaff: true, body: true, createdAt: true } } } });
    if (!ticket) throw new ApiError(404, 'NOT_FOUND', 'Support request not found.');
    res.json({ ticket });
  }));
  router.post('/admin/support/:id/messages', wrap(async (req, res) => {
    const actor = await ctx.staff(req, 'support.manage');
    const { body, close } = parse(z.strictObject({ body: z.string().trim().min(1).max(3000), close: z.boolean() }), req.body, 'INVALID_MESSAGE');
    const id = idParam(req);
    await db.$transaction(async tx => {
      const ticket = await tx.supportTicket.findUnique({ where: { id } });
      if (!ticket) throw new ApiError(404, 'NOT_FOUND', 'Support request not found.');
      await tx.supportMessage.create({ data: { ticketId: id, authorId: actor.id, fromStaff: true, body } });
      await tx.supportTicket.update({ where: { id }, data: { status: close ? 'closed' : 'answered' } });
      await notify(tx, ticket.userId, { kind: 'support', title: `Nature Field replied to ${ticket.reference}`, body: ticket.subject,
        link: ticket.portal === 'customer' ? '/account/support' : '/distributor/support' });
      await recordAudit(tx, actor.id, 'support.replied', id, res.locals.correlationId);
    });
    res.json({ ok: true });
  }));
  router.post('/admin/support/:id/status', wrap(async (req, res) => {
    const actor = await ctx.staff(req, 'support.manage');
    const { status } = parse(z.strictObject({ status: z.enum(['open', 'closed']) }), req.body, 'INVALID_STATUS');
    const id = idParam(req);
    await db.$transaction(async tx => {
      const updated = await tx.supportTicket.updateMany({ where: { id }, data: { status } });
      if (!updated.count) throw new ApiError(404, 'NOT_FOUND', 'Support request not found.');
      await recordAudit(tx, actor.id, `support.${status}`, id, res.locals.correlationId);
    });
    res.json({ ok: true });
  }));

  // ---------- Distributor profile, referrals and earnings ----------
  router.get('/distributor/profile', wrap(async (req, res) => {
    const d = await ctx.distributor(req);
    const access = await db.distributorAccess.findUniqueOrThrow({ where: { userId: d.id }, select: { businessName: true, phone: true, city: true, state: true, createdAt: true,
      referralCode: true, tier: { select: { name: true } }, user: { select: { name: true, email: true } } } });
    res.json({ profile: { ...access, contactName: access.user.name, email: access.user.email, tier: access.tier?.name ?? null } });
  }));
  router.put('/distributor/profile', wrap(async (req, res) => {
    const d = await ctx.distributor(req);
    const input = parse(z.strictObject({ contactName: z.string().trim().min(2).max(100), phone: z.string().trim().max(30).regex(/^[0-9+()\s-]*$/, 'Use digits, spaces, +, - or brackets.'),
      city: z.string().trim().max(80), state: z.string().trim().max(80) }), req.body, 'INVALID_PROFILE');
    await db.$transaction([
      db.user.update({ where: { id: d.id }, data: { name: input.contactName } }),
      db.distributorAccess.update({ where: { userId: d.id }, data: { phone: input.phone, city: input.city, state: input.state } }),
    ]);
    res.json({ ok: true });
  }));
  router.get('/distributor/application-status', wrap(async (req, res) => {
    const d = await ctx.distributor(req);
    const application = await db.distributorApplication.findFirst({
      where: { distributorUserId: d.id },
      orderBy: { createdAt: 'desc' },
      select: { id: true, reference: true, status: true, reviewNote: true, businessName: true, createdAt: true, updatedAt: true,
        identityStatus: true, businessStatus: true, authorityStatus: true, category: true },
    });
    res.json({ application });
  }));

  router.get('/distributor/referrals', wrap(async (req, res) => {
    const d = await ctx.distributor(req);
    const treeSelect = { userId: true, businessName: true, status: true, createdAt: true, state: true };
    const [access, level1, config] = await Promise.all([
      db.distributorAccess.findUniqueOrThrow({ where: { userId: d.id }, select: { referralCode: true } }),
      db.distributorAccess.findMany({ where: { referredById: d.id }, orderBy: { createdAt: 'desc' },
        select: { ...treeSelect, referrals: { orderBy: { createdAt: 'desc' },
          select: { ...treeSelect, referrals: { orderBy: { createdAt: 'desc' }, select: treeSelect } } } } }),
      db.wholesaleSettings.findUnique({ where: { id: 1 }, select: { referralBasisPoints: true } }),
    ]);
    const pendingApplications = access.referralCode ? await db.distributorApplication.count({ where: { referralCode: access.referralCode, status: 'submitted' } }) : 0;
    const earned = await db.distributorLedgerEntry.groupBy({ by: ['status'], where: { distributorId: d.id, type: 'referral' }, _sum: { amountMinor: true } });
    type TreeNode = { id: string; businessName: string; status: string; joinedAt: string; state: string; children: TreeNode[] };
    type AnyNode = { userId: string; businessName: string; status: string; createdAt: Date; state: string; referrals?: AnyNode[] };
    function toNode(r: AnyNode): TreeNode {
      return { id: r.userId, businessName: r.businessName, status: r.status, joinedAt: r.createdAt.toISOString(), state: r.state,
        children: (r.referrals ?? []).map(c => toNode(c)) };
    }
    res.json({ referralCode: access.referralCode, referralBasisPoints: config?.referralBasisPoints ?? null, pendingApplications,
      referrals: level1.map(r => ({ id: r.userId, businessName: r.businessName, status: r.status, joinedAt: r.createdAt })),
      tree: level1.map(r => toNode(r)),
      earned: Object.fromEntries(earned.map(e => [e.status, e._sum.amountMinor ?? 0])) });
  }));
  router.post('/distributor/referrals/code', wrap(async (req, res) => {
    const d = await ctx.distributor(req);
    const existing = await db.distributorAccess.findUniqueOrThrow({ where: { userId: d.id }, select: { referralCode: true } });
    if (existing.referralCode) return res.json({ referralCode: existing.referralCode });
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const code = `NF${randomBytes(4).toString('hex').toUpperCase()}`;
      const updated = await db.distributorAccess.updateMany({ where: { userId: d.id, referralCode: null }, data: { referralCode: code } }).catch(error => {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') return null;
        throw error;
      });
      if (updated?.count) return res.status(201).json({ referralCode: code });
      const now = await db.distributorAccess.findUniqueOrThrow({ where: { userId: d.id }, select: { referralCode: true } });
      if (now.referralCode) return res.json({ referralCode: now.referralCode });
    }
    throw new ApiError(503, 'CODE_UNAVAILABLE', 'A referral code could not be generated. Try again.');
  }));
  router.get('/distributor/earnings', wrap(async (req, res) => {
    const d = await ctx.distributor(req);
    const [entries, config, purchases, groups] = await Promise.all([
      db.distributorLedgerEntry.findMany({ where: { distributorId: d.id }, orderBy: { createdAt: 'desc' }, take: 300,
        select: { id: true, type: true, status: true, amountMinor: true, currency: true, orderRef: true, description: true, createdAt: true, updatedAt: true } }),
      db.wholesaleSettings.findUnique({ where: { id: 1 }, select: { cashbackBasisPoints: true, referralBasisPoints: true, currency: true } }),
      db.wholesaleOrder.groupBy({ by: ['status'], where: { distributorId: d.id }, _sum: { subtotalMinor: true }, _count: { _all: true } }),
      db.distributorLedgerEntry.groupBy({ by: ['type', 'status'], where: { distributorId: d.id }, _sum: { amountMinor: true } }),
    ]);
    const totals = { pending: 0, available: 0, paid: 0, reversed: 0 };
    for (const e of groups) if (e.type !== 'payout') totals[e.status] += e._sum.amountMinor ?? 0;
    const paidOut = groups.filter(e => e.type === 'payout' && e.status === 'paid').reduce((n, e) => n + (e._sum.amountMinor ?? 0), 0);
    const scheduledPayoutMinor = groups.filter(e => e.type === 'payout' && e.status === 'pending').reduce((n, e) => n + (e._sum.amountMinor ?? 0), 0);
    const fulfilled = purchases.find(p => p.status === 'fulfilled')?._sum.subtotalMinor ?? 0;
    res.json({ currency: config?.currency ?? 'NGN', rates: { cashbackBasisPoints: config?.cashbackBasisPoints ?? null, referralBasisPoints: config?.referralBasisPoints ?? null },
      totals, paidOut, availableBalanceMinor: totals.available - paidOut - scheduledPayoutMinor, scheduledPayoutMinor, fulfilledPurchasesMinor: fulfilled,
      estimatedCashbackMinor: config?.cashbackBasisPoints ? Math.floor(purchases.filter(p => p.status === 'submitted' || p.status === 'approved')
        .reduce((n, p) => n + (p._sum.subtotalMinor ?? 0), 0) * config.cashbackBasisPoints / 10_000) : null,
      entries });
  }));

  // ---------- Staff finance: rewards ledger, payments and rates ----------
  router.get('/admin/finance', wrap(async (req, res) => {
    await ctx.staff(req, 'finance.view');
    const [config, entries, payments, retail, wholesale] = await Promise.all([
      db.wholesaleSettings.upsert({ where: { id: 1 }, create: { id: 1 }, update: {} }),
      db.distributorLedgerEntry.findMany({ orderBy: { createdAt: 'desc' }, take: 300, include: { distributor: { select: { businessName: true } } } }),
      db.payment.findMany({ orderBy: { createdAt: 'desc' }, take: 200 }),
      db.retailOrder.groupBy({ by: ['paymentStatus'], _sum: { totalMinor: true }, _count: { _all: true } }),
      db.wholesaleOrder.groupBy({ by: ['status'], _sum: { subtotalMinor: true }, _count: { _all: true } }),
    ]);
    const ledger = await db.distributorLedgerEntry.groupBy({ by: ['type', 'status'], _sum: { amountMinor: true } });
    res.json({
      currency: config.currency, rates: { cashbackBasisPoints: config.cashbackBasisPoints, referralBasisPoints: config.referralBasisPoints },
      entries: entries.map(({ distributor, ...e }) => ({ ...e, businessName: distributor.businessName })), payments,
      retail: Object.fromEntries(retail.map(r => [r.paymentStatus, { count: r._count._all, valueMinor: r._sum.totalMinor ?? 0 }])),
      wholesale: Object.fromEntries(wholesale.map(w => [w.status, { count: w._count._all, valueMinor: w._sum.subtotalMinor ?? 0 }])),
      ledger: ledger.map(l => ({ type: l.type, status: l.status, amountMinor: l._sum.amountMinor ?? 0 })),
    });
  }));
  router.put('/admin/finance/rates', wrap(async (req, res) => {
    const actor = await ctx.staff(req, 'finance.manage');
    const input = parse(z.strictObject({ cashbackBasisPoints: basisPoints, referralBasisPoints: basisPoints }), req.body, 'INVALID_RATES');
    await db.$transaction(async tx => {
      const current = await tx.wholesaleSettings.upsert({ where: { id: 1 }, create: { id: 1 }, update: {} });
      await tx.wholesaleSettings.update({ where: { id: 1 }, data: { ...input, version: current.version + 1, updatedById: actor.id } });
      await recordAudit(tx, actor.id, 'finance.rates.updated', 'wholesale-settings', res.locals.correlationId);
    });
    res.json({ ok: true });
  }));
  router.post('/admin/finance/ledger', wrap(async (req, res) => {
    const actor = await ctx.staff(req, 'finance.manage');
    const input = parse(z.strictObject({ distributorId: z.string().regex(/^[A-Za-z0-9_-]{1,128}$/), type: z.enum(['adjustment', 'payout']),
      amountMinor: z.number().int().min(-MAX_STORED_INTEGER).max(MAX_STORED_INTEGER).refine(v => v !== 0, 'Enter a non-zero amount.'),
      description: z.string().trim().min(3).max(300) }), req.body, 'INVALID_ENTRY');
    if (input.type === 'payout' && input.amountMinor < 0) throw new ApiError(400, 'INVALID_ENTRY', 'Payouts must be a positive amount.');
    const entry = await db.$transaction(async tx => {
      await tx.$queryRaw`SELECT "userId" FROM "DistributorAccess" WHERE "userId" = ${input.distributorId} FOR UPDATE`;
      const d = await tx.distributorAccess.findUnique({ where: { userId: input.distributorId } });
      if (!d) throw new ApiError(404, 'NOT_FOUND', 'Distributor not found.');
      const config = await tx.wholesaleSettings.upsert({ where: { id: 1 }, create: { id: 1 }, update: {} });
      const free = await availableBalance(tx, input.distributorId);
      if ((input.type === 'payout' && input.amountMinor > free) || (input.type === 'adjustment' && input.amountMinor < 0 && free + input.amountMinor < 0))
        throw new ApiError(409, 'INSUFFICIENT_BALANCE', 'The entry exceeds the distributor’s unallocated available balance.');
      const created = await tx.distributorLedgerEntry.create({ data: { distributorId: input.distributorId, type: input.type, amountMinor: input.amountMinor,
        currency: config.currency, description: input.description, createdById: actor.id, status: input.type === 'adjustment' ? 'available' : 'pending' } });
      await notify(tx, input.distributorId, { kind: 'earning', title: input.type === 'payout' ? 'Payout scheduled' : 'Account adjustment', body: input.description, link: '/distributor/earnings' });
      await recordAudit(tx, actor.id, `finance.ledger.${input.type}`, created.id, res.locals.correlationId);
      return created;
    });
    res.status(201).json({ entry });
  }));
  router.post('/admin/finance/ledger/:id/status', wrap(async (req, res) => {
    const actor = await ctx.staff(req, 'finance.manage');
    const { status } = parse(z.strictObject({ status: z.enum(['available', 'paid', 'reversed']) }), req.body, 'INVALID_STATUS');
    const id = idParam(req);
    const allowed: Record<string, string[]> = { pending: ['available', 'paid', 'reversed'], available: ['paid', 'reversed'], paid: [], reversed: [] };
    await db.$transaction(async tx => {
      const owner = await tx.distributorLedgerEntry.findUnique({ where: { id }, select: { distributorId: true } });
      if (!owner) throw new ApiError(404, 'NOT_FOUND', 'Entry not found.');
      await tx.$queryRaw`SELECT "userId" FROM "DistributorAccess" WHERE "userId" = ${owner.distributorId} FOR UPDATE`;
      const entry = await tx.distributorLedgerEntry.findUnique({ where: { id } });
      if (!entry) throw new ApiError(404, 'NOT_FOUND', 'Entry not found.');
      if (!allowed[entry.status]!.includes(status)) throw new ApiError(409, 'INVALID_TRANSITION', `A ${entry.status} entry cannot become ${status}.`);
      if (status === 'paid' && entry.type !== 'payout') throw new ApiError(409, 'INVALID_TRANSITION', 'Earnings are paid out through a payout entry.');
      if (status === 'available' && entry.type === 'payout') throw new ApiError(409, 'INVALID_TRANSITION', 'Mark a payout as paid or reversed.');
      if (status === 'reversed' && entry.type !== 'payout' && entry.status === 'available' && entry.amountMinor > await availableBalance(tx, entry.distributorId))
        throw new ApiError(409, 'INSUFFICIENT_BALANCE', 'This earning is already allocated to a payout. Reverse the pending payout first.');
      await tx.distributorLedgerEntry.update({ where: { id }, data: { status } });
      await notify(tx, entry.distributorId, { kind: 'earning', title: `${entry.description || 'Ledger entry'}: ${status}`, link: '/distributor/earnings' });
      await recordAudit(tx, actor.id, `finance.ledger.${status}`, id, res.locals.correlationId);
    });
    res.json({ ok: true });
  }));
}

async function availableBalance(tx: Prisma.TransactionClient, distributorId: string) {
  const [earned, allocated] = await Promise.all([
    tx.distributorLedgerEntry.aggregate({ where: { distributorId, status: 'available', type: { not: 'payout' } }, _sum: { amountMinor: true } }),
    tx.distributorLedgerEntry.aggregate({ where: { distributorId, type: 'payout', status: { in: ['pending', 'paid'] } }, _sum: { amountMinor: true } }),
  ]);
  return (earned._sum.amountMinor ?? 0) - (allocated._sum.amountMinor ?? 0);
}
