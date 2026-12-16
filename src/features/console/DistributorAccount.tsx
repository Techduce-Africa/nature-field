import { useEffect, useRef, useState, type FormEvent } from 'react';
import QRCode from 'qrcode';
import { AlertCircle, CheckCircle, Clock, Coins, Copy, Download, MessageCircle, QrCode, Share2, Users, Wallet, XCircle } from 'lucide-react';
import { Button } from '../../components/ui';
import { errorText, formatDate, formatMoney, platformApi, type DistributorApplicationStatus, type LedgerEntry, type ReferralTreeNode } from './api';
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

function QRDisplay({ url }: { url: string }) {
  const [dataUrl, setDataUrl] = useState('');
  useEffect(() => { QRCode.toDataURL(url, { width: 200, margin: 2, color: { dark: '#1D472D', light: '#FFFFFF' } }).then(setDataUrl).catch(() => {}); }, [url]);
  if (!dataUrl) return <div className="size-[200px] animate-pulse rounded-lg bg-[#F1F7EE]" />;
  return <img src={dataUrl} alt="QR code for your referral link" className="rounded-lg border border-[#E4E5DC]" width={200} height={200} />;
}

function downloadQR(dataUrl: string, code: string) {
  const a = document.createElement('a'); a.href = dataUrl; a.download = `nature-field-referral-${code}.png`; a.click();
}

function TreeNode({ node, depth }: { node: ReferralTreeNode; depth: number }) {
  const statusColour: Record<string, string> = { active: '#285B3B', suspended: '#A32A24', inactive: '#9AA095' };
  const statusLabel: Record<string, string> = { active: 'Active', suspended: 'Suspended', inactive: 'Inactive' };
  return (
    <li>
      <div className="flex items-start gap-3 py-2.5" style={{ paddingLeft: `${depth * 20 + 4}px` }}>
        {depth > 0 && <span aria-hidden className="mt-2 shrink-0 text-[#C9CDBF]">└</span>}
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-[#1D2B1F]">{node.businessName}</p>
          <p className="text-xs text-[#6F786D]">{node.state || 'Location not set'} · Joined {formatDate(node.joinedAt)}</p>
        </div>
        <span className="shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium" style={{ background: `${statusColour[node.status] ?? '#9AA095'}1A`, color: statusColour[node.status] ?? '#9AA095' }}>
          {statusLabel[node.status] ?? node.status}
        </span>
      </div>
      {node.children.length > 0 && (
        <ul className="border-l border-[#E4E5DC] ml-6">{node.children.map(c => <TreeNode key={c.id} node={c} depth={depth + 1} />)}</ul>
      )}
    </li>
  );
}

export function ReferralsPage() {
  const notice = useNotice();
  const { data, error, loading, reload } = useLoad(() => platformApi.referrals(), [], signIn);
  const [busy, setBusy] = useState(false);
  const qrRef = useRef<string>('');
  useEffect(() => {
    if (!data?.referralCode) return;
    const url = `${window.location.origin}/distributors/apply?ref=${data.referralCode}`;
    QRCode.toDataURL(url, { width: 200, margin: 2, color: { dark: '#1D472D', light: '#FFFFFF' } }).then(d => { qrRef.current = d; }).catch(() => {});
  }, [data?.referralCode]);

  async function generate() {
    setBusy(true);
    try { await platformApi.createReferralCode(); reload(); }
    catch (failure) { notice('error', errorText(failure)); } finally { setBusy(false); }
  }
  async function copy() {
    if (!data?.referralCode) return;
    const url = `${window.location.origin}/distributors/apply?ref=${data.referralCode}`;
    try { await navigator.clipboard.writeText(url); notice('success', 'Referral link copied to clipboard.'); }
    catch { notice('error', 'Could not access clipboard. Copy the link manually from your browser address bar.'); }
  }
  function shareWhatsApp() {
    if (!data?.referralCode) return;
    const url = `${window.location.origin}/distributors/apply?ref=${data.referralCode}`;
    const msg = encodeURIComponent(`Join Nature Field as a distributor using my referral link: ${url}`);
    window.open(`https://wa.me/?text=${msg}`, '_blank', 'noopener');
  }

  if (error) return <ErrorPanel message={error} retry={reload} />;
  if (loading || !data) return <Loading />;

  const referralUrl = data.referralCode ? `${window.location.origin}/distributors/apply?ref=${data.referralCode}` : '';
  const totalInTree = data.tree.reduce(function count(n: number, node: ReferralTreeNode): number { return node.children.reduce(count, n + 1); }, 0);

  return <div className="space-y-6">
    <PageHeader eyebrow="Network" title="My referral hub" description="Share your personal link or QR code to invite businesses to join Nature Field as distributors." />

    {data.referralCode ? (
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Your referral link">
          <div className="mb-4 rounded-lg bg-[#F1F7EE] px-4 py-3">
            <p className="text-xs text-[#5A6258]">Your unique link</p>
            <p className="mt-0.5 break-all font-mono text-sm font-semibold text-[#1D472D]">{referralUrl}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => void copy()}><Copy aria-hidden className="size-4" />Copy link</Button>
            <Button variant="outline" onClick={shareWhatsApp} className="text-[#25D366] border-[#25D366] hover:bg-[#F0FDF4]"><MessageCircle aria-hidden className="size-4" />Share on WhatsApp</Button>
            {qrRef.current && <Button variant="outline" onClick={() => downloadQR(qrRef.current, data.referralCode!)}><Download aria-hidden className="size-4" />Download QR</Button>}
          </div>
          <p className="mt-3 text-xs text-[#5A6258]">
            {data.referralBasisPoints === null
              ? 'Referral rewards are not yet configured — invitations are tracked but no commission is assumed.'
              : `You earn ${data.referralBasisPoints / 100}% commission on fulfilled orders from businesses you refer, subject to staff approval.`}
          </p>
        </Card>
        <Card title="Your QR code">
          <div className="flex flex-col items-center gap-3">
            <QRDisplay url={referralUrl} />
            <p className="text-center text-xs text-[#5A6258]">Scan to open your referral application page.<br />Download and print it, or share the image directly.</p>
            {qrRef.current && <Button size="sm" variant="outline" onClick={() => downloadQR(qrRef.current, data.referralCode!)}><Download aria-hidden className="size-4" />Save as image</Button>}
          </div>
        </Card>
      </div>
    ) : (
      <Card title="Set up your referral link">
        <p className="mb-4 text-sm text-[#5A6258]">Create your personal referral code once and share it with businesses you want to invite.</p>
        <Button disabled={busy} onClick={() => void generate()}><QrCode aria-hidden className="size-4" />Create my referral link</Button>
      </Card>
    )}

    <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
      <Metric label="People you've referred" value={totalInTree} icon={Users} />
      <Metric label="Active in your network" value={data.tree.reduce(function count(n: number, node: ReferralTreeNode): number { return node.children.reduce(count, n + (node.status === 'active' ? 1 : 0)); }, data.tree.filter(n => n.status === 'active').length)} icon={Users} />
      <Metric label="Pending review" value={data.pendingApplications} tone={data.pendingApplications ? 'amber' : 'green'} />
    </div>

    <Card title="Your network" description="Businesses that joined using your referral code, and who they referred in turn." padded={!data.tree.length}>
      {data.tree.length ? (
        <ul className="divide-y divide-[#EEEFE8]">
          {data.tree.map(node => <TreeNode key={node.id} node={node} depth={0} />)}
        </ul>
      ) : <div className="p-5"><Empty icon={Share2} title="No one in your network yet" text="Share your referral link or QR code — approved businesses appear here." /></div>}
    </Card>
  </div>;
}

export function ApplicationTrackerPanel() {
  const { data, error, loading } = useLoad(() => platformApi.distributorApplicationStatus(), [], signIn);
  if (loading || !data?.application) return null;
  if (error) return null;
  const app = data.application;
  const statusConfig: Record<string, { icon: typeof CheckCircle; colour: string; title: string; detail: string }> = {
    submitted: { icon: Clock, colour: '#D49A23', title: 'Application received', detail: 'Your application is in the review queue. We will be in touch shortly.' },
    under_review: { icon: Clock, colour: '#3D73A8', title: 'Under review', detail: 'Our team is reviewing your application and verification documents.' },
    correction_required: { icon: AlertCircle, colour: '#B7791F', title: 'Correction needed', detail: app.reviewNote || 'Please check your application and resubmit the requested information.' },
    approved: { icon: CheckCircle, colour: '#285B3B', title: 'Application approved', detail: 'Your account is active. Welcome to the Nature Field distributor network.' },
    rejected: { icon: XCircle, colour: '#A32A24', title: 'Application not approved', detail: app.reviewNote || 'Unfortunately your application could not be approved at this time.' },
  };
  const cfg = statusConfig[app.status] ?? { icon: Clock, colour: '#9AA095', title: app.status, detail: '' };
  const Icon = cfg.icon;
  return (
    <div className="flex gap-3 rounded-2xl border p-4" style={{ borderColor: `${cfg.colour}33`, background: `${cfg.colour}0D` }}>
      <Icon aria-hidden className="mt-0.5 size-5 shrink-0" style={{ color: cfg.colour }} />
      <div className="min-w-0">
        <p className="font-semibold" style={{ color: cfg.colour }}>{cfg.title}</p>
        <p className="mt-0.5 text-sm text-[#5A6258]">{cfg.detail}</p>
        <p className="mt-1 font-mono text-xs text-[#8A9186]">Ref {app.reference} · Applied {formatDate(app.createdAt)}</p>
      </div>
    </div>
  );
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
