import { z } from 'zod';
import type { Database } from './db';
import type { Prisma } from './generated/prisma/client';
import { MAX_STORED_INTEGER } from './wholesaleRules';
import type { Permission } from '../src/services/staffPermissions';

type Client = Database | Prisma.TransactionClient;
const key = z.string().trim().min(2).max(40).regex(/^[a-z0-9_]+$/, 'Use lowercase letters, numbers and underscores.');
const label = (max: number) => z.string().trim().min(2).max(max);
const money = z.number().int().min(0).max(MAX_STORED_INTEGER);

export const kycDocumentSchema = z.strictObject({
  key, label: label(100), scope: z.enum(['identity', 'business', 'authority']), required: z.boolean(), hint: z.string().trim().max(200),
});
const kycCategorySchema = z.strictObject({
  key, label: label(80), description: z.string().trim().max(300), applicantType: z.enum(['individual', 'business']),
  identity: z.boolean(), business: z.boolean(), authority: z.boolean(), active: z.boolean(),
  documents: z.array(kycDocumentSchema).max(12),
}).superRefine((c, issue) => {
  if (new Set(c.documents.map(d => d.key)).size !== c.documents.length) issue.addIssue({ code: 'custom', message: `${c.label}: each document needs a unique key.` });
  for (const d of c.documents) if (!c[d.scope]) issue.addIssue({ code: 'custom', message: `${c.label}: "${d.label}" belongs to a ${d.scope} check that is switched off.` });
});

// Automated verification adapters are architected but none is connected, so these options are validated as unavailable.
export const kycProviders = ['none', 'smile_id', 'dojah', 'youverify', 'prembly'] as const;
const kycSchema = z.strictObject({
  enabled: z.boolean(),
  mode: z.enum(['manual', 'automated', 'hybrid']),
  automatedEnabled: z.boolean(),
  provider: z.enum(kycProviders),
  fallbackToManual: z.boolean(),
  manualReviewEnabled: z.boolean(),
  autoApprove: z.boolean(),
  categories: z.array(kycCategorySchema).min(1).max(12),
}).superRefine((k, issue) => {
  if (k.automatedEnabled || k.mode !== 'manual') issue.addIssue({ code: 'custom', path: ['mode'], message: 'No automated verification provider is connected. Keep manual mode until a provider is contracted and integrated.' });
  if (k.autoApprove) issue.addIssue({ code: 'custom', path: ['autoApprove'], message: 'Automatic approval needs a connected verification provider.' });
  if (k.enabled && !k.manualReviewEnabled) issue.addIssue({ code: 'custom', path: ['manualReviewEnabled'], message: 'Manual review must stay on while KYC is enabled and no provider is connected.' });
  if (new Set(k.categories.map(c => c.key)).size !== k.categories.length) issue.addIssue({ code: 'custom', path: ['categories'], message: 'Each category needs a unique key.' });
  if (!k.categories.some(c => c.active)) issue.addIssue({ code: 'custom', path: ['categories'], message: 'Keep at least one category active.' });
});

const deliverySchema = z.strictObject({
  zones: z.array(z.strictObject({
    key, name: label(80), states: z.array(z.string().trim().min(2).max(80)).min(1).max(40),
    feeMinor: money.nullable(), etaText: z.string().trim().max(60), active: z.boolean(),
  })).max(40),
}).superRefine((d, issue) => {
  const seen = new Map<string, string>();
  for (const zone of d.zones.filter(z => z.active)) for (const state of zone.states) {
    const k = state.toLowerCase();
    if (seen.has(k)) issue.addIssue({ code: 'custom', message: `${state} is in both ${seen.get(k)} and ${zone.name}.` });
    seen.set(k, zone.name);
  }
});

const taxSchema = z.strictObject({
  enabled: z.boolean(), label: label(30), rateBasisPoints: z.number().int().min(0).max(5000).nullable(),
  pricesIncludeTax: z.boolean(), registrationNumber: z.string().trim().max(60),
}).superRefine((t, issue) => {
  if (t.enabled && t.rateBasisPoints === null) issue.addIssue({ code: 'custom', path: ['rateBasisPoints'], message: 'Enter the approved tax rate before enabling tax.' });
  if (t.enabled && !t.pricesIncludeTax) issue.addIssue({ code: 'custom', path: ['pricesIncludeTax'], message: 'Tax added on top of prices is not supported at checkout yet. Use tax-inclusive prices.' });
});

export const paymentGateways = ['none', 'paystack', 'flutterwave'] as const;
const paymentsSchema = z.strictObject({ gateway: z.enum(paymentGateways), mode: z.enum(['test', 'live']) });

export const settingSections = {
  kyc: {
    schema: kycSchema, permission: 'kyc.configure' as Permission,
    defaults: {
      enabled: true, mode: 'manual', automatedEnabled: false, provider: 'none', fallbackToManual: true, manualReviewEnabled: true, autoApprove: false,
      categories: [
        { key: 'individual_reseller', label: 'Individual reseller', description: 'A person reselling Nature Field products without a registered business.',
          applicantType: 'individual', identity: true, business: false, authority: false, active: true,
          documents: [{ key: 'government_id', label: 'Government-issued photo ID', scope: 'identity', required: true, hint: 'NIN slip, international passport, driver’s licence or voter’s card.' }] },
        { key: 'registered_business', label: 'Registered business', description: 'A company or business name registered with the CAC.',
          applicantType: 'business', identity: true, business: true, authority: true, active: true,
          documents: [
            { key: 'government_id', label: 'Government-issued photo ID of the applicant', scope: 'identity', required: true, hint: 'The person submitting this application.' },
            { key: 'cac_certificate', label: 'CAC certificate', scope: 'business', required: true, hint: 'Certificate of incorporation or business name registration.' },
            { key: 'authority_letter', label: 'Letter of authority', scope: 'authority', required: false, hint: 'Needed if you are not a director or owner named on the CAC documents.' },
          ] },
        { key: 'salon_professional', label: 'Salon or beauty professional', description: 'A salon, stylist or beauty business, registered or not.',
          applicantType: 'business', identity: true, business: true, authority: false, active: true,
          documents: [
            { key: 'government_id', label: 'Government-issued photo ID', scope: 'identity', required: true, hint: 'The owner or manager submitting this application.' },
            { key: 'business_evidence', label: 'Business evidence', scope: 'business', required: false, hint: 'CAC certificate if registered, or a photo of the salon / shop front.' },
          ] },
      ],
    } satisfies z.input<typeof kycSchema>,
  },
  delivery: { schema: deliverySchema, permission: 'settings.commerce' as Permission, defaults: { zones: [] } satisfies z.input<typeof deliverySchema> },
  tax: {
    schema: taxSchema, permission: 'settings.commerce' as Permission,
    defaults: { enabled: false, label: 'VAT', rateBasisPoints: null, pricesIncludeTax: true, registrationNumber: '' } satisfies z.input<typeof taxSchema>,
  },
  payments: { schema: paymentsSchema, permission: 'settings.commerce' as Permission, defaults: { gateway: 'none', mode: 'test' } satisfies z.input<typeof paymentsSchema> },
} as const;

export type SettingKey = keyof typeof settingSections;
export type SettingValue<K extends SettingKey> = z.output<typeof settingSections[K]['schema']>;
export const isSettingKey = (value: string): value is SettingKey => Object.hasOwn(settingSections, value);

export async function readSetting<K extends SettingKey>(client: Client, k: K): Promise<{ value: SettingValue<K>; version: number; updatedAt: Date | null }> {
  const row = await client.platformSetting.findUnique({ where: { key: k } });
  const section = settingSections[k];
  // Stored values were validated when saved; defaults fill in sections that have never been configured.
  const parsed = (section.schema as z.ZodType).safeParse(row?.value ?? section.defaults);
  const value = (parsed.success ? parsed.data : section.defaults) as SettingValue<K>;
  return { value, version: row?.version ?? 0, updatedAt: row?.updatedAt ?? null };
}

export function deliveryZoneFor(zones: SettingValue<'delivery'>['zones'], state: string) {
  const s = state.trim().toLowerCase();
  return zones.find(z => z.active && z.states.some(x => x.toLowerCase() === s)) ?? null;
}

export function integrationStatus(env = process.env) {
  return {
    storage: env.NF_STORAGE_DRIVER === 's3' ? 's3' : env.NODE_ENV === 'production' && env.NF_STORAGE_DRIVER !== 'local' ? 'not_configured' : 'local',
    email: env.NF_EMAIL_PROVIDER ? 'configured' : 'not_configured',
    paystack: env.NF_PAYSTACK_SECRET_KEY ? 'credentials_present' : 'not_configured',
    flutterwave: env.NF_FLUTTERWAVE_SECRET_KEY ? 'credentials_present' : 'not_configured',
  } as const;
}
