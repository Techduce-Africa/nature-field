import { createHash } from 'node:crypto';
import express, { type Router } from 'express';
import { z } from 'zod';
import type { Database } from './db';
import type { Prisma } from './generated/prisma/client';
import { ApiError, idParam, parse, recordAudit, wrap, type ApiContext } from './http';
import { inspectFile, type MediaStorage } from './mediaStorage';
import { readSetting, type SettingValue } from './platformSettings';

type Client = Database | Prisma.TransactionClient;
type KycConfig = SettingValue<'kyc'>;
export type KycScope = 'identity' | 'business' | 'authority';
const scopes: readonly KycScope[] = ['identity', 'business', 'authority'];
const statusField = { identity: 'identityStatus', business: 'businessStatus', authority: 'authorityStatus' } as const;

export const referencePattern = /^APP-[A-Za-z0-9_-]{24}$/;
const kycMaxBytes = 10 * 1024 * 1024;
const kycMaxDocuments = 20;
const kycMimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']);
// Applicants may still upload or correct documents in these states.
const editableStatuses = ['submitted', 'correction_requested'] as const;

export function publicKycConfig(kyc: KycConfig) {
  return {
    enabled: kyc.enabled,
    categories: kyc.categories.filter(c => c.active).map(({ active: _a, ...c }) => c),
  };
}

export function categoryFor(kyc: KycConfig, key: string) {
  return kyc.categories.find(c => c.active && c.key === key) ?? null;
}

/** Initial check statuses for a new application, from the category's configured checks. */
export function initialChecks(kyc: KycConfig, category: KycConfig['categories'][number] | null) {
  const on = (scope: KycScope) => kyc.enabled && !!category?.[scope] ? 'pending' as const : 'not_required' as const;
  return { identityStatus: on('identity'), businessStatus: on('business'), authorityStatus: on('authority') };
}

/** Checks that still block approval. Applications created before KYC existed are all not_required. */
export function outstandingChecks(a: { identityStatus: string; businessStatus: string; authorityStatus: string }) {
  return scopes.filter(s => !['not_required', 'verified'].includes(a[statusField[s]]));
}

async function categoryOf(client: Client, key: string) {
  const kyc = (await readSetting(client, 'kyc')).value;
  return kyc.categories.find(c => c.key === key) ?? null;
}

const documentView = { id: true, requirement: true, fileName: true, mimeType: true, sizeBytes: true, status: true, reviewNote: true, createdAt: true } satisfies Prisma.KycDocumentSelect;

export async function applicantKycView(client: Client, applicationId: string) {
  const a = await client.distributorApplication.findUniqueOrThrow({
    where: { id: applicationId },
    select: {
      category: true, applicantType: true, reviewNote: true, status: true, identityStatus: true, businessStatus: true, authorityStatus: true,
      documents: { select: documentView, orderBy: { createdAt: 'asc' } },
    },
  });
  const category = a.category ? await categoryOf(client, a.category) : null;
  return {
    category: category ? { key: category.key, label: category.label, documents: category.documents } : null,
    checks: { identity: a.identityStatus, business: a.businessStatus, authority: a.authorityStatus },
    documents: a.documents,
    // Review notes are only shared with the applicant when they need to act on them.
    correctionNote: a.status === 'correction_requested' || a.status === 'rejected' ? a.reviewNote : '',
  };
}

export function kycRoutes(router: Router, db: Database, ctx: ApiContext, storage: MediaStorage | null) {
  const requireStorage = () => {
    if (!storage) throw new ApiError(503, 'STORAGE_NOT_CONFIGURED', 'Document storage is not configured. Contact Nature Field to complete your application.');
    return storage;
  };
  const raw = express.raw({ type: () => true, limit: kycMaxBytes });
  const header = (req: express.Request, name: string) => {
    try { return decodeURIComponent(req.get(name) ?? '').trim(); } catch { return ''; }
  };

  async function applicantApplication(reference: string, email: string) {
    if (!referencePattern.test(reference) || !z.string().email().max(254).safeParse(email).success) {
      throw new ApiError(400, 'INVALID_APPLICATION_LOOKUP', 'Enter the application reference and email exactly as submitted.');
    }
    const a = await db.distributorApplication.findUnique({ where: { reference, email: email.toLowerCase() } });
    if (!a) throw new ApiError(404, 'NOT_FOUND', 'No application matches those details.');
    return a;
  }

  router.get('/distributor-applications/requirements', wrap(async (_req, res) => {
    res.set('Cache-Control', 'no-store').json(publicKycConfig((await readSetting(db, 'kyc')).value));
  }));

  router.post('/distributor-applications/documents', raw, wrap(async (req, res) => {
    const a = await applicantApplication(header(req, 'X-Application-Reference'), header(req, 'X-Application-Email'));
    if (!(editableStatuses as readonly string[]).includes(a.status)) {
      throw new ApiError(409, 'APPLICATION_LOCKED', 'Documents can only be added while the application is awaiting review or needs corrections.');
    }
    const category = a.category ? await categoryOf(db, a.category) : null;
    const requirement = category?.documents.find(d => d.key === header(req, 'X-Requirement'));
    if (!category || !requirement) throw new ApiError(400, 'INVALID_REQUIREMENT', 'Choose which required document this file is for.');
    const name = header(req, 'X-File-Name').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').slice(-200);
    if (!name) throw new ApiError(400, 'INVALID_FILE', 'The file name is missing.');
    const bytes = Buffer.isBuffer(req.body) ? new Uint8Array(req.body) : new Uint8Array();
    const check = inspectFile(name, bytes);
    if (!check.ok) throw new ApiError(415, 'UNSUPPORTED_FILE', check.message);
    if (!kycMimeTypes.has(check.rule.mime)) throw new ApiError(415, 'UNSUPPORTED_FILE', 'Upload a clear photo (JPG, PNG, WebP) or a PDF.');
    if (bytes.length > kycMaxBytes) throw new ApiError(413, 'FILE_TOO_LARGE', 'Documents must be 10 MB or smaller.');

    const key = await requireStorage().put(bytes, check.rule.mime);
    try {
      const { document, replaced } = await db.$transaction(async tx => {
        // Lock the application so concurrent uploads cannot exceed the limit or race a review decision.
        const [locked] = await tx.$queryRaw<{ status: string }[]>`SELECT status::text FROM "DistributorApplication" WHERE id = ${a.id} FOR UPDATE`;
        if (!locked || !(editableStatuses as readonly string[]).includes(locked.status)) {
          throw new ApiError(409, 'APPLICATION_LOCKED', 'This application is being reviewed. Documents can no longer be changed.');
        }
        const previous = await tx.kycDocument.findMany({ where: { applicationId: a.id, requirement: requirement.key, status: { not: 'accepted' } }, select: { id: true, storageKey: true } });
        if (await tx.kycDocument.count({ where: { applicationId: a.id, requirement: requirement.key, status: 'accepted' } })) {
          throw new ApiError(409, 'DOCUMENT_ACCEPTED', `${requirement.label} has already been accepted.`);
        }
        await tx.kycDocument.deleteMany({ where: { id: { in: previous.map(p => p.id) } } });
        if (await tx.kycDocument.count({ where: { applicationId: a.id } }) >= kycMaxDocuments) {
          throw new ApiError(409, 'TOO_MANY_DOCUMENTS', 'This application already has the maximum number of documents.');
        }
        const document = await tx.kycDocument.create({
          data: { applicationId: a.id, requirement: requirement.key, fileName: name, mimeType: check.rule.mime, sizeBytes: bytes.length,
            checksum: createHash('sha256').update(bytes).digest('hex'), storageKey: key },
          select: documentView,
        });
        await tx.kycReviewEvent.create({ data: { applicationId: a.id, action: 'document_uploaded', scope: requirement.scope, note: requirement.label } });
        return { document, replaced: previous.map(p => p.storageKey) };
      });
      await Promise.all(replaced.map(k => storage?.remove(k).catch(() => undefined)));
      res.status(201).json({ document });
    } catch (error) {
      await storage?.remove(key).catch(() => undefined);
      throw error;
    }
  }));

  router.post('/distributor-applications/resubmit', wrap(async (req, res) => {
    const { reference, email } = parse(z.strictObject({ reference: z.string().trim(), email: z.string().trim().toLowerCase().max(254) }), req.body, 'INVALID_APPLICATION_LOOKUP');
    const a = await applicantApplication(reference, email);
    await db.$transaction(async tx => {
      const claimed = await tx.distributorApplication.updateMany({ where: { id: a.id, status: 'correction_requested' }, data: {
        status: 'submitted',
        ...Object.fromEntries(scopes.filter(s => a[statusField[s]] === 'correction_requested').map(s => [statusField[s], 'pending'])),
      } });
      if (!claimed.count) throw new ApiError(409, 'NOT_AWAITING_CORRECTION', 'This application is not waiting for corrections.');
      await tx.kycReviewEvent.create({ data: { applicationId: a.id, action: 'resubmitted', scope: 'application' } });
    });
    res.json({ application: { reference: a.reference, status: 'submitted', createdAt: a.createdAt }, kyc: await applicantKycView(db, a.id) });
  }));

  // ---------- Staff review ----------
  router.get('/admin/distributor-applications/:id/kyc', wrap(async (req, res) => {
    await ctx.staff(req, ['kyc.review', 'distributors.manage']);
    const id = idParam(req);
    const a = await db.distributorApplication.findUnique({
      where: { id },
      include: {
        documents: { select: documentView, orderBy: { createdAt: 'asc' } },
        reviews: { orderBy: { createdAt: 'desc' }, take: 100 },
      },
    });
    if (!a) throw new ApiError(404, 'NOT_FOUND', 'Application not found.');
    const actors = await db.user.findMany({ where: { id: { in: a.reviews.flatMap(r => r.actorId ? [r.actorId] : []) } }, select: { id: true, name: true } });
    const names = new Map(actors.map(u => [u.id, u.name]));
    const category = a.category ? await categoryOf(db, a.category) : null;
    res.set('Cache-Control', 'private, no-store').json({
      category,
      checks: { identity: a.identityStatus, business: a.businessStatus, authority: a.authorityStatus },
      outstanding: outstandingChecks(a),
      documents: a.documents,
      history: a.reviews.map(r => ({ id: r.id, action: r.action, scope: r.scope, note: r.note, createdAt: r.createdAt, actor: r.actorId ? names.get(r.actorId) ?? 'Staff member' : 'Applicant' })),
      storage: storage?.driver ?? null,
    });
  }));

  router.get('/admin/kyc-documents/:id/file', wrap(async (req, res) => {
    // Identity documents are restricted to KYC reviewers; distributor managers see check outcomes only.
    const actor = await ctx.staff(req, 'kyc.review');
    const doc = await db.kycDocument.findUnique({ where: { id: idParam(req) } });
    if (!doc) throw new ApiError(404, 'NOT_FOUND', 'Document not found.');
    const bytes = await requireStorage().read(doc.storageKey);
    await db.$transaction(tx => recordAudit(tx, actor.id, 'kyc.document.viewed', doc.id, res.locals.correlationId));
    res.set({
      'Content-Type': doc.mimeType, 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; sandbox",
      'Content-Disposition': `${req.query.download === '1' ? 'attachment' : 'inline'}; filename*=UTF-8''${encodeURIComponent(doc.fileName)}`,
      'Cache-Control': 'private, no-store',
    });
    res.send(Buffer.from(bytes));
  }));

  router.post('/admin/kyc-documents/:id/review', wrap(async (req, res) => {
    const actor = await ctx.staff(req, 'kyc.review');
    const id = idParam(req);
    const input = parse(z.discriminatedUnion('status', [
      z.strictObject({ status: z.literal('accepted'), note: z.string().trim().max(500) }),
      z.strictObject({ status: z.literal('rejected'), note: z.string().trim().min(1, 'Tell the applicant why this document was rejected.').max(500) }),
    ]), req.body, 'INVALID_DOCUMENT_REVIEW');
    const document = await db.$transaction(async tx => {
      const doc = await tx.kycDocument.findUnique({ where: { id }, include: { application: { select: { status: true, category: true } } } });
      if (!doc) throw new ApiError(404, 'NOT_FOUND', 'Document not found.');
      if (['approved', 'rejected'].includes(doc.application.status)) throw new ApiError(409, 'APPLICATION_CLOSED', 'This application has already been decided.');
      const updated = await tx.kycDocument.update({ where: { id }, data: { status: input.status, reviewNote: input.note }, select: documentView });
      const scope = (await categoryOf(tx, doc.application.category))?.documents.find(d => d.key === doc.requirement)?.scope ?? 'identity';
      await tx.kycReviewEvent.create({ data: { applicationId: doc.applicationId, actorId: actor.id, action: `document_${input.status}`, scope, note: input.note } });
      await recordAudit(tx, actor.id, `kyc.document.${input.status}`, id, res.locals.correlationId);
      return updated;
    });
    res.json({ document });
  }));

  router.post('/admin/distributor-applications/:id/checks', wrap(async (req, res) => {
    const actor = await ctx.staff(req, 'kyc.review');
    const id = idParam(req);
    const input = parse(z.strictObject({
      scope: z.enum(scopes),
      status: z.enum(['pending', 'verified', 'correction_requested', 'rejected']),
      note: z.string().trim().max(500),
    }).refine(v => v.status === 'pending' || v.status === 'verified' || v.note.length > 0, { message: 'Explain what the applicant needs to correct or why the check failed.', path: ['note'] }),
    req.body, 'INVALID_KYC_CHECK');
    const checks = await db.$transaction(async tx => {
      const a = await tx.distributorApplication.findUnique({ where: { id }, include: { documents: true } });
      if (!a) throw new ApiError(404, 'NOT_FOUND', 'Application not found.');
      if (['approved', 'rejected'].includes(a.status)) throw new ApiError(409, 'APPLICATION_CLOSED', 'This application has already been decided.');
      if (a[statusField[input.scope]] === 'not_required') throw new ApiError(400, 'CHECK_NOT_REQUIRED', `The ${input.scope} check does not apply to this applicant.`);
      if (input.status === 'verified') {
        const category = a.category ? await categoryOf(tx, a.category) : null;
        const missing = (category?.documents ?? []).filter(d => d.scope === input.scope && d.required
          && !a.documents.some(doc => doc.requirement === d.key && doc.status === 'accepted'));
        if (missing.length) throw new ApiError(409, 'DOCUMENTS_NOT_ACCEPTED', `Accept the required documents first: ${missing.map(d => d.label).join(', ')}.`);
      }
      const updated = await tx.distributorApplication.update({
        where: { id }, data: { [statusField[input.scope]]: input.status },
        select: { identityStatus: true, businessStatus: true, authorityStatus: true },
      });
      await tx.kycReviewEvent.create({ data: { applicationId: id, actorId: actor.id, action: `check_${input.status}`, scope: input.scope, note: input.note } });
      await recordAudit(tx, actor.id, `kyc.${input.scope}.${input.status}`, id, res.locals.correlationId);
      return updated;
    });
    res.json({ checks: { identity: checks.identityStatus, business: checks.businessStatus, authority: checks.authorityStatus }, outstanding: outstandingChecks(checks) });
  }));

  router.post('/admin/distributor-applications/:id/stage', wrap(async (req, res) => {
    const actor = await ctx.staff(req, 'kyc.review');
    const id = idParam(req);
    const input = parse(z.discriminatedUnion('status', [
      z.strictObject({ status: z.literal('under_review'), note: z.string().trim().max(500) }),
      z.strictObject({ status: z.literal('correction_requested'), note: z.string().trim().min(1, 'Tell the applicant what to correct.').max(500) }),
    ]), req.body, 'INVALID_APPLICATION_STAGE');
    await db.$transaction(async tx => {
      const from = input.status === 'under_review' ? ['submitted'] as const : ['submitted', 'under_review'] as const;
      const claimed = await tx.distributorApplication.updateMany({
        where: { id, status: { in: [...from] } },
        data: { status: input.status, ...(input.status === 'correction_requested' ? { reviewNote: input.note } : {}) },
      });
      if (!claimed.count) throw new ApiError(409, 'INVALID_STAGE', input.status === 'under_review'
        ? 'Only newly submitted applications can be moved into review.' : 'Corrections can only be requested while the application is open.');
      await tx.kycReviewEvent.create({ data: { applicationId: id, actorId: actor.id, action: input.status, scope: 'application', note: input.note } });
      await recordAudit(tx, actor.id, `distributor.application.${input.status}`, id, res.locals.correlationId);
    });
    res.json({ status: input.status });
  }));
}
