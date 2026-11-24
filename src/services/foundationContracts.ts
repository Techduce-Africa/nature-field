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
