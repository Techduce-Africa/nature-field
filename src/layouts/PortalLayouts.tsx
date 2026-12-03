import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowLeft, Award, ClipboardCheck, Coins, FileText, HelpCircle, KeyRound, Layers,
  LayoutDashboard, Lock, LogOut, MapPin, Menu, Package, Settings, ShieldAlert,
  ShoppingBag, TrendingUp, User, Users, X,
} from 'lucide-react';
import { useAppState } from '../app/AppStateContext';
import { useRouter } from '../app/router';
import { BrandMark } from '../components/BrandMark';
import { DevelopmentFixtureNotice } from '../components/DashboardAnalytics';
import { StorageRecoveryNotice } from '../components/shared';
import { StatusBadge, toneForStatus } from '../components/ui';
import {
  canAccessAdminPortal, canAccessCustomerPortal, canAccessDistributorPortal,
  canApproveCashback, canManageCatalogueOrCms, canManageOrders, canManageUsersRoles,
  canReviewApplications, canReviewKyc, getRoleDisplayLabel,
} from '../domain/permissions';

interface NavItem {
  label: string;
  to: string;
  icon: typeof LayoutDashboard;
  section?: boolean;
  allowed?: boolean;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const themes = {
  customer: {
    panel: 'bg-[#F5F1E5] text-[#1D472D]',
    label: 'text-[#5A6258]',
    active: 'bg-[#285B3B] text-white',
    link: 'hover:bg-white',
  },
  distributor: {
    panel: 'bg-[#1D472D] text-[#FFFEFA]',
    label: 'text-[#DDE5D5]',
    active: 'bg-[#FFFEFA] text-[#1D472D]',
    link: 'hover:bg-[#235235]',
  },
  admin: {
    panel: 'bg-[#1B211B] text-white',
    label: 'text-[#C1C9BF]',
    active: 'bg-[#285B3B] text-white',
    link: 'hover:bg-[#2B332B]',
  },
};

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current';

function PortalShell({
  portal, title, navigationLabel, groups, account, actions, children,
}: {
  portal: keyof typeof themes;
  title: string;
  navigationLabel: string;
  groups: NavGroup[];
  account?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { pathname, navigate } = useRouter();
  const theme = themes[portal];
  const drawer = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const main = useRef<HTMLElement>(null);
  const focusContent = useRef(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerId = useId();
  const mainId = useId();

  useLayoutEffect(() => {
    const dialog = drawer.current;
    if (dialog?.open) {
      focusContent.current = true;
      dialog.close();
    }
  }, [pathname]);

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 64rem)');
    const closeOnDesktop = () => {
      const dialog = drawer.current;
      if (desktop.matches && dialog?.open) {
        focusContent.current = true;
        dialog.close();
      }
    };
    desktop.addEventListener('change', closeOnDesktop);
    return () => desktop.removeEventListener('change', closeOnDesktop);
  }, []);

  useEffect(() => {
    if (!drawerOpen) return;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = overflow; };
  }, [drawerOpen]);

  const path = pathname.replace(/\/+$/, '') || '/';
  const visibleGroups = groups.map(({ title, items }) => ({
    title, items: items.filter((item) => item.allowed !== false),
  })).filter(({ items }) => items.length > 0);
  const activeItem = visibleGroups.flatMap(({ items }) => items).reduce<NavItem | undefined>((active, item) => {
    const matches = path === item.to || (item.section && path.startsWith(`${item.to}/`));
    return matches && (!active || item.to.length > active.to.length) ? item : active;
  }, undefined);

  function follow(event: React.MouseEvent<HTMLAnchorElement>, to: string) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (drawer.current?.open) {
      focusContent.current = true;
      drawer.current.close();
    }
    navigate(to);
  }

  const renderNav = () => (
    <>
      {account}
      <nav aria-label={navigationLabel} className="space-y-5">
        {visibleGroups.map((group) => (
          <div key={group.title}>
            <h2 className={`px-3 text-xs font-semibold uppercase tracking-wider ${theme.label}`}>{group.title}</h2>
            <ul className="mt-1.5 space-y-1">
              {group.items.map((item) => (
                <li key={item.to}>
                  <a
                    href={item.to}
                    onClick={(event) => follow(event, item.to)}
                    aria-current={activeItem === item ? (path === item.to ? 'page' : 'location') : undefined}
                    className={`flex min-h-10 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium ${focusRing} ${
                      activeItem === item ? theme.active : theme.link
                    }`}
                  >
                    <item.icon aria-hidden="true" className="size-4 shrink-0" />
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
    </>
  );

  const brand = (
    <a href="/" onClick={(event) => follow(event, '/')} className={`inline-flex rounded-sm ${focusRing}`}>
      <BrandMark inverted={portal !== 'customer'} size="sm" />
    </a>
  );

  return (
    <div className="min-h-screen bg-[#F7F7F3] text-[#252B25]">
      <a
        href={`#${mainId}`}
        onClick={(event) => {
          event.preventDefault();
          main.current?.focus();
        }}
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:p-3"
      >
        Skip to main content
      </a>
      <StorageRecoveryNotice />
      <div className="lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
        <aside className={`sticky top-0 hidden h-dvh overflow-y-auto p-5 pb-20 lg:block ${theme.panel}`}>
          <div className="mb-5">{brand}</div>
          {renderNav()}
        </aside>
        <div className="min-w-0">
          <header className="flex min-h-16 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-[#E4E5DC] bg-white px-4 py-2 sm:px-6">
            <div className="flex min-w-0 items-center gap-2">
              <button
                type="button"
                ref={trigger}
                aria-label={`Open ${navigationLabel}`}
                aria-haspopup="dialog"
                aria-expanded={drawerOpen}
                aria-controls={drawerId}
                onClick={() => {
                  drawer.current?.showModal();
                  setDrawerOpen(true);
                }}
                className={`grid size-10 shrink-0 place-items-center rounded-lg text-[#1D472D] hover:bg-[#F5F1E5] lg:hidden ${focusRing}`}
              >
                <Menu aria-hidden="true" className="size-5" />
              </button>
              <span className="text-sm font-semibold text-[#1D472D]">{title}</span>
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
          </header>
          <main id={mainId} ref={main} tabIndex={-1} className="mx-auto w-full min-w-0 max-w-7xl p-4 sm:p-6 lg:p-8">
            <DevelopmentFixtureNotice />
            {children}
          </main>
        </div>
      </div>
      <dialog
        id={drawerId}
        ref={drawer}
        aria-label={navigationLabel}
        onClose={(event) => {
          if (event.currentTarget.open) return;
          setDrawerOpen(false);
          if (focusContent.current) {
            focusContent.current = false;
            main.current?.focus({ preventScroll: true });
          } else {
            trigger.current?.focus({ preventScroll: true });
          }
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            const bounds = event.currentTarget.getBoundingClientRect();
            if (event.clientX >= bounds.right || event.clientX < bounds.left) event.currentTarget.close();
          }
        }}
        className={`fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-72 max-w-[85vw] overflow-y-auto backdrop:bg-black/45 ${theme.panel}`}
      >
        <div className="p-5">
          <div className="mb-5 flex items-center justify-between gap-2">
            <button
              type="button"
              autoFocus
              aria-label={`Close ${navigationLabel}`}
              onClick={() => drawer.current?.close()}
              className={`order-2 grid size-10 shrink-0 place-items-center rounded-lg ${theme.link} ${focusRing}`}
            >
              <X aria-hidden="true" className="size-5" />
            </button>
            {brand}
          </div>
          {renderNav()}
        </div>
      </dialog>
    </div>
  );
}

function PortalActions({ authPath, shopLabel, signInLabel }: {
  authPath?: string;
  shopLabel?: string;
  signInLabel?: string;
}) {
  const { navigate } = useRouter();
  const { logout, isBusy } = useAppState();
  return (
    <>
      {authPath && (
        <button
          type="button"
          aria-label="Logout"
          disabled={isBusy}
          onClick={async () => {
            await logout();
            navigate(authPath);
          }}
          className={`inline-flex min-h-10 items-center gap-1 rounded-lg border border-[#CFD2C4] px-2.5 text-xs font-medium text-[#A32A24] hover:bg-[#FDF0EF] ${focusRing}`}
        >
          <LogOut aria-hidden="true" className="size-4" />
          <span className="hidden sm:inline">Logout</span>
        </button>
      )}
      {signInLabel && (
        <button type="button" onClick={() => navigate('/distributor/auth')} className={`min-h-10 px-2 text-xs font-semibold text-[#285B3B] hover:underline ${focusRing}`}>
          {signInLabel}
        </button>
      )}
      {shopLabel && (
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className={`inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[#CFD2C4] px-2.5 text-xs font-medium text-[#1D472D] hover:bg-[#F5F1E5] ${focusRing}`}
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          {shopLabel}
        </button>
      )}
    </>
  );
}

export function CustomerPortalLayout({ children }: { children: React.ReactNode }) {
  const { demoSession } = useAppState();
  const signedIn = canAccessCustomerPortal(demoSession);
  const groups: NavGroup[] = signedIn ? [
    { title: 'Account', items: [
      { label: 'Overview', to: '/account', icon: LayoutDashboard },
      { label: 'My Orders', to: '/account/orders', icon: ShoppingBag, section: true },
    ] },
    { title: 'Manage account', items: [
      { label: 'Profile', to: '/account/profile', icon: User },
      { label: 'Addresses', to: '/account/addresses', icon: MapPin },
    ] },
  ] : [
    { title: 'Access', items: [
      { label: 'Sign In / Register', to: '/account/auth', icon: Lock },
      { label: 'Password Recovery', to: '/account/recover-password', icon: KeyRound },
    ] },
  ];
  return (
    <PortalShell
      portal="customer" title="Customer Account" navigationLabel="Customer account navigation"
      groups={groups}
      account={signedIn && (
        <div className="mb-4 rounded-xl border border-[#E4E5DC] bg-white p-3 text-sm">
          <p className="font-semibold [overflow-wrap:anywhere]">{demoSession.displayName}</p>
          <p className="text-xs text-[#5A6258] [overflow-wrap:anywhere]">{demoSession.identifier}</p>
        </div>
      )}
      actions={<PortalActions authPath={signedIn ? '/account/auth' : undefined} shopLabel="Back to Shop" />}
    >
      {children}
    </PortalShell>
  );
}

export function DistributorPortalLayout({ children }: { children: React.ReactNode }) {
  const { activeDistributor, demoSession } = useAppState();
  const signedIn = canAccessDistributorPortal(demoSession);
  const onboarding: NavGroup = { title: 'Onboarding', items: [
    { label: 'Application Status', to: '/distributor/application-status', icon: ClipboardCheck },
    { label: 'Verification / KYC', to: '/distributor/kyc', icon: Award, allowed: signedIn },
  ] };
  const groups: NavGroup[] = signedIn ? [
    { title: 'Partner centre', items: [
      { label: 'Overview', to: '/distributor', icon: LayoutDashboard },
      { label: 'Business Profile', to: '/distributor/profile', icon: User },
      { label: 'Partner Support', to: '/distributor/support', icon: HelpCircle },
    ] },
    onboarding,
    { title: 'Orders & referrals', items: [
      { label: 'Distributor Orders', to: '/distributor/orders', icon: Package, section: true },
      { label: 'Referrals', to: '/distributor/referrals', icon: Users, section: true },
    ] },
    { title: 'Cashback', items: [
      { label: 'Cashback Summary', to: '/distributor/cashback', icon: Coins },
      { label: 'Cashback History', to: '/distributor/cashback/history', icon: FileText },
    ] },
    { title: 'Optional preview', items: [
      { label: 'Extended Wholesale Concepts', to: '/extensions/wholesale-shop', icon: Layers },
    ] },
  ] : [onboarding];
  return (
    <PortalShell
      portal="distributor" title="Distributor Centre" navigationLabel="Distributor navigation"
      groups={groups}
      account={signedIn && (
        <div className="mb-4 space-y-1 rounded-xl border border-[#3B6D4E] bg-[#163823] p-3 text-sm">
          <p className="font-semibold [overflow-wrap:anywhere]">{activeDistributor.businessName}</p>
          <p className="font-mono text-xs text-[#DDE5D5] [overflow-wrap:anywhere]">{activeDistributor.distributorCode}</p>
          <div className="flex flex-wrap gap-1.5 pt-1">
            <StatusBadge label={activeDistributor.status} tone={toneForStatus(activeDistributor.status)} />
            <StatusBadge label={`KYC: ${activeDistributor.kycStatus}`} tone={toneForStatus(activeDistributor.kycStatus)} />
          </div>
        </div>
      )}
      actions={<PortalActions authPath={signedIn ? '/distributor/auth' : undefined} signInLabel={signedIn ? undefined : 'Partner Sign In'} shopLabel="Storefront" />}
    >
      {children}
    </PortalShell>
  );
}

export function AdminPortalLayout({ children }: { children: React.ReactNode }) {
  const { demoSession } = useAppState();
  const signedIn = canAccessAdminPortal(demoSession);
  const { role } = demoSession;
  const groups: NavGroup[] = signedIn ? [
    { title: 'Operations', items: [
      { label: 'Admin Dashboard', to: '/admin', icon: LayoutDashboard },
      { label: 'Orders Queue', to: '/admin/orders', icon: ShoppingBag, allowed: canManageOrders(role) },
      { label: 'Customers Directory', to: '/admin/customers', icon: Users },
      { label: 'Sales Reports', to: '/admin/reports', icon: TrendingUp },
    ] },
    { title: 'Catalogue & content', items: [
      { label: 'Products & SKUs', to: '/admin/products', icon: Package, allowed: canManageCatalogueOrCms(role) },
      { label: 'Content CMS', to: '/admin/cms', icon: FileText, allowed: canManageCatalogueOrCms(role) },
    ] },
    { title: 'Partner onboarding', items: [
      { label: 'Applications Queue', to: '/admin/applications', icon: ClipboardCheck, allowed: canReviewApplications(role) },
      { label: 'Distributor Accounts', to: '/admin/distributors', icon: Users, allowed: canReviewApplications(role) },
      { label: 'KYC Review', to: '/admin/kyc-review', icon: ShieldAlert, allowed: canReviewKyc(role) },
      { label: 'Referral Hierarchy', to: '/admin/referrals', icon: Layers },
    ] },
    { title: 'Finance', items: [
      { label: 'Cashback Ledger', to: '/admin/cashback-ledger', icon: FileText },
      { label: 'Cashback Approvals', to: '/admin/cashback-approvals', icon: Coins, allowed: canApproveCashback(role) },
    ] },
    { title: 'Governance', items: [
      { label: 'Users & Roles', to: '/admin/users-roles', icon: Settings, allowed: canManageUsersRoles(role) },
      { label: 'Audit & System Health', to: '/admin/audit', icon: Lock },
    ] },
  ] : [{ title: 'Access', items: [{ label: 'Staff Sign In', to: '/admin/auth', icon: Lock }] }];
  return (
    <PortalShell
      portal="admin" title="Business Administration Console" navigationLabel="Business administration navigation"
      groups={groups}
      account={signedIn && (
        <div className="mb-4 border-b border-[#475147] pb-3 text-sm [overflow-wrap:anywhere]">
          <p className="font-semibold">{demoSession.displayName}</p>
          <p className="text-xs text-[#C1C9BF]">{getRoleDisplayLabel(role)}</p>
        </div>
      )}
      actions={signedIn && <PortalActions authPath="/admin/auth" />}
    >
      {children}
    </PortalShell>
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
