import { request } from './foundationApi';

export type ApplicationStatus = 'submitted' | 'approved' | 'rejected';
export interface ApplicationStatusRecord {
  reference: string;
  status: ApplicationStatus;
  createdAt: string;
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
}

export interface ReviewApplication extends ApplicationStatusRecord, Omit<ApplicationInput, 'consent'> {
  id: string;
  reviewNote: string;
  activated: boolean;
}

type ReviewDecision = { decision: 'approved'; note: string; tierId: string | null } | { decision: 'rejected'; note: string };
export interface Invitation { token: string; expiresAt: string }

const publicPath = '/distributor-applications';
const adminPath = '/admin/distributor-applications';

export const applicationsApi = {
  submit: (input: ApplicationInput) => request(publicPath, 'POST', input) as Promise<{ application: ApplicationStatusRecord }>,
  status: (reference: string, email: string) => request(`${publicPath}/status`, 'POST', { reference, email }) as Promise<{ application: ApplicationStatusRecord }>,
  activate: (token: string, password: string) => request(`${publicPath}/activate`, 'POST', { token, password }),
  list: (status: ApplicationStatus | '', q: string) => request(`${adminPath}?${new URLSearchParams({
    ...(status ? { status } : {}), ...(q.trim() ? { q: q.trim() } : {}),
  })}`) as Promise<{ applications: ReviewApplication[]; tiers: { id: string; name: string }[] }>,
  review: (id: string, input: ReviewDecision) => request(`${adminPath}/${id}/review`, 'POST', input) as Promise<{ invitation: Invitation | null }>,
  invite: (id: string) => request(`${adminPath}/${id}/invitation`, 'POST', {}) as Promise<{ invitation: Invitation }>,
};
