import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { test } from 'node:test';
import request from 'supertest';
import { createFoundationApp } from './app';
import { databaseUrl } from './config';
import { connectDatabase } from './db';
import { createIdentity } from './identity';
import { foundationPath as base } from '../src/services/foundationContracts';

test('retail and engagement: registration, checkout, stock, payments, support, notifications and reward balances persist', async t => {
  const url = databaseUrl();
  assert.equal(new URL(url).pathname, '/nature_field_test');
  const db = connectDatabase(url);
  const origin = 'http://127.0.0.1:3100';
  const secret = randomBytes(32).toString('hex');
  const auth = createIdentity(db, origin, secret);
  const api = request(createFoundationApp(db, origin, secret, () => {}, null));
  const command = { Origin: origin, 'X-NF-Request': 'foundation' };
  const password = randomBytes(24).toString('base64url');
  const users: string[] = [];
  const products: string[] = [];
  const tiers: string[] = [];
  const previousRetail = await db.retailSettings.findUnique({ where: { id: 1 } });
  const previousWholesale = await db.wholesaleSettings.findUnique({ where: { id: 1 } });
  t.after(async () => {
    try {
      await db.payment.deleteMany({ where: { orderId: { in: (await db.retailOrder.findMany({ where: { customerId: { in: users } }, select: { id: true } })).map(o => o.id) } } });
      await db.retailOrder.deleteMany({ where: { customerId: { in: users } } });
      await db.wholesaleOrder.deleteMany({ where: { distributorId: { in: users } } });
      await db.product.deleteMany({ where: { id: { in: products } } });
      await db.user.deleteMany({ where: { id: { in: users }, staff: null } });
      await db.wholesaleTier.deleteMany({ where: { id: { in: tiers } } });
      if (previousRetail) await db.retailSettings.update({ where: { id: 1 }, data: previousRetail });
      else await db.retailSettings.deleteMany({ where: { id: 1 } });
      if (previousWholesale) await db.wholesaleSettings.update({ where: { id: 1 }, data: previousWholesale });
      else await db.wholesaleSettings.deleteMany({ where: { id: 1 } });
    } finally { await db.$disconnect(); }
  });
  async function identity(role: 'admin' | 'viewer' | 'customer' | 'distributor') {
    const email = `${role}-${randomUUID()}@example.test`;
    const { user } = await auth.api.signUpEmail({ body: { email, password, name: `Test ${role}` } });
    users.push(user.id);
    if (role === 'admin' || role === 'viewer') await db.staffAccess.create({ data: { userId: user.id, role, status: 'active' } });
    if (role === 'customer') await db.customerAccess.create({ data: { userId: user.id, displayName: 'Test customer', active: true } });
    if (role === 'distributor') await db.distributorAccess.create({ data: { userId: user.id, businessName: 'Test distributor' } });
    const response = await auth.api.signInEmail({ body: { email, password }, asResponse: true });
    const cookie = response.headers.getSetCookie().find(c => c.startsWith('better-auth.session_token='))!.split(';')[0];
    return { id: user.id, headers: { ...command, Cookie: cookie } };
  }
  const admin = await identity('admin'), viewer = await identity('viewer'), customer = await identity('customer'), other = await identity('customer'), distributor = await identity('distributor');
  const registrationEmail = `registration-${randomUUID()}@example.test`;
  await api.post(base + '/customer/register').set(command).send({ name: 'Registered customer', email: registrationEmail, password, consent: true }).expect(201);
  const registered = await db.user.findUniqueOrThrow({ where: { email: registrationEmail } });
  users.push(registered.id);
  assert.equal((await db.customerAccess.findUniqueOrThrow({ where: { userId: registered.id } })).active, true);
  await auth.api.signInEmail({ body: { email: registrationEmail, password } });
  await api.post(base + '/customer/register').set(command).send({ name: 'Duplicate', email: registrationEmail, password, consent: true }).expect(409);

  await api.get(base + '/customer/overview').set(command).expect(401);
  await api.get(base + '/admin/customers').set(customer.headers).expect(403);
  await api.put(base + '/customer/account').set(customer.headers).send({ displayName: 'Updated customer', phone: '+234 800 000 0000' }).expect(200);
  const addressBody = { label: 'Test home', recipient: 'Test customer', phone: '+234 800 000 0000', line1: '12 Test Road', line2: '', city: 'Ikeja', state: 'Lagos', postalCode: '', isDefault: true };
  const { body: { address } } = await api.post(base + '/customer/addresses').set(customer.headers).send(addressBody).expect(201);
  await api.put(base + `/customer/addresses/${address.id}`).set(other.headers).send(addressBody).expect(404);
  const { body: { id: productId } } = await api.post(base + '/admin/products').set(admin.headers).send({
    name: 'Journey test product', slug: `journey-${randomUUID()}`, description: 'Test only', category: 'Test', status: 'active', mediaIds: [],
    variants: [{ sku: `J-${randomUUID().slice(0, 8)}`, name: '250ml', retailPriceMinor: 125000, lowStockAt: 3, active: true }],
  }).expect(201);
  products.push(productId);
  const variant = (await db.productVariant.findFirstOrThrow({ where: { productId } }));
  await api.post(base + `/admin/variants/${variant.id}/stock`).set(admin.headers).send({ type: 'receive', quantity: 20, reason: 'Test receipt' }).expect(201);
  await api.put(base + `/customer/cart/${variant.id}`).set(customer.headers).send({ quantity: 21 }).expect(409);
  let { body: quote } = await api.put(base + `/customer/cart/${variant.id}`).set(customer.headers).send({ quantity: 2 }).expect(200);
  assert.equal(quote.subtotalMinor, 250000);
  const setting = { enabled: true, flatShippingMinor: 30000, freeShippingFromMinor: 500000, bankTransferEnabled: true, bankTransferDetails: 'TEST ONLY - no real bank details', payOnDeliveryEnabled: true };
  await api.put(base + '/admin/retail/settings').set(viewer.headers).send(setting).expect(403);
  await api.put(base + '/admin/retail/settings').set(admin.headers).send(setting).expect(200);
  ({ body: quote } = await api.get(base + '/customer/cart').set(customer.headers).expect(200));
  assert.equal(quote.totalMinor, 280000);
  const key = randomBytes(16).toString('hex');
  await api.post(base + '/customer/orders').set(customer.headers).set('Idempotency-Key', key).send({ addressId: address.id, paymentMethod: 'bank_transfer', note: '', totalMinor: 1 }).expect(400);
  const checkout = { addressId: address.id, paymentMethod: 'bank_transfer', note: 'Journey test' };
  const { body: { order } } = await api.post(base + '/customer/orders').set(customer.headers).set('Idempotency-Key', key).send(checkout).expect(201);
  assert.equal(order.totalMinor, 280000);
  assert.equal((await db.productVariant.findUniqueOrThrow({ where: { id: variant.id } })).stockReserved, 2);
  const replay = await api.post(base + '/customer/orders').set(customer.headers).set('Idempotency-Key', key).send(checkout).expect(200);
  assert.equal(replay.body.order.id, order.id);
  await api.get(base + `/customer/orders/${order.id}`).set(other.headers).expect(404);
  await api.post(base + `/customer/orders/${order.id}/cancel`).set(other.headers).send({}).expect(404);
  await api.post(base + `/admin/retail/orders/${order.id}/transition`).set(admin.headers).send({ to: 'processing', note: '' }).expect(409);
  await api.post(base + `/admin/retail/orders/${order.id}/payment`).set(viewer.headers).send({ status: 'paid', providerRef: '', note: '' }).expect(403);
  await api.post(base + `/admin/retail/orders/${order.id}/payment`).set(admin.headers).send({ status: 'paid', providerRef: `TEST-${randomUUID()}`, note: 'Test receipt' }).expect(200);
  await api.post(base + `/admin/retail/orders/${order.id}/payment`).set(admin.headers).send({ status: 'paid', providerRef: '', note: '' }).expect(409);
  for (const to of ['processing', 'shipped', 'delivered']) await api.post(base + `/admin/retail/orders/${order.id}/transition`).set(admin.headers).send({ to, note: 'Test order update', trackingNumber: 'TEST-TRACKING' }).expect(200);
  const stock = await db.productVariant.findUniqueOrThrow({ where: { id: variant.id } });
  assert.equal(stock.stockReserved, 0);
  assert.equal(stock.stockOnHand, 18);
  assert.equal((await api.get(base + `/customer/orders/${order.id}`).set(customer.headers).expect(200)).body.order.status, 'delivered');
  await api.put(base + `/customer/cart/${variant.id}`).set(customer.headers).send({ quantity: 1 }).expect(200);
  const { body: { order: cancelled } } = await api.post(base + '/customer/orders').set(customer.headers).set('Idempotency-Key', randomBytes(16).toString('hex')).send({ ...checkout, paymentMethod: 'pay_on_delivery' }).expect(201);
  await api.post(base + `/customer/orders/${cancelled.id}/cancel`).set(customer.headers).send({}).expect(200);
  assert.equal((await db.productVariant.findUniqueOrThrow({ where: { id: variant.id } })).stockReserved, 0);
  await api.post(base + `/customer/orders/${cancelled.id}/cancel`).set(customer.headers).send({}).expect(409);
  await api.put(base + `/customer/cart/${variant.id}`).set(customer.headers).send({ quantity: 1 }).expect(200);
  const { body: { order: refundOrder } } = await api.post(base + '/customer/orders').set(customer.headers)
    .set('Idempotency-Key', randomBytes(16).toString('hex')).send(checkout).expect(201);
  const paymentInput = { status: 'paid', providerRef: 'TEST-REFUND', note: 'Test receipt' };
  await api.post(base + `/admin/retail/orders/${refundOrder.id}/payment`).set(admin.headers).send(paymentInput).expect(200);
  await api.post(base + `/admin/retail/orders/${refundOrder.id}/payment`).set(admin.headers).send({ ...paymentInput, status: 'refunded' }).expect(409);
  await api.post(base + `/admin/retail/orders/${refundOrder.id}/transition`).set(admin.headers).send({ to: 'cancelled', note: 'Test paid cancellation' }).expect(200);
  assert.equal((await db.retailOrder.findUniqueOrThrow({ where: { id: refundOrder.id } })).paymentStatus, 'paid');
  await api.post(base + `/admin/retail/orders/${refundOrder.id}/payment`).set(admin.headers).send({ ...paymentInput, status: 'refunded', providerRef: 'TEST-REFUND-OUTBOUND' }).expect(200);
  await api.post(base + `/admin/retail/orders/${refundOrder.id}/payment`).set(admin.headers).send({ ...paymentInput, status: 'refunded' }).expect(409);
  assert.equal((await db.retailOrder.findUniqueOrThrow({ where: { id: refundOrder.id } })).paymentStatus, 'refunded');
  assert.equal((await db.productVariant.findUniqueOrThrow({ where: { id: variant.id } })).stockReserved, 0);

  const { body: { ticket } } = await api.post(base + '/support/tickets').set(customer.headers).send({ portal: 'customer', subject: 'Test delivery question', orderRef: order.reference, body: 'Please confirm my delivery date.' }).expect(201);
  await api.get(base + `/support/tickets/${ticket.id}`).set(other.headers).expect(404);
  await api.post(base + `/support/tickets/${ticket.id}/messages`).set(other.headers).send({ body: 'Not mine' }).expect(404);
  await api.post(base + `/admin/support/${ticket.id}/messages`).set(viewer.headers).send({ body: 'Denied', close: false }).expect(403);
  await api.post(base + `/admin/support/${ticket.id}/messages`).set(admin.headers).send({ body: 'Your order has been delivered.', close: true }).expect(200);
  assert.equal((await api.get(base + `/support/tickets/${ticket.id}`).set(customer.headers).expect(200)).body.ticket.status, 'closed');
  await api.post(base + `/support/tickets/${ticket.id}/messages`).set(customer.headers).send({ body: 'Thank you, another question.' }).expect(200);
  assert.equal((await db.supportTicket.findUniqueOrThrow({ where: { id: ticket.id } })).status, 'open');
  const overview = (await api.get(base + '/customer/overview').set(customer.headers).expect(200)).body;
  assert.equal(overview.orders.delivered.count, 1);
  assert.equal(overview.openTickets, 1);
  assert.equal(overview.addresses, 1);
  const notifications = await api.get(base + '/notifications').set(customer.headers).expect(200);
  assert.ok(notifications.body.unread >= 4);
  await api.post(base + '/notifications/read-all').set(customer.headers).send({}).expect(200);
  assert.equal((await api.get(base + '/notifications').set(customer.headers).expect(200)).body.unread, 0);

  await api.post(base + '/distributor/referrals/code').set(distributor.headers).send({}).expect(201);
  const ref = (await api.get(base + '/distributor/referrals').set(distributor.headers).expect(200)).body;
  assert.ok(ref.referralCode);
  await api.put(base + '/distributor/profile').set(distributor.headers).send({ contactName: 'Updated distributor', phone: '+234 800 000 0000', city: 'Ikeja', state: 'Lagos' }).expect(200);
  const referrer = await identity('distributor');
  await db.distributorAccess.update({ where: { userId: distributor.id }, data: { referredById: referrer.id } });
  const { body: { tier } } = await api.post(base + '/admin/wholesale/tiers').set(admin.headers)
    .send({ name: `Reward test ${randomUUID().slice(0, 8)}`, description: 'Test only', active: true }).expect(201);
  tiers.push(tier.id);
  await api.put(base + `/admin/wholesale/tiers/${tier.id}`).set(admin.headers).send({ name: tier.name, description: 'Test only', active: true,
    offers: [{ variantId: variant.id, packSize: 2, minPacks: 1, packPriceMinor: 100000, active: true }] }).expect(200);
  await api.patch(base + `/admin/distributors/${distributor.id}`).set(admin.headers).send({ tierId: tier.id }).expect(200);
  await api.put(base + '/admin/wholesale/settings').set(admin.headers).send({ enabled: true, minOrderMinor: null }).expect(200);
  await api.put(base + '/admin/finance/rates').set(admin.headers).send({ cashbackBasisPoints: 200, referralBasisPoints: 100 }).expect(200);
  await api.put(base + `/distributor/wholesale/cart/${variant.id}`).set(distributor.headers).send({ packs: 1 }).expect(200);
  const { body: { order: wholesale } } = await api.post(base + '/distributor/wholesale/orders').set(distributor.headers)
    .set('Idempotency-Key', randomBytes(16).toString('hex')).send({ note: 'Reward journey test' }).expect(201);
  for (const to of ['approved', 'fulfilled']) await api.post(base + `/admin/wholesale/orders/${wholesale.id}/transition`)
    .set(admin.headers).send({ to, note: 'Reward journey test' }).expect(200);
  await api.post(base + `/admin/wholesale/orders/${wholesale.id}/transition`).set(admin.headers).send({ to: 'fulfilled', note: 'Repeated request' }).expect(409);
  const rewards = await db.distributorLedgerEntry.findMany({ where: { orderId: wholesale.id } });
  assert.equal(rewards.length, 2);
  assert.equal(rewards.find(e => e.type === 'cashback')?.amountMinor, 2000);
  assert.equal(rewards.find(e => e.type === 'referral')?.amountMinor, 1000);
  assert.ok(rewards.every(e => e.status === 'pending'));
  const referralReward = rewards.find(e => e.type === 'referral')!;
  await api.post(base + `/admin/finance/ledger/${referralReward.id}/status`).set(distributor.headers).send({ status: 'available' }).expect(403);
  await api.post(base + `/admin/finance/ledger/${referralReward.id}/status`).set(admin.headers).send({ status: 'available' }).expect(200);
  assert.equal((await api.get(base + '/distributor/earnings').set(referrer.headers).expect(200)).body.availableBalanceMinor, 1000);
  assert.equal((await api.get(base + '/distributor/earnings').set(distributor.headers).expect(200)).body.totals.pending, 2000);
  await api.post(base + '/admin/finance/ledger').set(viewer.headers).send({ distributorId: distributor.id, type: 'adjustment', amountMinor: 10000, description: 'Test adjustment' }).expect(403);
  await api.post(base + '/admin/finance/ledger').set(admin.headers).send({ distributorId: distributor.id, type: 'adjustment', amountMinor: 10000, description: 'Test adjustment' }).expect(201);
  const payout = { distributorId: distributor.id, type: 'payout', amountMinor: 7000, description: 'Test payout' };
  const parallel = await Promise.all([api.post(base + '/admin/finance/ledger').set(admin.headers).send(payout), api.post(base + '/admin/finance/ledger').set(admin.headers).send(payout)]);
  assert.deepEqual(parallel.map(p => p.status).sort(), [201, 409], 'parallel payouts cannot overallocate');
  assert.equal((await api.get(base + '/distributor/earnings').set(distributor.headers).expect(200)).body.availableBalanceMinor, 3000);
  const payoutId = parallel.find(p => p.status === 201)!.body.entry.id;
  await api.post(base + `/admin/finance/ledger/${payoutId}/status`).set(admin.headers).send({ status: 'paid' }).expect(200);
  assert.equal((await api.get(base + '/distributor/earnings').set(distributor.headers).expect(200)).body.paidOut, 7000);
  await api.patch(base + `/admin/customers/${customer.id}`).set(admin.headers).send({ active: false }).expect(200);
  await api.get(base + '/customer/overview').set(customer.headers).expect(401);
});
