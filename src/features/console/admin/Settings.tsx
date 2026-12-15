import { useState, type FormEvent } from 'react';
import { ArrowRight } from 'lucide-react';
import { useRouter } from '../../../app/router';
import { Button } from '../../../components/ui';
import { useConsole } from '../AdminConsole';
import { errorText, platformApi, type BusinessProfile, type BusinessProfileInput } from '../api';
import { Card, ErrorPanel, Loading, PageHeader, Tabs, TextArea, TextInput, useLoad, useNotice } from '../kit';
import type { Permission } from '../../../services/staffPermissions';
import { PlatformSections, StaffPanel } from './SettingsSections';

const sections = [
  { path: '/admin/store-settings', title: 'Retail checkout', description: 'Manage available payment methods and current flat delivery charges.' },
  { path: '/admin/wholesale', title: 'Wholesale rules', description: 'Manage wholesale eligibility, tiers, pack pricing and order minimums.' },
  { path: '/admin/finance', title: 'Finance and rewards', description: 'Review financial records and manage current cashback and referral rates.' },
  { path: '/admin/content', title: 'Content and policies', description: 'Manage published website pages and policy content.' },
  { path: '/admin/activity', title: 'Activity log', description: 'Review administrative actions and their audit history.' },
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

type Tab = 'business' | 'staff' | 'kyc' | 'delivery' | 'tax' | 'payments' | 'more';
const tabs: { id: Tab; label: string; need: Permission }[] = [
  { id: 'business', label: 'Business profile', need: 'settings.business' },
  { id: 'staff', label: 'Staff & roles', need: 'staff.manage' },
  { id: 'kyc', label: 'Distributor KYC', need: 'kyc.configure' },
  { id: 'delivery', label: 'Delivery zones', need: 'settings.commerce' },
  { id: 'tax', label: 'Tax', need: 'settings.commerce' },
  { id: 'payments', label: 'Payments & integrations', need: 'settings.commerce' },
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
    {tab === 'staff' && <Card title="Staff & roles" description="Invite staff, assign roles and suspend access. Role changes apply on the person’s next action."><StaffPanel /></Card>}
    {(tab === 'kyc' || tab === 'delivery' || tab === 'tax' || tab === 'payments') && <PlatformSections key={tab} show={tab} />}
    {tab === 'more' && <section aria-label="Operational settings" className="grid gap-4 sm:grid-cols-2">
      {sections.map(({ path, title, description }) => <Card key={path} title={title} description={description}>
        <Button type="button" variant="outline" onClick={() => navigate(path)}>Open {title.toLowerCase()} <ArrowRight aria-hidden className="size-4" /></Button>
      </Card>)}
    </section>}
  </div>;
}
