import { isDeveloperPreview } from '../app/router';
import { isConnectedPreviewPath } from '../features/console/paths';
import { foundationPath, type CustomerProfile, type FoundationDraft, type FoundationSession, type StaffDashboard } from './foundationContracts';

export class FoundationApiError extends Error {
  constructor(readonly status: number, message: string, readonly correlationId?: string) { super(message); }
}

const IMPERSONATE_KEY = 'nf_impersonate_token';
export function getImpersonationToken() { try { return sessionStorage.getItem(IMPERSONATE_KEY); } catch { return null; } }
export function setImpersonationToken(token: string) { try { sessionStorage.setItem(IMPERSONATE_KEY, token); } catch {} }
export function clearImpersonationToken() { try { sessionStorage.removeItem(IMPERSONATE_KEY); } catch {} }

export async function request(path: string, method = 'GET', data?: object, key?: string): Promise<unknown> {
  if (isDeveloperPreview(window.location.search) && !isConnectedPreviewPath(window.location.pathname)) {
    throw new FoundationApiError(403, 'Connected services are disabled in the local simulation.');
  }
  const headers: Record<string, string> = { 'X-NF-Request': 'foundation' };
  if (data) headers['Content-Type'] = 'application/json';
  if (key) headers['Idempotency-Key'] = key;
  const impersonateToken = getImpersonationToken();
  if (impersonateToken) headers['X-Impersonate-Token'] = impersonateToken;
  const response = await fetch(`${foundationPath}${path}`, {
    method, headers, credentials: 'same-origin', body: data ? JSON.stringify(data) : undefined,
  });
  const body = response.headers.get('content-type')?.includes('application/json') ? await response.json() : undefined;
  if (!response.ok || (body === undefined && response.status !== 204)) {
    throw new FoundationApiError(response.status, body?.message ?? 'The local backend did not return an API response.',
      response.headers.get('X-Correlation-Id') ?? undefined);
  }
  return body;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isDraft(value: unknown): value is FoundationDraft {
  return isRecord(value) && typeof value.id === 'string' && typeof value.label === 'string' &&
    typeof value.createdAt === 'string';
}

async function sessionResponse(response: Promise<unknown>): Promise<FoundationSession> {
  const value = await response;
  if (!isRecord(value) || typeof value.email !== 'string' || typeof value.canManageDrafts !== 'boolean') {
    throw new FoundationApiError(502, 'Invalid session response from the local backend.');
  }
  return { email: value.email, canManageDrafts: value.canManageDrafts };
}

async function customerProfileResponse(response: Promise<unknown>): Promise<CustomerProfile> {
  const value = await response;
  if (!isRecord(value) || typeof value.email !== 'string' || typeof value.displayName !== 'string') {
    throw new FoundationApiError(502, 'Invalid profile response from the customer service.');
  }
  return { email: value.email, displayName: value.displayName };
}

export const foundationApi = {
  session: () => sessionResponse(request('/session')),
  async dashboard(): Promise<StaffDashboard> {
    const value = await request('/dashboard');
    if (isRecord(value) && typeof value.email === 'string') {
      const { activity } = value;
      if (activity === null) return { email: value.email, activity };
      if (isRecord(activity) && typeof activity.draftCount === 'number' && Number.isSafeInteger(activity.draftCount) &&
          activity.draftCount >= 0 && typeof activity.auditCount === 'number' && Number.isSafeInteger(activity.auditCount) &&
          activity.auditCount >= 0 && (activity.lastActivityAt === null ||
            (typeof activity.lastActivityAt === 'string' && Number.isFinite(Date.parse(activity.lastActivityAt))))) {
        return { email: value.email, activity: { draftCount: activity.draftCount, auditCount: activity.auditCount,
          lastActivityAt: activity.lastActivityAt } };
      }
    }
    throw new FoundationApiError(502, 'Invalid dashboard response from the staff service.');
  },
  async signIn(email: string, password: string) {
    await request('/auth/sign-in/email', 'POST', { email, password });
    return sessionResponse(request('/session'));
  },
  async signInCustomer(email: string, password: string) {
    await request('/auth/sign-in/email', 'POST', { email, password });
    return customerProfileResponse(request('/customer/profile'));
  },
  customerProfile: () => customerProfileResponse(request('/customer/profile')),
  updateCustomerProfile: (displayName: string) =>
    customerProfileResponse(request('/customer/profile', 'PUT', { displayName })),
  signOut: () => request('/auth/sign-out', 'POST', {}),
  async drafts() {
    const value = await request('/drafts');
    if (!isRecord(value) || !Array.isArray(value.drafts) || !value.drafts.every(isDraft)) {
      throw new FoundationApiError(502, 'Invalid draft list from the local backend.');
    }
    return { drafts: value.drafts };
  },
  async createDraft(label: string, key: string) {
    const value = await request('/drafts', 'POST', { label }, key);
    if (!isRecord(value) || !isDraft(value.draft)) {
      throw new FoundationApiError(502, 'Invalid draft response from the local backend.');
    }
    return { draft: value.draft };
  },
};
