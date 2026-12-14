import { isDeveloperPreview } from '../../app/router';

export interface DevDistributorAccount { email: string; password: string; label: string; description: string }

declare const __NF_DEV_ACCOUNTS__: (Record<'admin' | 'customer' | 'distributor', { email: string; password: string }>
  & { distributorScenarios?: DevDistributorAccount[] }) | null;

// Local test accounts exist only in the connected Vite dev server; production builds define this as null.
export function devAccount(portal: 'admin' | 'customer' | 'distributor') {
  if (typeof __NF_DEV_ACCOUNTS__ === 'undefined' || !__NF_DEV_ACCOUNTS__) return null;
  return isDeveloperPreview(window.location.search) ? __NF_DEV_ACCOUNTS__[portal] ?? null : null;
}

export function devDistributorAccounts(): DevDistributorAccount[] {
  const primary = devAccount('distributor');
  if (!primary) return [];
  return [{ ...primary, label: 'Existing distributor - orders and history', description: 'The original local distributor account with wholesale orders and recorded activity.' },
    ...(__NF_DEV_ACCOUNTS__?.distributorScenarios ?? [])];
}
