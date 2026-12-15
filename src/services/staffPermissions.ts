// Single source of truth for staff roles. The server enforces these permissions on every protected
// endpoint; the admin console only uses them to hide actions a role cannot perform.
export const staffRoles = ['admin', 'operations', 'catalogue', 'fulfilment', 'finance', 'content', 'support', 'kyc_reviewer', 'viewer'] as const;
export type StaffRoleId = typeof staffRoles[number];

export const permissions = [
  'catalogue.manage', 'inventory.manage', 'orders.manage', 'payments.manage', 'customers.manage',
  'distributors.manage', 'kyc.review', 'kyc.configure', 'wholesale.configure', 'finance.view', 'finance.manage',
  'content.manage', 'media.manage', 'support.manage', 'settings.business', 'settings.commerce', 'settings.security',
  'staff.manage', 'activity.view',
] as const;
export type Permission = typeof permissions[number];

export const roleLabels: Record<StaffRoleId, string> = {
  admin: 'Super Administrator', operations: 'Operations Administrator', catalogue: 'Product & Inventory Manager',
  fulfilment: 'Order & Fulfilment Manager', finance: 'Finance Officer', content: 'Content Manager',
  support: 'Customer Support Officer', kyc_reviewer: 'Distributor / KYC Reviewer', viewer: 'Read-only viewer',
};

export const permissionLabels: Record<Permission, string> = {
  'catalogue.manage': 'Edit products, variants and prices', 'inventory.manage': 'Adjust stock and import inventory',
  'orders.manage': 'Process retail and wholesale orders', 'payments.manage': 'Record and refund payments',
  'customers.manage': 'Manage customer accounts', 'distributors.manage': 'Manage distributors and applications',
  'kyc.review': 'View identity records and decide KYC', 'kyc.configure': 'Configure KYC requirements',
  'wholesale.configure': 'Configure wholesale tiers and rules', 'finance.view': 'View financial records',
  'finance.manage': 'Manage rewards, ledger and payouts', 'content.manage': 'Write and publish content',
  'media.manage': 'Upload and manage media', 'support.manage': 'Respond to support tickets',
  'settings.business': 'Edit business profile', 'settings.commerce': 'Edit checkout, delivery and tax settings',
  'settings.security': 'Edit password and session policies', 'staff.manage': 'Invite and manage staff',
  'activity.view': 'View the administrative activity log',
};

export const rolePermissions: Record<StaffRoleId, readonly Permission[]> = {
  admin: permissions,
  operations: ['catalogue.manage', 'inventory.manage', 'orders.manage', 'customers.manage', 'distributors.manage',
    'wholesale.configure', 'support.manage', 'settings.commerce', 'finance.view', 'activity.view'],
  catalogue: ['catalogue.manage', 'inventory.manage', 'media.manage'],
  fulfilment: ['orders.manage'],
  finance: ['finance.view', 'finance.manage', 'payments.manage'],
  content: ['content.manage', 'media.manage'],
  support: ['support.manage', 'customers.manage'],
  kyc_reviewer: ['kyc.review', 'distributors.manage'],
  viewer: [],
};

export const isStaffRole = (value: string): value is StaffRoleId => (staffRoles as readonly string[]).includes(value);
export const permissionsFor = (role: string): readonly Permission[] => isStaffRole(role) ? rolePermissions[role] : [];
export const hasPermission = (role: string, permission: Permission) => permissionsFor(role).includes(permission);
