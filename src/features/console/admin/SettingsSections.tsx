import { useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '../../../components/ui';
import { roleLabels, rolePermissions, permissionLabels, staffRoles, type StaffRoleId } from '../../../services/staffPermissions';
import { useConsole } from '../AdminConsole';
import {
  errorText, formatDate, formatMoney, platformApi,
  type DeliveryZone, type KycSettings, type SettingSections, type SettingsBundle, type StaffMember,
} from '../api';
import { Badge, Card, Confirm, ErrorPanel, Loading, Select, StatusBadge, Table, TextArea, TextInput, Toggle, td, th, useLoad, useNotice } from '../kit';

type Section<K extends keyof SettingSections> = { value: SettingSections[K]; version: number; updatedAt: string | null };
const slug = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40);

/** Shared save behaviour: optimistic version, conflict message, success notice. */
function useSectionSave<K extends keyof SettingSections>(key: K, initial: Section<K>, label: string) {
  const [value, setValue] = useState(initial.value);
  const [version, setVersion] = useState(initial.version);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const notice = useNotice();
  async function save(event?: FormEvent) {
    event?.preventDefault();
    setBusy(true); setError('');
    try {
      const { section } = await platformApi.saveSettingSection(key, value, version);
      setValue(section.value); setVersion(section.version);
      notice('success', `${label} saved.`);
    } catch (failure) { setError(errorText(failure)); }
    finally { setBusy(false); }
  }
  return { value, setValue, version, busy, error, save };
}

function SaveBar({ busy, error, label, reload }: { busy: boolean; error: string; label: string; reload: () => void }) {
  return <div className="space-y-3">
    {error && <ErrorPanel message={error} />}
    <div className="flex flex-wrap gap-2">
      <Button type="submit" disabled={busy}>{busy ? 'Saving…' : `Save ${label}`}</Button>
      {error && <Button type="button" variant="outline" onClick={reload}>Reload saved settings</Button>}
    </div>
  </div>;
}

// ---------- Staff & roles ----------
function InvitationLink({ token, expiresAt }: { token: string; expiresAt: string }) {
  const [copied, setCopied] = useState(false);
  const link = new URL(`/admin/auth?view=invite#${token}`, window.location.origin).href;
  return <div className="space-y-2 rounded-xl border border-[#CFE0C9] bg-[#F1F7EE] p-4 text-sm" role="status">
    <p>Send this link privately to the staff member. It works once and expires {formatDate(expiresAt, true)}.</p>
    <TextInput label="Staff activation link" value={link} readOnly onFocus={e => e.currentTarget.select()} />
    <Button size="sm" variant="outline" type="button" onClick={async () => { try { await navigator.clipboard.writeText(link); setCopied(true); } catch { /* manual copy */ } }}>
      {copied ? 'Copied' : 'Copy link'}</Button>
  </div>;
}

export function StaffPanel() {
  const { role: myRole } = useConsole();
  const list = useLoad(platformApi.staff, []);
  const notice = useNotice();
  const [form, setForm] = useState({ name: '', email: '', role: 'viewer' as StaffRoleId });
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [invitation, setInvitation] = useState<{ token: string; expiresAt: string }>();
  const [confirm, setConfirm] = useState<StaffMember>();
  const assignable = staffRoles.filter(r => r !== 'admin' || myRole === 'admin');

  async function run(key: string, action: () => Promise<unknown>, done?: string) {
    setBusy(key); setError('');
    try { await action(); list.reload(); if (done) notice('success', done); return true; }
    catch (failure) { setError(errorText(failure)); return false; }
    finally { setBusy(''); }
  }
  async function invite(event: FormEvent) {
    event.preventDefault();
    setInvitation(undefined);
    await run('invite', async () => {
      const result = await platformApi.inviteStaff(form);
      setInvitation(result.invitation ?? undefined);
      setForm({ name: '', email: '', role: 'viewer' });
      if (!result.invitation) notice('success', 'This person already had an account, so staff access is active now.');
    });
  }

  return <div className="space-y-6">
    <form onSubmit={invite} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <TextInput label="Full name" required minLength={2} maxLength={100} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
        <TextInput label="Work email" type="email" required maxLength={254} value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
        <Select label="Role" value={form.role} onChange={e => setForm({ ...form, role: e.target.value as StaffRoleId })}>
          {assignable.map(r => <option key={r} value={r}>{roleLabels[r]}</option>)}
        </Select>
      </div>
      <p className="text-xs text-[#5A6258]">This role can: {rolePermissions[form.role].length ? rolePermissions[form.role].map(p => permissionLabels[p]).join(' · ') : 'view dashboards only'}.</p>
      <Button type="submit" disabled={busy === 'invite'}>{busy === 'invite' ? 'Inviting…' : 'Invite staff member'}</Button>
    </form>
    {invitation && <InvitationLink {...invitation} />}
    {error && <ErrorPanel message={error} />}
    {list.error ? <ErrorPanel message={list.error} retry={list.reload} /> : list.loading || !list.data ? <Loading rows={3} /> :
      <Table label="Staff members"><thead><tr>
        <th className={th}>Person</th><th className={th}>Role</th><th className={th}>Status</th><th className={th}>Last active</th><th className={th}><span className="sr-only">Actions</span></th>
      </tr></thead><tbody>
        {list.data.staff.map(s => {
          const self = s.id === list.data?.currentUserId;
          const locked = s.role === 'admin' && myRole !== 'admin';
          return <tr key={s.id}>
            <td className={td}><p className="font-semibold">{s.name}{self ? ' (you)' : ''}</p><p className="break-all text-xs">{s.email}</p></td>
            <td className={td}>
              <select aria-label={`Role for ${s.email}`} className="rounded-md border border-[#C9CDBF] bg-white px-2 py-1 text-sm" value={s.role} disabled={locked || !!busy}
                onChange={e => void run(`role-${s.id}`, () => platformApi.updateStaff(s.id, { role: e.target.value as StaffRoleId }), 'Role updated. It applies immediately.')}>
                {(locked ? staffRoles : assignable).map(r => <option key={r} value={r}>{roleLabels[r]}</option>)}
              </select>
            </td>
            <td className={td}><StatusBadge status={s.status} label={s.status === 'invited' ? 'Invitation pending' : undefined} /></td>
            <td className={td}>{s.lastActiveAt ? formatDate(s.lastActiveAt, true) : '—'}</td>
            <td className={td}><div className="flex flex-wrap gap-2">
              {s.status === 'invited' && <Button size="sm" variant="outline" disabled={!!busy}
                onClick={() => void run(`inv-${s.id}`, async () => setInvitation((await platformApi.reissueStaffInvitation(s.id)).invitation))}>New link</Button>}
              {s.status === 'active' && !locked && <Button size="sm" variant="outline" disabled={!!busy} onClick={() => setConfirm(s)}>Suspend</Button>}
              {s.status === 'suspended' && !locked && <Button size="sm" variant="outline" disabled={!!busy}
                onClick={() => void run(`re-${s.id}`, () => platformApi.updateStaff(s.id, { status: 'active' }), 'Access restored.')}>Reactivate</Button>}
            </div></td>
          </tr>;
        })}
      </tbody></Table>}
    <Confirm open={!!confirm} title="Suspend staff access?" danger confirmLabel="Suspend access" busy={!!busy}
      message={`${confirm?.name ?? ''} will be signed out immediately and cannot use the admin console until reactivated.`}
      onClose={() => setConfirm(undefined)}
      onConfirm={async () => { if (confirm && await run(`sus-${confirm.id}`, () => platformApi.updateStaff(confirm.id, { status: 'suspended' }), 'Access suspended.')) setConfirm(undefined); }} />
  </div>;
}

// ---------- KYC ----------
function KycEditor({ section, reload }: { section: Section<'kyc'>; reload: () => void }) {
  const { value, setValue, busy, error, save } = useSectionSave('kyc', section, 'KYC settings');
  const set = (patch: Partial<KycSettings>) => setValue({ ...value, ...patch });
  const setCategory = (i: number, patch: Partial<KycSettings['categories'][number]>) =>
    set({ categories: value.categories.map((c, j) => j === i ? { ...c, ...patch } : c) });

  return <form className="space-y-5" onSubmit={save}>
    <div className="grid gap-3 sm:grid-cols-2">
      <Toggle checked={value.enabled} onChange={enabled => set({ enabled })} label="Require verification for new distributor applications"
        description="When on, applicants choose a category, give ID details and upload documents. Existing applications are not affected." />
      <Toggle checked={value.manualReviewEnabled} onChange={manualReviewEnabled => set({ manualReviewEnabled })} label="Manual review by staff"
        description="Must stay on while no automated provider is connected." />
    </div>
    <div className="grid gap-3 sm:grid-cols-3">
      <Select label="Verification mode" value={value.mode} onChange={e => set({ mode: e.target.value as KycSettings['mode'] })}>
        <option value="manual">Manual review</option><option value="automated">Automated (provider required)</option><option value="hybrid">Hybrid (provider required)</option>
      </Select>
      <Select label="Automated provider" value={value.provider} onChange={e => set({ provider: e.target.value })}
        hint="Pending configuration: no provider contract or credentials have been supplied.">
        <option value="none">None connected</option><option value="smile_id">Smile ID (not connected)</option><option value="dojah">Dojah (not connected)</option>
        <option value="youverify">Youverify (not connected)</option><option value="prembly">Prembly (not connected)</option>
      </Select>
      <div className="space-y-2 pt-6 text-sm">
        <Badge tone="grey">Automatic approval: off</Badge>
        <p className="text-xs text-[#5A6258]">Every approval is a staff decision.</p>
      </div>
    </div>
    <div className="space-y-4">
      <div className="flex items-center justify-between"><h3 className="text-sm font-semibold">Applicant categories and documents</h3>
        <Button type="button" size="sm" variant="outline" disabled={value.categories.length >= 12} onClick={() => set({ categories: [...value.categories, {
          key: `category_${value.categories.length + 1}`, label: 'New category', description: '', applicantType: 'business', identity: true, business: false, authority: false, active: false,
          documents: [{ key: 'government_id', label: 'Government-issued photo ID', scope: 'identity', required: true, hint: '' }],
        }] })}><Plus aria-hidden className="size-4" /> Add category</Button>
      </div>
      {value.categories.map((c, i) => <fieldset key={i} className="space-y-3 rounded-xl border border-[#E4E5DC] p-4">
        <legend className="px-1 text-sm font-semibold">{c.label || 'Category'} {c.active ? <Badge tone="green">Active</Badge> : <Badge tone="grey">Hidden</Badge>}</legend>
        <div className="grid gap-3 sm:grid-cols-3">
          <TextInput label="Name shown to applicants" value={c.label} maxLength={80} onChange={e => setCategory(i, { label: e.target.value })} />
          <TextInput label="Internal key" value={c.key} maxLength={40} onChange={e => setCategory(i, { key: slug(e.target.value) })} hint="Changing this affects how existing applications show their requirements." />
          <Select label="Applicant type" value={c.applicantType} onChange={e => setCategory(i, { applicantType: e.target.value as 'individual' | 'business' })}>
            <option value="individual">Individual</option><option value="business">Business</option>
          </Select>
        </div>
        <TextInput label="Description" value={c.description} maxLength={300} onChange={e => setCategory(i, { description: e.target.value })} />
        <div className="flex flex-wrap gap-4 text-sm">
          {(['active', 'identity', 'business', 'authority'] as const).map(flag => <label key={flag} className="flex items-center gap-2">
            <input type="checkbox" className="accent-[#285B3B]" checked={c[flag]} onChange={e => setCategory(i, { [flag]: e.target.checked })} />
            {flag === 'active' ? 'Offered to applicants' : flag === 'identity' ? 'Personal identity check' : flag === 'business' ? 'Business check' : 'Authority check'}
          </label>)}
        </div>
        <div className="space-y-2">
          {c.documents.map((d, k) => <div key={k} className="grid gap-2 rounded-lg bg-[#FAFAF7] p-3 sm:grid-cols-[2fr_1fr_auto_auto]">
            <TextInput label="Document" value={d.label} maxLength={100} onChange={e => setCategory(i, { documents: c.documents.map((x, y) => y === k ? { ...x, label: e.target.value, key: x.key || slug(e.target.value) } : x) })} />
            <Select label="Check" value={d.scope} onChange={e => setCategory(i, { documents: c.documents.map((x, y) => y === k ? { ...x, scope: e.target.value as typeof d.scope } : x) })}>
              <option value="identity">Identity</option><option value="business">Business</option><option value="authority">Authority</option>
            </Select>
            <label className="flex items-center gap-2 pt-6 text-sm"><input type="checkbox" className="accent-[#285B3B]" checked={d.required}
              onChange={e => setCategory(i, { documents: c.documents.map((x, y) => y === k ? { ...x, required: e.target.checked } : x) })} />Required</label>
            <div className="pt-5"><Button type="button" size="sm" variant="ghost" aria-label={`Remove ${d.label}`}
              onClick={() => setCategory(i, { documents: c.documents.filter((_, y) => y !== k) })}><Trash2 aria-hidden className="size-4" /></Button></div>
            <div className="sm:col-span-4"><TextInput label="Hint for applicants" value={d.hint} maxLength={200}
              onChange={e => setCategory(i, { documents: c.documents.map((x, y) => y === k ? { ...x, hint: e.target.value } : x) })} /></div>
          </div>)}
          <Button type="button" size="sm" variant="outline" disabled={c.documents.length >= 12} onClick={() => setCategory(i, { documents: [...c.documents,
            { key: `document_${c.documents.length + 1}`, label: 'New document', scope: c.identity ? 'identity' : c.business ? 'business' : 'authority', required: false, hint: '' }] })}>
            <Plus aria-hidden className="size-4" /> Add document</Button>
        </div>
      </fieldset>)}
    </div>
    <SaveBar busy={busy} error={error} label="KYC settings" reload={reload} />
  </form>;
}

// ---------- Delivery ----------
function DeliveryEditor({ section, reload }: { section: Section<'delivery'>; reload: () => void }) {
  const { value, setValue, busy, error, save } = useSectionSave('delivery', section, 'Delivery zones');
  const setZone = (i: number, patch: Partial<DeliveryZone>) => setValue({ zones: value.zones.map((z, j) => j === i ? { ...z, ...patch } : z) });
  return <form className="space-y-4" onSubmit={save}>
    <p className="text-sm text-[#5A6258]">When at least one zone is active, checkout charges the zone fee for the delivery address’s state and blocks states outside every zone.
      With no active zones the flat charge from Retail checkout applies. Leave a fee blank until the amount is approved.</p>
    {value.zones.map((z, i) => <fieldset key={i} className="grid gap-3 rounded-xl border border-[#E4E5DC] p-4 sm:grid-cols-2">
      <legend className="px-1 text-sm font-semibold">{z.name || 'Zone'}</legend>
      <TextInput label="Zone name" value={z.name} maxLength={80} onChange={e => setZone(i, { name: e.target.value, key: z.key || slug(e.target.value) })} />
      <TextInput label="Delivery fee (₦)" type="number" min={0} step="0.01" value={z.feeMinor === null ? '' : z.feeMinor / 100}
        hint={z.feeMinor === null ? 'Pending configuration — checkout is unavailable for this zone.' : formatMoney(z.feeMinor)}
        onChange={e => setZone(i, { feeMinor: e.target.value === '' ? null : Math.round(Number(e.target.value) * 100) })} />
      <div className="sm:col-span-2"><TextArea label="States covered (comma separated)" rows={2} value={z.states.join(', ')}
        onChange={e => setZone(i, { states: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })} /></div>
      <TextInput label="Delivery time shown to customers" value={z.etaText} maxLength={60} placeholder="e.g. 2–4 working days" onChange={e => setZone(i, { etaText: e.target.value })} />
      <div className="flex items-end justify-between gap-2">
        <Toggle checked={z.active} onChange={active => setZone(i, { active })} label="Active" />
        <Button type="button" size="sm" variant="ghost" onClick={() => setValue({ zones: value.zones.filter((_, j) => j !== i) })}><Trash2 aria-hidden className="size-4" /> Remove</Button>
      </div>
    </fieldset>)}
    <Button type="button" variant="outline" disabled={value.zones.length >= 40}
      onClick={() => setValue({ zones: [...value.zones, { key: `zone_${value.zones.length + 1}`, name: '', states: [], feeMinor: null, etaText: '', active: false }] })}>
      <Plus aria-hidden className="size-4" /> Add delivery zone</Button>
    <SaveBar busy={busy} error={error} label="delivery zones" reload={reload} />
  </form>;
}

// ---------- Tax ----------
function TaxEditor({ section, reload }: { section: Section<'tax'>; reload: () => void }) {
  const { value, setValue, busy, error, save } = useSectionSave('tax', section, 'Tax settings');
  return <form className="space-y-4" onSubmit={save}>
    <Toggle checked={value.enabled} onChange={enabled => setValue({ ...value, enabled })} label="Record tax on orders"
      description="Prices are treated as tax-inclusive. Confirm the rate and registration with your accountant before enabling." />
    <div className="grid gap-3 sm:grid-cols-3">
      <TextInput label="Tax label" value={value.label} maxLength={30} onChange={e => setValue({ ...value, label: e.target.value })} />
      <TextInput label="Rate (%)" type="number" min={0} max={50} step="0.01" value={value.rateBasisPoints === null ? '' : value.rateBasisPoints / 100}
        hint={value.rateBasisPoints === null ? 'Pending configuration' : undefined}
        onChange={e => setValue({ ...value, rateBasisPoints: e.target.value === '' ? null : Math.round(Number(e.target.value) * 100) })} />
      <TextInput label="Tax registration number" value={value.registrationNumber} maxLength={60} onChange={e => setValue({ ...value, registrationNumber: e.target.value })} />
    </div>
    <SaveBar busy={busy} error={error} label="tax settings" reload={reload} />
  </form>;
}

// ---------- Payments & integrations ----------
const integrationText: Record<string, { tone: 'green' | 'amber' | 'grey'; text: string }> = {
  s3: { tone: 'green', text: 'Cloud storage connected' }, local: { tone: 'amber', text: 'Local disk (development only)' },
  configured: { tone: 'green', text: 'Configured' }, credentials_present: { tone: 'amber', text: 'Credentials present – adapter not built yet' },
  not_configured: { tone: 'grey', text: 'Not connected' },
};
function PaymentsEditor({ section, integrations, reload }: { section: Section<'payments'>; integrations: SettingsBundle['integrations']; reload: () => void }) {
  const { value, setValue, busy, error, save } = useSectionSave('payments', section, 'Payment settings');
  const rows: [string, string][] = [['File storage', integrations.storage], ['Transactional email', integrations.email], ['Paystack', integrations.paystack], ['Flutterwave', integrations.flutterwave]];
  return <div className="space-y-6">
    <form className="space-y-4" onSubmit={save}>
      <p className="text-sm text-[#5A6258]">Records which gateway Nature Field has chosen. Online card payment is not live until a gateway contract, API keys and the payment adapter are in place;
        until then checkout offers only the manual methods enabled in Retail checkout.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Select label="Preferred payment gateway" value={value.gateway} onChange={e => setValue({ ...value, gateway: e.target.value as typeof value.gateway })}>
          <option value="none">Not chosen yet</option><option value="paystack">Paystack</option><option value="flutterwave">Flutterwave</option>
        </Select>
        <Select label="Gateway mode" value={value.mode} onChange={e => setValue({ ...value, mode: e.target.value as typeof value.mode })}>
          <option value="test">Test</option><option value="live">Live</option>
        </Select>
      </div>
      <SaveBar busy={busy} error={error} label="payment settings" reload={reload} />
    </form>
    <div>
      <h3 className="text-sm font-semibold">Integration status</h3>
      <p className="text-xs text-[#5A6258]">Read from the server environment. Credentials are never shown here.</p>
      <ul className="mt-2 divide-y divide-[#F0F1EC] rounded-lg border border-[#E4E5DC]">
        {rows.map(([name, state]) => <li key={name} className="flex items-center justify-between px-4 py-2.5 text-sm">
          <span>{name}</span><Badge tone={integrationText[state]?.tone ?? 'grey'}>{integrationText[state]?.text ?? state}</Badge>
        </li>)}
      </ul>
    </div>
  </div>;
}

export function PlatformSections({ show }: { show: 'kyc' | 'delivery' | 'tax' | 'payments' }) {
  const bundle = useLoad(platformApi.settingSections, []);
  if (bundle.error) return <ErrorPanel message={bundle.error} retry={bundle.reload} />;
  if (bundle.loading || !bundle.data) return <Loading />;
  const s = bundle.data.sections;
  const reload = bundle.reload;
  const missing = <ErrorPanel message="Your staff role does not include this settings section." />;
  const updated = (at: string | null | undefined) => at ? `Last saved ${formatDate(at, true)}` : 'Using recommended defaults – not yet saved';
  if (show === 'kyc') return s.kyc ? <Card title="Distributor verification (KYC)" description={updated(s.kyc.updatedAt)}><KycEditor key={s.kyc.version} section={s.kyc} reload={reload} /></Card> : missing;
  if (show === 'delivery') return s.delivery ? <Card title="Delivery zones" description={updated(s.delivery.updatedAt)}><DeliveryEditor key={s.delivery.version} section={s.delivery} reload={reload} /></Card> : missing;
  if (show === 'tax') return s.tax ? <Card title="Tax" description={updated(s.tax.updatedAt)}><TaxEditor key={s.tax.version} section={s.tax} reload={reload} /></Card> : missing;
  return s.payments ? <Card title="Payments and integrations" description={updated(s.payments.updatedAt)}>
    <PaymentsEditor key={s.payments.version} section={s.payments} integrations={bundle.data.integrations} reload={reload} /></Card> : missing;
}
