import { useState, type FormEvent } from 'react';
import { Activity, ArrowRight, BookOpen, FileText, Package, ShoppingBag } from 'lucide-react';
import { useRouter } from '../../../app/router';
import { Button } from '../../../components/ui';
import { useConsole } from '../AdminConsole';
import { errorText, platformApi, type BusinessProfile, type BusinessProfileInput } from '../api';
import { Card, ErrorPanel, Loading, PageHeader, Tabs, TextArea, TextInput, useLoad, useNotice } from '../kit';
import type { Permission } from '../../../services/staffPermissions';
import { PlatformSections, StaffPanel } from './SettingsSections';
import { UserManagementPanel } from './Users';

const sections = [
  { path: '/admin/store-settings', icon: ShoppingBag, title: 'Retail checkout', description: 'Set up how customers pay and how much delivery costs. Turn payment methods on or off and update flat delivery fees here.' },
  { path: '/admin/wholesale', icon: Package, title: 'Wholesale rules', description: "Control who can order wholesale, what tiers exist, and what each tier's minimum order and pack prices are." },
  { path: '/admin/finance', icon: FileText, title: 'Finance and rewards', description: 'Review the financial ledger and adjust cashback and referral commission rates for distributors.' },
  { path: '/admin/content', icon: BookOpen, title: 'Content and policies', description: 'Write, publish and update website pages, blog posts and policy documents like returns and privacy.' },
  { path: '/admin/activity', icon: Activity, title: 'Activity log', description: 'See a full history of every admin action taken on the platform - who did what, and when.' },
];

const fields = [
  { name: 'businessName', label: 'Business name', maxLength: 150 },
  { name: 'registeredName', label: 'Registered business name', maxLength: 150 },
  { name: 'registrationNumber', label: 'Registration number', maxLength: 60 },
  { name: 'contactEmail', label: 'Contact email', type: 'email', maxLength: 254 },
  { name: 'contactPhone', label: 'Contact telephone', type: 'tel', maxLength: 60 },
  { name: 'website', label: 'Website', type: 'url', maxLength: 500 },
  { name: 'instagram', label: 'Instagram URL', type: 'url', maxLength: 500 },
  { name: 'facebook', label: 'Facebook URL', type: 'url', maxLength: 500 },
] as const;

function editable({ businessName, registeredName, registrationNumber, contactEmail, contactPhone, address, website, instagram, facebook, version }: BusinessProfile): BusinessProfileInput {
  return { businessName, registeredName, registrationNumber, contactEmail, contactPhone, address, website, instagram, facebook, version };
}

function BusinessProfileForm({ profile, reload }: { profile: BusinessProfile; reload: () => void }) {
  const [form, setForm] = useState(() => editable(profile));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const notice = useNotice();

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const result = await platformApi.saveBusinessProfile(form);
      setForm(editable(result.profile));
      notice('success', 'Business profile saved.');
    } catch (failure) {
      setError(errorText(failure));
    } finally {
      setBusy(false);
    }
  }

  return <form className="space-y-4" onSubmit={submit}>
    <p className="text-sm text-[#5A6258]">{form.businessName ? 'Leave any unconfirmed detail blank.' : 'Business name pending configuration. Leave unconfirmed details blank.'}</p>
    <fieldset disabled={busy} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map(({ name, ...props }) => <TextInput key={name} {...props} value={form[name]} onChange={e => setForm({ ...form, [name]: e.target.value })} />)}
      </div>
      <TextArea label="Business address" maxLength={500} value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} />
      {error && <ErrorPanel message={error} />}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={busy}>{busy ? 'Saving...' : 'Save business profile'}</Button>
        {error && <Button type="button" variant="outline" onClick={reload}>Reload saved profile</Button>}
      </div>
    </fieldset>
  </form>;
}

function BusinessProfilePanel() {
  const { data, error, loading, reload } = useLoad(platformApi.businessProfile, []);
  if (error) return <ErrorPanel message={error} retry={reload} />;
  if (loading || !data) return <Loading />;
  return <BusinessProfileForm key={data.profile.version} profile={data.profile} reload={reload} />;
}

type Need = Permission | readonly Permission[];
type Tab = 'business' | 'staff' | 'kyc' | 'delivery' | 'tax' | 'payments' | 'users' | 'more';
const tabs: { id: Tab; label: string; need: Need }[] = [
  { id: 'business', label: 'Business profile', need: 'settings.business' },
  { id: 'staff', label: 'Staff & roles', need: 'staff.manage' },
  { id: 'kyc', label: 'Distributor KYC', need: 'kyc.configure' },
  { id: 'delivery', label: 'Delivery zones', need: 'settings.commerce' },
  { id: 'tax', label: 'Tax', need: 'settings.commerce' },
  { id: 'payments', label: 'Payments & integrations', need: 'settings.commerce' },
  { id: 'users', label: 'User management', need: ['customers.manage', 'distributors.manage'] as const },
];

export function SettingsPage() {
  const { can } = useConsole();
  const { navigate, search } = useRouter();
  const allowed = [...tabs.filter(t => can(t.need)), { id: 'more' as const, label: 'Other controls', need: 'settings.business' as Permission }];
  const requested = new URLSearchParams(search).get('tab');
  const [tab, setTab] = useState<Tab>(() => allowed.find(t => t.id === requested)?.id ?? allowed[0].id);
  return <div className="space-y-6">
    <PageHeader eyebrow="Governance" title="Settings" description="Configure the business, staff access, distributor verification, delivery, tax and payment choices." />
    <Tabs label="Settings sections" value={tab} onChange={setTab} items={allowed.map(({ id, label }) => ({ id, label }))} />
    {tab === 'business' && <Card title="Business profile" description="Internal business record. Saving this profile does not publish changes to the storefront."><BusinessProfilePanel /></Card>}
    {tab === 'staff' && <Card title="Staff & roles" description="Invite staff, assign roles and suspend access. Role changes apply on the person's next action."><StaffPanel /></Card>}
    {(tab === 'kyc' || tab === 'delivery' || tab === 'tax' || tab === 'payments') && <PlatformSections key={tab} show={tab} />}
    {tab === 'users' && <Card title="User management" description="View, edit and manage customer and distributor accounts. All changes are audited."><UserManagementPanel /></Card>}
    {tab === 'more' && <section aria-label="Operational settings" className="grid gap-4 sm:grid-cols-2">
      {sections.map(({ path, icon: Icon, title, description }) => (
        <button key={path} type="button" onClick={() => navigate(path)}
          className="group flex flex-col gap-3 rounded-2xl border border-[#E4E5DC] bg-white p-5 text-left transition-all hover:border-[#9EBF9A] hover:shadow-sm active:scale-[0.99]">
          <div className="flex items-start justify-between gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F1F7EE] text-[#285B3B] transition-colors group-hover:bg-[#E0EFDA]">
              <Icon aria-hidden className="size-5" />
            </div>
            <ArrowRight aria-hidden className="size-4 text-[#9EBF9A] opacity-0 transition-opacity group-hover:opacity-100" />
          </div>
          <div>
            <p className="font-semibold text-[#1D2B1F]">{title}</p>
            <p className="mt-1 text-sm text-[#5A6258]">{description}</p>
          </div>
        </button>
      ))}
    </section>}
  </div>;
}
