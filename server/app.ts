import { randomUUID } from 'node:crypto';
import express, { type Request, type RequestHandler } from 'express';
import { fromNodeHeaders, toNodeHandler } from 'better-auth/node';
import { z } from 'zod';
import { checkFoundationSchema, postgresVersion, type Database } from './db';
import { listDrafts, saveDraft } from './drafts';
import { authPath, createIdentity } from './identity';
import { customerDisplayNameLimit, draftLabelLimit, foundationPath, type StaffDashboard } from '../src/services/foundationContracts';

class ApiError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) { super(message); }
}

const wrap = (handler: RequestHandler): RequestHandler => (req, res, next) =>
  Promise.resolve().then(() => handler(req, res, next)).catch(next);

export function createFoundationApp(db: Database, origin: string, secret: string,
  log: (entry: object) => void = entry => console.info(JSON.stringify(entry))) {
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
  router.use(express.json({ limit: '4kb' }));

  async function sessionUser(req: Request) {
    const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
    if (!session) throw new ApiError(401, 'SIGN_IN_REQUIRED', 'Sign in to continue.');
    return session.user;
  }

  async function staff(req: Request, manage = false) {
    const user = await sessionUser(req);
    const access = await db.staffAccess.findUnique({ where: { userId: user.id } });
    if (!access || access.status !== 'active' || (manage && access.role !== 'admin')) {
      throw new ApiError(403, 'ACCESS_DENIED', 'Active staff permission required.');
    }
    return { id: user.id, email: user.email, canManageDrafts: access.role === 'admin' };
  }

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
