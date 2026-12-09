import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Button, FormField, inputClassName } from '../../components/ui';
import { foundationApi, FoundationApiError } from '../../services/foundationApi';
import { draftLabelLimit, type FoundationDraft, type FoundationSession } from '../../services/foundationContracts';
import { useRouter } from '../../app/router';

function errorMessage(error: unknown) {
  if (error instanceof FoundationApiError) {
    return error.correlationId ? `${error.message} Reference: ${error.correlationId}` : error.message;
  }
  return 'Could not reach the local backend. Check that it is running and try again.';
}

export function FoundationPanel() {
  const { navigate } = useRouter();
  const [session, setSession] = useState<FoundationSession | null>(null);
  const [drafts, setDrafts] = useState<FoundationDraft[]>([]);
  const [label, setLabel] = useState('');
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const pending = useRef<{ label: string; key: string } | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    async function restore() {
      let verified = false;
      try {
        const current = await foundationApi.session();
        if (!active) return;
        verified = true;
        setSession(current);
        if (current.canManageDrafts) {
          const result = await foundationApi.drafts();
          if (active) setDrafts(result.drafts);
        }
      } catch (failure) {
        if (active) {
          if (failure instanceof FoundationApiError && failure.status === 401) {
            navigate(`/admin/auth?next=%2Fadmin%2Ffoundation${verified ? '&reason=expired' : ''}`, true);
          } else {
            if (failure instanceof FoundationApiError && failure.status === 403) {
              setSession(null);
              setDrafts([]);
            }
            setError(errorMessage(failure));
          }
        }
      } finally {
        if (active) setBusy(false);
      }
    }
    void restore();
    return () => { active = false; };
  }, [attempt, navigate]);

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
        navigate('/admin/auth?next=%2Fadmin%2Ffoundation&reason=expired', true);
        return;
      }
      if (failure instanceof FoundationApiError && failure.status === 403) {
        setSession(null);
        setDrafts([]);
      }
      setError(errorMessage(failure));
    } finally { setBusy(false); }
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
        error && <div className="flex flex-wrap gap-2">
          <Button type="button" disabled={busy} onClick={() => { setError(''); setBusy(true); setAttempt(value => value + 1); }}>Retry</Button>
          <Button type="button" variant="outline" onClick={() => navigate('/admin/auth')}>Return to staff sign in</Button>
        </div>
      ) : (
        <>
          <p>Signed in as {session.email}</p>
          <Button type="button" variant="outline" onClick={() => navigate('/admin')}>Open staff dashboard</Button>
          <Button type="button" disabled={busy} onClick={() => void run(async () => {
            await foundationApi.signOut();
            setSession(null);
            setDrafts([]);
            setLabel('');
            pending.current = null;
            navigate('/admin/auth', true);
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
