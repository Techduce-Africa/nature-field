import { useEffect, useState, type ElementType, type ReactNode } from 'react';
import { ArrowUpRight, LogOut, Menu, X } from 'lucide-react';
import { useRouter } from '../../app/router';
import { BrandMark } from '../../components/BrandMark';
import { WorkspaceSwitcher } from './AdminConsole';
import { consoleApi, errorText, type Me, type Workspace } from './api';
import { useDialog, useNotice } from './kit';

export interface PortalNavItem { path: string; label: string; icon: ElementType; count?: number; group?: string }

export function PortalShell({ me, workspace, name, signIn, path, nav, children }: {
  me: Me; workspace: Workspace['id']; name: string; signIn: string; path: string; nav: PortalNavItem[]; children: ReactNode;
}) {
  const { navigate } = useRouter();
  const notice = useNotice();
  const [open, setOpen] = useState(false);
  const mobileRef = useDialog(open, () => setOpen(false));
  useEffect(() => setOpen(false), [path]);
  async function signOut() {
    try { await consoleApi.signOut(); navigate(signIn, true); }
    catch (failure) { notice('error', errorText(failure, 'Could not sign out.')); }
  }
  const sidebar = (mobile: boolean) => (
    <div className="flex h-full flex-col bg-[#163823] text-white">
      <div className="flex items-center justify-between px-6 pb-5 pt-6">
        <a href="/" aria-label="Nature Field home" onClick={e => { e.preventDefault(); navigate('/'); }}><BrandMark inverted size="sm" /></a>
        {mobile && <button type="button" aria-label="Close navigation" onClick={() => setOpen(false)} className="rounded-lg p-2 hover:bg-white/10"><X aria-hidden className="size-5" /></button>}
      </div>
      <div className="mx-4 rounded-xl border border-white/10 bg-white/5 px-3 py-3">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#9CB995]">{workspace === 'customer' ? 'Customer portal' : 'Distributor centre'}</p>
        <p className="mt-1 truncate text-sm font-semibold">{name}</p>
        {me.workspaces.length > 1 && <div className="mt-3"><WorkspaceSwitcher me={me} current={workspace} /></div>}
      </div>
      <nav aria-label={workspace === 'customer' ? 'Customer account' : 'Distributor centre'} className="mt-5 flex-1 overflow-y-auto px-3 pb-5">
        <ul className="space-y-1">{nav.map((item, i) => (
          <li key={item.path}>
            {item.group && (i === 0 || nav[i - 1].group !== item.group) && <p className={`${i ? 'mt-6' : ''} px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#9CB995]`}>{item.group}</p>}
            <a href={item.path} aria-current={path === item.path ? 'page' : undefined} onClick={e => { e.preventDefault(); setOpen(false); navigate(item.path); }}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${path === item.path ? 'bg-[#E8EEDC] font-semibold text-[#163823] shadow-sm' : 'text-[#DCE6D8] hover:bg-white/10'}`}>
              <item.icon aria-hidden className="size-[18px] shrink-0" /><span className="flex-1">{item.label}</span>
              {!!item.count && <span className="rounded-md bg-[#DDE5C8] px-1.5 text-[11px] font-semibold text-[#163823]">{item.count}</span>}
            </a>
          </li>
        ))}</ul>
      </nav>
      <div className="border-t border-white/10 p-4">
        <a href="/" onClick={e => { e.preventDefault(); navigate('/'); }} className="mb-3 flex items-center gap-2 px-2 text-xs text-[#C2D2BD] hover:text-white">
          <ArrowUpRight aria-hidden className="size-4" />Public website
        </a>
        <div className="flex items-center gap-3 rounded-xl bg-white/5 p-2">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#DDE5C8] font-semibold uppercase text-[#163823]">{name.slice(0, 1)}</span>
          <div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold">{name}</p><p className="truncate text-[11px] text-[#B9C9B5]">{me.email}</p></div>
          <button type="button" aria-label="Sign out" onClick={() => void signOut()} className="rounded-lg p-2 text-[#DCE6D8] hover:bg-white/10"><LogOut aria-hidden className="size-4" /></button>
        </div>
      </div>
    </div>
  );
  return (
    <div className="min-h-screen bg-[#F5F6F1]">
      <a href="#portal-main" className="sr-only z-50 rounded-lg bg-white p-3 focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>
      <aside aria-label="Workspace sidebar" className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">{sidebar(false)}</aside>
      {open && <div className="fixed inset-0 z-50 lg:hidden">
        <button type="button" aria-label="Dismiss navigation" tabIndex={-1} className="absolute inset-0 bg-[#102b1c]/50 backdrop-blur-[1px]" onClick={() => setOpen(false)} />
        <div ref={mobileRef} role="dialog" aria-modal="true" aria-label="Workspace navigation" className="relative h-full w-72 max-w-[85vw] shadow-2xl">{sidebar(true)}</div>
      </div>}
      <div className="min-w-0 lg:pl-64">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-[#E4E5DC] bg-white/95 px-4 py-3 backdrop-blur sm:px-8">
          <button type="button" aria-label="Open navigation" aria-expanded={open} onClick={() => setOpen(true)} className="rounded-lg p-2 hover:bg-[#F0F1EC] lg:hidden"><Menu aria-hidden className="size-5" /></button>
          <div className="min-w-0"><p className="text-[10px] font-semibold uppercase tracking-widest text-[#6F786D]">{workspace === 'customer' ? 'Your account' : 'Partner workspace'}</p>
            <p className="text-sm font-semibold text-[#163823]">{nav.find(item => item.path === path)?.label ?? 'Overview'}</p></div>
          <span className="ml-auto hidden text-xs text-[#6F786D] sm:block">{name}</span>
        </header>
        <main id="portal-main" tabIndex={-1} className="mx-auto max-w-7xl px-4 py-6 outline-none sm:px-8 sm:py-8">{children}</main>
      </div>
    </div>
  );
}
