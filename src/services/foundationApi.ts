import { foundationPath, type FoundationDraft, type FoundationSession } from './foundationContracts';

export class FoundationApiError extends Error {
  constructor(readonly status: number, message: string, readonly correlationId?: string) { super(message); }
}

async function request(path: string, method = 'GET', data?: object, key?: string): Promise<unknown> {
  const headers: Record<string, string> = { 'X-NF-Request': 'foundation' };
  if (data) headers['Content-Type'] = 'application/json';
  if (key) headers['Idempotency-Key'] = key;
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

export const foundationApi = {
  session: () => sessionResponse(request('/session')),
  async signIn(email: string, password: string) {
    await request('/auth/sign-in/email', 'POST', { email, password });
    return sessionResponse(request('/session'));
  },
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
