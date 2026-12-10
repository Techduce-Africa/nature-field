import {
  SEED_ADDRESSES,
  SEED_APPLICATIONS,
  SEED_AUDIT_LOGS,
  SEED_BULK_ORDERS_X,
  SEED_CASHBACK_LEDGER,
  SEED_CMS_PAGES,
  SEED_DISTRIBUTORS,
  SEED_KYC_RECORDS,
  SEED_ORDERS,
  SEED_PRODUCTS,
  SEED_PROFILE,
  SEED_REFERRALS,
  SEED_STAFF_USERS,
  SEED_TICKETS,
  SEED_WHOLESALE_RULES_X,
} from '../data/mockData';
import { BusinessStateSnapshot } from './contracts';
import { DemoSession, PersistedBusinessState } from '../types';

export const BUSINESS_STATE_STORAGE_KEY = 'nf.v2.business_state';
export const DEMO_SESSION_STORAGE_KEY = 'nf.v2.demo_session';
export const BUSINESS_STATE_VERSION = 2 as const;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const memoryFallbackMap = new Map<string, string>();
const memoryFallbackStorage: StorageLike = {
  getItem: (key) => memoryFallbackMap.get(key) ?? null,
  setItem: (key, val) => {
    memoryFallbackMap.set(key, val);
  },
  removeItem: (key) => {
    memoryFallbackMap.delete(key);
  },
};

export function resolveBrowserStorage(): StorageLike {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }

  } catch {
    // Fallback gracefully in restricted environments or headless unit tests
  }
  return memoryFallbackStorage;
}

export function resolvePreviewStorage(): StorageLike {
  let session: StorageLike;
  try {
    session = window.sessionStorage;
  } catch (error) {
    console.warn('Preview storage is unavailable; changes will be kept in memory until reload.', error);
    session = memoryFallbackStorage;
  }
  return {
    getItem: key => session.getItem(`nf.preview.${key}`),
    setItem: (key, value) => session.setItem(`nf.preview.${key}`, value),
    removeItem: key => session.removeItem(`nf.preview.${key}`),
  };
}

function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function createSeedBusinessState(): PersistedBusinessState {
  return {
    version: BUSINESS_STATE_VERSION,
    updatedAt: new Date().toISOString(),
    products: deepClone(SEED_PRODUCTS),
    previewInventoryMovements: [],
    cart: [
      { productId: 'nf-prod-01', variantId: 'v-01-100g', quantity: 1 },
      { productId: 'nf-prod-02', variantId: 'v-02-100ml', quantity: 1 },
    ],
    orders: deepClone(SEED_ORDERS),
    profile: deepClone(SEED_PROFILE),
    addresses: deepClone(SEED_ADDRESSES),
    applications: deepClone(SEED_APPLICATIONS),
    distributors: deepClone(SEED_DISTRIBUTORS),
    kycRecords: deepClone(SEED_KYC_RECORDS),
    referrals: deepClone(SEED_REFERRALS),
    cashbackLedger: deepClone(SEED_CASHBACK_LEDGER),
    tickets: deepClone(SEED_TICKETS),
    cmsPages: deepClone(SEED_CMS_PAGES),
    staffUsers: deepClone(SEED_STAFF_USERS),
    auditLogs: deepClone(SEED_AUDIT_LOGS),
    wholesaleRulesX: deepClone(SEED_WHOLESALE_RULES_X),
    bulkOrdersX: deepClone(SEED_BULK_ORDERS_X),
  };
}

export function createDefaultDemoSession(): DemoSession {
  return {
    version: BUSINESS_STATE_VERSION,
    isAuthenticated: false,
    role: 'public_visitor',
    displayName: 'Public Visitor',
    identifier: '',
    loggedInAt: new Date().toISOString(),
  };
}

const FORBIDDEN_PERSIST_KEYS = new Set([
  'password',
  'passwordHash',
  'secret',
  'apiKey',
  'token',
  'cardNumber',
  'cvv',
  'pin',
  'rawDocumentFile',
  'documentBase64',
]);

export function sanitizeForStorage<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeForStorage(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (FORBIDDEN_PERSIST_KEYS.has(k)) continue;
      out[k] = sanitizeForStorage(v);
    }
    return out as T;
  }
  return value;
}

function isValidBusinessStateShape(candidate: unknown): candidate is PersistedBusinessState {
  if (!candidate || typeof candidate !== 'object') return false;
  const obj = candidate as Partial<PersistedBusinessState>;
  return (
    obj.version === BUSINESS_STATE_VERSION &&
    Array.isArray(obj.products) &&
    Array.isArray(obj.cart) &&
    Array.isArray(obj.orders) &&
    Boolean(obj.profile && typeof obj.profile.email === 'string') &&
    Array.isArray(obj.addresses) &&
    Array.isArray(obj.applications) &&
    Array.isArray(obj.distributors) &&
    Array.isArray(obj.kycRecords) &&
    Array.isArray(obj.referrals) &&
    Array.isArray(obj.cashbackLedger) &&
    Array.isArray(obj.tickets) &&
    Array.isArray(obj.cmsPages) &&
    Array.isArray(obj.staffUsers) &&
    Array.isArray(obj.auditLogs)
  );
}

function restoreKnownDemoApplicationOwners(state: PersistedBusinessState): PersistedBusinessState {
  const ownersByApplicationId = new Map<string, string>();
  for (const application of SEED_APPLICATIONS) {
    if (application.distributorAccountId) {
      ownersByApplicationId.set(application.id, application.distributorAccountId);
    }
  }
  let changed = false;
  const applications = state.applications.map((application) => {
    const ownerId = ownersByApplicationId.get(application.id);
    if (application.distributorAccountId || !ownerId) return application;
    changed = true;
    return { ...application, distributorAccountId: ownerId };
  });
  return changed ? { ...state, applications } : state;
}

function reconcileDemoCatalogue(state: PersistedBusinessState): PersistedBusinessState {
  const canonicalProducts = deepClone(SEED_PRODUCTS);
  const existingCanonicalProducts = state.products.filter((product) => !product.previewDraft);
  const needsRefresh =
    existingCanonicalProducts.length !== canonicalProducts.length ||
    existingCanonicalProducts.some((product) =>
      !canonicalProducts.some(
        (canonical) =>
          canonical.id === product.id &&
          canonical.slug === product.slug &&
          canonical.name === product.name &&
          canonical.category === product.category
      )
    );

  if (!needsRefresh) return state;

  const previewDrafts = state.products.filter((product) => product.previewDraft);
  const reconciledProducts = [...canonicalProducts, ...previewDrafts];
  const validCart = state.cart.filter((item) => {
    const product = reconciledProducts.find((candidate) => candidate.id === item.productId);
    return Boolean(product?.variants.some((variant) => variant.id === item.variantId));
  });

  return {
    ...state,
    products: reconciledProducts,
    cart: validCart,
  };
}

export function loadPersistedBusinessState(
  storage: StorageLike = resolveBrowserStorage()
): BusinessStateSnapshot {
  const raw = storage.getItem(BUSINESS_STATE_STORAGE_KEY);
  if (!raw) {
    const seed = createSeedBusinessState();
    savePersistedBusinessState(seed, storage);
    return { state: seed, recoveredFromCorruption: false };
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isValidBusinessStateShape(parsed)) {
      const recovered = createSeedBusinessState();
      savePersistedBusinessState(recovered, storage);
      return { state: recovered, recoveredFromCorruption: true };
    }
    const ownedState = restoreKnownDemoApplicationOwners(parsed);
    const state = reconcileDemoCatalogue(ownedState);
    if (state !== parsed) savePersistedBusinessState(state, storage);
    return { state, recoveredFromCorruption: false };
  } catch {
    const recovered = createSeedBusinessState();
    savePersistedBusinessState(recovered, storage);
    return { state: recovered, recoveredFromCorruption: true };
  }
}

export function savePersistedBusinessState(
  state: PersistedBusinessState,
  storage: StorageLike = resolveBrowserStorage()
): PersistedBusinessState {
  const sanitized = sanitizeForStorage({
    ...state,
    version: BUSINESS_STATE_VERSION,
    updatedAt: new Date().toISOString(),
  });
  storage.setItem(BUSINESS_STATE_STORAGE_KEY, JSON.stringify(sanitized));
  return sanitized;
}

export function resetPersistedBusinessState(
  storage: StorageLike = resolveBrowserStorage()
): PersistedBusinessState {
  storage.removeItem(BUSINESS_STATE_STORAGE_KEY);
  const seed = createSeedBusinessState();
  return savePersistedBusinessState(seed, storage);
}

export function loadDemoSession(
  storage: StorageLike = resolveBrowserStorage()
): DemoSession {
  const raw = storage.getItem(DEMO_SESSION_STORAGE_KEY);
  if (!raw) return createDefaultDemoSession();
  try {
    const parsed = JSON.parse(raw) as Partial<DemoSession>;
    if (
      parsed &&
      parsed.version === BUSINESS_STATE_VERSION &&
      typeof parsed.isAuthenticated === 'boolean' &&
      typeof parsed.role === 'string'
    ) {
      return {
        version: BUSINESS_STATE_VERSION,
        isAuthenticated: parsed.isAuthenticated,
        role: parsed.role,
        displayName: parsed.displayName || 'Demo User',
        identifier: parsed.identifier || '',
        activeDistributorId: parsed.activeDistributorId,
        staffUserId: parsed.staffUserId,
        loggedInAt: parsed.loggedInAt || new Date().toISOString(),
      };
    }
  } catch {
    // Ignore invalid session data
  }
  const fallback = createDefaultDemoSession();
  saveDemoSession(fallback, storage);
  return fallback;
}

export function saveDemoSession(
  session: DemoSession,
  storage: StorageLike = resolveBrowserStorage()
): DemoSession {
  const clean = sanitizeForStorage({
    ...session,
    version: BUSINESS_STATE_VERSION,
  });
  storage.setItem(DEMO_SESSION_STORAGE_KEY, JSON.stringify(clean));
  return clean;
}

export function clearDemoSession(
  storage: StorageLike = resolveBrowserStorage()
): DemoSession {
  storage.removeItem(DEMO_SESSION_STORAGE_KEY);
  return createDefaultDemoSession();
}
