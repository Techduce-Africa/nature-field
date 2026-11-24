import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Button, FormField, inputClassName } from '../../components/ui';
import { foundationApi, FoundationApiError } from '../../services/foundationApi';
import { draftLabelLimit, type FoundationDraft, type FoundationSession } from '../../services/foundationContracts';

function errorMessage(error: unknown) {
  if (error instanceof FoundationApiError) {
    return error.correlationId ? `${error.message} Reference: ${error.correlationId}` : error.message;
  }
  return 'Could not reach the local backend. Check that it is running and try again.';
}

export function FoundationPanel() {
  const [session, setSession] = useState<FoundationSession | null>(null);
  const [drafts, setDrafts] = useState<FoundationDraft[]>([]);
  const [label, setLabel] = useState('');
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const pending = useRef<{ label: string; key: string } | null>(null);

  useEffect(() => {
    let active = true;
    async function restore() {
      try {
        const current = await foundationApi.session();
        if (!active) return;
        setSession(current);
        if (current.canManageDrafts) {
          const result = await foundationApi.drafts();
          if (active) setDrafts(result.drafts);
        }
      } catch (failure) {
        if (active && !(failure instanceof FoundationApiError && failure.status === 401)) {
          setError(errorMessage(failure));
        }
      } finally {
        if (active) setBusy(false);
      }
    }
    void restore();
    return () => { active = false; };
  }, []);

  async function run(action: () => Promise<void>, inspectExpiry = true) {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (failure) {
      if (inspectExpiry && failure instanceof FoundationApiError && failure.status === 401) {
        setSession(null);
        setDrafts([]);
      }
      setError(errorMessage(failure));
    } finally { setBusy(false); }
  }

  function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    form.reset();
    void run(async () => {
      const current = await foundationApi.signIn(String(values.get('email')), String(values.get('password')));
      pending.current = null;
      setSession(current);
      setDrafts(current.canManageDrafts ? (await foundationApi.drafts()).drafts : []);
    });
  }

  function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = label.trim();
    if (!pending.current || pending.current.label !== trimmed) pending.current = { label: trimmed, key: crypto.randomUUID() };
    const { key } = pending.current;
    void run(async () => {
      const { draft } = await foundationApi.createDraft(trimmed, key);
      setDrafts(previous => [draft, ...previous.filter(item => item.id !== draft.id)].slice(0, 50));
      setLabel('');
      pending.current = null;
    });
  }

  return (
    <section className="max-w-xl space-y-4 rounded-xl border border-black/10 bg-white p-6">
      <h2 className="text-xl font-semibold">Connected foundation</h2>
      <p>Local development only. This session does not unlock the other demo screens. Draft labels are not live business settings.</p>
      {error && <p role="alert" className="text-red-800">{error}</p>}
      {busy && <p role="status">Contacting the local backend…</p>}
      {!session ? (
        <form className="space-y-4" onSubmit={signIn}>
          <FormField label="Staff email" htmlFor="foundation-email">
            <input className={inputClassName} id="foundation-email" name="email" type="email" autoComplete="username" required />
          </FormField>
          <FormField label="Password" htmlFor="foundation-password">
            <input className={inputClassName} id="foundation-password" name="password" type="password" autoComplete="current-password" required />
          </FormField>
          <Button type="submit" disabled={busy}>Sign in to local backend</Button>
        </form>
      ) : (
        <>
          <p>Signed in as {session.email}</p>
          <Button type="button" disabled={busy} onClick={() => void run(async () => {
            await foundationApi.signOut();
            setSession(null);
            setDrafts([]);
            setLabel('');
            pending.current = null;
          })}>Sign out of local backend</Button>
          {session.canManageDrafts ? (
            <>
              <form className="space-y-4" onSubmit={create}>
                <FormField label="Draft label" htmlFor="foundation-label">
                  <input className={inputClassName} id="foundation-label" value={label}
                    onChange={event => setLabel(event.target.value)} maxLength={draftLabelLimit} required />
                </FormField>
                <Button type="submit" disabled={busy || !label.trim()}>Create draft</Button>
              </form>
              <Button type="button" disabled={busy} onClick={() => void run(async () =>
                setDrafts((await foundationApi.drafts()).drafts))}>Refresh drafts</Button>
              <h3 className="font-semibold">Saved drafts</h3>
              {drafts.length ? <ul aria-label="Saved drafts">{drafts.map(draft => (
                <li key={draft.id}>{draft.label}</li>
              ))}</ul> : <p>No saved drafts.</p>}
            </>
          ) : <p>This staff account does not have draft permission.</p>}
        </>
      )}
    </section>
  );
}
