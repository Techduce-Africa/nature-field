import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from '../../app/router';
import { Button, FormField, PageHeader, inputClassName } from '../../components/ui';
import { DashboardHeader, DashboardSectionHeading } from '../../components/DashboardAnalytics';
import { foundationApi, FoundationApiError } from '../../services/foundationApi';
import { customerDisplayNameLimit, type CustomerProfile } from '../../services/foundationContracts';

export function ConnectedCustomerAccount({ edit }: { edit: boolean }) {
  const { navigate } = useRouter();
  const path = edit ? '/account/profile' : '/account';
  const [profile, setProfile] = useState<CustomerProfile>();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    void foundationApi.customerProfile().then(value => {
      if (active) {
        setProfile(value);
        setName(value.displayName);
      }
    }).catch((failure: unknown) => {
      if (!active) return;
      if (failure instanceof FoundationApiError && (failure.status === 401 || failure.status === 403)) {
        navigate(`/account/auth?next=${encodeURIComponent(path)}`, true);
      } else {
        setError('Your account could not be loaded. Try again.');
      }
    });
    return () => { active = false; };
  }, [attempt, navigate, path]);

  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await action();
    } catch (failure) {
      if (failure instanceof FoundationApiError && (failure.status === 401 || failure.status === 403)) {
        setProfile(undefined);
        navigate(`/account/auth?next=${encodeURIComponent(path)}&reason=expired`, true);
      } else {
        setError(failure instanceof FoundationApiError ? failure.message : 'The account service could not be reached. Try again.');
      }
    } finally {
      setBusy(false);
    }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void run(async () => {
      const updated = await foundationApi.updateCustomerProfile(name.trim());
      setProfile(updated);
      setName(updated.displayName);
      setNotice('Profile saved.');
    });
  }

  return (
    <main className="min-h-screen bg-[#F7F7F3] px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-4xl space-y-6">
        {edit ? <PageHeader title="Your profile" subtitle="Manage the display name on your Nature Field account." /> :
          <DashboardHeader eyebrow="Your Nature Field account" title="Your account"
            description="Shop the collection or manage your account details."
            image="/assets/revamp/natural-curls-botanical.jpg"
            actions={<Button variant="secondary" onClick={() => navigate('/shop')}>Shop Products</Button>} />}
        {error && <p role="alert" className="rounded-xl bg-[#FDF0EF] p-4 text-sm text-[#A32A24]">{error}</p>}
        {notice && <p role="status" className="rounded-xl bg-[#ECFDF3] p-4 text-sm text-[#156839]">{notice}</p>}
        {!profile ? (
          error ? <Button onClick={() => { setError(''); setAttempt(value => value + 1); }}>Retry account</Button> :
            <p role="status" className="rounded-xl border border-[#DDE3D8] bg-white p-5 text-sm text-[#5A6258]">Loading your account…</p>
        ) : (
          <div className="space-y-4 rounded-2xl border border-[#E4E5DC] bg-white p-5 sm:p-8">
            <DashboardSectionHeading eyebrow="Account information" title={edit ? 'Your details' : `Welcome, ${profile.displayName}`} />
            <p className="break-words text-sm">Account email: {profile.email}</p>
            {edit ? (
              <form className="space-y-3" onSubmit={save}>
                <FormField label="Display name" htmlFor="display-name">
                  <input id="display-name" className={inputClassName} maxLength={customerDisplayNameLimit} required
                    value={name} onChange={event => setName(event.target.value)} />
                </FormField>
                <Button type="submit" disabled={busy || !name.trim() || name.trim() === profile.displayName}>Save profile</Button>
              </form>
            ) : <p className="text-sm">Addresses, order history and account support are not connected yet.</p>}
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => navigate(edit ? '/account' : '/account/profile')}>
                {edit ? 'Back to account' : 'Edit profile'}
              </Button>
              <Button variant="outline" disabled={busy} onClick={() => void run(async () => {
                await foundationApi.signOut();
                navigate('/account/auth', true);
              })}>Sign out</Button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
