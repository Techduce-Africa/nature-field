import { FoundationApiError, request } from './foundationApi';
import { foundationPath } from './foundationContracts';

export type ApplicationStatus = 'submitted' | 'under_review' | 'correction_requested' | 'approved' | 'rejected';
export type KycScope = 'identity' | 'business' | 'authority';
export type KycCheckStatus = 'not_required' | 'pending' | 'verified' | 'correction_requested' | 'rejected';
export type KycDocumentStatus = 'submitted' | 'accepted' | 'rejected';

export interface ApplicationStatusRecord {
  reference: string;
  status: ApplicationStatus;
  createdAt: string;
}

export interface KycRequirement { key: string; label: string; scope: KycScope; required: boolean; hint: string }
export interface KycCategory {
  key: string; label: string; description: string; applicantType: 'individual' | 'business';
  identity: boolean; business: boolean; authority: boolean; documents: KycRequirement[];
}
export interface KycDocument { id: string; requirement: string; fileName: string; mimeType: string; sizeBytes: number; status: KycDocumentStatus; reviewNote: string; createdAt: string }
export type KycChecks = Record<KycScope, KycCheckStatus>;
export interface ApplicantKyc {
  category: { key: string; label: string; documents: KycRequirement[] } | null;
  checks: KycChecks;
  documents: KycDocument[];
  correctionNote: string;
}

export interface ApplicationInput {
  businessName: string;
  contactName: string;
  email: string;
  phone: string;
  city: string;
  state: string;
  businessType: string;
  message: string;
  referralCode: string;
  consent: boolean;
  category?: string;
  address?: string;
  idType?: '' | 'nin' | 'passport' | 'drivers_licence' | 'voters_card';
  idNumber?: string;
  registeredName?: string;
  cacNumber?: string;
  authorityRole?: string;
}

export interface ReviewApplication extends ApplicationStatusRecord, Omit<ApplicationInput, 'consent' | 'idNumber' | 'category'> {
  id: string;
  reviewNote: string;
  activated: boolean;
  category: string;
  applicantType: string;
  idNumberLast4: string;
  identityStatus: KycCheckStatus;
  businessStatus: KycCheckStatus;
  authorityStatus: KycCheckStatus;
  documentCount: number;
  outstandingChecks: KycScope[];
}

export interface KycReview {
  category: (KycCategory & { active: boolean }) | null;
  checks: KycChecks;
  outstanding: KycScope[];
  documents: KycDocument[];
  history: { id: string; action: string; scope: string; note: string; createdAt: string; actor: string }[];
  storage: string | null;
}

type ReviewDecision = { decision: 'approved'; note: string; tierId: string | null } | { decision: 'rejected'; note: string };
export interface Invitation { token: string; expiresAt: string }
type WithKyc = { application: ApplicationStatusRecord; kyc: ApplicantKyc };

const publicPath = '/distributor-applications';
const adminPath = '/admin/distributor-applications';

export const idTypes = [
  { value: 'nin', label: 'National Identification Number (NIN)' },
  { value: 'passport', label: 'International passport' },
  { value: 'drivers_licence', label: 'Driver’s licence' },
  { value: 'voters_card', label: 'Voter’s card' },
] as const;

export const checkLabels: Record<KycScope, string> = { identity: 'Personal identity', business: 'Business verification', authority: 'Authority to act' };
export const checkStatusLabels: Record<KycCheckStatus, string> = {
  not_required: 'Not required', pending: 'Awaiting review', verified: 'Verified', correction_requested: 'Correction needed', rejected: 'Failed',
};

export const applicationsApi = {
  requirements: () => request(`${publicPath}/requirements`) as Promise<{ enabled: boolean; categories: KycCategory[] }>,
  submit: (input: ApplicationInput) => request(publicPath, 'POST', input) as Promise<WithKyc>,
  status: (reference: string, email: string) => request(`${publicPath}/status`, 'POST', { reference, email }) as Promise<WithKyc>,
  resubmit: (reference: string, email: string) => request(`${publicPath}/resubmit`, 'POST', { reference, email }) as Promise<WithKyc>,
  activate: (token: string, password: string) => request(`${publicPath}/activate`, 'POST', { token, password }),
  async upload(reference: string, email: string, requirement: string, file: File): Promise<KycDocument> {
    const response = await fetch(`${foundationPath}${publicPath}/documents`, {
      method: 'POST', credentials: 'same-origin', body: file,
      headers: {
        'X-NF-Request': 'foundation', 'Content-Type': 'application/octet-stream', 'X-File-Name': encodeURIComponent(file.name),
        'X-Application-Reference': reference, 'X-Application-Email': encodeURIComponent(email), 'X-Requirement': requirement,
      },
    });
    const body = response.headers.get('content-type')?.includes('application/json') ? await response.json() : undefined;
    if (!response.ok || !body?.document) {
      throw new FoundationApiError(response.status, response.status === 413 ? 'Documents must be 10 MB or smaller.' : body?.message ?? 'The upload failed.');
    }
    return body.document;
  },
  list: (status: ApplicationStatus | '', q: string) => request(`${adminPath}?${new URLSearchParams({
    ...(status ? { status } : {}), ...(q.trim() ? { q: q.trim() } : {}),
  })}`) as Promise<{ applications: ReviewApplication[]; tiers: { id: string; name: string }[] }>,
  review: (id: string, input: ReviewDecision) => request(`${adminPath}/${id}/review`, 'POST', input) as Promise<{ invitation: Invitation | null }>,
  invite: (id: string) => request(`${adminPath}/${id}/invitation`, 'POST', {}) as Promise<{ invitation: Invitation }>,
  kyc: (id: string) => request(`${adminPath}/${id}/kyc`) as Promise<KycReview>,
  reviewDocument: (id: string, status: 'accepted' | 'rejected', note: string) =>
    request(`/admin/kyc-documents/${id}/review`, 'POST', { status, note }) as Promise<{ document: KycDocument }>,
  setCheck: (id: string, scope: KycScope, status: Exclude<KycCheckStatus, 'not_required'>, note: string) =>
    request(`${adminPath}/${id}/checks`, 'POST', { scope, status, note }) as Promise<{ checks: KycChecks; outstanding: KycScope[] }>,
  stage: (id: string, status: 'under_review' | 'correction_requested', note: string) =>
    request(`${adminPath}/${id}/stage`, 'POST', { status, note }) as Promise<{ status: ApplicationStatus }>,
  documentUrl: (id: string, download = false) => `${foundationPath}/admin/kyc-documents/${id}/file${download ? '?download=1' : ''}`,
};
