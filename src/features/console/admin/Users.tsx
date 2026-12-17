import { useState, type FormEvent } from 'react';
import { Copy, ExternalLink, LogIn, Mail, Phone, ShieldOff, ShieldCheck, UserCheck } from 'lucide-react';
import { isDeveloperPreview } from '../../../app/router';
import { Button } from '../../../components/ui';
import { errorText, platformApi, type AdminCustomer, type AdminDistributor, type ImpersonationResult } from '../api';
import { Badge, Drawer, Empty, ErrorPanel, Loading, PageHeader, Table, Tabs, TextInput, td, th, useDebounced, useLoad, useNotice } from '../kit';
import { useConsole } from '../AdminConsole';

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' });
}
function fmtMoney(minor: number, currency: string) {
  return (minor / 100).toLocaleString('en-NG', { style: 'currency', currency, maximumFractionDigits: 0 });
}

// ── Shared dialogs ────────────────────────────────────────────────────────────

function ImpersonationDialog({ result, onClose }: { result: ImpersonationResult; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const url = result.portalUrl ? `${window.location.origin}${result.portalUrl}` : null;
  const opened = useState(false);
  if (url && !opened[0]) { opened[1](true); window.open(url, '_blank', 'noopener'); }
  async function copy() {
    if (!url) return;
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl" onClick={e => e.stopPropagation()}>
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F1F7EE]">
            <UserCheck aria-hidden className="size-5 text-[#285B3B]" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#285B3B]">Viewing as user</p>
            <h2 className="font-editorial text-lg font-semibold text-[#1D472D]">{result.targetName}</h2>
          </div>
        </div>
        {url ? (
          <>
            <div className="rounded-xl border border-[#CFE0C9] bg-[#F1F7EE] p-3 text-sm text-[#1D472D]">
              <p className="font-medium">Portal opened in a new tab</p>
              <p className="mt-0.5 text-xs text-[#5A6258]">Signed in as <span className="font-medium">{result.targetEmail}</span>. Expires in 2 hours.</p>
            </div>
            <div className="mt-4 flex flex-col gap-2">
              <div className="flex items-center gap-2 rounded-lg bg-[#F7F7F3] px-3 py-2">
                <p className="flex-1 truncate font-mono text-xs text-[#5A6258]">{url}</p>
                <button onClick={() => void copy()} className="shrink-0 rounded p-1 text-[#285B3B] hover:bg-[#E4E5DC]" aria-label="Copy link">
                  <Copy aria-hidden className="size-3.5" />
                </button>
              </div>
              {copied && <p role="status" className="text-xs text-[#285B3B]">Link copied.</p>}
              <div className="flex gap-2 pt-1">
                <Button onClick={() => window.open(url, '_blank', 'noopener')} className="flex items-center gap-2">
                  <ExternalLink aria-hidden className="size-4" /> Open again
                </Button>
                <Button variant="outline" onClick={onClose}>Done</Button>
              </div>
            </div>
          </>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-[#5A6258]">This account has no customer or distributor portal.</p>
            <Button variant="outline" onClick={onClose}>Close</Button>
          </div>
        )}
      </div>
    </div>
  );
}

function PasswordResetDialog({ result, onClose }: { result: { resetUrl: string; expiresAt: string; email: string }; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const fullUrl = `${window.location.origin}${result.resetUrl}`;
  async function copy() {
    await navigator.clipboard.writeText(fullUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl" onClick={e => e.stopPropagation()}>
        <p className="text-xs font-semibold uppercase tracking-wide text-[#285B3B]">Password reset</p>
        <h2 className="mt-1 font-editorial text-xl font-semibold text-[#1D472D]">Reset link for {result.email}</h2>
        <p className="mt-2 text-sm text-[#5A6258]">Copy and send this link. It expires in 24 hours. Once email delivery is configured, it will be sent automatically.</p>
        <div className="mt-4 space-y-3">
          <div className="flex items-center gap-2 rounded-xl bg-[#F5F6F1] p-3">
            <p className="flex-1 truncate font-mono text-xs text-[#2F362F]">{fullUrl}</p>
            <button onClick={() => void copy()} className="shrink-0 rounded p-1.5 text-[#285B3B] hover:bg-[#E4E5DC]">
              <Copy aria-hidden className="size-4" />
            </button>
          </div>
          {copied && <p role="status" className="text-xs text-[#285B3B]">Link copied to clipboard.</p>}
          <p className="text-xs text-[#5A6258]">Expires: {new Date(result.expiresAt).toLocaleString('en-NG')}</p>
          <Button variant="outline" onClick={onClose}>Done</Button>
        </div>
      </div>
    </div>
  );
}

// ── Customer detail ───────────────────────────────────────────────────────────

function CustomerEditForm({ customer, onSaved }: { customer: AdminCustomer; onSaved: (updated: Partial<AdminCustomer>) => void }) {
  const notice = useNotice();
  const [form, setForm] = useState({ displayName: customer.displayName, phone: customer.phone ?? '', email: customer.email });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const changed = form.displayName !== customer.displayName || form.phone !== (customer.phone ?? '') || form.email !== customer.email;

  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setErr('');
    try {
      await platformApi.updateAdminCustomer(customer.userId, {
        displayName: form.displayName || undefined,
        phone: form.phone || undefined,
        email: form.email !== customer.email ? form.email : undefined,
      });
      onSaved({ displayName: form.displayName, phone: form.phone, email: form.email });
      notice('success', 'Profile updated.' + (form.email !== customer.email ? ' The user has been signed out and must log in with the new email.' : ''));
    } catch (failure) {
      setErr(errorText(failure, 'Could not save changes.'));
    } finally { setBusy(false); }
  }

  return (
    <form onSubmit={e => void save(e)} className="space-y-3">
      <TextInput label="Display name" value={form.displayName} onChange={e => setForm(f => ({ ...f, displayName: e.target.value }))} maxLength={100} />
      <TextInput label="Phone" type="tel" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} maxLength={30} />
      <div>
        <TextInput label="Email address" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} maxLength={254} />
        {form.email !== customer.email && (
          <p className="mt-1 text-xs text-[#92400E]">Changing email will sign out the user immediately.</p>
        )}
      </div>
      {err && <p className="text-xs text-red-600">{err}</p>}
      <Button type="submit" size="sm" disabled={!changed || busy}>{busy ? 'Saving…' : 'Save changes'}</Button>
    </form>
  );
}

function CustomerDetail({ customer: initial, onClose, reload }: { customer: AdminCustomer; onClose: () => void; reload: () => void }) {
  const notice = useNotice();
  const [customer, setCustomer] = useState(initial);
  const [busy, setBusy] = useState('');
  const [impersonation, setImpersonation] = useState<ImpersonationResult | null>(null);
  const [resetResult, setResetResult] = useState<{ resetUrl: string; expiresAt: string; email: string } | null>(null);
  const { data: detail } = useLoad(() => platformApi.adminCustomer(customer.userId), [customer.userId]);

  async function toggleActive() {
    setBusy('active');
    try {
      await platformApi.updateAdminCustomer(customer.userId, { active: !customer.active });
      setCustomer(c => ({ ...c, active: !c.active }));
      reload();
      notice('success', customer.active ? 'Customer account suspended.' : 'Customer account reactivated.');
    } catch (failure) { notice('error', errorText(failure, 'Could not update account.')); }
    finally { setBusy(''); }
  }
  async function generateReset() {
    setBusy('reset');
    try { setResetResult(await platformApi.generatePasswordReset(customer.userId)); }
    catch (failure) { notice('error', errorText(failure, 'Could not generate reset link.')); }
    finally { setBusy(''); }
  }
  async function impersonate() {
    setBusy('impersonate');
    try { setImpersonation(await platformApi.generateImpersonation(customer.userId)); }
    catch (failure) { notice('error', errorText(failure, 'Could not start impersonation session.')); }
    finally { setBusy(''); }
  }

  return (
    <>
      <div className="divide-y divide-[#F0F1EC]">
        {/* Profile summary */}
        <div className="p-5 space-y-3">
          <div className="flex items-center gap-3">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#DDE5C8] text-sm font-bold uppercase text-[#285B3B]">
              {(customer.displayName || customer.email).slice(0, 1)}
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-[#1D2B1F] truncate">{customer.displayName}</p>
              <p className="flex items-center gap-1 text-xs text-[#5A6258]"><Mail aria-hidden className="size-3" />{customer.email}</p>
              {customer.phone && <p className="flex items-center gap-1 text-xs text-[#5A6258]"><Phone aria-hidden className="size-3" />{customer.phone}</p>}
            </div>
            <span className="ml-auto shrink-0"><Badge tone={customer.active ? 'green' : 'red'}>{customer.active ? 'Active' : 'Suspended'}</Badge></span>
          </div>
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#F5F6F1] p-3 text-xs">
            <div><p className="text-[#8A9186]">Orders</p><p className="font-semibold text-[#1D2B1F]">{customer.orderCount}</p></div>
            <div><p className="text-[#8A9186]">Joined</p><p className="font-semibold text-[#1D2B1F]">{fmtDate(customer.createdAt)}</p></div>
            {customer.lastActiveAt && <div className="col-span-2"><p className="text-[#8A9186]">Last active</p><p className="font-semibold text-[#1D2B1F]">{fmtDate(customer.lastActiveAt)}</p></div>}
          </div>
        </div>

        {/* Edit profile */}
        <div className="p-5 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#8A9186]">Edit profile</p>
          <CustomerEditForm customer={customer} onSaved={updates => { setCustomer(c => ({ ...c, ...updates })); reload(); }} />
        </div>

        {/* Recent orders */}
        {detail?.customer.orders && detail.customer.orders.length > 0 && (
          <div className="p-5 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#8A9186]">Recent orders</p>
            <div className="space-y-1.5">
              {detail.customer.orders.slice(0, 5).map(o => (
                <div key={o.id} className="flex items-center justify-between gap-2 rounded-lg border border-[#F0F1EC] px-3 py-2 text-xs">
                  <span className="font-mono text-[#5A6258]">{o.reference}</span>
                  <Badge tone={o.status === 'paid' || o.status === 'delivered' ? 'green' : o.status === 'cancelled' ? 'red' : 'grey'}>{o.status}</Badge>
                  <span className="font-semibold text-[#1D2B1F]">{fmtMoney(o.totalMinor, o.currency)}</span>
                  <span className="text-[#8A9186]">{fmtDate(o.createdAt)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Account actions */}
        <div className="p-5 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#8A9186]">Account actions</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" loading={busy === 'impersonate'} onClick={() => void impersonate()} className="flex items-center gap-1.5">
              <LogIn aria-hidden className="size-4" /> Open as user
            </Button>
            <Button variant="outline" size="sm" loading={busy === 'reset'} onClick={() => void generateReset()}>Reset password</Button>
            <Button variant="outline" size="sm" loading={busy === 'active'} onClick={() => void toggleActive()}
              className={`flex items-center gap-1.5 ${customer.active ? 'text-[#A32A24]' : 'text-[#285B3B]'}`}>
              {customer.active ? <><ShieldOff aria-hidden className="size-4" /> Suspend</> : <><ShieldCheck aria-hidden className="size-4" /> Reactivate</>}
            </Button>
          </div>
        </div>
      </div>
      {impersonation && <ImpersonationDialog result={impersonation} onClose={() => setImpersonation(null)} />}
      {resetResult && <PasswordResetDialog result={resetResult} onClose={() => setResetResult(null)} />}
    </>
  );
}

function CustomersPanel() {
  const sim = isDeveloperPreview(window.location.search);
  const [q, setQ] = useState('');
  const debouncedQ = useDebounced(q, 300);
  const { data, error, loading, reload } = useLoad(
    () => sim ? Promise.resolve({ customers: [] as AdminCustomer[] }) : platformApi.adminCustomers(debouncedQ || undefined),
    [debouncedQ, sim],
  );
  const [selected, setSelected] = useState<AdminCustomer | null>(null);

  return (
    <div className="space-y-4">
      <TextInput label="Search" placeholder="Name or email…" value={q} onChange={e => setQ(e.target.value)} />
      {error && <ErrorPanel message={error} retry={reload} />}
      {loading && <Loading rows={5} />}
      {!loading && !error && data && (
        data.customers.length === 0
          ? <Empty icon={UserCheck} title="No customers yet" text={q ? 'Try a different search term.' : 'Customer accounts will appear here once people sign up.'} />
          : <Table label="Customers">
              <thead>
                <tr>
                  <th className={th}>Customer</th>
                  <th className={th}>Status</th>
                  <th className={th}>Orders</th>
                  <th className={th}>Joined</th>
                  <th className={th} />
                </tr>
              </thead>
              <tbody>
                {data.customers.map(c => (
                  <tr key={c.userId} className="hover:bg-[#F9FAF5]">
                    <td className={td}>
                      <p className="font-medium">{c.displayName}</p>
                      <p className="text-xs text-[#5A6258]">{c.email}</p>
                    </td>
                    <td className={td}><Badge tone={c.active ? 'green' : 'red'}>{c.active ? 'Active' : 'Suspended'}</Badge></td>
                    <td className={td}>{c.orderCount}</td>
                    <td className={`${td} text-xs text-[#5A6258]`}>{fmtDate(c.createdAt)}</td>
                    <td className={td}><Button size="sm" variant="outline" onClick={() => setSelected(c)}>Manage</Button></td>
                  </tr>
                ))}
              </tbody>
            </Table>
      )}
      <Drawer open={!!selected} onClose={() => setSelected(null)} title={selected?.displayName ?? ''} description={selected?.email}>
        {selected && <CustomerDetail customer={selected} onClose={() => setSelected(null)} reload={reload} />}
      </Drawer>
    </div>
  );
}

// ── Distributor detail ────────────────────────────────────────────────────────

function DistributorEditForm({ distributor, onSaved }: { distributor: AdminDistributor; onSaved: (u: Partial<AdminDistributor>) => void }) {
  const notice = useNotice();
  const [form, setForm] = useState({
    businessName: distributor.businessName,
    phone: distributor.phone ?? '',
    email: distributor.email,
    city: distributor.city ?? '',
    state: distributor.state ?? '',
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const changed = form.businessName !== distributor.businessName
    || form.phone !== (distributor.phone ?? '')
    || form.email !== distributor.email
    || form.city !== (distributor.city ?? '')
    || form.state !== (distributor.state ?? '');

  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setErr('');
    try {
      await platformApi.updateAdminDistributor(distributor.userId, {
        businessName: form.businessName || undefined,
        phone: form.phone || undefined,
        email: form.email !== distributor.email ? form.email : undefined,
        city: form.city || undefined,
        state: form.state || undefined,
      });
      onSaved({ businessName: form.businessName, phone: form.phone, email: form.email, city: form.city, state: form.state });
      notice('success', 'Profile updated.' + (form.email !== distributor.email ? ' Distributor signed out and must log in with the new email.' : ''));
    } catch (failure) {
      setErr(errorText(failure, 'Could not save changes.'));
    } finally { setBusy(false); }
  }

  return (
    <form onSubmit={e => void save(e)} className="space-y-3">
      <TextInput label="Business name" value={form.businessName} onChange={e => setForm(f => ({ ...f, businessName: e.target.value }))} maxLength={120} />
      <TextInput label="Phone" type="tel" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} maxLength={30} />
      <div className="grid grid-cols-2 gap-3">
        <TextInput label="City" value={form.city} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} maxLength={80} />
        <TextInput label="State" value={form.state} onChange={e => setForm(f => ({ ...f, state: e.target.value }))} maxLength={80} />
      </div>
      <div>
        <TextInput label="Email address" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} maxLength={254} />
        {form.email !== distributor.email && (
          <p className="mt-1 text-xs text-[#92400E]">Changing email will sign out the distributor immediately.</p>
        )}
      </div>
      {err && <p className="text-xs text-red-600">{err}</p>}
      <Button type="submit" size="sm" disabled={!changed || busy}>{busy ? 'Saving…' : 'Save changes'}</Button>
    </form>
  );
}

function DistributorDetail({ distributor: initial, onClose, reload }: { distributor: AdminDistributor; onClose: () => void; reload: () => void }) {
  const notice = useNotice();
  const [distributor, setDistributor] = useState(initial);
  const [busy, setBusy] = useState('');
  const [impersonation, setImpersonation] = useState<ImpersonationResult | null>(null);
  const [resetResult, setResetResult] = useState<{ resetUrl: string; expiresAt: string; email: string } | null>(null);

  async function toggleStatus() {
    setBusy('status');
    try {
      const status = distributor.status === 'active' ? 'suspended' : 'active';
      await platformApi.updateAdminDistributor(distributor.userId, { status });
      setDistributor(d => ({ ...d, status }));
      reload();
      notice('success', status === 'suspended' ? 'Distributor suspended.' : 'Distributor reactivated.');
    } catch (failure) { notice('error', errorText(failure, 'Could not update account.')); }
    finally { setBusy(''); }
  }
  async function generateReset() {
    setBusy('reset');
    try { setResetResult(await platformApi.generatePasswordReset(distributor.userId)); }
    catch (failure) { notice('error', errorText(failure, 'Could not generate reset link.')); }
    finally { setBusy(''); }
  }
  async function impersonate() {
    setBusy('impersonate');
    try { setImpersonation(await platformApi.generateImpersonation(distributor.userId)); }
    catch (failure) { notice('error', errorText(failure, 'Could not start impersonation session.')); }
    finally { setBusy(''); }
  }

  return (
    <>
      <div className="divide-y divide-[#F0F1EC]">
        {/* Profile summary */}
        <div className="p-5 space-y-3">
          <div className="flex items-center gap-3">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#DDE5C8] text-sm font-bold uppercase text-[#285B3B]">
              {distributor.businessName.slice(0, 1)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-[#1D2B1F] truncate">{distributor.businessName}</p>
              <p className="flex items-center gap-1 text-xs text-[#5A6258]"><Mail aria-hidden className="size-3" />{distributor.email}</p>
              {distributor.phone && <p className="flex items-center gap-1 text-xs text-[#5A6258]"><Phone aria-hidden className="size-3" />{distributor.phone}</p>}
            </div>
            <span className="shrink-0"><Badge tone={distributor.status === 'active' ? 'green' : 'red'}>{distributor.status === 'active' ? 'Active' : 'Suspended'}</Badge></span>
          </div>
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#F5F6F1] p-3 text-xs">
            <div><p className="text-[#8A9186]">Tier</p><p className="font-semibold text-[#1D2B1F]">{distributor.tier ?? '—'}</p></div>
            <div><p className="text-[#8A9186]">Orders</p><p className="font-semibold text-[#1D2B1F]">{distributor.orderCount}</p></div>
            <div><p className="text-[#8A9186]">Location</p><p className="font-semibold text-[#1D2B1F]">{[distributor.city, distributor.state].filter(Boolean).join(', ') || '—'}</p></div>
            <div><p className="text-[#8A9186]">Joined</p><p className="font-semibold text-[#1D2B1F]">{fmtDate(distributor.createdAt)}</p></div>
            {distributor.referralCode && <div className="col-span-2"><p className="text-[#8A9186]">Referral code</p><p className="font-mono font-semibold text-[#1D2B1F]">{distributor.referralCode}</p></div>}
          </div>
        </div>

        {/* Edit profile */}
        <div className="p-5 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#8A9186]">Edit profile</p>
          <DistributorEditForm distributor={distributor} onSaved={updates => { setDistributor(d => ({ ...d, ...updates })); reload(); }} />
        </div>

        {/* Account actions */}
        <div className="p-5 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#8A9186]">Account actions</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" loading={busy === 'impersonate'} onClick={() => void impersonate()} className="flex items-center gap-1.5">
              <LogIn aria-hidden className="size-4" /> Open as user
            </Button>
            <Button variant="outline" size="sm" loading={busy === 'reset'} onClick={() => void generateReset()}>Reset password</Button>
            <Button variant="outline" size="sm" loading={busy === 'status'} onClick={() => void toggleStatus()}
              className={`flex items-center gap-1.5 ${distributor.status === 'active' ? 'text-[#A32A24]' : 'text-[#285B3B]'}`}>
              {distributor.status === 'active'
                ? <><ShieldOff aria-hidden className="size-4" /> Suspend</>
                : <><ShieldCheck aria-hidden className="size-4" /> Reactivate</>}
            </Button>
          </div>
        </div>
      </div>
      {impersonation && <ImpersonationDialog result={impersonation} onClose={() => setImpersonation(null)} />}
      {resetResult && <PasswordResetDialog result={resetResult} onClose={() => setResetResult(null)} />}
    </>
  );
}

function DistributorsPanel() {
  const sim = isDeveloperPreview(window.location.search);
  const [q, setQ] = useState('');
  const debouncedQ = useDebounced(q, 300);
  const { data, error, loading, reload } = useLoad(
    () => sim ? Promise.resolve({ distributors: [] as AdminDistributor[] }) : platformApi.adminDistributors(debouncedQ || undefined),
    [debouncedQ, sim],
  );
  const [selected, setSelected] = useState<AdminDistributor | null>(null);

  return (
    <div className="space-y-4">
      <TextInput label="Search" placeholder="Business name or email…" value={q} onChange={e => setQ(e.target.value)} />
      {error && <ErrorPanel message={error} retry={reload} />}
      {loading && <Loading rows={5} />}
      {!loading && !error && data && (
        data.distributors.length === 0
          ? <Empty icon={UserCheck} title="No distributors" text={q ? 'Try a different search term.' : 'Approved distributor accounts will appear here.'} />
          : <Table label="Distributors">
              <thead>
                <tr>
                  <th className={th}>Distributor</th>
                  <th className={th}>Tier</th>
                  <th className={th}>Location</th>
                  <th className={th}>Status</th>
                  <th className={th}>Orders</th>
                  <th className={th}>Joined</th>
                  <th className={th} />
                </tr>
              </thead>
              <tbody>
                {data.distributors.map(d => (
                  <tr key={d.userId} className="hover:bg-[#F9FAF5]">
                    <td className={td}>
                      <p className="font-medium">{d.businessName}</p>
                      <p className="text-xs text-[#5A6258]">{d.email}</p>
                    </td>
                    <td className={td}>{d.tier ?? <span className="text-[#9CA3AF]">—</span>}</td>
                    <td className={td}><span className="text-sm text-[#5A6258]">{[d.city, d.state].filter(Boolean).join(', ') || '—'}</span></td>
                    <td className={td}><Badge tone={d.status === 'active' ? 'green' : 'red'}>{d.status === 'active' ? 'Active' : 'Suspended'}</Badge></td>
                    <td className={td}>{d.orderCount}</td>
                    <td className={`${td} text-xs text-[#5A6258]`}>{fmtDate(d.createdAt)}</td>
                    <td className={td}><Button size="sm" variant="outline" onClick={() => setSelected(d)}>Manage</Button></td>
                  </tr>
                ))}
              </tbody>
            </Table>
      )}
      <Drawer open={!!selected} onClose={() => setSelected(null)} title={selected?.businessName ?? ''} description={selected?.email}>
        {selected && <DistributorDetail distributor={selected} onClose={() => setSelected(null)} reload={reload} />}
      </Drawer>
    </div>
  );
}

// ── Exports ───────────────────────────────────────────────────────────────────

type UserTab = 'customers' | 'distributors';

export function UserManagementPanel() {
  const { can } = useConsole();
  const [tab, setTab] = useState<UserTab>(() => can('customers.manage') ? 'customers' : 'distributors');
  const tabs = [
    ...(can('customers.manage') ? [{ id: 'customers' as const, label: 'Customers' }] : []),
    ...(can('distributors.manage') ? [{ id: 'distributors' as const, label: 'Distributors' }] : []),
  ];
  return (
    <div className="space-y-5">
      {tabs.length > 1 && <Tabs label="User type" value={tab} onChange={setTab} items={tabs} />}
      {tab === 'customers' && <CustomersPanel />}
      {tab === 'distributors' && <DistributorsPanel />}
    </div>
  );
}

export function UsersPage() {
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Settings" title="User management"
        description="View, manage and edit customer and distributor accounts. All changes are audited." />
      <UserManagementPanel />
    </div>
  );
}
