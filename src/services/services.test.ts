import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canAccessAdminPortal,
  canAccessCustomerPortal,
  canAccessDistributorPortal,
  canApproveCashback,
  canManageOrders,
  canManageUsersRoles,
  canReviewKyc,
} from '../domain/permissions';
import { DemoAuthAdapter } from './demoAuthService';
import { LocalStorageMockAdapter } from './mockBusinessService';
import {
  BUSINESS_STATE_STORAGE_KEY,
  DEMO_SESSION_STORAGE_KEY,
  StorageLike,
  createSeedBusinessState,
  loadPersistedBusinessState,
  sanitizeForStorage,
  savePersistedBusinessState,
} from './storage';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

test('storage persists v2 state, recovers from corruption/version mismatch, and strips sensitive keys', () => {
  const store = createMemoryStorage();
  const initial = loadPersistedBusinessState(store);
  assert.equal(initial.recoveredFromCorruption, false);
  assert.equal(initial.state.version, 2);

  // Inject forbidden keys and verify sanitization
  const tainted = {
    ...initial.state,
    password: 'plaintext-secret-password',
    cvv: '999',
    nested: { apiKey: 'secret-key', safeField: 'kept' },
  };
  const sanitized = sanitizeForStorage(tainted) as Record<string, unknown>;
  assert.equal('password' in sanitized, false);
  assert.equal('cvv' in sanitized, false);
  assert.equal((sanitized.nested as Record<string, unknown>).safeField, 'kept');
  assert.equal('apiKey' in (sanitized.nested as Record<string, unknown>), false);

  savePersistedBusinessState(initial.state, store);

  // Corrupt JSON triggers automatic recovery
  store.setItem(BUSINESS_STATE_STORAGE_KEY, '{broken_json');
  const recoveredCorrupt = loadPersistedBusinessState(store);
  assert.equal(recoveredCorrupt.recoveredFromCorruption, true);
  assert.ok(recoveredCorrupt.state.products.length > 0);

  // Outdated schema version triggers recovery
  store.setItem(
    BUSINESS_STATE_STORAGE_KEY,
    JSON.stringify({ ...initial.state, version: 1 })
  );
  const recoveredVersion = loadPersistedBusinessState(store);
  assert.equal(recoveredVersion.recoveredFromCorruption, true);
  assert.equal(recoveredVersion.state.version, 2);
});

test('DemoAuthAdapter supports any non-empty demo login, rejects blanks, switches personas, and omits passwords', async () => {
  const store = createMemoryStorage();
  const auth = new DemoAuthAdapter(store, 0);

  await assert.rejects(() => auth.loginCustomer('', 'abc'), /non-empty/i);
  await assert.rejects(() => auth.loginCustomer('adaobi@example.ng', '   '), /non-empty/i);

  const custSession = await auth.loginCustomer('custom-tester@example.ng', 'any-pass-123');
  assert.equal(custSession.isAuthenticated, true);
  assert.equal(custSession.role, 'customer');
  assert.equal(canAccessCustomerPortal(custSession), true);
  assert.equal(canAccessAdminPortal(custSession), false);

  const persistedRaw = store.getItem(DEMO_SESSION_STORAGE_KEY) || '';
  assert.equal(persistedRaw.includes('any-pass-123'), false);

  const pendingDist = await auth.switchDemoPersona('dist_pending_kyc');
  assert.equal(pendingDist.role, 'distributor_applicant');
  assert.equal(pendingDist.activeDistributorId, 'dist-003');
  assert.equal(canAccessDistributorPortal(pendingDist), true);

  const loggedOut = await auth.logout();
  assert.equal(loggedOut.isAuthenticated, false);
  assert.equal(loggedOut.role, 'public_visitor');
});

test('permissions enforce duty separation between ops_staff, kyc_reviewer, finance_reviewer, and admin', () => {
  assert.equal(canManageOrders('ops_staff'), true);
  assert.equal(canReviewKyc('ops_staff'), false);
  assert.equal(canApproveCashback('ops_staff'), false);
  assert.equal(canManageUsersRoles('ops_staff'), false);

  assert.equal(canReviewKyc('kyc_reviewer'), true);
  assert.equal(canApproveCashback('kyc_reviewer'), false);
  assert.equal(canManageOrders('kyc_reviewer'), false);

  assert.equal(canApproveCashback('finance_reviewer'), true);
  assert.equal(canReviewKyc('finance_reviewer'), false);

  assert.equal(canManageOrders('admin'), true);
  assert.equal(canReviewKyc('admin'), true);
  assert.equal(canApproveCashback('admin'), true);
  assert.equal(canManageUsersRoles('admin'), true);
});

test('LocalStorageMockAdapter handles checkout outcomes, refund cashback auto-reversal, validation, and simulated write errors', async () => {
  const store = createMemoryStorage();
  const svc = new LocalStorageMockAdapter(store, 0);
  const seed = createSeedBusinessState();

  // Simulated failure flag triggers once then resets
  svc.setSimulateNextError(true);
  await assert.rejects(
    () => svc.toggleProductPublished(seed, seed.products[0].id, 'tester'),
    /Simulated service communication error/
  );
  const toggled = await svc.toggleProductPublished(seed, seed.products[0].id, 'tester');
  assert.equal(toggled.products[0].published, !seed.products[0].published);

  const auth = new DemoAuthAdapter(store, 0);
  const guestSession = auth.getSession();
  const distSession = await auth.switchDemoPersona('dist_active');

  // Failed payment preserves cart and records Cancelled order
  const failedCheckout = await svc.placeOrder(
    seed,
    {
      channel: 'retail_customer',
      fullName: 'Adaobi Okafor',
      email: 'adaobi@example.ng',
      phone: '+2348035550142',
      street: '14 Allen Avenue',
      city: 'Ikeja',
      state: 'Lagos',
      deliveryMethod: 'Courier Delivery (Illustrative)',
      paymentOutcome: 'failed',
    },
    guestSession
  );
  assert.equal(failedCheckout.order.status, 'Cancelled');
  assert.equal(failedCheckout.order.paymentStatus, 'Failed');
  assert.equal(failedCheckout.nextState.cart.length, seed.cart.length);

  // Successful distributor checkout clears cart & creates Estimated cashback entry
  const distCheckout = await svc.placeOrder(
    seed,
    {
      channel: 'distributor_own_purchase',
      fullName: 'Chioma Adeyemi',
      email: 'chioma@example.ng',
      phone: '+2348025550111',
      street: 'Lagos Pickup Hub',
      city: 'Ikeja',
      state: 'Lagos',
      deliveryMethod: 'Lagos Hub Pickup (Illustrative)',
      paymentOutcome: 'success',
    },
    distSession
  );
  assert.equal(distCheckout.order.status, 'Processing');
  assert.equal(distCheckout.nextState.cart.length, 0);
  const linkedCashback = distCheckout.nextState.cashbackLedger.find(
    (c) => c.orderReference === distCheckout.order.reference
  );
  assert.ok(linkedCashback);
  assert.equal(linkedCashback?.status, 'Estimated');

  // Refund requires audit reason and automatically reverses linked cashback
  await assert.rejects(
    () =>
      svc.transitionOrderStatus(
        distCheckout.nextState,
        distCheckout.order.id,
        'Refunded',
        'no',
        'admin@naturefield.example'
      ),
    /audit reason is required/i
  );

  const afterRefund = await svc.transitionOrderStatus(
    distCheckout.nextState,
    distCheckout.order.id,
    'Refunded',
    'Customer returned unopened pack',
    'admin@naturefield.example'
  );
  const reversedCashback = afterRefund.cashbackLedger.find(
    (c) => c.orderReference === distCheckout.order.reference
  );
  assert.equal(reversedCashback?.status, 'Reversed');

  // Invalid sponsor code rejected cleanly on application submission
  await assert.rejects(
    () =>
      svc.submitApplication(seed, {
        applicantName: 'Bisi',
        businessName: 'Bisi Hair',
        email: 'bisi@example.ng',
        phone: '+2348090001111',
        territoryState: 'Lagos',
        city: 'Yaba',
        channelFocus: 'Salon retail',
        sponsorCodeUsed: 'DOES-NOT-EXIST',
      }),
    /Sponsor code/
  );
});
