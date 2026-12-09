import { useEffect, useState } from 'react';
import { useRouter } from '../../app/router';
import { Button, PageHeader, StatCard } from '../../components/ui';
import { foundationApi, FoundationApiError } from '../../services/foundationApi';
import type { StaffDashboard } from '../../services/foundationContracts';

export function ConnectedAdminDashboard() {
  const { navigate } = useRouter();
  const [dashboard, setDashboard] = useState<StaffDashboard>();
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    void foundationApi.dashboard().then(result => {
      if (active) setDashboard(result);
    }).catch((failure: unknown) => {
      if (!active) return;
      if (failure instanceof FoundationApiError && failure.status === 401) {
        navigate('/admin/auth?next=%2Fadmin', true);
        return;
      }
      setError(failure instanceof FoundationApiError
        ? [failure.message, failure.correlationId && `Reference: ${failure.correlationId}`].filter(Boolean).join(' ')
        : 'The staff dashboard could not be reached. Try again.');
    });
    return () => { active = false; };
  }, [attempt, navigate]);

  return (
    <main className="min-h-screen bg-[#F7F7F3] px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <PageHeader title="Operations & Management Dashboard" subtitle="Staff workspace and activity recorded by the connected service." />
        {error ? (
          <div className="space-y-3 rounded-xl border border-[#E4E5DC] bg-white p-5">
            <p role="alert">{error}</p>
            <Button onClick={() => { setError(''); setAttempt(value => value + 1); }}>Retry dashboard</Button>
            <Button variant="outline" onClick={() => navigate('/admin/auth')}>Staff access</Button>
          </div>
        ) : !dashboard ? <p role="status">Loading staff dashboard…</p> : (
          <>
            <p>Signed in as {dashboard.email}</p>
            {dashboard.activity ? (
              <div className="grid gap-4 sm:grid-cols-3" aria-label="Your recorded activity">
                <StatCard label="Saved configuration drafts" value={dashboard.activity.draftCount} hint="Your account only" />
                <StatCard label="Recorded audit events" value={dashboard.activity.auditCount} hint="Your account only" />
                <StatCard label="Most recent audit event" value={dashboard.activity.lastActivityAt
                  ? new Date(dashboard.activity.lastActivityAt).toLocaleDateString() : 'None yet'} />
              </div>
            ) : <p>This staff account does not have permission to view draft or audit activity.</p>}
            <div className="space-y-3 rounded-xl border border-[#E4E5DC] bg-white p-5">
              <h2 className="font-editorial text-xl font-semibold text-[#1D472D]">Configuration workspace</h2>
              <p>Review your staff session and manage configuration drafts if your account has permission.</p>
              <Button onClick={() => navigate('/admin/foundation')}>Open configuration workspace</Button>
            </div>
            <div className="rounded-xl border border-[#E4E5DC] bg-white p-5">
              <h2 className="font-editorial text-xl font-semibold text-[#1D472D]">Business operations not connected</h2>
              <p>Orders, catalogue, customers, distributor operations, KYC, finance, support, and reporting do not yet have authoritative data here.</p>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
