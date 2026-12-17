import React, { createContext, lazy, Suspense, useContext, useEffect, useMemo, useState } from 'react';
import {
  Activity, BarChart3, Boxes, ChevronDown, ClipboardList, FileText, Globe, Image as ImageIcon, LayoutDashboard, LogOut, Menu,
  Package, Settings2, ShieldCheck, Store, Truck, Users, X,
} from 'lucide-react';
import { isDeveloperPreview, useRouter } from '../../app/router';
import { BrandMark } from '../../components/BrandMark';
import { Button } from '../../components/ui';
import { consoleApi, errorText, type Me, type Workspace } from './api';
import { ErrorPanel, Loading, NoticeProvider, useLoad, useNotice } from './kit';
import { isStaffRole, permissions as allPermissions, roleLabels, type Permission } from '../../services/staffPermissions';

const OverviewPage = lazy(() => import('./admin/Overview').then(m => ({ default: m.OverviewPage })));
const ReportsPage = lazy(() => import('./admin/Overview').then(m => ({ default: m.ReportsPage })));
const ActivityPage = lazy(() => import('./admin/Overview').then(m => ({ default: m.ActivityPage })));
const ProductsPage = lazy(() => import('./admin/Catalogue').then(m => ({ default: m.ProductsPage })));
const InventoryPage = lazy(() => import('./admin/Catalogue').then(m => ({ default: m.InventoryPage })));
const DistributorsPage = lazy(() => import('./admin/Wholesale').then(m => ({ default: m.DistributorsPage })));
const ApplicationsPage = lazy(() => import('./admin/Applications').then(m => ({ default: m.ApplicationsPage })));
const WholesaleRulesPage = lazy(() => import('./admin/Wholesale').then(m => ({ default: m.WholesaleRulesPage })));
const OrdersPage = lazy(() => import('./admin/Wholesale').then(m => ({ default: m.OrdersPage })));
const ContentPage = lazy(() => import('./admin/Content').then(m => ({ default: m.ContentPage })));
const MediaPage = lazy(() => import('./admin/Media').then(m => ({ default: m.MediaPage })));
const RetailOrdersPage = lazy(() => import('./admin/Retail').then(m => ({ default: m.RetailOrdersPage })));
const StoreSettingsPage = lazy(() => import('./admin/Retail').then(m => ({ default: m.StoreSettingsPage })));
const SettingsPage = lazy(() => import('./admin/Settings').then(m => ({ default: m.SettingsPage })));
const CustomersPage = lazy(() => import('./admin/Engagement').then(m => ({ default: m.CustomersPage })));
const SupportDeskPage = lazy(() => import('./admin/Engagement').then(m => ({ default: m.SupportDeskPage })));
const FinancePage = lazy(() => import('./admin/Finance').then(m => ({ default: m.FinancePage })));
const EnquiriesPage = lazy(() => import('./admin/Enquiries').then(m => ({ default: m.EnquiriesPage })));
const UsersPage = lazy(() => import('./admin/Users').then(m => ({ default: m.UsersPage })));
const IntelligencePage = lazy(() => import('./admin/Intelligence').then(m => ({ default: m.IntelligencePage })));

type Need = Permission | readonly Permission[];
interface ConsoleState { me: Me; role: string; permissions: readonly Permission[]; can(need: Need): boolean; canManage: boolean }
const ConsoleContext = createContext<ConsoleState | null>(null);
// The permission governing changes on the current page; the server enforces the same permission.
const ScopeContext = createContext<Need | null>(null);
export function useConsole() {
  const value = useContext(ConsoleContext);
  const scope = useContext(ScopeContext);
  if (!value) throw new Error('useConsole must be used inside the admin console');
  return { ...value, canManage: scope ? value.can(scope) : value.canManage };
}
const settingsNeeds: Need = ['settings.business', 'settings.commerce', 'settings.security', 'staff.manage', 'kyc.configure'];
const applicationNeeds: Need = ['distributors.manage', 'kyc.review'];

const nav = [
  { group: 'Workspace', items: [
    { path: '/admin', label: 'Overview', icon: LayoutDashboard },
    { path: '/admin/reports', label: 'Reports', icon: BarChart3 },
    { path: '/admin/intelligence', label: 'Distributor Intelligence', icon: Globe, need: 'distributors.manage' as Need },
  ] },
  { group: 'Commerce', items: [
    { path: '/admin/orders', label: 'Wholesale orders', icon: ClipboardList },
    { path: '/admin/retail-orders', label: 'Retail orders', icon: ClipboardList },
    { path: '/admin/user-management', label: 'User management', icon: Users, need: ['customers.manage', 'distributors.manage'] as Need },
    { path: '/admin/customers', label: 'Customers (legacy)', icon: Users },
    { path: '/admin/products', label: 'Products', icon: Package },
    { path: '/admin/inventory', label: 'Inventory', icon: Boxes },
    { path: '/admin/distributors', label: 'Distributors', icon: Users },
    { path: '/admin/applications', label: 'Distributor applications', icon: ClipboardList, need: applicationNeeds },
    { path: '/admin/wholesale', label: 'Wholesale rules', icon: Store },
    { path: '/admin/finance', label: 'Finance & rewards', icon: BarChart3, need: 'finance.view' as Need },
    { path: '/admin/support', label: 'Support desk', icon: ClipboardList },
    { path: '/admin/enquiries', label: 'Enquiries', icon: ClipboardList, need: 'support.manage' as Need },
  ] },
  { group: 'Content', items: [
    { path: '/admin/content', label: 'Content & blog', icon: FileText },
    { path: '/admin/media', label: 'Media library', icon: ImageIcon },
  ] },
  { group: 'Governance', items: [
    { path: '/admin/activity', label: 'Activity log', icon: Activity, need: 'activity.view' as Need },
    { path: '/admin/settings', label: 'Settings', icon: Settings2, need: settingsNeeds },
  ] },
];

export { adminConsolePaths } from './paths';

const pageScope: Record<string, Need> = {
  '/admin/orders': 'orders.manage', '/admin/retail-orders': 'orders.manage', '/admin/store-settings': 'settings.commerce',
  '/admin/settings': settingsNeeds, '/admin/customers': 'customers.manage', '/admin/finance': 'finance.manage',
  '/admin/cashback-ledger': 'finance.manage', '/admin/cashback-approvals': 'finance.manage', '/admin/support': 'support.manage',
  '/admin/products': 'catalogue.manage', '/admin/inventory': 'inventory.manage', '/admin/distributors': 'distributors.manage',
  '/admin/applications': applicationNeeds, '/admin/wholesale': 'wholesale.configure', '/admin/content': 'content.manage',
  '/admin/cms': 'content.manage', '/admin/media': 'media.manage', '/admin/activity': 'activity.view',
};
const pageNeedsToView: Record<string, Need> = {
  '/admin/finance': 'finance.view', '/admin/cashback-ledger': 'finance.view', '/admin/cashback-approvals': 'finance.view',
  '/admin/activity': 'activity.view', '/admin/settings': settingsNeeds, '/admin/store-settings': settingsNeeds,
  '/admin/applications': applicationNeeds,
};

function Page({ path }: { path: string }) {
  const { can } = useConsole();
  const view = pageNeedsToView[path];
  if (view && !can(view)) return <ErrorPanel message="Your staff role does not include access to this area. Ask a Super Administrator if you need it." />;
  return <ScopeContext.Provider value={pageScope[path] ?? null}><PageBody path={path} /></ScopeContext.Provider>;
}

function PageBody({ path }: { path: string }) {
  switch (path) {
    case '/admin': return <OverviewPage />;
    case '/admin/reports': return <ReportsPage />;
    case '/admin/orders': return <OrdersPage />;
    case '/admin/retail-orders': return <RetailOrdersPage />;
    case '/admin/store-settings': return <StoreSettingsPage />;
    case '/admin/settings': return <SettingsPage />;
    case '/admin/user-management': return <UsersPage />;
    case '/admin/customers': return <CustomersPage />;
    case '/admin/enquiries': return <EnquiriesPage />;
    case '/admin/finance': case '/admin/cashback-ledger': case '/admin/cashback-approvals': return <FinancePage />;
    case '/admin/support': return <SupportDeskPage />;
    case '/admin/products': return <ProductsPage />;
    case '/admin/inventory': return <InventoryPage />;
    case '/admin/distributors': return <DistributorsPage />;
    case '/admin/applications': return <ApplicationsPage />;
    case '/admin/wholesale': return <WholesaleRulesPage />;
    case '/admin/content': case '/admin/cms': return <ContentPage />;
    case '/admin/media': return <MediaPage />;
    case '/admin/activity': return <ActivityPage />;
    case '/admin/intelligence': return <IntelligencePage />;
    default: return null;
  }
}

export function WorkspaceSwitcher({ me, current }: { me: Me; current: Workspace['id'] }) {
  const { navigate } = useRouter();
  const notice = useNotice();
  const [open, setOpen] = useState(false);
  const active = me.workspaces.find(w => w.id === current);
  if (me.workspaces.length < 2) return null;
  async function choose(workspace: Workspace) {
    setOpen(false);
    if (workspace.id === current) return;
    try { const { workspace: target } = await consoleApi.switchWorkspace(workspace.id); navigate(target.path); }
    catch (failure) { notice('error', errorText(failure, 'Could not switch workspace.')); }
  }
  return (
    <div className="relative">
      <button type="button" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-left text-xs text-white hover:bg-white/10">
        <span><span className="block text-[10px] uppercase tracking-wider text-[#B9C9B5]">Workspace</span>{active?.label}</span>
        <ChevronDown aria-hidden className="size-4" />
      </button>
      {open && (
        <div role="menu" className="absolute inset-x-0 z-20 mt-1 overflow-hidden rounded-xl border border-[#E4E5DC] bg-white py-1 shadow-xl">
          {me.workspaces.map(w => (
            <button key={w.id} type="button" role="menuitemradio" aria-checked={w.id === current} onClick={() => void choose(w)}
              className={`block w-full px-3 py-2 text-left text-sm hover:bg-[#F5F6F1] ${w.id === current ? 'font-semibold text-[#1D472D]' : 'text-[#2F362F]'}`}>
              {w.label}<span className="block text-[11px] capitalize text-[#6F786D]">{w.role}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Shell({ state, path }: { state: ConsoleState; path: string }) {
  const { navigate } = useRouter();
  const notice = useNotice();
  const [menu, setMenu] = useState(false);
  const current = path === '/admin/cms' ? '/admin/content' : path.startsWith('/admin/cashback-') ? '/admin/finance' : path;
  useEffect(() => setMenu(false), [path]);
  async function signOut() {
    try { await consoleApi.signOut(); navigate('/admin/auth', true); }
    catch (failure) { notice('error', errorText(failure, 'Could not sign out.')); }
  }
  const sidebar = (
    <div className="flex h-full flex-col bg-[#163823] text-white">
      <div className="flex items-center justify-between px-5 pb-4 pt-5">
        <a href="/admin" onClick={e => { e.preventDefault(); navigate('/admin'); }}><BrandMark inverted size="sm" /></a>
        <button type="button" className="rounded-lg p-1.5 lg:hidden" aria-label="Close navigation" onClick={() => setMenu(false)}><X aria-hidden className="size-5" /></button>
      </div>
      <div className="px-4"><WorkspaceSwitcher me={state.me} current="admin" /></div>
      <nav aria-label="Administration" className="mt-4 flex-1 space-y-5 overflow-y-auto px-3 pb-4">
        {nav.map(group => (
          <div key={group.group}>
            <p className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8FA98B]">{group.group}</p>
            <ul className="space-y-0.5">
              {group.items.filter(item => !('need' in item) || state.can(item.need as Need)).map(item => {
                const active = current === item.path;
                return (
                  <li key={item.path}>
                    <a href={item.path} aria-current={active ? 'page' : undefined}
                      onClick={e => { e.preventDefault(); navigate(item.path); }}
                      className={`flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm transition-colors ${active ? 'bg-white text-[#163823] font-semibold' : 'text-[#DCE6D8] hover:bg-white/10'}`}>
                      <item.icon aria-hidden className="size-4" />{item.label}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="border-t border-white/10 p-4">
        <div className="flex items-center gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#DDE5C8] text-sm font-semibold uppercase text-[#163823]">{(state.me.name || state.me.email).slice(0, 1)}</span>
          <div className="min-w-0 flex-1 text-xs">
            <p className="truncate font-semibold">{state.me.name || state.me.email}</p>
            <p className="flex items-center gap-1 capitalize text-[#B9C9B5]"><ShieldCheck aria-hidden className="size-3" />{roleLabel(state.role)}{!state.permissions.length && ' · read only'}</p>
          </div>
          <button type="button" onClick={() => void signOut()} aria-label="Sign out" className="rounded-lg p-2 text-[#DCE6D8] hover:bg-white/10"><LogOut aria-hidden className="size-4" /></button>
        </div>
      </div>
    </div>
  );
  return (
    <div className="min-h-screen bg-[#F5F6F1]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">{sidebar}</aside>
      {menu && <div className="fixed inset-0 z-40 lg:hidden"><button type="button" aria-label="Close navigation" className="absolute inset-0 bg-black/40" onClick={() => setMenu(false)} />
        <div className="relative h-full w-72 max-w-[85vw]">{sidebar}</div></div>}
      <div className="lg:pl-64">
        <div className="sticky top-0 z-20 flex items-center gap-3 border-b border-[#E4E5DC] bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
          <button type="button" aria-label="Open navigation" aria-expanded={menu} onClick={() => setMenu(true)} className="rounded-lg p-2 hover:bg-[#F0F1EC]"><Menu aria-hidden className="size-5" /></button>
          <BrandMark size="sm" />
          <span className="ml-auto inline-flex items-center gap-1 text-xs text-[#5A6258]"><Truck aria-hidden className="size-3.5" />Admin</span>
        </div>
        {!state.permissions.length && <p className="border-b border-[#EED29A] bg-[#FFF8E8] px-4 py-2 text-center text-xs text-[#6A4305] sm:px-8">You have read-only access. Changes are disabled for viewer accounts.</p>}
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-8">
          <Suspense fallback={<Loading />}><Page path={path} /></Suspense>
        </main>
      </div>
    </div>
  );
}

const devMe: Me = { email: 'dev-admin@example.test', name: 'Developer Admin', workspaces: [{ id: 'admin', label: 'Administration', role: 'admin', path: '/admin', permissions: [...allPermissions] }] };

export function AdminConsole({ path }: { path: string }) {
  const { navigate } = useRouter();
  const sim = isDeveloperPreview(window.location.search);
  const { data: me, error, loading, reload } = useLoad(() => sim ? Promise.resolve(devMe) : consoleApi.me(), [sim]);
  const state = useMemo<ConsoleState | null>(() => {
    const admin = me?.workspaces.find(w => w.id === 'admin');
    if (!me || !admin) return null;
    const permissions = admin.permissions ?? [];
    const can = (need: Need) => (typeof need === 'string' ? [need] : need).some(p => permissions.includes(p));
    return { me, role: admin.role, permissions, can, canManage: admin.role === 'admin' };
  }, [me]);
  useEffect(() => {
    if (me && !state) navigate(me.workspaces[0]?.path ?? '/admin/auth', true);
  }, [me, state, navigate]);
  if (error) return <div className="mx-auto max-w-xl p-8"><ErrorPanel message={error} retry={reload} /></div>;
  if (loading || !state) return <div className="mx-auto max-w-xl p-8"><Loading label="Opening administration…" rows={3} /></div>;
  return (
    <ConsoleContext.Provider value={state}>
      <NoticeProvider><Shell state={state} path={path} /></NoticeProvider>
    </ConsoleContext.Provider>
  );
}

export function ReadOnlyHint() {
  const { canManage } = useConsole();
  return canManage ? null : <p className="text-xs text-[#6A4305]">Your staff role cannot make changes here.</p>;
}

export function roleLabel(role: string) { return isStaffRole(role) ? roleLabels[role] : role; }

export function ManageButton(props: React.ComponentProps<typeof Button>) {
  const { canManage } = useConsole();
  return <Button {...props} disabled={!canManage || props.disabled} title={canManage ? props.title : 'Your staff role cannot make changes here'} />;
}
