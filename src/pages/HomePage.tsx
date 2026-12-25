import { useState } from 'react';
import * as Accordion from '@radix-ui/react-accordion';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Landmark,
  Minus,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { EDITORIAL_IMAGES, formatCurrency } from '../lib/utils';
import { APPLICANT_JOURNEY_STEPS, FAQ_ITEMS, SUPPORTED_PURPOSES } from '../data/programContent';
import type { FundingCategory } from '../types/grant';
import { Button, Reveal, SafeImage, SectionHeader } from '../components/ui/Primitives';
import { GrantExplorerSection } from '../components/home/GrantExplorerSection';

interface ScenarioSpotlight {
  id: string;
  amount: number;
  category: FundingCategory;
  kicker: string;
  title: string;
  summary: string;
  allocation: string;
  image?: string;
  imageAlt?: string;
}

const SCENARIO_SPOTLIGHTS: ScenarioSpotlight[] = [
  {
    id: 'housing-reset',
    amount: 28500,
    category: 'Housing Stability & Expenses',
    kicker: 'Example Scenario · Housing Stability',
    title: 'Preventing eviction and restoring calm for a two-parent household',
    summary:
      'Clears four months of overdue rent following an unpaid medical leave, restores electric and heating accounts, and stabilizes upcoming lease payments.',
    allocation: '$16,000 arrears · $6,500 utilities & repairs · $6,000 reserve',
    image: EDITORIAL_IMAGES.housingStability,
    imageAlt: 'Sunlit oak dining table with solid brass house keys in warm morning light',
  },
  {
    id: 'small-business-growth',
    amount: 45000,
    category: 'Small Business Launch or Expansion',
    kicker: 'Example Scenario · Small Business',
    title: 'Expanding an independent neighborhood bakery with zero debt',
    summary:
      'Finances commercial convection ovens, display cabinetry, permits, and opening inventory so the business doubles weekly output immediately.',
    allocation: '$24,000 equipment · $13,000 inventory · $8,000 licensing bridge',
    image: EDITORIAL_IMAGES.smallBusiness,
    imageAlt: 'Independent cafe and bakery owner arranging goods inside a sunlit storefront',
  },
  {
    id: 'career-advancement',
    amount: 18000,
    category: 'Education, Training & Career',
    kicker: 'Example Scenario · Career Advancement',
    title: 'Finishing a nursing certification while covering family childcare',
    summary:
      'Resolves remaining accredited program tuition, clinical licensing exams, and four months of weekday childcare during required hospital rotations.',
    allocation: '$10,500 tuition · $3,500 exams & gear · $4,000 childcare bridge',
    image: EDITORIAL_IMAGES.educationCareer,
    imageAlt: 'Adult student studying beneath a deep emerald banker lamp in a sunlit library',
  },
];

const URGENT_INDICES = new Set(['01', '02', '03', '06', '07', '08']);

export function HomePage() {
  const { navigate, snapshot, startApplicationWithPreset } = useApp();
  const [pathwayFilter, setPathwayFilter] = useState<'all' | 'recovery' | 'advancement'>('all');

  const previewFaqs = FAQ_ITEMS.slice(0, 6);
  const annualPool = snapshot?.settings.annual_funding_pool || 5000000;
  const minAmt = snapshot?.settings.min_grant_amount || 10000;
  const maxAmt = snapshot?.settings.max_grant_amount || 50000;
  const intakeOpen = snapshot?.settings.intake_open ?? true;
  const slaHours = snapshot?.settings.review_sla_hours || 24;

  const filteredPathways = SUPPORTED_PURPOSES.filter((item) => {
    if (pathwayFilter === 'recovery') return URGENT_INDICES.has(item.index);
    if (pathwayFilter === 'advancement') return !URGENT_INDICES.has(item.index);
    return true;
  });

  const scrollToExplorer = () => {
    const el = document.getElementById('grant-explorer');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div>
      {/* 1. Commanding Deep-Emerald Luxury Hero */}
      <section className="relative bg-[#0B2B1E] text-[#FAF7F1] overflow-hidden">
        {/* Subtle warm golden ambient illumination */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 -right-24 w-[520px] h-[520px] rounded-full bg-[#B08A42]/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#D9BF84]/40 to-transparent"
        />

        <div className="relative max-w-[1220px] mx-auto px-5 md:px-8 pt-12 pb-16 md:pt-16 md:pb-22">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center cm-hero-rise">
              <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#D9BF84] mb-4">
                National Direct Cash Grant · United States
              </p>

              {/* Unmistakable Award Figure Lead */}
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 mb-3">
                <span className="font-mono text-3xl sm:text-4xl lg:text-[2.6rem] font-medium tracking-tight text-[#D9BF84] tabular-nums">
                  {formatCurrency(minAmt)}–{formatCurrency(maxAmt)}
                </span>
                <span className="text-sm text-[#BBD0C2]">direct awards</span>
              </div>

              <h1 className="font-serif text-[2.45rem] sm:text-5xl lg:text-[3.65rem] font-medium text-[#FAF7F1] leading-[1.06] tracking-tight">
                Financial Support for Your Next Chapter.
              </h1>

              <p className="mt-6 text-base md:text-[17px] text-[#CFE0D5] leading-relaxed max-w-xl">
                Access direct, non-repayable cash assistance designed to help individuals across
                America overcome financial hardship, invest in important goals, and move forward
                with lasting stability.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Button variant="gold" size="lg" onClick={() => navigate('/apply')}>
                  Start Your Application
                  <ArrowRight className="w-4 h-4" />
                </Button>
                <Button variant="outlineLight" size="lg" onClick={scrollToExplorer}>
                  Explore Grant Amounts
                </Button>
              </div>

              <div className="mt-9 pt-6 border-t border-[#FAF7F1]/14 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#C7D9CE] tabular-nums">
                <span>No repayment required</span>
                <span aria-hidden="true" className="text-[#D9BF84]/60">·</span>
                <span>Zero application fee</span>
                <span aria-hidden="true" className="text-[#D9BF84]/60">·</span>
                <span>All 50 U.S. states &amp; D.C.</span>
                <span aria-hidden="true" className="text-[#D9BF84]/60">·</span>
                <span>{slaHours}-hour review target</span>
              </div>
            </div>

            <div className="lg:col-span-6 flex flex-col cm-hero-rise-delay-1">
              <div className="flex-1 min-h-[290px] lg:min-h-[450px] rounded-sm overflow-hidden border border-[#D9BF84]/30 bg-[#103A29] shadow-[0_24px_60px_-20px_rgba(0,0,0,0.45)]">
                <SafeImage
                  src={EDITORIAL_IMAGES.heroHome}
                  alt="Sunlit American craftsman living space with deep emerald built-in cabinetry and morning garden light"
                  fallbackTitle="Civic Meridian Grant Foundation"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="mt-3 flex items-center justify-between gap-4 text-xs text-[#BBD0C2]">
                <p className="font-serif italic">
                  Direct funding delivered via ACH bank transfer or tracked USPS Priority check.
                </p>
                <span className="font-mono text-[#D9BF84] whitespace-nowrap shrink-0 tabular-nums">
                  {intakeOpen ? 'Intake Open' : 'Intake Paused'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Annual Funding Pool & Transparency Ribbon */}
      <section className="bg-[#FFFFFF] border-b border-[#DDD5C7]">
        <div className="max-w-[1220px] mx-auto px-5 md:px-8 py-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-5 space-y-2">
              <div className="flex items-baseline justify-between gap-4">
                <p className="text-xs font-medium tracking-[0.12em] uppercase text-[#916E2F]">
                  Annual Grant Reserve Pool
                </p>
                <p className="font-mono text-sm font-medium text-[#0B2B1E] tabular-nums">
                  {formatCurrency(annualPool)}
                </p>
              </div>
              <div className="h-2 w-full rounded-full bg-[#EFE9DC] overflow-hidden" aria-hidden="true">
                <div className="h-full w-full bg-gradient-to-r from-[#0B2B1E] via-[#12402C] to-[#B08A42]" />
              </div>
              <p className="text-xs text-[#5A5349] tabular-nums">
                Dedicated national reserve · Individual awards {formatCurrency(minAmt)}–{formatCurrency(maxAmt)}
              </p>
            </div>

            <div className="lg:col-span-5 grid grid-cols-3 gap-4 lg:pl-6 lg:border-l border-[#DDD5C7]">
              <div>
                <p className="font-mono text-base md:text-lg font-medium text-[#0B2B1E] tabular-nums">
                  50 + D.C.
                </p>
                <p className="text-[11px] md:text-xs text-[#5A5349] mt-0.5">Nationwide U.S.</p>
              </div>
              <div>
                <p className="font-mono text-base md:text-lg font-medium text-[#0B2B1E] tabular-nums">
                  {slaHours} hrs
                </p>
                <p className="text-[11px] md:text-xs text-[#5A5349] mt-0.5">Target review</p>
              </div>
              <div>
                <p className="font-mono text-base md:text-lg font-medium text-[#0B2B1E] tabular-nums">
                  $0
                </p>
                <p className="text-[11px] md:text-xs text-[#5A5349] mt-0.5">Repayment / fee</p>
              </div>
            </div>

            <div className="lg:col-span-2 flex lg:justify-end items-center gap-5 text-xs md:text-sm shrink-0">
              <button
                type="button"
                onClick={() => navigate('/portal')}
                className="font-medium text-[#12402C] hover:text-[#0B2B1E] hover:underline whitespace-nowrap cursor-pointer"
              >
                Applicant Portal
              </button>
              <button
                type="button"
                onClick={() => navigate('/admin')}
                className="text-[#5A5349] hover:text-[#191714] hover:underline whitespace-nowrap cursor-pointer"
              >
                Admin
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Interactive Grant Explorer & Impact Calculator */}
      <GrantExplorerSection />

      {/* 4. Visual Showcase — Real $15k–$50k Funding Scenarios */}
      <section className="bg-[#FFFFFF] border-y border-[#DDD5C7] py-20 md:py-28">
        <div className="max-w-[1220px] mx-auto px-5 md:px-8">
          <Reveal>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
              <SectionHeader
                eyebrow="Funding in Practice"
                title="How meaningful direct awards create lasting turning points."
                description="Explore illustrative funding blueprints showing how individuals apply between $10,000 and $50,000 toward urgent stability or long-term advancement."
              />
              <Button variant="outline" onClick={() => navigate('/program')} className="self-start md:self-auto">
                Program Guidelines
              </Button>
            </div>
          </Reveal>

          {/* Asymmetric Lead Feature + 2 Secondary + Full-Width $50k Blueprint */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Lead Scenario Card (7 cols) */}
            <Reveal className="lg:col-span-7 flex flex-col">
              <article className="group flex flex-col h-full bg-[#FAF7F1] border border-[#DDD5C7] rounded-md overflow-hidden transition-shadow duration-200 hover:shadow-[0_18px_40px_-24px_rgba(11,43,30,0.22)]">
                <div className="aspect-[16/10] overflow-hidden bg-[#F1ECE1]">
                  <SafeImage
                    src={SCENARIO_SPOTLIGHTS[0].image!}
                    alt={SCENARIO_SPOTLIGHTS[0].imageAlt!}
                    fallbackTitle="Housing Stability Scenario"
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-6 md:p-8 flex-1 flex flex-col justify-between gap-6">
                  <div>
                    <div className="flex flex-wrap items-baseline justify-between gap-3 mb-3">
                      <p className="text-xs font-medium text-[#916E2F]">
                        {SCENARIO_SPOTLIGHTS[0].kicker}
                      </p>
                      <p className="font-mono text-2xl font-medium text-[#0B2B1E] tabular-nums">
                        {formatCurrency(SCENARIO_SPOTLIGHTS[0].amount)}
                      </p>
                    </div>
                    <h3 className="font-serif text-2xl md:text-[1.85rem] font-medium text-[#191714] leading-snug">
                      {SCENARIO_SPOTLIGHTS[0].title}
                    </h3>
                    <p className="mt-3 text-sm md:text-[15px] text-[#5A5349] leading-relaxed">
                      {SCENARIO_SPOTLIGHTS[0].summary}
                    </p>
                  </div>
                  <div className="pt-5 border-t border-[#DDD5C7] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <p className="text-xs font-mono text-[#5A5349] tabular-nums">
                      {SCENARIO_SPOTLIGHTS[0].allocation}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        startApplicationWithPreset(
                          SCENARIO_SPOTLIGHTS[0].amount,
                          SCENARIO_SPOTLIGHTS[0].category
                        )
                      }
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-[#12402C] hover:text-[#0B2B1E] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Use this blueprint
                      <ArrowUpRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </article>
            </Reveal>

            {/* Right Stack: 2 Secondary Scenarios (5 cols) */}
            <div className="lg:col-span-5 flex flex-col gap-8">
              {SCENARIO_SPOTLIGHTS.slice(1).map((item, idx) => (
                <Reveal key={item.id} delayMs={80 * (idx + 1)} className="flex-1 flex flex-col">
                  <article className="group flex flex-col h-full bg-[#FAF7F1] border border-[#DDD5C7] rounded-md overflow-hidden transition-shadow duration-200 hover:shadow-[0_14px_34px_-22px_rgba(11,43,30,0.2)]">
                    <div className="aspect-[16/9] overflow-hidden bg-[#F1ECE1]">
                      <SafeImage
                        src={item.image!}
                        alt={item.imageAlt!}
                        fallbackTitle={item.title}
                        className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                      />
                    </div>
                    <div className="p-5 md:p-6 flex-1 flex flex-col justify-between gap-4">
                      <div>
                        <div className="flex items-baseline justify-between gap-3 mb-2">
                          <p className="text-[11px] font-medium text-[#916E2F]">{item.kicker}</p>
                          <p className="font-mono text-lg font-medium text-[#0B2B1E] tabular-nums">
                            {formatCurrency(item.amount)}
                          </p>
                        </div>
                        <h3 className="font-serif text-xl font-medium text-[#191714] leading-snug">
                          {item.title}
                        </h3>
                        <p className="mt-2 text-sm text-[#5A5349] leading-relaxed">
                          {item.summary}
                        </p>
                      </div>
                      <div className="pt-3.5 border-t border-[#DDD5C7] flex items-center justify-between gap-3">
                        <span className="text-[11px] font-mono text-[#5A5349] truncate tabular-nums">
                          {item.allocation}
                        </span>
                        <button
                          type="button"
                          onClick={() => startApplicationWithPreset(item.amount, item.category)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#12402C] hover:text-[#0B2B1E] whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Start
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          </div>

          {/* Full-Width $50,000 Combined Household Reset Banner */}
          <Reveal delayMs={100}>
            <div className="mt-8 bg-[#0B2B1E] text-[#FAF7F1] rounded-md border border-[#1E503B] p-7 md:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="max-w-2xl">
                <p className="font-mono text-xs tracking-[0.14em] uppercase text-[#D9BF84] mb-2">
                  Maximum Flagship Award · Up to {formatCurrency(maxAmt)}
                </p>
                <h3 className="font-serif text-2xl md:text-3xl font-medium tracking-tight leading-snug">
                  Need to combine multiple urgent priorities in one unified request?
                </h3>
                <p className="mt-2.5 text-sm md:text-base text-[#CFE0D5] leading-relaxed">
                  Many applicants pair relocation, overdue obligations, reliable transportation, or
                  business equipment inside a single application—up to {formatCurrency(maxAmt)} with
                  zero repayment.
                </p>
              </div>
              <Button
                variant="gold"
                size="lg"
                onClick={() => startApplicationWithPreset(maxAmt, 'Other Meaningful Purpose')}
                className="self-start lg:self-auto"
              >
                Explore {formatCurrency(maxAmt)} Request
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 5. Filterable 10 Supported Pathways Ledger */}
      <section className="max-w-[1220px] mx-auto px-5 md:px-8 py-20 md:py-28">
        <Reveal>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <SectionHeader
              eyebrow="Ten Supported Pathways"
              title="One clear application covers real-world needs."
              description="You never have to hunt through fragmented grant directories. Select your primary purpose and tell us how funds will make a concrete difference."
            />
            <div className="inline-flex p-1 bg-[#EFE9DC] rounded-sm border border-[#DDD5C7] self-start lg:self-auto">
              {[
                { id: 'all', label: 'All (10)' },
                { id: 'recovery', label: 'Urgent Recovery' },
                { id: 'advancement', label: 'Advancement' },
              ].map((tab) => {
                const active = pathwayFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setPathwayFilter(tab.id as typeof pathwayFilter)}
                    className={`px-3.5 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#FFFFFF] text-[#0B2B1E] shadow-xs'
                        : 'text-[#5A5349] hover:text-[#191714]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 border-t border-[#DDD5C7]">
          {filteredPathways.map((item) => (
            <button
              key={item.index}
              type="button"
              onClick={() => startApplicationWithPreset(25000, item.title)}
              className="group text-left py-6 border-b border-[#DDD5C7] flex gap-5 items-start hover:bg-[#F5F0E6]/70 px-3 -mx-3 rounded-sm transition-colors cursor-pointer"
            >
              <span className="font-mono text-xs text-[#916E2F] pt-1 tabular-nums shrink-0">
                {item.index}
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-serif text-lg md:text-xl font-medium text-[#191714] group-hover:text-[#0B2B1E]">
                    {item.title}
                  </h3>
                  <ArrowUpRight className="w-4 h-4 text-[#916E2F] opacity-0 -translate-x-1 transition-all duration-150 group-hover:opacity-100 group-hover:translate-x-0 shrink-0" />
                </div>
                <p className="mt-1.5 text-sm text-[#5A5349] leading-relaxed">{item.description}</p>
                <p className="mt-2 text-xs text-[#12402C]">{item.exampleUses}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 6. Direct Grant Advantage Comparison + Who Can Apply */}
      <section className="bg-[#F1ECE1] border-y border-[#DDD5C7] py-20 md:py-28">
        <div className="max-w-[1220px] mx-auto px-5 md:px-8 space-y-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <Reveal className="lg:col-span-5 space-y-6">
              <SectionHeader
                eyebrow="Who Can Apply"
                title="Built for real people—not paperwork mazes."
              />
              <ul className="space-y-4 pt-1">
                {[
                  'Adults aged 18 or older currently residing anywhere in the United States or D.C.',
                  'Facing documented hardship, urgent bills, or pursuing a concrete advancement milestone.',
                  'Able to share an honest summary of finances and intended use ($10,000–$50,000).',
                  'Open to full-time, part-time, self-employed, student, retired, and caregiver applicants.',
                ].map((line, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm md:text-[15px] text-[#191714]">
                    <CheckCircle2 className="w-5 h-5 text-[#12402C] shrink-0 mt-0.5" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-2">
                <Button variant="outline" onClick={() => navigate('/eligibility')}>
                  Check Your Eligibility
                </Button>
              </div>
            </Reveal>

            <Reveal delayMs={80} className="lg:col-span-7">
              <div className="bg-[#FFFFFF] border border-[#DDD5C7] rounded-md overflow-hidden">
                <div className="px-6 md:px-8 py-5 border-b border-[#DDD5C7]">
                  <p className="text-xs font-medium tracking-[0.12em] uppercase text-[#916E2F]">
                    Why Choose a Direct Grant
                  </p>
                  <h3 className="font-serif text-2xl font-medium text-[#191714] mt-1">
                    Compare how direct cash grants stand apart.
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead>
                      <tr className="border-b border-[#DDD5C7] bg-[#FAF7F1] text-xs font-medium text-[#5A5349]">
                        <th className="py-3.5 px-6">Program Feature</th>
                        <th className="py-3.5 px-4 text-[#0B2B1E] font-semibold">Civic Meridian</th>
                        <th className="py-3.5 px-4">Personal Loans</th>
                        <th className="py-3.5 px-4">Crowdfunding</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#DDD5C7]">
                      {[
                        { feature: 'Repayment Required', ours: 'Never ($0)', loans: 'Principal + Interest', crowd: 'None' },
                        { feature: 'Application / Listing Fees', ours: 'Zero fee', loans: 'Origination fees', crowd: 'Platform fees' },
                        { feature: 'Public Story Sharing', ours: 'Strictly Private', loans: 'Private', crowd: 'Public Campaign' },
                        { feature: 'Target Review Update', ours: `${slaHours} hours`, loans: 'Days + Credit Pull', crowd: 'Uncertain' },
                        { feature: 'Delivery Options', ours: 'ACH or USPS Check', loans: 'Bank Only', crowd: 'Payout Delay' },
                      ].map((row) => (
                        <tr key={row.feature} className="hover:bg-[#FAF7F1]/60 transition-colors">
                          <td className="py-3.5 px-6 font-medium text-[#191714]">{row.feature}</td>
                          <td className="py-3.5 px-4 font-medium text-[#0B2B1E]">
                            <span className="inline-flex items-center gap-1.5">
                              <Check className="w-4 h-4 text-[#12402C] shrink-0" />
                              {row.ours}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-[#5A5349]">
                            <span className="inline-flex items-center gap-1.5">
                              <Minus className="w-3.5 h-3.5 text-[#9E9381] shrink-0" />
                              {row.loans}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-[#5A5349]">{row.crowd}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </Reveal>
          </div>

          {/* Three calm trust promises */}
          <Reveal delayMs={120}>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-10 border-t border-[#DDD5C7]">
              <div className="flex items-start gap-4">
                <Clock className="w-5 h-5 text-[#12402C] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-[#191714]">{slaHours}-Hour Review Target</p>
                  <p className="text-sm text-[#5A5349] mt-1 leading-relaxed">
                    Complete submissions receive a clear decision or verification update quickly.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <ShieldCheck className="w-5 h-5 text-[#12402C] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-[#191714]">Autosaved Mobile Portal</p>
                  <p className="text-sm text-[#5A5349] mt-1 leading-relaxed">
                    Start on your phone, upload files privately, pause anytime, and track every step.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <Landmark className="w-5 h-5 text-[#12402C] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-[#191714]">Direct ACH or Tracked Check</p>
                  <p className="text-sm text-[#5A5349] mt-1 leading-relaxed">
                    Choose direct bank transfer (2–3 business days) or USPS Priority check delivery.
                  </p>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 7. How the Application Works — 7 Clear Steps */}
      <section className="max-w-[1220px] mx-auto px-5 md:px-8 py-20 md:py-28">
        <Reveal>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <SectionHeader
              eyebrow="How It Works"
              title="Seven straightforward steps from first visit to completed payment."
            />
            <Button variant="ghost" onClick={() => navigate('/how-it-works')}>
              Read full process guide
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 border-t border-[#DDD5C7] pt-10">
          {APPLICANT_JOURNEY_STEPS.map((item, idx) => (
            <Reveal key={item.step} delayMs={Math.min(idx * 40, 240)}>
              <div className="h-full space-y-2.5 pr-3">
                <p className="font-mono text-sm font-medium text-[#916E2F] tabular-nums">{item.step}.</p>
                <h3 className="font-serif text-xl font-medium text-[#191714]">{item.title}</h3>
                <p className="text-sm text-[#5A5349] leading-relaxed">{item.summary}</p>
              </div>
            </Reveal>
          ))}
          <Reveal delayMs={220}>
            <div className="h-full bg-[#0B2B1E] text-[#FAF7F1] rounded-md p-6 flex flex-col justify-between">
              <div>
                <p className="font-mono text-xs text-[#D9BF84] mb-2">Ready to Begin?</p>
                <h3 className="font-serif text-xl font-medium">
                  Start your application today.
                </h3>
                <p className="mt-2 text-sm text-[#CFE0D5] leading-relaxed">
                  Most applicants finish all seven sections in 15–20 minutes on mobile or desktop.
                </p>
              </div>
              <Button variant="gold" size="sm" onClick={() => navigate('/apply')} className="mt-6 w-full">
                Apply Now
              </Button>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 8. Frequently Asked Questions Preview */}
      <section className="bg-[#FFFFFF] border-t border-[#DDD5C7] py-20 md:py-28">
        <div className="max-w-[900px] mx-auto px-5 md:px-8">
          <Reveal>
            <SectionHeader
              eyebrow="Frequently Asked Questions"
              title="Clear answers before you apply."
              align="center"
              className="mb-12"
            />
          </Reveal>

          <Accordion.Root type="single" collapsible className="border-t border-[#DDD5C7]">
            {previewFaqs.map((faq) => (
              <Accordion.Item key={faq.id} value={faq.id} className="border-b border-[#DDD5C7]">
                <Accordion.Header>
                  <Accordion.Trigger className="group w-full py-5 flex items-center justify-between gap-4 text-left font-serif text-lg font-medium text-[#191714] hover:text-[#12402C] transition-colors cursor-pointer">
                    <span>{faq.question}</span>
                    <ChevronDown className="w-5 h-5 text-[#916E2F] shrink-0 transition-transform duration-200 group-data-[state=open]:rotate-180" />
                  </Accordion.Trigger>
                </Accordion.Header>
                <Accordion.Content className="cm-accordion-content overflow-hidden">
                  <p className="pb-5 pr-8 text-sm md:text-[15px] text-[#5A5349] leading-relaxed">
                    {faq.answer}
                  </p>
                </Accordion.Content>
              </Accordion.Item>
            ))}
          </Accordion.Root>

          <div className="mt-10 text-center">
            <Button variant="outline" onClick={() => navigate('/faq')}>
              View All Frequently Asked Questions
            </Button>
          </div>
        </div>
      </section>

      {/* 9. Commanding Closing CTA Band */}
      <section className="relative bg-[#0B2B1E] text-[#FAF7F1] py-20 md:py-24 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 right-0 w-[460px] h-[460px] rounded-full bg-[#B08A42]/12 blur-3xl"
        />
        <div className="relative max-w-[1220px] mx-auto px-5 md:px-8 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#D9BF84] mb-3">
              Year-Round Nationwide Intake
            </p>
            <h2 className="font-serif text-3xl md:text-[2.65rem] font-medium tracking-tight leading-[1.12]">
              Take the first step toward stronger financial stability.
            </h2>
            <p className="mt-4 text-base text-[#CFE0D5] leading-relaxed">
              Apply for {formatCurrency(minAmt)}–{formatCurrency(maxAmt)} in direct, non-repayable
              support. Save progress anytime and follow every step inside your private portal.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3.5 shrink-0">
            <Button variant="gold" size="lg" onClick={() => navigate('/apply')}>
              Start Application
              <ArrowRight className="w-4 h-4" />
            </Button>
            <Button variant="outlineLight" size="lg" onClick={() => navigate('/portal')}>
              Applicant Portal
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
