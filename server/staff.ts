import { randomUUID } from 'node:crypto';
import type { Router } from 'express';
import { z } from 'zod';
import type { Database } from './db';
import { Prisma } from './generated/prisma/client';
import { ApiError, parse, recordAudit, userIdParam, wrap, type ApiContext } from './http';
import type { Identity } from './identity';
import { consumeActivationToken, issueActivationToken, tokenPattern } from './tokens';
import { distributorPasswordMax, distributorPasswordMin } from '../src/services/foundationContracts';
import { staffRoles } from '../src/services/staffPermissions';

const role = z.enum(staffRoles);

async function activeAdmins(tx: Prisma.TransactionClient) {
  // Lock every active admin row so concurrent demotions cannot both pass the last-admin check.
  const rows = await tx.$queryRaw<{ userId: string }[]>`
    SELECT "userId" FROM "StaffAccess" WHERE role = 'admin' AND status = 'active' FOR UPDATE`;
  return rows.map(r => r.userId);
}

export function staffRoutes(router: Router, db: Database, ctx: ApiContext, auth: Identity) {
  router.get('/admin/staff', wrap(async (req, res) => {
    const actor = await ctx.staff(req, 'staff.manage');
    const staff = await db.staffAccess.findMany({ include: { user: { select: { email: true, name: true, createdAt: true,
      accounts: { where: { providerId: 'credential' }, select: { id: true } },
      sessions: { orderBy: { updatedAt: 'desc' }, take: 1, select: { updatedAt: true } } } } } });
    res.json({ currentUserId: actor.id, staff: staff.map(s => ({
      id: s.userId, email: s.user.email, name: s.user.name, role: s.role, status: s.status, createdAt: s.user.createdAt,
      activated: s.user.accounts.length > 0, lastActiveAt: s.user.sessions[0]?.updatedAt ?? null,
    })).sort((a, b) => a.email.localeCompare(b.email)) });
  }));

  router.post('/admin/staff', wrap(async (req, res) => {
    const actor = await ctx.staff(req, 'staff.manage');
    const input = parse(z.strictObject({
      email: z.string().trim().toLowerCase().email().max(254),
      name: z.string().trim().min(2).max(100),
      role,
    }), req.body, 'INVALID_STAFF');
    if (input.role === 'admin' && actor.role !== 'admin') throw new ApiError(403, 'ACCESS_DENIED', 'Only a Super Administrator can grant Super Administrator access.');
    try {
      const result = await db.$transaction(async tx => {
        const existing = await tx.user.findUnique({ where: { email: input.email }, include: { staff: true, accounts: { where: { providerId: 'credential' }, select: { id: true } } } });
        if (existing?.staff) throw new ApiError(409, 'DUPLICATE', 'This person already has staff access. Change their role instead.');
        const userId = existing?.id ?? randomUUID();
        if (!existing) {
          await tx.user.create({ data: { id: userId, email: input.email, name: input.name, emailVerified: false, createdAt: new Date(), updatedAt: new Date() } });
        }
        // Existing accounts already have a password, so access is granted immediately; new people must activate.
        const activated = !!existing?.accounts.length;
        await tx.staffAccess.create({ data: { userId, role: input.role, status: activated ? 'active' : 'invited' } });
        await recordAudit(tx, actor.id, `staff.invited.${input.role}`, userId, res.locals.correlationId);
        return { id: userId, invitation: activated ? null : await issueActivationToken(tx, userId) };
      });
      res.status(201).json(result);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ApiError(409, 'DUPLICATE', 'An account for this email was created at the same time. Refresh and try again.');
      }
      throw error;
    }
  }));

  router.patch('/admin/staff/:id', wrap(async (req, res) => {
    const actor = await ctx.staff(req, 'staff.manage');
    const id = userIdParam(req);
    const input = parse(z.strictObject({ role: role.optional(), status: z.enum(['active', 'suspended']).optional() })
      .refine(v => v.role || v.status, 'Choose a role or status.'), req.body, 'INVALID_STAFF');
    await db.$transaction(async tx => {
      const admins = await activeAdmins(tx);
      const current = await tx.staffAccess.findUnique({ where: { userId: id } });
      if (!current) throw new ApiError(404, 'NOT_FOUND', 'Staff member not found.');
      if ((input.role === 'admin' || current.role === 'admin') && actor.role !== 'admin') {
        throw new ApiError(403, 'ACCESS_DENIED', 'Only a Super Administrator can change Super Administrator access.');
      }
      if (input.status === 'active' && current.status === 'invited') throw new ApiError(409, 'NOT_ACTIVATED', 'This person has not activated their invitation yet.');
      const losesAdmin = current.role === 'admin' && current.status === 'active' && ((input.role && input.role !== 'admin') || input.status === 'suspended');
      if (losesAdmin && admins.length <= 1) throw new ApiError(409, 'LAST_ADMIN', 'At least one active Super Administrator is required.');
      await tx.staffAccess.update({ where: { userId: id }, data: input });
      // Permissions are read on every request, so role changes apply immediately; suspension also ends sessions.
      if (input.status === 'suspended') await tx.session.deleteMany({ where: { userId: id } });
      await recordAudit(tx, actor.id, input.status === 'suspended' ? 'staff.suspended' : input.status === 'active' && current.status === 'suspended'
        ? 'staff.reactivated' : `staff.role.${input.role ?? current.role}`, id, res.locals.correlationId);
    });
    res.json({ ok: true });
  }));

  router.post('/admin/staff/:id/invitation', wrap(async (req, res) => {
    const actor = await ctx.staff(req, 'staff.manage');
    const id = userIdParam(req);
    const invitation = await db.$transaction(async tx => {
      const access = await tx.staffAccess.findUnique({ where: { userId: id } });
      if (!access || access.status !== 'invited') throw new ApiError(409, 'ACTIVATION_UNAVAILABLE', 'Only people who have not activated their invitation can receive a new link.');
      const invitation = await issueActivationToken(tx, id);
      await recordAudit(tx, actor.id, 'staff.invitation.reissued', id, res.locals.correlationId);
      return invitation;
    });
    res.json({ invitation });
  }));

  router.post('/staff/activate', wrap(async (req, res) => {
    const input = parse(z.strictObject({
      token: z.string().regex(tokenPattern, 'Use the complete activation link from Nature Field.'),
      password: z.string().min(distributorPasswordMin).max(distributorPasswordMax),
    }), req.body, 'INVALID_ACTIVATION');
    await consumeActivationToken(db, auth, input.token, input.password);
    res.status(204).end();
  }));
}
