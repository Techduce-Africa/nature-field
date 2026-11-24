import { ActiveRole, DemoSession, DistributorAccount } from '../types';

export const STAFF_ROLES: ActiveRole[] = [
  'ops_staff',
  'kyc_reviewer',
  'finance_reviewer',
  'admin',
];

export const DISTRIBUTOR_ROLES: ActiveRole[] = [
  'distributor_applicant',
  'approved_distributor',
];

export function isStaffRole(role: ActiveRole): boolean {
  return STAFF_ROLES.includes(role);
}

export function isDistributorRole(role: ActiveRole): boolean {
  return DISTRIBUTOR_ROLES.includes(role);
}

export function canAccessCustomerPortal(session: DemoSession): boolean {
  return session.isAuthenticated && session.role === 'customer';
}

export function canAccessDistributorPortal(session: DemoSession): boolean {
  return session.isAuthenticated && isDistributorRole(session.role);
}

export function canAccessAdminPortal(session: DemoSession): boolean {
  return session.isAuthenticated && isStaffRole(session.role);
}

export function canManageOrders(role: ActiveRole): boolean {
  return role === 'ops_staff' || role === 'admin';
}

export function canManageCatalogueOrCms(role: ActiveRole): boolean {
  return role === 'ops_staff' || role === 'admin';
}

export function canReviewApplications(role: ActiveRole): boolean {
  return role === 'ops_staff' || role === 'kyc_reviewer' || role === 'admin';
}

export function canReviewKyc(role: ActiveRole): boolean {
  return role === 'kyc_reviewer' || role === 'admin';
}

export function canApproveCashback(role: ActiveRole): boolean {
  return role === 'finance_reviewer' || role === 'admin';
}

export function canManageUsersRoles(role: ActiveRole): boolean {
  return role === 'admin';
}

export function getRoleDisplayLabel(role: ActiveRole): string {
  switch (role) {
    case 'public_visitor':
      return 'Public Visitor';
    case 'customer':
      return 'Customer (Demo)';
    case 'distributor_applicant':
      return 'Distributor Applicant / Pending KYC';
    case 'approved_distributor':
      return 'Approved Distributor';
    case 'ops_staff':
      return 'Operations / CS Staff';
    case 'kyc_reviewer':
      return 'Restricted KYC Reviewer';
    case 'finance_reviewer':
      return 'Finance Cashback Reviewer';
    case 'admin':
      return 'Super Admin';
  }
}

export function resolveActiveDistributor(
  distributors: DistributorAccount[],
  session: DemoSession
): DistributorAccount {
  if (session.activeDistributorId) {
    const found = distributors.find((d) => d.id === session.activeDistributorId);
    if (found) return found;
  }
  return distributors[0];
}
