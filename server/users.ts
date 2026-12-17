import { createHash, randomBytes } from 'node:crypto';
import { randomUUID } from 'node:crypto';
import type { Router } from 'express';
import { z } from 'zod';
import type { Database } from './db';
import { ApiError, parse, userIdParam, wrap, type ApiContext } from './http';
import type { Identity } from './identity';

const hash = (token: string) => createHash('sha256').update(token).digest('hex');
const RESET_TTL_MS = 24 * 60 * 60 * 1000;    // 24 hours
const IMPERSONATE_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours

export function usersRoutes(router: Router, db: Database, ctx: ApiContext, auth: Identity) {

  // ── Customers ─────────────────────────────────────────────────────────────

  router.get('/admin/users/customers', wrap(async (req, res) => {
    await ctx.staff(req, 'customers.manage');
    const q = (req.query.q as string | undefined)?.trim() ?? '';
    const customers = await db.customerAccess.findMany({
      where: q ? { user: { OR: [
        { email: { contains: q, mode: 'insensitive' } },
        { name: { contains: q, mode: 'insensitive' } },
      ] } } : undefined,
      include: {
        user: { select: { email: true, name: true, createdAt: true,
          sessions: { orderBy: { updatedAt: 'desc' }, take: 1, select: { updatedAt: true } } } },
        orders: { select: { id: true } },
      },
      orderBy: { user: { createdAt: 'desc' } },
      take: 200,
    });
    res.json({ customers: customers.map(c => ({
      userId: c.userId, email: c.user.email, name: c.user.name, displayName: c.displayName,
      phone: c.phone, active: c.active, orderCount: c.orders.length,
      createdAt: c.user.createdAt, lastActiveAt: c.user.sessions[0]?.updatedAt ?? null,
    })) });
  }));

  router.get('/admin/users/customers/:id', wrap(async (req, res) => {
    await ctx.staff(req, 'customers.manage');
    const userId = userIdParam(req);
    const customer = await db.customerAccess.findUnique({
      where: { userId },
      include: {
        user: { select: { email: true, name: true, createdAt: true } },
        orders: { orderBy: { createdAt: 'desc' }, take: 10,
          select: { id: true, reference: true, status: true, totalMinor: true, currency: true, createdAt: true } },
        addresses: true,
      },
    });
    if (!customer) throw new ApiError(404, 'NOT_FOUND', 'Customer not found.');
    res.json({ customer: { userId: customer.userId, email: customer.user.email, name: customer.user.name,
      displayName: customer.displayName, phone: customer.phone, active: customer.active,
      createdAt: customer.user.createdAt, orders: customer.orders, addresses: customer.addresses } });
  }));

  router.patch('/admin/users/customers/:id', wrap(async (req, res) => {
    const actor = await ctx.staff(req, 'customers.manage');
    const userId = userIdParam(req);
    const input = parse(z.strictObject({
      displayName: z.string().trim().min(1).max(100).optional(),
      phone: z.string().trim().max(30).optional(),
      active: z.boolean().optional(),
      email: z.string().trim().email().max(254).optional(),
    }), req.body, 'INVALID_INPUT');
    const { email, ...accessData } = input;
    if (email) {
      const conflict = await db.user.findUnique({ where: { email } });
      if (conflict && conflict.id !== userId) throw new ApiError(409, 'EMAIL_TAKEN', 'That email address is already registered to another account.');
      await db.user.update({ where: { id: userId }, data: { email } });
      await db.session.deleteMany({ where: { userId } });
    }
    const updated = await db.customerAccess.update({ where: { userId }, data: accessData });
    if (input.active === false) await db.session.deleteMany({ where: { userId } });
    res.json({ userId: updated.userId, displayName: updated.displayName, phone: updated.phone, active: updated.active });
    void db.$transaction(tx => import('./http').then(({ recordAudit }) =>
      recordAudit(tx, actor.id, 'customer.update', userId, res.locals.correlationId)));
  }));

  // ── Distributors ───────────────────────────────────────────────────────────

  router.get('/admin/users/distributors', wrap(async (req, res) => {
    await ctx.staff(req, 'distributors.manage');
    const q = (req.query.q as string | undefined)?.trim() ?? '';
    const distributors = await db.distributorAccess.findMany({
      where: q ? { OR: [
        { businessName: { contains: q, mode: 'insensitive' } },
        { user: { email: { contains: q, mode: 'insensitive' } } },
      ] } : undefined,
      include: {
        user: { select: { email: true, name: true, createdAt: true } },
        tier: { select: { name: true } },
        orders: { select: { id: true } },
      },
      orderBy: { user: { createdAt: 'desc' } },
      take: 200,
    });
    res.json({ distributors: distributors.map(d => ({
      userId: d.userId, email: d.user.email, name: d.user.name, businessName: d.businessName,
      status: d.status, tier: d.tier?.name ?? null, referralCode: d.referralCode,
      phone: d.phone, city: d.city, state: d.state,
      orderCount: d.orders.length, createdAt: d.user.createdAt,
    })) });
  }));

  router.patch('/admin/users/distributors/:id', wrap(async (req, res) => {
    const actor = await ctx.staff(req, 'distributors.manage');
    const userId = userIdParam(req);
    const input = parse(z.strictObject({
      businessName: z.string().trim().min(1).max(120).optional(),
      phone: z.string().trim().max(30).optional(),
      status: z.enum(['active', 'suspended']).optional(),
      email: z.string().trim().email().max(254).optional(),
      city: z.string().trim().max(80).optional(),
      state: z.string().trim().max(80).optional(),
    }), req.body, 'INVALID_INPUT');
    const { email, ...accessData } = input;
    if (email) {
      const conflict = await db.user.findUnique({ where: { email } });
      if (conflict && conflict.id !== userId) throw new ApiError(409, 'EMAIL_TAKEN', 'That email address is already registered to another account.');
      await db.user.update({ where: { id: userId }, data: { email } });
      await db.session.deleteMany({ where: { userId } });
    }
    const updated = await db.distributorAccess.update({ where: { userId }, data: accessData });
    if (input.status === 'suspended') await db.session.deleteMany({ where: { userId } });
    res.json({ userId: updated.userId, businessName: updated.businessName, status: updated.status });
    void db.$transaction(tx => import('./http').then(({ recordAudit }) =>
      recordAudit(tx, actor.id, 'distributor.update', userId, res.locals.correlationId)));
  }));

  // ── Password reset ─────────────────────────────────────────────────────────

  router.post('/admin/users/:id/password-reset', wrap(async (req, res) => {
    const actor = await ctx.staff(req, 'staff.manage');
    const userId = userIdParam(req);
    const user = await db.user.findUnique({ where: { id: userId } });
    if (!user) throw new ApiError(404, 'NOT_FOUND', 'User not found.');
    // Revoke any pending reset tokens for this user
    await db.passwordResetToken.deleteMany({ where: { userId, usedAt: null } });
    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + RESET_TTL_MS);
    await db.passwordResetToken.create({ data: { tokenHash: hash(token), userId, expiresAt } });
    const resetUrl = `/account/auth?view=reset&token=${encodeURIComponent(token)}&email=${encodeURIComponent(user.email)}`;
    void db.$transaction(tx => import('./http').then(({ recordAudit }) =>
      recordAudit(tx, actor.id, 'user.password_reset_link', userId, res.locals.correlationId)));
    res.json({ resetUrl, expiresAt, email: user.email });
  }));

  // Public: consume reset token and set new password
  router.post('/auth-ext/reset-password', wrap(async (req, res) => {
    const { token, password } = parse(z.strictObject({
      token: z.string().min(1),
      password: z.string().min(6, 'Use at least 6 characters.'),
    }), req.body, 'INVALID_INPUT');
    const tokenHash = hash(token);
    const record = await db.passwordResetToken.findUnique({ where: { tokenHash } });
    if (!record || record.usedAt || record.expiresAt <= new Date()) {
      throw new ApiError(400, 'INVALID_TOKEN', 'This reset link is invalid or has expired. Ask an admin to send a new one.');
    }
    const { password: credentials } = await auth.$context;
    const hashed = await credentials.hash(password);
    await db.$transaction(async tx => {
      const claimed = await tx.passwordResetToken.updateMany({
        where: { tokenHash, usedAt: null, expiresAt: { gt: new Date() } }, data: { usedAt: new Date() },
      });
      if (!claimed.count) throw new ApiError(400, 'INVALID_TOKEN', 'This reset link is invalid or has expired.');
      await tx.account.updateMany({ where: { userId: record.userId, providerId: 'credential' }, data: { password: hashed } });
      await tx.session.deleteMany({ where: { userId: record.userId } });
    });
    res.json({ message: 'Password updated. Sign in with your new password.' });
  }));

  // ── Impersonation ──────────────────────────────────────────────────────────

  router.post('/admin/users/:id/impersonate', wrap(async (req, res) => {
    const actor = await ctx.staff(req, true); // admin only
    const userId = userIdParam(req);
    if (userId === actor.id) throw new ApiError(400, 'INVALID_TARGET', 'You cannot impersonate yourself.');
    const user = await db.user.findUnique({
      where: { id: userId },
      include: { customer: true, distributor: true },
    });
    if (!user) throw new ApiError(404, 'NOT_FOUND', 'User not found.');
    const token = randomBytes(32).toString('base64url');
    const tokenHash = hash(token);
    const expiresAt = new Date(Date.now() + IMPERSONATE_TTL_MS);
    await db.impersonationLog.create({ data: {
      id: randomUUID(), adminId: actor.id, targetId: userId, tokenHash, expiresAt,
    } });
    void db.$transaction(tx => import('./http').then(({ recordAudit }) =>
      recordAudit(tx, actor.id, 'impersonation.start', userId, res.locals.correlationId)));
    // Determine which portal to open
    const portal = user.customer ? 'account' : user.distributor ? 'distributor' : null;
    const portalUrl = portal ? `/${portal}?impersonate=${encodeURIComponent(token)}` : null;
    res.json({ token, expiresAt, targetName: user.name, targetEmail: user.email, portalUrl });
  }));

  router.post('/admin/impersonation/end', wrap(async (req, res) => {
    const actor = await ctx.staff(req, true);
    const { token } = parse(z.strictObject({ token: z.string().min(1) }), req.body, 'INVALID_INPUT');
    const tokenHash = hash(token);
    await db.impersonationLog.updateMany({
      where: { tokenHash, adminId: actor.id, endedAt: null }, data: { endedAt: new Date() },
    });
    res.json({ ended: true });
  }));

  // Public: validate impersonation token (called by storefront on mount)
  router.get('/impersonate/validate', wrap(async (req, res) => {
    const token = req.query.token as string | undefined;
    if (!token) throw new ApiError(400, 'MISSING_TOKEN', 'Token required.');
    const tokenHash = hash(token);
    const log = await db.impersonationLog.findUnique({ where: { tokenHash } });
    if (!log || log.endedAt || log.expiresAt <= new Date()) {
      throw new ApiError(401, 'INVALID_TOKEN', 'This impersonation session has ended or expired.');
    }
    const [admin, target] = await Promise.all([
      db.user.findUnique({ where: { id: log.adminId }, select: { name: true } }),
      db.user.findUnique({ where: { id: log.targetId }, select: { name: true, email: true } }),
    ]);
    if (!admin || !target) throw new ApiError(404, 'NOT_FOUND', 'User not found.');
    res.json({ valid: true, adminName: admin.name, targetName: target.name, targetEmail: target.email, expiresAt: log.expiresAt });
  }));
}
