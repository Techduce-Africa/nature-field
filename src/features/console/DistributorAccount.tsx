import { useState, type FormEvent } from 'react';
import { Coins, Copy, Users, Wallet } from 'lucide-react';
import { Button } from '../../components/ui';
import { errorText, formatDate, formatMoney, platformApi, type LedgerEntry } from './api';
import { Card, Empty, ErrorPanel, Loading, Metric, PageHeader, StatusBadge, Table, td, TextInput, th, useLoad, useNotice } from './kit';

const signIn = '/distributor/auth';

export function LedgerTable({ entries }: { entries: LedgerEntry[] }) {
  return <Table label="Financial records"><thead><tr><th className={th}>Record</th><th className={th}>Status</th><th className={`${th} text-right`}>Amount</th><th className={th}>Date</th></tr></thead>
    <tbody>{entries.map(e => <tr key={e.id}><td className={td}><p className="font-semibold capitalize">{e.type}</p><p className="text-xs text-[#6F786D]">{e.description}</p>{e.orderRef && <p className="font-mono text-xs">{e.orderRef}</p>}</td>
      <td className={td}><StatusBadge status={e.status} /></td><td className={`${td} text-right tabular-nums`}>{formatMoney(e.amountMinor, e.currency)}</td><td className={`${td} text-xs`}>{formatDate(e.createdAt, true)}</td></tr>)}</tbody>
  </Table>;
}

export function EarningsPage() {
  const { data, error, loading, reload } = useLoad(() => platformApi.earnings(), [], signIn);
  if (error) return <ErrorPanel message={error} retry={reload} />;
  if (loading || !data) return <Loading />;
  return <div className="space-y-6">
    <PageHeader eyebrow="Finance" title="Earnings & transactions" description="Persisted cashback, referral commissions, adjustments and payouts. Pending earnings require staff approval." />
    {data.rates.cashbackBasisPoints === null && data.rates.referralBasisPoints === null && <p className="rounded-xl border border-[#EED29A] bg-[#FFF8E8] p-4 text-sm text-[#6A4305]">Reward rates have not been configured by Nature Field. No earnings are assumed or accrued.</p>}
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <Metric label="Pending earnings" value={formatMoney(data.totals.pending, data.currency)} icon={Coins} tone="amber" />
      <Metric label="Available balance" value={formatMoney(data.availableBalanceMinor, data.currency)} hint={data.scheduledPayoutMinor ? `${formatMoney(data.scheduledPayoutMinor, data.currency)} allocated to pending payouts` : undefined} icon={Wallet} />
      <Metric label="Paid out" value={formatMoney(data.paidOut, data.currency)} icon={Wallet} tone="blue" />
      <Metric label="Fulfilled purchases" value={formatMoney(data.fulfilledPurchasesMinor, data.currency)} hint={data.estimatedCashbackMinor !== null ? `Estimated cashback on open orders: ${formatMoney(data.estimatedCashbackMinor, data.currency)}` : 'Rewards are calculated only from configured rates.'} />
    </div>
    <Card title="Transaction history" padded={false}>{data.entries.length ? <LedgerTable entries={data.entries} /> : <div className="p-5"><Empty title="No financial records yet" text="Configured rewards accrue when wholesale orders are fulfilled." /></div>}</Card>
  </div>;
}

export function ReferralsPage() {
  const notice = useNotice();
  const { data, error, loading, reload } = useLoad(() => platformApi.referrals(), [], signIn);
  const [busy, setBusy] = useState(false);
  async function generate() {
    setBusy(true);
    try { await platformApi.createReferralCode(); reload(); }
    catch (failure) { notice('error', errorText(failure)); } finally { setBusy(false); }
  }
  async function copy() {
    if (!data?.referralCode) return;
    try { await navigator.clipboard.writeText(`${window.location.origin}/distributors/apply?ref=${data.referralCode}`); notice('success', 'Referral link copied.'); }
    catch { notice('error', 'Clipboard access is unavailable. Copy your referral code manually.'); }
  }
  if (error) return <ErrorPanel message={error} retry={reload} />;
  if (loading || !data) return <Loading />;
  return <div className="space-y-6">
    <PageHeader eyebrow="Network" title="Referrals" description="Invite businesses to apply. Your referral code links approved distributor accounts to yours." />
    <Card title="Your referral invitation">
      {data.referralCode ? <div className="flex flex-wrap items-center gap-3"><code className="rounded-lg bg-[#F1F7EE] px-4 py-2 font-semibold text-[#1D472D]">{data.referralCode}</code><Button variant="outline" onClick={() => void copy()}><Copy aria-hidden className="size-4" />Copy link</Button></div>
        : <Button disabled={busy} onClick={() => void generate()}>Create my referral code</Button>}
      <p className="mt-3 text-sm text-[#5A6258]">{data.referralBasisPoints === null ? 'Referral commission is not configured. Invitations still track, but no rewards are assumed.' : `Configured commission: ${data.referralBasisPoints / 100}% of fulfilled wholesale orders, subject to staff approval.`}</p>
    </Card>
    <div className="grid grid-cols-2 gap-4"><Metric label="Approved referrals" value={data.referrals.length} icon={Users} /><Metric label="Applications awaiting review" value={data.pendingApplications} tone="amber" /></div>
    <Card title="Your network" padded={false}>{data.referrals.length ? <Table label="Referred distributors"><thead><tr><th className={th}>Business</th><th className={th}>Status</th><th className={th}>Joined</th></tr></thead>
      <tbody>{data.referrals.map(r => <tr key={r.id}><td className={td}>{r.businessName}</td><td className={td}><StatusBadge status={r.status} /></td><td className={td}>{formatDate(r.joinedAt)}</td></tr>)}</tbody></Table> : <div className="p-5"><Empty icon={Users} title="No approved referrals yet" text="Approved applications using your code appear here." /></div>}</Card>
  </div>;
}

export function DistributorProfilePage() {
  const notice = useNotice();
  const { data, error, loading, reload } = useLoad(() => platformApi.distributorProfile(), [], signIn);
  if (error) return <ErrorPanel message={error} retry={reload} />;
  if (loading || !data) return <Loading />;
  return <ProfileForm key={data.profile.email} profile={data.profile} saved={reload} notice={notice} />;
}

function ProfileForm({ profile, saved, notice }: { profile: Awaited<ReturnType<typeof platformApi.distributorProfile>>['profile']; saved: () => void; notice: ReturnType<typeof useNotice> }) {
  const [form, setForm] = useState({ contactName: profile.contactName, phone: profile.phone, city: profile.city, state: profile.state });
  const [busy, setBusy] = useState(false);
  async function save(e: FormEvent) {
    e.preventDefault(); setBusy(true);
    try { await platformApi.saveDistributorProfile(form); notice('success', 'Profile saved.'); saved(); }
    catch (failure) { notice('error', errorText(failure)); } finally { setBusy(false); }
  }
  return <div className="space-y-6"><PageHeader eyebrow="Account" title="Distributor profile" description={`${profile.businessName} · ${profile.tier ?? 'No wholesale tier assigned'}`} />
    <Card><form className="grid max-w-xl gap-4" onSubmit={e => void save(e)}>
      <TextInput label="Sign-in email" value={profile.email} disabled hint="Contact support for business-name, email or tier changes." />
      <TextInput label="Contact name" required minLength={2} maxLength={100} value={form.contactName} onChange={e => setForm({ ...form, contactName: e.target.value })} />
      <TextInput label="Phone" type="tel" maxLength={30} value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
      <div className="grid gap-4 sm:grid-cols-2"><TextInput label="City" maxLength={80} value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} /><TextInput label="State" maxLength={80} value={form.state} onChange={e => setForm({ ...form, state: e.target.value })} /></div>
      <div><Button type="submit" disabled={busy}>Save profile</Button></div>
    </form></Card></div>;
}
