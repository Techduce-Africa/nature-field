import { useState } from 'react';
import { Button } from '../../../components/ui';
import {
  applicationsApi, checkLabels, checkStatusLabels, idTypes,
  type ApplicationStatus, type Invitation, type KycCheckStatus, type KycScope, type ReviewApplication,
} from '../../../services/distributorApplications';
import { useConsole } from '../AdminConsole';
import { errorText, formatDate } from '../api';
import { Badge, Drawer, Empty, ErrorPanel, Loading, PageHeader, Select, StatusBadge, Table, TextArea, TextInput, td, th, useDebounced, useLoad, type Tone } from '../kit';

const statusOptions: { value: ApplicationStatus | ''; label: string }[] = [
  { value: 'submitted', label: 'Awaiting review' }, { value: 'under_review', label: 'Under review' },
  { value: 'correction_requested', label: 'Correction requested' }, { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' }, { value: '', label: 'All statuses' },
];
const checkTone: Record<KycCheckStatus, Tone> = { verified: 'green', pending: 'amber', correction_requested: 'amber', rejected: 'red', not_required: 'grey' };
const open = (s: ApplicationStatus) => s === 'submitted' || s === 'under_review' || s === 'correction_requested';
const formatBytes = (n: number) => n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`;

function KycReviewPanel({ application, status, onStatus, reload }: {
  application: ReviewApplication; status: ApplicationStatus; onStatus: (s: ApplicationStatus) => void; reload: () => void;
}) {
  const { can } = useConsole();
  const canReview = can('kyc.review') && open(status);
  const kyc = useLoad(() => applicationsApi.kyc(application.id), [application.id]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const note = (k: string) => (notes[k] ?? '').trim();
  async function act(key: string, action: () => Promise<unknown>) {
    setBusy(key); setError('');
    try { await action(); kyc.reload(); reload(); setNotes(n => ({ ...n, [key]: '' })); }
    catch (failure) { setError(errorText(failure, 'Could not save the review.')); }
    finally { setBusy(''); }
  }
  if (kyc.loading) return <Loading label="Loading verification" rows={2} />;
  if (kyc.error || !kyc.data) return <ErrorPanel message={kyc.error ?? 'Could not load verification.'} retry={kyc.reload} />;
  const data = kyc.data;
  const scopes = (Object.keys(checkLabels) as KycScope[]).filter(s => data.checks[s] !== 'not_required');
  if (!data.category && !scopes.length) return <p className="text-sm text-[#5A6258]">This application was submitted before identity verification was introduced, so no KYC checks apply.</p>;

  return (
    <section className="space-y-4" aria-label="Identity verification">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">Verification{data.category ? ` · ${data.category.label}` : ''}</h3>
        {canReview && status === 'submitted' && <Button size="sm" variant="outline" loading={busy === 'stage'}
          onClick={() => void act('stage', async () => { await applicationsApi.stage(application.id, 'under_review', ''); onStatus('under_review'); })}>Start review</Button>}
      </div>
      {data.storage === null && <ErrorPanel message="Document storage is not configured, so uploaded files cannot be opened." />}
      <ul className="space-y-2">
        {data.documents.length ? data.documents.map(doc => {
          const req = data.category?.documents.find(d => d.key === doc.requirement);
          const key = `doc-${doc.id}`;
          return <li key={doc.id} className="rounded-lg border border-[#E4E5DC] p-3 text-sm">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-medium">{req?.label ?? doc.requirement}</p>
                <p className="break-all text-xs text-[#5A6258]">{doc.fileName} · {formatBytes(doc.sizeBytes)} · {formatDate(doc.createdAt, true)}</p>
              </div>
              <StatusBadge status={doc.status} />
            </div>
            {can('kyc.review') && <div className="mt-2 flex flex-wrap gap-3 text-xs font-semibold">
              <a className="text-[#285B3B] underline" href={applicationsApi.documentUrl(doc.id)} target="_blank" rel="noreferrer">View</a>
              <a className="text-[#285B3B] underline" href={applicationsApi.documentUrl(doc.id, true)}>Download</a>
            </div>}
            {doc.reviewNote && <p className="mt-1 text-xs">Note: {doc.reviewNote}</p>}
            {canReview && doc.status === 'submitted' && <div className="mt-2 space-y-2">
              <TextInput label="Document note" value={notes[key] ?? ''} maxLength={500} onChange={e => setNotes(n => ({ ...n, [key]: e.target.value }))}
                hint="Required when rejecting. Shown to the applicant." />
              <div className="flex flex-wrap gap-2">
                <Button size="sm" loading={busy === key} onClick={() => void act(key, () => applicationsApi.reviewDocument(doc.id, 'accepted', note(key)))}>Accept document</Button>
                <Button size="sm" variant="outline" disabled={!!busy} onClick={() => note(key) ? void act(key, () => applicationsApi.reviewDocument(doc.id, 'rejected', note(key)))
                  : setError('Enter a note explaining why the document was rejected.')}>Reject document</Button>
              </div>
            </div>}
          </li>;
        }) : <li className="text-sm text-[#5A6258]">No documents uploaded yet.</li>}
      </ul>
      <div className="space-y-3">
        {scopes.map(scope => {
          const key = `check-${scope}`;
          const current = data.checks[scope];
          return <div key={scope} className="rounded-lg border border-[#E4E5DC] p-3 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-medium">{checkLabels[scope]}</p>
              <Badge tone={checkTone[current]}>{checkStatusLabels[current]}</Badge>
            </div>
            {canReview && <div className="mt-2 space-y-2">
              <TextInput label={`${checkLabels[scope]} note`} value={notes[key] ?? ''} maxLength={500} onChange={e => setNotes(n => ({ ...n, [key]: e.target.value }))} />
              <div className="flex flex-wrap gap-2">
                {current !== 'verified' && <Button size="sm" loading={busy === key} onClick={() => void act(key, () => applicationsApi.setCheck(application.id, scope, 'verified', note(key)))}>Mark verified</Button>}
                <Button size="sm" variant="outline" disabled={!!busy} onClick={() => note(key)
                  ? void act(key, () => applicationsApi.setCheck(application.id, scope, 'correction_requested', note(key)))
                  : setError('Enter a note explaining what needs correcting.')}>Needs correction</Button>
                <Button size="sm" variant="outline" disabled={!!busy} onClick={() => note(key)
                  ? void act(key, () => applicationsApi.setCheck(application.id, scope, 'rejected', note(key)))
                  : setError('Enter a note explaining why the check failed.')}>Fail check</Button>
                {current !== 'pending' && <Button size="sm" variant="ghost" disabled={!!busy} onClick={() => void act(key, () => applicationsApi.setCheck(application.id, scope, 'pending', note(key)))}>Reset</Button>}
              </div>
            </div>}
          </div>;
        })}
      </div>
      {canReview && status !== 'correction_requested' && <div className="space-y-2 rounded-lg bg-[#FFF8E6] p-3">
        <TextArea label="Request corrections from the applicant" value={notes.correction ?? ''} maxLength={500} rows={2}
          onChange={e => setNotes(n => ({ ...n, correction: e.target.value }))} hint="The applicant sees this note on their status page." />
        <Button size="sm" variant="outline" loading={busy === 'correction'} onClick={() => note('correction')
          ? void act('correction', async () => { await applicationsApi.stage(application.id, 'correction_requested', note('correction')); onStatus('correction_requested'); })
          : setError('Enter what the applicant needs to correct.')}>Send correction request</Button>
      </div>}
      {error && <ErrorPanel message={error} />}
      {data.history.length > 0 && <details className="text-sm">
        <summary className="cursor-pointer font-semibold">Review history ({data.history.length})</summary>
        <ol className="mt-2 space-y-1 text-xs text-[#4A5248]">
          {data.history.map(h => <li key={h.id}>{formatDate(h.createdAt, true)} · {h.actor} · {h.action.replace(/_/g, ' ')}{h.scope !== 'application' ? ` (${h.scope})` : ''}{h.note ? ` — ${h.note}` : ''}</li>)}
        </ol>
      </details>}
    </section>
  );
}

function ApplicationReview({ application, tiers, onClose, reload }: {
  application: ReviewApplication;
  tiers: { id: string; name: string }[];
  onClose: () => void;
  reload: () => void;
}) {
  const { can } = useConsole();
  const canDecide = can('distributors.manage');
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
  const idLabel = idTypes.find(t => t.value === application.idType)?.label;
  return (
    <Drawer open wide title={`Review ${application.businessName}`} description={application.reference} onClose={() => { if (!busy) onClose(); }}>
      <div className="space-y-5">
        <StatusBadge status={decision} label={application.activated ? 'Activated' : undefined} />
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          {[
            ['Applicant', application.contactName], ['Email', application.email], ['Phone', application.phone],
            ['Location', `${application.city}, ${application.state}`], ['Address', application.address], ['Business type', application.businessType],
            ['Registered name', application.registeredName], ['CAC number', application.cacNumber], ['Role in business', application.authorityRole],
            ['Government ID', idLabel ? `${idLabel} ending ${application.idNumberLast4}` : ''],
            ['Referral code', application.referralCode], ['Submitted', formatDate(application.createdAt)],
          ].map(([label, value]) => <div key={label} className="min-w-0"><dt className="text-[#5A6258]">{label}</dt><dd className="break-words font-medium">{value || 'Not provided'}</dd></div>)}
        </dl>
        {application.message && <p className="whitespace-pre-wrap break-words rounded-lg bg-[#F5F6F1] p-3 text-sm">{application.message}</p>}
        <div className="border-t border-[#E4E5DC] pt-5">
          <KycReviewPanel application={application} status={decision} onStatus={setDecision} reload={reload} />
        </div>
        {open(decision) && canDecide ? (
          <div className="space-y-4 border-t border-[#E4E5DC] pt-5">
            <h3 className="text-sm font-semibold">Decision</h3>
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
            <p className="text-xs text-[#5A6258]">Approval needs every required verification check to be marked verified.</p>
          </div>
        ) : open(decision) ? <p className="text-sm text-[#5A6258]">A team member with distributor management access makes the final decision.</p>
          : (application.reviewNote || note) && <p className="break-words text-sm">Internal note: {application.reviewNote || note}</p>}
        {link && invitation && <div className="space-y-3 rounded-xl border border-[#CFE0C9] bg-[#F1F7EE] p-4 text-sm">
          <p role="status">Invitation created. Send the link privately to the verified applicant. It can only be used once and expires {formatDate(invitation.expiresAt, true)}.</p>
          <TextInput label="Activation link" value={link} readOnly onFocus={event => event.currentTarget.select()} />
          <Button size="sm" variant="outline" onClick={async () => {
            try { await navigator.clipboard.writeText(link); setCopied(true); setError(''); }
            catch { setError('Could not copy the link. Select the field and copy it manually.'); }
          }}>{copied ? 'Copied' : 'Copy activation link'}</Button>
        </div>}
        {decision === 'approved' && !application.activated && !invitation && canDecide &&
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
        description="Verify applicant identity and business documents, assign wholesale tiers and issue private account activation links." />
      <div className="grid gap-3 sm:grid-cols-2">
        <TextInput label="Search applications" value={query} onChange={event => setQuery(event.target.value)} maxLength={100} />
        <Select label="Application status" value={status} onChange={event => {
          const value = statusOptions.find(o => o.value === event.target.value);
          if (value) setStatus(value.value);
        }}>
          {statusOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </Select>
      </div>
      {queue.error ? <ErrorPanel message={queue.error} retry={queue.reload} /> : queue.loading ? <Loading label="Loading applications" />
        : queue.data?.applications.length ? <Table label="Distributor applications"><thead><tr>
          <th className={th}>Business</th><th className={th}>Applicant</th><th className={th}>Status</th><th className={th}>Verification</th><th className={th}>Submitted</th>
          <th className={th}><span className="sr-only">Action</span></th>
        </tr></thead><tbody>
          {queue.data.applications.map(application => <tr key={application.id}>
            <td className={td}><p className="font-semibold">{application.businessName}</p><p className="text-xs">{application.reference}</p></td>
            <td className={td}>{application.contactName}</td>
            <td className={td}><StatusBadge status={application.status} label={application.activated ? 'Activated' : undefined} /></td>
            <td className={td}>{application.outstandingChecks.length
              ? <Badge tone="amber">{application.outstandingChecks.length} check{application.outstandingChecks.length > 1 ? 's' : ''} open · {application.documentCount} doc{application.documentCount === 1 ? '' : 's'}</Badge>
              : application.identityStatus === 'not_required' && application.businessStatus === 'not_required' ? <Badge tone="grey">Not required</Badge>
              : <Badge tone="green">Verified</Badge>}</td>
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
  return useConsole().canManage ? <ReviewQueue /> : <ErrorPanel message="Your staff role does not include distributor application review." />;
}
