import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import request from 'supertest';
import { createFoundationApp } from './app';
import { databaseUrl } from './config';
import { connectDatabase } from './db';
import { createIdentity } from './identity';
import { localMediaStorage } from './mediaStorage';
import { settingSections } from './platformSettings';
import { foundationPath as base } from '../src/services/foundationContracts';
import type { StaffRoleId } from '../src/services/staffPermissions';

test('platform controls: settings sections, staff roles, manual KYC and delivery zones are enforced', async t => {
  const url = databaseUrl();
  assert.equal(decodeURIComponent(new URL(url).pathname), '/nature_field_test', 'Use a dedicated test database.');
  const db = connectDatabase(url);
  const mediaDir = await mkdtemp(path.join(tmpdir(), 'nf-kyc-'));
  const origin = 'http://127.0.0.1:3100';
  const secret = randomBytes(32).toString('hex');
  const auth = createIdentity(db, origin, secret);
  const api = request(createFoundationApp(db, origin, secret, () => {}, localMediaStorage(mediaDir)));
  const command = { Origin: origin, 'X-NF-Request': 'foundation' };
  const password = randomBytes(24).toString('base64url');
  const users: string[] = [];
  const applicationEmails: string[] = [];
  const products: string[] = [];
  const previousSettings = await db.platformSetting.findMany();
  const previousRetail = await db.retailSettings.findUnique({ where: { id: 1 } });
  t.after(async () => {
    try {
      await db.distributorApplication.deleteMany({ where: { email: { in: applicationEmails } } });
      await db.product.deleteMany({ where: { id: { in: products } } });
      await db.activationToken.deleteMany({ where: { userId: { in: users } } });
      // Audit events are append-only, so staff identities remain as in the other backend tests.
      await db.user.deleteMany({ where: { id: { in: users }, staff: null } });
      await db.platformSetting.deleteMany();
      if (previousSettings.length) await db.platformSetting.createMany({ data: previousSettings.map(s => ({ ...s, value: s.value as object })) });
      if (previousRetail) await db.retailSettings.update({ where: { id: 1 }, data: previousRetail });
      else await db.retailSettings.deleteMany({ where: { id: 1 } });
    } finally { await db.$disconnect(); await rm(mediaDir, { recursive: true, force: true }); }
  });
  await db.platformSetting.deleteMany();

  async function signIn(email: string, pass = password) {
    const response = await auth.api.signInEmail({ body: { email, password: pass }, asResponse: true });
    const cookie = response.headers.getSetCookie().find(c => c.startsWith('better-auth.session_token='));
    assert.ok(cookie, `sign-in failed for ${email}`);
    return { ...command, Cookie: cookie.split(';')[0] };
  }
  async function identity(role: StaffRoleId | 'customer') {
    const email = `${role}-${randomUUID()}@example.test`;
    const { user } = await auth.api.signUpEmail({ body: { email, password, name: `Test ${role}` } });
    users.push(user.id);
    if (role === 'customer') await db.customerAccess.create({ data: { userId: user.id, displayName: 'Test customer', active: true } });
    else await db.staffAccess.create({ data: { userId: user.id, role, status: 'active' } });
    return { id: user.id, headers: await signIn(email) };
  }
  const admin = await identity('admin'), operations = await identity('operations'), reviewer = await identity('kyc_reviewer');
  const content = await identity('content'), viewer = await identity('viewer'), customer = await identity('customer');

  // Settings sections only expose what the role may edit, validate business rules and reject stale saves.
  await api.get(base + '/admin/settings/sections').set(viewer.headers).expect(403);
  const { body: opsView } = await api.get(base + '/admin/settings/sections').set(operations.headers).expect(200);
  assert.deepEqual(Object.keys(opsView.sections).sort(), ['delivery', 'payments', 'tax']);
  const { body: adminView } = await api.get(base + '/admin/settings/sections').set(admin.headers).expect(200);
  assert.equal(adminView.sections.kyc.version, 0);
  assert.equal(adminView.sections.kyc.value.enabled, true);
  const kycValue = settingSections.kyc.defaults;
  await api.put(base + '/admin/settings/sections/kyc').set(operations.headers).send({ value: kycValue, version: 0 }).expect(403);
  await api.put(base + '/admin/settings/sections/kyc').set(admin.headers).send({ value: { ...kycValue, autoApprove: true }, version: 0 }).expect(400);
  await api.put(base + '/admin/settings/sections/kyc').set(admin.headers).send({ value: { ...kycValue, mode: 'automated' }, version: 0 }).expect(400);
  await api.put(base + '/admin/settings/sections/unknown').set(admin.headers).send({ value: {}, version: 0 }).expect(404);
  await api.put(base + '/admin/settings/sections/tax').set(operations.headers)
    .send({ value: { enabled: true, label: 'VAT', rateBasisPoints: null, pricesIncludeTax: true, registrationNumber: '' }, version: 0 }).expect(400);
  const overlapping = { zones: [
    { key: 'lagos', name: 'Lagos', states: ['Lagos'], feeMinor: 150000, etaText: '1-2 days', active: true },
    { key: 'south_west', name: 'South West', states: ['lagos', 'Ogun'], feeMinor: 250000, etaText: '2-4 days', active: true },
  ] };
  await api.put(base + '/admin/settings/sections/delivery').set(operations.headers).send({ value: overlapping, version: 0 }).expect(400);
  const delivery = { zones: [
    { key: 'lagos', name: 'Lagos', states: ['Lagos'], feeMinor: 150000, etaText: '1-2 working days', active: true },
    { key: 'north', name: 'North', states: ['Kano'], feeMinor: null, etaText: '', active: true },
  ] };
  const { body: savedDelivery } = await api.put(base + '/admin/settings/sections/delivery').set(operations.headers).send({ value: delivery, version: 0 }).expect(200);
  assert.equal(savedDelivery.section.version, 1);
  await api.put(base + '/admin/settings/sections/delivery').set(admin.headers).send({ value: delivery, version: 0 }).expect(409);
  await api.put(base + '/admin/settings/sections/delivery').set(admin.headers).send({ value: { zones: [] }, version: 7 }).expect(409);
  assert.equal(await db.auditEvent.count({ where: { actorId: operations.id, action: 'settings.delivery.updated' } }), 1);

  // Delivery zones price checkout by the address's state.
  await api.put(base + '/admin/retail/settings').set(admin.headers).send({ enabled: true, flatShippingMinor: 99000, freeShippingFromMinor: null,
    bankTransferEnabled: true, bankTransferDetails: 'TEST ONLY - no real bank details', payOnDeliveryEnabled: true }).expect(200);
  const { body: { id: productId } } = await api.post(base + '/admin/products').set(admin.headers).send({
    name: 'Controls test product', slug: `controls-${randomUUID()}`, description: 'Test only', category: 'Test', status: 'active', mediaIds: [],
    variants: [{ sku: `C-${randomUUID().slice(0, 8)}`, name: '250ml', retailPriceMinor: 100000, lowStockAt: 1, active: true }],
  }).expect(201);
  products.push(productId);
  const variant = await db.productVariant.findFirstOrThrow({ where: { productId } });
  await api.post(base + `/admin/variants/${variant.id}/stock`).set(admin.headers).send({ type: 'receive', quantity: 5, reason: 'Test receipt' }).expect(201);
  await api.put(base + `/customer/cart/${variant.id}`).set(customer.headers).send({ quantity: 1 }).expect(200);
  const address = async (state: string) => (await api.post(base + '/customer/addresses').set(customer.headers).send({
    label: state, recipient: 'Test customer', phone: '+234 800 000 0000', line1: '1 Test Road', line2: '', city: 'Test', state, postalCode: '', isDefault: false,
  }).expect(201)).body.address.id as string;
  const [lagos, kano, abuja] = [await address('Lagos'), await address('Kano'), await address('Abuja')];
  const { body: lagosQuote } = await api.get(base + `/customer/cart?addressId=${lagos}`).set(customer.headers).expect(200);
  assert.equal(lagosQuote.shippingMinor, 150000);
  assert.equal(lagosQuote.totalMinor, 250000);
  assert.equal(lagosQuote.delivery.zone.name, 'Lagos');
  assert.equal(lagosQuote.canCheckout, true);
  const { body: kanoQuote } = await api.get(base + `/customer/cart?addressId=${kano}`).set(customer.headers).expect(200);
  assert.equal(kanoQuote.canCheckout, false);
  const { body: abujaQuote } = await api.get(base + `/customer/cart?addressId=${abuja}`).set(customer.headers).expect(200);
  assert.equal(abujaQuote.canCheckout, false);
  assert.match(abujaQuote.issues.join(), /Abuja/);
  await api.post(base + '/customer/orders').set(customer.headers).set('Idempotency-Key', randomBytes(16).toString('hex'))
    .send({ addressId: abuja, paymentMethod: 'bank_transfer', note: '' }).expect(409);
  const { body: { order } } = await api.post(base + '/customer/orders').set(customer.headers).set('Idempotency-Key', randomBytes(16).toString('hex'))
    .send({ addressId: lagos, paymentMethod: 'bank_transfer', note: '' }).expect(201);
  assert.equal(order.totalMinor, 250000);
  await db.payment.deleteMany({ where: { orderId: order.id } });
  await db.retailOrder.deleteMany({ where: { id: order.id } });

  // Staff invitations activate through a one-time link and the last Super Administrator cannot be removed.
  const staffEmail = `invited-${randomUUID()}@example.test`;
  await api.post(base + '/admin/staff').set(operations.headers).send({ email: staffEmail, name: 'Invited staff', role: 'content' }).expect(403);
  const { body: invited } = await api.post(base + '/admin/staff').set(admin.headers).send({ email: staffEmail, name: 'Invited staff', role: 'content' }).expect(201);
  users.push(invited.id);
  await api.post(base + '/admin/staff').set(admin.headers).send({ email: staffEmail, name: 'Again', role: 'content' }).expect(409);
  await api.patch(base + `/admin/staff/${invited.id}`).set(admin.headers).send({ status: 'active' }).expect(409);
  const staffPassword = randomBytes(24).toString('base64url');
  await api.post(base + '/staff/activate').set(command).send({ token: invited.invitation.token, password: 'short' }).expect(400);
  await api.post(base + '/staff/activate').set(command).send({ token: invited.invitation.token, password: staffPassword }).expect(204);
  await api.post(base + '/staff/activate').set(command).send({ token: invited.invitation.token, password: staffPassword }).expect(400);
  const invitedHeaders = await signIn(staffEmail, staffPassword);
  assert.equal((await db.staffAccess.findUniqueOrThrow({ where: { userId: invited.id } })).status, 'active');
  await api.get(base + '/admin/staff').set(invitedHeaders).expect(403);
  await api.patch(base + `/admin/staff/${invited.id}`).set(admin.headers).send({ status: 'suspended' }).expect(200);
  await api.get(base + '/admin/products').set(invitedHeaders).expect(401);
  const otherAdmins = await db.staffAccess.findMany({ where: { role: 'admin', status: 'active', userId: { not: admin.id } } });
  await db.staffAccess.updateMany({ where: { userId: { in: otherAdmins.map(a => a.userId) } }, data: { status: 'suspended' } });
  try {
    await api.patch(base + `/admin/staff/${admin.id}`).set(admin.headers).send({ role: 'viewer' }).expect(409);
  } finally {
    await db.staffAccess.updateMany({ where: { userId: { in: otherAdmins.map(a => a.userId) } }, data: { status: 'active' } });
  }

  // Manual KYC: private documents, per-check review and approval only after verification.
  const applicantEmail = `applicant-${randomUUID()}@example.test`;
  applicationEmails.push(applicantEmail);
  const applicationBody = { contactName: 'Test Applicant', businessName: 'Test Reseller', email: applicantEmail, phone: '+234 800 000 0000',
    city: 'Ikeja', state: 'Lagos', businessType: '', message: '', referralCode: '', consent: true };
  await api.post(base + '/distributor-applications').set(command).send(applicationBody).expect(400);
  await api.post(base + '/distributor-applications').set(command).send({ ...applicationBody, category: 'individual_reseller' }).expect(400);
  const { body: submitted } = await api.post(base + '/distributor-applications').set(command)
    .send({ ...applicationBody, category: 'individual_reseller', idType: 'nin', idNumber: '123-456-78901' }).expect(201);
  assert.equal(submitted.application.id, undefined);
  assert.equal(submitted.kyc.checks.identity, 'pending');
  const { reference } = submitted.application;
  const application = await db.distributorApplication.findUniqueOrThrow({ where: { reference } });
  assert.equal(application.idNumberLast4, '8901');
  const upload = (headers: Record<string, string>, body: Buffer) => api.post(base + '/distributor-applications/documents').set(command)
    .set({ 'Content-Type': 'application/octet-stream', 'X-Application-Reference': reference, 'X-Application-Email': encodeURIComponent(applicantEmail),
      'X-Requirement': 'government_id', 'X-File-Name': 'id.pdf', ...headers }).send(body);
  const pdf = Buffer.from('%PDF-1.4\n% test identity document\n%%EOF\n');
  await upload({ 'X-Application-Email': encodeURIComponent('someone-else@example.test') }, pdf).expect(404);
  await upload({ 'X-Requirement': 'cac_certificate' }, pdf).expect(400);
  await upload({ 'X-File-Name': 'id.exe' }, Buffer.from('MZ')).expect(415);
  await upload({ 'X-File-Name': 'id.csv' }, Buffer.from('a,b\n1,2')).expect(415);
  await upload({}, pdf).expect(201);
  const { body: { document } } = await upload({}, pdf).expect(201);
  assert.equal(await db.kycDocument.count({ where: { applicationId: application.id } }), 1, 'a new upload replaces the unreviewed file');

  await api.get(base + `/admin/distributor-applications/${application.id}/kyc`).set(content.headers).expect(403);
  await api.get(base + `/admin/distributor-applications/${application.id}/kyc`).set(customer.headers).expect(403);
  await api.get(base + `/admin/kyc-documents/${document.id}/file`).set(command).expect(401);
  await api.get(base + `/admin/kyc-documents/${document.id}/file`).set(customer.headers).expect(403);
  await api.get(base + `/admin/kyc-documents/${document.id}/file`).set(operations.headers).expect(403);
  const file = await api.get(base + `/admin/kyc-documents/${document.id}/file`).set(reviewer.headers).buffer(true).expect(200);
  assert.equal(file.headers['x-content-type-options'], 'nosniff');
  assert.match(String(file.headers['cache-control']), /no-store/);
  assert.equal(await db.auditEvent.count({ where: { actorId: reviewer.id, action: 'kyc.document.viewed', resourceId: document.id } }), 1);

  const approve = () => api.post(base + `/admin/distributor-applications/${application.id}/review`).set(reviewer.headers).send({ decision: 'approved', note: '', tierId: null });
  const { body: blocked } = await approve().expect(409);
  assert.equal(blocked.code, 'KYC_INCOMPLETE');
  const setCheck = (status: string, note = '') => api.post(base + `/admin/distributor-applications/${application.id}/checks`).set(reviewer.headers).send({ scope: 'identity', status, note });
  await setCheck('verified').expect(409);
  await setCheck('correction_requested').expect(400);
  await api.post(base + `/admin/distributor-applications/${application.id}/checks`).set(reviewer.headers).send({ scope: 'business', status: 'verified', note: '' }).expect(400);
  await api.post(base + `/admin/kyc-documents/${document.id}/review`).set(reviewer.headers).send({ status: 'rejected', note: '' }).expect(400);
  await api.post(base + `/admin/distributor-applications/${application.id}/stage`).set(reviewer.headers).send({ status: 'correction_requested', note: 'Upload a clearer photo of your ID.' }).expect(200);
  const { body: status } = await api.post(base + '/distributor-applications/status').set(command).send({ reference, email: applicantEmail }).expect(200);
  assert.equal(status.application.status, 'correction_requested');
  assert.equal(status.kyc.correctionNote, 'Upload a clearer photo of your ID.');
  const { body: { document: replacement } } = await upload({ 'X-File-Name': 'clearer-id.pdf' }, pdf).expect(201);
  await api.post(base + '/distributor-applications/resubmit').set(command).send({ reference, email: applicantEmail }).expect(200);
  await api.post(base + '/distributor-applications/resubmit').set(command).send({ reference, email: applicantEmail }).expect(409);
  await api.post(base + `/admin/distributor-applications/${application.id}/stage`).set(reviewer.headers).send({ status: 'under_review', note: '' }).expect(200);
  await upload({}, pdf).expect(409);
  await api.post(base + `/admin/kyc-documents/${replacement.id}/review`).set(content.headers).send({ status: 'accepted', note: '' }).expect(403);
  await api.post(base + `/admin/kyc-documents/${replacement.id}/review`).set(reviewer.headers).send({ status: 'accepted', note: '' }).expect(200);
  await setCheck('verified').expect(200);
  const { body: approved } = await approve().expect(200);
  assert.ok(approved.invitation.token);
  const { body: review } = await api.get(base + `/admin/distributor-applications/${application.id}/kyc`).set(reviewer.headers).expect(200);
  assert.deepEqual(review.outstanding, []);
  assert.ok(review.history.some((h: { action: string }) => h.action === 'resubmitted'));
  await api.post(base + `/admin/distributor-applications/${application.id}/checks`).set(reviewer.headers).send({ scope: 'identity', status: 'pending', note: '' }).expect(409);

  // Catalogue CSV: preview never writes, apply is validated, stock changes are recorded as movements and exports round-trip.
  const tag = randomUUID().slice(0, 8);
  const slug = `csv-test-${tag}`, sku1 = `CSV-${tag}-A`.toUpperCase(), sku2 = `CSV-${tag}-B`.toUpperCase();
  const header = 'product_slug,product_name,category,product_status,description,sku,variant_name,retail_price,stock_on_hand,low_stock_at,sku_active';
  const importCsv = (csv: string, apply: boolean, as = admin.headers, reason?: string) =>
    api.post(base + '/admin/products/import').set(as).send({ csv, apply, ...(reason ? { reason } : {}) });
  const fresh = `${header}\r\n${slug},CSV Test Oil,Hair oils,active,"=HYPERLINK(""x"")",${sku1},100 ml,"4,500.50",24,5,yes\r\n${slug},,,,,${sku2},250 ml,,,,no\r\n`;
  await importCsv(fresh, false, content.headers).expect(403);
  await importCsv(`${header},colour\r\n`, false).expect(400);
  const { body: invalid } = await importCsv(`${header}\r\nBad Slug,,,maybe,,${sku1},,abc,-1,,perhaps\r\n`, false).expect(200);
  assert.ok(invalid.summary.errors >= 5);
  await importCsv(`${header}\r\nBad Slug,,,maybe,,${sku1},,abc,-1,,perhaps\r\n`, true).expect(400);
  const { body: preview } = await importCsv(fresh, false).expect(200);
  assert.equal(preview.applied, false);
  assert.deepEqual([preview.summary.errors, preview.summary.products.create, preview.summary.skus.create, preview.summary.stockChanges], [0, 1, 2, 1]);
  assert.equal(await db.product.count({ where: { slug } }), 0);
  await importCsv(fresh, true).expect(400);
  const { body: applied } = await importCsv(fresh, true, admin.headers, 'Opening count').expect(200);
  assert.equal(applied.applied, true);
  const created = await db.product.findUniqueOrThrow({ where: { slug }, include: { variants: { orderBy: { sku: 'asc' } } } });
  products.push(created.id);
  assert.equal(created.description, '=HYPERLINK("x")');
  assert.deepEqual(created.variants.map(v => [v.sku, v.retailPriceMinor, v.stockOnHand, v.lowStockAt, v.active]), [[sku1, 450050, 24, 5, true], [sku2, null, 0, null, false]]);
  assert.ok(await db.auditEvent.findFirst({ where: { actorId: admin.id, action: 'catalogue.imported' } }));

  const { text: exported, headers: exportHeaders } = await api.get(base + '/admin/products/export.csv').set(viewer.headers).expect(200);
  assert.match(exportHeaders['content-type'], /text\/csv/);
  const exportedRows = exported.split('\r\n').filter(l => l.includes(slug));
  assert.equal(exportedRows.length, 2);
  assert.ok(exportedRows[0].includes(`"'=HYPERLINK(""x"")"`), 'formula cells are neutralised in exports');
  const { body: roundTrip } = await importCsv(`${header}\r\n${exportedRows.join('\r\n')}\r\n`, false).expect(200);
  assert.deepEqual([roundTrip.summary.errors, roundTrip.summary.skus.unchanged, roundTrip.summary.products.unchanged], [0, 2, 1]);

  await db.productVariant.update({ where: { sku: sku1 }, data: { stockReserved: 5 } });
  const { body: reserved } = await importCsv(`product_slug,sku,stock_on_hand\r\n${slug},${sku1},3\r\n`, false).expect(200);
  assert.match(reserved.rows[0].errors[0], /reserved/);
  const { body: partial } = await importCsv(`product_slug,sku,stock_on_hand\r\n${slug},${sku1},24\r\n`, false).expect(200);
  assert.equal(partial.summary.skus.unchanged, 1, 'columns left out of the file do not clear prices or alerts');
  await db.productVariant.update({ where: { sku: sku2 }, data: { sku: sku2.toLowerCase() } });
  const { body: mixedCase } = await importCsv(`product_slug,sku\r\n${slug},${sku2}\r\n`, false).expect(200);
  assert.deepEqual([mixedCase.summary.skus.create, mixedCase.summary.skus.unchanged], [0, 1], 'older mixed-case SKUs are matched, not duplicated');
  await importCsv(`product_slug,sku,stock_on_hand\r\n${slug},${sku1},3\r\n`, true, admin.headers, 'Too low').expect(400);
  await importCsv(`product_slug,sku\r\nother-${slug},${sku1}\r\n`, false).expect(200)
    .then(r => assert.match(r.body.rows[0].errors.join(' '), /belongs to product/));
  await importCsv(`product_slug,sku,retail_price,stock_on_hand,low_stock_at\r\n${slug},${sku1},5000,10,5\r\n`, true, operations.headers, 'Cycle count').expect(200);
  const counted = await db.productVariant.findUniqueOrThrow({ where: { sku: sku1 }, include: { movements: { orderBy: { createdAt: 'asc' } } } });
  assert.deepEqual([counted.stockOnHand, counted.retailPriceMinor, counted.stockReserved], [10, 500000, 5]);
  assert.deepEqual(counted.movements.map(m => [m.quantity, m.onHandAfter, m.reference]), [[24, 24, 'csv-import'], [-14, 10, 'csv-import']]);
  assert.match(counted.movements[1].reason, /Cycle count/);
});
