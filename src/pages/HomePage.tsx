import * as Accordion from '@radix-ui/react-accordion';
import { ArrowRight, ChevronDown, Clock, Landmark, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { EDITORIAL_IMAGES } from '../lib/utils';
import { APPLICANT_JOURNEY_STEPS, FAQ_ITEMS, SUPPORTED_PURPOSES } from '../data/programContent';
import { Button, SafeImage, SectionHeader } from '../components/ui/Primitives';

export function HomePage() {
  const { navigate } = useApp();
  const previewFaqs = FAQ_ITEMS.slice(0, 6);

  return (
    <div>
      {/* 1. Split Editorial Hero */}
      <section className="max-w-[1200px] mx-auto px-5 md:px-8 pt-10 pb-12 md:pt-14 md:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center py-2">
            <p className="text-xs font-medium tracking-wider text-[#8C6A2E] mb-4">
              National Direct Cash Grant Program · United States
            </p>
            <h1 className="font-serif text-[2.5rem] sm:text-5xl lg:text-[3.5rem] font-medium text-[#1C1A17] leading-[1.09] tracking-tight">
              Financial Support for Your Next Chapter.
            </h1>
            <p className="mt-6 text-base md:text-lg text-[#5C564D] leading-relaxed max-w-xl">
              “Access direct financial assistance through a grant program designed to help individuals
              overcome financial challenges, pursue important goals and move forward with greater
              financial stability.”
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Button size="lg" onClick={() => navigate('/apply')}>
                Start Your Application
                <ArrowRight className="w-4 h-4" />
              </Button>
              <Button variant="outline" size="lg" onClick={() => navigate('/eligibility')}>
                Check Eligibility
              </Button>
            </div>

            <div className="mt-8 pt-6 border-t border-[#DFD9CE] flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#5C564D] tabular-nums">
              <span>$10,000–$50,000 direct awards</span>
              <span aria-hidden="true">·</span>
              <span>No repayment required</span>
              <span aria-hidden="true">·</span>
              <span>Zero application fee</span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[300px] lg:min-h-[460px] overflow-hidden border border-[#DFD9CE] bg-[#F0ECE3]">
              <SafeImage
                src={EDITORIAL_IMAGES.heroHome}
                alt="Sunlit American craftsman home front porch welcoming morning light"
                fallbackTitle="Civic Meridian Grant Foundation"
                className="w-full h-full object-cover"
              />
            </div>
            <p className="text-xs font-serif italic text-[#5C564D] mt-2">
              Direct financial grants available year-round to eligible residents across all 50 states and D.C.
            </p>
          </div>
        </div>
      </section>

      {/* 2. Operational Utility Ribbon */}
      <section className="border-y border-[#DFD9CE] bg-[#F0ECE3]">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8 py-4 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs md:text-sm">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[#1C1A17] tabular-nums">
            <span className="font-semibold text-[#14452F]">$10,000–$50,000</span>
            <span aria-hidden="true" className="text-[#8B8378]">·</span>
            <span>Nationwide U.S.</span>
            <span aria-hidden="true" className="text-[#8B8378]">·</span>
            <span>Open Year-Round</span>
            <span aria-hidden="true" className="text-[#8B8378]">·</span>
            <span>Bank Transfer or Physical Check</span>
          </div>
          <div className="flex items-center gap-5 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/portal')}
              className="font-medium text-[#14452F] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Applicant Portal
            </button>
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="text-[#5C564D] hover:text-[#1C1A17] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Admin Console
            </button>
          </div>
        </div>
      </section>

      {/* 3. Flagship Grant Overview & 4 Quantitative Facts */}
      <section className="max-w-[1200px] mx-auto px-5 md:px-8 py-16 md:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5">
            <SectionHeader
              eyebrow="One Dedicated Program"
              title="Clear, direct assistance without the complexity of grant directories."
            />
          </div>
          <div className="lg:col-span-7 space-y-5 text-base text-[#5C564D] leading-relaxed">
            <p className="text-[#1C1A17] first-letter:font-serif first-letter:text-5xl first-letter:font-medium first-letter:float-left first-letter:mr-3 first-letter:leading-none first-letter:text-[#14452F]">
              Civic Meridian Grant Foundation operates one flagship funding program designed around real
              household and personal needs. We are not a loan service, crowdfunding site, or third-party
              marketplace—every approved award is paid directly from our foundation to the individual
              applicant via bank transfer or mailed check.
            </p>
            <p>
              Whether you are overcoming an urgent setback such as housing arrears, medical expenses, or
              vehicle failure, or investing in education, career training, or a small business, our
              application gives you space to explain your situation in plain words and request the exact
              amount appropriate for your circumstances.
            </p>
          </div>
        </div>

        <div className="mt-14 grid grid-cols-2 lg:grid-cols-4 border-t border-b border-[#DFD9CE] divide-y lg:divide-y-0 lg:divide-x divide-[#DFD9CE]">
          <div className="py-7 pr-6">
            <p className="font-mono text-2xl md:text-3xl font-medium text-[#14452F] tabular-nums">$10k–$50k</p>
            <p className="mt-2 text-sm text-[#5C564D]">Direct cash grant funding range per individual award</p>
          </div>
          <div className="py-7 lg:px-6">
            <p className="font-mono text-2xl md:text-3xl font-medium text-[#14452F] tabular-nums">50 States</p>
            <p className="mt-2 text-sm text-[#5C564D]">Nationwide U.S. &amp; D.C. residency coverage</p>
          </div>
          <div className="py-7 pr-6 lg:px-6">
            <p className="font-mono text-2xl md:text-3xl font-medium text-[#14452F] tabular-nums">24 Hours</p>
            <p className="mt-2 text-sm text-[#5C564D]">Target review decision or clear verification update</p>
          </div>
          <div className="py-7 lg:pl-6">
            <p className="font-mono text-2xl md:text-3xl font-medium text-[#14452F] tabular-nums">Year-Round</p>
            <p className="mt-2 text-sm text-[#5C564D]">Continuous intake with zero application fees</p>
          </div>
        </div>
      </section>

      {/* 4. Documentary Pillars — 3 Editorial Photo Stories */}
      <section className="bg-[#FFFFFF] border-y border-[#DFD9CE] py-16 md:py-24">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <SectionHeader
              eyebrow="Where Funding Makes an Impact"
              title="Practical support for both urgent recovery and lasting advancement."
              description="Applicants routinely combine housing stability, household relief, career credentials, or business tools inside one focused request."
            />
            <Button variant="outline" onClick={() => navigate('/program')} className="self-start md:self-auto">
              Explore Grant Program
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <article className="flex flex-col">
              <div className="aspect-[4/3] overflow-hidden border border-[#DFD9CE] bg-[#F0ECE3] mb-4">
                <SafeImage
                  src={EDITORIAL_IMAGES.housingStability}
                  alt="Warm oak dining table with house keys in morning sunlight"
                  fallbackTitle="Housing Stability"
                  className="w-full h-full object-cover transition-transform duration-300 hover:scale-[1.02]"
                />
              </div>
              <p className="text-xs font-mono text-[#8C6A2E] mb-1.5">01 · Stability</p>
              <h3 className="font-serif text-xl font-medium text-[#1C1A17]">
                Housing, Bills &amp; Household Relief
              </h3>
              <p className="mt-2 text-sm text-[#5C564D] leading-relaxed">
                Resolve rent or mortgage arrears, restore essential utilities, handle unexpected medical
                costs, or transition into safe, stable housing.
              </p>
            </article>

            <article className="flex flex-col">
              <div className="aspect-[4/3] overflow-hidden border border-[#DFD9CE] bg-[#F0ECE3] mb-4">
                <SafeImage
                  src={EDITORIAL_IMAGES.smallBusiness}
                  alt="Independent small business owner working at a sunlit wooden workbench"
                  fallbackTitle="Small Business"
                  className="w-full h-full object-cover transition-transform duration-300 hover:scale-[1.02]"
                />
              </div>
              <p className="text-xs font-mono text-[#8C6A2E] mb-1.5">02 · Livelihood</p>
              <h3 className="font-serif text-xl font-medium text-[#1C1A17]">
                Small Business &amp; Essential Transit
              </h3>
              <p className="mt-2 text-sm text-[#5C564D] leading-relaxed">
                Purchase commercial equipment, replace a work vehicle, stabilize a local storefront, or
                bridge startup and licensing costs.
              </p>
            </article>

            <article className="flex flex-col">
              <div className="aspect-[4/3] overflow-hidden border border-[#DFD9CE] bg-[#F0ECE3] mb-4">
                <SafeImage
                  src={EDITORIAL_IMAGES.educationCareer}
                  alt="Adult learner studying at a bright oak desk near large library windows"
                  fallbackTitle="Education & Career"
                  className="w-full h-full object-cover transition-transform duration-300 hover:scale-[1.02]"
                />
              </div>
              <p className="text-xs font-mono text-[#8C6A2E] mb-1.5">03 · Advancement</p>
              <h3 className="font-serif text-xl font-medium text-[#1C1A17]">
                Education, Training &amp; Career Growth
              </h3>
              <p className="mt-2 text-sm text-[#5C564D] leading-relaxed">
                Complete trade programs, professional certifications, accredited degree balances, and
                childcare coverage during required training hours.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* 5. Complete 10 Supported Situations Index */}
      <section className="max-w-[1200px] mx-auto px-5 md:px-8 py-16 md:py-24">
        <SectionHeader
          eyebrow="Supported Situations"
          title="Ten pathways covered under one unified application."
          description="You do not have to guess which separate fund fits your household. Choose your primary purpose and explain related needs in your narrative."
          className="mb-12"
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 border-t border-[#DFD9CE]">
          {SUPPORTED_PURPOSES.map((item) => (
            <div key={item.index} className="py-6 border-b border-[#DFD9CE] flex gap-5">
              <span className="font-mono text-xs text-[#8C6A2E] pt-1 tabular-nums shrink-0">{item.index}</span>
              <div>
                <h3 className="font-serif text-lg font-medium text-[#1C1A17]">{item.title}</h3>
                <p className="mt-1.5 text-sm text-[#5C564D] leading-relaxed">{item.description}</p>
                <p className="mt-2 text-xs text-[#14452F]">{item.exampleUses}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 6. Who Can Apply + What Applicants Can Expect */}
      <section className="bg-[#F0ECE3] border-y border-[#DFD9CE] py-16 md:py-24">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-6 space-y-6">
            <SectionHeader
              eyebrow="Who Can Apply"
              title="Accessible to individuals across diverse backgrounds and circumstances."
            />
            <ul className="space-y-4 pt-2">
              {[
                'Adults aged 18 or older currently residing anywhere in the United States or D.C.',
                'Facing documented financial hardship, urgent obligations, or pursuing meaningful advancement.',
                'Able to submit an honest summary of household finances and requested use of funds ($10,000–$50,000).',
                'Open to full-time, part-time, self-employed, student, retired, caregiver, and between-jobs applicants.',
              ].map((line, i) => (
                <li key={i} className="flex items-start gap-3 text-sm md:text-base text-[#1C1A17]">
                  <CheckCircle2 className="w-5 h-5 text-[#14452F] shrink-0 mt-0.5" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
            <div className="pt-2">
              <Button variant="outline" onClick={() => navigate('/eligibility')}>
                View Full Eligibility Checklist
              </Button>
            </div>
          </div>

          <div className="lg:col-span-6 bg-[#FFFFFF] border border-[#DFD9CE] p-7 md:p-9 space-y-6">
            <p className="text-xs font-medium tracking-wider text-[#8C6A2E]">What Applicants Can Expect</p>
            <h3 className="font-serif text-2xl font-medium text-[#1C1A17]">
              Respectful review and transparent status updates at every stage.
            </h3>
            <div className="space-y-5 pt-2">
              <div className="flex items-start gap-4">
                <Clock className="w-5 h-5 text-[#14452F] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-[#1C1A17]">24-Hour Target Review Update</p>
                  <p className="text-sm text-[#5C564D] mt-0.5 leading-relaxed">
                    Complete and verifiable submissions receive a decision or clear verification update
                    within 24 hours.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <ShieldCheck className="w-5 h-5 text-[#14452F] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-[#1C1A17]">Autosaved Mobile-First Portal</p>
                  <p className="text-sm text-[#5C564D] mt-0.5 leading-relaxed">
                    Start on your phone, upload documents securely, pause anytime, and track every status
                    step with your reference number.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <Landmark className="w-5 h-5 text-[#14452F] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-[#1C1A17]">Direct ACH or Tracked Check Delivery</p>
                  <p className="text-sm text-[#5C564D] mt-0.5 leading-relaxed">
                    Approved recipients choose direct bank transfer (2–3 business days) or physical check
                    delivery via tracked USPS Priority Mail.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. How the Application Works — 7 Clear Steps */}
      <section className="max-w-[1200px] mx-auto px-5 md:px-8 py-16 md:py-24">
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

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 border-t border-[#DFD9CE] pt-10">
          {APPLICANT_JOURNEY_STEPS.map((item) => (
            <div key={item.step} className="space-y-2.5">
              <p className="font-mono text-sm font-medium text-[#8C6A2E] tabular-nums">{item.step}.</p>
              <h3 className="font-serif text-xl font-medium text-[#1C1A17]">{item.title}</h3>
              <p className="text-sm text-[#5C564D] leading-relaxed">{item.summary}</p>
            </div>
          ))}
          <div className="bg-[#EBF2EE] border border-[#BCD1C4] p-6 flex flex-col justify-between">
            <div>
              <p className="font-mono text-xs text-[#14452F] mb-2">Ready to Begin?</p>
              <h3 className="font-serif text-xl font-medium text-[#1C1A17]">
                Start your application today.
              </h3>
              <p className="mt-2 text-sm text-[#3A4F43] leading-relaxed">
                Most applicants complete all seven sections in 15–20 minutes.
              </p>
            </div>
            <Button size="sm" onClick={() => navigate('/apply')} className="mt-5 w-full">
              Apply Now
            </Button>
          </div>
        </div>
      </section>

      {/* 8. Frequently Asked Questions Preview */}
      <section className="bg-[#FFFFFF] border-t border-[#DFD9CE] py-16 md:py-24">
        <div className="max-w-[920px] mx-auto px-5 md:px-8">
          <SectionHeader
            eyebrow="Frequently Asked Questions"
            title="Clear answers before you apply."
            align="center"
            className="mb-12"
          />

          <Accordion.Root type="single" collapsible className="border-t border-[#DFD9CE]">
            {previewFaqs.map((faq) => (
              <Accordion.Item key={faq.id} value={faq.id} className="border-b border-[#DFD9CE]">
                <Accordion.Header>
                  <Accordion.Trigger className="group w-full py-5 flex items-center justify-between gap-4 text-left font-serif text-lg font-medium text-[#1C1A17] hover:text-[#14452F] transition-colors cursor-pointer">
                    <span>{faq.question}</span>
                    <ChevronDown className="w-5 h-5 text-[#5C564D] shrink-0 transition-transform duration-200 group-data-[state=open]:rotate-180" />
                  </Accordion.Trigger>
                </Accordion.Header>
                <Accordion.Content className="cm-accordion-content overflow-hidden">
                  <p className="pb-5 pr-8 text-sm md:text-base text-[#5C564D] leading-relaxed">
                    {faq.answer}
                  </p>
                </Accordion.Content>
              </Accordion.Item>
            ))}
          </Accordion.Root>

          <div className="mt-8 text-center">
            <Button variant="outline" onClick={() => navigate('/faq')}>
              View All Frequently Asked Questions
            </Button>
          </div>
        </div>
      </section>

      {/* 9. Prominent Closing CTA Band */}
      <section className="bg-[#14452F] text-[#FAF8F4] py-16 md:py-20">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-wider text-[#C8DDD1] mb-3">
              Year-Round Nationwide Intake
            </p>
            <h2 className="font-serif text-3xl md:text-4xl font-medium tracking-tight leading-tight">
              Take the first step toward stronger financial stability.
            </h2>
            <p className="mt-4 text-base text-[#D7E6DC] leading-relaxed">
              Create your applicant account to begin, save progress at your own pace, and track your
              submission through review and award completion.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <Button
              size="lg"
              onClick={() => navigate('/apply')}
              className="bg-[#FAF8F4] text-[#14452F] hover:bg-[#F0ECE3]"
            >
              Start Application
              <ArrowRight className="w-4 h-4" />
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => navigate('/portal')}
              className="border-[#8EB59E] text-[#FAF8F4] hover:bg-[#0E3222]"
            >
              Applicant Portal
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
