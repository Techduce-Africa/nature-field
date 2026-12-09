import { useRef, useState, type ReactNode } from 'react';
import { isDeveloperPreview, useRouter } from '../../app/router';
import { experiences, findInspectionScreen, inspectionScreens, status } from './screens';

const button = 'inline-flex min-h-10 items-center justify-center rounded-lg border border-[#CFD2C4] bg-white px-3 py-1.5 text-sm font-semibold text-[#1D472D] hover:bg-[#F7F7F3] disabled:opacity-50';
type Screen = (typeof inspectionScreens)[number];
type Experience = keyof typeof experiences;

function previewHref(target: string) {
  const url = new URL(target, window.location.origin);
  url.searchParams.set('dev', '1');
  return url.pathname + url.search + url.hash;
}

export function DeveloperPreview({ children }: { children: ReactNode }) {
  const { search } = useRouter();
  if (!isDeveloperPreview(search)) return children;
  return <Inspector>{children}</Inspector>;
}

function Inspector({ children }: { children: ReactNode }) {
  const { pathname, search, hash, navigate } = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [experience, setExperience] = useState<Experience | 'all'>('all');
  const toggle = useRef<HTMLButtonElement>(null);
  const current = findInspectionScreen(pathname, hash);
  const index = current ? inspectionScreens.indexOf(current) : -1;
  const exit = new URLSearchParams(search);
  exit.delete('dev');
  const exitQuery = exit.toString();
  const keywords = query.toLowerCase().trim().split(/\s+/);
  const results = inspectionScreens.filter(screen => {
    const text = `${screen.id} ${screen.name} ${screen.route} ${screen.role} ${screen.behaviour}`.toLowerCase();
    return (experience === 'all' || screen.portal === experience) && keywords.every(word => text.includes(word));
  });

  function go(screen: Screen) {
    setOpen(false);
    navigate(screen.target);
    toggle.current?.focus({ preventScroll: true });
  }

  return (
    <>
      <aside aria-label="Developer Mode" className="relative z-10 border-b border-[#CFD2C4] bg-[#F5F1E5] text-[#1D472D]">
        <div className="mx-auto max-w-7xl space-y-3 px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-widest">Developer Mode · Local read-only inspection</p>
              <p aria-live="polite" className="break-words text-sm">
                {current ? `${current.id === current.name ? current.name : `${current.id} · ${current.name}`} — Preview role: ${current.role}` : 'Unregistered route — Preview role: none'}
              </p>
              {current && <p className="text-xs">{current.visibility} · {status[current.evidence[0]]}</p>}
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" ref={toggle} className={button} aria-expanded={open} aria-controls="developer-directory" onClick={() => setOpen(!open)}>
                {open ? 'Minimise directory' : 'Open screen directory'}
              </button>
              <a className={button} href={`${window.location.origin}${pathname}${exitQuery ? `?${exitQuery}` : ''}${hash}`}>Exit Developer Mode</a>
            </div>
          </div>
          <div id="developer-directory" hidden={!open} className="space-y-3 rounded-xl border border-[#CFD2C4] bg-white p-3 sm:p-4">
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" className={button} onClick={() => go(inspectionScreens[0])}>Preview home</button>
              <button type="button" className={button} disabled={index < 1} onClick={() => go(inspectionScreens[index - 1])}>Previous screen</button>
              <button type="button" className={button} disabled={index < 0 || index >= inspectionScreens.length - 1} onClick={() => go(inspectionScreens[index + 1])}>Next screen</button>
            </div>
            <p className="text-sm text-[#5A6258]">Role labels describe the intended experience; selecting a screen does not sign you in. Use the browser device toolbar to inspect desktop, tablet, or mobile widths.</p>
            <div className="flex flex-wrap gap-3">
              <label className="min-w-0 flex-auto space-y-1 text-sm font-semibold">
                <span>Search screens</span>
                <input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Name, route, role, or screen ID"
                  className="block min-h-10 w-full rounded-lg border border-[#CFD2C4] px-3 font-normal" />
              </label>
              <label className="max-w-full space-y-1 text-sm font-semibold">
                <span>Filter by experience</span>
                <select value={experience} onChange={event => {
                  const value = event.target.value;
                  if (value === 'all' || isExperience(value)) setExperience(value);
                }} className="block min-h-10 max-w-full rounded-lg border border-[#CFD2C4] px-3 font-normal">
                  <option value="all">All experiences</option>
                  {Object.entries(experiences).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </select>
              </label>
            </div>
            <p role="status" className="text-sm">{results.length} of {inspectionScreens.length} screens{!results.length ? ' — no screens match your filters.' : ''}</p>
            <nav aria-label="Screen directory" className="max-h-[min(42vh,24rem)] space-y-3 overflow-y-auto">
              {Object.entries(experiences).map(([key, label]) => {
                const group = results.filter(screen => screen.portal === key);
                if (!group.length) return null;
                return (
                  <section key={key} aria-label={label}>
                    <h2 className="mb-1 text-sm font-bold">{label}</h2>
                    <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {group.map(screen => (
                        <li key={screen.id} className="min-w-0">
                          <a href={previewHref(screen.target)} aria-current={screen === current ? 'page' : undefined}
                            onClick={event => {
                              if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
                                event.preventDefault();
                                go(screen);
                              }
                            }} className={`block h-full space-y-1 rounded-lg border p-2 text-sm hover:bg-[#F7F7F3] ${screen === current ? 'border-[#285B3B] bg-[#F5F1E5]' : 'border-[#E4E5DC]'}`}>
                            <p className="font-semibold">{screen.id.startsWith('SC-') ? `${screen.id} · ` : ''}{screen.name}</p>
                            <p className="break-words font-mono text-xs">{screen.route}</p>
                            <p className="text-xs text-[#5A6258]">{screen.visibility} · {status[screen.evidence[0]]}</p>
                            <p className="text-xs text-[#5A6258]">{screen.evidence[1]}</p>
                          </a>
                        </li>
                      ))}
                    </ul>
                  </section>
                );
              })}
            </nav>
          </div>
        </div>
      </aside>
      {current?.showPublicPage ? children : (
        <main className="mx-auto max-w-3xl px-4 py-10 text-[#1D472D] sm:px-6">
          <div className="space-y-4 rounded-2xl border border-[#E4E5DC] bg-white p-5 sm:p-8">
            <p className="text-sm font-semibold uppercase tracking-wide">Read-only screen preview</p>
            <h1 className="font-editorial text-3xl font-semibold">{current?.name ?? 'No screen registered for this route'}</h1>
            {current && (
              <>
                <p>{current.behaviour}</p>
                <p><strong>{status[current.evidence[0]]}.</strong> {current.evidence[1]}</p>
              </>
            )}
            <p className="text-sm text-[#5A6258]">No private records, sign-in forms, or business actions are loaded. To use the actual application, exit Developer Mode; normal access checks still apply.</p>
          </div>
        </main>
      )}
    </>
  );
}

function isExperience(value: string): value is Experience {
  return Object.hasOwn(experiences, value);
}
