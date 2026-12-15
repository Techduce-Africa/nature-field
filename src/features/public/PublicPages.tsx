import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ChartNoAxesCombined,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  FileCheck2,
  Leaf,
  MessageCircle,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useAppState } from '../../app/AppStateContext';
import { CmsArticle, CmsArticleLoading, useCmsPost, useCmsPosts } from './CmsContent';
import { useRouter } from '../../app/router';
import { ProductCard } from '../../components/ProductCard';
import { InlineErrorAlert, NotFoundRecovery } from '../../components/shared';
import {
  Breadcrumbs,
  Button,
  FormField,
  GovernanceBanner,
  PageHeader,
  inputClassName,
} from '../../components/ui';
import {
  validateContactForm,
  validateDistributorApplication,
} from '../../utils/validation';
import { submitContact } from '../console/api';

declare const __NF_DEMO__: boolean;
declare const __NF_INSPECTOR__: boolean;
declare const __NF_CONNECTED__: boolean;

function isLocalPreview(simulation: boolean) {
  return __NF_DEMO__ || (__NF_INSPECTOR__ && simulation);
}

// SC-002 About Us
export function AboutPage() {
  const { navigate } = useRouter();
  return (
    <main>
      <section className="overflow-hidden bg-[#1D472D] text-white">
        <div className="mx-auto grid min-h-[520px] max-w-7xl grid-cols-1 items-center px-4 sm:px-6 lg:grid-cols-12">
          <div className="relative z-10 py-16 lg:col-span-6">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#A4B07C]">
              Our story
            </p>
            <h1 className="mt-5 max-w-xl font-editorial text-5xl font-medium leading-[0.98] tracking-[-0.03em] sm:text-6xl">
              Natural care with Nigerian roots.
            </h1>
            <p className="mt-6 max-w-lg text-base leading-8 text-[#E7EFE4]">
              Nature Field brings thoughtful botanical hair care to natural, relaxed and treated hair in Nigeria and West Africa.
            </p>
            <Button variant="secondary" className="mt-8" onClick={() => navigate('/shop')}>
              Explore the collection
            </Button>
          </div>
          <div className="absolute right-0 hidden h-[520px] w-[48%] lg:block">
            <img
              src="/assets/revamp/natural-curls-portrait.jpg"
              alt="Close-up portrait of a woman with natural curls"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </section>

      <section aria-labelledby="about-way-heading" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-20">
        <div className="grid gap-8 rounded-3xl border border-[#DFD7C2] bg-[#F8F5EA] px-5 py-8 sm:px-9 sm:py-11 lg:grid-cols-[1.15fr_1fr] lg:gap-14 lg:px-12">
          <div>
            <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#616644]">
              <span aria-hidden="true" className="h-px w-8 shrink-0 bg-[#A18854]" /> The Nature Field way
            </p>
            <h2 id="about-way-heading" className="mt-5 max-w-xl text-pretty font-editorial text-4xl font-medium leading-[1.08] text-[#1D472D] sm:text-5xl">
              Haircare should feel clear, warm and made for real life.
            </h2>
          </div>
          <div className="divide-y divide-[#DFD7C2] border-t border-[#DFD7C2] text-sm leading-7 text-[#4D554B] lg:border-l lg:border-t-0 lg:pl-9">
            <div className="py-4 lg:pt-0">
              <h3 className="text-xs font-semibold uppercase tracking-[0.15em] text-[#616644]">Who we are</h3>
              <p className="mt-2">Nature Field is operated by New Nature Beauty Cosmetics Ltd. Its purpose is to help people care for textured, natural and treated hair with products that fit everyday routines.</p>
            </div>
            <div className="pt-4">
              <h3 className="text-xs font-semibold uppercase tracking-[0.15em] text-[#616644]">Where we start</h3>
              <p className="mt-2">We begin with the washday. From cleanse to moisture, treatment and styling, every product is presented with a clear role in the routine.</p>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="about-standards-heading" className="bg-[radial-gradient(ellipse_at_top_left,#2D573B_0%,#173B27_65%)]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-20">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D3E2BE]">Our standards</p>
          <h2 id="about-standards-heading" className="mt-3 font-editorial text-4xl font-medium text-[#FFFEFA] sm:text-5xl">What you can expect</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3 lg:gap-6">
            {[
              { title: 'Quality assurance', body: 'Product information and variants are presented with care and clarity.', Icon: ShieldCheck },
              { title: 'Health-conscious care', body: 'Nature Field is rooted in botanical haircare and thoughtful formulations.', Icon: Leaf },
              { title: 'Dedicated support', body: 'Customers can find product guidance, order support and contact help.', Icon: MessageCircle },
            ].map(({ title, body, Icon }) => (
              <article key={title} className="rounded-2xl border border-[#C4B58B] bg-[#FFFEFA] p-6 shadow-[0_8px_24px_rgba(9,28,17,0.2)] lg:p-8">
                <span aria-hidden="true" className="grid size-11 place-items-center rounded-full border border-[#DFD7C2] bg-[#F5F1E5] text-[#1D472D]">
                  <Icon size={20} strokeWidth={1.6} />
                </span>
                <h3 className="mt-4 font-editorial text-3xl font-medium text-[#1D472D]">{title}</h3>
                <p className="mt-2 text-sm leading-7 text-[#5A6258]">{body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:items-center lg:py-24">
        <img
          src="/assets/revamp/nf-source-team.jpg"
          alt="Three Black women with natural afro hair embracing, the Nature Field community"
          className="aspect-[4/3] w-full rounded-[16px] object-cover"
        />
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#6F734B]">Looking forward</p>
          <h2 className="mt-4 font-editorial text-4xl font-medium leading-[1.08] text-[#1D472D] sm:text-5xl">
            A more confident relationship with your hair.
          </h2>
          <p className="mt-6 max-w-xl text-sm leading-8 text-[#4D554B]">
            Our ambition is to make product discovery feel useful, the routine feel manageable and the experience feel distinctly Nigerian.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button onClick={() => navigate('/shop')}>Shop Nature Field</Button>
            <Button variant="outline" onClick={() => navigate('/contact')}>Talk to us</Button>
          </div>
        </div>
      </section>
    </main>
  );
}

// SC-003 Contact
export function ContactPage() {
  const { submitSupportTicket, isBusy: simBusy, lastError: simError, clearError: simClearError, simulation } = useAppState();
  const preview = isLocalPreview(simulation);
  const connected = __NF_CONNECTED__;
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [connBusy, setConnBusy] = useState(false);
  const [connError, setConnError] = useState<string | null>(null);
  const isBusy = preview ? simBusy : connBusy;
  const lastError = preview ? simError : connError;
  function clearError() { if (preview) simClearError(); else setConnError(null); }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateContactForm({ name, email, subject, message });
    setErrors(res.errors);
    if (!res.valid) return;
    if (preview) {
      const ticket = await submitSupportTicket(name, 'customer', subject, 'Public Enquiry', message);
      if (!ticket) return;
      setSubmittedRef(ticket.reference);
    } else {
      setConnBusy(true);
      setConnError(null);
      try {
        await submitContact({ name, email, subject, message, trap: '' });
        setSubmittedRef('sent');
      } catch {
        setConnError('Something went wrong. Please try again or email us directly.');
        return;
      } finally { setConnBusy(false); }
    }
    setName('');
    setEmail('');
    setSubject('');
    setMessage('');
  };

  return (
    <main>
      <section aria-labelledby="contact-hero-heading" className="relative isolate overflow-hidden bg-[#1D472D] text-white">
        <img src="/assets/revamp/nf-source-team.jpg" alt="" className="absolute inset-y-0 right-0 -z-10 h-full w-full object-cover object-center sm:w-2/3" />
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#1D472D_0%,rgba(29,71,45,0.82)_100%)] sm:bg-[linear-gradient(90deg,#1D472D_38%,rgba(29,71,45,0.92)_58%,rgba(29,71,45,0.48)_100%)]" />
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-24">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D3E2BE]">Customer care</p>
          <h1 id="contact-hero-heading" className="mt-4 max-w-2xl font-editorial text-5xl font-medium leading-[1] tracking-[-0.03em] sm:text-6xl">
            Let us help you find the right next step.
          </h1>
          <p className="mt-6 max-w-2xl text-sm leading-7 text-[#DDE5D5]">
            {preview
              ? 'Developer preview only: enquiries are recorded locally in this browser and are not sent to staff, a CRM or an email service.'
              : connected
              ? 'Use the form to send us a message directly — we reply within one business day. For urgent matters, call or email using the details on this page.'
              : 'For product or distributor questions, use the direct phone and email details below. Website enquiries are not connected, and no message will be sent or stored.'}
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-24">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[0.55fr_1fr]">
          <aside className="space-y-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#6F734B]">Contact Nature Field</p>
              <div className="mt-4 space-y-4 text-sm text-[#4D554B]">
                <p>19, Wilson Ijiekhuemen Street, Off Oba Ayoka Road, Iba Town, Ojo LGA, Lagos State, Nigeria</p>
                <p><a className="font-semibold text-[#285B3B] hover:underline" href="tel:+2348180092300">+234 818 009 2300</a></p>
                <p><a className="font-semibold text-[#285B3B] hover:underline" href="tel:+2348033261542">0803 326 1542</a></p>
                <p><a className="font-semibold text-[#285B3B] hover:underline" href="mailto:info@naturefield.com.ng">info@naturefield.com.ng</a></p>
                <p><a className="font-semibold text-[#285B3B] hover:underline" href="https://www.instagram.com/naturefieldproducts/" target="_blank" rel="noreferrer">Instagram: @naturefieldproducts</a></p>
              </div>
            </div>
            <div className="border-t border-[#E4E5DC] pt-6">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#6F734B]">Response status</p>
              <p className="mt-3 text-sm leading-7 text-[#5A6258]">
                {preview
                  ? 'Phone, email and CRM handoff are not connected to this local development experience.'
                  : connected
                  ? 'We aim to respond within one business day. For urgent matters, call directly.'
                  : 'Response hours and CRM handoff are not confirmed. For a direct enquiry, call or email using the contact details above.'}
              </p>
            </div>
          </aside>

          <div>
          {!preview && !connected ? (
            <div role="status" className="rounded-2xl border border-[#E4E5DC] bg-white p-6 sm:p-8">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#6F734B]">Online enquiries</p>
              <h2 className="mt-2 font-editorial text-2xl font-semibold text-[#1D472D]">Contact us directly</h2>
              <p className="mt-3 text-sm leading-7 text-[#5A6258]">
                The website form is unavailable because no enquiry service is connected. Nothing you enter here would reach the team.
              </p>
              <a
                href="mailto:info@naturefield.com.ng"
                className="mt-5 inline-flex min-h-11 items-center justify-center rounded-lg bg-[#285B3B] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1D472D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#285B3B]"
              >
                Email Nature Field
              </a>
            </div>
          ) : submittedRef ? (
            <div className="rounded-[12px] border border-[#B7E4C7] bg-[#ECFDF3] p-8 space-y-3">
              <div className="flex items-center gap-2 text-[#156839]">
                <CheckCircle2 className="w-5 h-5" />
                <h2 className="font-editorial text-xl font-semibold">Enquiry Logged</h2>
              </div>
              <p className="text-sm text-[#1D472D]">
                {preview
                  ? <>Reference: <strong className="font-mono">{submittedRef}</strong>. Your enquiry has been added to the local support queue for staff review.</>
                  : 'Your message has been sent. A member of the Nature Field team will be in touch within one business day.'}
              </p>
              <Button size="sm" variant="outline" onClick={() => setSubmittedRef(null)}>
                Send Another Enquiry
              </Button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="rounded-2xl border border-[#E4E5DC] bg-white p-6 space-y-4"
              noValidate
            >
              <InlineErrorAlert message={lastError} onDismiss={clearError} />
              <FormField label="Full Name" htmlFor="c-name" error={errors.name} required>
                <input
                  id="c-name"
                  className={inputClassName}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Adaobi Okafor"
                />
              </FormField>
              <FormField label="Email Address" htmlFor="c-email" error={errors.email} required>
                <input
                  id="c-email"
                  type="email"
                  className={inputClassName}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.ng"
                />
              </FormField>
              <FormField label="Subject" htmlFor="c-subject" error={errors.subject} required>
                <input
                  id="c-subject"
                  className={inputClassName}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Order status or product question"
                />
              </FormField>
              <FormField label="Message" htmlFor="c-msg" error={errors.message} required>
                <textarea
                  id="c-msg"
                  rows={4}
                  className={inputClassName}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Please share details of your enquiry..."
                />
              </FormField>
              <Button type="submit" loading={isBusy}>Submit Enquiry</Button>
            </form>
          )}
        </div>
      </div>
      </section>
    </main>
  );
}

interface FaqItem {
  topic: string;
  question: string;
  answer: string;
}

function AccordionFaqSection({ items }: { items: FaqItem[] }) {
  const [topic, setTopic] = useState('All');
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const topics = ['All', ...Array.from(new Set(items.map((i) => i.topic)))];
  const visible = topic === 'All' ? items : items.filter((i) => i.topic === topic);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {topics.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => {
              setTopic(t);
              setOpenIdx(0);
            }}
            className={`rounded-lg border px-3.5 py-1.5 text-xs font-medium cursor-pointer ${
              topic === t
                ? 'border-[#285B3B] bg-[#285B3B] text-white'
                : 'border-[#E4E5DC] bg-white text-[#252B25] hover:bg-[#F5F1E5]'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="divide-y divide-[#E4E5DC] rounded-2xl border border-[#E4E5DC] bg-white">
        {visible.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div key={item.question} className="p-5">
              <button
                type="button"
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="flex w-full items-center justify-between gap-4 text-left cursor-pointer"
                aria-expanded={isOpen}
              >
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6F734B]">
                    {item.topic}
                  </span>
                  <p className="mt-0.5 text-sm font-semibold text-[#1D472D]">{item.question}</p>
                </div>
                {isOpen ? (
                  <ChevronUp className="w-4 h-4 text-[#5A6258] shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#5A6258] shrink-0" />
                )}
              </button>
              {isOpen && <p className="mt-3 text-sm leading-relaxed text-[#5A6258]">{item.answer}</p>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// SC-004 Help
export function HelpPage() {
  const { navigate } = useRouter();
  const helpItems: FaqItem[] = [
    {
      topic: 'Ordering',
      question: 'How do I place an order on the Nature Field Storefront?',
      answer:
        'Browse the shop, sign in or create a customer account, add products to your cart and choose a saved delivery address. Checkout shows the available payment methods and delivery charges. Your account tracks submitted orders and delivery updates.',
    },
    {
      topic: 'Payment',
      question: 'When is payment considered confirmed?',
      answer:
        'The available payment methods appear at checkout. Bank transfers and pay-on-delivery payments are confirmed by Nature Field after receipt; submitting an order does not automatically confirm payment. View your order for payment instructions and status.',
    },
    {
      topic: 'Delivery',
      question: 'What delivery methods are available?',
      answer:
        'Delivery methods, coverage, fees and timing have not been confirmed for online orders. The website does not provide delivery estimates.',
    },
    {
      topic: 'Returns',
      question: 'Can unopened items be returned?',
      answer:
        'The Returns and Refunds policy is still a draft awaiting approval. No return or refund terms are currently promised by this website.',
    },
  ];

  return (
    <main>
      <section className="bg-[#1D472D] text-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#A4B07C]">Help Centre</p>
          <h1 className="mt-4 max-w-3xl font-editorial text-5xl font-medium leading-[1] sm:text-6xl">Product and service information.</h1>
          <p className="mt-5 max-w-xl text-sm leading-7 text-[#DDE5D5]">
            Online ordering and payment are not available. Read the current service limitations and product guidance below.
          </p>
        </div>
      </section>
      <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:py-20">
        <div className="flex justify-end">
          <Button variant="outline" onClick={() => navigate('/contact')}>Contact Support</Button>
        </div>
        <div className="mt-8">
          <AccordionFaqSection items={helpItems} />
        </div>
      </div>
    </main>
  );
}

// SC-005 Distributor Opportunity
export function DistributorOpportunityPage() {
  const { navigate } = useRouter();
  return (
    <main>
      <section className="bg-[#F5F1E5]">
        <div className="mx-auto grid min-h-[560px] max-w-7xl grid-cols-1 items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:py-20">
          <div className="lg:col-span-6">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#6F734B]">Partner with Nature Field</p>
            <h1 className="mt-5 font-editorial text-5xl font-medium leading-[0.98] tracking-[-0.03em] text-[#1D472D] sm:text-6xl">
              Build trust in every beauty routine.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-8 text-[#4D554B]">
              Explore a structured distributor journey for salons, beauty retailers and approved regional partners.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button onClick={() => navigate('/distributors/apply')}>Apply as Distributor</Button>
              <a href="#how-it-works" className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#CFD2C4] bg-white px-4 py-2.5 text-sm font-medium text-[#252B25] hover:bg-[#F7F7F3]">
                How it works <ArrowDown size={16} aria-hidden="true" />
              </a>
            </div>
          </div>
          <div className="lg:col-span-6">
            <img
              src="/assets/revamp/portrait-afro.jpg"
              alt="Black woman with natural afro hair"
              className="aspect-[4/3] w-full rounded-[16px] object-cover"
            />
          </div>
        </div>
      </section>
      <DistributorTimeline />
    </main>
  );
}

const DISTRIBUTOR_STEPS = [
  {
    label: 'Application',
    title: 'Submit your application',
    description: 'Provide your trading identity, operating state, and contact details to receive a reference for tracking your application.',
    icon: ClipboardList,
  },
  {
    label: 'Review',
    title: 'Business and compliance review',
    description: 'Our operations team reviews your business information and contacts you directly with updates or requests for documents.',
    icon: ShieldCheck,
  },
  {
    label: 'Verification',
    title: 'Verify your documents',
    description: 'Submit business registration or identification documents through the secure verification process. Only authorised reviewers can access them.',
    icon: FileCheck2,
  },
  {
    label: 'Account access',
    title: 'Manage your approved account',
    description: 'Once approved, you can track your account status and eligible activity under the programme’s approved rules.',
    icon: ChartNoAxesCombined,
  },
];

// SC-006 Distributor How It Works
function DistributorTimeline() {
  const { hash, navigate } = useRouter();
  const reduceMotion = useReducedMotion();
  const timeline = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = timeline.current;
    if (hash === '#how-it-works' && section) {
      section.focus({ preventScroll: true });
      section.scrollIntoView();
    }
  }, [hash]);

  return (
    <section
      id="how-it-works"
      ref={timeline}
      tabIndex={-1}
      aria-labelledby="distributor-timeline-heading"
      className="scroll-mt-24 bg-[radial-gradient(ellipse_at_top_left,#2D573B_0%,#152F21_65%)] text-[#FFFEFA] focus:outline-none"
    >
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[2fr_3fr] lg:gap-16 lg:py-24">
        <div className="lg:sticky lg:top-32 lg:self-start">
          <p className="text-xs font-semibold uppercase tracking-[0.19em] text-[#D3E2BE]">The distributor journey</p>
          <h2 id="distributor-timeline-heading" className="mt-4 font-editorial text-5xl font-medium leading-none sm:text-6xl">How it works</h2>
          <p className="mt-5 max-w-sm text-base leading-7 text-[#DDE5D5]">
            Four steps from your first application to managing an approved Nature Field distributor account.
          </p>
          <Button variant="secondary" className="mt-7" onClick={() => navigate('/distributors/apply')}>
            Proceed to Application <ArrowRight size={16} aria-hidden="true" />
          </Button>
        </div>
        <ol role="list" className="space-y-4 sm:space-y-6">
          {DISTRIBUTOR_STEPS.map((step, index) => (
            <li key={step.label} className="relative grid grid-cols-[2.25rem_minmax(0,1fr)] items-start gap-3 sm:grid-cols-[3rem_minmax(0,1fr)] sm:gap-5">
              {index < DISTRIBUTOR_STEPS.length - 1 && (
                <span aria-hidden="true" className="absolute left-[calc(1.125rem-0.5px)] top-7 -bottom-11 w-px bg-[#A4B07C]/60 sm:left-[calc(1.5rem-0.5px)] sm:-bottom-13" />
              )}
              <span aria-hidden="true" className="relative z-10 mt-2 grid size-9 place-items-center rounded-full border border-[#A4B07C] bg-[#1D472D] font-mono text-xs font-semibold text-[#EFF2D7] sm:size-12 sm:text-sm">
                {String(index + 1).padStart(2, '0')}
              </span>
              <motion.div
                initial={reduceMotion ? false : { y: 16, opacity: 0.8 }}
                whileInView={reduceMotion ? undefined : { y: 0, opacity: 1 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
                className="rounded-3xl border border-[#E3E5D6] bg-[#FFFEFA] p-5 text-[#1D472D] shadow-[0_12px_30px_rgba(8,28,16,0.24)] sm:p-7"
              >
                <p className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.15em] text-[#626846]">
                  <step.icon aria-hidden="true" size={18} />
                  {step.label}
                </p>
                <h3 className="mt-3 font-editorial text-3xl font-medium leading-tight sm:text-4xl">{step.title}</h3>
                <p className="mt-2 max-w-xl text-sm leading-7 text-[#4D554B]">{step.description}</p>
              </motion.div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function LegacyDistributorHowItWorksRedirect() {
  const { navigate } = useRouter();
  useEffect(() => navigate('/distributors#how-it-works', true), [navigate]);
  return null;
}

// SC-007 Distributor FAQ
export function DistributorFaqPage() {
  const { navigate } = useRouter();
  const items: FaqItem[] = [
    {
      topic: 'Eligibility',
      question: 'Who can apply to become a Nature Field distributor?',
      answer:
        'Registered salons, beauty supply retailers, and verified individuals meeting the approved territory and onboarding policy (final eligibility rules TBC by client).',
    },
    {
      topic: 'KYC',
      question: 'Who can view my KYC verification documents?',
      answer:
        'Only authorised KYC reviewers inside the restricted Admin KYC Review console (SC-055). Documents are never exposed on public URLs or synced to third-party CRM embeds.',
    },
    {
      topic: 'Referrals',
      question: 'How does three-level sponsor attribution work?',
      answer:
        'Sponsor relationships track up to three approved levels with server-side anti-cycle and self-referral checks. Downline private personal details remain masked.',
    },
    {
      topic: 'Cashback',
      question: 'Is Estimated cashback withdrawable immediately?',
      answer:
        'No. Estimated amounts reflect unconfirmed activity. Only entries approved by Finance under confirmed payout rules qualify. Refunds trigger automatic reversal events.',
    },
  ];

  return (
    <main>
      <section className="bg-[#1D472D] text-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#A4B07C]">Distributor questions</p>
          <h1 className="mt-4 max-w-3xl font-editorial text-5xl font-medium leading-[1] sm:text-6xl">Understand the programme clearly.</h1>
          <Button variant="secondary" className="mt-8" onClick={() => navigate('/distributors/apply')}>
            Apply Now
          </Button>
        </div>
      </section>
      <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:py-20">
        <AccordionFaqSection items={items} />
      </div>
    </main>
  );
}

// SC-008 Distributor Application
export function DistributorApplicationPage() {
  const { submitDistributorApplication, isBusy, lastError, clearError, simulation } = useAppState();
  const { navigate } = useRouter();
  const preview = isLocalPreview(simulation);

  const [applicantName, setApplicantName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [territoryState, setTerritoryState] = useState('Lagos');
  const [city, setCity] = useState('');
  const [channelFocus, setChannelFocus] = useState('');
  const [sponsorCodeUsed, setSponsorCodeUsed] = useState('');
  const [acceptedConsent, setAcceptedConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [createdRef, setCreatedRef] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateDistributorApplication({
      applicantName,
      businessName,
      email,
      phone,
      territoryState,
      city,
      channelFocus,
      acceptedConsent,
    });
    setErrors(res.errors);
    if (!res.valid) return;

    const app = await submitDistributorApplication({
      applicantName,
      businessName,
      email,
      phone,
      territoryState,
      city,
      channelFocus,
      sponsorCodeUsed: sponsorCodeUsed.trim() || undefined,
    });
    if (!app) return;
    setCreatedRef(app.reference);
  };

  return (
    <main className="bg-[#F7F7F3]">
      <section className="bg-[#1D472D] text-white">
        <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:py-16">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#A4B07C]">Distributor application</p>
          <h1 className="mt-4 font-editorial text-4xl font-medium sm:text-5xl">Tell us about your business.</h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-[#DDE5D5]">
            {preview
              ? 'Developer preview only: enter sample details to create a local demonstration reference.'
              : 'Online applications are not connected. Contact Nature Field directly to ask about the distributor programme.'}
          </p>
        </div>
      </section>
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      {preview ? (
        <p role="status" className="mb-5 rounded-xl border border-[#F7D89C] bg-[#FEF6E7] p-4 text-sm text-[#704607]">
          Demonstration only: applications are stored locally in this browser and are not submitted for real review.
        </p>
      ) : (
        <div role="status" className="rounded-2xl border border-[#E4E5DC] bg-white p-6 sm:p-8">
          <h2 className="font-editorial text-2xl font-semibold text-[#1D472D]">Applications are not open online</h2>
          <p className="mt-3 text-sm leading-7 text-[#5A6258]">
            No application can be submitted or tracked through this website. The programme terms and review process require approval.
          </p>
          <a
            href="mailto:info@naturefield.com.ng?subject=Distributor%20programme%20enquiry"
            className="mt-5 inline-flex min-h-11 items-center justify-center rounded-lg bg-[#285B3B] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1D472D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#285B3B]"
          >
            Ask about the programme
          </a>
        </div>
      )}

      {preview && createdRef ? (
        <div className="rounded-2xl border border-[#B7E4C7] bg-[#ECFDF3] p-6 space-y-4">
          <div className="flex items-center gap-2 text-[#156839]">
            <CheckCircle2 className="w-6 h-6" />
            <h2 className="font-editorial text-2xl font-semibold">Application Submitted</h2>
          </div>
          <p className="text-sm text-[#1D472D]">
            Your demo application reference is{' '}
            <strong className="font-mono text-base">{createdRef}</strong>. You can check your application
            in this browser using the demo status tracker. This does not create an account or start a real review.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => navigate(`/distributor/application-status?reference=${encodeURIComponent(createdRef)}`)}>
              Check Application Status
            </Button>
            <Button variant="outline" onClick={() => navigate('/distributors#how-it-works')}>
              Distributor Guide
            </Button>
          </div>
        </div>
      ) : preview ? (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-[#E4E5DC] bg-white p-6 sm:p-8 space-y-5"
          noValidate
        >
          <InlineErrorAlert message={lastError} onDismiss={clearError} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Full Legal Name" htmlFor="da-name" error={errors.applicantName} required>
              <input
                id="da-name"
                className={inputClassName}
                value={applicantName}
                onChange={(e) => setApplicantName(e.target.value)}
                placeholder="e.g. Toluwanimi Adeyemi"
              />
            </FormField>
            <FormField label="Business / Salon Name" htmlFor="da-biz" error={errors.businessName} required>
              <input
                id="da-biz"
                className={inputClassName}
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="e.g. Crown & Coils Studio"
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Email Address" htmlFor="da-email" error={errors.email} required>
              <input
                id="da-email"
                type="email"
                className={inputClassName}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@business.ng"
              />
            </FormField>
            <FormField label="Phone Number" htmlFor="da-phone" error={errors.phone} required>
              <input
                id="da-phone"
                type="tel"
                className={inputClassName}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+234 800 000 0000"
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Operating State" htmlFor="da-state" error={errors.territoryState} required>
              <select
                id="da-state"
                className={inputClassName}
                value={territoryState}
                onChange={(e) => setTerritoryState(e.target.value)}
              >
                {['Lagos', 'FCT Abuja', 'Oyo', 'Rivers', 'Enugu', 'Kano', 'Ogun', 'Kaduna'].map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="City / LGA" htmlFor="da-city" error={errors.city} required>
              <input
                id="da-city"
                className={inputClassName}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Ikeja"
              />
            </FormField>
          </div>

          <FormField
            label="Distribution / Retail Channel Focus"
            htmlFor="da-channel"
            error={errors.channelFocus}
            required
          >
            <input
              id="da-channel"
              className={inputClassName}
              value={channelFocus}
              onChange={(e) => setChannelFocus(e.target.value)}
              placeholder="e.g. Natural hair salon & retail shelf"
            />
          </FormField>

          <FormField
            label="Optional Sponsor Referral Code"
            htmlFor="da-sponsor"
            helper="Sample valid code: NF-DIST-001-SAMPLE"
          >
            <input
              id="da-sponsor"
              className={`${inputClassName} font-mono`}
              value={sponsorCodeUsed}
              onChange={(e) => setSponsorCodeUsed(e.target.value)}
              placeholder="Optional sponsor code"
            />
          </FormField>

          <div className="rounded-xl border border-[#E4E5DC] bg-[#F5F1E5] p-4">
            <label className="flex items-start gap-2.5 text-xs leading-relaxed text-[#252B25] cursor-pointer">
              <input
                type="checkbox"
                checked={acceptedConsent}
                onChange={(e) => setAcceptedConsent(e.target.checked)}
                className="mt-0.5 rounded border-[#CFD2C4] accent-[#285B3B]"
              />
              <span>
                I confirm that the submitted details are accurate for onboarding review and
                acknowledge the Nature Field Privacy Notice (TBC).
              </span>
            </label>
            {errors.acceptedConsent && (
              <p className="mt-1.5 text-xs text-[#A32A24]">{errors.acceptedConsent}</p>
            )}
          </div>

          <Button type="submit" size="lg" loading={isBusy}>
            Submit Distributor Application
          </Button>
        </form>
      ) : null}
      </div>
    </main>
  );
}

// SC-009 Blog
export function BlogPage() {
  const { articles: bundled } = useAppState();
  const { posts: cmsPosts, error: cmsError } = useCmsPosts();
  const { navigate } = useRouter();
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');

  const cmsSlugs = new Set(cmsPosts.map((p) => p.slug));
  const articles = [
    ...cmsPosts.map((p) => ({ id: `cms-${p.slug}`, slug: p.slug, title: p.title, excerpt: p.excerpt, category: p.category,
      coverImage: p.image ?? '/assets/aistudio/NF_Botanical_Still_Life_Concept_32a5e8a5.jpg',
      readTime: new Date(p.publishedAt).toLocaleDateString('en-NG', { dateStyle: 'medium' }) })),
    ...bundled.filter((a) => !cmsSlugs.has(a.slug)),
  ];
  const categories = ['All', ...new Set(['Washday Guides', 'Protective Styles', 'Botanical Ingredients', ...cmsPosts.map((p) => p.category).filter(Boolean)])];
  const filtered = articles.filter((a) => {
    const matchCat = category === 'All' || a.category === category;
    const matchQ =
      !query.trim() ||
      a.title.toLowerCase().includes(query.toLowerCase()) ||
      a.excerpt.toLowerCase().includes(query.toLowerCase());
    return matchCat && matchQ;
  });

  return (
    <main>
      <section className="bg-[#1D472D] text-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#A4B07C]">The Journal</p>
          <h1 className="mt-4 max-w-3xl font-editorial text-5xl font-medium leading-[1] tracking-[-0.03em] sm:text-6xl">
            Knowledge for every washday.
          </h1>
          <p className="mt-6 max-w-2xl text-sm leading-7 text-[#DDE5D5]">
            Practical reads on texture, protective styles and botanical haircare routines.
          </p>
        </div>
      </section>
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">

      {cmsError && <p role="alert" className="mb-6 rounded-lg border border-[#F2B8B5] bg-white p-4 text-sm text-[#A32A24]">
        Recently published articles could not be loaded. Please try again later.
      </p>}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                category === cat
                  ? 'border-[#285B3B] bg-[#285B3B] text-white'
                  : 'border-[#E4E5DC] bg-white hover:bg-[#F5F1E5]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-[#5A6258] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search articles..."
            className={`${inputClassName} pl-9`}
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#E4E5DC] bg-white p-10 text-center">
          <p className="font-editorial text-lg font-semibold text-[#1D472D]">
            No articles match your search
          </p>
          <Button
            className="mt-4"
            size="sm"
            variant="outline"
            onClick={() => {
              setCategory('All');
              setQuery('');
            }}
          >
            Reset Filters
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((art) => (
            <button
              key={art.id}
              type="button"
              onClick={() => navigate(`/learn/${art.slug}`)}
              className="flex flex-col overflow-hidden rounded-2xl border border-[#E4E5DC] bg-white text-left hover:border-[#A4B07C] cursor-pointer"
            >
              <img
                src={art.coverImage}
                alt={art.title}
                className="aspect-[16/10] w-full object-cover"
              />
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6F734B]">
                    {art.category} · {art.readTime}
                  </p>
                  <h2 className="mt-1.5 font-editorial text-lg font-semibold text-[#1D472D]">
                    {art.title}
                  </h2>
                  <p className="mt-2 text-xs text-[#5A6258]">{art.excerpt}</p>
                </div>
                <span className="mt-4 text-xs font-semibold text-[#285B3B]">Read Full Article →</span>
              </div>
            </button>
          ))}
        </div>
      )}
      </div>
    </main>
  );
}

// SC-010 Article Detail
export function ArticleDetailPage({ slug }: { slug: string }) {
  const cms = useCmsPost(slug);
  if (cms.status === 'ready') return <CmsArticle post={cms.post} media={cms.media} />;
  if (cms.status === 'loading') return <CmsArticleLoading />;
  if (cms.status === 'error') return <CmsUnavailable />;
  return <BundledArticle slug={slug} />;
}

function CmsUnavailable() {
  return <main className="mx-auto max-w-3xl px-4 py-14 sm:px-6"><div role="alert" className="rounded-lg border border-[#F2B8B5] bg-white p-5 text-[#A32A24]">
    This content could not be loaded. Please try again later.
  </div></main>;
}

export function CmsPageRoute({ slug }: { slug: string }) {
  const cms = useCmsPost(slug);
  if (cms.status === 'ready' && cms.post.type === 'page') return <CmsArticle post={cms.post} media={cms.media} />;
  if (cms.status === 'loading') return <CmsArticleLoading />;
  if (cms.status === 'error') return <CmsUnavailable />;
  return <NotFoundRecovery entityLabel="Page" identifier={slug} backLabel="Home" backRoute="/" secondaryLabel="Browse Shop" secondaryRoute="/shop" />;
}

function BundledArticle({ slug }: { slug: string }) {
  const { articles, products, addToCart, simulation } = useAppState();
  const { navigate } = useRouter();
  const orderingEnabled = isLocalPreview(simulation);
  const article = articles.find((a) => a.slug === slug);

  if (!article) {
    return (
      <NotFoundRecovery
        entityLabel="Article"
        identifier={slug}
        backLabel="All Articles"
        backRoute="/learn"
        secondaryLabel="Browse Shop"
        secondaryRoute="/shop"
      />
    );
  }

  const relatedProducts = products.filter((p) => article.relatedProductIds.includes(p.id));

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-8">
      <Breadcrumbs
        items={[
          { label: 'Home', to: '/' },
          { label: 'Learn', to: '/learn' },
          { label: article.title },
        ]}
        onNavigate={navigate}
      />

      <PageHeader
        screenId="SC-010"
        scope="E"
        title={article.title}
        subtitle={`${article.category} · ${article.readTime} · Published ${article.publishedAt}`}
        actions={
          <Button variant="outline" size="sm" onClick={() => navigate('/learn')}>
            <ArrowLeft className="w-3.5 h-3.5" />
            All Articles
          </Button>
        }
      />

      <div className="overflow-hidden rounded-[16px] bg-[#F5F1E5]">
        <img
          src={article.coverImage}
          alt={article.title}
          className="w-full aspect-[16/8] object-cover"
        />
      </div>

      <div className="space-y-4 text-base leading-relaxed text-[#252B25]">
        {article.bodyParagraphs.map((para, i) => (
          <p key={i}>{para}</p>
        ))}
      </div>

      {relatedProducts.length > 0 && (
        <section className="border-t border-[#E4E5DC] pt-8">
          <h2 className="font-editorial text-2xl font-semibold text-[#1D472D] mb-4">
            Featured Routine Essentials
          </h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
            {relatedProducts.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                onOpen={(s) => navigate(`/product/${s}`)}
                onAddToCart={(pid, vid) => addToCart(pid, vid, 1)}
                orderingEnabled={orderingEnabled}
              />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

// SC-011..SC-014 Policy & Legal Family
export function PolicyPage({
  screenId,
  title,
  intro,
  sections,
}: {
  screenId: 'SC-011' | 'SC-012' | 'SC-013' | 'SC-014';
  title: string;
  intro: string;
  sections: { heading: string; body: string }[];
}) {
  const { navigate } = useRouter();
  return (
    <main>
      <section className="bg-[#1D472D] text-white">
        <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#A4B07C]">Nature Field information</p>
          <h1 className="mt-4 font-editorial text-4xl font-medium sm:text-5xl">{title}</h1>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-[#DDE5D5]">{intro}</p>
        </div>
      </section>
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 space-y-6">
        <GovernanceBanner
          tone="warning"
          title="Legal & Policy Draft"
          message="This policy page requires formal legal and operational approval before production launch."
        />
        <div className="divide-y divide-[#E4E5DC] border-y border-[#E4E5DC]">
          {sections.map((sec) => (
            <div key={sec.heading} className="py-7">
              <h2 className="font-editorial text-2xl font-medium text-[#1D472D]">{sec.heading}</h2>
              <p className="mt-3 text-sm leading-7 text-[#5A6258]">{sec.body}</p>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-3">
        <Button variant="outline" onClick={() => navigate('/policies/shipping')}>
          Shipping Policy
        </Button>
        <Button variant="outline" onClick={() => navigate('/policies/returns')}>
          Returns Policy
        </Button>
        <Button variant="outline" onClick={() => navigate('/policies/privacy')}>
          Privacy Notice
        </Button>
        <Button variant="outline" onClick={() => navigate('/policies/terms')}>
          Terms of Service
        </Button>
        </div>
      </div>
    </main>
  );
}
