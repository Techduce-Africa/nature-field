export const adminConsolePaths = ['/admin', '/admin/reports', '/admin/orders', '/admin/products', '/admin/inventory', '/admin/distributors',
  '/admin/wholesale', '/admin/content', '/admin/cms', '/admin/media', '/admin/activity', '/admin/applications',
  '/admin/retail-orders', '/admin/customers', '/admin/support', '/admin/finance', '/admin/settings', '/admin/store-settings', '/admin/cashback-ledger', '/admin/cashback-approvals',
  '/admin/enquiries', '/admin/user-management', '/admin/intelligence'];

export const distributorPaths = ['/distributor', '/distributor/wholesale', '/distributor/cart', '/distributor/orders', '/distributor/earnings',
  '/distributor/referrals', '/distributor/notifications', '/distributor/support', '/distributor/profile', '/distributor/cashback', '/distributor/cashback/history'];
export const isDistributorPath = (path: string) => distributorPaths.includes(path) || /^\/distributor\/orders\/[0-9a-f-]{36}$/.test(path);

export const customerPaths = ['/account', '/account/shop', '/account/cart', '/account/orders', '/account/addresses', '/account/notifications',
  '/account/support', '/account/profile'];
export const isCustomerPath = (path: string) => customerPaths.includes(path) || /^\/account\/orders\/[0-9a-f-]{36}$/.test(path);

// Screens backed by the real API. In Developer Mode these run against the local development
// database instead of fictional fixtures, so the simulation shows the current platform.
const connectedPreviewPaths = ['/account', '/account/profile', '/account/auth', '/distributor/auth', '/admin/auth', '/admin/foundation', '/learn',
  '/distributors/apply', '/distributor/application-status', '/shop', '/search', '/cart', '/checkout'];
export function isConnectedPreviewPath(pathname: string) {
  const path = pathname.replace(/\/+$/, '') || '/';
  const clean = path === '/admin/dashboard' ? '/admin' : path === '/distributor/dashboard' ? '/distributor'
    : path === '/customer/dashboard' ? '/account' : path;
  return adminConsolePaths.includes(clean) || isDistributorPath(clean) || isCustomerPath(clean) || /^\/admin\/(retail-orders|customers)\/[0-9a-f-]{36}$/.test(clean) || connectedPreviewPaths.includes(clean)
    || /^\/(learn|pages|product)\/[^/]+$/.test(clean) || /^\/shop\/category\/[^/]+$/.test(clean);
}
