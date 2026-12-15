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
import { inspectFile, localMediaStorage } from './mediaStorage';
import { canTransition, wholesaleQuote } from './wholesaleRules';
import { foundationPath as base } from '../src/services/foundationContracts';

test('wholesale quote enforces tier, offer, minimum packs, stock and minimum order value', () => {
  const line = { variantId: 'v', sku: 'SKU', productName: 'P', variantName: 'V', productActive: true, variantActive: true,
    available: 100, offer: { packSize: 12, minPacks: 2, packPriceMinor: 5000, active: true } };
  const ok = wholesaleQuote([{ ...line, packs: 3 }], { enabled: true, minOrderMinor: null }, { active: true });
  assert.equal(ok.canSubmit, true);
  assert.equal(ok.totalUnits, 36);
  assert.equal(ok.subtotalMinor, 15000);
  assert.match(wholesaleQuote([{ ...line, packs: 1 }], { enabled: true, minOrderMinor: null }, { active: true }).lines[0].issues[0], /Minimum order is 2 packs/);
  assert.match(wholesaleQuote([{ ...line, packs: 9 }], { enabled: true, minOrderMinor: null }, { active: true }).lines[0].issues.join(), /Only 8 packs/);
  assert.equal(wholesaleQuote([{ ...line, packs: 3 }], { enabled: true, minOrderMinor: 20000 }, { active: true }).canSubmit, false);
  assert.equal(wholesaleQuote([{ ...line, packs: 3, offer: null }], { enabled: true, minOrderMinor: null }, { active: true }).canSubmit, false);
  assert.equal(wholesaleQuote([{ ...line, packs: 3 }], { enabled: false, minOrderMinor: null }, { active: true }).canSubmit, false);
  assert.equal(wholesaleQuote([{ ...line, packs: 3 }], { enabled: true, minOrderMinor: null }, null).canSubmit, false);
  const tooExpensive = wholesaleQuote([{ ...line, packs: 2, offer: { ...line.offer, packPriceMinor: 2_000_000_000 } }],
    { enabled: true, minOrderMinor: null }, { active: true });
  assert.equal(tooExpensive.canSubmit, false);
  assert.match(tooExpensive.issues.join(), /Order total is too large/);
  const tooManyUnits = wholesaleQuote([{ ...line, packs: 100_000, available: 2_147_483_647, offer: { ...line.offer, packSize: 30_000 } }],
    { enabled: true, minOrderMinor: null }, { active: true });
  assert.equal(tooManyUnits.canSubmit, false);
  assert.match(tooManyUnits.issues.join(), /Order quantity is too large/);
  assert.equal(canTransition('submitted', 'approved'), true);
  assert.equal(canTransition('fulfilled', 'cancelled'), false);
});

test('uploads are accepted only when the content matches an allowed format', () => {
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]);
  assert.equal(inspectFile('photo.PNG', png).ok, true);
  assert.equal(inspectFile('report.pdf', png).ok, false);
  assert.equal(inspectFile('setup.exe', new Uint8Array([0x4d, 0x5a])).ok, false);
  assert.equal(inspectFile('icon.svg', new TextEncoder().encode('<svg/>')).ok, false);
  assert.equal(inspectFile('rows.csv', new TextEncoder().encode('sku,qty\nA,1')).ok, true);
  assert.equal(inspectFile('empty.jpg', new Uint8Array()).ok, false);
});

test('platform: catalogue, inventory, wholesale bulk cart, orders, CMS and media persist with enforced permissions', async t => {
  const url = databaseUrl();
  assert.equal(decodeURIComponent(new URL(url).pathname), '/nature_field_test', 'Use a dedicated test database.');
  const db = connectDatabase(url);
  const mediaDir = await mkdtemp(path.join(tmpdir(), 'nf-media-'));
  const origin = 'http://127.0.0.1:3100';
  const secret = randomBytes(32).toString('hex');
  const auth = createIdentity(db, origin, secret);
  const api = request(createFoundationApp(db, origin, secret, () => {}, localMediaStorage(mediaDir)));
  const command = { Origin: origin, 'X-NF-Request': 'foundation' };
  const users: string[] = [];
  const created = { products: [] as string[], tiers: [] as string[] };
  const previousSettings = await db.wholesaleSettings.findUnique({ where: { id: 1 } });
  const { id: profileId, ...previousProfile } = await db.businessProfile.findUniqueOrThrow({ where: { id: 1 } });
  t.after(async () => {
    try {
      await db.wholesaleOrder.deleteMany({ where: { distributorId: { in: users } } });
      await db.product.deleteMany({ where: { id: { in: created.products } } });
      await db.wholesaleTier.deleteMany({ where: { id: { in: created.tiers } } });
      await db.contentPost.deleteMany({ where: { authorId: { in: users } } });
      await db.mediaAsset.deleteMany({ where: { uploadedById: { in: users } } });
      // Audit events are append-only, so staff test identities remain like the foundation tests.
      await db.user.deleteMany({ where: { id: { in: users }, staff: null } });
      if (previousSettings) await db.wholesaleSettings.update({ where: { id: 1 }, data: previousSettings });
      else await db.wholesaleSettings.deleteMany({ where: { id: 1 } });
      await db.businessProfile.update({ where: { id: profileId }, data: previousProfile });
    } finally { await db.$disconnect(); await rm(mediaDir, { recursive: true, force: true }); }
  });
  const password = randomBytes(24).toString('base64url');
  async function signIn(email: string) {
    const response = await auth.api.signInEmail({ body: { email, password }, asResponse: true });
    const cookie = response.headers.getSetCookie().find(value => value.startsWith('better-auth.session_token='));
    assert.ok(cookie);
    return cookie.split(';')[0];
  }
  async function staffUser(role: 'admin' | 'viewer') {
    const email = `${role}-${randomUUID()}@example.test`;
    const { user } = await auth.api.signUpEmail({ body: { email, password, name: role } });
    users.push(user.id);
    await db.staffAccess.create({ data: { userId: user.id, role, status: 'active' } });
    return signIn(email);
  }
  const admin = await staffUser('admin');
  const viewer = await staffUser('viewer');
  const as = (cookie: string) => ({ ...command, Cookie: cookie });

  const profilePath = base + '/admin/settings/business-profile';
  await api.get(profilePath).expect(401);
  await api.get(profilePath).set(as(viewer)).expect(403);
  const profile = { ...previousProfile, businessName: ' Test Business ', website: 'https://example.test/' };
  const { updatedAt: _updatedAt, ...profileInput } = profile;
  await api.put(profilePath).set(as(viewer)).send(profileInput).expect(403);
  await api.put(profilePath).set(as(admin)).send({ ...profileInput, website: 'javascript:alert(1)' }).expect(400);
  const { body: savedProfile } = await api.put(profilePath).set(as(admin)).send(profileInput).expect(200);
  assert.equal(savedProfile.profile.businessName, 'Test Business');
  await api.put(profilePath).set(as(admin)).send({ ...profileInput, businessName: 'Stale edit' }).expect(409);
  const { body: reread } = await api.get(profilePath).set(as(admin)).expect(200);
  assert.deepEqual(reread, savedProfile);
  assert.equal(await db.auditEvent.count({ where: { actorId: users[0], action: 'settings.business-profile.updated', resourceId: 'business-profile' } }), 1);

  // Catalogue
  const sku = `T-${randomUUID().slice(0, 8)}`.toUpperCase();
  const productBody = { name: 'Test Botanical Shampoo', slug: `test-shampoo-${randomUUID().slice(0, 8)}`, description: 'Test', category: 'Testing',
    status: 'active', mediaIds: [], variants: [{ sku, name: '250 ml', retailPriceMinor: null, lowStockAt: 24, active: true }] };
  await api.post(base + '/admin/products').set(as(viewer)).send(productBody).expect(403);
  const { body: { id: productId } } = await api.post(base + '/admin/products').set(as(admin)).send(productBody).expect(201);
  created.products.push(productId);
  await api.post(base + '/admin/products').set(as(admin)).send({ ...productBody, slug: productBody.slug + '-2' }).expect(409);
  const { body: { product } } = await api.get(base + `/admin/products/${productId}`).set(as(viewer)).expect(200);
  const variantId = product.variants[0].id;
  assert.equal(product.variants[0].state, 'out');

  // Inventory ledger
  await api.post(base + `/admin/variants/${variantId}/stock`).set(as(admin)).send({ type: 'receive', quantity: 120, reason: 'Initial receipt' }).expect(201);
  await api.post(base + `/admin/variants/${variantId}/stock`).set(as(admin)).send({ type: 'adjust', quantity: -500, reason: 'Too much' }).expect(400);
  const { body: inventory } = await api.get(base + `/admin/inventory?q=${sku}`).set(as(viewer)).expect(200);
  assert.equal(inventory.items[0].available, 120);

  // Distributor and wholesale rules
  const distributorEmail = `distributor-${randomUUID()}@example.test`;
  const { body: { tier } } = await api.post(base + '/admin/wholesale/tiers').set(as(admin)).send({ name: `Test tier ${randomUUID().slice(0, 6)}`, description: '', active: true }).expect(201);
  created.tiers.push(tier.id);
  const { body: { id: distributorId } } = await api.post(base + '/admin/distributors').set(as(admin))
    .send({ email: distributorEmail, businessName: 'Test Salon Ltd', initialPassword: password, tierId: tier.id }).expect(201);
  users.push(distributorId);
  const distributor = await signIn(distributorEmail);
  await api.get(base + '/admin/products').set(as(distributor)).expect(403);
  const { body: workspaces } = await api.get(base + '/me/workspaces').set(as(distributor)).expect(200);
  assert.deepEqual(workspaces.workspaces.map((w: { id: string }) => w.id), ['distributor']);
  await api.post(base + '/me/workspace').set(as(distributor)).send({ workspace: 'admin' }).expect(403);

  await api.put(base + `/distributor/wholesale/cart/${variantId}`).set(as(distributor)).send({ packs: 2 }).expect(403);
  await api.put(base + `/admin/wholesale/tiers/${tier.id}`).set(as(admin)).send({ name: tier.name, description: '', active: true,
    offers: [{ variantId, packSize: 12, minPacks: 2, packPriceMinor: 4_800_000, active: true }] }).expect(200);
  await api.put(base + '/admin/wholesale/settings').set(as(admin)).send({ enabled: false, minOrderMinor: null }).expect(200);
  const { body: catalogue } = await api.get(base + '/distributor/wholesale/catalogue').set(as(distributor)).expect(200);
  assert.equal(catalogue.products[0].skus[0].availablePacks, 10);

  let { body: cart } = await api.put(base + `/distributor/wholesale/cart/${variantId}`).set(as(distributor)).send({ packs: 1 }).expect(200);
  assert.equal(cart.canSubmit, false);
  assert.ok(cart.lines[0].issues.some((i: string) => i.includes('Minimum order is 2 packs')));
  ({ body: cart } = await api.put(base + `/distributor/wholesale/cart/${variantId}`).set(as(distributor)).send({ packs: 3 }).expect(200));
  assert.equal(cart.subtotalMinor, 14_400_000);
  assert.equal(cart.canSubmit, false, 'wholesale disabled');
  const key = randomBytes(16).toString('hex');
  await api.post(base + '/distributor/wholesale/orders').set(as(distributor)).set('Idempotency-Key', key).send({ note: '' }).expect(409);
  await api.put(base + '/admin/wholesale/settings').set(as(admin)).send({ enabled: true, minOrderMinor: null }).expect(200);

  const { body: { order } } = await api.post(base + '/distributor/wholesale/orders').set(as(distributor)).set('Idempotency-Key', key)
    .send({ note: 'Deliver Monday' }).expect(201);
  assert.equal(order.subtotalMinor, 14_400_000);
  assert.equal(order.totalUnits, 36);
  const { body: replay } = await api.post(base + '/distributor/wholesale/orders').set(as(distributor)).set('Idempotency-Key', key).send({ note: 'Deliver Monday' }).expect(200);
  assert.equal(replay.order.id, order.id);
  assert.equal((await api.get(base + '/distributor/wholesale/cart').set(as(distributor)).expect(200)).body.lines.length, 0);
  let stock = await db.productVariant.findUniqueOrThrow({ where: { id: variantId } });
  assert.deepEqual([stock.stockOnHand, stock.stockReserved], [120, 36]);
  await api.post(base + `/admin/variants/${variantId}/stock`).set(as(admin)).send({ type: 'count', quantity: 10, reason: 'Count' }).expect(409);

  await api.post(base + `/admin/wholesale/orders/${order.id}/transition`).set(as(viewer)).send({ to: 'approved', note: '' }).expect(403);
  await api.post(base + `/admin/wholesale/orders/${order.id}/transition`).set(as(admin)).send({ to: 'fulfilled', note: '' }).expect(409);
  await api.post(base + `/admin/wholesale/orders/${order.id}/transition`).set(as(admin)).send({ to: 'approved', note: 'OK' }).expect(200);
  await api.post(base + `/distributor/wholesale/orders/${order.id}/cancel`).set(as(distributor)).send({}).expect(409);
  await api.post(base + `/admin/wholesale/orders/${order.id}/transition`).set(as(admin)).send({ to: 'cancelled', note: 'Customer request' }).expect(200);
  stock = await db.productVariant.findUniqueOrThrow({ where: { id: variantId } });
  assert.deepEqual([stock.stockOnHand, stock.stockReserved], [120, 0]);
  const movements = await db.stockMovement.findMany({ where: { variantId }, orderBy: { createdAt: 'asc' } });
  assert.deepEqual(movements.map(m => m.type), ['receive', 'reserve', 'release']);
  const { body: history } = await api.get(base + '/distributor/wholesale/orders').set(as(distributor)).expect(200);
  assert.equal(history.orders[0].status, 'cancelled');

  // Media and CMS
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
  await api.post(base + '/admin/media').set(as(admin)).set('X-File-Name', 'virus.exe').set('Content-Type', 'application/octet-stream').send(Buffer.from('MZ')).expect(415);
  await api.post(base + '/admin/media').set(as(viewer)).set('X-File-Name', 'leaf.png').set('Content-Type', 'application/octet-stream').send(png).expect(403);
  const { body: { asset } } = await api.post(base + '/admin/media').set(as(admin)).set('X-File-Name', 'leaf.png')
    .set('Content-Type', 'application/octet-stream').send(png).expect(201);
  const file = await api.get(base + `/media/${asset.id}/file`).expect(200);
  assert.equal(file.headers['content-type'], 'image/png');
  assert.equal(file.headers['x-content-type-options'], 'nosniff');

  const slug = `test-post-${randomUUID().slice(0, 8)}`;
  const post = { type: 'post', title: 'Washday test', slug, excerpt: 'Excerpt', category: 'Guides', tags: ['test'], featuredMediaId: asset.id,
    seoTitle: '', seoDescription: '', authorName: 'Editorial team', blocks: [
      { id: 'a', type: 'heading', level: 2, text: 'Start here' },
      { id: 'b', type: 'paragraph', text: 'Rinse **gently**.' },
      { id: 'c', type: 'image', mediaId: asset.id, caption: '' },
      { id: 'd', type: 'button', label: 'Shop', href: 'javascript:alert(1)', style: 'primary' },
    ] };
  await api.post(base + '/admin/content').set(as(admin)).send(post).expect(400);
  post.blocks[3] = { id: 'd', type: 'button', label: 'Shop', href: '/shop', style: 'primary' };
  const { body: saved } = await api.post(base + '/admin/content').set(as(admin)).send(post).expect(201);
  await api.get(base + `/content/posts/${slug}`).expect(404);
  await api.post(base + `/admin/content/${saved.id}/status`).set(as(admin)).send({ action: 'publish' }).expect(200);
  const { body: published } = await api.get(base + `/content/posts/${slug}`).expect(200);
  assert.equal(published.post.blocks.length, 4);
  assert.equal(published.media[0].id, asset.id);
  await api.patch(base + `/admin/media/${asset.id}`).set(as(admin)).send({ visibility: 'private' }).expect(409);
  await api.delete(base + `/admin/media/${asset.id}`).set(as(admin)).expect(409);
  await api.put(base + `/admin/content/${saved.id}`).set(as(admin)).send({ ...post, title: 'Stale', expectedUpdatedAt: new Date(0).toISOString() }).expect(409);
  await api.post(base + `/admin/content/${saved.id}/status`).set(as(admin)).send({ action: 'schedule', scheduledFor: new Date(Date.now() + 3600_000).toISOString() }).expect(200);
  await api.get(base + `/content/posts/${slug}`).expect(404);
  const { body: detail } = await api.get(base + `/admin/content/${saved.id}`).set(as(viewer)).expect(200);
  assert.deepEqual(detail.post.revisions.map((r: { action: string }) => r.action), ['schedule', 'publish', 'created']);
  const { body: activity } = await api.get(base + '/admin/activity').set(as(admin)).expect(200);
  assert.ok(activity.events.some((e: { action: string }) => e.action === 'wholesale.order.approved'));
});
