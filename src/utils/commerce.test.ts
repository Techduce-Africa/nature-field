import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SEED_APPLICATIONS,
  SEED_CASHBACK_LEDGER,
  SEED_DISTRIBUTORS,
  SEED_KYC_RECORDS,
  SEED_ORDERS,
  SEED_PRODUCTS,
  SEED_PROFILE,
  SEED_REFERRALS,
  SEED_TICKETS,
} from '../data/mockData';
import {
  addCartItem,
  aggregateDistinctCustomers,
  buildAdminTriageQueue,
  buildDistributorTriageQueue,
  calculateCartSummary,
  filterAndSortProducts,
  formatNgn,
  getStartingPriceNgn,
  removeCartItem,
  scopeDistributorApplications,
  scopeDistributorCashback,
  scopeDistributorOrders,
  scopeDistributorReferrals,
  summarizeCashbackByStatus,
  updateCartItemQty,
  validateSponsorAssignment,
} from './commerce';
import {
  validateCheckoutForm,
  validateContactForm,
  validateDistributorApplication,
} from './validation';

test('formatNgn formats Nigerian Naira cleanly without decimals', () => {
  assert.equal(formatNgn(4500), '₦4,500');
  assert.equal(formatNgn(16300), '₦16,300');
});

test('filterAndSortProducts filters by category, search query, stock, and price sorting', () => {
  const shampoos = filterAndSortProducts(SEED_PRODUCTS, { category: 'Hair Shampoo' });
  assert.equal(shampoos.length, 3);

  const inStockShampoos = filterAndSortProducts(SEED_PRODUCTS, {
    category: 'Hair Shampoo',
    inStockOnly: true,
  });
  assert.equal(inStockShampoos.length, 3);
  assert.equal(inStockShampoos[0].slug, 'nature-field-shampoo');

  const queryMatches = filterAndSortProducts(SEED_PRODUCTS, { query: '0003-6' });
  assert.equal(queryMatches.length, 1);
  assert.equal(queryMatches[0].id, 'nf-prod-02');

  const sortedAsc = filterAndSortProducts(SEED_PRODUCTS, { sortBy: 'price-asc' });
  assert.ok(
    sortedAsc[0].variants[0].illustrativePriceNgn <=
      sortedAsc[sortedAsc.length - 1].variants[0].illustrativePriceNgn
  );
});

test('Cart operations add, increment, update, remove, and compute pickup vs courier delivery totals', () => {
  let cart = addCartItem([], 'nf-prod-01', 'v-01-100g', 2);
  cart = addCartItem(cart, 'nf-prod-01', 'v-01-100g', 1);
  cart = addCartItem(cart, 'nf-prod-02', 'v-02-100ml', 1);
  assert.equal(cart.length, 2);
  assert.equal(cart[0].quantity, 3);

  const courierSummary = calculateCartSummary(cart, SEED_PRODUCTS, 'Courier Delivery (Illustrative)');
  assert.equal(courierSummary.itemCount, 4);
  assert.equal(courierSummary.subtotalNgn, 3500 * 3 + 3500);
  assert.equal(courierSummary.deliveryFeeNgn, 2500);
  assert.equal(courierSummary.totalNgn, 16500);

  const pickupSummary = calculateCartSummary(cart, SEED_PRODUCTS, 'Lagos Hub Pickup (Illustrative)');
  assert.equal(pickupSummary.deliveryFeeNgn, 0);
  assert.equal(pickupSummary.totalNgn, 14000);

  cart = updateCartItemQty(cart, 'nf-prod-01', 'v-01-100g', 0);
  assert.equal(cart.length, 1);
  cart = removeCartItem(cart, 'nf-prod-02', 'v-02-100ml');
  assert.equal(cart.length, 0);
  assert.equal(calculateCartSummary(cart, SEED_PRODUCTS).totalNgn, 0);
});

test('unpriced options do not make configured catalogue products appear free', () => {
  const product = { ...SEED_PRODUCTS[0], category: 'Local QA scenarios', variants: [
    { ...SEED_PRODUCTS[0].variants[0], illustrativePriceNgn: 0, retailAvailable: false },
    { ...SEED_PRODUCTS[0].variants[1], illustrativePriceNgn: 1250, retailAvailable: true },
  ] };
  assert.equal(getStartingPriceNgn(product), 1250);
  assert.equal(filterAndSortProducts([product], { maxPriceNgn: 1000 }).length, 0);
  assert.equal(filterAndSortProducts([product], { category: 'Local QA scenarios' }).length, 1);
});

test('summarizeCashbackByStatus keeps Estimated, Pending, Approved, and Reversed distinct', () => {
  const totals = summarizeCashbackByStatus(SEED_CASHBACK_LEDGER);
  assert.equal(totals.Approved, 1840);
  assert.equal(totals.Estimated, 870);
  assert.equal(totals.Pending, 620);
  assert.equal(totals.Reversed, 540);
});

test('validateSponsorAssignment rejects self-referral and circular chains', () => {
  const directory = SEED_DISTRIBUTORS.map((d) => ({
    distributorCode: d.sampleReferralCode,
    sponsorCode: d.sponsorCode,
  }));

  const selfRef = validateSponsorAssignment('NF-DIST-001-SAMPLE', 'NF-DIST-001-SAMPLE', directory);
  assert.equal(selfRef.valid, false);

  const cycleRef = validateSponsorAssignment('NF-DIST-001-SAMPLE', 'NF-DIST-128-SAMPLE', directory);
  assert.equal(cycleRef.valid, false);

  const cleanRef = validateSponsorAssignment('NF-DIST-NEW-999', 'NF-DIST-114-SAMPLE', directory);
  assert.equal(cleanRef.valid, true);
});

test('Form validations catch missing/malformed inputs and pass clean payloads', () => {
  const badCheckout = validateCheckoutForm({
    fullName: '',
    email: 'not-an-email',
    phone: '123',
    street: '',
    city: '',
    state: '',
    deliveryMethod: 'Courier Delivery (Illustrative)',
  });
  assert.equal(badCheckout.valid, false);
  assert.ok(badCheckout.errors.fullName && badCheckout.errors.email && badCheckout.errors.street);

  const goodPickupCheckout = validateCheckoutForm({
    fullName: 'Adaobi Okafor',
    email: 'adaobi@example.ng',
    phone: '+2348035550142',
    street: '',
    city: '',
    state: '',
    deliveryMethod: 'Lagos Hub Pickup (Illustrative)',
  });
  assert.equal(goodPickupCheckout.valid, true);

  const badApp = validateDistributorApplication({
    applicantName: 'Tolu',
    businessName: 'Studio',
    email: 'tolu@example.ng',
    phone: '+2348055550191',
    territoryState: 'Oyo',
    city: 'Ibadan',
    channelFocus: 'Salon retail',
    acceptedConsent: false,
  });
  assert.equal(badApp.valid, false);
  assert.ok(badApp.errors.acceptedConsent);

  const badContact = validateContactForm({
    name: 'Visitor',
    email: 'visitor@example.ng',
    subject: 'Order help',
    message: 'Too short',
  });
  assert.equal(badContact.valid, false);
});

test('aggregateDistinctCustomers merges retail checkout orders with registered profile', () => {
  const customers = aggregateDistinctCustomers(SEED_ORDERS, SEED_PROFILE);
  assert.ok(customers.length >= 1);
  const profileRow = customers.find((c) => c.email.toLowerCase() === SEED_PROFILE.email.toLowerCase());
  assert.ok(profileRow);
  assert.equal(profileRow?.source, 'Registered Profile');
  assert.ok((profileRow?.orderCount ?? 0) >= 1);
});

test('Distributor scoping isolates own purchases, cashback ledger, and downline referrals', () => {
  const activeDist = SEED_DISTRIBUTORS[0];
  const pendingDist = SEED_DISTRIBUTORS[2];

  const activeOrders = scopeDistributorOrders(SEED_ORDERS, activeDist.id);
  assert.ok(activeOrders.every((o) => o.customerId === activeDist.id));

  const pendingCashback = scopeDistributorCashback(SEED_CASHBACK_LEDGER, pendingDist.id);
  assert.ok(pendingCashback.every((c) => c.distributorId === pendingDist.id));

  const activeRefs = scopeDistributorReferrals(SEED_REFERRALS, activeDist);
  assert.ok(activeRefs.length >= 1);
});

test('distributor application scoping exposes only explicitly linked demo records for all four accounts', () => {
  const expectedApplicationIdsByDistributor: Record<string, string[]> = {
    'dist-001': ['app-003'],
    'dist-002': [],
    'dist-003': [],
    'dist-004': [],
  };

  for (const [distributorId, expectedIds] of Object.entries(expectedApplicationIdsByDistributor)) {
    assert.deepEqual(
      scopeDistributorApplications(SEED_APPLICATIONS, distributorId).map((application) => application.id),
      expectedIds
    );
  }
  assert.deepEqual(scopeDistributorApplications(SEED_APPLICATIONS, ''), []);
});

test('Triage queue builders surface pending operations, KYC compliance, and finance exceptions', () => {
  const adminQueue = buildAdminTriageQueue({
    orders: SEED_ORDERS,
    applications: SEED_APPLICATIONS,
    kycRecords: SEED_KYC_RECORDS,
    distributors: SEED_DISTRIBUTORS,
    cashbackLedger: SEED_CASHBACK_LEDGER,
    tickets: SEED_TICKETS,
  });
  assert.ok(adminQueue.length >= 3);
  assert.ok(adminQueue.some((i) => i.targetRoute === '/admin/orders'));
  assert.ok(adminQueue.some((i) => i.targetRoute === '/admin/kyc-review'));

  const suspendedQueue = buildDistributorTriageQueue(
    SEED_DISTRIBUTORS[3],
    SEED_ORDERS,
    SEED_KYC_RECORDS
  );
  assert.ok(suspendedQueue.some((i) => i.severity === 'critical'));
});

