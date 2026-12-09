const DEMO_ROUTE_OVERRIDES: Record<string, string> = {
  '/learn/:slug': '/learn/moisture-retention-loc-guide',
  '/shop/category/:slug': '/shop/category/Hair%20Shampoo',
  '/product/:slug': '/product/nature-field-12-in-1-scalp-spray',
  '/checkout/confirmation/:ref': '/checkout/confirmation/NF-ORD-2026-1042',
  '/account/orders/:ref': '/account/orders/NF-ORD-2026-1042',
  '/distributor/orders/:ref': '/distributor/orders/NF-DST-2026-2011',
  '/distributor/referrals/:id': '/distributor/referrals/ref-01',
  '/extensions/wholesale-product/:id': '/extensions/wholesale-product/nf-prod-01',
};

export function resolveRunnableRoute(pattern: string): string {
  return DEMO_ROUTE_OVERRIDES[pattern] ?? pattern;
}
