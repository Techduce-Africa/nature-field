import React, { useState } from 'react';
import {
  ArrowLeft,
  Award,
  ClipboardCheck,
  Coins,
  FileText,
  HelpCircle,
  KeyRound,
  LayoutDashboard,
  Layers,
  Lock,
  LogOut,
  MapPin,
  Menu,
  Package,
  Settings,
  ShieldAlert,
  ShoppingBag,
  TrendingUp,
  User,
  Users,
  X,
} from 'lucide-react';
import { useAppState } from '../app/AppStateContext';
import { useRouter } from '../app/router';
import { BrandMark } from '../components/BrandMark';
import { StorageRecoveryNotice } from '../components/shared';
import { StatusBadge, toneForStatus } from '../components/ui';
import {
  canApproveCashback,
  canManageCatalogueOrCms,
  canManageOrders,
  canManageUsersRoles,
  canReviewApplications,
  canReviewKyc,
  getRoleDisplayLabel,
  isDistributorRole,
  isStaffRole,
} from '../domain/permissions';

interface NavLinkItem {
  label: string;
  to: string;
  screenCode?: string;
  icon: typeof LayoutDashboard;
  allowed?: boolean;
}

export function CustomerPortalLayout({ children }: { children: React.ReactNode }) {
  const { pathname, navigate } = useRouter();
  const { profile, customerSignedIn, demoSession, logout, isBusy } = useAppState();

  const navItems: NavLinkItem[] = [
    { label: 'Overview', to: '/account', icon: LayoutDashboard },
    { label: 'My Orders', to: '/account/orders', icon: ShoppingBag },
    { label: 'Profile', to: '/account/profile', icon: User },
    { label: 'Addresses', to: '/account/addresses', icon: MapPin },
    { label: 'Sign In / Register', to: '/account/auth', icon: Lock },
    { label: 'Password Recovery', to: '/account/recover-password', icon: KeyRound },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFEFA] text-[#252B25]">
      <StorageRecoveryNotice />

      <header className="border-b border-[#E4E5DC] bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-4">
            <button type="button" onClick={() => navigate('/')} className="cursor-pointer">
              <BrandMark size="sm" />
            </button>
            <span className="hidden sm:inline text-xs font-medium text-[#5A6258] border-l border-[#E4E5DC] pl-4">
              Customer Account Portal
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <StatusBadge
              label={
                customerSignedIn
                  ? `Customer: ${demoSession.displayName}`
                  : 'Signed Out'
              }
              tone={customerSignedIn ? 'success' : 'neutral'}
            />
            {customerSignedIn && (
              <button
                type="button"
                disabled={isBusy}
                onClick={async () => {
                  await logout();
                  navigate('/account/auth');
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-[#CFD2C4] px-2.5 py-1.5 text-xs font-medium text-[#A32A24] hover:bg-[#FDF0EF] cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#CFD2C4] px-3 py-1.5 text-xs font-medium text-[#1D472D] hover:bg-[#F5F1E5] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Shop</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[240px_1fr]">
          <aside className="space-y-1.5">
            <div className="mb-4 rounded-xl border border-[#E4E5DC] bg-[#F5F1E5] p-4">
              <p className="text-xs font-medium text-[#5A6258]">
                {customerSignedIn ? 'Signed-In Customer' : 'Customer Account'}
              </p>
              <p className="mt-0.5 font-semibold text-[#1D472D]">
                {customerSignedIn ? demoSession.displayName : profile.fullName}
              </p>
              <p className="text-xs text-[#5A6258] truncate">
                {customerSignedIn ? demoSession.identifier : 'Sign in to access your orders'}
              </p>
            </div>
            <nav aria-label="Customer account navigation" className="flex flex-wrap gap-1.5 lg:flex-col">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active =
                  item.to === '/account'
                    ? pathname === '/account'
                    : pathname.startsWith(item.to);
                return (
                  <button
                    key={item.to}
                    type="button"
                    onClick={() => navigate(item.to)}
                    className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#285B3B] text-[#FFFEFA]'
                        : 'text-[#252B25] hover:bg-[#F5F1E5]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
          <main className="min-w-0">{children}</main>
        </div>
      </div>
    </div>
  );
}

export function DistributorPortalLayout({ children }: { children: React.ReactNode }) {
  const { pathname, navigate } = useRouter();
  const { activeDistributor, demoSession, logout, isBusy } = useAppState();
  const [mobileNav, setMobileNav] = useState(false);

  const signedInAsDistributor =
    demoSession.isAuthenticated && isDistributorRole(demoSession.role);

  const baselineNav: NavLinkItem[] = [
    { label: 'Overview', to: '/distributor', screenCode: 'SC-030', icon: LayoutDashboard },
    { label: 'Application Status', to: '/distributor/application-status', screenCode: 'SC-029', icon: ClipboardCheck },
    { label: 'Distributor Orders', to: '/distributor/orders', screenCode: 'SC-034', icon: Package },
    { label: 'Referrals', to: '/distributor/referrals', screenCode: 'SC-036', icon: Users },
    { label: 'Cashback Summary', to: '/distributor/cashback', screenCode: 'SC-038', icon: Coins },
    { label: 'Cashback History', to: '/distributor/cashback/history', screenCode: 'SC-039', icon: FileText },
    { label: 'Verification / KYC', to: '/distributor/kyc', screenCode: 'SC-040', icon: Award },
    { label: 'Business Profile', to: '/distributor/profile', screenCode: 'SC-042', icon: User },
    { label: 'Partner Support', to: '/distributor/support', screenCode: 'SC-043', icon: HelpCircle },
  ];

  const renderNav = (onSelect?: () => void) => (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#2E5D40] bg-[#163823] p-4 text-[#FFFEFA]">
        <p className="text-[11px] uppercase tracking-wider text-[#A4B07C]">
          {signedInAsDistributor ? 'Active Partner Persona' : 'Partner Auth Required'}
        </p>
        <p className="mt-1 font-semibold text-sm">{activeDistributor.businessName}</p>
        <p className="text-xs text-[#DDE5D5] font-mono mt-0.5">
          {activeDistributor.distributorCode}
        </p>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          <StatusBadge
            label={activeDistributor.status}
            tone={toneForStatus(activeDistributor.status)}
          />
          <StatusBadge
            label={`KYC: ${activeDistributor.kycStatus}`}
            tone={toneForStatus(activeDistributor.kycStatus)}
          />
        </div>
      </div>

      <nav aria-label="Distributor baseline navigation" className="space-y-1">
        {baselineNav.map((item) => {
          const Icon = item.icon;
          const active =
            item.to === '/distributor'
              ? pathname === '/distributor'
              : pathname === item.to ||
                (item.to === '/distributor/cashback' && pathname === '/distributor/cashback') ||
                (item.to !== '/distributor/cashback' && pathname.startsWith(item.to));
          return (
            <button
              key={item.to}
              type="button"
              onClick={() => {
                navigate(item.to);
                onSelect?.();
              }}
              className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-[#FFFEFA] text-[#1D472D]'
                  : 'text-[#EDF2EA] hover:bg-[#235235]'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </span>
            </button>
          );
        })}
      </nav>

      <div className="border-t border-[#2E5D40] pt-3 space-y-2">
        <button
          type="button"
          onClick={() => {
            navigate('/extensions/wholesale-shop');
            onSelect?.();
          }}
          className="flex w-full items-center justify-between rounded-lg border border-[#3B6D4E] px-3 py-2 text-xs text-[#DDE5D5] hover:bg-[#235235] cursor-pointer"
        >
          <span>Extended Wholesale Concepts</span>
          <Layers className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F7F3] text-[#252B25]">
      <StorageRecoveryNotice />

      <div className="flex flex-1 flex-col lg:flex-row">
        <aside className="hidden lg:block w-72 shrink-0 bg-[#1D472D] p-5 text-[#FFFEFA]">
          <div className="mb-6 flex items-center justify-between">
            <button type="button" onClick={() => navigate('/')} className="cursor-pointer">
              <BrandMark inverted size="sm" />
            </button>
          </div>
          {renderNav()}
        </aside>

        <div className="flex-1 flex flex-col min-w-0">
          <header className="flex h-14 items-center justify-between border-b border-[#E4E5DC] bg-white px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileNav(true)}
                className="lg:hidden rounded-lg p-1.5 text-[#1D472D] hover:bg-[#F5F1E5]"
                aria-label="Open distributor menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <span className="text-sm font-semibold text-[#1D472D]">
                Distributor Centre
              </span>
            </div>
            <div className="flex items-center gap-3">
              {signedInAsDistributor ? (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={async () => {
                    await logout();
                    navigate('/distributor/auth');
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#CFD2C4] px-2.5 py-1 text-xs font-medium text-[#A32A24] hover:bg-[#FDF0EF] cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Demo Logout</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate('/distributor/auth')}
                  className="text-xs font-semibold text-[#285B3B] hover:underline cursor-pointer"
                >
                  Partner Sign In
                </button>
              )}
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="text-xs font-medium text-[#285B3B] hover:underline cursor-pointer"
              >
                Storefront
              </button>
            </div>
          </header>

          {mobileNav && (
            <div className="fixed inset-0 z-50 flex lg:hidden">
              <div className="fixed inset-0 bg-black/40" onClick={() => setMobileNav(false)} />
              <div className="relative z-10 w-72 max-w-[85vw] bg-[#1D472D] p-5 overflow-y-auto">
                <div className="mb-4 flex items-center justify-between">
                  <BrandMark inverted size="sm" />
                  <button
                    type="button"
                    onClick={() => setMobileNav(false)}
                    className="text-white p-1"
                    aria-label="Close distributor menu"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                {renderNav(() => setMobileNav(false))}
              </div>
            </div>
          )}

          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">{children}</main>
        </div>
      </div>
    </div>
  );
}

export function AdminPortalLayout({ children }: { children: React.ReactNode }) {
  const { pathname, navigate } = useRouter();
  const { demoSession, logout, isBusy } = useAppState();
  const [mobileNav, setMobileNav] = useState(false);

  const signedInStaff = demoSession.isAuthenticated && isStaffRole(demoSession.role);
  const role = demoSession.role;

  const groups: { title: string; items: NavLinkItem[] }[] = [
    {
      title: 'Operations',
      items: [
        { label: 'Admin Dashboard', to: '/admin', screenCode: 'SC-044', icon: LayoutDashboard, allowed: true },
        { label: 'Orders Queue', to: '/admin/orders', screenCode: 'SC-045', icon: ShoppingBag, allowed: canManageOrders(role) },
        { label: 'Customers Directory', to: '/admin/customers', screenCode: 'SC-047', icon: Users, allowed: true },
        { label: 'Sales Reports', to: '/admin/reports', screenCode: 'SC-056', icon: TrendingUp, allowed: true },
      ],
    },
    {
      title: 'Catalogue & Content',
      items: [
        { label: 'Products & SKUs', to: '/admin/products', screenCode: 'SC-046', icon: Package, allowed: canManageCatalogueOrCms(role) },
        { label: 'Content CMS', to: '/admin/cms', screenCode: 'SC-058', icon: FileText, allowed: canManageCatalogueOrCms(role) },
      ],
    },
    {
      title: 'Onboarding & Finance',
      items: [
        { label: 'Applications Queue', to: '/admin/applications', screenCode: 'SC-048', icon: ClipboardCheck, allowed: canReviewApplications(role) },
        { label: 'Distributor Accounts', to: '/admin/distributors', screenCode: 'SC-049', icon: Users, allowed: canReviewApplications(role) },
        { label: 'KYC Review', to: '/admin/kyc-review', screenCode: 'SC-055', icon: ShieldAlert, allowed: canReviewKyc(role) },
        { label: 'Referral Hierarchy', to: '/admin/referrals', screenCode: 'SC-052', icon: Layers, allowed: true },
        { label: 'Cashback Ledger', to: '/admin/cashback-ledger', screenCode: 'SC-053', icon: FileText, allowed: true },
        { label: 'Cashback Approvals', to: '/admin/cashback-approvals', screenCode: 'SC-054', icon: Coins, allowed: canApproveCashback(role) },
      ],
    },
    {
      title: 'Governance',
      items: [
        { label: 'Users & Roles', to: '/admin/users-roles', screenCode: 'SC-059', icon: Settings, allowed: canManageUsersRoles(role) },
        { label: 'Audit & System Health', to: '/admin/audit', screenCode: 'SC-060', icon: Lock, allowed: true },
      ],
    },
  ];

  const renderSidebar = (onSelect?: () => void) => (
    <div className="space-y-5">
      {groups.map((group) => (
        <div key={group.title}>
          <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-[#9CA699]">
            {group.title}
          </p>
          <div className="mt-1.5 space-y-0.5">
            {group.items.map((item) => {
              const Icon = item.icon;
              const active =
                item.to === '/admin' ? pathname === '/admin' : pathname.startsWith(item.to);
              const locked = signedInStaff && item.allowed === false;
              return (
                <button
                  key={item.to}
                  type="button"
                  onClick={() => {
                    navigate(item.to);
                    onSelect?.();
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#285B3B] text-white'
                      : locked
                        ? 'text-[#7D857B] hover:bg-[#232923]'
                        : 'text-[#DCE2DA] hover:bg-[#2B332B]'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {locked && <Lock className="w-3 h-3 text-[#D98A16] shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F7F3] text-[#252B25]">
      <StorageRecoveryNotice />

      <div className="flex flex-1 flex-col lg:flex-row">
        <aside className="hidden lg:block w-68 shrink-0 bg-[#1B211B] p-4 text-white">
          <div className="mb-5 px-2 flex items-center justify-between">
            <button type="button" onClick={() => navigate('/')} className="cursor-pointer">
              <BrandMark inverted size="sm" />
            </button>
          </div>
          {renderSidebar()}
        </aside>

        <div className="flex-1 flex flex-col min-w-0">
          <header className="flex h-14 items-center justify-between border-b border-[#E4E5DC] bg-white px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileNav(true)}
                className="lg:hidden rounded-lg p-1.5 text-[#1D472D] hover:bg-[#F5F1E5]"
                aria-label="Open admin navigation"
              >
                <Menu className="w-5 h-5" />
              </button>
              <span className="text-sm font-semibold text-[#1D472D]">
                Business Administration Console
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="hidden sm:inline text-xs text-[#5A6258] font-mono">
                {signedInStaff ? `${demoSession.displayName} (${getRoleDisplayLabel(demoSession.role)})` : 'Staff Demo Sign-In Required'}
              </span>
              {signedInStaff && (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={async () => {
                    await logout();
                    navigate('/admin/auth');
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#CFD2C4] px-2.5 py-1 text-xs font-medium text-[#A32A24] hover:bg-[#FDF0EF] cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Logout</span>
                </button>
              )}
            </div>
          </header>

          {mobileNav && (
            <div className="fixed inset-0 z-50 flex lg:hidden">
              <div className="fixed inset-0 bg-black/40" onClick={() => setMobileNav(false)} />
              <div className="relative z-10 w-72 max-w-[85vw] bg-[#1B211B] p-4 overflow-y-auto">
                <div className="mb-4 flex items-center justify-between">
                  <BrandMark inverted size="sm" />
                  <button
                    type="button"
                    onClick={() => setMobileNav(false)}
                    className="text-white p-1"
                    aria-label="Close admin menu"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                {renderSidebar(() => setMobileNav(false))}
              </div>
            </div>
          )}

          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
        </div>
      </div>
    </div>
  );
}

export function ExtensionsLayout({ children }: { children: React.ReactNode }) {
  const { pathname, navigate } = useRouter();
  const extLinks = [
    { label: 'Wholesale Shop', to: '/extensions/wholesale-shop' },
    { label: 'Wholesale Product Spec', to: '/extensions/wholesale-product/nf-prod-01' },
    { label: 'Bulk Cart', to: '/extensions/bulk-cart' },
    { label: 'Partner Resources & Marketing Kits', to: '/extensions/resources' },
    { label: 'Wholesale Pricing Rules', to: '/extensions/wholesale-rules' },
    { label: 'Bulk Orders Queue', to: '/extensions/bulk-orders' },
    { label: 'Distributor Activity Reports', to: '/extensions/distributor-reports' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFEFA] text-[#252B25]">
      <StorageRecoveryNotice />
      <div className="border-b border-[#E4E5DC] bg-[#FAF8F5] px-4 py-3 text-xs text-[#5A6258]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
          <p>
            <strong className="text-[#1D472D]">Commercial Extensions Preview:</strong> These optional wholesale and extended reporting modules are segregated for enterprise partner expansion.
          </p>
          <button
            type="button"
            onClick={() => navigate('/distributor')}
            className="font-semibold text-[#1D472D] underline cursor-pointer"
          >
            Return to Distributor Portal
          </button>
        </div>
      </div>

      <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        <div className="mb-6 flex flex-wrap gap-2">
          {extLinks.map((item) => {
            const active = pathname.startsWith(item.to.split('/nf-prod')[0]);
            return (
              <button
                key={item.to}
                type="button"
                onClick={() => navigate(item.to)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                  active
                    ? 'border-[#C34740] bg-[#C34740] text-white'
                    : 'border-[#E4E5DC] bg-white text-[#252B25] hover:bg-[#F5F1E5]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
        {children}
      </div>
    </div>
  );
}
