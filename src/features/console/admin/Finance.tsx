import { useState, type FormEvent } from 'react';
import { Wallet } from 'lucide-react';
import { ManageButton, useConsole } from '../AdminConsole';
import { consoleApi, errorText, formatDate, formatMoney, platformApi, toMinor } from '../api';
import { Card, Empty, ErrorPanel, inputClass, Loading, Metric, PageHeader, StatusBadge, Table, td, TextArea, TextInput, th, useLoad, useNotice } from '../kit';

export function FinancePage() {
  const notice = useNotice();
  const { canManage } = useConsole();
  const { data, error, loading, reload } = useLoad(() => Promise.all([platformApi.finance(), consoleApi.distributors()]), []);
  const [cashback, setCashback] = useState<string | null>(null);
  const [referral, setReferral] = useState<string | null>(null);
  const [form, setForm] = useState({ distributorId: '', type: 'adjustment' as 'adjustment' | 'payout', amount: '', description: '' });
  const [busy, setBusy] = useState(false);
  async function rates(e: FormEvent) {
    e.preventDefault(); setBusy(true);
    try {
      const bps = (v: string) => { if (!v.trim()) return null; const n = Number(v); if (!Number.isFinite(n) || n < 0 || n > 50) throw new Error('Rates must be between 0% and 50%.'); return Math.round(n * 100); };
      await platformApi.saveRates({ cashbackBasisPoints: bps(cashback ?? (data?.[0].rates.cashbackBasisPoints == null ? '' : String(data[0].rates.cashbackBasisPoints / 100))), referralBasisPoints: bps(referral ?? (data?.[0].rates.referralBasisPoints == null ? '' : String(data[0].rates.referralBasisPoints / 100))) });
      notice('success', 'Reward rates saved. Future fulfilled orders use these rates.'); reload();
    } catch (failure) { notice('error', failure instanceof Error ? failure.message : errorText(failure)); } finally { setBusy(false); }
  }
  async function add(e: FormEvent) {
    e.preventDefault(); setBusy(true);
    try {
      const amountMinor = Math.round(Number(form.amount) * 100);
      if (!Number.isSafeInteger(amountMinor) || !amountMinor) throw new Error('Enter a valid, non-zero amount.');
      await platformApi.addLedgerEntry({ distributorId: form.distributorId, type: form.type, amountMinor, description: form.description });
      setForm({ ...form, amount: '', description: '' }); reload(); notice('success', 'Ledger entry recorded.');
    } catch (failure) { notice('error', failure instanceof Error ? failure.message : errorText(failure)); } finally { setBusy(false); }
  }
  async function status(id: string, next: 'available' | 'paid' | 'reversed') {
    if (next === 'paid' && !window.confirm('Confirm this payout has actually been sent. Recording it does not transfer money.')) return;
    setBusy(true);
    try { await platformApi.setLedgerStatus(id, next); reload(); } catch (failure) { notice('error', errorText(failure)); } finally { setBusy(false); }
  }
  if (error) return <ErrorPanel message={error} retry={reload} />;
  if (loading || !data) return <Loading />;
  const [f, { distributors }] = data;
  const sum = (status: string) => f.ledger.filter(l => l.type !== 'payout' && l.status === status).reduce((n, l) => n + l.amountMinor, 0);
  const pct = (value: number | null) => value === null ? '' : String(value / 100);
  return <div className="space-y-6"><PageHeader eyebrow="Operations" title="Finance & rewards" description="Actual payment records and audited distributor earnings. No automatic bank transfers or online settlement are simulated." />
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4"><Metric label="Retail paid order value" value={formatMoney(f.retail.paid?.valueMinor ?? 0, f.currency)} /><Metric label="Wholesale fulfilled value" value={formatMoney(f.wholesale.fulfilled?.valueMinor ?? 0, f.currency)} /><Metric label="Pending rewards" value={formatMoney(sum('pending'), f.currency)} tone="amber" /><Metric label="Approved rewards" value={formatMoney(sum('available'), f.currency)} icon={Wallet} /></div>
    <Card title="Reward policy" description="Explicit business configuration. Blank means unconfigured; zero means no reward. Rates apply only to future fulfilled wholesale orders; staff approve earned entries.">
      <form className="grid gap-4 sm:grid-cols-3" onSubmit={e => void rates(e)}><TextInput label="Cashback (%)" type="number" min="0" max="50" step="0.01" disabled={!canManage} value={cashback ?? pct(f.rates.cashbackBasisPoints)} onChange={e => setCashback(e.target.value)} /><TextInput label="Referral commission (%)" type="number" min="0" max="50" step="0.01" disabled={!canManage} value={referral ?? pct(f.rates.referralBasisPoints)} onChange={e => setReferral(e.target.value)} /><div className="self-end"><ManageButton disabled={busy} type="submit">Save reward rates</ManageButton></div></form>
    </Card>
    <Card title="Record an adjustment or schedule a payout"><form className="grid gap-4 sm:grid-cols-2" onSubmit={e => void add(e)}><label className="text-xs font-semibold">Distributor<select required disabled={!canManage} className={`${inputClass} mt-1`} value={form.distributorId} onChange={e => setForm({ ...form, distributorId: e.target.value })}><option value="">Choose distributor</option>{distributors.map(d => <option key={d.id} value={d.id}>{d.businessName}</option>)}</select></label><label className="text-xs font-semibold">Type<select className={`${inputClass} mt-1`} disabled={!canManage} value={form.type} onChange={e => setForm({ ...form, type: e.target.value as 'adjustment' | 'payout' })}><option value="adjustment">Adjustment</option><option value="payout">Payout</option></select></label><TextInput label="Amount (₦)" required type="number" step="0.01" disabled={!canManage} value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} /><TextInput label="Reason / payout reference" required minLength={3} maxLength={300} disabled={!canManage} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /><div><ManageButton type="submit" disabled={busy}>Record entry</ManageButton></div></form></Card>
    <Card title="Distributor ledger" padded={false}>{f.entries.length ? <Table label="Distributor ledger"><thead><tr><th className={th}>Business / record</th><th className={th}>Status</th><th className={th}>Amount</th><th className={th}>Actions</th></tr></thead><tbody>{f.entries.map(e => <tr key={e.id}><td className={td}><p className="font-semibold">{e.businessName}</p><p className="text-xs">{e.type} · {e.description}</p></td><td className={td}><StatusBadge status={e.status} /></td><td className={td}>{formatMoney(e.amountMinor, e.currency)}</td><td className={td}><div className="flex flex-wrap gap-2">
      {e.status === 'pending' && e.type !== 'payout' && <ManageButton size="sm" disabled={busy} onClick={() => void status(e.id, 'available')}>Approve earning</ManageButton>}
      {e.status === 'pending' && e.type === 'payout' && <ManageButton size="sm" disabled={busy} onClick={() => void status(e.id, 'paid')}>Record payout sent</ManageButton>}
      {['pending', 'available'].includes(e.status) && <ManageButton size="sm" variant="outline" disabled={busy} onClick={() => void status(e.id, 'reversed')}>Reverse</ManageButton>}
    </div></td></tr>)}</tbody></Table> : <div className="p-5"><Empty title="No ledger entries" /></div>}</Card>
    <Card title="Payment history" padded={false}><Table label="Payments"><thead><tr><th className={th}>Order</th><th className={th}>Method</th><th className={th}>Status</th><th className={th}>Amount</th><th className={th}>Recorded</th></tr></thead><tbody>{f.payments.map(p => <tr key={p.id}><td className={td}>{p.orderRef}</td><td className={td}>{p.method}</td><td className={td}><StatusBadge status={p.status} /></td><td className={td}>{formatMoney(p.amountMinor, p.currency)}</td><td className={td}>{formatDate(p.createdAt, true)}</td></tr>)}</tbody></Table></Card>
  </div>;
}
