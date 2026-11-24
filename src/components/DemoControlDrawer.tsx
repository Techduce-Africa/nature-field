import { useState } from 'react';
import {
  AlertTriangle,
  ChevronUp,
  Layers,
  LogOut,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Sliders,
  Store,
  User,
  Users,
  X,
} from 'lucide-react';
import { useAppState } from '../app/AppStateContext';
import { useRouter } from '../app/router';
import { getRoleDisplayLabel } from '../domain/permissions';
import { DemoPersonaPreset } from '../types';
import { Button } from './ui';

const PERSONA_OPTIONS: { id: DemoPersonaPreset; label: string }[] = [
  { id: 'public_visitor', label: 'Public Visitor (Signed Out)' },
  { id: 'customer', label: 'Customer — Adaobi Okafor' },
  { id: 'dist_active', label: 'Distributor — Active (Chidinma)' },
  { id: 'dist_pending_kyc', label: 'Distributor — Pending KYC (Hauwa)' },
  { id: 'dist_suspended', label: 'Distributor — Suspended (Bolanle)' },
  { id: 'staff_ops', label: 'Staff — Operations / CS' },
  { id: 'staff_kyc', label: 'Staff — KYC Reviewer' },
  { id: 'staff_finance', label: 'Staff — Finance Reviewer' },
  { id: 'staff_admin', label: 'Staff — Super Admin' },
];

export function DemoControlDrawer() {
  const {
    demoSession,
    switchDemoPersona,
    logout,
    resetDemoData,
    simulateErrorNext,
    setSimulateErrorNext,
    isBusy,
  } = useAppState();
  const { navigate } = useRouter();
  const [open, setOpen] = useState(false);

  return (
    <div className="fixed bottom-4 left-4 z-40">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded="false"
          aria-label="Open Demo Controls and Role Switcher"
          className="inline-flex items-center gap-2 rounded-full border border-[#CFD2C4] bg-[#1D472D] px-3.5 py-2 text-xs font-medium text-[#FFFEFA] shadow-md hover:bg-[#163823] cursor-pointer"
        >
          <Sliders className="w-3.5 h-3.5 text-[#A4B07C]" />
          <span className="max-w-[160px] truncate">{getRoleDisplayLabel(demoSession.role)}</span>
          <ChevronUp className="w-3.5 h-3.5 text-[#DDE5D5]" />
        </button>
      ) : (
        <div
          role="dialog"
          aria-label="Developer Demo Controls"
          className="w-[340px] max-w-[calc(100vw-2rem)] rounded-2xl border border-[#CFD2C4] bg-[#FFFEFA] p-4 shadow-2xl space-y-3.5 text-xs"
        >
          <div className="flex items-start justify-between gap-2 border-b border-[#E4E5DC] pb-2.5">
            <div>
              <p className="font-semibold text-[#1D472D]">Demo Controls &amp; Role Switcher</p>
              <p className="text-[11px] text-[#5A6258]">
                UX Simulation Only — Not Production Security
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Collapse demo controls"
              className="rounded-lg p-1 text-[#5A6258] hover:bg-[#F5F1E5] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="demo-persona-select"
              className="block text-[11px] font-semibold uppercase tracking-wider text-[#6F734B]"
            >
              Active Persona ({demoSession.isAuthenticated ? 'Signed In' : 'Guest'})
            </label>
            <select
              id="demo-persona-select"
              disabled={isBusy}
              value={
                !demoSession.isAuthenticated
                  ? 'public_visitor'
                  : demoSession.role === 'customer'
                    ? 'customer'
                    : demoSession.activeDistributorId === 'dist-003'
                      ? 'dist_pending_kyc'
                      : demoSession.activeDistributorId === 'dist-004'
                        ? 'dist_suspended'
                        : demoSession.activeDistributorId
                          ? 'dist_active'
                          : demoSession.role === 'ops_staff'
                            ? 'staff_ops'
                            : demoSession.role === 'kyc_reviewer'
                              ? 'staff_kyc'
                              : demoSession.role === 'finance_reviewer'
                                ? 'staff_finance'
                                : 'staff_admin'
              }
              onChange={(e) => switchDemoPersona(e.target.value as DemoPersonaPreset)}
              className="w-full rounded-lg border border-[#CFD2C4] bg-white px-2.5 py-2 text-xs text-[#252B25]"
            >
              {PERSONA_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6F734B]">
              Portal Destinations
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  navigate('/');
                  setOpen(false);
                }}
                className="flex items-center gap-1.5 rounded-lg border border-[#E4E5DC] bg-white px-2.5 py-1.5 hover:bg-[#F5F1E5] cursor-pointer"
              >
                <ShoppingBag className="w-3.5 h-3.5 text-[#285B3B]" />
                <span>Storefront</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  navigate('/account');
                  setOpen(false);
                }}
                className="flex items-center gap-1.5 rounded-lg border border-[#E4E5DC] bg-white px-2.5 py-1.5 hover:bg-[#F5F1E5] cursor-pointer"
              >
                <User className="w-3.5 h-3.5 text-[#285B3B]" />
                <span>Customer</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  navigate('/distributor');
                  setOpen(false);
                }}
                className="flex items-center gap-1.5 rounded-lg border border-[#E4E5DC] bg-white px-2.5 py-1.5 hover:bg-[#F5F1E5] cursor-pointer"
              >
                <Users className="w-3.5 h-3.5 text-[#285B3B]" />
                <span>Distributor</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  navigate('/admin');
                  setOpen(false);
                }}
                className="flex items-center gap-1.5 rounded-lg border border-[#E4E5DC] bg-white px-2.5 py-1.5 hover:bg-[#F5F1E5] cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#285B3B]" />
                <span>Admin</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  navigate('/extensions/wholesale-shop');
                  setOpen(false);
                }}
                className="flex items-center gap-1.5 rounded-lg border border-[#E4E5DC] bg-white px-2.5 py-1.5 hover:bg-[#F5F1E5] cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5 text-[#945608]" />
                <span>Optional (X)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  navigate('/screen-map');
                  setOpen(false);
                }}
                className="flex items-center gap-1.5 rounded-lg border border-[#E4E5DC] bg-white px-2.5 py-1.5 hover:bg-[#F5F1E5] cursor-pointer"
              >
                <Store className="w-3.5 h-3.5 text-[#285B3B]" />
                <span>60-Screen Map</span>
              </button>
            </div>
          </div>

          <div className="border-t border-[#E4E5DC] pt-2.5 space-y-2">
            <label className="flex items-center justify-between gap-2 rounded-lg border border-[#E4E5DC] bg-[#F7F7F3] px-2.5 py-2 cursor-pointer">
              <span className="flex items-center gap-1.5 text-[11px] font-medium text-[#252B25]">
                <AlertTriangle className="w-3.5 h-3.5 text-[#945608]" />
                Simulate Next Write Error
              </span>
              <input
                type="checkbox"
                checked={simulateErrorNext}
                onChange={(e) => setSimulateErrorNext(e.target.checked)}
                className="accent-[#C34740]"
              />
            </label>

            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                className="flex-1"
                disabled={isBusy}
                onClick={resetDemoData}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Demo Data</span>
              </Button>
              {demoSession.isAuthenticated && (
                <Button size="sm" variant="ghost" disabled={isBusy} onClick={logout}>
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Logout</span>
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
