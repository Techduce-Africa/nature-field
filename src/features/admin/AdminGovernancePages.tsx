import React, { useState } from 'react';
import { Database, Lock, RotateCcw, Search, ShieldCheck } from 'lucide-react';
import { useAppState } from '../../app/AppStateContext';
import {
  InlineErrorAlert,
  SvgCashbackDistributionChart,
  SvgOrderChannelTrendChart,
} from '../../components/shared';
import {
  Button,
  EmptyState,
  FormField,
  GovernanceBanner,
  Modal,
  PageHeader,
  StatCard,
  StatusBadge,
  inputClassName,
  toneForStatus,
} from '../../components/ui';
import {
  CashbackEntry,
  CashbackStatus,
  CmsPageItem,
  KycDocumentRecord,
  KycStatus,
  StaffUser,
} from '../../types';
import {
  formatNgn,
  summarizeCashbackByStatus,
  validateSponsorAssignment,
} from '../../utils/commerce';

// SC-052 Referral Hierarchy
export function AdminReferralsPage() {
  const { distributors } = useAppState();
  const [childCode, setChildCode] = useState('NF-DIST-001-SAMPLE');
  const [sponsorCode, setSponsorCode] = useState('NF-DIST-128-SAMPLE');
  const [validationMsg, setValidationMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const checkSponsorRule = (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateSponsorAssignment(
      childCode,
      sponsorCode,
      distributors.map((d) => ({
        distributorCode: d.sampleReferralCode,
        sponsorCode: d.sponsorCode,
      }))
    );
    setValidationMsg({
      ok: res.valid,
      text: res.valid
        ? 'Sponsor relationship permitted (no self-referral or cycle).'
        : res.reason!,
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        screenId="SC-052"
        scope="B"
        title="Referral Hierarchy & Anti-Cycle Governance"
        subtitle="Inspect sponsor relationships across levels 1–3 and test anti-cycle validation controls."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-2xl border border-[#E4E5DC] bg-white p-6 space-y-3">
          <h2 className="font-editorial text-lg font-semibold text-[#1D472D]">
            Sponsor Tree (Sample 3-Level Structure)
          </h2>
          <div className="space-y-2.5">
            {distributors.map((d) => (
              <div
                key={d.id}
                style={{ marginLeft: `${(d.level - 1) * 20}px` }}
                className="rounded-xl border border-[#E4E5DC] bg-[#F7F7F3] p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div>
                  <span className="font-mono font-semibold text-[#1D472D]">L{d.level}</span> ·{' '}
                  <strong>{d.businessName}</strong> ({d.sampleReferralCode})
                  {d.sponsorCode && (
                    <span className="block text-[#5A6258] font-mono">
                      Sponsor: {d.sponsorCode}
                    </span>
                  )}
                </div>
                <StatusBadge label={d.status} tone={toneForStatus(d.status)} />
              </div>
            ))}
          </div>
        </div>

        <form
          onSubmit={checkSponsorRule}
          className="lg:col-span-5 rounded-2xl border border-[#E4E5DC] bg-white p-6 space-y-4 h-fit"
        >
          <h2 className="font-editorial text-lg font-semibold text-[#1D472D]">
            Anti-Cycle &amp; Self-Referral Guard Test
          </h2>
          <FormField label="Distributor Referral Code">
            <input
              className={`${inputClassName} font-mono text-xs`}
              value={childCode}
              onChange={(e) => setChildCode(e.target.value)}
            />
          </FormField>
          <FormField label="Proposed Sponsor Code">
            <input
              className={`${inputClassName} font-mono text-xs`}
              value={sponsorCode}
              onChange={(e) => setSponsorCode(e.target.value)}
            />
          </FormField>
          <Button type="submit" size="sm">
            Validate Sponsor Link
          </Button>
          {validationMsg && (
            <div
              className={`rounded-xl border p-3 text-xs ${
                validationMsg.ok
                  ? 'border-[#B7E4C7] bg-[#ECFDF3] text-[#156839]'
                  : 'border-[#F2B8B5] bg-[#FDF0EF] text-[#A32A24]'
              }`}
            >
              {validationMsg.text}
            </div>
          )}
        </form>
      </div>
    </div>
  );
}

// SC-053 Cashback Ledger
export function AdminCashbackLedgerPage() {
  const { cashbackLedger } = useAppState();
  const [filter, setFilter] = useState('All');
  const totals = summarizeCashbackByStatus(cashbackLedger);

  const rows =
    filter === 'All' ? cashbackLedger : cashbackLedger.filter((c) => c.status === filter);

  return (
    <div className="space-y-6">
      <PageHeader
        screenId="SC-053"
        scope="B"
        title="Cashback Ledger"
        subtitle="Auditable ledger of order attributions, policy versions, statuses, and refund reversals."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <StatCard label="Approved" value={formatNgn(totals.Approved)} />
        <StatCard label="Pending" value={formatNgn(totals.Pending)} />
        <StatCard label="Estimated" value={formatNgn(totals.Estimated)} />
        <StatCard label="Reversed" value={formatNgn(totals.Reversed)} />
      </div>

      <SvgCashbackDistributionChart totals={totals} />

      <div className="flex flex-wrap gap-2">
        {['All', 'Estimated', 'Pending', 'Approved', 'Reversed'].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setFilter(st)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
              filter === st
                ? 'border-[#285B3B] bg-[#285B3B] text-white'
                : 'border-[#E4E5DC] bg-white hover:bg-[#F5F1E5]'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {rows.length === 0 ? (
        <EmptyState
          title="No ledger rows match this status"
          description="Select All or another cashback status filter to review entries."
          actionLabel="Show All Entries"
          onAction={() => setFilter('All')}
        />
      ) : (
        <>
          <div className="hidden md:block rounded-2xl border border-[#E4E5DC] bg-white overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E4E5DC] bg-[#F7F7F3] uppercase tracking-wider text-[#5A6258]">
                  <tr>
                    <th className="px-4 py-3">Order Ref</th>
                    <th className="px-4 py-3">Distributor</th>
                    <th className="px-4 py-3">Level</th>
                    <th className="px-4 py-3">Policy Version</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Illustrative Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EFE8]">
                  {rows.map((r) => (
                    <tr key={r.id}>
                      <td className="px-4 py-3 font-mono font-semibold text-[#1D472D]">
                        {r.orderReference}
                      </td>
                      <td className="px-4 py-3">{r.distributorName}</td>
                      <td className="px-4 py-3 font-mono">L{r.level}</td>
                      <td className="px-4 py-3 font-mono text-[#5A6258]">{r.policyVersion}</td>
                      <td className="px-4 py-3">
                        <StatusBadge label={r.status} tone={toneForStatus(r.status)} />
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums">
                        {formatNgn(r.illustrativeAmountNgn)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="md:hidden space-y-3">
            {rows.map((r) => (
              <div
                key={r.id}
                className="rounded-2xl border border-[#E4E5DC] bg-white p-4 space-y-2 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono font-semibold text-[#1D472D]">{r.orderReference}</p>
                    <p className="font-medium text-[#252B25]">{r.distributorName}</p>
                  </div>
                  <StatusBadge label={r.status} tone={toneForStatus(r.status)} />
                </div>
                <div className="flex items-center justify-between pt-1 text-[#5A6258]">
                  <span className="font-mono">
                    L{r.level} · {r.policyVersion}
                  </span>
                  <span className="font-mono font-semibold text-[#1D472D] tabular-nums">
                    {formatNgn(r.illustrativeAmountNgn)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// SC-054 Cashback Approvals
export function AdminCashbackApprovalsPage() {
  const { cashbackLedger, updateCashbackStatus, isBusy, lastError, clearError } = useAppState();
  const [selected, setSelected] = useState<CashbackEntry | null>(null);
  const [note, setNote] = useState('');

  const handleDecision = async (status: CashbackStatus) => {
    if (!selected) return;
    const ok = await updateCashbackStatus(selected.id, status, note);
    if (ok) {
      setSelected(null);
      setNote('');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        screenId="SC-054"
        scope="B"
        title="Cashback Approvals & Reversals"
        subtitle="Finance reviewer action queue with mandatory audit justification and separation of duties."
      />

      <GovernanceBanner
        tone="warning"
        title="Finance Sign-Off Policy"
        message="Three-level percentages, caps, and refund reversal timings must be formally confirmed by client Finance before automated ledger posting."
      />

      <InlineErrorAlert message={lastError} onDismiss={clearError} />

      <div className="rounded-2xl border border-[#E4E5DC] bg-white divide-y divide-[#E4E5DC]">
        {cashbackLedger.map((entry) => (
          <div
            key={entry.id}
            className="p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <p className="font-mono text-xs text-[#5A6258]">
                {entry.orderReference} · Level {entry.level} · {entry.recordedAt}
              </p>
              <p className="font-semibold text-sm text-[#1D472D]">
                {entry.distributorName} — {formatNgn(entry.illustrativeAmountNgn)}
              </p>
              <p className="text-xs text-[#5A6258]">{entry.note}</p>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <StatusBadge label={entry.status} tone={toneForStatus(entry.status)} />
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  clearError();
                  setSelected(entry);
                  setNote(entry.note);
                }}
              >
                Review
              </Button>
            </div>
          </div>
        ))}
      </div>

      <Modal
        open={Boolean(selected)}
        title={selected ? `Finance Decision — ${selected.orderReference}` : ''}
        onClose={() => {
          clearError();
          setSelected(null);
        }}
      >
        {selected && (
          <div className="space-y-4">
            <InlineErrorAlert message={lastError} onDismiss={clearError} />
            <FormField label="Audit / Finance Decision Note">
              <textarea
                rows={3}
                className={inputClassName}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
              <p className="text-[11px] text-[#5A6258]">
                Required (min 4 characters) when reversing an entry.
              </p>
            </FormField>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" loading={isBusy} onClick={() => handleDecision('Approved')}>
                Approve Entry
              </Button>
              <Button
                size="sm"
                variant="danger"
                loading={isBusy}
                onClick={() => handleDecision('Reversed')}
              >
                Reverse (Refund / Cancel)
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

// SC-055 KYC Review
export function AdminKycReviewPage() {
  const { kycRecords, reviewKycRecord, isBusy, lastError, clearError } = useAppState();
  const [active, setActive] = useState<KycDocumentRecord | null>(null);
  const [note, setNote] = useState('');

  const handleDecision = async (
    status: Extract<KycStatus, 'Approved' | 'Correction Requested' | 'Rejected'>
  ) => {
    if (!active) return;
    const ok = await reviewKycRecord(active.id, status, note);
    if (ok) {
      setActive(null);
      setNote('');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        screenId="SC-055"
        scope="B"
        title="Restricted KYC Document Review"
        subtitle="Compliance-scoped document inspection queue. Decisions reflect directly on distributor verification standing."
      />

      <GovernanceBanner
        title="Restricted Access Control"
        message="Sensitive KYC files use access-controlled private storage references (masked in UI) and are never shared with CRM tools."
      />

      <InlineErrorAlert message={lastError} onDismiss={clearError} />

      <div className="rounded-2xl border border-[#E4E5DC] bg-white divide-y divide-[#E4E5DC]">
        {kycRecords.map((rec) => (
          <div
            key={rec.id}
            className="p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <p className="font-semibold text-sm text-[#1D472D]">
                {rec.distributorName} — {rec.documentType}
              </p>
              <p className="font-mono text-xs text-[#5A6258] flex items-center gap-1.5 mt-0.5">
                <Lock className="w-3.5 h-3.5" />
                <span>{rec.fileNameMasked}</span>
              </p>
              {rec.reviewerNote && (
                <p className="mt-1 text-xs text-[#945608]">Note: {rec.reviewerNote}</p>
              )}
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <StatusBadge label={rec.status} tone={toneForStatus(rec.status)} />
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  clearError();
                  setActive(rec);
                  setNote(rec.reviewerNote ?? '');
                }}
              >
                Inspect &amp; Decide
              </Button>
            </div>
          </div>
        ))}
      </div>

      <Modal
        open={Boolean(active)}
        title={active ? `KYC Review — ${active.distributorName}` : ''}
        onClose={() => {
          clearError();
          setActive(null);
        }}
      >
        {active && (
          <div className="space-y-4">
            <InlineErrorAlert message={lastError} onDismiss={clearError} />
            <div className="rounded-xl border border-[#E4E5DC] bg-[#F7F7F3] p-4 text-xs font-mono text-[#252B25]">
              Protected Ref: {active.fileNameMasked}
              <br />
              Uploaded: {active.uploadedAt}
            </div>
            <FormField label="Compliance Reviewer Note">
              <textarea
                rows={3}
                className={inputClassName}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Note for distributor or audit log..."
              />
              <p className="text-[11px] text-[#5A6258]">
                Mandatory (min 4 characters) when requesting correction or rejecting KYC.
              </p>
            </FormField>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" loading={isBusy} onClick={() => handleDecision('Approved')}>
                Approve KYC
              </Button>
              <Button
                size="sm"
                variant="secondary"
                loading={isBusy}
                onClick={() => handleDecision('Correction Requested')}
              >
                Request Correction
              </Button>
              <Button
                size="sm"
                variant="danger"
                loading={isBusy}
                onClick={() => handleDecision('Rejected')}
              >
                Reject
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

// SC-056 Sales Reports
export function AdminSalesReportsPage() {
  const { orders, orderChannelTrend } = useAppState();
  const [channelFilter, setChannelFilter] = useState<
    'all' | 'retail_customer' | 'distributor_own_purchase'
  >('all');

  const scoped =
    channelFilter === 'all' ? orders : orders.filter((o) => o.channel === channelFilter);
  const paidTotal = scoped
    .filter((o) => o.paymentStatus === 'Paid (Simulated)')
    .reduce((s, o) => s + o.totalNgn, 0);
  const pendingTotal = scoped
    .filter((o) => o.paymentStatus === 'Pending')
    .reduce((s, o) => s + o.totalNgn, 0);
  const refundedTotal = scoped
    .filter((o) => o.paymentStatus === 'Refunded')
    .reduce((s, o) => s + o.totalNgn, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        screenId="SC-056"
        scope="E"
        title="Sales & Orders Reports (Baseline)"
        subtitle="Live order volume and payment summaries computed from current application state (illustrative NGN figures)."
      />

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'all' as const, label: 'All Channels' },
          { id: 'retail_customer' as const, label: 'Retail Storefront' },
          { id: 'distributor_own_purchase' as const, label: 'Distributor Own Purchases' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setChannelFilter(tab.id)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
              channelFilter === tab.id
                ? 'border-[#285B3B] bg-[#285B3B] text-white'
                : 'border-[#E4E5DC] bg-white hover:bg-[#F5F1E5]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Verified Paid Sales" value={formatNgn(paidTotal)} />
        <StatCard label="Pending Payment Value" value={formatNgn(pendingTotal)} />
        <StatCard label="Refunded Value" value={formatNgn(refundedTotal)} />
      </div>

      <SvgOrderChannelTrendChart
        title="Order Volume Comparison by Channel & Date (Illustrative)"
        subtitle="Accessible SVG chart aggregating Retail Storefront vs Distributor Own Purchases."
        data={orderChannelTrend}
      />
    </div>
  );
}

// SC-058 Content CMS
export function AdminCmsPage() {
  const { cmsPages, updateCmsPage, isBusy, lastError, clearError } = useAppState();
  const [editing, setEditing] = useState<CmsPageItem | null>(null);
  const [summaryDraft, setSummaryDraft] = useState('');
  const [statusDraft, setStatusDraft] = useState<CmsPageItem['status']>('Draft (TBC)');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const ok = await updateCmsPage(editing.id, {
      status: statusDraft,
      contentSummary: summaryDraft,
    });
    if (ok) {
      setEditing(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        screenId="SC-058"
        scope="E"
        title="Content & Policy CMS"
        subtitle="Manage public brand copy, legal policy drafts, and publishing state."
      />

      <InlineErrorAlert message={lastError} onDismiss={clearError} />

      <div className="rounded-2xl border border-[#E4E5DC] bg-white divide-y divide-[#E4E5DC]">
        {cmsPages.map((pg) => (
          <div
            key={pg.id}
            className="p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <p className="font-mono text-xs text-[#5A6258]">
                {pg.screenId} · {pg.slug} · Updated {pg.lastUpdated}
              </p>
              <p className="font-semibold text-sm text-[#1D472D]">{pg.title}</p>
              <p className="text-xs text-[#5A6258]">{pg.contentSummary}</p>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <StatusBadge label={pg.status} tone={toneForStatus(pg.status)} />
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  clearError();
                  setEditing(pg);
                  setSummaryDraft(pg.contentSummary);
                  setStatusDraft(pg.status);
                }}
              >
                Edit Copy State
              </Button>
            </div>
          </div>
        ))}
      </div>

      <Modal
        open={Boolean(editing)}
        title={editing ? `Edit CMS Page — ${editing.title}` : ''}
        onClose={() => {
          clearError();
          setEditing(null);
        }}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <InlineErrorAlert message={lastError} onDismiss={clearError} />
          <FormField label="Publishing Status">
            <select
              className={inputClassName}
              value={statusDraft}
              onChange={(e) => setStatusDraft(e.target.value as CmsPageItem['status'])}
            >
              <option value="Published">Published</option>
              <option value="Draft (TBC)">Draft (TBC)</option>
              <option value="Needs Client Copy">Needs Client Copy</option>
            </select>
          </FormField>
          <FormField label="Editorial Summary / Notes">
            <textarea
              rows={3}
              className={inputClassName}
              value={summaryDraft}
              onChange={(e) => setSummaryDraft(e.target.value)}
            />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                clearError();
                setEditing(null);
              }}
            >
              Cancel
            </Button>
            <Button type="submit" loading={isBusy}>
              Save &amp; Log Audit
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// SC-059 Users and Roles
export function AdminUsersRolesPage() {
  const {
    staffUsers,
    inviteStaffUser,
    toggleStaffStatus,
    isBusy,
    lastError,
    clearError,
  } = useAppState();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<StaffUser['role']>('Operations / CS');
  const [scopeNote, setScopeNote] = useState('');

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    const ok = await inviteStaffUser(
      name.trim(),
      email.trim(),
      role,
      scopeNote.trim() || 'Least-privilege role assignment pending verification'
    );
    if (ok) {
      setName('');
      setEmail('');
      setScopeNote('');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        screenId="SC-059"
        scope="B"
        title="Staff Users & Least-Privilege Roles"
        subtitle="Invite internal staff with explicit duty separation (Ops, Catalogue, KYC, Finance, Privileged Admin)."
      />

      <InlineErrorAlert message={lastError} onDismiss={clearError} />

      <form
        onSubmit={handleInvite}
        className="rounded-2xl border border-[#E4E5DC] bg-white p-6 space-y-4"
      >
        <h2 className="font-editorial text-lg font-semibold text-[#1D472D]">
          Invite Staff Member
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <FormField label="Staff Name" required>
            <input
              className={inputClassName}
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              placeholder="Full name"
            />
          </FormField>
          <FormField label="Corporate Email" required>
            <input
              type="email"
              className={inputClassName}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="staff@naturefield.example"
            />
          </FormField>
          <FormField label="Assigned Role">
            <select
              className={inputClassName}
              value={role}
              onChange={(e) => setRole(e.target.value as StaffUser['role'])}
            >
              <option>Operations / CS</option>
              <option>Catalogue Admin</option>
              <option>KYC Reviewer</option>
              <option>Finance / Cashback</option>
              <option>Privileged Admin</option>
            </select>
          </FormField>
        </div>
        <FormField label="Permission Scope Note">
          <input
            className={inputClassName}
            value={scopeNote}
            onChange={(e) => setScopeNote(e.target.value)}
            placeholder="e.g. Orders fulfilment only; no finance or KYC approval rights"
          />
        </FormField>
        <Button type="submit" size="sm" loading={isBusy}>
          Issue Role Invite
        </Button>
      </form>

      <div className="rounded-2xl border border-[#E4E5DC] bg-white divide-y divide-[#E4E5DC]">
        {staffUsers.map((u) => (
          <div
            key={u.id}
            className="p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <p className="font-semibold text-sm text-[#1D472D]">
                {u.name} · <span className="font-mono text-xs text-[#285B3B]">{u.role}</span>
              </p>
              <p className="text-xs text-[#5A6258]">
                {u.email} · {u.scopeNote}
              </p>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <StatusBadge label={u.status} tone={toneForStatus(u.status)} />
              <Button
                size="sm"
                variant={u.status === 'Revoked' ? 'secondary' : 'outline'}
                loading={isBusy}
                onClick={() =>
                  toggleStaffStatus(u.id, u.status === 'Revoked' ? 'Active' : 'Revoked')
                }
              >
                {u.status === 'Revoked' ? 'Restore' : 'Revoke'}
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// SC-060 Audit and System Health
export function AdminAuditHealthPage() {
  const {
    auditLogs,
    storageStats,
    resetDemoData,
    simulateErrorNext,
    setSimulateErrorNext,
    isBusy,
  } = useAppState();
  const [catFilter, setCatFilter] = useState('All');
  const [query, setQuery] = useState('');

  const q = query.trim().toLowerCase();
  const rows = auditLogs.filter((l) => {
    if (catFilter !== 'All' && l.category !== catFilter) return false;
    if (!q) return true;
    return (
      l.actor.toLowerCase().includes(q) ||
      l.action.toLowerCase().includes(q) ||
      l.target.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <PageHeader
        screenId="SC-060"
        scope="B"
        title="Audit Log & Integration Health"
        subtitle="Traceable record of administrative decisions plus persistence storage diagnostics and adapter health."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#E4E5DC] bg-white p-4 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-[#1D472D]">Payment Gateway Adapter</span>
            <StatusBadge label="Simulated Mode" tone="info" />
          </div>
          <p className="mt-2 text-[#5A6258]">
            Idempotent webhook boundary reserved for backend implementation.
          </p>
        </div>
        <div className="rounded-xl border border-[#F7D89C] bg-[#FEF6E7] p-4 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-[#7A4606]">DuceCRM Sync Boundary</span>
            <StatusBadge label="Unverified Entitlement" tone="warning" />
          </div>
          <p className="mt-2 text-[#7A4606]">
            CRM sync retries asynchronously without blocking checkout or orders.
          </p>
        </div>
        <div className="rounded-xl border border-[#E4E5DC] bg-white p-4 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-[#1D472D]">KYC Private Storage</span>
            <StatusBadge label="Restricted Mock" tone="success" />
          </div>
          <p className="mt-2 text-[#5A6258] flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-[#156839]" />
            Zero public asset URLs exposed.
          </p>
        </div>
      </div>

      <section className="rounded-2xl border border-[#E4E5DC] bg-white p-5 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-[#1D472D]">
              <Database className="w-4 h-4 text-[#285B3B]" />
              <h2 className="font-editorial text-lg font-semibold">
                Persistence &amp; Storage Health
              </h2>
            </div>
            <p className="text-xs font-mono text-[#5A6258]">
              Key: {storageStats.storageKey} · Schema v{storageStats.version} · Last Saved:{' '}
              {storageStats.lastUpdated}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant={simulateErrorNext ? 'danger' : 'outline'}
              onClick={() => setSimulateErrorNext(!simulateErrorNext)}
            >
              {simulateErrorNext ? 'Cancel Simulated Error' : 'Simulate Next Write Error'}
            </Button>
            <Button size="sm" variant="secondary" loading={isBusy} onClick={resetDemoData}>
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Demo Data</span>
            </Button>
          </div>
        </div>
      </section>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {['All', 'Order', 'Catalogue', 'Application', 'KYC', 'Cashback', 'Access', 'CRM Sync'].map(
            (cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCatFilter(cat)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                  catFilter === cat
                    ? 'border-[#285B3B] bg-[#285B3B] text-white'
                    : 'border-[#E4E5DC] bg-white hover:bg-[#F5F1E5]'
                }`}
              >
                {cat}
              </button>
            )
          )}
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-[#5A6258] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search actor, action, target..."
            className={`${inputClassName} pl-9`}
          />
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          title="No audit events match this filter"
          description="Clear your category filter or search query to inspect the audit stream."
          actionLabel="Reset Filters"
          onAction={() => {
            setCatFilter('All');
            setQuery('');
          }}
        />
      ) : (
        <>
          <div className="hidden md:block rounded-2xl border border-[#E4E5DC] bg-white overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E4E5DC] bg-[#F7F7F3] uppercase tracking-wider text-[#5A6258]">
                  <tr>
                    <th className="px-4 py-3">Timestamp</th>
                    <th className="px-4 py-3">Actor</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Action</th>
                    <th className="px-4 py-3">Target</th>
                    <th className="px-4 py-3">Outcome</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EFE8]">
                  {rows.map((row) => (
                    <tr key={row.id}>
                      <td className="px-4 py-3 font-mono text-[#5A6258] whitespace-nowrap">
                        {row.timestamp}
                      </td>
                      <td className="px-4 py-3 font-mono">{row.actor}</td>
                      <td className="px-4 py-3 font-medium">{row.category}</td>
                      <td className="px-4 py-3 text-[#1D472D]">{row.action}</td>
                      <td className="px-4 py-3 font-mono text-[#5A6258]">{row.target}</td>
                      <td className="px-4 py-3">
                        <StatusBadge label={row.outcome} tone={toneForStatus(row.outcome)} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="md:hidden space-y-3">
            {rows.map((row) => (
              <div
                key={row.id}
                className="rounded-2xl border border-[#E4E5DC] bg-white p-4 space-y-2 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-mono text-[11px] text-[#5A6258]">{row.timestamp}</span>
                  <StatusBadge label={row.outcome} tone={toneForStatus(row.outcome)} />
                </div>
                <p className="font-semibold text-[#1D472D]">{row.action}</p>
                <p className="font-mono text-[11px] text-[#5A6258]">
                  {row.category} · {row.actor} · {row.target}
                </p>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
