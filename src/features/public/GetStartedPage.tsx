import React, { useState } from 'react';
import { CheckCircle2, ArrowRight, Loader2 } from 'lucide-react';
import { FormField, Button, inputClassName } from '../../components/ui';

const DUCECRM_ENDPOINT = 'https://znmnwaprjqiwjbtoqpej.supabase.co/functions/v1/form-submit';
const DUCECRM_APIKEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpubW53YXByanFpd2pidG9xcGVqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI0NDgyNTYsImV4cCI6MjA4ODAyNDI1Nn0.fEMK4kUG1lehBr_Jbow2dcUVNLtC8vDMYixhf_WFRdE';

interface FormValues {
  full_name: string;
  email: string;
  phone: string;
  project_type: string;
  project_description: string;
  budget_range: string;
  timeline: string;
}

function validate(v: FormValues): Record<string, string> {
  const e: Record<string, string> = {};
  if (!v.full_name.trim()) e.full_name = 'Full name is required.';
  if (!v.email.trim()) e.email = 'Email address is required.';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) e.email = 'Enter a valid email address.';
  if (!v.phone.trim()) e.phone = 'Phone number is required.';
  if (!v.project_type) e.project_type = 'Select a project type.';
  if (!v.project_description.trim()) e.project_description = 'Please describe your project.';
  else if (v.project_description.trim().length < 20) e.project_description = 'Please add a bit more detail (at least 20 characters).';
  if (!v.budget_range) e.budget_range = 'Select a budget range.';
  if (!v.timeline) e.timeline = 'Select a preferred timeline.';
  return e;
}

async function submitToDuceCRM(values: FormValues): Promise<{ submission_id: string }> {
  const body = {
    form_id: '5cc27dc4-e0b5-465a-bfda-84d3bfab6dce',
    slug: 'website_or_app_project_request_form',
    org_id: 'f6ab0dbf-4c80-4a93-ae7e-b3d13b543289',
    idempotency_key: crypto.randomUUID(),
    data: {
      full_name: values.full_name,
      email: values.email,
      phone_number: values.phone,
      project_type: values.project_type,
      project_description: values.project_description,
      budget_range: values.budget_range,
      preferred_timeline: values.timeline,
    },
    metadata: {
      utm_source: 'website',
      utm_medium: 'organic',
      utm_campaign: 'get-started',
      page_url: window.location.href,
    },
  };

  const res = await fetch(DUCECRM_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: DUCECRM_APIKEY,
    },
    body: JSON.stringify(body),
  });

  const json = await res.json();
  if (!json.success) throw new Error(json.error || 'Submission failed. Please try again.');
  return { submission_id: json.submission_id };
}

const EMPTY: FormValues = {
  full_name: '',
  email: '',
  phone: '',
  project_type: '',
  project_description: '',
  budget_range: '',
  timeline: '',
};

export function GetStartedPage() {
  const [values, setValues] = useState<FormValues>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const set = (field: keyof FormValues) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setValues((v) => ({ ...v, [field]: e.target.value }));
    if (errors[field]) setErrors((prev) => { const next = { ...prev }; delete next[field]; return next; });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    const errs = validate(values);
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    setBusy(true);
    try {
      const result = await submitToDuceCRM(values);
      setSubmittedId(result.submission_id);
      setValues(EMPTY);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const selectClass =
    'w-full rounded-lg border border-[#CFD2C4] bg-white px-3.5 py-2.5 text-sm text-[#252B25] focus:border-[#1A237E] focus:outline-none focus:ring-2 focus:ring-[#1A237E]/15 disabled:bg-[#F7F7F3]';

  return (
    <main className="min-h-screen bg-[#F8F9FF]">
      {/* Hero */}
      <section className="bg-[#1A237E] text-white">
        <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-20">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#90CAF9]">
            Start your project
          </p>
          <h1 className="mt-4 max-w-2xl font-editorial text-5xl font-medium leading-[1.02] tracking-[-0.03em] sm:text-6xl">
            Let's build something great together.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-[#BBDEFB]">
            Tell us about your website or app project and a Techduce specialist will follow up within one business day.
          </p>
        </div>
      </section>

      {/* Form section */}
      <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.4fr]">
          {/* Left column – what to expect */}
          <aside className="space-y-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5C6BC0]">What happens next</p>
              <ul className="mt-4 space-y-5">
                {[
                  { step: '01', label: 'Submit your brief', body: 'Share your project type, budget and timeline so we can prepare the right team.' },
                  { step: '02', label: 'We review & respond', body: 'A project specialist contacts you within one business day with questions or a proposal.' },
                  { step: '03', label: 'Kickoff & build', body: 'We agree on scope, sign off, and start building your project on schedule.' },
                ].map(({ step, label, body }) => (
                  <li key={step} className="flex gap-4">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#E8EAF6] text-xs font-semibold text-[#3949AB]">
                      {step}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-[#1A237E]">{label}</p>
                      <p className="mt-1 text-sm leading-6 text-[#4A4A5A]">{body}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-[#C5CAE9] bg-white p-5 text-sm text-[#4A4A5A]">
              <p className="font-semibold text-[#1A237E]">Need help first?</p>
              <p className="mt-2 leading-6">Email us at <a href="mailto:hello@ducehost.com" className="font-medium text-[#3949AB] hover:underline">hello@ducehost.com</a> or call <a href="tel:+2348000000000" className="font-medium text-[#3949AB] hover:underline">+234 800 000 0000</a>.</p>
            </div>
          </aside>

          {/* Right column – the form */}
          <div>
            {submittedId ? (
              <div className="rounded-2xl border border-[#A5D6A7] bg-[#F1F8E9] p-8 space-y-4">
                <div className="flex items-center gap-3 text-[#2E7D32]">
                  <CheckCircle2 className="w-6 h-6 shrink-0" />
                  <h2 className="text-xl font-semibold">Request received!</h2>
                </div>
                <p className="text-sm leading-7 text-[#1B5E20]">
                  Your project brief has been delivered to the Techduce team.
                  Reference: <strong className="font-mono text-xs">{submittedId}</strong>.
                  We will be in touch within one business day.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSubmittedId(null)}
                >
                  Submit another request
                </Button>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="rounded-2xl border border-[#C5CAE9] bg-white p-6 space-y-5 sm:p-8"
                noValidate
              >
                <div>
                  <h2 className="text-xl font-semibold text-[#1A237E]">Project Request Form</h2>
                  <p className="mt-1 text-sm text-[#5C6BC0]">Fields marked <span className="text-[#C62828]">*</span> are required.</p>
                </div>

                {submitError && (
                  <div role="alert" className="rounded-lg bg-[#FFEBEE] border border-[#FFCDD2] px-4 py-3 text-sm text-[#B71C1C]">
                    {submitError}
                  </div>
                )}

                <div className="grid gap-5 sm:grid-cols-2">
                  <FormField label="Full Name" htmlFor="gs-name" error={errors.full_name} required>
                    <input
                      id="gs-name"
                      className={inputClassName}
                      value={values.full_name}
                      onChange={set('full_name')}
                      placeholder="Henry Okonkwo"
                      autoComplete="name"
                    />
                  </FormField>
                  <FormField label="Email Address" htmlFor="gs-email" error={errors.email} required>
                    <input
                      id="gs-email"
                      type="email"
                      className={inputClassName}
                      value={values.email}
                      onChange={set('email')}
                      placeholder="henry@example.com"
                      autoComplete="email"
                    />
                  </FormField>
                </div>

                <FormField label="Phone Number" htmlFor="gs-phone" error={errors.phone} required>
                  <input
                    id="gs-phone"
                    type="tel"
                    className={inputClassName}
                    value={values.phone}
                    onChange={set('phone')}
                    placeholder="+234 800 000 0000"
                    autoComplete="tel"
                  />
                </FormField>

                <FormField label="Project Type" htmlFor="gs-type" error={errors.project_type} required>
                  <select
                    id="gs-type"
                    className={selectClass}
                    value={values.project_type}
                    onChange={set('project_type')}
                  >
                    <option value="">Select a project type…</option>
                    <option value="Business Website">Business Website</option>
                    <option value="E-Commerce Store">E-Commerce Store</option>
                    <option value="Mobile App (iOS / Android)">Mobile App (iOS / Android)</option>
                    <option value="Web Application">Web Application</option>
                    <option value="Website Redesign">Website Redesign</option>
                    <option value="Landing Page">Landing Page</option>
                    <option value="Other">Other</option>
                  </select>
                </FormField>

                <FormField label="Project Description" htmlFor="gs-desc" error={errors.project_description} required helper="Briefly describe what you need and any goals or key features.">
                  <textarea
                    id="gs-desc"
                    rows={4}
                    className={inputClassName}
                    value={values.project_description}
                    onChange={set('project_description')}
                    placeholder="E.g. I run a logistics company in Lagos and need a website with a tracking portal for customers…"
                  />
                </FormField>

                <div className="grid gap-5 sm:grid-cols-2">
                  <FormField label="Budget Range" htmlFor="gs-budget" error={errors.budget_range} required>
                    <select
                      id="gs-budget"
                      className={selectClass}
                      value={values.budget_range}
                      onChange={set('budget_range')}
                    >
                      <option value="">Select a range…</option>
                      <option value="Under ₦300,000">Under ₦300,000</option>
                      <option value="₦300,000 – ₦700,000">₦300,000 – ₦700,000</option>
                      <option value="₦700,000 – ₦1,500,000">₦700,000 – ₦1,500,000</option>
                      <option value="₦1,500,000 – ₦3,000,000">₦1,500,000 – ₦3,000,000</option>
                      <option value="Above ₦3,000,000">Above ₦3,000,000</option>
                      <option value="Not sure yet">Not sure yet</option>
                    </select>
                  </FormField>
                  <FormField label="Preferred Timeline" htmlFor="gs-timeline" error={errors.timeline} required>
                    <select
                      id="gs-timeline"
                      className={selectClass}
                      value={values.timeline}
                      onChange={set('timeline')}
                    >
                      <option value="">Select a timeline…</option>
                      <option value="ASAP (under 2 weeks)">ASAP (under 2 weeks)</option>
                      <option value="1 – 2 months">1 – 2 months</option>
                      <option value="2 – 3 months">2 – 3 months</option>
                      <option value="3 – 6 months">3 – 6 months</option>
                      <option value="Flexible">Flexible</option>
                    </select>
                  </FormField>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#1A237E] px-6 py-3 text-sm font-semibold text-white hover:bg-[#283593] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A237E] disabled:opacity-60"
                >
                  {busy ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Submitting…
                    </>
                  ) : (
                    <>
                      Submit Request
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>

                <p className="text-xs text-[#78909C]">
                  By submitting this form you agree to Techduce Africa contacting you about your project.
                </p>
              </form>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
