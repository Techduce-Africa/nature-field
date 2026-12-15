import { useEffect, useState, type FormEvent, type InputHTMLAttributes } from 'react';
import { useRouter } from '../../app/router';
import { Button } from '../../components/ui';
import {
  applicationsApi, checkLabels, checkStatusLabels, idTypes,
  type ApplicantKyc, type ApplicationInput, type ApplicationStatusRecord, type KycCategory, type KycScope,
} from '../../services/distributorApplications';
import { errorText } from '../console/api';
import { Badge, Card, ErrorPanel, Loading, PageHeader, Select, StatusBadge, TextArea, TextInput, type Tone } from '../console/kit';

const fields = [
  { name: 'contactName', label: 'Full name', required: true, minLength: 2, maxLength: 100, autoComplete: 'name' },
  { name: 'businessName', label: 'Business or trading name', required: true, minLength: 2, maxLength: 120, autoComplete: 'organization' },
  { name: 'email', label: 'Email address', required: true, maxLength: 254, type: 'email', autoComplete: 'email' },
  { name: 'phone', label: 'Phone number', required: true, minLength: 7, maxLength: 30, type: 'tel', autoComplete: 'tel' },
  { name: 'city', label: 'City', required: true, minLength: 2, maxLength: 80, autoComplete: 'address-level2' },
  { name: 'state', label: 'State or region', required: true, minLength: 2, maxLength: 80, autoComplete: 'address-level1' },
  { name: 'businessType', label: 'Business type (optional)', maxLength: 60 },
  { name: 'referralCode', label: 'Referral code (optional)', maxLength: 20 },
] satisfies (InputHTMLAttributes<HTMLInputElement> & { name: keyof Omit<ApplicationInput, 'consent' | 'message'>; label: string })[];

const linkStyle = 'font-semibold text-[#285B3B] underline underline-offset-4';
const checkTone: Record<string, Tone> = { verified: 'green', pending: 'amber', correction_requested: 'amber', rejected: 'red', not_required: 'grey' };
const docTone: Record<string, Tone> = { accepted: 'green', submitted: 'blue', rejected: 'red' };
const docLabel: Record<string, string> = { accepted: 'Accepted', submitted: 'Awaiting review', rejected: 'Rejected – upload again' };

function statusMessage(status: ApplicationStatusRecord['status']) {
  return status === 'approved' ? 'Nature Field has approved your application. Use the private activation link provided by our team before signing in.'
    : status === 'rejected' ? 'This application was not approved. Contact Nature Field with your reference for assistance.'
    : status === 'correction_requested' ? 'Our team needs you to correct some details. Review the notes below, upload any replacement documents and resubmit.'
    : status === 'under_review' ? 'Our team is reviewing your application and documents. No account has been created yet.'
    : 'Your application is awaiting review. No account has been created.';
}

function KycPanel({ application, email, kyc, onChange }: {
  application: ApplicationStatusRecord; email: string; kyc: ApplicantKyc;
  onChange: (next: { application?: ApplicationStatusRecord; kyc: ApplicantKyc }) => void;
}) {
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const editable = application.status === 'submitted' || application.status === 'correction_requested';
  if (!kyc.category) return null;
  const scopes = (Object.keys(checkLabels) as KycScope[]).filter(s => kyc.checks[s] !== 'not_required');
  const missing = kyc.category.documents.filter(d => d.required && !kyc.documents.some(doc => doc.requirement === d.key && doc.status !== 'rejected'));

  async function upload(requirement: string, file: File | undefined) {
    if (!file) return;
    setBusy(requirement); setError('');
    try {
      const document = await applicationsApi.upload(application.reference, email, requirement, file);
      onChange({ kyc: { ...kyc, documents: [...kyc.documents.filter(d => d.requirement !== requirement || d.status === 'accepted'), document] } });
    } catch (failure) { setError(errorText(failure, 'Could not upload the document.')); }
    finally { setBusy(''); }
  }
  async function resubmit() {
    setBusy('resubmit'); setError('');
    try { onChange(await applicationsApi.resubmit(application.reference, email)); }
    catch (failure) { setError(errorText(failure, 'Could not resubmit the application.')); }
    finally { setBusy(''); }
  }

  return (
    <div className="space-y-5" data-testid="kyc-panel">
      <div>
        <h3 className="text-sm font-semibold text-[#1F241F]">Verification checks · {kyc.category.label}</h3>
        <ul className="mt-2 grid gap-2 sm:grid-cols-3">
          {scopes.map(s => <li key={s} className="rounded-lg border border-[#E4E5DC] bg-white p-3 text-sm">
            <p className="font-medium text-[#2F362F]">{checkLabels[s]}</p>
            <div className="mt-1"><Badge tone={checkTone[kyc.checks[s]]}>{checkStatusLabels[kyc.checks[s]]}</Badge></div>
          </li>)}
        </ul>
      </div>
      {kyc.correctionNote && <div role="alert" className="rounded-lg border border-[#E8C77A] bg-[#FFF8E6] p-3 text-sm text-[#5C4513]">
        <p className="font-semibold">Note from Nature Field</p><p className="mt-1 whitespace-pre-line">{kyc.correctionNote}</p>
      </div>}
      <div>
        <h3 className="text-sm font-semibold text-[#1F241F]">Documents</h3>
        <p className="mt-1 text-xs text-[#5A6258]">Upload a clear photo (JPG, PNG, WebP) or PDF, up to 10 MB each. Documents are private and only seen by Nature Field reviewers.</p>
        <ul className="mt-3 space-y-3">
          {kyc.category.documents.map(req => {
            const doc = [...kyc.documents].reverse().find(d => d.requirement === req.key);
            const canUpload = editable && doc?.status !== 'accepted';
            return <li key={req.key} className="rounded-lg border border-[#E4E5DC] bg-white p-3 text-sm">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-medium text-[#2F362F]">{req.label}{req.required ? '' : ' (optional)'}</p>
                  {req.hint && <p className="text-xs text-[#5A6258]">{req.hint}</p>}
                </div>
                {doc ? <Badge tone={docTone[doc.status]}>{docLabel[doc.status]}</Badge> : <Badge tone={req.required ? 'amber' : 'grey'}>Not uploaded</Badge>}
              </div>
              {doc && <p className="mt-1 break-all text-xs text-[#5A6258]">{doc.fileName}{doc.reviewNote && doc.status === 'rejected' ? ` — ${doc.reviewNote}` : ''}</p>}
              {canUpload && <label className="mt-2 inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#285B3B]">
                <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="sr-only" aria-label={`Upload ${req.label}`}
                  disabled={!!busy} onChange={e => { void upload(req.key, e.target.files?.[0]); e.target.value = ''; }} />
                <span className="rounded-md border border-[#285B3B] px-3 py-1.5">{busy === req.key ? 'Uploading…' : doc ? 'Replace file' : 'Choose file'}</span>
              </label>}
            </li>;
          })}
        </ul>
      </div>
      {error && <ErrorPanel message={error} />}
      {editable && missing.length > 0 && <p className="text-sm text-[#8A5A00]">Still needed: {missing.map(m => m.label).join(', ')}.</p>}
      {application.status === 'correction_requested' && <Button onClick={resubmit} loading={busy === 'resubmit'} disabled={missing.length > 0}>Resubmit for review</Button>}
    </div>
  );
}

function ApplicationForm() {
  const { search } = useRouter();
  const [config, setConfig] = useState<{ enabled: boolean; categories: KycCategory[] }>();
  const [categoryKey, setCategoryKey] = useState('');
  const [submitted, setSubmitted] = useState<{ application: ApplicationStatusRecord; kyc: ApplicantKyc; email: string }>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    applicationsApi.requirements().then(setConfig).catch(failure => setError(errorText(failure, 'Could not load the application requirements.')));
  }, []);
  const category = config?.categories.find(c => c.key === categoryKey);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const read = (key: string) => String(form.get(key) ?? '').trim();
    setError('');
    setBusy(true);
    try {
      const email = read('email');
      const result = await applicationsApi.submit({
        contactName: read('contactName'), businessName: read('businessName'), email,
        phone: read('phone'), city: read('city'), state: read('state'), businessType: read('businessType'),
        message: read('message'), referralCode: read('referralCode'), consent: form.has('consent'),
        ...(config?.enabled ? {
          category: categoryKey, address: read('address'), idType: read('idType') as ApplicationInput['idType'], idNumber: read('idNumber'),
          registeredName: read('registeredName'), cacNumber: read('cacNumber'), authorityRole: read('authorityRole'),
        } : {}),
      });
      setSubmitted({ ...result, email });
    } catch (failure) { setError(errorText(failure, 'Could not submit the application. Try again.')); }
    finally { setBusy(false); }
  }

  if (submitted) return (
    <Card title="Application received">
      <div role="status" className="space-y-3 text-sm text-[#3F5140]">
        <p>Save your reference: <strong data-testid="application-reference" className="break-all font-mono">{submitted.application.reference}</strong></p>
        <p>{submitted.kyc.category
          ? 'Next, upload your verification documents below. Nature Field reviews each check before approving distributor access.'
          : 'Nature Field will review your application. This does not create an account or grant access to wholesale ordering.'}</p>
      </div>
      {submitted.kyc.category && <div className="mt-5 border-t border-[#E4E5DC] pt-5">
        <KycPanel application={submitted.application} email={submitted.email} kyc={submitted.kyc}
          onChange={next => setSubmitted(s => s && { ...s, ...next, application: next.application ?? s.application })} />
      </div>}
      <p className="mt-5 text-sm"><a className={linkStyle} href={`/distributor/application-status?reference=${encodeURIComponent(submitted.application.reference)}`}>Track your application</a></p>
    </Card>
  );
  if (!config && !error) return <Loading label="Loading application form…" />;
  return (
    <Card title="Contact and business details" description="Use an email address you control. Nature Field will use it to contact you about the review.">
      <form className="space-y-5" onSubmit={submit}>
        {config?.enabled && <fieldset className="space-y-2">
          <legend className="text-sm font-semibold text-[#1F241F]">Which best describes you?</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {config.categories.map(c => <label key={c.key} className={`flex cursor-pointer gap-3 rounded-lg border p-3 text-sm ${categoryKey === c.key ? 'border-[#285B3B] bg-[#EEF5EF]' : 'border-[#E4E5DC] bg-white'}`}>
              <input type="radio" name="category" value={c.key} required checked={categoryKey === c.key} onChange={() => setCategoryKey(c.key)} className="mt-1 accent-[#285B3B]" />
              <span><span className="block font-medium text-[#2F362F]">{c.label}</span><span className="text-xs text-[#5A6258]">{c.description}</span></span>
            </label>)}
          </div>
        </fieldset>}
        <div className="grid gap-4 sm:grid-cols-2">
          {fields.map(field => <TextInput key={field.name} {...field}
            defaultValue={field.name === 'referralCode' ? (new URLSearchParams(search).get('ref') ?? '').slice(0, 20) : undefined} />)}
        </div>
        {category && <div className="space-y-4 rounded-lg border border-[#E4E5DC] bg-[#FAFAF7] p-4">
          <p className="text-sm font-semibold text-[#1F241F]">Verification details</p>
          <TextInput name="address" label="Business or residential address" maxLength={300} autoComplete="street-address" />
          {category.identity && <div className="grid gap-4 sm:grid-cols-2">
            <Select name="idType" label="Government ID type" required defaultValue="">
              <option value="" disabled>Choose ID type</option>
              {idTypes.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
            </Select>
            <TextInput name="idNumber" label="ID number" required minLength={4} maxLength={30} autoComplete="off"
              hint="We keep only the last four characters to match against your document." />
          </div>}
          {category.business && <div className="grid gap-4 sm:grid-cols-2">
            <TextInput name="registeredName" label={category.applicantType === 'business' ? 'Registered business name' : 'Business name (if registered)'} maxLength={150} />
            <TextInput name="cacNumber" label="CAC registration number (if registered)" maxLength={30} />
          </div>}
          {category.authority && <TextInput name="authorityRole" label="Your role in the business" maxLength={80} hint="For example director, owner or manager." />}
        </div>}
        <TextArea name="message" label="Tell us about your business (optional)" maxLength={1500} rows={4} />
        <label className="flex items-start gap-2 text-sm text-[#3F5140]">
          <input type="checkbox" name="consent" required className="mt-1 accent-[#285B3B]" />
          <span>I agree to let Nature Field use these details{config?.enabled ? ' and my verification documents' : ''} to review my application, as described in the <a className={linkStyle} href="/policies/privacy">Privacy Policy</a>.</span>
        </label>
        {error && <ErrorPanel message={error} />}
        <Button type="submit" loading={busy}>Submit application</Button>
      </form>
    </Card>
  );
}

function ApplicationLookup() {
  const { search } = useRouter();
  const [found, setFound] = useState<{ application: ApplicationStatusRecord; kyc: ApplicantKyc; email: string }>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function lookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email') ?? '');
    setError('');
    setFound(undefined);
    setBusy(true);
    try { setFound({ ...await applicationsApi.status(String(form.get('reference') ?? ''), email), email }); }
    catch (failure) { setError(errorText(failure, 'Could not check the application. Try again.')); }
    finally { setBusy(false); }
  }
  return (
    <Card title="Find your application">
      <form className="space-y-4" onSubmit={lookup}>
        <TextInput name="reference" label="Application reference" required maxLength={30}
          defaultValue={new URLSearchParams(search).get('reference') ?? ''} autoComplete="off" />
        <TextInput name="email" label="Application email" required type="email" maxLength={254} autoComplete="email" />
        <Button type="submit" loading={busy}>Check status</Button>
      </form>
      {error && <div className="mt-4"><ErrorPanel message={error} /></div>}
      {found && <div className="mt-5 space-y-4 border-t border-[#E4E5DC] pt-5 text-sm">
        <div role="status" className="space-y-3">
          <StatusBadge status={found.application.status} />
          <p>{statusMessage(found.application.status)}</p>
        </div>
        <KycPanel application={found.application} email={found.email} kyc={found.kyc}
          onChange={next => setFound(f => f && { ...f, ...next, application: next.application ?? f.application })} />
      </div>}
    </Card>
  );
}

export function ConnectedDistributorApplication({ status = false }: { status?: boolean }) {
  return (
    <main className="bg-[#F7F7F3]">
      <div className="mx-auto max-w-3xl space-y-6 px-4 py-10 sm:px-6">
        <PageHeader eyebrow="Distributor programme" title={status ? 'Track your distributor application' : 'Apply to become a distributor'}
          description={status ? 'Enter the reference and email address from your application.' : 'Tell us about your business so our team can review your application.'} />
        {status ? <ApplicationLookup /> : <ApplicationForm />}
        <p className="text-sm"><a className={linkStyle} href={status ? '/distributors/apply' : '/distributor/application-status'}>
          {status ? 'Start an application' : 'Already applied? Check your status'}
        </a></p>
      </div>
    </main>
  );
}
