import { randomBytes, randomUUID } from 'node:crypto';
import type { Router } from 'express';
import { z } from 'zod';
import type { Database } from './db';
import { Prisma } from './generated/prisma/client';
import { ApiError, idParam, parse, recordAudit, wrap, type ApiContext } from './http';
import type { Identity } from './identity';
import { consumeActivationToken, issueActivationToken, tokenPattern } from './tokens';
import { distributorPasswordMin, distributorPasswordMax } from '../src/services/foundationContracts';

const referencePattern = /^APP-[A-Za-z0-9_-]{24}$/;
const applicationInput = z.strictObject({
  businessName: z.string().trim().min(2).max(120),
  contactName: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email().max(254),
  phone: z.string().trim().min(7).max(30).regex(/^[+\d ()-]+$/),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  businessType: z.string().trim().max(60),
  message: z.string().trim().max(1500),
  referralCode: z.string().trim().max(20),
  consent: z.literal(true, { error: 'Agree to let Nature Field review your application.' }),
});

const publicApplication = { reference: true, status: true, createdAt: true } satisfies Prisma.DistributorApplicationSelect;

export function networkRoutes(router: Router, db: Database, ctx: ApiContext, auth: Identity) {
  router.post('/distributor-applications', wrap(async (req, res) => {
    const { consent: _consent, ...input } = parse(applicationInput, req.body, 'INVALID_APPLICATION');
    const application = await db.distributorApplication.create({
      data: { ...input, reference: `APP-${randomBytes(18).toString('base64url')}` },
      select: publicApplication,
    });
    res.status(201).json({ application });
  }));

  router.post('/distributor-applications/status', wrap(async (req, res) => {
    const { reference, email } = parse(z.strictObject({
      reference: z.string().trim().regex(referencePattern, 'Enter the application reference as issued.'),
      email: z.string().trim().toLowerCase().email().max(254),
    }), req.body, 'INVALID_APPLICATION_LOOKUP');
    const application = await db.distributorApplication.findUnique({ where: { reference, email }, select: publicApplication });
    if (!application) throw new ApiError(404, 'NOT_FOUND', 'No application matches those details.');
    res.json({ application });
  }));

  router.get('/admin/distributor-applications', wrap(async (req, res) => {
    await ctx.staff(req, true);
    const { status, q } = parse(z.strictObject({
      status: z.enum(['submitted', 'approved', 'rejected']).optional(),
      q: z.string().trim().max(100).optional(),
    }), req.query, 'INVALID_APPLICATION_FILTER');
    const applications = await db.distributorApplication.findMany({
      where: { status, ...(q ? { OR: [
        { businessName: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
        { reference: { equals: q } },
      ] } : {}) },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: 100,
    });
    const tiers = await db.wholesaleTier.findMany({ where: { active: true }, select: { id: true, name: true }, orderBy: { name: 'asc' } });
    const activated = new Set((await db.account.findMany({
      where: { providerId: 'credential', userId: { in: applications.flatMap(a => a.distributorUserId ? [a.distributorUserId] : []) } },
      select: { userId: true },
    })).map(a => a.userId));
    res.json({ applications: applications.map(a => ({ ...a, activated: !!a.distributorUserId && activated.has(a.distributorUserId) })), tiers });
  }));

  router.post('/admin/distributor-applications/:id/review', wrap(async (req, res) => {
    const actor = await ctx.staff(req, true);
    const id = idParam(req);
    const note = z.string().trim().max(500);
    const input = parse(z.discriminatedUnion('decision', [
      z.strictObject({ decision: z.literal('approved'), tierId: z.string().uuid().nullable(), note }),
      z.strictObject({ decision: z.literal('rejected'), note: note.min(1, 'Enter a reason for rejection.') }),
    ]), req.body, 'INVALID_APPLICATION_REVIEW');
    try {
      const invitation = await db.$transaction(async tx => {
        const application = await tx.distributorApplication.findUnique({ where: { id } });
        if (!application) throw new ApiError(404, 'NOT_FOUND', 'Application not found.');
        const claimed = await tx.distributorApplication.updateMany({
          where: { id, status: 'submitted' },
          data: { status: input.decision, reviewNote: input.note, reviewedById: actor.id, reviewedAt: new Date() },
        });
        if (!claimed.count) throw new ApiError(409, 'ALREADY_REVIEWED', 'This application has already been reviewed.');
        await recordAudit(tx, actor.id, `distributor.application.${input.decision}`, id, res.locals.correlationId);
        if (input.decision === 'rejected') return null;
        if (input.tierId && !await tx.wholesaleTier.count({ where: { id: input.tierId, active: true } })) {
          throw new ApiError(400, 'INVALID_TIER', 'Choose an active wholesale tier or leave it unassigned.');
        }
        if (await tx.user.findUnique({ where: { email: application.email }, select: { id: true } })) {
          throw new ApiError(409, 'ACCOUNT_EXISTS', 'This email already has an account. Verify ownership before granting access through the distributor directory.');
        }
        const referrer = application.referralCode ? await tx.distributorAccess.findUnique({
          where: { referralCode: application.referralCode, status: 'active' }, select: { userId: true },
        }) : null;
        const userId = randomUUID();
        await tx.user.create({ data: {
          id: userId, email: application.email, name: application.contactName, emailVerified: false,
          createdAt: new Date(), updatedAt: new Date(),
          distributor: { create: {
            businessName: application.businessName, phone: application.phone, city: application.city,
            state: application.state, tierId: input.tierId, referredById: referrer?.userId,
          } },
        } });
        await tx.distributorApplication.update({ where: { id }, data: { distributorUserId: userId } });
        return issueActivationToken(tx, userId);
      });
      res.json({ invitation });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ApiError(409, 'ACCOUNT_EXISTS', 'An account for this email was created while the application was being reviewed.');
      }
      throw error;
    }
  }));

  router.post('/admin/distributor-applications/:id/invitation', wrap(async (req, res) => {
    const actor = await ctx.staff(req, true);
    const id = idParam(req);
    const invitation = await db.$transaction(async tx => {
      const application = await tx.distributorApplication.findUnique({ where: { id } });
      if (!application || application.status !== 'approved' || !application.distributorUserId) {
        throw new ApiError(404, 'NOT_FOUND', 'Approved application not found.');
      }
      const invitation = await issueActivationToken(tx, application.distributorUserId);
      await recordAudit(tx, actor.id, 'distributor.application.invited', id, res.locals.correlationId);
      return invitation;
    });
    res.json({ invitation });
  }));

  router.post('/distributor-applications/activate', wrap(async (req, res) => {
    const input = parse(z.strictObject({
      token: z.string().regex(tokenPattern, 'Use the complete activation link from Nature Field.'),
      password: z.string().min(distributorPasswordMin).max(distributorPasswordMax),
    }), req.body, 'INVALID_ACTIVATION');
    await consumeActivationToken(db, auth, input.token, input.password);
    res.status(204).end();
  }));
}