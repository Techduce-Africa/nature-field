import type { Router } from 'express';
import { z } from 'zod';
import type { Database } from './db';
import type { Prisma } from './generated/prisma/client';
import { ApiError, parse, recordAudit, wrap, type ApiContext } from './http';
import { integrationStatus, isSettingKey, kycProviders, paymentGateways, readSetting, settingSections, type SettingKey } from './platformSettings';

const link = z.string().trim().max(500).pipe(z.union([z.literal(''), z.httpUrl()]));
const businessProfileInput = z.strictObject({
  businessName: z.string().trim().max(150),
  registeredName: z.string().trim().max(150),
  registrationNumber: z.string().trim().max(60),
  contactEmail: z.string().trim().max(254).pipe(z.union([z.literal(''), z.email()])),
  contactPhone: z.string().trim().max(60),
  address: z.string().trim().max(500),
  website: link,
  instagram: link,
  facebook: link,
  version: z.number().int().min(1).max(2_147_483_646),
});

export function settingsRoutes(router: Router, db: Database, ctx: ApiContext) {
  router.get('/admin/settings/sections', wrap(async (req, res) => {
    const actor = await ctx.staff(req);
    const keys = (Object.keys(settingSections) as SettingKey[]).filter(k => actor.permissions.includes(settingSections[k].permission));
    if (!keys.length) throw new ApiError(403, 'ACCESS_DENIED', 'Your staff role does not include settings access.');
    const sections = Object.fromEntries(await Promise.all(keys.map(async k => [k, await readSetting(db, k)] as const)));
    res.json({ sections, integrations: integrationStatus(), kycProviders, paymentGateways });
  }));

  router.put('/admin/settings/sections/:key', wrap(async (req, res) => {
    const k = req.params.key ?? '';
    if (!isSettingKey(k)) throw new ApiError(404, 'NOT_FOUND', 'Settings section not found.');
    const actor = await ctx.staff(req, settingSections[k].permission);
    const { value, version } = parse(z.strictObject({ value: z.unknown(), version: z.number().int().min(0).max(2_147_483_646) }), req.body, 'INVALID_SETTINGS');
    const next = parse(settingSections[k].schema as z.ZodType, value, 'INVALID_SETTINGS') as Prisma.InputJsonValue;
    const saved = await db.$transaction(async tx => {
      // Version 0 means the section has never been saved; the unique key makes concurrent first saves conflict.
      const row = version === 0
        ? await tx.platformSetting.create({ data: { key: k, value: next, version: 1, updatedById: actor.id } }).catch(() => null)
        : (await tx.platformSetting.updateManyAndReturn({ where: { key: k, version }, data: { value: next, version: { increment: 1 }, updatedById: actor.id } }))[0] ?? null;
      if (!row) throw new ApiError(409, 'SETTINGS_CHANGED', 'Another administrator updated these settings. Reload before saving.');
      await recordAudit(tx, actor.id, `settings.${k}.updated`, k, res.locals.correlationId);
      return row;
    });
    res.json({ section: { value: saved.value, version: saved.version, updatedAt: saved.updatedAt } });
  }));
  router.get('/admin/settings/business-profile', wrap(async (req, res) => {
    await ctx.staff(req, 'settings.business');
    res.json({ profile: await db.businessProfile.findUniqueOrThrow({ where: { id: 1 } }) });
  }));

  router.put('/admin/settings/business-profile', wrap(async (req, res) => {
    const actor = await ctx.staff(req, 'settings.business');
    const { version, ...data } = parse(businessProfileInput, req.body, 'INVALID_BUSINESS_PROFILE');
    const profile = await db.$transaction(async tx => {
      const updated = await tx.businessProfile.updateManyAndReturn({
        where: { id: 1, version },
        data: { ...data, version: { increment: 1 } },
      });
      if (!updated.length) throw new ApiError(409, 'SETTINGS_CHANGED', 'Another administrator updated this profile. Reload the latest settings before saving.');
      await recordAudit(tx, actor.id, 'settings.business-profile.updated', 'business-profile', res.locals.correlationId);
      return updated[0];
    });
    res.json({ profile });
  }));
}
