import {
  CartItem,
  CashbackEntry,
  CashbackStatus,
  ChartSeriesPoint,
  CustomerProfile,
  DashboardTriageItem,
  DistributorAccount,
  DistributorApplication,
  KycDocumentRecord,
  Order,
  Product,
  ProductVariant,
  ReferralRecord,
  SupportTicket,
} from '../types';

export type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'name-asc';

export interface ProductFilterCriteria {
  query?: string;
  category?: string;
  hairNeed?: string;
  inStockOnly?: boolean;
  maxPriceNgn?: number;
  sortBy?: SortOption;
  includeUnpublished?: boolean;
}

export function formatNgn(amount: number): string {
  const rounded = Math.round(Number.isFinite(amount) ? amount : 0);
  return `₦${rounded.toLocaleString('en-NG')}`;
}

export function getDefaultVariant(product: Product): ProductVariant {
  return product.variants.find((v) => v.inStock) ?? product.variants[0];
}

export function getStartingPriceNgn(product: Product): number {
  if (product.variants.length === 0) return 0;
  const priced = product.variants.filter(v => v.retailAvailable !== false);
  return priced.length ? Math.min(...priced.map(v => v.illustrativePriceNgn)) : 0;
}

export function isProductAvailable(product: Product): boolean {
  return product.variants.some((v) => v.inStock);
}

export function filterAndSortProducts(
  products: Product[],
  criteria: ProductFilterCriteria
): Product[] {
  const query = (criteria.query ?? '').trim().toLowerCase();

  const filtered = products.filter((product) => {
    if (!criteria.includeUnpublished && !product.published) return false;

    if (criteria.category && criteria.category !== 'All' && product.category !== criteria.category) {
      return false;
    }

    if (
      criteria.hairNeed &&
      criteria.hairNeed !== 'All' &&
      !product.hairNeeds.includes(criteria.hairNeed)
    ) {
      return false;
    }

    if (criteria.inStockOnly && !isProductAvailable(product)) {
      return false;
    }

    if (
      typeof criteria.maxPriceNgn === 'number' &&
      criteria.maxPriceNgn > 0 &&
      getStartingPriceNgn(product) > criteria.maxPriceNgn
    ) {
      return false;
    }

    if (query) {
      const haystack = [
        product.name,
        product.category,
        product.shortSummary,
        ...product.hairNeeds,
        ...product.variants.map((v) => v.sku),
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    return true;
  });

  const sortBy = criteria.sortBy ?? 'featured';
  return [...filtered].sort((a, b) => {
    if (sortBy === 'price-asc') {
      return getStartingPriceNgn(a) - getStartingPriceNgn(b);
    }
    if (sortBy === 'price-desc') {
      return getStartingPriceNgn(b) - getStartingPriceNgn(a);
    }
    if (sortBy === 'name-asc') {
      return a.name.localeCompare(b.name);
    }
    if (a.featured !== b.featured) {
      return a.featured ? -1 : 1;
    }
    return a.name.localeCompare(b.name);
  });
}

export function addCartItem(
  cart: CartItem[],
  productId: string,
  variantId: string,
  quantity: number
): CartItem[] {
  const safeQty = Math.max(1, Math.min(99, Math.floor(quantity)));
  const idx = cart.findIndex(
    (item) => item.productId === productId && item.variantId === variantId
  );
  if (idx === -1) {
    return [...cart, { productId, variantId, quantity: safeQty }];
  }
  return cart.map((item, i) =>
    i === idx ? { ...item, quantity: Math.min(99, item.quantity + safeQty) } : item
  );
}

export function updateCartItemQty(
  cart: CartItem[],
  productId: string,
  variantId: string,
  quantity: number
): CartItem[] {
  if (quantity <= 0) {
    return removeCartItem(cart, productId, variantId);
  }
  const safeQty = Math.min(99, Math.floor(quantity));
  return cart.map((item) =>
    item.productId === productId && item.variantId === variantId
      ? { ...item, quantity: safeQty }
      : item
  );
}

export function removeCartItem(
  cart: CartItem[],
  productId: string,
  variantId: string
): CartItem[] {
  return cart.filter(
    (item) => !(item.productId === productId && item.variantId === variantId)
  );
}

export interface CartSummaryLine {
  product: Product;
  variant: ProductVariant;
  quantity: number;
  lineTotalNgn: number;
}

export interface CartSummaryResult {
  lines: CartSummaryLine[];
  itemCount: number;
  subtotalNgn: number;
  deliveryFeeNgn: number;
  totalNgn: number;
}

export function calculateCartSummary(
  cart: CartItem[],
  products: Product[],
  deliveryMethod: 'Courier Delivery (Illustrative)' | 'Lagos Hub Pickup (Illustrative)' = 'Courier Delivery (Illustrative)'
): CartSummaryResult {
  const lines: CartSummaryLine[] = [];

  for (const item of cart) {
    const product = products.find((p) => p.id === item.productId);
    if (!product) continue;
    const variant = product.variants.find((v) => v.id === item.variantId);
    if (!variant) continue;
    const quantity = Math.max(1, item.quantity);
    lines.push({
      product,
      variant,
      quantity,
      lineTotalNgn: variant.illustrativePriceNgn * quantity,
    });
  }

  const itemCount = lines.reduce((sum, l) => sum + l.quantity, 0);
  const subtotalNgn = lines.reduce((sum, l) => sum + l.lineTotalNgn, 0);
  const deliveryFeeNgn =
    itemCount === 0
      ? 0
      : deliveryMethod === 'Lagos Hub Pickup (Illustrative)'
        ? 0
        : 2500;

  return {
    lines,
    itemCount,
    subtotalNgn,
    deliveryFeeNgn,
    totalNgn: subtotalNgn + deliveryFeeNgn,
  };
}

export function summarizeCashbackByStatus(
  entries: CashbackEntry[]
): Record<CashbackStatus, number> {
  const totals: Record<CashbackStatus, number> = {
    Estimated: 0,
    Pending: 0,
    Approved: 0,
    Reversed: 0,
  };
  for (const entry of entries) {
    totals[entry.status] += entry.illustrativeAmountNgn;
  }
  return totals;
}

export interface SponsorRelation {
  distributorCode: string;
  sponsorCode?: string;
}

export function validateSponsorAssignment(
  childCode: string,
  proposedSponsorCode: string,
  directory: SponsorRelation[]
): { valid: boolean; reason?: string } {
  const child = childCode.trim().toUpperCase();
  const sponsor = proposedSponsorCode.trim().toUpperCase();

  if (!child || !sponsor) {
    return { valid: false, reason: 'Both distributor code and sponsor code are required.' };
  }
  if (child === sponsor) {
    return { valid: false, reason: 'Self-referral is blocked by policy.' };
  }

  const parentMap = new Map<string, string>();
  for (const row of directory) {
    if (row.sponsorCode) {
      parentMap.set(row.distributorCode.toUpperCase(), row.sponsorCode.toUpperCase());
    }
  }

  let cursor: string | undefined = sponsor;
  const visited = new Set<string>([child]);
  let depth = 0;

  while (cursor && depth < 20) {
    if (visited.has(cursor)) {
      return { valid: false, reason: 'Circular sponsor relationship (cycle) detected and blocked.' };
    }
    visited.add(cursor);
    cursor = parentMap.get(cursor);
    depth += 1;
  }

  return { valid: true };
}

export interface DistinctCustomerSummary {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  orderCount: number;
  paidSpendNgn: number;
  lastOrderDate: string;
  source: 'Registered Profile' | 'Checkout Customer';
}

export function aggregateDistinctCustomers(
  orders: Order[],
  profile: CustomerProfile
): DistinctCustomerSummary[] {
  const byEmail = new Map<string, DistinctCustomerSummary>();

  byEmail.set(profile.email.toLowerCase(), {
    id: profile.id,
    fullName: profile.fullName,
    email: profile.email,
    phone: profile.phone,
    orderCount: 0,
    paidSpendNgn: 0,
    lastOrderDate: profile.accountCreatedAt,
    source: 'Registered Profile',
  });

  for (const order of orders) {
    if (order.channel !== 'retail_customer') continue;
    const key = order.customerEmail.trim().toLowerCase();
    const existing = byEmail.get(key);
    const isPaid = order.paymentStatus === 'Paid (Simulated)';
    const orderDay = order.createdAt.slice(0, 10);

    if (existing) {
      existing.orderCount += 1;
      if (isPaid) existing.paidSpendNgn += order.totalNgn;
      if (orderDay > existing.lastOrderDate) existing.lastOrderDate = orderDay;
    } else {
      byEmail.set(key, {
        id: order.customerId || `cust-${key}`,
        fullName: order.customerName,
        email: order.customerEmail,
        phone: order.customerPhone,
        orderCount: 1,
        paidSpendNgn: isPaid ? order.totalNgn : 0,
        lastOrderDate: orderDay,
        source: 'Checkout Customer',
      });
    }
  }

  return Array.from(byEmail.values()).sort((a, b) =>
    b.lastOrderDate.localeCompare(a.lastOrderDate)
  );
}

export function scopeDistributorOrders(orders: Order[], distributorId: string): Order[] {
  return orders.filter(
    (o) => o.channel === 'distributor_own_purchase' && o.customerId === distributorId
  );
}

export function scopeDistributorApplications(
  applications: DistributorApplication[],
  distributorId: string
): DistributorApplication[] {
  if (!distributorId) return [];
  return applications.filter((application) => application.distributorAccountId === distributorId);
}

export function scopeDistributorCashback(
  entries: CashbackEntry[],
  distributorId: string
): CashbackEntry[] {
  return entries.filter((e) => e.distributorId === distributorId);
}

export function scopeDistributorReferrals(
  referrals: ReferralRecord[],
  distributor: DistributorAccount
): ReferralRecord[] {
  const myCode = distributor.sampleReferralCode.toUpperCase();
  const direct = referrals.filter((r) => r.sponsorCode.toUpperCase() === myCode);
  const directCodes = new Set(direct.map((r) => r.referralCode.toUpperCase()));
  const level2Plus = referrals.filter(
    (r) => r.sponsorCode.toUpperCase() !== myCode && directCodes.has(r.sponsorCode.toUpperCase())
  );
  return [...direct, ...level2Plus];
}

export function scopeDistributorTickets(
  tickets: SupportTicket[],
  distributorName: string
): SupportTicket[] {
  const clean = distributorName.trim().toLowerCase();
  return tickets.filter(
    (t) => t.requesterRole === 'distributor' && t.requesterName.trim().toLowerCase() === clean
  );
}

export function buildAdminTriageQueue(params: {
  orders: Order[];
  applications: DistributorApplication[];
  kycRecords: KycDocumentRecord[];
  distributors: DistributorAccount[];
  cashbackLedger: CashbackEntry[];
  tickets: SupportTicket[];
}): DashboardTriageItem[] {
  const items: DashboardTriageItem[] = [];

  const pendingOrders = params.orders.filter(
    (o) => o.paymentStatus === 'Pending' || o.status === 'Pending Verification'
  ).length;
  if (pendingOrders > 0) {
    items.push({
      id: 'tri-orders',
      severity: 'critical',
      category: 'Orders & Payments',
      title: 'Orders Awaiting Verification',
      detail: 'Payment pending or awaiting operations confirmation before dispatch.',
      count: pendingOrders,
      actionLabel: 'Inspect Orders',
      targetRoute: '/admin/orders',
    });
  }

  const pendingKyc = params.kycRecords.filter(
    (k) => k.status === 'Pending Review' || k.status === 'Correction Requested'
  ).length;
  if (pendingKyc > 0) {
    items.push({
      id: 'tri-kyc',
      severity: 'critical',
      category: 'Compliance / KYC',
      title: 'KYC Records Requiring Reviewer Action',
      detail: 'Protected verification metadata waiting approval or correction follow-up.',
      count: pendingKyc,
      actionLabel: 'Open KYC Queue',
      targetRoute: '/admin/kyc-review',
    });
  }

  const pendingApps = params.applications.filter(
    (a) => a.status === 'Pending Review' || a.status === 'Correction Requested'
  ).length;
  if (pendingApps > 0) {
    items.push({
      id: 'tri-apps',
      severity: 'warning',
      category: 'Onboarding',
      title: 'Distributor Applications Open',
      detail: 'New applications or applicant corrections awaiting onboarding review.',
      count: pendingApps,
      actionLabel: 'Review Applications',
      targetRoute: '/admin/applications',
    });
  }

  const pendingCashback = params.cashbackLedger.filter((c) => c.status === 'Pending').length;
  if (pendingCashback > 0) {
    items.push({
      id: 'tri-cashback',
      severity: 'warning',
      category: 'Finance',
      title: 'Cashback Entries Pending Finance Approval',
      detail: 'Pending ledger rows awaiting separated Finance Reviewer sign-off.',
      count: pendingCashback,
      actionLabel: 'Review Ledger',
      targetRoute: '/admin/cashback-approvals',
    });
  }

  const unverifiedTickets = params.tickets.filter(
    (t) => t.status === 'Logged (CRM Unverified)'
  ).length;
  if (unverifiedTickets > 0) {
    items.push({
      id: 'tri-crm',
      severity: 'info',
      category: 'DuceCRM Health',
      title: 'Support Enquiries Queued Locally',
      detail: 'CRM API entitlement unverified; inspect local enquiry log & system health.',
      count: unverifiedTickets,
      actionLabel: 'Audit Health',
      targetRoute: '/admin/audit',
    });
  }

  return items;
}

export function buildDistributorTriageQueue(
  distributor: DistributorAccount,
  orders: Order[],
  kycRecords: KycDocumentRecord[]
): DashboardTriageItem[] {
  const items: DashboardTriageItem[] = [];

  if (distributor.status === 'Suspended') {
    items.push({
      id: 'dist-tri-suspended',
      severity: 'critical',
      category: 'Account Status',
      title: 'Partner Account Currently Suspended',
      detail: 'Review compliance/KYC feedback and contact Partner Support to resolve suspension.',
      count: 1,
      actionLabel: 'Contact Support',
      targetRoute: '/distributor/support',
    });
  }

  if (distributor.kycStatus !== 'Approved') {
    const myKycCount = kycRecords.filter(
      (k) => k.distributorId === distributor.id && k.status !== 'Approved'
    ).length;
    items.push({
      id: 'dist-tri-kyc',
      severity: distributor.kycStatus === 'Correction Requested' ? 'critical' : 'warning',
      category: 'Verification / KYC',
      title: `KYC Status: ${distributor.kycStatus}`,
      detail: 'Complete or update your identification/CAC document reference for full partner standing.',
      count: Math.max(1, myKycCount),
      actionLabel: 'Update KYC',
      targetRoute: '/distributor/kyc',
    });
  }

  const pendingMyOrders = orders.filter(
    (o) =>
      o.customerId === distributor.id &&
      (o.paymentStatus === 'Pending' || o.status === 'Pending Verification')
  ).length;
  if (pendingMyOrders > 0) {
    items.push({
      id: 'dist-tri-ord',
      severity: 'warning',
      category: 'Own Purchases',
      title: 'Orders Awaiting Payment Confirmation',
      detail: 'Pending orders do not accrue verified partner attribution until confirmed.',
      count: pendingMyOrders,
      actionLabel: 'View Orders',
      targetRoute: '/distributor/orders',
    });
  }

  return items;
}

export function buildOrderChannelTrendSeries(orders: Order[]): ChartSeriesPoint[] {
  const buckets = new Map<string, { retail: number; distributor: number }>();
  const ordered = [...orders].sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  for (const order of ordered) {
    const label = order.createdAt.slice(5, 10);
    const cur = buckets.get(label) ?? { retail: 0, distributor: 0 };
    if (order.channel === 'distributor_own_purchase') {
      cur.distributor += order.totalNgn;
    } else {
      cur.retail += order.totalNgn;
    }
    buckets.set(label, cur);
  }

  return Array.from(buckets.entries())
    .slice(-6)
    .map(([label, vals]) => ({
      label,
      primaryValue: vals.retail,
      secondaryValue: vals.distributor,
    }));
}

