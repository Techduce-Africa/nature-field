import { useState } from 'react';
import { Copy, ExternalLink, LogIn, ShieldOff, ShieldCheck, UserCheck } from 'lucide-react';
import { isDeveloperPreview } from '../../../app/router';
import { Button } from '../../../components/ui';
import { errorText, platformApi, type AdminCustomer, type AdminDistributor, type ImpersonationResult } from '../api';
import { Badge, Drawer, Empty, ErrorPanel, Loading, PageHeader, Table, Tabs, TextInput, td, th, useDebounced, useLoad, useNotice } from '../kit';
import { useConsole } from '../AdminConsole';

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' });
}

function ImpersonationDialog({ result, onClose }: { result: ImpersonationResult; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const url = result.portalUrl ? `${window.location.origin}${result.portalUrl}` : null;

  // Auto-open the portal in a new tab as soon as the dialog mounts
  const opened = useState(false);
  if (url && !opened[0]) {
    opened[1](true);
    window.open(url, '_blank', 'noopener');
  }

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
              <p className="mt-0.5 text-xs text-[#5A6258]">Signed in as <span className="font-medium">{result.targetEmail}</span>. This session expires in 2 hours.</p>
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
            <p className="text-sm text-[#5A6258]">This account has no customer or distributor portal. You can reset their password or manage access from the user list.</p>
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
        <p className="mt-2 text-sm text-[#5A6258]">
          Copy this link and send it to the user. It expires in 24 hours. Once email delivery is configured, this will be sent automatically.
        </p>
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

// ── Customers ─────────────────────────────────────────────────────────────────

function CustomerDetail({ customer, onClose, reload }: { customer: AdminCustomer; onClose: () => void; reload: () => void }) {
  const notice = useNotice();
  const [busy, setBusy] = useState('');
  const [impersonation, setImpersonation] = useState<ImpersonationResult | null>(null);
  const [resetResult, setResetResult] = useState<{ resetUrl: string; expiresAt: string; email: string } | null>(null);

  async function toggleActive() {
    setBusy('active');
    try {
      await platformApi.updateAdminCustomer(customer.userId, { active: !customer.active });
      reload();
      notice('success', customer.active ? 'Customer account suspended.' : 'Customer account reactivated.');
      onClose();
    } catch (failure) {
      notice('error', errorText(failure, 'Could not update account.'));
    } finally { setBusy(''); }
  }

  async function generateReset() {
    setBusy('reset');
    try {
      const result = await platformApi.generatePasswordReset(customer.userId);
      setResetResult(result);
    } catch (failure) {
      notice('error', errorText(failure, 'Could not generate reset link.'));
    } finally { setBusy(''); }
  }

  async function impersonate() {
    setBusy('impersonate');
    try {
      const result = await platformApi.generateImpersonation(customer.userId);
      setImpersonation(result);
    } catch (failure) {
      notice('error', errorText(failure, 'Could not start impersonation session.'));
    } finally { setBusy(''); }
  }

  return (
    <>
      <div className="space-y-5 p-5">
        <div className="rounded-xl bg-[#F5F6F1] p-4 text-sm space-y-2">
          <p><span className="text-[#5A6258]">Email: </span><span className="font-medium">{customer.email}</span></p>
          <p><span className="text-[#5A6258]">Display name: </span>{customer.displayName}</p>
          <p><span className="text-[#5A6258]">Phone: </span>{customer.phone || '—'}</p>
          <p><span className="text-[#5A6258]">Orders: </span>{customer.orderCount}</p>
          <p><span className="text-[#5A6258]">Joined: </span>{formatDate(customer.createdAt)}</p>
          <p className="flex items-center gap-2"><span className="text-[#5A6258]">Status: </span>
            <Badge tone={customer.active ? 'green' : 'red'}>{customer.active ? 'Active' : 'Suspended'}</Badge>
          </p>
        </div>
        <div className="flex flex-wrap gap-2 border-t border-[#E4E5DC] pt-4">
          <Button variant="outline" size="sm" loading={busy === 'impersonate'}
            onClick={() => void impersonate()}
            className="flex items-center gap-2">
            <LogIn aria-hidden className="size-4" /> Open as user
          </Button>
          <Button variant="outline" size="sm" loading={busy === 'reset'}
            onClick={() => void generateReset()}>
            Reset password
          </Button>
          <Button variant="outline" size="sm" loading={busy === 'active'}
            onClick={() => void toggleActive()}
            className={`flex items-center gap-2 ${customer.active ? 'text-[#A32A24]' : 'text-[#285B3B]'}`}>
            {customer.active ? <><ShieldOff aria-hidden className="size-4" /> Suspend</> : <><ShieldCheck aria-hidden className="size-4" /> Reactivate</>}
          </Button>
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
          ? <Empty icon={UserCheck} title="No customers yet" text={sim ? 'Customer accounts will appear here once people sign up.' : q ? 'Try a different search.' : 'No customer accounts yet.'} />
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
                    <td className={`${td} text-xs text-[#5A6258]`}>{formatDate(c.createdAt)}</td>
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

// ── Distributors ───────────────────────────────────────────────────────────────

function DistributorDetail({ distributor, onClose, reload }: { distributor: AdminDistributor; onClose: () => void; reload: () => void }) {
  const notice = useNotice();
  const [busy, setBusy] = useState('');
  const [impersonation, setImpersonation] = useState<ImpersonationResult | null>(null);
  const [resetResult, setResetResult] = useState<{ resetUrl: string; expiresAt: string; email: string } | null>(null);

  async function toggleStatus() {
    setBusy('status');
    try {
      const status = distributor.status === 'active' ? 'suspended' : 'active';
      await platformApi.updateAdminDistributor(distributor.userId, { status });
      reload();
      notice('success', status === 'suspended' ? 'Distributor suspended.' : 'Distributor reactivated.');
      onClose();
    } catch (failure) {
      notice('error', errorText(failure, 'Could not update account.'));
    } finally { setBusy(''); }
  }

  async function generateReset() {
    setBusy('reset');
    try {
      const result = await platformApi.generatePasswordReset(distributor.userId);
      setResetResult(result);
    } catch (failure) {
      notice('error', errorText(failure, 'Could not generate reset link.'));
    } finally { setBusy(''); }
  }

  async function impersonate() {
    setBusy('impersonate');
    try {
      const result = await platformApi.generateImpersonation(distributor.userId);
      setImpersonation(result);
    } catch (failure) {
      notice('error', errorText(failure, 'Could not start impersonation session.'));
    } finally { setBusy(''); }
  }

  return (
    <>
      <div className="space-y-5 p-5">
        <div className="rounded-xl bg-[#F5F6F1] p-4 text-sm space-y-2">
          <p><span className="text-[#5A6258]">Email: </span><span className="font-medium">{distributor.email}</span></p>
          <p><span className="text-[#5A6258]">Business: </span>{distributor.businessName}</p>
          <p><span className="text-[#5A6258]">Tier: </span>{distributor.tier ?? '—'}</p>
          <p><span className="text-[#5A6258]">Referral code: </span>{distributor.referralCode ?? '—'}</p>
          <p><span className="text-[#5A6258]">Location: </span>{[distributor.city, distributor.state].filter(Boolean).join(', ') || '—'}</p>
          <p><span className="text-[#5A6258]">Orders: </span>{distributor.orderCount}</p>
          <p><span className="text-[#5A6258]">Joined: </span>{formatDate(distributor.createdAt)}</p>
          <p className="flex items-center gap-2"><span className="text-[#5A6258]">Status: </span>
            <Badge tone={distributor.status === 'active' ? 'green' : 'red'}>{distributor.status === 'active' ? 'Active' : 'Suspended'}</Badge>
          </p>
        </div>
        <div className="flex flex-wrap gap-2 border-t border-[#E4E5DC] pt-4">
          <Button variant="outline" size="sm" loading={busy === 'impersonate'}
            onClick={() => void impersonate()} className="flex items-center gap-2">
            <LogIn aria-hidden className="size-4" /> Open as user
          </Button>
          <Button variant="outline" size="sm" loading={busy === 'reset'} onClick={() => void generateReset()}>
            Reset password
          </Button>
          <Button variant="outline" size="sm" loading={busy === 'status'}
            onClick={() => void toggleStatus()}
            className={`flex items-center gap-2 ${distributor.status === 'active' ? 'text-[#A32A24]' : 'text-[#285B3B]'}`}>
            {distributor.status === 'active'
              ? <><ShieldOff aria-hidden className="size-4" /> Suspend</>
              : <><ShieldCheck aria-hidden className="size-4" /> Reactivate</>}
          </Button>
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
          ? <Empty icon={UserCheck} title="No distributors yet" text={sim ? 'Approved distributor accounts will appear here.' : q ? 'Try a different search.' : 'No distributor accounts yet.'} />
          : <Table label="Distributors">
              <thead>
                <tr>
                  <th className={th}>Distributor</th>
                  <th className={th}>Tier</th>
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
                    <td className={td}><Badge tone={d.status === 'active' ? 'green' : 'red'}>{d.status === 'active' ? 'Active' : 'Suspended'}</Badge></td>
                    <td className={td}>{d.orderCount}</td>
                    <td className={`${td} text-xs text-[#5A6258]`}>{formatDate(d.createdAt)}</td>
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

// ── Main page ──────────────────────────────────────────────────────────────────

type UserTab = 'customers' | 'distributors';

export function UsersPage() {
  const { can } = useConsole();
  const [tab, setTab] = useState<UserTab>(() =>
    can('customers.manage') ? 'customers' : 'distributors',
  );
  const tabs = [
    ...(can('customers.manage') ? [{ id: 'customers' as const, label: 'Customers' }] : []),
    ...(can('distributors.manage') ? [{ id: 'distributors' as const, label: 'Distributors' }] : []),
  ];

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Commerce" title="User management"
        description="View, manage and reset access for customers and distributors. All password reset actions are audited." />
      {tabs.length > 1 && <Tabs label="User type" value={tab} onChange={setTab} items={tabs} />}
      {tab === 'customers' && <CustomersPanel />}
      {tab === 'distributors' && <DistributorsPanel />}
    </div>
  );
}
