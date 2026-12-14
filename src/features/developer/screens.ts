import { matchRoutePattern } from '../../app/router';
import { SCREEN_REGISTRY } from '../../data/screenRegistry';
import { resolveRunnableRoute } from '../../data/screenRoutes';
import { isConnectedPreviewPath } from '../console/paths';
import type { DemoPersonaPreset, ScreenDefinition, ScreenId } from '../../types';

const liveEvidence: ['connected', string] = ['connected',
  'Opens the connected screen against the local development database. Sign in with a local account; changes persist locally.'];

export const experiences = {
  public: 'Public website',
  commerce: 'E-commerce storefront',
  customer: 'Customer portal',
  distributor: 'Distributor centre',
  admin: 'Admin console',
} satisfies Record<ScreenDefinition['portal'], string>;

export function previewPersona(portal?: ScreenDefinition['portal']): DemoPersonaPreset | undefined {
  if (portal === 'customer') return 'customer';
  if (portal === 'distributor') return 'dist_active';
  if (portal === 'admin') return 'staff_admin';
  return undefined;
}

export const status = {
  connected: 'Implemented and connected',
  partial: 'Implemented but partially connected',
  demo: 'UI/demo only',
  blocked: 'Blocked by dependency or business decision',
  absent: 'Not implemented',
} as const;

type Evidence = [keyof typeof status, string];
const publicRouteIds = new Set<ScreenId>([
  'SC-001', 'SC-002', 'SC-004', 'SC-005', 'SC-006', 'SC-007', 'SC-008', 'SC-009', 'SC-010',
  'SC-011', 'SC-012', 'SC-013', 'SC-014', 'SC-015', 'SC-016', 'SC-017', 'SC-018',
]);

function evidence(screen: ScreenDefinition): Evidence {
  if (isConnectedPreviewPath(resolveRunnableRoute(screen.proposedRoute))) return liveEvidence;
  switch (screen.id) {
    case 'SC-001': case 'SC-002':
      return ['partial', 'Public content renders; commercial claims, catalogue authority and official corporate copy remain open.'];
    case 'SC-004': case 'SC-005': case 'SC-006': case 'SC-007': case 'SC-009': case 'SC-010':
      return ['partial', 'Public content is available. Publishing and related contact or application workflows are not connected.'];
    case 'SC-003':
      return ['blocked', 'Online enquiries require an authoritative support service. No message can be submitted.'];
    case 'SC-011': case 'SC-012': case 'SC-013': case 'SC-014':
      return ['blocked', 'The policy draft renders, but approved legal and operational terms are pending.'];
    case 'SC-015': case 'SC-016': case 'SC-017': case 'SC-018':
      return ['partial', 'Catalogue browsing uses bundled product data; authoritative catalogue, stock and pricing are not connected.'];
    case 'SC-019': case 'SC-020': case 'SC-021':
      return ['blocked', 'Ordering depends on authoritative prices, stock, checkout and payment. Staging does not create orders.'];
    case 'SC-022':
      return ['partial', 'Provisioned customer credentials and sessions work. Registration and verification are not connected.'];
    case 'SC-023': case 'SC-026':
      return ['partial', 'The account and display name are persistent. Addresses, orders, support, and wider account controls remain unconnected.'];
    case 'SC-028':
      return ['blocked', 'Customer password recovery and reset delivery are not connected.'];
    case 'SC-031': case 'SC-032': case 'SC-033':
      return ['demo', 'Fixture preview only. The connected wholesale catalogue and bulk cart are at /distributor/wholesale and /distributor/cart.'];
    case 'SC-050': case 'SC-051':
      return ['demo', 'Fixture preview only. Connected wholesale rules are at /admin/wholesale and bulk orders at /admin/orders.'];
    case 'SC-038': case 'SC-039': case 'SC-053': case 'SC-054':
      return ['demo', 'No authoritative ledger or approved financial calculations are available here.'];
    case 'SC-040': case 'SC-055':
      return ['blocked', 'Verified identities, authorised review, and approved private storage and retention are required.'];
    case 'SC-044':
      return ['partial', 'The staff dashboard reads account-owned draft and audit activity. Business operations are not connected.'];
    case 'SC-060':
      return ['demo', 'This operations audit screen is demo-only. The separate staff foundation records its own draft audit events.'];
    default:
      return ['demo', screen.isOptionalExtension
        ? 'This optional screen has no connected workflow.'
        : 'The screen has a demo interface, but no authoritative service for this workflow.'];
  }
}

type InspectionScreen = {
  id: string;
  name: string;
  portal: ScreenDefinition['portal'];
  role: string;
  route: string;
  target: string;
  behaviour: string;
  visibility: 'Public' | 'Protected' | 'Restricted workflow';
  evidence: Evidence;
};

export const inspectionScreens: InspectionScreen[] = [
  ...SCREEN_REGISTRY.map((s): InspectionScreen => ({
    id: s.id, name: s.name, portal: s.portal, role: s.primaryRole,
    route: s.proposedRoute, target: resolveRunnableRoute(s.proposedRoute), behaviour: s.requiredBehaviour,
    visibility: publicRouteIds.has(s.id) ? 'Public' :
      s.portal === 'admin' || (s.portal === 'distributor' && s.id !== 'SC-029') ||
      (s.portal === 'customer' && s.id !== 'SC-022' && s.id !== 'SC-028') ? 'Protected' : 'Restricted workflow',
    evidence: evidence(s),
  })),
  {
    id: 'Partner access', name: 'Partner access', portal: 'distributor', role: 'Distributor applicant',
    route: '/distributor/auth', target: '/distributor/auth', behaviour: 'Sign-in, invitations and account recovery.',
    visibility: 'Public', evidence: ['partial', 'Distributor sign-in and one-time activation work. Staff share activation links privately; automated recovery still needs email delivery.'],
  },
  {
    id: 'Staff access', name: 'Staff access', portal: 'admin', role: 'Staff',
    route: '/admin/auth', target: '/admin/auth', behaviour: 'Sign in with a provisioned staff account.',
    visibility: 'Public', evidence: ['partial', 'Staff sign-in is connected to local accounts. Invitation and recovery delivery need an email provider.'],
  },
  {
    id: 'Staff foundation', name: 'Connected foundation', portal: 'admin', role: 'Staff / Administrator',
    route: '/admin/foundation', target: '/admin/foundation', behaviour: 'Server-authorized sessions and account-owned configuration drafts.',
    visibility: 'Protected', evidence: liveEvidence,
  },
  ...([
    ['Inventory', 'admin', 'Staff', '/admin/inventory', 'Stock on hand, reservations and audited adjustments.'],
    ['Media library', 'admin', 'Staff', '/admin/media', 'Drag-and-drop uploads, previews, replacement and deletion.'],
    ['Wholesale rules', 'admin', 'Administrator', '/admin/wholesale', 'Tiers, distributor eligibility, pack offers and minimum order value.'],
    ['Content editor', 'admin', 'Staff', '/admin/content', 'Block-based posts and pages with drafts, preview, scheduling and SEO.'],
    ['Activity log', 'admin', 'Staff', '/admin/activity', 'Audited operational history.'],
    ['Wholesale catalogue', 'distributor', 'Distributor', '/distributor/wholesale', 'Tier-priced pack offers with live availability.'],
    ['Bulk cart', 'distributor', 'Distributor', '/distributor/cart', 'Server-validated multi-product bulk cart and order submission.'],
    ['Retail shop', 'customer', 'Customer', '/account/shop', 'Live product variants, prices and stock with persistent cart updates.'],
    ['Retail checkout', 'customer', 'Customer', '/account/cart', 'Saved addresses, server-priced checkout and configured payment methods.'],
    ['Customer notifications', 'customer', 'Customer', '/account/notifications', 'Persisted order, payment and support updates.'],
    ['Customer support', 'customer', 'Customer', '/account/support', 'Request and reply through the staff support desk.'],
    ['Retail orders', 'admin', 'Staff', '/admin/retail-orders', 'Record received payments, prepare, ship and deliver customer orders.'],
    ['Store settings', 'admin', 'Administrator', '/admin/store-settings', 'Configure delivery fees and supported payment methods.'],
    ['Support desk', 'admin', 'Staff', '/admin/support', 'Customer and distributor support conversations.'],
    ['Finance and rewards', 'admin', 'Administrator', '/admin/finance', 'Business-configured rewards and audited payment/payout records.'],
  ] as const).map(([name, portal, role, route, behaviour]): InspectionScreen => ({
    id: name, name, portal, role, route, target: route, behaviour, visibility: 'Protected', evidence: liveEvidence,
  })),
];

export function findInspectionScreen(pathname: string, hash: string) {
  const dashboardAliases: Record<string, string> = {
    '/admin/dashboard': '/admin',
    '/customer/dashboard': '/account',
    '/distributor/dashboard': '/distributor',
  };
  pathname = Object.hasOwn(dashboardAliases, pathname) ? dashboardAliases[pathname] : pathname;
  // A fragment-specific entry takes precedence over the base screen.
  const exact = inspectionScreens.find(screen => screen.route === pathname + hash);
  if (exact) return exact;
  return inspectionScreens.find(screen => {
    if (screen.route.includes('#')) return false;
    try {
      return matchRoutePattern(screen.route, pathname) !== null;
    } catch (error) {
      if (error instanceof URIError) return false;
      throw error;
    }
  });
}
