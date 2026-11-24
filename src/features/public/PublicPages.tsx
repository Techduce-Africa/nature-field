import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Search,
} from 'lucide-react';
import { useAppState } from '../../app/AppStateContext';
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

// SC-002 About Us
export function AboutPage() {
  const { navigate } = useRouter();
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <PageHeader
        screenId="SC-002"
        scope="E"
        title="About Nature Field"
        subtitle="New Nature Beauty Cosmetics Ltd — botanical haircare traditions paired with dependable everyday quality."
      />
      <div className="grid grid-cols-1 gap-8 md:grid-cols-12 items-center mb-10">
        <div className="md:col-span-6 space-y-4 text-sm leading-relaxed text-[#3F463D]">
          <p>
            Nature Field is a Nigerian personal care and haircare brand operated by{' '}
            <strong>New Nature Beauty Cosmetics Ltd</strong>. Our digital platform unites public
            product education, direct retail shopping, customer self-service, and a transparent
            distributor management workspace.
          </p>
          <p>
            Our product range centres on approachable cleansers, moisturizing conditioners, creams,
            scalp oils, and styling care prepared for textured African hair needs.
          </p>
          <GovernanceBanner
            title="Copy Status"
            message="Company founding history, NAFDAC/ISO identifiers, and executive profiles require final client verification prior to production launch."
          />
        </div>
        <div className="md:col-span-6 overflow-hidden rounded-2xl border border-[#E4E5DC]">
          <img
            src="/assets/media/community-trio.jpg"
            alt="Three Nigerian women showcasing natural coils, braids, and straight styling"
            className="w-full aspect-[4/3] object-cover"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3 mb-10">
        {[
          {
            title: 'Our Mission (Draft)',
            body: 'Deliver dependable, accessible botanical haircare essentials supported by clear usage education.',
          },
          {
            title: 'Our Vision (Draft)',
            body: 'Build a trusted West African beauty brand empowering households, stylists, and verified regional distributors.',
          },
          {
            title: 'Quality Standards',
            body: 'All product claims, ingredient disclosures, and partner guidelines undergo formal brand governance review.',
          },
        ].map((card) => (
          <div key={card.title} className="rounded-xl border border-[#E4E5DC] bg-white p-6">
            <h3 className="font-editorial text-lg font-semibold text-[#1D472D]">{card.title}</h3>
            <p className="mt-2 text-sm text-[#5A6258] leading-relaxed">{card.body}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <Button onClick={() => navigate('/shop')}>Explore Product Catalogue</Button>
        <Button variant="outline" onClick={() => navigate('/contact')}>
          Contact New Nature Beauty
        </Button>
      </div>
    </div>
  );
}

// SC-003 Contact
export function ContactPage() {
  const { submitSupportTicket, isBusy, lastError, clearError } = useAppState();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateContactForm({ name, email, subject, message });
    setErrors(res.errors);
    if (!res.valid) return;
    const ticket = await submitSupportTicket(name, 'customer', subject, 'Public Enquiry', message);
    if (!ticket) return;
    setSubmittedRef(ticket.reference);
    setName('');
    setEmail('');
    setSubject('');
    setMessage('');
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <PageHeader
        screenId="SC-003"
        scope="E"
        title="Contact Us"
        subtitle="Reach New Nature Beauty Cosmetics Ltd for order enquiries, product questions, or distributor support."
      />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl border border-[#E4E5DC] bg-[#F5F1E5] p-6 space-y-4 text-sm">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6F734B]">
                Corporate Office
              </p>
              <p className="mt-1 font-medium text-[#1D472D]">New Nature Beauty Cosmetics Ltd</p>
              <p className="text-xs text-[#5A6258]">[Lagos Head Office Street Address — TBC by Client]</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6F734B]">
                Support Channels
              </p>
              <p className="mt-1 text-xs text-[#252B25]">Email: hello@naturefield.example (TBC)</p>
              <p className="text-xs text-[#252B25]">Phone: +234 800 000 0000 (Placeholder)</p>
              <p className="text-xs text-[#5A6258] mt-1">Hours: Monday – Friday, 08:30 – 17:00 WAT (TBC)</p>
            </div>
          </div>

          <GovernanceBanner
            title="Chat / CRM Boundary"
            message="DuceCRM live chat/ticket sync is modelled behind a replaceable server adapter and currently records locally pending API entitlement verification."
          />
        </div>

        <div className="lg:col-span-7">
          {submittedRef ? (
            <div className="rounded-2xl border border-[#B7E4C7] bg-[#ECFDF3] p-6 space-y-3">
              <div className="flex items-center gap-2 text-[#156839]">
                <CheckCircle2 className="w-5 h-5" />
                <h2 className="font-editorial text-xl font-semibold">Enquiry Logged</h2>
              </div>
              <p className="text-sm text-[#1D472D]">
                Reference: <strong className="font-mono">{submittedRef}</strong>. Your enquiry has
                been added to the local support queue for staff review.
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
    </div>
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
        'Browse the Shop, select your preferred product variant and size, add items to your cart, and proceed to Checkout. Order summaries and shipping options are presented before final submission.',
    },
    {
      topic: 'Payment',
      question: 'When is payment considered confirmed?',
      answer:
        'Payment confirmation occurs upon successful processor callback. Once confirmed, orders transition immediately to processing and are tracked under Order Confirmation and your Customer Account.',
    },
    {
      topic: 'Delivery',
      question: 'What delivery methods are available?',
      answer:
        'We offer door-to-door courier delivery across Nigerian states and complimentary pickup at designated regional hubs. Transit estimates and fees are calculated during checkout.',
    },
    {
      topic: 'Returns',
      question: 'Can unopened items be returned?',
      answer:
        'Unopened products with intact security seals may be submitted for customer care inspection and refund review under our standard Returns & Refunds Policy.',
    },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-6">
      <PageHeader
        screenId="SC-004"
        scope="E"
        title="Help Centre & Customer FAQs"
        subtitle="Answers covering shopping, payment states, delivery options, and returns."
        actions={<Button variant="outline" onClick={() => navigate('/contact')}>Contact Support</Button>}
      />
      <AccordionFaqSection items={helpItems} />
    </div>
  );
}

// SC-005 Distributor Opportunity
export function DistributorOpportunityPage() {
  const { navigate } = useRouter();
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-10">
      <PageHeader
        screenId="SC-005"
        scope="B"
        title="Distributor Opportunity"
        subtitle="Partner with New Nature Beauty Cosmetics Ltd through an accountable onboarding and attribution programme."
        actions={
          <>
            <Button variant="outline" onClick={() => navigate('/distributor/application-status')}>
              Track Existing Application
            </Button>
            <Button onClick={() => navigate('/distributors/apply')}>Apply Now</Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-center rounded-2xl border border-[#E4E5DC] bg-[#F5F1E5] p-6 sm:p-8">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#1D472D]">
            Built for Salons, Beauty Retailers &amp; Verified Regional Partners
          </h2>
          <p className="text-sm leading-relaxed text-[#3F463D]">
            Approved distributors gain a dedicated operational workspace covering own purchases,
            privacy-scoped referral attribution, and auditable three-level cashback tracking.
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs text-[#252B25]">
            <div className="rounded-lg bg-white p-3.5 border border-[#E4E5DC]">
              <strong>Clear Governance:</strong> Commission rates, caps, and qualification triggers
              are configured centrally by Finance—never guessed on the frontend.
            </div>
            <div className="rounded-lg bg-white p-3.5 border border-[#E4E5DC]">
              <strong>Protected KYC:</strong> Verification documents stay private behind restricted
              reviewer queues.
            </div>
          </div>
          <div className="flex flex-wrap gap-3 pt-1">
            <Button onClick={() => navigate('/distributors/apply')}>Apply as Distributor</Button>
            <Button variant="secondary" onClick={() => navigate('/distributors/how-it-works')}>
              How It Works
            </Button>
            <Button variant="ghost" onClick={() => navigate('/distributor')}>
              Distributor Portal Login
            </Button>
          </div>
        </div>
        <div className="lg:col-span-5">
          <img
            src="/assets/media/style-locs.jpg"
            alt="Smiling Nigerian beauty client with protective locs hairstyle"
            className="w-full aspect-[4/3] rounded-xl object-cover"
          />
        </div>
      </div>

      <GovernanceBanner
        tone="info"
        title="Distributor Programme Notice"
        message="Partner commission schedules, regional distribution territories, and commercial tiers are administered centrally by New Nature Beauty Cosmetics Ltd operations."
      />
    </div>
  );
}

// SC-006 Distributor How It Works
export function DistributorHowItWorksPage() {
  const { navigate } = useRouter();
  const steps = [
    {
      num: '01',
      title: 'Submit Onboarding Application',
      desc: 'Provide your trading identity, operating state, and contact details to receive a tracked application reference.',
    },
    {
      num: '02',
      title: 'Compliance & Verification Review',
      desc: 'Our operations team reviews your business information and communicates updates or document requests directly.',
    },
    {
      num: '03',
      title: 'KYC & Business Documentation',
      desc: 'Securely submit business registration or identification documents into our protected compliance archive.',
    },
    {
      num: '04',
      title: 'Active Operations & Commission Tracking',
      desc: 'Access partner pricing, manage inventory replenishment, share attribution codes, and track monthly commission statements.',
    },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 space-y-8">
      <PageHeader
        screenId="SC-006"
        scope="B"
        title="How the Distributor Programme Works"
        subtitle="A structured four-stage workflow from initial application to accountable cashback visibility."
        actions={<Button onClick={() => navigate('/distributors/apply')}>Proceed to Application</Button>}
      />
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {steps.map((s) => (
          <div key={s.num} className="rounded-2xl border border-[#E4E5DC] bg-white p-6">
            <span className="font-mono text-xs font-semibold text-[#C34740]">STEP {s.num}</span>
            <h2 className="mt-2 font-editorial text-xl font-semibold text-[#1D472D]">{s.title}</h2>
            <p className="mt-2 text-sm text-[#5A6258] leading-relaxed">{s.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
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
        'No. Estimated amounts reflect unconfirmed activity. Only entries approved by Finance under confirmed payout rules qualify—and refunds trigger automatic reversal events.',
    },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-6">
      <PageHeader
        screenId="SC-007"
        scope="B"
        title="Distributor Programme FAQs"
        subtitle="Common questions regarding application eligibility, KYC privacy, referrals, and cashback governance."
        actions={<Button onClick={() => navigate('/distributors/apply')}>Apply Now</Button>}
      />
      <AccordionFaqSection items={items} />
    </div>
  );
}

// SC-008 Distributor Application
export function DistributorApplicationPage() {
  const { submitDistributorApplication, isBusy, lastError, clearError } = useAppState();
  const { navigate } = useRouter();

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
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <PageHeader
        screenId="SC-008"
        scope="B"
        title="Distributor Onboarding Application"
        subtitle="Submit your identity, business name, and operating territory to receive a reviewable application reference."
      />

      {createdRef ? (
        <div className="rounded-2xl border border-[#B7E4C7] bg-[#ECFDF3] p-6 space-y-4">
          <div className="flex items-center gap-2 text-[#156839]">
            <CheckCircle2 className="w-6 h-6" />
            <h2 className="font-editorial text-2xl font-semibold">Application Submitted</h2>
          </div>
          <p className="text-sm text-[#1D472D]">
            Your application reference is{' '}
            <strong className="font-mono text-base">{createdRef}</strong>. You can check your application
            progress at any time using our status tracker, or continue to review the application criteria.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => navigate('/distributor/application-status')}>
              Check Application Status
            </Button>
            <Button variant="outline" onClick={() => navigate('/distributors/how-it-works')}>
              Distributor Guide
            </Button>
          </div>
        </div>
      ) : (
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
      )}
    </div>
  );
}

// SC-009 Blog
export function BlogPage() {
  const { articles } = useAppState();
  const { navigate } = useRouter();
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');

  const categories = ['All', 'Washday Guides', 'Protective Styles', 'Botanical Ingredients'];
  const filtered = articles.filter((a) => {
    const matchCat = category === 'All' || a.category === category;
    const matchQ =
      !query.trim() ||
      a.title.toLowerCase().includes(query.toLowerCase()) ||
      a.excerpt.toLowerCase().includes(query.toLowerCase());
    return matchCat && matchQ;
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-6">
      <PageHeader
        screenId="SC-009"
        scope="E"
        title="Healthy Hair Journal"
        subtitle="Wash-day routines, protective style care, and botanical formulation notes (editorial drafts)."
      />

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
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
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
  );
}

// SC-010 Article Detail
export function ArticleDetailPage({ slug }: { slug: string }) {
  const { articles, products, addToCart } = useAppState();
  const { navigate } = useRouter();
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
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-8">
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

      <img
        src={article.coverImage}
        alt={article.title}
        className="w-full aspect-[16/9] rounded-2xl object-cover border border-[#E4E5DC]"
      />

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
              />
            ))}
          </div>
        </section>
      )}
    </div>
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
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-6">
      <PageHeader screenId={screenId} scope="E" title={title} subtitle={intro} />
      <GovernanceBanner
        tone="warning"
        title="Legal & Policy Draft"
        message="This structured policy template uses placeholder operational details and requires formal legal & operational approval by New Nature Beauty Cosmetics Ltd before launch."
      />
      <div className="space-y-4">
        {sections.map((sec) => (
          <div key={sec.heading} className="rounded-xl border border-[#E4E5DC] bg-white p-6">
            <h2 className="font-editorial text-lg font-semibold text-[#1D472D]">{sec.heading}</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#5A6258]">{sec.body}</p>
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
  );
}
