export interface QuoteOffer { packSize: number; minPacks: number; packPriceMinor: number; active: boolean }
export interface QuoteLineInput {
  variantId: string; sku: string; productName: string; variantName: string; packs: number;
  productActive: boolean; variantActive: boolean; available: number; offer: QuoteOffer | null;
}
export interface QuoteLine extends QuoteLineInput { units: number; lineTotalMinor: number; issues: string[] }
export interface Quote {
  lines: QuoteLine[]; totalPacks: number; totalUnits: number; subtotalMinor: number;
  minOrderMinor: number | null; issues: string[]; canSubmit: boolean;
}

export const MAX_STORED_INTEGER = 2_147_483_647;

export function wholesaleQuote(inputs: QuoteLineInput[], settings: { enabled: boolean; minOrderMinor: number | null },
  tier: { active: boolean } | null): Quote {
  const issues: string[] = [];
  if (!settings.enabled) issues.push('Wholesale ordering is not enabled.');
  if (!tier) issues.push('Your account has not been assigned a wholesale tier.');
  else if (!tier.active) issues.push('Your wholesale tier is inactive.');
  const lines = inputs.map(input => {
    const lineIssues: string[] = [];
    const offer = input.offer?.active ? input.offer : null;
    if (!input.productActive || !input.variantActive) lineIssues.push('No longer available.');
    if (!offer) lineIssues.push('No wholesale terms are set for your tier.');
    if (!Number.isSafeInteger(input.packs) || input.packs < 1) lineIssues.push('Enter a whole number of packs.');
    else if (offer && input.packs < offer.minPacks) lineIssues.push(`Minimum order is ${offer.minPacks} packs.`);
    const units = offer ? input.packs * offer.packSize : 0;
    if (offer && units > input.available) {
      lineIssues.push(input.available < (offer.packSize ?? 1) ? 'Out of stock.'
        : `Only ${Math.floor(input.available / offer.packSize)} packs available.`);
    }
    const lineTotalMinor = offer ? input.packs * offer.packPriceMinor : 0;
    return { ...input, units, lineTotalMinor, issues: lineIssues };
  });
  const totalPacks = lines.reduce((sum, line) => sum + line.packs, 0);
  const totalUnits = lines.reduce((sum, line) => sum + line.units, 0);
  const subtotalMinor = lines.reduce((sum, line) => sum + line.lineTotalMinor, 0);
  if (!lines.length) issues.push('Your bulk cart is empty.');
  if (settings.minOrderMinor !== null && subtotalMinor < settings.minOrderMinor) {
    issues.push('The order is below the wholesale minimum order value.');
  }
  if (!Number.isSafeInteger(subtotalMinor) || subtotalMinor > MAX_STORED_INTEGER) issues.push('Order total is too large.');
  if (!Number.isSafeInteger(totalUnits) || totalUnits > MAX_STORED_INTEGER ||
      !Number.isSafeInteger(totalPacks) || totalPacks > MAX_STORED_INTEGER) issues.push('Order quantity is too large.');
  const canSubmit = !issues.length && lines.every(line => !line.issues.length);
  return { lines, totalPacks, totalUnits, subtotalMinor, minOrderMinor: settings.minOrderMinor, issues, canSubmit };
}

const transitions: Record<string, string[]> = {
  submitted: ['approved', 'rejected', 'cancelled'],
  approved: ['fulfilled', 'cancelled'],
  fulfilled: [], rejected: [], cancelled: [],
};

export function canTransition(from: string, to: string) {
  return transitions[from]?.includes(to) ?? false;
}
