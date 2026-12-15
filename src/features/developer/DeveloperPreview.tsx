import { Code2, Search, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { isDeveloperPreview, useRouter } from '../../app/router';
import { useAppState } from '../../app/AppStateContext';
import { getRoleDisplayLabel } from '../../domain/permissions';
import type { DemoPersonaPreset } from '../../types';
import { experiences, findInspectionScreen, inspectionScreens, previewPersona, status } from './screens';
import { isConnectedPreviewPath } from '../console/paths';

type Experience = keyof typeof experiences;
const homes: Record<Experience, string> = {
  public: '/', commerce: '/shop', customer: '/account', distributor: '/distributor', admin: '/admin',
};
const control = 'inline-flex min-h-10 items-center justify-center rounded-lg border border-[#CFD2C4] bg-white px-3 py-1.5 text-sm font-semibold hover:bg-[#F7F7F3]';

export function DeveloperPreview() {
  const { search } = useRouter();
  return isDeveloperPreview(search) ? <Inspector /> : null;
}

function Inspector() {
  const { pathname, search, hash, navigate } = useRouter();
  const { activeRole, switchDemoPersona, simulateErrorNext, setSimulateErrorNext } = useAppState();
  const launcher = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState('');
  const [experience, setExperience] = useState<Experience | 'all'>('all');
  const current = findInspectionScreen(pathname, hash);
  const home = experience === 'all' ? current?.portal ?? 'public' : experience;
  const exit = new URLSearchParams(search);
  exit.delete('dev');
  const keywords = query.toLowerCase().trim().split(/\s+/);
  const results = inspectionScreens.filter(screen => {
    const text = `${screen.id} ${screen.name} ${screen.route} ${screen.role} ${screen.behaviour}`.toLowerCase();
    return (experience === 'all' || screen.portal === experience) && keywords.every(word => text.includes(word));
  });

  async function go(target: string, persona?: DemoPersonaPreset) {
    if (persona && !await switchDemoPersona(persona)) return;
    dialog.current?.close();
    navigate(target);
  }

  return (
    <>
      <button type="button" ref={launcher} aria-label="Open developer navigation" aria-haspopup="dialog" aria-controls="developer-navigation"
        onClick={() => dialog.current?.showModal()}
        className="fixed bottom-[max(.75rem,env(safe-area-inset-bottom))] left-[max(.75rem,env(safe-area-inset-left))] z-[60] inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[#1D472D] px-3 text-white shadow-lg hover:bg-[#285B3B] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#285B3B]">
        <Code2 size={18} aria-hidden="true" /><span className="text-[10px] font-bold uppercase tracking-wide">Simulation</span>
      </button>
      <dialog id="developer-navigation" ref={dialog} aria-labelledby="developer-title"
        onClose={() => launcher.current?.focus({ preventScroll: true })}
        onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}
        className="fixed inset-auto bottom-[max(1rem,env(safe-area-inset-bottom))] left-[max(.75rem,env(safe-area-inset-left))] m-0 max-h-[min(86dvh,38rem)] w-[min(calc(100%-1.5rem),28rem)] max-w-none overflow-auto rounded-2xl border border-[#CFD2C4] bg-[#F7F7F3] text-[#1D472D] shadow-xl backdrop:bg-black/20">
        <div className="space-y-3 p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h2 id="developer-title" className="font-editorial text-xl font-semibold">Developer navigation</h2>
              <p aria-live="polite" className="break-words text-sm">
                {current ? `${experiences[current.portal]} · ${current.name}` : 'Unregistered route'}
              </p>
            </div>
            <button type="button" className={control} aria-label="Close developer navigation" onClick={() => dialog.current?.close()}><X size={17} aria-hidden="true" /></button>
          </div>
          {isConnectedPreviewPath(pathname) ? (
            <p className="rounded-lg bg-[#E8F1EA] p-2 text-xs text-[#163823]">
              <strong>Connected screen · local development database</strong><br />
              Uses real local accounts and APIs. Changes here persist in the development database; production is never contacted.
            </p>
          ) : (
            <p className="rounded-lg bg-[#FFF8E8] p-2 text-xs text-[#704607]">
              <strong>Local simulation · {getRoleDisplayLabel(activeRole)}</strong><br />
              Fictional records and tab-local changes only. No live accounts, orders, payments or stock changes.
            </p>
          )}
          <div className="flex flex-wrap gap-1.5" aria-label="Switch experience">
            {Object.entries(experiences).map(([key, label]) => (
              <button type="button" key={key} className={control} aria-pressed={experience === key}
                onClick={() => { if (isExperience(key)) { setExperience(key); setQuery(''); void go(homes[key], previewPersona(key) ?? 'public_visitor'); } }}>
                {label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={control} onClick={() => void go(homes[home], previewPersona(home) ?? 'public_visitor')}>Experience home</button>
            <button type="button" className={control} aria-pressed={simulateErrorNext}
              onClick={() => setSimulateErrorNext(!simulateErrorNext)}>Fail next fixture write</button>
            <a className={control} data-exit-developer-preview href={`${window.location.origin}${pathname}${exit.size ? `?${exit}` : ''}${hash}`}>Exit Developer Mode</a>
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <label className="min-w-40 flex-1 space-y-1 text-sm font-semibold">
              <span>Search screens</span>
              <span className="relative block">
                <Search size={15} aria-hidden="true" className="pointer-events-none absolute left-2.5 top-3" />
                <input type="search" value={query} onChange={event => { setQuery(event.target.value); if (event.target.value) setExperience('all'); }}
                  className="block min-h-10 w-full rounded-lg border border-[#CFD2C4] bg-white pl-8 pr-2 font-normal" placeholder="Name, route, role, or ID" />
              </span>
            </label>
            <button type="button" className={control} onClick={() => { setExperience('all'); setQuery(''); }}>All screens</button>
          </div>
          <p role="status" className="text-xs">{results.length} of {inspectionScreens.length} screens{!results.length ? ' — no screens match.' : ''}</p>
          <nav aria-label="Screen directory" className="max-h-[min(34dvh,18rem)] space-y-3 overflow-y-auto">
            {Object.entries(experiences).map(([key, label]) => {
              const group = results.filter(screen => screen.portal === key);
              if (!group.length) return null;
              return (
                <section key={key} aria-label={label}>
                  <h3 className="mb-1 text-xs font-bold uppercase tracking-wide">{label}</h3>
                  <ul className="space-y-1">
                    {group.map(screen => (
                      <li key={screen.id} className="rounded-lg border border-[#E4E5DC] bg-white">
                        <a href={previewHref(screen.target)} aria-current={screen === current ? 'page' : undefined}
                          onClick={event => {
                            if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
                              event.preventDefault();
                              void go(screen.target, previewPersona(screen.portal));
                            }
                          }} className={`block rounded-lg px-2 py-1.5 text-sm font-semibold hover:bg-[#F7F7F3] ${screen === current ? 'bg-[#F5F1E5]' : ''}`}>
                          {screen.id.startsWith('SC-') ? `${screen.id} · ` : ''}{screen.name}
                        </a>
                        <details className="px-2 pb-1.5 text-xs text-[#5A6258]">
                          <summary className="cursor-pointer">Status and access</summary>
                          <p className="break-words font-mono">{screen.route}</p>
                          <p>{screen.visibility} · {screen.role}</p>
                          <p><strong>{status[screen.evidence[0]]}.</strong> {screen.evidence[1]}</p>
                        </details>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </nav>
        </div>
      </dialog>
    </>
  );
}

function isExperience(value: string): value is Experience {
  return Object.hasOwn(experiences, value);
}

function previewHref(target: string) {
  const url = new URL(target, window.location.origin);
  url.searchParams.set('dev', '1');
  return url.pathname + url.search + url.hash;
}
