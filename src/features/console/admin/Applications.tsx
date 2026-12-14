import { useState } from 'react';
import { Button } from '../../../components/ui';
import { applicationsApi, type ApplicationStatus, type Invitation, type ReviewApplication } from '../../../services/distributorApplications';
import { useConsole } from '../AdminConsole';
import { errorText, formatDate } from '../api';
import { Drawer, Empty, ErrorPanel, Loading, PageHeader, Select, StatusBadge, Table, TextArea, TextInput, td, th, useDebounced, useLoad } from '../kit';

function ApplicationReview({ application, tiers, onClose, reload }: {
  application: ReviewApplication;
  tiers: { id: string; name: string }[];
  onClose: () => void;
  reload: () => void;
}) {
  const [tierId, setTierId] = useState('');
  const [note, setNote] = useState('');
  const [decision, setDecision] = useState<ApplicationStatus>(application.status);
  const [invitation, setInvitation] = useState<Invitation>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const link = invitation && new URL(`/distributor/auth?view=invite#${invitation.token}`, window.location.origin).href;
  async function review(status: 'approved' | 'rejected') {
    if (status === 'rejected' && !note.trim()) { setError('Enter an internal reason for rejection.'); return; }
    setBusy(true);
    setError('');
    try {
      const { invitation } = await applicationsApi.review(application.id, status === 'approved'
        ? { decision: status, note, tierId: tierId || null } : { decision: status, note });
      setDecision(status);
      setInvitation(invitation ?? undefined);
      reload();
    } catch (failure) { setError(errorText(failure, 'Could not save your decision.')); }
    finally { setBusy(false); }
  }
  async function reissue() {
    setBusy(true);
    setError('');
    try { setInvitation((await applicationsApi.invite(application.id)).invitation); }
    catch (failure) { setError(errorText(failure, 'Could not issue an activation link.')); }
    finally { setBusy(false); }
  }
  return (
    <Drawer open title={`Review ${application.businessName}`} description={application.reference} onClose={() => { if (!busy) onClose(); }}>
      <div className="space-y-5">
        <StatusBadge status={decision} label={application.activated ? 'Activated' : undefined} />
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          {[
            ['Applicant', application.contactName], ['Email', application.email], ['Phone', application.phone],
            ['Location', `${application.city}, ${application.state}`], ['Business type', application.businessType],
            ['Referral code', application.referralCode], ['Submitted', formatDate(application.createdAt)],
          ].map(([label, value]) => <div key={label} className="min-w-0"><dt className="text-[#5A6258]">{label}</dt><dd className="break-words font-medium">{value || 'Not provided'}</dd></div>)}
        </dl>
        {application.message && <p className="whitespace-pre-wrap break-words rounded-lg bg-[#F5F6F1] p-3 text-sm">{application.message}</p>}
        {decision === 'submitted' ? (
          <div className="space-y-4 border-t border-[#E4E5DC] pt-5">
            <Select label="Wholesale tier" value={tierId} onChange={event => setTierId(event.target.value)}>
              <option value="">Unassigned - cannot order yet</option>
              {tiers.map(tier => <option key={tier.id} value={tier.id}>{tier.name}</option>)}
            </Select>
            <TextArea label="Internal review note" value={note} onChange={event => setNote(event.target.value)} maxLength={500}
              hint="Required when rejecting. Not visible to applicants." />
            <div className="flex flex-wrap gap-2">
              <Button disabled={busy} onClick={() => void review('approved')}>Approve and issue invitation</Button>
              <Button disabled={busy} variant="outline" onClick={() => void review('rejected')}>Reject application</Button>
            </div>
          </div>
        ) : (application.reviewNote || note) && <p className="break-words text-sm">Internal note: {application.reviewNote || note}</p>}
        {link && invitation && <div className="space-y-3 rounded-xl border border-[#CFE0C9] bg-[#F1F7EE] p-4 text-sm">
          <p role="status">Invitation created. Send the link privately to the verified applicant. It can only be used once and expires {formatDate(invitation.expiresAt, true)}.</p>
          <TextInput label="Activation link" value={link} readOnly onFocus={event => event.currentTarget.select()} />
          <Button size="sm" variant="outline" onClick={async () => {
            try { await navigator.clipboard.writeText(link); setCopied(true); setError(''); }
            catch { setError('Could not copy the link. Select the field and copy it manually.'); }
          }}>{copied ? 'Copied' : 'Copy activation link'}</Button>
        </div>}
        {decision === 'approved' && !application.activated && !invitation &&
          <Button variant="outline" loading={busy} onClick={() => void reissue()}>Replace unused activation link</Button>}
        {error && <ErrorPanel message={error} />}
      </div>
    </Drawer>
  );
}

function ReviewQueue() {
  const [status, setStatus] = useState<ApplicationStatus | ''>('submitted');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<ReviewApplication>();
  const search = useDebounced(query);
  const queue = useLoad(() => applicationsApi.list(status, search), [status, search]);
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Distributor programme" title="Distributor applications"
        description="Review applications, assign wholesale tiers and issue private account activation links." />
      <div className="grid gap-3 sm:grid-cols-2">
        <TextInput label="Search applications" value={query} onChange={event => setQuery(event.target.value)} maxLength={100} />
        <Select label="Application status" value={status} onChange={event => {
          const value = event.target.value;
          if (value === 'submitted' || value === 'approved' || value === 'rejected' || value === '') setStatus(value);
        }}>
          <option value="submitted">Awaiting review</option><option value="approved">Approved</option>
          <option value="rejected">Rejected</option><option value="">All statuses</option>
        </Select>
      </div>
      {queue.error ? <ErrorPanel message={queue.error} retry={queue.reload} /> : queue.loading ? <Loading label="Loading applications" />
        : queue.data?.applications.length ? <Table label="Distributor applications"><thead><tr>
          <th className={th}>Business</th><th className={th}>Applicant</th><th className={th}>Status</th><th className={th}>Submitted</th>
          <th className={th}><span className="sr-only">Action</span></th>
        </tr></thead><tbody>
          {queue.data.applications.map(application => <tr key={application.id}>
            <td className={td}><p className="font-semibold">{application.businessName}</p><p className="text-xs">{application.reference}</p></td>
            <td className={td}>{application.contactName}</td>
            <td className={td}><StatusBadge status={application.status} label={application.activated ? 'Activated' : undefined} /></td>
            <td className={td}>{formatDate(application.createdAt)}</td>
            <td className={td}><Button size="sm" variant="outline" onClick={() => setSelected(application)}>Review</Button></td>
          </tr>)}
        </tbody></Table> : <Empty title="No matching applications" text="New applications appear here when the applicant submits the form." />}
      {selected && queue.data && <ApplicationReview key={selected.id} application={selected} tiers={queue.data.tiers}
        onClose={() => setSelected(undefined)} reload={queue.reload} />}
    </div>
  );
}

export function ApplicationsPage() {
  return useConsole().canManage ? <ReviewQueue /> : <ErrorPanel message="Administrator permission is required to review distributor applications." />;
}
