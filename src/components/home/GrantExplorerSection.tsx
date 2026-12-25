import { useMemo, useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatCurrency } from '../../lib/utils';
import type { FundingCategory } from '../../types/grant';
import { Button, Reveal, SectionHeader } from '../ui/Primitives';

interface ExplorerProfile {
  id: string;
  label: string;
  category: FundingCategory;
  recommended: number;
  headline: string;
  outcome: string;
  slices: { label: string; share: number; color: string; detail: string }[];
}

const EXPLORER_PROFILES: ExplorerProfile[] = [
  {
    id: 'housing',
    label: 'Housing Stability',
    category: 'Housing Stability & Expenses',
    recommended: 28000,
    headline: 'Protect your home and reset monthly expenses on solid ground.',
    outcome: 'Clears past-due rent or mortgage arrears, restores utility standing, and preserves 6 months of housing breathing room.',
    slices: [
      { label: 'Rent / Mortgage Arrears', share: 0.55, color: '#12402C', detail: 'Past-due balances & late fees cleared directly' },
      { label: 'Utilities & Essential Repairs', share: 0.25, color: '#B08A42', detail: 'Power, heat, plumbing, or safety restoration' },
      { label: '6-Month Stability Reserve', share: 0.20, color: '#6E8577', detail: 'Transition buffer against future income shocks' },
    ],
  },
  {
    id: 'business',
    label: 'Small Business',
    category: 'Small Business Launch or Expansion',
    recommended: 45000,
    headline: 'Fund commercial equipment and working capital without high-interest debt.',
    outcome: 'Equips an independent venture to serve more customers, renew licensing, and bridge lease obligations.',
    slices: [
      { label: 'Equipment & Fit-Out', share: 0.50, color: '#12402C', detail: 'Commercial tools, refrigeration, or workspace upgrades' },
      { label: 'Working Capital & Inventory', share: 0.30, color: '#B08A42', detail: 'Core materials, vendor deposits, and launch stock' },
      { label: 'Permits & Operating Bridge', share: 0.20, color: '#6E8577', detail: 'Licensing, insurance, and initial lease stability' },
    ],
  },
  {
    id: 'education',
    label: 'Career & Education',
    category: 'Education, Training & Career',
    recommended: 18000,
    headline: 'Complete trade credentials or licensing that permanently raise earning power.',
    outcome: 'Covers tuition balances, exam fees, tools, and household continuity through full certification.',
    slices: [
      { label: 'Tuition & Training Fees', share: 0.58, color: '#12402C', detail: 'Accredited trade school, nursing, CDL, or degree balance' },
      { label: 'Materials, Books & Exams', share: 0.22, color: '#B08A42', detail: 'Licensing tests, gear, and required technology' },
      { label: 'Childcare / Study Bridge', share: 0.20, color: '#6E8577', detail: 'Essential support during clinical or class hours' },
    ],
  },
  {
    id: 'transport',
    label: 'Transportation',
    category: 'Transportation & Vehicle Needs',
    recommended: 22000,
    headline: 'Restore dependable daily transit to work, school, and family care.',
    outcome: 'Replaces an unreliable vehicle or completes major repairs with registration and insurance covered.',
    slices: [
      { label: 'Vehicle Purchase or Repair', share: 0.68, color: '#12402C', detail: 'Dependable commuter car or drivetrain overhaul' },
      { label: 'Insurance & Registration', share: 0.18, color: '#B08A42', detail: 'Title, taxes, and initial annual coverage' },
      { label: 'Maintenance Reserve', share: 0.14, color: '#6E8577', detail: 'Tires, brakes, and first-year service safety net' },
    ],
  },
  {
    id: 'emergency',
    label: 'Emergency Relief',
    category: 'Emergency Financial Situation',
    recommended: 32000,
    headline: 'Bridge sudden medical leave, bereavement, or unexpected household disruption.',
    outcome: 'Stops compounding late penalties and gives families time to recover with dignity.',
    slices: [
      { label: 'Immediate Hardship Costs', share: 0.52, color: '#12402C', detail: 'Medical bills, urgent repairs, or sudden loss costs' },
      { label: 'Household Income Bridge', share: 0.32, color: '#B08A42', detail: 'Groceries, bills, and essential care obligations' },
      { label: 'Recovery Cushion', share: 0.16, color: '#6E8577', detail: 'Short-term reserve during return to steady income' },
    ],
  },
  {
    id: 'relocation',
    label: 'Relocation & Reset',
    category: 'Relocation & Rebuilding',
    recommended: 36000,
    headline: 'Move safely into a new chapter and rebuild after displacement.',
    outcome: 'Handles security deposit, moving logistics, utility activation, and core household setup.',
    slices: [
      { label: 'Move-In & Lease Costs', share: 0.54, color: '#12402C', detail: 'Security deposit, first months, and lease transfer' },
      { label: 'Moving & Utility Setup', share: 0.24, color: '#B08A42', detail: 'Licensed movers, transport, and utility deposits' },
      { label: 'Essential Furnishings', share: 0.22, color: '#6E8577', detail: 'Beds, appliances, and practical home basics' },
    ],
  },
];

const QUICK_AMOUNTS = [15000, 25000, 35000, 50000];

export function GrantExplorerSection() {
  const { snapshot, startApplicationWithPreset } = useApp();
  const minAmt = snapshot?.settings.min_grant_amount || 10000;
  const maxAmt = snapshot?.settings.max_grant_amount || 50000;

  const [selectedProfileId, setSelectedProfileId] = useState<string>('housing');
  const [amount, setAmount] = useState<number>(Math.min(maxAmt, Math.max(minAmt, 28000)));

  const activeProfile = useMemo(
    () => EXPLORER_PROFILES.find((p) => p.id === selectedProfileId) || EXPLORER_PROFILES[0],
    [selectedProfileId]
  );

  const sliderPct = useMemo(() => {
    if (maxAmt <= minAmt) return 50;
    return Math.round(((amount - minAmt) / (maxAmt - minAmt)) * 100);
  }, [amount, minAmt, maxAmt]);

  const handleSelectProfile = (profile: ExplorerProfile) => {
    setSelectedProfileId(profile.id);
    const clamped = Math.min(maxAmt, Math.max(minAmt, profile.recommended));
    setAmount(clamped);
  };

  return (
    <section
      id="grant-explorer"
      className="max-w-[1220px] mx-auto px-5 md:px-8 py-20 md:py-28 scroll-mt-20"
    >
      <Reveal>
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <SectionHeader
            eyebrow="Interactive Grant Explorer"
            title="See what your direct cash grant can accomplish."
            description="Select a primary funding goal and adjust the award amount to preview a realistic example breakdown. No interest, no credit check, and nothing to repay."
          />
          <p className="text-xs text-[#5A5349] max-w-xs leading-relaxed">
            Illustrative planning guide based on typical household needs. Your application captures your exact custom cost items.
          </p>
        </div>
      </Reveal>

      <Reveal delayMs={60}>
        <div className="bg-[#FFFFFF] border border-[#DDD5C7] rounded-md overflow-hidden shadow-[0_18px_50px_-28px_rgba(11,43,30,0.18)]">
          {/* Interactive Funding Purpose Selector Bar */}
          <div className="border-b border-[#DDD5C7] bg-[#F7F3EA] px-5 md:px-8 py-4">
            <p className="text-xs font-medium text-[#5A5349] mb-3">Choose a funding goal</p>
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Funding goal scenarios">
              {EXPLORER_PROFILES.map((profile) => {
                const active = profile.id === selectedProfileId;
                return (
                  <button
                    key={profile.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleSelectProfile(profile)}
                    className={`px-3.5 py-2 text-xs md:text-sm font-medium rounded-sm transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#0B2B1E] text-[#FAF7F1] shadow-sm'
                        : 'bg-transparent text-[#5A5349] border border-[#DDD5C7] hover:border-[#B08A42] hover:text-[#191714]'
                    }`}
                  >
                    {profile.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#DDD5C7]">
            {/* Left: Amount Controls */}
            <div className="lg:col-span-5 p-6 md:p-9 flex flex-col justify-between gap-8">
              <div>
                <p className="text-xs font-medium tracking-[0.12em] uppercase text-[#916E2F]">
                  Target Grant Request
                </p>
                <div className="mt-2 flex items-baseline gap-3">
                  <span className="font-mono text-4xl sm:text-5xl font-medium tracking-tight text-[#0B2B1E] tabular-nums">
                    {formatCurrency(amount)}
                  </span>
                  <span className="text-xs text-[#5A5349] whitespace-nowrap">Direct Cash Grant</span>
                </div>

                {/* Range Slider */}
                <div className="mt-7">
                  <label htmlFor="grant-amount-range" className="sr-only">
                    Select grant amount between {formatCurrency(minAmt)} and {formatCurrency(maxAmt)}
                  </label>
                  <input
                    id="grant-amount-range"
                    type="range"
                    min={minAmt}
                    max={maxAmt}
                    step={1000}
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    className="cm-grant-slider"
                    style={{
                      background: `linear-gradient(to right, #12402C 0%, #B08A42 ${sliderPct}%, #E6DFD2 ${sliderPct}%, #E6DFD2 100%)`,
                    }}
                  />
                  <div className="mt-2.5 flex justify-between text-xs font-mono text-[#5A5349] tabular-nums">
                    <span>{formatCurrency(minAmt)}</span>
                    <span>{formatCurrency(maxAmt)}</span>
                  </div>
                </div>

                {/* Quick Preset Amounts */}
                <div className="mt-6">
                  <p className="text-xs text-[#5A5349] mb-2">Quick amounts</p>
                  <div className="grid grid-cols-4 gap-2">
                    {QUICK_AMOUNTS.filter((q) => q >= minAmt && q <= maxAmt).map((q) => {
                      const active = amount === q;
                      return (
                        <button
                          key={q}
                          type="button"
                          onClick={() => setAmount(q)}
                          className={`py-2 text-xs font-mono tabular-nums rounded-sm border transition-colors cursor-pointer ${
                            active
                              ? 'border-[#12402C] bg-[#E9F0EC] text-[#0B2B1E] font-medium'
                              : 'border-[#DDD5C7] text-[#5A5349] hover:border-[#B08A42] hover:text-[#191714]'
                          }`}
                        >
                          ${q / 1000}k
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Repayment & Cost Promise */}
              <div className="pt-6 border-t border-[#DDD5C7] space-y-2.5 text-sm text-[#191714]">
                <div className="flex items-center justify-between">
                  <span className="text-[#5A5349]">Repayment Required</span>
                  <span className="font-mono font-medium text-[#12402C] tabular-nums">$0</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#5A5349]">Application Fee</span>
                  <span className="font-mono font-medium text-[#12402C] tabular-nums">$0</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#5A5349]">Delivery Method</span>
                  <span className="font-medium text-[#191714]">ACH Transfer or Check</span>
                </div>
              </div>
            </div>

            {/* Right: Dynamic Breakdown & Direct Handoff */}
            <div className="lg:col-span-7 p-6 md:p-9 flex flex-col justify-between gap-7">
              <div className="space-y-6">
                <div>
                  <p className="text-xs font-mono text-[#916E2F] mb-1.5">
                    {activeProfile.category}
                  </p>
                  <h3 className="font-serif text-2xl md:text-[1.75rem] font-medium text-[#191714] leading-snug">
                    {activeProfile.headline}
                  </h3>
                  <p className="mt-2.5 text-sm md:text-[15px] text-[#5A5349] leading-relaxed max-w-2xl">
                    {activeProfile.outcome}
                  </p>
                </div>

                {/* Proportional Visual Bar */}
                <div className="space-y-2">
                  <div className="h-3.5 w-full flex overflow-hidden rounded-sm bg-[#F1ECE1]">
                    {activeProfile.slices.map((slice) => (
                      <div
                        key={slice.label}
                        style={{
                          width: `${Math.round(slice.share * 100)}%`,
                          backgroundColor: slice.color,
                        }}
                        className="h-full transition-all duration-300 ease-out"
                        title={`${slice.label}: ${Math.round(slice.share * 100)}%`}
                      />
                    ))}
                  </div>
                </div>

                {/* Detailed Allocation Ledger */}
                <div className="divide-y divide-[#DDD5C7] border-t border-b border-[#DDD5C7]">
                  {activeProfile.slices.map((slice, idx) => {
                    const computed =
                      idx === activeProfile.slices.length - 1
                        ? amount -
                          activeProfile.slices
                            .slice(0, -1)
                            .reduce((s, item) => s + Math.round((amount * item.share) / 100) * 100, 0)
                        : Math.round((amount * slice.share) / 100) * 100;
                    return (
                      <div key={slice.label} className="py-3.5 flex items-center justify-between gap-4">
                        <div className="flex items-start gap-3 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-[2px] mt-1.5 shrink-0"
                            style={{ backgroundColor: slice.color }}
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[#191714]">{slice.label}</p>
                            <p className="text-xs text-[#5A5349] mt-0.5">{slice.detail}</p>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-mono text-sm md:text-base font-medium text-[#0B2B1E] tabular-nums">
                            {formatCurrency(computed)}
                          </p>
                          <p className="font-mono text-[11px] text-[#5A5349] tabular-nums">
                            {Math.round(slice.share * 100)}%
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
                <p className="text-xs text-[#5A5349] flex items-center gap-1.5">
                  <Check className="w-4 h-4 text-[#12402C] shrink-0" />
                  <span>Pre-fills your amount &amp; goal in the application</span>
                </p>
                <Button
                  size="lg"
                  onClick={() => startApplicationWithPreset(amount, activeProfile.category)}
                >
                  Apply for {formatCurrency(amount)}
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
