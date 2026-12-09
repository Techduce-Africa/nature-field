import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { test } from 'node:test';
import request from 'supertest';
import { createFoundationApp } from './app';
import { databaseUrl } from './config';
import { checkFoundationSchema, connectDatabase } from './db';
import { createIdentity } from './identity';
import { foundationPath as path } from '../src/services/foundationContracts';

test('foundation denies unauthenticated writes and reports unavailable PostgreSQL', async t => {
  const db = connectDatabase('postgresql://unused:unused@127.0.0.1:1/nature_field_test');
  t.after(() => db.$disconnect());
  const origin = 'http://127.0.0.1:3100';
  const api = request(createFoundationApp(db, origin, randomBytes(32).toString('hex'), () => {}));
  await api.get(path + '/health').expect(200);
  await api.get(path + '/drafts').expect(401);
  await api.get(path + '/dashboard?dev=1').expect(401);
  await api.post(path + '/drafts').set('X-NF-Request', 'foundation').set('Origin', origin).send({ label: 'Draft' }).expect(401);
  await api.post(path + '/drafts').set('X-NF-Request', 'foundation').set('Origin', 'http://localhost:3100').send({}).expect(403);
  await api.post(path + '/auth/sign-up/email').set('X-NF-Request', 'foundation').set('Origin', origin).send({}).expect(404);
  await api.get(path + '/ready').expect(503);
});

test('foundation readiness rejects a partial database schema', async t => {
  const url = databaseUrl();
  assert.equal(decodeURIComponent(new URL(url).pathname), '/nature_field_test', 'Use a dedicated test database.');
  const db = connectDatabase(url);
  t.after(() => db.$disconnect());
  await checkFoundationSchema(db);
  await db.$transaction(async transaction => {
    await transaction.$executeRaw`CREATE TEMP TABLE "StaffAccess" (id integer) ON COMMIT DROP`;
    await transaction.$executeRaw`CREATE TEMP TABLE "OutboxEvent" (id integer) ON COMMIT DROP`;
    await transaction.$executeRaw`SET LOCAL search_path TO pg_temp`;
    await assert.rejects(checkFoundationSchema(transaction), /relation .* does not exist/);
  });
});

test('customer profiles require active access and use only the signed-in subject', async t => {
  const url = databaseUrl();
  assert.equal(decodeURIComponent(new URL(url).pathname), '/nature_field_test', 'Use a dedicated test database.');
  const db = connectDatabase(url);
  const users: string[] = [];
  t.after(async () => {
    try { await db.user.deleteMany({ where: { id: { in: users } } }); }
    finally { await db.$disconnect(); }
  });
  const origin = 'http://127.0.0.1:3100';
  const secret = randomBytes(32).toString('hex');
  const auth = createIdentity(db, origin, secret);
  const api = request(createFoundationApp(db, origin, secret, () => {}));
  const password = randomBytes(24).toString('base64url');
  const command = { Origin: origin, 'X-NF-Request': 'foundation' };
  const profile = path + '/customer/profile';
  async function login(displayName: string) {
    const email = `customer-${randomUUID()}@example.test`;
    const { user } = await auth.api.signUpEmail({ body: { email, password, name: displayName } });
    users.push(user.id);
    await db.customerAccess.create({ data: { userId: user.id, displayName, active: true } });
    const response = await auth.api.signInEmail({ body: { email, password }, asResponse: true });
    assert.equal(response.status, 200);
    const cookie = response.headers.getSetCookie().find(value => value.startsWith('better-auth.session_token='));
    assert.ok(cookie);
    return { user, cookie: cookie.split(';')[0] };
  }
  await api.get(profile).expect(401);
  const owner = await login('Owner');
  const other = await login('Other');
  await api.put(profile).set(command).set('Cookie', owner.cookie).send({ displayName: 'Change', userId: other.user.id }).expect(400);
  await api.put(profile).set(command).set('Cookie', owner.cookie).send({ displayName: '   ' }).expect(400);
  await api.put(profile).set(command).set('Cookie', owner.cookie).send({ displayName: ' Updated ' }).expect(200, {
    email: owner.user.email, displayName: 'Updated',
  });
  await api.get(profile).set('Cookie', other.cookie).expect(200, { email: other.user.email, displayName: 'Other' });
  await api.get(path + '/dashboard').set('Cookie', owner.cookie).expect(403);
  await db.customerAccess.update({ where: { userId: owner.user.id }, data: { active: false } });
  await api.get(profile).set('Cookie', owner.cookie).expect(403);
  await api.put(profile).set(command).set('Cookie', owner.cookie).send({ displayName: 'Denied' }).expect(403);
});

test('PostgreSQL staff permissions, replay, durable audit and session revocation', async t => {
  const url = databaseUrl();
  assert.equal(decodeURIComponent(new URL(url).pathname), '/nature_field_test', 'Use a dedicated test database.');
  const origin = 'http://127.0.0.1:3100';
  const secret = randomBytes(32).toString('hex');
  const password = randomBytes(24).toString('base64url');
  const nonce = randomUUID();
  let db = connectDatabase(url);
  t.after(async () => db.$disconnect());
  let api = request(createFoundationApp(db, origin, secret, () => {}));
  const auth = createIdentity(db, origin, secret);
  const cookieName = 'better-auth.session_token=';
  const post = (endpoint: string) => api.post(path + endpoint).set('X-NF-Request', 'foundation').set('Origin', origin);
  async function login(label: string, role: 'admin' | 'viewer') {
    const email = `${label}-${nonce}@example.test`;
    const { user } = await auth.api.signUpEmail({ body: { email, password, name: label } });
    await db.staffAccess.create({ data: { userId: user.id, role, status: 'active' } });
    const response = await post('/auth/sign-in/email').send({ email, password }).expect(200);
    const cookies = response.get('set-cookie');
    const cookie = (Array.isArray(cookies) ? cookies : [cookies]).find(value => value?.startsWith(cookieName));
    assert.ok(cookie?.includes('HttpOnly'));
    return cookie.split(';')[0];
  }
  await api.get(path + '/ready').expect(200);
  await api.get(path + '/drafts').expect(401);
  await post('/auth/sign-up/email').send({}).expect(404);
  const owner = await login('owner', 'admin');
  const viewer = await login('viewer', 'viewer');
  const other = await login('other', 'admin');
  const key = randomUUID();
  const create = (body: object, cookie = owner) =>
    post('/drafts').set('Cookie', cookie).set('Idempotency-Key', key).send(body);
  await create({ label: 'Draft' }, viewer).expect(403);
  await create({ label: 'Draft', actorId: 'caller-controlled' }).expect(400);
  await create({ label: ' ' }).expect(400);
  const created = await create({ label: 'Sample label' }).expect(201);
  const { draft } = created.body;
  await create({ label: 'Sample label' }).expect(200, { draft });
  await create({ label: 'Changed label' }).expect(409);
  await api.get(path + '/drafts').set('Cookie', other).expect(200, { drafts: [] });
  const dashboard = await api.get(path + '/dashboard').set('Cookie', owner).expect(200);
  assert.equal(dashboard.body.activity.draftCount, 1);
  assert.equal(dashboard.body.activity.auditCount, 1);
  assert.ok(Number.isFinite(Date.parse(dashboard.body.activity.lastActivityAt)));
  await api.get(path + '/dashboard').set('Cookie', other).expect(200, {
    email: `other-${nonce}@example.test`, activity: { draftCount: 0, auditCount: 0, lastActivityAt: null },
  });
  await api.get(path + '/dashboard').set('Cookie', viewer).expect(200, { email: `viewer-${nonce}@example.test`, activity: null });
  const audit = await api.get(path + '/audit').set('Cookie', owner).expect(200);
  assert.equal(audit.body.events.length, 1);
  assert.equal(audit.body.events[0].resourceId, draft.id);
  assert.equal(audit.body.events[0].correlationId, created.get('X-Correlation-Id'));
  assert.equal(await db.outboxEvent.count({ where: { auditId: audit.body.events[0].id } }), 1);
  await assert.rejects(db.auditEvent.delete({ where: { id: audit.body.events[0].id } }), /append only/);
  await db.$disconnect();
  db = connectDatabase(url);
  api = request(createFoundationApp(db, origin, secret, () => {}));
  await api.get(path + '/drafts').set('Cookie', owner).expect(200, { drafts: [draft] });
  await post('/auth/sign-out').set('Cookie', owner).send({}).expect(200);
  await api.get(path + '/drafts').set('Cookie', owner).expect(401);
  await api.get(path + '/dashboard').set('Cookie', owner).expect(401);
});
