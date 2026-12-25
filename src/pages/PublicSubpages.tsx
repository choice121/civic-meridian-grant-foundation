import React, { useState } from 'react';
import * as Accordion from '@radix-ui/react-accordion';
import { ArrowRight, CheckCircle2, ChevronDown, Mail, MapPin, Phone, Search } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { useApp } from '../context/AppContext';
import { grantApi } from '../lib/api';
import { contactFormSchema } from '../lib/validation';
import { EDITORIAL_IMAGES, formatCurrency } from '../lib/utils';
import {
  APPLICANT_JOURNEY_STEPS,
  FAQ_ITEMS,
  POLICY_PAGES,
  SUPPORTED_PURPOSES,
} from '../data/programContent';
import {
  Button,
  FieldError,
  FieldLabel,
  Input,
  Reveal,
  SafeImage,
  SectionHeader,
  Select,
  Textarea,
} from '../components/ui/Primitives';
import type { z } from 'zod';

function SubpageHero({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  children?: React.ReactNode;
}) {
  return (
    <section className="relative bg-[#0B2B1E] text-[#FAF7F1] overflow-hidden border-b border-[#1A4D38]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-0 w-[380px] h-[380px] rounded-full bg-[#B08A42]/10 blur-3xl"
      />
      <div className="relative max-w-[1220px] mx-auto px-5 md:px-8 py-14 md:py-18">
        <div className="max-w-3xl cm-hero-rise">
          <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#D9BF84] mb-3">
            {eyebrow}
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl md:text-[2.85rem] font-medium text-[#FAF7F1] tracking-tight leading-[1.1]">
            {title}
          </h1>
          {description && (
            <p className="mt-4 text-base md:text-[17px] text-[#CFE0D5] leading-relaxed max-w-2xl">
              {description}
            </p>
          )}
          {children && <div className="mt-7">{children}</div>}
        </div>
      </div>
    </section>
  );
}

/* 1. ABOUT US */
export function AboutPage() {
  const { navigate } = useApp();
  return (
    <div>
      <SubpageHero
        eyebrow="About Civic Meridian"
        title="Built on direct stewardship, dignity, and practical financial trust."
        description="Civic Meridian Grant Foundation exists to deliver meaningful, non-repayable financial assistance directly to individuals navigating pivotal challenges or pursuing stability."
      />

      <div className="max-w-[1220px] mx-auto px-5 md:px-8 py-16 md:py-22 space-y-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <Reveal className="lg:col-span-6 space-y-5">
            <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#916E2F]">Our Mission</p>
            <h2 className="font-serif text-2xl md:text-3xl font-medium text-[#191714] leading-snug">
              One focused national program—without debt, middlemen, or public fundraising pressure.
            </h2>
            <p className="text-base text-[#5A5349] leading-relaxed">
              Too often, individuals facing an acute disruption or working hard toward a long-term
              milestone encounter fragmented directories, confusing rules, or high-interest debt disguised
              as assistance. We intentionally operate one focused grant program—providing between $10,000
              and $50,000—with clear standards, respectful communication, and transparent timelines.
            </p>
            <p className="text-base text-[#5A5349] leading-relaxed">
              Every approved dollar moves directly from our foundation reserve to the recipient via ACH
              bank transfer or tracked USPS Priority check delivery.
            </p>
          </Reveal>
          <Reveal delayMs={80} className="lg:col-span-6">
            <div className="rounded-md border border-[#DDD5C7] overflow-hidden bg-[#F1ECE1] aspect-[16/10] shadow-[0_18px_45px_-28px_rgba(11,43,30,0.2)]">
              <SafeImage
                src={EDITORIAL_IMAGES.civicHall}
                alt="Sunlit civic foundation atrium with warm pale limestone colonnades and emerald courtyard trees"
                fallbackTitle="Civic Meridian Foundation Atrium"
                className="w-full h-full object-cover"
              />
            </div>
          </Reveal>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 border-y border-[#DDD5C7] py-14">
          <Reveal>
            <p className="font-mono text-xs text-[#916E2F] mb-2">01. Direct Giving</p>
            <h3 className="font-serif text-2xl font-medium text-[#191714] mb-2.5">Zero Middlemen</h3>
            <p className="text-sm text-[#5A5349] leading-relaxed">
              Approved awards move directly from our foundation reserve to recipients via ACH bank
              transfer or tracked physical check delivery.
            </p>
          </Reveal>
          <Reveal delayMs={60}>
            <p className="font-mono text-xs text-[#916E2F] mb-2">02. Clear Process</p>
            <h3 className="font-serif text-2xl font-medium text-[#191714] mb-2.5">Accountable Review</h3>
            <p className="text-sm text-[#5A5349] leading-relaxed">
              Every submitted file receives a structured evaluation targeting a decision or clear
              verification update within 24 hours.
            </p>
          </Reveal>
          <Reveal delayMs={120}>
            <p className="font-mono text-xs text-[#916E2F] mb-2">03. Dignity First</p>
            <h3 className="font-serif text-2xl font-medium text-[#191714] mb-2.5">Respect for Privacy</h3>
            <p className="text-sm text-[#5A5349] leading-relaxed">
              Applicants never have to share personal stories publicly or compete in popularity polls.
              All disclosures remain confidential under strict access controls.
            </p>
          </Reveal>
        </div>

        <div className="bg-[#FFFFFF] border border-[#DDD5C7] rounded-md p-8 md:p-10 flex flex-wrap items-center justify-between gap-6">
          <div className="max-w-xl">
            <h3 className="font-serif text-2xl font-medium text-[#191714]">
              Have a question before starting?
            </h3>
            <p className="text-sm text-[#5A5349] mt-1.5">
              Explore our guidelines or speak directly with our applicant support team.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" onClick={() => navigate('/contact')}>Contact Support</Button>
            <Button onClick={() => navigate('/apply')}>Start Application</Button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* 2. GRANT PROGRAM */
export function ProgramPage() {
  const { navigate, snapshot, startApplicationWithPreset } = useApp();
  const minAmt = snapshot?.settings.min_grant_amount || 10000;
  const maxAmt = snapshot?.settings.max_grant_amount || 50000;
  const annualPool = snapshot?.settings.annual_funding_pool || 5000000;

  return (
    <div>
      <SubpageHero
        eyebrow="The Flagship Program"
        title={`National Direct Cash Grant (${formatCurrency(minAmt)}–${formatCurrency(maxAmt)})`}
        description="One straightforward application process providing direct hardship recovery and life advancement funding to individuals throughout the United States."
      >
        <div className="flex flex-wrap gap-3">
          <Button variant="gold" size="lg" onClick={() => navigate('/apply')}>
            Begin Application
            <ArrowRight className="w-4 h-4" />
          </Button>
          <Button variant="outlineLight" size="lg" onClick={() => navigate('/eligibility')}>
            Check Eligibility
          </Button>
        </div>
      </SubpageHero>

      <div className="max-w-[1220px] mx-auto px-5 md:px-8 py-16 md:py-22 space-y-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-white border border-[#DDD5C7] rounded-md divide-y sm:divide-y-0 sm:divide-x divide-[#DDD5C7]">
          <div className="p-6">
            <p className="text-xs text-[#5A5349]">Grant Range</p>
            <p className="font-mono text-xl font-medium text-[#0B2B1E] mt-1.5 tabular-nums">
              {formatCurrency(minAmt)}–{formatCurrency(maxAmt)}
            </p>
          </div>
          <div className="p-6">
            <p className="text-xs text-[#5A5349]">Annual Reserve Pool</p>
            <p className="font-mono text-xl font-medium text-[#0B2B1E] mt-1.5 tabular-nums">
              {formatCurrency(annualPool)}
            </p>
          </div>
          <div className="p-6">
            <p className="text-xs text-[#5A5349]">Coverage Area</p>
            <p className="font-serif text-xl font-medium text-[#191714] mt-1.5">All 50 States &amp; D.C.</p>
          </div>
          <div className="p-6">
            <p className="text-xs text-[#5A5349]">Payment Methods</p>
            <p className="font-serif text-xl font-medium text-[#191714] mt-1.5">ACH or Tracked Check</p>
          </div>
        </div>

        <div>
          <SectionHeader
            eyebrow="Eligible Uses"
            title="Supported funding purposes."
            description="Select any category below to begin your application pre-configured for that pathway."
            className="mb-8"
          />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 border-t border-[#DDD5C7]">
            {SUPPORTED_PURPOSES.map((p) => (
              <button
                key={p.index}
                type="button"
                onClick={() => startApplicationWithPreset(25000, p.title)}
                className="group text-left py-6 border-b border-[#DDD5C7] hover:bg-[#F5F0E6]/70 px-3 -mx-3 rounded-sm transition-colors cursor-pointer"
              >
                <p className="font-mono text-xs text-[#916E2F] mb-1 tabular-nums">{p.index}</p>
                <h4 className="font-serif text-xl font-medium text-[#191714] group-hover:text-[#0B2B1E]">
                  {p.title}
                </h4>
                <p className="text-sm text-[#5A5349] mt-1.5 leading-relaxed">{p.description}</p>
                <p className="text-xs text-[#12402C] mt-2">{p.exampleUses}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="bg-[#0B2B1E] text-[#FAF7F1] rounded-md p-8 md:p-11 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-xl">
            <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#D9BF84] mb-2">
              Direct Non-Repayable Grant
            </p>
            <h3 className="font-serif text-2xl md:text-3xl font-medium">No repayment. No credit check.</h3>
            <p className="text-sm md:text-base text-[#CFE0D5] mt-2 leading-relaxed">
              Funds are disbursed directly to approved individuals once award acceptance and payment
              verification are completed inside the Applicant Portal.
            </p>
          </div>
          <Button variant="gold" size="lg" onClick={() => navigate('/apply')}>
            Begin Application
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

/* 3. ELIGIBILITY */
export function EligibilityPage() {
  const { navigate } = useApp();
  const [age18, setAge18] = useState(true);
  const [usResident, setUsResident] = useState(true);
  const [validPurpose, setValidPurpose] = useState(true);
  const [withinRange, setWithinRange] = useState(true);

  const likelyEligible = age18 && usResident && validPurpose && withinRange;

  return (
    <div>
      <SubpageHero
        eyebrow="Eligibility"
        title="Who the Civic Meridian program serves."
        description="Our requirements are designed to stay clear, fair, and accessible to individuals from all employment and household backgrounds."
      />

      <div className="max-w-[1220px] mx-auto px-5 md:px-8 py-16 md:py-22">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-7 space-y-6">
            <h2 className="font-serif text-2xl md:text-3xl font-medium text-[#191714]">Core Requirements</h2>
            <ul className="divide-y divide-[#DDD5C7] border-t border-b border-[#DDD5C7]">
              {[
                {
                  title: 'Age & Legal Identity',
                  desc: 'Must be at least 18 years old and provide accurate legal name and contact information.',
                },
                {
                  title: 'United States Residency',
                  desc: 'Currently reside in any of the 50 U.S. states or the District of Columbia.',
                },
                {
                  title: 'Hardship or Life Advancement Purpose',
                  desc: 'Request funds to resolve a genuine financial challenge or achieve a concrete personal, household, education, or small-business milestone.',
                },
                {
                  title: 'Appropriate Funding Request',
                  desc: 'Request between $10,000 and $50,000 supported by a clear explanation and realistic cost breakdown.',
                },
                {
                  title: 'Good-Faith Verification',
                  desc: 'Be willing to respond to reviewer follow-up questions or provide supporting documents if requested.',
                },
              ].map((req) => (
                <li key={req.title} className="py-5 flex items-start gap-3.5">
                  <CheckCircle2 className="w-5 h-5 text-[#12402C] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-[#191714] text-base">{req.title}</p>
                    <p className="text-sm text-[#5A5349] mt-1 leading-relaxed">{req.desc}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Interactive Eligibility Self-Check */}
          <div className="lg:col-span-5">
            <div className="bg-[#FFFFFF] border border-[#DDD5C7] rounded-md p-7 md:p-8 space-y-6 sticky top-24 shadow-[0_14px_38px_-24px_rgba(11,43,30,0.18)]">
              <div>
                <p className="text-xs font-medium tracking-[0.12em] uppercase text-[#916E2F] mb-1">
                  Quick Self-Check
                </p>
                <h3 className="font-serif text-2xl font-medium text-[#191714]">
                  Check your preliminary eligibility
                </h3>
              </div>

              <div className="space-y-3 text-sm">
                {[
                  { label: 'I am 18 years of age or older.', checked: age18, toggle: () => setAge18(!age18) },
                  { label: 'I currently reside in the United States or D.C.', checked: usResident, toggle: () => setUsResident(!usResident) },
                  { label: 'My request addresses hardship recovery or life advancement.', checked: validPurpose, toggle: () => setValidPurpose(!validPurpose) },
                  { label: 'My requested amount is between $10,000 and $50,000.', checked: withinRange, toggle: () => setWithinRange(!withinRange) },
                ].map((item) => (
                  <label
                    key={item.label}
                    className="flex items-start gap-3 p-3 rounded-sm border border-[#DDD5C7] hover:border-[#B08A42] transition-colors cursor-pointer text-[#191714]"
                  >
                    <input
                      type="checkbox"
                      checked={item.checked}
                      onChange={item.toggle}
                      className="mt-0.5 w-4 h-4 accent-[#12402C]"
                    />
                    <span>{item.label}</span>
                  </label>
                ))}
              </div>

              <div
                className={`p-4 rounded-sm border text-sm leading-relaxed ${
                  likelyEligible
                    ? 'bg-[#E9F0EC] border-[#B7CEC0] text-[#0B2B1E]'
                    : 'bg-[#FBF0EC] border-[#E5C5B8] text-[#7D2626]'
                }`}
              >
                {likelyEligible ? (
                  <p>
                    <strong>You appear eligible to apply.</strong> Gather any helpful quotes or statements
                    and begin your application whenever ready.
                  </p>
                ) : (
                  <p>
                    One or more core criteria are unchecked. Please review our{' '}
                    <button
                      type="button"
                      onClick={() => navigate('/guidelines')}
                      className="underline font-medium cursor-pointer"
                    >
                      Program Guidelines
                    </button>{' '}
                    or contact support for clarification.
                  </p>
                )}
              </div>

              <Button className="w-full" size="lg" onClick={() => navigate('/apply')} disabled={!likelyEligible}>
                Proceed to Application
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* 4. HOW IT WORKS */
export function HowItWorksPage() {
  const { navigate } = useApp();
  return (
    <div>
      <SubpageHero
        eyebrow="Applicant Journey"
        title="How the grant process works."
        description="Every step from exploration through final payment completion is clear, documented, and accessible from mobile or desktop."
      />

      <div className="max-w-[1000px] mx-auto px-5 md:px-8 py-16 md:py-22 space-y-14">
        <div className="border-t border-[#DDD5C7]">
          {APPLICANT_JOURNEY_STEPS.map((item, idx) => (
            <Reveal key={item.step} delayMs={Math.min(idx * 40, 220)}>
              <div className="py-8 border-b border-[#DDD5C7] grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8">
                <div className="md:col-span-2 font-mono text-base font-medium text-[#916E2F] tabular-nums pt-1">
                  Step {item.step}
                </div>
                <div className="md:col-span-10 space-y-2">
                  <h3 className="font-serif text-2xl font-medium text-[#191714]">{item.title}</h3>
                  <p className="text-base text-[#5A5349] leading-relaxed">{item.summary}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <Button size="lg" onClick={() => navigate('/apply')}>
            Start Application
            <ArrowRight className="w-4 h-4" />
          </Button>
          <Button size="lg" variant="outline" onClick={() => navigate('/application-info')}>
            View Document Preparation Guide
          </Button>
        </div>
      </div>
    </div>
  );
}

/* 5. FAQ */
export function FaqPage() {
  const { navigate } = useApp();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('All');
  const categories = ['All', 'Program Basics', 'Eligibility', 'Application & Review', 'Payments & Awards'];

  const filtered = FAQ_ITEMS.filter((item) => {
    const matchesCat = category === 'All' || item.category === category;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q || item.question.toLowerCase().includes(q) || item.answer.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  return (
    <div>
      <SubpageHero
        eyebrow="Frequently Asked Questions"
        title="Answers to common applicant questions."
        description="Coverage of requirements, grant amounts, eligible purposes, 24-hour review timelines, payment methods, tracking, and reapplication."
      />

      <div className="max-w-[960px] mx-auto px-5 md:px-8 py-14 md:py-20 space-y-10">
        <div className="space-y-4">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-[#8A8073] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Search questions..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
              aria-label="Search frequently asked questions"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EFE9DC] rounded-sm border border-[#DDD5C7] w-fit">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3.5 py-2 text-xs font-medium rounded-sm whitespace-nowrap transition-colors cursor-pointer ${
                  category === cat
                    ? 'bg-[#FFFFFF] text-[#0B2B1E] shadow-xs'
                    : 'text-[#5A5349] hover:text-[#191714]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="border border-[#DDD5C7] rounded-md bg-white p-10 text-center space-y-3">
            <p className="text-base font-serif text-[#191714]">No matching questions found.</p>
            <p className="text-sm text-[#5A5349]">Try another search term or reach out directly to applicant support.</p>
            <Button variant="outline" size="sm" onClick={() => { setSearch(''); setCategory('All'); }}>
              Clear Filters
            </Button>
          </div>
        ) : (
          <Accordion.Root type="multiple" className="border-t border-[#DDD5C7]">
            {filtered.map((faq) => (
              <Accordion.Item key={faq.id} value={faq.id} className="border-b border-[#DDD5C7]">
                <Accordion.Header>
                  <Accordion.Trigger className="group w-full py-5 flex items-center justify-between gap-4 text-left font-serif text-lg font-medium text-[#191714] hover:text-[#12402C] cursor-pointer">
                    <div>
                      <span className="block font-sans text-[11px] font-medium text-[#916E2F] mb-1">
                        {faq.category}
                      </span>
                      <span>{faq.question}</span>
                    </div>
                    <ChevronDown className="w-5 h-5 text-[#916E2F] shrink-0 transition-transform duration-200 group-data-[state=open]:rotate-180" />
                  </Accordion.Trigger>
                </Accordion.Header>
                <Accordion.Content className="cm-accordion-content overflow-hidden">
                  <p className="pb-5 pr-8 text-sm md:text-[15px] text-[#5A5349] leading-relaxed">{faq.answer}</p>
                </Accordion.Content>
              </Accordion.Item>
            ))}
          </Accordion.Root>
        )}

        <div className="pt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#DDD5C7]">
          <p className="text-sm text-[#5A5349]">Still have a question about your specific situation?</p>
          <Button variant="outline" onClick={() => navigate('/contact')}>Contact Us</Button>
        </div>
      </div>
    </div>
  );
}

/* 6. CONTACT US */
type ContactFormData = z.infer<typeof contactFormSchema>;

export function ContactPage() {
  const { refreshSnapshot, snapshot } = useApp();
  const [submitted, setSubmitted] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormData>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: { topic: 'Application Question' },
  });

  const onSubmit = async (data: ContactFormData) => {
    try {
      await grantApi.submitContact(data);
      setSubmitted(true);
      reset();
      await refreshSnapshot();
      toast.success('Your inquiry has been received by Applicant Support.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to send message.');
    }
  };

  return (
    <div>
      <SubpageHero
        eyebrow="Contact & Support"
        title="Speak with our applicant support team."
        description="Reach out for help preparing your submission, confirming document formats, checking a reference number, or accessibility assistance."
      />

      <div className="max-w-[1140px] mx-auto px-5 md:px-8 py-14 md:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5 space-y-6">
            <h2 className="font-serif text-2xl font-medium text-[#191714]">Direct Support Channels</h2>
            <div className="space-y-5 pt-4 border-t border-[#DDD5C7] text-sm">
              <div className="flex items-start gap-3.5">
                <Mail className="w-4 h-4 text-[#12402C] mt-1 shrink-0" />
                <div>
                  <p className="font-medium text-[#191714]">Email Support</p>
                  <p className="text-[#5A5349]">{snapshot?.settings.support_email || 'grants@civicmeridian.org'}</p>
                </div>
              </div>
              <div className="flex items-start gap-3.5">
                <Phone className="w-4 h-4 text-[#12402C] mt-1 shrink-0" />
                <div>
                  <p className="font-medium text-[#191714]">Toll-Free Applicant Line</p>
                  <p className="text-[#5A5349] tabular-nums">{snapshot?.settings.support_phone || '(800) 555-0194'}</p>
                  <p className="text-xs text-[#5A5349] mt-0.5">{snapshot?.settings.support_hours || 'Monday–Friday, 8:00 AM – 6:00 PM ET'}</p>
                </div>
              </div>
              <div className="flex items-start gap-3.5">
                <MapPin className="w-4 h-4 text-[#12402C] mt-1 shrink-0" />
                <div>
                  <p className="font-medium text-[#191714]">Foundation Mailing Address</p>
                  <p className="text-[#5A5349]">{snapshot?.settings.mailing_address || '1420 Meridian Plaza, Suite 400, Washington, DC 20005'}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#DDD5C7] rounded-md p-7 md:p-9 shadow-[0_14px_38px_-24px_rgba(11,43,30,0.16)]">
            {submitted ? (
              <div className="py-10 text-center space-y-4">
                <CheckCircle2 className="w-10 h-10 text-[#12402C] mx-auto" />
                <h3 className="font-serif text-2xl font-medium text-[#191714]">Thank you for reaching out.</h3>
                <p className="text-sm text-[#5A5349] max-w-md mx-auto leading-relaxed">
                  Our applicant support desk has logged your inquiry and typically replies within one
                  business day.
                </p>
                <Button variant="outline" onClick={() => setSubmitted(false)}>Send Another Message</Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <FieldLabel htmlFor="full_name" required>Full Name</FieldLabel>
                    <Input id="full_name" {...register('full_name')} placeholder="Jordan Taylor" />
                    <FieldError message={errors.full_name?.message} />
                  </div>
                  <div>
                    <FieldLabel htmlFor="email" required>Email Address</FieldLabel>
                    <Input id="email" type="email" {...register('email')} placeholder="you@example.com" />
                    <FieldError message={errors.email?.message} />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <FieldLabel htmlFor="phone">Phone Number</FieldLabel>
                    <Input id="phone" {...register('phone')} placeholder="(555) 123-4567" />
                  </div>
                  <div>
                    <FieldLabel htmlFor="topic" required>Inquiry Topic</FieldLabel>
                    <Select id="topic" {...register('topic')}>
                      <option value="Application Question">Application Question</option>
                      <option value="Eligibility Question">Eligibility Question</option>
                      <option value="Status / Reference Inquiry">Status / Reference Inquiry</option>
                      <option value="Award & Payment Support">Award &amp; Payment Support</option>
                      <option value="Accessibility Assistance">Accessibility Assistance</option>
                      <option value="General Inquiry">General Inquiry</option>
                    </Select>
                  </div>
                </div>

                <div>
                  <FieldLabel htmlFor="reference_number" hint="Optional — helps our team locate your record faster.">
                    Application Reference Number
                  </FieldLabel>
                  <Input id="reference_number" {...register('reference_number')} placeholder="CMGF-2026-10482" className="font-mono" />
                </div>

                <div>
                  <FieldLabel htmlFor="message" required>How can we help?</FieldLabel>
                  <Textarea id="message" rows={5} {...register('message')} placeholder="Share your question or request..." />
                  <FieldError message={errors.message?.message} />
                </div>

                <Button type="submit" size="lg" disabled={isSubmitting} className="w-full sm:w-auto">
                  {isSubmitting ? 'Sending...' : 'Send Message'}
                </Button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* 7. INSTITUTIONAL POLICY & LEGAL PAGES */
export function PolicyPage({ slug }: { slug: string }) {
  const { navigate } = useApp();
  const page = POLICY_PAGES[slug] || POLICY_PAGES.guidelines;
  const siblingSlugs = Object.keys(POLICY_PAGES);

  return (
    <div>
      <SubpageHero
        eyebrow={page.eyebrow}
        title={page.title}
        description={page.summary}
      />

      <div className="max-w-[1140px] mx-auto px-5 md:px-8 py-14 md:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <aside className="lg:col-span-3 order-2 lg:order-1">
            <p className="text-xs font-medium tracking-[0.12em] uppercase text-[#916E2F] mb-3">
              Reference &amp; Policies
            </p>
            <nav className="flex flex-col border-t border-[#DDD5C7]" aria-label="Policy navigation">
              {siblingSlugs.map((key) => {
                const p = POLICY_PAGES[key];
                const active = key === page.slug;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => navigate(`/${key}`)}
                    className={`text-left py-3 text-sm border-b border-[#DDD5C7] transition-colors cursor-pointer ${
                      active ? 'font-semibold text-[#0B2B1E]' : 'text-[#5A5349] hover:text-[#191714]'
                    }`}
                  >
                    {p.title}
                  </button>
                );
              })}
            </nav>
          </aside>

          <article className="lg:col-span-9 order-1 lg:order-2 max-w-[68ch] space-y-8">
            <p className="text-xs font-mono text-[#5A5349] pb-4 border-b border-[#DDD5C7]">
              Last updated: {page.updatedAt}
            </p>

            {page.sections.map((section) => (
              <section key={section.heading} className="space-y-3">
                <h2 className="font-serif text-2xl font-medium text-[#191714]">{section.heading}</h2>
                {section.body.map((paragraph, idx) => (
                  <p key={idx} className="text-base text-[#5A5349] leading-[1.75]">
                    {paragraph}
                  </p>
                ))}
              </section>
            ))}

            <div className="pt-8 border-t border-[#DDD5C7] flex flex-wrap gap-3">
              <Button onClick={() => navigate('/apply')}>Apply Now</Button>
              <Button variant="outline" onClick={() => navigate('/contact')}>Contact Support</Button>
            </div>
          </article>
        </div>
      </div>
    </div>
  );
}
