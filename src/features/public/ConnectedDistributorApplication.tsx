import { useState, type FormEvent, type InputHTMLAttributes } from 'react';
import { useRouter } from '../../app/router';
import { Button } from '../../components/ui';
import { applicationsApi, type ApplicationInput, type ApplicationStatusRecord } from '../../services/distributorApplications';
import { errorText } from '../console/api';
import { Card, ErrorPanel, PageHeader, StatusBadge, TextArea, TextInput } from '../console/kit';

const fields = [
  { name: 'contactName', label: 'Full name', required: true, minLength: 2, maxLength: 100, autoComplete: 'name' },
  { name: 'businessName', label: 'Business name', required: true, minLength: 2, maxLength: 120, autoComplete: 'organization' },
  { name: 'email', label: 'Email address', required: true, maxLength: 254, type: 'email', autoComplete: 'email' },
  { name: 'phone', label: 'Phone number', required: true, minLength: 7, maxLength: 30, type: 'tel', autoComplete: 'tel' },
  { name: 'city', label: 'City', required: true, minLength: 2, maxLength: 80, autoComplete: 'address-level2' },
  { name: 'state', label: 'State or region', required: true, minLength: 2, maxLength: 80, autoComplete: 'address-level1' },
  { name: 'businessType', label: 'Business type (optional)', maxLength: 60 },
  { name: 'referralCode', label: 'Referral code (optional)', maxLength: 20 },
] satisfies (InputHTMLAttributes<HTMLInputElement> & { name: keyof Omit<ApplicationInput, 'consent' | 'message'>; label: string })[];

const linkStyle = 'font-semibold text-[#285B3B] underline underline-offset-4';

function ApplicationForm() {
  const { search } = useRouter();
  const [submitted, setSubmitted] = useState<ApplicationStatusRecord>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const read = (key: string) => String(form.get(key) ?? '').trim();
    setError('');
    setBusy(true);
    try {
      const { application } = await applicationsApi.submit({
        contactName: read('contactName'), businessName: read('businessName'), email: read('email'),
        phone: read('phone'), city: read('city'), state: read('state'), businessType: read('businessType'),
        message: read('message'), referralCode: read('referralCode'), consent: form.has('consent'),
      });
      setSubmitted(application);
    } catch (failure) { setError(errorText(failure, 'Could not submit the application. Try again.')); }
    finally { setBusy(false); }
  }

  if (submitted) return (
    <Card title="Application received">
      <div role="status" className="space-y-3 text-sm text-[#3F5140]">
        <p>Save your reference: <strong data-testid="application-reference" className="break-all font-mono">{submitted.reference}</strong></p>
        <p>Nature Field will review your application. This does not create an account or grant access to wholesale ordering.</p>
        <a className={linkStyle} href={`/distributor/application-status?reference=${encodeURIComponent(submitted.reference)}`}>Track your application</a>
      </div>
    </Card>
  );
  return (
    <Card title="Contact and business details" description="Use an email address you control. Nature Field will use it to contact you about the review.">
      <form className="space-y-5" onSubmit={submit}>
        <div className="grid gap-4 sm:grid-cols-2">
          {fields.map(field => <TextInput key={field.name} {...field}
            defaultValue={field.name === 'referralCode' ? (new URLSearchParams(search).get('ref') ?? '').slice(0, 20) : undefined} />)}
        </div>
        <TextArea name="message" label="Tell us about your business (optional)" maxLength={1500} rows={4} />
        <label className="flex items-start gap-2 text-sm text-[#3F5140]">
          <input type="checkbox" name="consent" required className="mt-1 accent-[#285B3B]" />
          <span>I agree to let Nature Field use these details to review my application, as described in the <a className={linkStyle} href="/policies/privacy">Privacy Policy</a>.</span>
        </label>
        {error && <ErrorPanel message={error} />}
        <Button type="submit" loading={busy}>Submit application</Button>
      </form>
    </Card>
  );
}

function ApplicationLookup() {
  const { search } = useRouter();
  const [application, setApplication] = useState<ApplicationStatusRecord>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function lookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError('');
    setApplication(undefined);
    setBusy(true);
    try {
      const result = await applicationsApi.status(String(form.get('reference') ?? ''), String(form.get('email') ?? ''));
      setApplication(result.application);
    } catch (failure) { setError(errorText(failure, 'Could not check the application. Try again.')); }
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
      {application && <div className="mt-5 space-y-3 border-t border-[#E4E5DC] pt-5 text-sm" role="status">
        <StatusBadge status={application.status} />
        <p>{application.status === 'approved' ? 'Nature Field has approved your application. Use the private activation link provided by our team before signing in.'
          : application.status === 'rejected' ? 'This application was not approved. Contact Nature Field with your reference for assistance.'
          : 'Your application is awaiting review. No account has been created.'}</p>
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
