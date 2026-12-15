import { createHash, randomUUID } from 'node:crypto';
import express, { type Request } from 'express';
import { fromNodeHeaders, toNodeHandler } from 'better-auth/node';
import { z } from 'zod';
import { commerceRoutes } from './commerce';
import { contactRoutes } from './contact';
import { contentRoutes } from './content';
import { engagementRoutes } from './engagement';
import { networkRoutes } from './network';
import { retailRoutes } from './retail';
import { settingsRoutes } from './settings';
import { staffRoutes } from './staff';
import { kycRoutes } from './kyc';
import { usersRoutes } from './users';
import { checkFoundationSchema, postgresVersion, type Database } from './db';
import { listDrafts, saveDraft } from './drafts';
import { ApiError, recordAudit, wrap, type ApiContext } from './http';
import { authPath, createIdentity } from './identity';
import { mediaStorageFromEnv, type MediaStorage } from './mediaStorage';
import { customerDisplayNameLimit, draftLabelLimit, foundationPath, type StaffDashboard } from '../src/services/foundationContracts';
import { permissionsFor, type Permission } from '../src/services/staffPermissions';

export function createFoundationApp(db: Database, origin: string, secret: string,
  log: (entry: object) => void = entry => console.info(JSON.stringify(entry)),
  storage: MediaStorage | null = mediaStorageFromEnv()) {
  const app = express();
  const router = express.Router();
  const auth = createIdentity(db, origin, secret);
  app.disable('x-powered-by');
  app.use(foundationPath, (req, res, next) => {
    const correlationId = randomUUID();
    res.locals.correlationId = correlationId;
    res.set({ 'X-Correlation-Id': correlationId, 'Cache-Control': 'no-store' });
    res.on('finish', () => log({ correlationId, method: req.method, status: res.statusCode }));
    if (!['GET', 'HEAD'].includes(req.method) &&
        (req.get('X-NF-Request') !== 'foundation' || (req.get('Origin') && req.get('Origin') !== origin))) {
      return next(new ApiError(403, 'REQUEST_DENIED', 'Request origin or header denied.'));
    }
    next();
  });

  // Authenticate credentials here; protected endpoints separately authorize each access context.
  const authHandler = toNodeHandler(auth);
  app.post([`${authPath}/sign-in/email`, `${authPath}/sign-out`], wrap((req, res) => authHandler(req, res)));
  router.use(['/admin/content', '/admin/products', '/admin/wholesale/tiers'], express.json({ limit: '1mb' }));
  router.use(['/support', '/admin/support', '/distributor-applications', '/admin/retail/settings',
    '/admin/settings/business-profile', '/admin/settings/sections', '/contact', '/auth-ext/reset-password',
    '/admin/enquiries', '/admin/users', '/admin/impersonation'], express.json({ limit: '32kb' }));
  router.use(express.json({ limit: '4kb' }));

  async function sessionUser(req: Request) {
    // Impersonation: admin opens the customer/distributor portal as a specific user.
    const impersonateToken = req.headers['x-impersonate-token'];
    if (typeof impersonateToken === 'string' && impersonateToken) {
      const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
      if (!session) throw new ApiError(401, 'SIGN_IN_REQUIRED', 'Sign in to continue.');
      const adminAccess = await db.staffAccess.findUnique({ where: { userId: session.user.id } });
      if (!adminAccess || adminAccess.role !== 'admin' || adminAccess.status !== 'active') {
        throw new ApiError(403, 'ACCESS_DENIED', 'Admin role required for impersonation.');
      }
      const tokenHash = createHash('sha256').update(impersonateToken).digest('hex');
      const log = await db.impersonationLog.findUnique({ where: { tokenHash } });
      if (!log || log.endedAt || log.expiresAt <= new Date() || log.adminId !== session.user.id) {
        throw new ApiError(401, 'IMPERSONATION_EXPIRED', 'This impersonation session has ended or expired.');
      }
      const target = await db.user.findUnique({ where: { id: log.targetId } });
      if (!target) throw new ApiError(404, 'USER_NOT_FOUND', 'Target account not found.');
      return target;
    }
    const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
    if (!session) throw new ApiError(401, 'SIGN_IN_REQUIRED', 'Sign in to continue.');
    return session.user;
  }

  async function staff(req: Request, need: boolean | Permission | readonly Permission[] = false) {
    const user = await sessionUser(req);
    const access = await db.staffAccess.findUnique({ where: { userId: user.id } });
    if (!access || access.status !== 'active') throw new ApiError(403, 'ACCESS_DENIED', 'Active staff permission required.');
    const granted = permissionsFor(access.role);
    const required = need === true || need === false ? [] : typeof need === 'string' ? [need] : need;
    // A list means any one of the permissions is sufficient.
    if ((need === true && access.role !== 'admin') || (required.length && !required.some(p => granted.includes(p)))) {
      throw new ApiError(403, 'ACCESS_DENIED', need === true
        ? 'Super Administrator permission is required for this change.'
        : 'Your staff role does not include permission for this action.');
    }
    return { id: user.id, email: user.email, name: user.name, role: access.role, permissions: granted, canManageDrafts: access.role === 'admin' };
  }

  async function distributor(req: Request) {
    const user = await sessionUser(req);
    const access = await db.distributorAccess.findUnique({ where: { userId: user.id } });
    if (!access || access.status !== 'active') throw new ApiError(403, 'DISTRIBUTOR_ACCESS_DENIED', 'Active distributor access is required.');
    return { id: user.id, email: user.email, businessName: access.businessName, tierId: access.tierId };
  }

  async function customer(req: Request) {
    const user = await sessionUser(req);
    const access = await db.customerAccess.findUnique({ where: { userId: user.id } });
    if (!access?.active) throw new ApiError(403, 'CUSTOMER_ACCESS_DENIED', 'Active customer access is required.');
    return { id: user.id, email: user.email, displayName: access.displayName };
  }
  const ctx: ApiContext = { staff, distributor, customer, sessionUser };

  const inactiveCustomer = () => new ApiError(403, 'CUSTOMER_ACCESS_DENIED', 'Active customer access is required.');

  router.get('/health', (_req, res) => res.json({ status: 'ok' }));
  router.get('/ready', wrap(async (_req, res) => {
    try {
      await postgresVersion(db);
      await checkFoundationSchema(db);
      res.json({ status: 'ready' });
    } catch {
      throw new ApiError(503, 'NOT_READY', 'PostgreSQL or the foundation schema is unavailable.');
    }
  }));
  router.get('/session', wrap(async (req, res) => {
    const { email, canManageDrafts } = await staff(req);
    res.json({ email, canManageDrafts });
  }));
  router.get('/customer/profile', wrap(async (req, res) => {
    const user = await sessionUser(req);
    const profile = await db.customerAccess.findUnique({
      where: { userId: user.id, active: true }, select: { displayName: true },
    });
    if (!profile) throw inactiveCustomer();
    res.json({ email: user.email, displayName: profile.displayName });
  }));
  router.put('/customer/profile', wrap(async (req, res) => {
    const user = await sessionUser(req);
    const input = z.strictObject({ displayName: z.string().trim().min(1).max(customerDisplayNameLimit) }).safeParse(req.body);
    if (!input.success) throw new ApiError(400, 'INVALID_CUSTOMER_PROFILE', 'Provide a valid display name.');
    const updated = await db.customerAccess.updateMany({ where: { userId: user.id, active: true }, data: input.data });
    if (!updated.count) throw inactiveCustomer();
    res.json({ email: user.email, displayName: input.data.displayName });
  }));
  router.get('/dashboard', wrap(async (req, res) => {
    const actor = await staff(req);
    let activity: StaffDashboard['activity'] = null;
    if (actor.canManageDrafts) {
      const [draftCount, audit] = await db.$transaction([
        db.settingDraft.count({ where: { ownerId: actor.id } }),
        db.auditEvent.aggregate({ where: { actorId: actor.id }, _count: { _all: true }, _max: { occurredAt: true } }),
      ], { isolationLevel: 'RepeatableRead' });
      activity = { draftCount, auditCount: audit._count._all, lastActivityAt: audit._max.occurredAt?.toISOString() ?? null };
    }
    res.json({ email: actor.email, activity } satisfies StaffDashboard);
  }));
  router.get('/drafts', wrap(async (req, res) => {
    const actor = await staff(req, true);
    res.json({ drafts: await listDrafts(db, actor.id) });
  }));
  router.post('/drafts', wrap(async (req, res) => {
    const actor = await staff(req, true);
    const input = z.strictObject({ label: z.string().trim().min(1).max(draftLabelLimit) }).safeParse(req.body);
    const key = z.string().regex(/^[a-zA-Z0-9_-]{16,80}$/).safeParse(req.get('Idempotency-Key'));
    if (!input.success || !key.success) throw new ApiError(400, 'INVALID_DRAFT', 'Provide a draft label and valid request key.');
    const { draft, created } = await saveDraft(db, actor.id, key.data, input.data.label, res.locals.correlationId);
    if (draft.label !== input.data.label) throw new ApiError(409, 'KEY_CONFLICT', 'Request key already used for another draft.');
    res.status(created ? 201 : 200).json({ draft });
  }));
  router.get('/audit', wrap(async (req, res) => {
    const actor = await staff(req, true);
    res.json({ events: await db.auditEvent.findMany({ where: { actorId: actor.id },
      select: { id: true, action: true, resourceId: true, correlationId: true, occurredAt: true },
      orderBy: [{ occurredAt: 'desc' }, { id: 'desc' }], take: 50 }) });
  }));
  router.get('/admin/activity', wrap(async (req, res) => {
    await staff(req, 'activity.view');
    const action = typeof req.query.action === 'string' ? req.query.action.slice(0, 40) : '';
    res.json({ events: (await db.auditEvent.findMany({ where: action ? { action: { startsWith: action } } : {},
      select: { id: true, action: true, resourceId: true, correlationId: true, occurredAt: true, actor: { select: { user: { select: { email: true } } } } },
      orderBy: [{ occurredAt: 'desc' }, { id: 'desc' }], take: 200 })).map(({ actor, ...e }) => ({ ...e, actor: actor.user.email })) });
  }));

  // Workspaces are derived from server-side grants; switching never adds privileges.
  async function workspaces(userId: string) {
    const [staffAccess, distributorAccess, customerAccess] = await Promise.all([
      db.staffAccess.findUnique({ where: { userId } }), db.distributorAccess.findUnique({ where: { userId } }),
      db.customerAccess.findUnique({ where: { userId } }),
    ]);
    return [
      ...(staffAccess?.status === 'active' ? [{ id: 'admin', label: 'Administration', role: staffAccess.role, path: '/admin', permissions: permissionsFor(staffAccess.role) }] : []),
      ...(distributorAccess?.status === 'active' ? [{ id: 'distributor', label: 'Distributor centre', role: 'distributor', path: '/distributor' }] : []),
      ...(customerAccess?.active ? [{ id: 'customer', label: 'Customer account', role: 'customer', path: '/account' }] : []),
    ];
  }
  router.get('/me/workspaces', wrap(async (req, res) => {
    const user = await sessionUser(req);
    res.json({ email: user.email, name: user.name, workspaces: await workspaces(user.id) });
  }));
  router.post('/me/workspace', wrap(async (req, res) => {
    const user = await sessionUser(req);
    const input = z.strictObject({ workspace: z.enum(['admin', 'distributor', 'customer']) }).safeParse(req.body);
    if (!input.success) throw new ApiError(400, 'INVALID_WORKSPACE', 'Choose a workspace.');
    const target = (await workspaces(user.id)).find(w => w.id === input.data.workspace);
    if (!target) throw new ApiError(403, 'ACCESS_DENIED', 'You do not have access to that workspace.');
    const staffAccess = await db.staffAccess.findUnique({ where: { userId: user.id } });
    if (staffAccess) await db.$transaction(tx => recordAudit(tx, user.id, `workspace.switch.${target.id}`, user.id, res.locals.correlationId));
    res.json({ workspace: target });
  }));

  contactRoutes(router, db, ctx);
  usersRoutes(router, db, ctx, auth);
  contentRoutes(router, db, ctx, storage);
  commerceRoutes(router, db, ctx, auth);
  retailRoutes(router, db, ctx, auth);
  settingsRoutes(router, db, ctx);
  staffRoutes(router, db, ctx, auth);
  kycRoutes(router, db, ctx, storage);
  networkRoutes(router, db, ctx, auth);
  engagementRoutes(router, db, ctx, auth);
  router.use((_req, _res, next) => next(new ApiError(404, 'NOT_FOUND', 'Endpoint not found.')));
  app.use(foundationPath, router);
  const errorHandler: express.ErrorRequestHandler = (error, _req, res, _next) => {
    const issue = error instanceof ApiError ? error
      : error?.type === 'entity.parse.failed' ? new ApiError(400, 'INVALID_JSON', 'Invalid JSON.')
      : error?.type === 'entity.too.large' ? new ApiError(413, 'PAYLOAD_LIMIT', 'Request is too large.')
      : new ApiError(500, 'INTERNAL_ERROR', 'Operation failed.');
    if (issue.status >= 500) log({ correlationId: res.locals.correlationId, error: issue.code });
    res.status(issue.status).json({ code: issue.code, message: issue.message, correlationId: res.locals.correlationId });
  };
  app.use(errorHandler);
  return app;
}
