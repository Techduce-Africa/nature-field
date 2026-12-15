import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { appendFile, readFile } from 'node:fs/promises';
import { parse as parseEnv } from 'dotenv';
import { authConfig, databaseUrl } from './config';
import { connectDatabase } from './db';
import type { Address, RetailOrder, ShopProduct, Ticket, Order } from '../src/features/console/api';

// All scenario changes go through the running application API. Only fixture identity lookup and
// repeat-run detection read the database directly. Never target hosted or non-development data.
async function main() {
  const target = new URL(databaseUrl());
  const { origin } = authConfig();
  if (process.env.NODE_ENV === 'production' || !['127.0.0.1', 'localhost'].includes(target.hostname) || target.pathname !== '/nature_field_dev'
    || origin !== 'http://127.0.0.1:3100') throw new Error('Scenarios require the loopback application and nature_field_dev database.');
  const db = connectDatabase(target.href);
  const credentials = parseEnv(await readFile('.env.dev-accounts'));
  const base = `${origin}/api/foundation/v1`;
  async function call<T>(path: string, cookie = '', data?: object, method = data ? 'POST' : 'GET', key?: string): Promise<T> {
    const response = await fetch(base + path, { method, headers: { Origin: origin, 'X-NF-Request': 'foundation', Cookie: cookie,
      ...(data ? { 'Content-Type': 'application/json' } : {}), ...(key ? { 'Idempotency-Key': key } : {}) }, body: data ? JSON.stringify(data) : undefined });
    const body = response.status === 204 ? undefined : await response.json();
    if (!response.ok) throw new Error(`${method} ${path}: ${response.status} ${body?.message ?? 'Request failed'}`);
    return body as T;
  }
  async function login(role: string) {
    const email = credentials[`NF_DEV_${role}_EMAIL`], password = credentials[`NF_DEV_${role}_PASSWORD`];
    if (!email || !password) throw new Error('Local account credentials are missing; do not recreate accounts with existing order history.');
    for (let attempt = 0; attempt < 2; attempt++) {
      const response = await fetch(base + '/auth/sign-in/email', { method: 'POST', headers: { Origin: origin, 'X-NF-Request': 'foundation', 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
      if (response.status === 429 && attempt === 0) {
        const retry = response.headers.get('Retry-After');
        const seconds = retry && /^\d+$/.test(retry) ? Math.min(60, Math.max(1, Number(retry))) : 60;
        console.info(`Local sign-in rate limit reached; waiting ${seconds}s before one retry. Authentication limits remain enabled.`);
        await new Promise(resolve => setTimeout(resolve, seconds * 1000 + 250));
        continue;
      }
      if (!response.ok) throw new Error(`Local ${role.toLowerCase()} sign-in failed (${response.status}).`);
      const cookie = response.headers.getSetCookie().find(c => c.startsWith('better-auth.session_token='))?.split(';')[0];
      if (!cookie) throw new Error('Sign-in returned no session cookie.');
      return cookie;
    }
    throw new Error('Local sign-in retry failed.');
  }
  try {
    await call('/ready');
    const admin = await login('ADMIN'), customer = await login('CUSTOMER'), distributor = await login('DISTRIBUTOR');
    const c = await db.customerAccess.findFirstOrThrow({ where: { user: { email: credentials.NF_DEV_CUSTOMER_EMAIL } } });
    const d = await db.distributorAccess.findFirstOrThrow({ where: { user: { email: credentials.NF_DEV_DISTRIBUTOR_EMAIL } } });
    const slug = 'local-qa-journey-product';
    let product = await db.product.findUnique({ where: { slug }, include: { variants: true } });
    if (!product) {
      const { id } = await call<{ id: string }>('/admin/products', admin, {
        name: 'LOCAL QA - Journey product', slug, description: 'LOCAL QA SAMPLE ONLY. Placeholder price for workflow testing, not approved business policy.', category: 'Local QA scenarios', status: 'active', mediaIds: [],
        variants: [{ sku: 'DEV-JOURNEY-250', name: '250ml test option', retailPriceMinor: 100000, lowStockAt: 5, active: true }],
      });
      product = await db.product.findUniqueOrThrow({ where: { id }, include: { variants: true } });
      await call(`/admin/variants/${product.variants[0].id}/stock`, admin, { type: 'receive', quantity: 200, reason: 'LOCAL QA opening stock for real retail/wholesale scenarios' });
    }
    const variantId = product.variants[0].id;
    const { settings } = await call<{ settings: { enabled: boolean; flatShippingMinor: number | null; freeShippingFromMinor: number | null; bankTransferEnabled: boolean; bankTransferDetails: string; payOnDeliveryEnabled: boolean } }>('/admin/retail/settings', admin);
    await call('/admin/retail/settings', admin, { enabled: true, flatShippingMinor: settings.flatShippingMinor ?? 0,
      freeShippingFromMinor: settings.freeShippingFromMinor, bankTransferEnabled: settings.bankTransferEnabled,
      bankTransferDetails: settings.bankTransferDetails, payOnDeliveryEnabled: true }, 'PUT');
    let { addresses } = await call<{ addresses: Address[] }>('/customer/addresses', customer);
    let address = addresses.find(a => a.label === 'LOCAL QA home');
    if (!address) ({ address } = await call<{ address: Address }>('/customer/addresses', customer, { label: 'LOCAL QA home', recipient: 'Local QA Customer', phone: '+234 800 000 0000',
      line1: '12 Local QA Test Road', line2: '', city: 'Ikeja', state: 'Lagos', postalCode: '', isDefault: false }));
    const scenarios = [
      { key: 'local-qa-retail-awaiting-v1', status: 'pending_payment', quantity: 1 },
      { key: 'local-qa-retail-processing-v1', status: 'processing', quantity: 2 },
      { key: 'local-qa-retail-shipped-v1', status: 'shipped', quantity: 1 },
      { key: 'local-qa-retail-delivered-v1', status: 'delivered', quantity: 2 },
      { key: 'local-qa-retail-cancelled-v1', status: 'cancelled', quantity: 1 },
    ];
    for (const scenario of scenarios) {
      if (await db.retailOrder.findUnique({ where: { customerId_requestKey: { customerId: c.userId, requestKey: scenario.key } } })) continue;
      const cart = await call<{ lines: object[] }>('/customer/cart', customer);
      if (cart.lines.length) throw new Error('Customer cart contains existing items. Complete or clear it before loading new local scenarios.');
      await call(`/customer/cart/${variantId}`, customer, { quantity: scenario.quantity }, 'PUT');
      const { order } = await call<{ order: RetailOrder }>('/customer/orders', customer, { addressId: address.id, paymentMethod: 'pay_on_delivery',
        note: `LOCAL QA SAMPLE - ${scenario.status}. Generated through real checkout.` }, 'POST', scenario.key);
      if (scenario.status === 'cancelled') await call(`/customer/orders/${order.id}/cancel`, customer, {});
      else if (scenario.status !== 'pending_payment') {
        await call(`/admin/retail/orders/${order.id}/transition`, admin, { to: 'processing', note: 'LOCAL QA preparing sample order' });
        if (['shipped', 'delivered'].includes(scenario.status)) await call(`/admin/retail/orders/${order.id}/transition`, admin, { to: 'shipped', note: 'LOCAL QA dispatched', trackingNumber: 'LOCAL-QA-TRACKING' });
        if (scenario.status === 'delivered') {
          await call(`/admin/retail/orders/${order.id}/payment`, admin, { status: 'paid', providerRef: `LOCAL-QA-${order.id}`, note: 'LOCAL QA receipt only - no real funds transferred' });
          await call(`/admin/retail/orders/${order.id}/transition`, admin, { to: 'delivered', note: 'LOCAL QA delivered' });
        }
      }
    }
    const { tickets } = await call<{ tickets: Ticket[] }>('/support/tickets?portal=customer', customer);
    if (!tickets.some(t => t.subject === 'LOCAL QA - Delivery question')) {
      const { ticket } = await call<{ ticket: Ticket }>('/support/tickets', customer, { portal: 'customer', subject: 'LOCAL QA - Delivery question', orderRef: '', body: 'LOCAL QA: please confirm my delivery details.' });
      await call(`/admin/support/${ticket.id}/messages`, admin, { body: 'LOCAL QA: your delivery details are confirmed. Reply to test reopening this request.', close: true });
    }
    await call('/distributor/referrals/code', distributor, {});
    const { tiers } = await call<{ tiers: { id: string; name: string; description: string; active: boolean; offers: object[] }[] }>('/admin/wholesale', admin);
    const tier = tiers.find(t => t.id === d.tierId);
    if (!tier) throw new Error('Local distributor needs an active tier. Run dev:sample before dev:scenarios.');
    if (!tier.offers.some(o => (o as { variantId: string }).variantId === variantId)) {
      const offers = tier.offers.map(o => { const v = o as { variantId: string; packSize: number; minPacks: number; packPriceMinor: number; active: boolean }; return { variantId: v.variantId, packSize: v.packSize, minPacks: v.minPacks, packPriceMinor: v.packPriceMinor, active: v.active }; });
      await call(`/admin/wholesale/tiers/${tier.id}`, admin, { name: tier.name, description: tier.description, active: tier.active,
        offers: [...offers, { variantId, packSize: 6, minPacks: 2, packPriceMinor: 500000, active: true }] }, 'PUT');
    }
    for (const status of ['submitted', 'approved', 'fulfilled', 'cancelled'] as const) {
      const key = `local-qa-wholesale-${status}-v1`;
      if (await db.wholesaleOrder.findUnique({ where: { distributorId_requestKey: { distributorId: d.userId, requestKey: key } } })) continue;
      const cart = await call<{ lines: object[] }>('/distributor/wholesale/cart', distributor);
      if (cart.lines.length) throw new Error('Distributor cart contains existing items. Complete or clear it before loading new scenarios.');
      await call(`/distributor/wholesale/cart/${variantId}`, distributor, { packs: 2 }, 'PUT');
      const { order } = await call<{ order: Order }>('/distributor/wholesale/orders', distributor, { note: `LOCAL QA SAMPLE - ${status}. Real API order lifecycle.` }, 'POST', key);
      if (status === 'cancelled') await call(`/distributor/wholesale/orders/${order.id}/cancel`, distributor, {});
      else if (status !== 'submitted') {
        await call(`/admin/wholesale/orders/${order.id}/transition`, admin, { to: 'approved', note: 'LOCAL QA approved' });
        if (status === 'fulfilled') await call(`/admin/wholesale/orders/${order.id}/transition`, admin, { to: 'fulfilled', note: 'LOCAL QA fulfilled' });
      }
    }
    const referral = await call<{ referralCode: string }>('/distributor/referrals', distributor);
    const samplePdf = new TextEncoder().encode('%PDF-1.4\n% LOCAL QA SAMPLE ONLY - not a real identity document\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n');
    async function uploadSample(reference: string, email: string, requirement: string) {
      const response = await fetch(`${base}/distributor-applications/documents`, { method: 'POST', headers: {
        Origin: origin, 'X-NF-Request': 'foundation', 'Content-Type': 'application/pdf', 'X-Application-Reference': reference,
        'X-Application-Email': email, 'X-Requirement': requirement, 'X-File-Name': 'local-qa-sample-id.pdf',
      }, body: samplePdf });
      const body = await response.json();
      if (!response.ok) throw new Error(`KYC upload: ${response.status} ${body?.message ?? 'Request failed'}`);
      return body.document as { id: string };
    }
    type Stage = 'submitted' | 'under_review' | 'correction_requested' | 'approved' | 'rejected';
    async function application(email: string, name: string, status: Stage, tierId: string | null, referralCode = '') {
      let record = await db.distributorApplication.findFirst({ where: { email }, orderBy: { createdAt: 'desc' } });
      if (!record) {
        const result = await call<{ application: { reference: string } }>('/distributor-applications', '', {
          email, businessName: name, contactName: name, phone: '+234 800 000 0000', city: 'Ikeja', state: 'Lagos',
          businessType: 'LOCAL QA sample business', message: 'LOCAL QA SAMPLE ONLY - real application workflow for local testing.',
          referralCode, consent: true, category: 'individual_reseller', idType: 'nin', idNumber: '00000000000',
        });
        record = await db.distributorApplication.findUniqueOrThrow({ where: { reference: result.application.reference } });
        if (status !== 'submitted') await uploadSample(record.reference, email, 'government_id');
      }
      if (record.status === 'submitted' && status !== 'submitted') {
        if (status === 'under_review' || status === 'correction_requested') {
          await call(`/admin/distributor-applications/${record.id}/stage`, admin, status === 'under_review'
            ? { status, note: 'LOCAL QA review started' }
            : { status, note: 'LOCAL QA SAMPLE - the ID photo is blurred. Upload a clearer copy.' });
        } else {
          if (status === 'approved' && record.identityStatus === 'pending') {
            const docs = await db.kycDocument.findMany({ where: { applicationId: record.id, status: 'submitted' } });
            for (const doc of docs) await call(`/admin/kyc-documents/${doc.id}/review`, admin, { status: 'accepted', note: 'LOCAL QA sample accepted' });
            await call(`/admin/distributor-applications/${record.id}/checks`, admin, { scope: 'identity', status: 'verified', note: 'LOCAL QA identity verified' });
          }
          await call(`/admin/distributor-applications/${record.id}/review`, admin, status === 'approved'
            ? { decision: 'approved', tierId, note: 'LOCAL QA approval for workflow testing only' }
            : { decision: 'rejected', note: 'LOCAL QA rejection scenario - sample application is incomplete.' });
        }
        record = await db.distributorApplication.findUniqueOrThrow({ where: { id: record.id } });
      }
      return record;
    }
    await application('local-qa-distributor-pending@example.test', 'LOCAL QA - Awaiting approval', 'submitted', null);
    await application('local-qa-distributor-kyc-review@example.test', 'LOCAL QA - KYC under review', 'under_review', null);
    await application('local-qa-distributor-kyc-correction@example.test', 'LOCAL QA - KYC correction requested', 'correction_requested', null);
    await application('local-qa-distributor-rejected@example.test', 'LOCAL QA - Rejected application', 'rejected', null);
    await application('local-qa-distributor-invited@example.test', 'LOCAL QA - Awaiting activation', 'approved', tier.id);
    const accountScenarios = [
      { key: 'DISTRIBUTOR_EMPTY', email: 'local-qa-distributor-empty@example.test', name: 'LOCAL QA - Newly activated', tierId: tier.id },
      { key: 'DISTRIBUTOR_NO_TIER', email: 'local-qa-distributor-no-tier@example.test', name: 'LOCAL QA - No wholesale tier', tierId: null },
      { key: 'DISTRIBUTOR_SUSPENDED', email: 'local-qa-distributor-suspended@example.test', name: 'LOCAL QA - Suspended account', tierId: tier.id },
      { key: 'DISTRIBUTOR_REFERRED', email: 'local-qa-distributor-referred@example.test', name: 'LOCAL QA - Referred salon', tierId: tier.id },
    ];
    for (const scenario of accountScenarios) {
      const emailKey = `NF_DEV_${scenario.key}_EMAIL`, passwordKey = `NF_DEV_${scenario.key}_PASSWORD`;
      if (credentials[emailKey] && credentials[emailKey] !== scenario.email) throw new Error(`Local scenario credential mismatch: ${scenario.key}. Existing credentials were not changed.`);
      if (!credentials[passwordKey]) {
        if (await db.account.count({ where: { providerId: 'credential', user: { email: scenario.email } } }))
          throw new Error(`Saved credentials are missing for ${scenario.name}. Existing accounts will not be reset.`);
        const password = randomBytes(24).toString('base64url');
        await appendFile('.env.dev-accounts', `\n${emailKey}=${scenario.email}\n${passwordKey}=${password}\n`, { mode: 0o600 });
        credentials[emailKey] = scenario.email; credentials[passwordKey] = password;
      }
      const record = await application(scenario.email, scenario.name, 'approved', scenario.tierId,
        scenario.key === 'DISTRIBUTOR_REFERRED' ? referral.referralCode : '');
      if (!record.distributorUserId || record.status !== 'approved') throw new Error(`${scenario.name} is not approved. Existing application decisions were preserved.`);
      const userId = record.distributorUserId;
      if (!await db.account.count({ where: { userId, providerId: 'credential' } })) {
        const { invitation } = await call<{ invitation: { token: string } }>(`/admin/distributor-applications/${record.id}/invitation`, admin, {});
        await call<void>('/distributor-applications/activate', '', { token: invitation.token, password: credentials[passwordKey] });
      }
      const accountCookie = await login(scenario.key);
      if (scenario.key === 'DISTRIBUTOR_SUSPENDED') {
        const access = await db.distributorAccess.findUniqueOrThrow({ where: { userId } });
        if (access.status !== 'suspended') await call(`/admin/distributors/${userId}`, admin, { status: 'suspended' }, 'PATCH');
        const denied = await fetch(base + '/distributor/me', { headers: { Cookie: accountCookie } });
        assert.ok([401, 403].includes(denied.status), 'Suspended account must not access distributor data.');
      } else if (scenario.key === 'DISTRIBUTOR_NO_TIER') {
        const catalogue = await call<{ tier: object | null }>('/distributor/wholesale/catalogue', accountCookie);
        assert.equal(catalogue.tier, null, 'No-tier scenario must not receive wholesale eligibility.');
      } else if (scenario.key === 'DISTRIBUTOR_REFERRED') {
        for (const status of ['submitted', 'fulfilled'] as const) {
          const key = `local-qa-referred-${status}-v1`;
          if (await db.wholesaleOrder.findUnique({ where: { distributorId_requestKey: { distributorId: userId, requestKey: key } } })) continue;
          const cart = await call<{ lines: object[] }>('/distributor/wholesale/cart', accountCookie);
          if (cart.lines.length) throw new Error('Referred distributor has an occupied cart. Existing items were preserved.');
          await call(`/distributor/wholesale/cart/${variantId}`, accountCookie, { packs: 2 }, 'PUT');
          const { order } = await call<{ order: Order }>('/distributor/wholesale/orders', accountCookie,
            { note: `LOCAL QA referred distributor - ${status}` }, 'POST', key);
          if (status === 'fulfilled') for (const to of ['approved', 'fulfilled'])
            await call(`/admin/wholesale/orders/${order.id}/transition`, admin, { to, note: 'LOCAL QA referred order workflow' });
        }
        const earnings = await call<{ entries: { description: string }[] }>('/distributor/earnings', accountCookie);
        if (!earnings.entries.some(e => e.description === 'LOCAL QA - Referred salon credit')) {
          await call('/admin/finance/ledger', admin, { distributorId: userId, type: 'adjustment', amountMinor: 50000, description: 'LOCAL QA - Referred salon credit' });
          await call('/admin/finance/ledger', admin, { distributorId: userId, type: 'payout', amountMinor: 10000, description: 'LOCAL QA - Scheduled payout (no real funds)' });
        }
        const support = await call<{ tickets: Ticket[] }>('/support/tickets?portal=distributor', accountCookie);
        if (!support.tickets.some(t => t.subject === 'LOCAL QA - Wholesale delivery question')) {
          const { ticket } = await call<{ ticket: Ticket }>('/support/tickets', accountCookie, { portal: 'distributor',
            subject: 'LOCAL QA - Wholesale delivery question', orderRef: '', body: 'LOCAL QA: please confirm my wholesale delivery.' });
          await call(`/admin/support/${ticket.id}/messages`, admin, { body: 'LOCAL QA: the wholesale order is fulfilled. Reply here to continue the conversation.', close: false });
        }
      }
    }
    const { entries } = await call<{ entries: { description: string }[] }>('/distributor/earnings', distributor);
    if (!entries.some(e => e.description === 'LOCAL QA - Account credit')) {
      await call('/admin/finance/ledger', admin, { distributorId: d.userId, type: 'adjustment', amountMinor: 10000, description: 'LOCAL QA - Account credit' });
      const { entry } = await call<{ entry: { id: string } }>('/admin/finance/ledger', admin, { distributorId: d.userId, type: 'payout', amountMinor: 5000, description: 'LOCAL QA - Recorded payout (no real funds)' });
      await call(`/admin/finance/ledger/${entry.id}/status`, admin, { status: 'paid' });
    }
    const stock = await db.productVariant.findUniqueOrThrow({ where: { id: variantId } });
    assert.ok(stock.stockOnHand >= stock.stockReserved && stock.stockReserved >= 0);
    const [retailReservations, wholesaleReservations] = await Promise.all([
      db.retailOrderLine.aggregate({ where: { variantId, order: { status: { in: ['pending_payment', 'paid', 'processing'] } } }, _sum: { quantity: true } }),
      db.wholesaleOrderLine.aggregate({ where: { variantId, order: { status: { in: ['submitted', 'approved'] } } }, _sum: { units: true } }),
    ]);
    assert.equal(stock.stockReserved, (retailReservations._sum.quantity ?? 0) + (wholesaleReservations._sum.units ?? 0),
      'Reserved stock must exactly match all open retail and wholesale order lines for the QA product.');
    const retail = await db.retailOrder.groupBy({ by: ['status'], where: { customerId: c.userId, requestKey: { startsWith: 'local-qa-' } }, _count: { _all: true } });
    const applications = await db.distributorApplication.groupBy({ by: ['status'], where: { email: { startsWith: 'local-qa-distributor-' } }, _count: { _all: true } });
    console.info(JSON.stringify({ localScenarios: 'ready', retail: Object.fromEntries(retail.map(r => [r.status, r._count._all])),
      distributorApplications: Object.fromEntries(applications.map(a => [a.status, a._count._all])), localAccountScenarios: accountScenarios.length,
      stock: { onHand: stock.stockOnHand, reserved: stock.stockReserved }, support: 'customer and distributor conversations', wholesale: 'submitted, approved, fulfilled, cancelled',
      finance: 'credit, scheduled payout and recorded payout', note: 'LOCAL QA placeholders only. No real payment or deployment. Passwords stay in the ignored local credentials file.' }));
  } finally { await db.$disconnect(); }
}

main().catch(error => { console.error(error instanceof Error ? error.message : 'Local scenario generation failed.'); process.exitCode = 1; });
