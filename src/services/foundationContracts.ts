export const foundationPath = '/api/foundation/v1';
export const draftLabelLimit = 100;

export interface FoundationSession {
  email: string;
  canManageDrafts: boolean;
}

export interface FoundationDraft {
  id: string;
  label: string;
  createdAt: string;
}

export interface StaffDashboard {
  email: string;
  activity: { draftCount: number; auditCount: number; lastActivityAt: string | null } | null;
}

export const customerDisplayNameLimit = 100;

export interface CustomerProfile {
  email: string;
  displayName: string;
}

export const distributorPasswordMin = 20;
export const distributorPasswordMax = 128;
