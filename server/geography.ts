/** Nigeria geopolitical zones and state normalisation. */

export const NG_ZONES: Record<string, string[]> = {
  'South West':  ['Lagos', 'Ogun', 'Oyo', 'Osun', 'Ondo', 'Ekiti'],
  'South South': ['Rivers', 'Delta', 'Edo', 'Cross River', 'Akwa Ibom', 'Bayelsa'],
  'South East':  ['Anambra', 'Imo', 'Abia', 'Enugu', 'Ebonyi'],
  'North Central': ['Kogi', 'Kwara', 'Niger', 'Benue', 'Plateau', 'Nasarawa', 'FCT'],
  'North East':  ['Adamawa', 'Taraba', 'Gombe', 'Bauchi', 'Borno', 'Yobe'],
  'North West':  ['Kano', 'Kaduna', 'Katsina', 'Jigawa', 'Sokoto', 'Kebbi', 'Zamfara'],
};

const NG_STATE_SET = new Set(Object.values(NG_ZONES).flat().map(s => s.toLowerCase()));

// Common aliases and misspellings → canonical name
const STATE_ALIASES: Record<string, string> = {
  'fct': 'FCT', 'abuja': 'FCT', 'federal capital territory': 'FCT',
  'cross river state': 'Cross River', 'cross-river': 'Cross River',
  'akwa ibom state': 'Akwa Ibom',
  'rivers state': 'Rivers',
  'lagos state': 'Lagos',
  'delta state': 'Delta',
  'edo state': 'Edo',
  'ogun state': 'Ogun',
  'oyo state': 'Oyo',
  'osun state': 'Osun',
  'ondo state': 'Ondo',
  'ekiti state': 'Ekiti',
  'anambra state': 'Anambra',
  'imo state': 'Imo',
  'abia state': 'Abia',
  'enugu state': 'Enugu',
  'ebonyi state': 'Ebonyi',
  'bayelsa state': 'Bayelsa',
  'kogi state': 'Kogi',
  'kwara state': 'Kwara',
  'niger state': 'Niger',
  'benue state': 'Benue',
  'plateau state': 'Plateau',
  'nasarawa state': 'Nasarawa',
  'adamawa state': 'Adamawa',
  'taraba state': 'Taraba',
  'gombe state': 'Gombe',
  'bauchi state': 'Bauchi',
  'borno state': 'Borno',
  'yobe state': 'Yobe',
  'kano state': 'Kano',
  'kaduna state': 'Kaduna',
  'katsina state': 'Katsina',
  'jigawa state': 'Jigawa',
  'sokoto state': 'Sokoto',
  'kebbi state': 'Kebbi',
  'zamfara state': 'Zamfara',
};

/** Canonical state name, or null if unrecognised. */
export function normaliseState(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  const alias = STATE_ALIASES[lower];
  if (alias) return alias;
  // Direct case-insensitive match
  for (const zone of Object.values(NG_ZONES)) {
    for (const s of zone) {
      if (s.toLowerCase() === lower) return s;
    }
  }
  return null;
}

/** Geopolitical zone for a canonical Nigerian state, or null. */
export function zoneForState(state: string): string | null {
  for (const [zone, states] of Object.entries(NG_ZONES)) {
    if (states.includes(state)) return zone;
  }
  return null;
}

/** True if the state string resolves to a recognised Nigerian state. */
export function isNigerianState(state: string): boolean {
  if (!state) return false;
  return NG_STATE_SET.has(state.trim().toLowerCase()) || !!STATE_ALIASES[state.trim().toLowerCase()];
}

/** Classify a distributor's location. */
export function classifyLocation(state: string, country: string): {
  group: 'nigeria' | 'diaspora' | 'unassigned';
  canonicalState: string | null;
  zone: string | null;
  country: string;
} {
  const c = (country || 'NG').toUpperCase();
  if (!state && c === 'NG') return { group: 'unassigned', canonicalState: null, zone: null, country: c };
  if (c !== 'NG') return { group: 'diaspora', canonicalState: null, zone: null, country: c };
  const canon = normaliseState(state);
  if (!canon) return { group: 'unassigned', canonicalState: null, zone: null, country: c };
  return { group: 'nigeria', canonicalState: canon, zone: zoneForState(canon), country: c };
}

export const COUNTRY_NAMES: Record<string, string> = {
  GB: 'United Kingdom', US: 'United States', CA: 'Canada', AU: 'Australia',
  DE: 'Germany', FR: 'France', IT: 'Italy', ES: 'Spain', NL: 'Netherlands',
  ZA: 'South Africa', GH: 'Ghana', KE: 'Kenya', UG: 'Uganda', TZ: 'Tanzania',
  NG: 'Nigeria', IE: 'Ireland', SE: 'Sweden', NO: 'Norway', DK: 'Denmark',
  BE: 'Belgium', CH: 'Switzerland', AT: 'Austria', PT: 'Portugal', FI: 'Finland',
};

export function countryName(code: string): string {
  return COUNTRY_NAMES[code.toUpperCase()] ?? code;
}
