import { useEffect, useState } from 'react';
import { ClipboardList, FileClock, History } from 'lucide-react';
import { useRouter } from '../../app/router';
import { Button } from '../../components/ui';
import { DashboardHeader, DashboardMetric, DashboardSectionHeading } from '../../components/DashboardAnalytics';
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
        <DashboardHeader eyebrow="Business administration" title="Operations & Management Dashboard"
          description={dashboard ? `Signed in as ${dashboard.email}. Review your recorded configuration and audit activity.` : 'Staff workspace and activity recorded by the connected service.'} />
        {error ? (
          <div className="space-y-3 rounded-xl border border-[#E4E5DC] bg-white p-5">
            <p role="alert" className="text-sm text-[#A32A24]">{error}</p>
            <Button onClick={() => { setError(''); setAttempt(value => value + 1); }}>Retry dashboard</Button>
            <Button variant="outline" onClick={() => navigate('/admin/auth')}>Staff access</Button>
          </div>
        ) : !dashboard ? <p role="status" className="rounded-xl border border-[#DDE3D8] bg-white p-5 text-sm text-[#5A6258]">Loading staff dashboard…</p> : (
          <>
            {dashboard.activity ? (
              <div className="grid gap-4 sm:grid-cols-3" aria-label="Your recorded activity">
                <DashboardMetric label="Saved configuration drafts" value={dashboard.activity.draftCount} context="Your account only" icon={ClipboardList} />
                <DashboardMetric label="Recorded audit events" value={dashboard.activity.auditCount} context="Your account only" icon={History} />
                <DashboardMetric label="Most recent audit event" value={dashboard.activity.lastActivityAt
                  ? new Date(dashboard.activity.lastActivityAt).toLocaleDateString() : 'None yet'} context="Your account only" icon={FileClock} />
              </div>
            ) : <p>This staff account does not have permission to view draft or audit activity.</p>}
            <div className="space-y-3 rounded-xl border border-[#E4E5DC] bg-white p-5">
              <DashboardSectionHeading eyebrow="Your workspace" title="Configuration workspace"
                description="Review your staff session and manage configuration drafts if your account has permission." />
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
