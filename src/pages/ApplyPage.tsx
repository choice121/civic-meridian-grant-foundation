import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileText,
  Landmark,
  Mail,
  Plus,
  Printer,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '../context/AppContext';
import { grantApi } from '../lib/api';
import {
  calculateEstimatedTotal,
  calculateMonthlyNet,
  MAX_GRANT_AMOUNT,
  MIN_GRANT_AMOUNT,
  step1PersonalSchema,
  step2FinancialSchema,
  step3ReasonSchema,
  step4FundingSchema,
  step6PaymentSchema,
} from '../lib/validation';
import { formatBytes, formatCurrency, formatDateTime } from '../lib/utils';
import { trackEvent } from '../lib/telemetry';
import {
  DOCUMENT_CATEGORIES,
  EMPLOYMENT_STATUS_OPTIONS,
  FUNDING_CATEGORIES,
  US_STATES,
  type ApplicationDetails,
  type ApplicationRecord,
  type CostLineItem,
  type DocumentCategory,
  type FundingRequest,
  type GrantDocument,
} from '../types/grant';
import { AuthPanel } from '../components/auth/AuthPanel';
import { Button, FieldError, FieldLabel, Input, Select, Textarea } from '../components/ui/Primitives';

const STEPS = [
  { num: 1, short: 'Personal', title: 'Personal Information' },
  { num: 2, short: 'Financial', title: 'Financial Circumstances' },
  { num: 3, short: 'Reason', title: 'Reason for Applying' },
  { num: 4, short: 'Request', title: 'Funding Request' },
  { num: 5, short: 'Documents', title: 'Supporting Information' },
  { num: 6, short: 'Payment', title: 'Payment Preference' },
  { num: 7, short: 'Review', title: 'Review & Submit' },
];

export function ApplyPage() {
  const { currentUser, snapshot, refreshSnapshot, navigate, grantPreset, clearGrantPreset } = useApp();

  const existingDraft =
    currentUser && snapshot
      ? snapshot.applications.find((a) => a.applicant_id === currentUser.id && a.status === 'Draft') || null
      : null;

  const [step, setStep] = useState<number>(1);
  const [draftId, setDraftId] = useState<string | null>(null);
  const [documents, setDocuments] = useState<GrantDocument[]>([]);
  const [savingLabel, setSavingLabel] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [submitting, setSubmitting] = useState(false);
  const [certified, setCertified] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [uploadCategory, setUploadCategory] = useState<DocumentCategory>('Housing / Utility Statement');
  const [uploading, setUploading] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState<ApplicationRecord | null>(null);

  const [details, setDetails] = useState<ApplicationDetails>({
    application_id: '',
    first_name: '',
    last_name: '',
    date_of_birth: '',
    email: '',
    mobile_number: '',
    street_address: '',
    city: '',
    state: 'IL',
    zip_code: '',
    household_size: 1,
    dependents_count: 0,
    employment_status: 'Employed Full-Time',
    occupation: '',
    monthly_personal_income: 0,
    monthly_household_income: 0,
    monthly_housing_expense: 0,
    monthly_other_expenses: 0,
    financial_obligations: '',
    financial_circumstances_summary: '',
    reason_for_applying: '',
    challenges_faced: '',
    difference_funding_makes: '',
  });

  const [funding, setFunding] = useState<FundingRequest>({
    application_id: '',
    requested_amount: 20000,
    primary_category: 'Housing Stability & Expenses',
    intended_use: '',
    estimated_costs: [
      { id: 'cost-1', label: 'Primary stability or advancement expense', amount: 20000, notes: '' },
    ],
    amount_explanation: '',
    expected_outcome: '',
    payment_preference: 'bank_transfer',
    bank_institution_hint: '',
    check_mailing_same_as_residential: true,
    check_mailing_address: '',
  });

  const initializedForUser = useRef<string | null>(null);
  const autosaveTimer = useRef<number | null>(null);

  // Hydrate existing draft or user profile once per signed-in user
  useEffect(() => {
    if (!currentUser) return;
    if (initializedForUser.current === currentUser.id) return;
    initializedForUser.current = currentUser.id;

    if (existingDraft) {
      setDraftId(existingDraft.id);
      setStep(Math.min(7, Math.max(1, existingDraft.current_step || 1)));
      setDetails(existingDraft.details);
      setFunding(
        grantPreset
          ? {
              ...existingDraft.funding_request,
              requested_amount: grantPreset.amount,
              primary_category: grantPreset.category,
            }
          : existingDraft.funding_request
      );
      setDocuments(existingDraft.documents || []);
      setCertified(Boolean(existingDraft.certified));
      if (grantPreset) {
        toast.success(`Applied your ${formatCurrency(grantPreset.amount)} explorer selection to your draft.`);
        clearGrantPreset();
      } else {
        toast.message('Resumed your saved draft application.');
      }
    } else {
      const [first, ...rest] = (currentUser.full_name || '').split(' ');
      setDetails((prev) => ({
        ...prev,
        first_name: prev.first_name || first || '',
        last_name: prev.last_name || rest.join(' ') || '',
        email: prev.email || currentUser.email || '',
        mobile_number: prev.mobile_number || currentUser.phone || '',
        state: currentUser.state || prev.state || 'IL',
      }));
      if (grantPreset) {
        setFunding((prev) => ({
          ...prev,
          requested_amount: grantPreset.amount,
          primary_category: grantPreset.category,
          estimated_costs: [
            {
              id: 'cost-1',
              label: grantPreset.category,
              amount: grantPreset.amount,
              notes: '',
            },
          ],
        }));
        clearGrantPreset();
      }
    }
  }, [currentUser, existingDraft, grantPreset, clearGrantPreset]);

  const persistDraft = async (nextStep = step, silent = true) => {
    if (!currentUser || submittedRecord) return null;
    try {
      setSavingLabel('saving');
      const res = await grantApi.saveDraft({
        id: draftId || undefined,
        applicant_id: currentUser.id,
        current_step: nextStep,
        certified,
        details,
        funding_request: funding,
      });
      setDraftId(res.application.id);
      setSavingLabel('saved');
      if (!silent) toast.success('Draft saved securely.');
      return res.application;
    } catch {
      setSavingLabel('idle');
      if (!silent) toast.error('Could not save draft. Please check your connection.');
      return null;
    }
  };

  // Debounced autosave (never writes on every keystroke)
  useEffect(() => {
    if (!currentUser || submittedRecord) return;
    if (!details.first_name && !details.email && !details.reason_for_applying) return;
    if (autosaveTimer.current) window.clearTimeout(autosaveTimer.current);
    autosaveTimer.current = window.setTimeout(() => {
      void persistDraft(step, true);
    }, 1500);
    return () => {
      if (autosaveTimer.current) window.clearTimeout(autosaveTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [details, funding, certified]);

  const validateCurrentStep = (targetStep: number): boolean => {
    let result: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } } = { success: true };

    if (targetStep === 1) result = step1PersonalSchema.safeParse(details);
    else if (targetStep === 2) result = step2FinancialSchema.safeParse(details);
    else if (targetStep === 3) result = step3ReasonSchema.safeParse(details);
    else if (targetStep === 4) result = step4FundingSchema.safeParse(funding);
    else if (targetStep === 6) result = step6PaymentSchema.safeParse(funding);

    if (result.success) {
      setErrors({});
      return true;
    }
    const nextErrors: Record<string, string> = {};
    for (const issue of result.error?.issues || []) {
      const key = String(issue.path[0] || 'form');
      if (!nextErrors[key]) nextErrors[key] = issue.message;
    }
    setErrors(nextErrors);
    toast.error('Please review the highlighted fields before continuing.');
    return false;
  };

  const goNext = async () => {
    if (!validateCurrentStep(step)) return;
    const next = Math.min(7, step + 1);
    setStep(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    await persistDraft(next, true);
  };

  const goBack = () => {
    setErrors({});
    setStep((s) => Math.max(1, s - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !currentUser) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error('File exceeds the 5 MB limit.');
      return;
    }
    setUploading(true);
    try {
      let targetId = draftId;
      if (!targetId) {
        const saved = await persistDraft(step, true);
        targetId = saved?.id || null;
      }
      if (!targetId) throw new Error('Could not initialize application draft for upload.');
      const res = await grantApi.uploadDocument(targetId, file, uploadCategory, currentUser.id);
      setDocuments((prev) => [...prev, res.document]);
      toast.success(`Uploaded ${file.name}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleFinalSubmit = async () => {
    if (!currentUser) return;
    for (const s of [1, 2, 3, 4, 6]) {
      if (!validateCurrentStep(s)) {
        setStep(s);
        return;
      }
    }
    if (!certified) {
      setErrors({ certified: 'Please certify that all information is accurate before submitting.' });
      return;
    }
    setSubmitting(true);
    try {
      let targetId = draftId;
      if (!targetId) {
        const saved = await persistDraft(7, true);
        targetId = saved?.id || null;
      }
      if (!targetId) throw new Error('Could not save application before submission.');
      const res = await grantApi.submitApplication(targetId, {
        details,
        funding_request: funding,
      });
      setSubmittedRecord(res.application);
      await refreshSnapshot();
      trackEvent('application_submitted', {
        amount: funding.requested_amount,
        category: funding.primary_category,
      });
      toast.success('Application submitted successfully!');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const updateCostItem = (id: string, patch: Partial<CostLineItem>) => {
    setFunding((prev) => ({
      ...prev,
      estimated_costs: prev.estimated_costs.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  };

  const addCostItem = () => {
    setFunding((prev) => ({
      ...prev,
      estimated_costs: [
        ...prev.estimated_costs,
        { id: `cost-${Date.now()}`, label: '', amount: 0, notes: '' },
      ],
    }));
  };

  const removeCostItem = (id: string) => {
    setFunding((prev) => ({
      ...prev,
      estimated_costs: prev.estimated_costs.length > 1
        ? prev.estimated_costs.filter((i) => i.id !== id)
        : prev.estimated_costs,
    }));
  };

  if (!currentUser) {
    return (
      <div className="max-w-[1100px] mx-auto px-5 md:px-8 py-14 md:py-20">
        <AuthPanel
          title="Begin Your Grant Application"
          subtitle="Create a free applicant account first so your progress autosaves across all seven sections and you can return anytime from any device."
          preferredMode="register"
        />
      </div>
    );
  }

  if (submittedRecord) {
    return (
      <div className="max-w-[780px] mx-auto px-5 md:px-8 py-14 md:py-20">
        <div className="bg-white border border-[#DDD5C7] p-8 md:p-12 space-y-8">
          <div className="text-center space-y-3 pb-8 border-b border-[#DDD5C7]">
            <CheckCircle2 className="w-12 h-12 text-[#12402C] mx-auto" />
            <p className="text-xs font-medium tracking-wider text-[#916E2F]">Submission Confirmed</p>
            <h1 className="font-serif text-3xl md:text-4xl font-medium text-[#191714]">
              Your application has been received.
            </h1>
            <p className="text-sm text-[#5A5349] max-w-lg mx-auto leading-relaxed">
              Our program officers review complete applications with a target decision or clear
              verification update within 24 hours.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm bg-[#FAF7F1] border border-[#DDD5C7] p-6">
            <div>
              <p className="text-xs text-[#5A5349]">Application Reference Number</p>
              <p className="font-mono text-lg font-semibold text-[#12402C] mt-1 tabular-nums">
                {submittedRecord.reference_number}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#5A5349]">Requested Grant Amount</p>
              <p className="font-mono text-lg font-medium text-[#191714] mt-1 tabular-nums">
                {formatCurrency(submittedRecord.funding_request.requested_amount)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#5A5349]">Submitted Date</p>
              <p className="text-[#191714] mt-1">{formatDateTime(submittedRecord.submitted_at)}</p>
            </div>
            <div>
              <p className="text-xs text-[#5A5349]">Target Review Update</p>
              <p className="text-[#191714] mt-1">{formatDateTime(submittedRecord.sla_due_at)}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 no-print">
            <Button size="lg" onClick={() => navigate('/portal')}>
              Go to Applicant Portal
              <ArrowRight className="w-4 h-4" />
            </Button>
            <Button variant="outline" size="lg" onClick={() => window.print()}>
              <Printer className="w-4 h-4" />
              Print Confirmation
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const netMonthly = calculateMonthlyNet(
    Number(details.monthly_household_income),
    Number(details.monthly_housing_expense),
    Number(details.monthly_other_expenses)
  );
  const itemizedTotal = calculateEstimatedTotal(funding.estimated_costs);

  const progressPct = Math.round((step / STEPS.length) * 100);

  return (
    <div className="max-w-[980px] mx-auto px-5 md:px-8 py-10 md:py-14 space-y-7">
      {/* Header & Autosave Status */}
      <div className="bg-[#0B2B1E] text-[#FAF7F1] rounded-md p-6 md:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
        <div>
          <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#D9BF84] mb-1.5">
            National Direct Cash Grant · Target Request{' '}
            <span className="font-mono tabular-nums">{formatCurrency(funding.requested_amount)}</span>
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-medium">
            {STEPS[step - 1].num}. {STEPS[step - 1].title}
          </h1>
        </div>
        <div className="flex items-center gap-3 text-xs text-[#CFE0D5] shrink-0">
          <span className="tabular-nums">
            {savingLabel === 'saving' ? 'Saving draft...' : savingLabel === 'saved' ? 'All changes saved' : 'Autosave active'}
          </span>
          <Button variant="outlineLight" size="sm" onClick={() => persistDraft(step, false)}>
            <Save className="w-3.5 h-3.5" />
            Save Draft
          </Button>
        </div>
      </div>

      {/* Linear Progress Meter */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs text-[#5A5349] tabular-nums">
          <span>Step {step} of {STEPS.length}</span>
          <span className="font-mono text-[#0B2B1E] font-medium">{progressPct}% complete</span>
        </div>
        <div className="h-1.5 w-full bg-[#E8E0D1] rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#0B2B1E] to-[#B08A42] transition-all duration-300 ease-out"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Mobile-friendly 7-step progress rail */}
        <nav aria-label="Application steps" className="overflow-x-auto pb-1 pt-1">
          <div className="flex items-center gap-2 min-w-max">
            {STEPS.map((s) => {
              const active = s.num === step;
              const completed = s.num < step;
              return (
                <button
                  key={s.num}
                  type="button"
                  onClick={() => {
                    if (s.num <= step || validateCurrentStep(step)) {
                      setStep(s.num);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                  }}
                  className={`px-3 py-2 text-xs font-medium rounded-sm border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#0B2B1E] text-[#FAF7F1] border-[#0B2B1E]'
                      : completed
                        ? 'bg-[#E9F0EC] text-[#12402C] border-[#B7CEC0]'
                        : 'bg-white text-[#5A5349] border-[#DDD5C7] hover:border-[#B08A42]'
                  }`}
                >
                  <span className="font-mono mr-1.5 tabular-nums">{String(s.num).padStart(2, '0')}</span>
                  {s.short}
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      {/* Main Step Card */}
      <div className="bg-white border border-[#DDD5C7] rounded-md p-6 md:p-9 space-y-6 shadow-[0_14px_38px_-26px_rgba(11,43,30,0.16)]">
        {/* STEP 1 — PERSONAL */}
        {step === 1 && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <FieldLabel htmlFor="first_name" required>Legal First Name</FieldLabel>
                <Input
                  id="first_name"
                  value={details.first_name}
                  onChange={(e) => setDetails({ ...details, first_name: e.target.value })}
                />
                <FieldError message={errors.first_name} />
              </div>
              <div>
                <FieldLabel htmlFor="last_name" required>Legal Last Name</FieldLabel>
                <Input
                  id="last_name"
                  value={details.last_name}
                  onChange={(e) => setDetails({ ...details, last_name: e.target.value })}
                />
                <FieldError message={errors.last_name} />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div>
                <FieldLabel htmlFor="date_of_birth" required>Date of Birth</FieldLabel>
                <Input
                  id="date_of_birth"
                  type="date"
                  value={details.date_of_birth}
                  onChange={(e) => setDetails({ ...details, date_of_birth: e.target.value })}
                />
                <FieldError message={errors.date_of_birth} />
              </div>
              <div>
                <FieldLabel htmlFor="email" required>Email Address</FieldLabel>
                <Input
                  id="email"
                  type="email"
                  value={details.email}
                  onChange={(e) => setDetails({ ...details, email: e.target.value })}
                />
                <FieldError message={errors.email} />
              </div>
              <div>
                <FieldLabel htmlFor="mobile_number" required>Mobile Number</FieldLabel>
                <Input
                  id="mobile_number"
                  type="tel"
                  value={details.mobile_number}
                  onChange={(e) => setDetails({ ...details, mobile_number: e.target.value })}
                  placeholder="(555) 123-4567"
                />
                <FieldError message={errors.mobile_number} />
              </div>
            </div>

            <div>
              <FieldLabel
                htmlFor="street_address"
                required
                hint="Enter your current U.S. residential address (supports optional Google Places autocomplete when configured)."
              >
                Residential Street Address
              </FieldLabel>
              <Input
                id="street_address"
                autoComplete="street-address"
                value={details.street_address}
                onChange={(e) => setDetails({ ...details, street_address: e.target.value })}
                placeholder="123 Main Street, Apt 4B"
              />
              <FieldError message={errors.street_address} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div>
                <FieldLabel htmlFor="city" required>City</FieldLabel>
                <Input
                  id="city"
                  autoComplete="address-level2"
                  value={details.city}
                  onChange={(e) => setDetails({ ...details, city: e.target.value })}
                />
                <FieldError message={errors.city} />
              </div>
              <div>
                <FieldLabel htmlFor="state" required>State</FieldLabel>
                <Select
                  id="state"
                  value={details.state}
                  onChange={(e) => setDetails({ ...details, state: e.target.value })}
                >
                  {US_STATES.map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </Select>
                <FieldError message={errors.state} />
              </div>
              <div>
                <FieldLabel htmlFor="zip_code" required>ZIP Code</FieldLabel>
                <Input
                  id="zip_code"
                  inputMode="numeric"
                  value={details.zip_code}
                  onChange={(e) => setDetails({ ...details, zip_code: e.target.value })}
                  placeholder="60647"
                />
                <FieldError message={errors.zip_code} />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2 border-t border-[#DDD5C7]">
              <div>
                <FieldLabel htmlFor="household_size" required>Household Size (including yourself)</FieldLabel>
                <Input
                  id="household_size"
                  type="number"
                  min={1}
                  max={20}
                  value={details.household_size}
                  onChange={(e) => setDetails({ ...details, household_size: Number(e.target.value) })}
                />
              </div>
              <div>
                <FieldLabel htmlFor="dependents_count">Number of Dependents</FieldLabel>
                <Input
                  id="dependents_count"
                  type="number"
                  min={0}
                  max={18}
                  value={details.dependents_count}
                  onChange={(e) => setDetails({ ...details, dependents_count: Number(e.target.value) })}
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 2 — FINANCIAL */}
        {step === 2 && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <FieldLabel htmlFor="employment_status" required>Employment Status</FieldLabel>
                <Select
                  id="employment_status"
                  value={details.employment_status}
                  onChange={(e) => setDetails({ ...details, employment_status: e.target.value })}
                >
                  {EMPLOYMENT_STATUS_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </Select>
              </div>
              <div>
                <FieldLabel htmlFor="occupation">Occupation / Role (optional)</FieldLabel>
                <Input
                  id="occupation"
                  value={details.occupation}
                  onChange={(e) => setDetails({ ...details, occupation: e.target.value })}
                  placeholder="e.g., Medical Assistant, Self-Employed"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <FieldLabel htmlFor="monthly_personal_income" required>Monthly Personal Income ($)</FieldLabel>
                <Input
                  id="monthly_personal_income"
                  type="number"
                  min={0}
                  className="font-mono tabular-nums"
                  value={details.monthly_personal_income}
                  onChange={(e) => setDetails({ ...details, monthly_personal_income: Number(e.target.value) })}
                />
              </div>
              <div>
                <FieldLabel htmlFor="monthly_household_income" required>Monthly Household Income ($)</FieldLabel>
                <Input
                  id="monthly_household_income"
                  type="number"
                  min={0}
                  className="font-mono tabular-nums"
                  value={details.monthly_household_income}
                  onChange={(e) => setDetails({ ...details, monthly_household_income: Number(e.target.value) })}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <FieldLabel htmlFor="monthly_housing_expense" required>Monthly Housing Expense ($)</FieldLabel>
                <Input
                  id="monthly_housing_expense"
                  type="number"
                  min={0}
                  className="font-mono tabular-nums"
                  value={details.monthly_housing_expense}
                  onChange={(e) => setDetails({ ...details, monthly_housing_expense: Number(e.target.value) })}
                />
              </div>
              <div>
                <FieldLabel htmlFor="monthly_other_expenses" required>Other Major Monthly Expenses ($)</FieldLabel>
                <Input
                  id="monthly_other_expenses"
                  type="number"
                  min={0}
                  className="font-mono tabular-nums"
                  value={details.monthly_other_expenses}
                  onChange={(e) => setDetails({ ...details, monthly_other_expenses: Number(e.target.value) })}
                />
              </div>
            </div>

            <div className="bg-[#FAF7F1] border border-[#DDD5C7] px-5 py-4 flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="text-[#5A5349]">Estimated Monthly Net Balance (Income minus Housing &amp; Expenses):</span>
              <span className={`font-mono font-semibold tabular-nums ${netMonthly < 0 ? 'text-[#7D2626]' : 'text-[#12402C]'}`}>
                {formatCurrency(netMonthly)} / mo
              </span>
            </div>

            <div>
              <FieldLabel htmlFor="financial_obligations">Relevant Financial Obligations</FieldLabel>
              <Textarea
                id="financial_obligations"
                rows={3}
                value={details.financial_obligations}
                onChange={(e) => setDetails({ ...details, financial_obligations: e.target.value })}
                placeholder="Past-due balances, medical payment plans, vehicle notes, childcare costs..."
              />
            </div>

            <div>
              <FieldLabel htmlFor="financial_circumstances_summary" required>General Financial Circumstances</FieldLabel>
              <Textarea
                id="financial_circumstances_summary"
                rows={4}
                value={details.financial_circumstances_summary}
                onChange={(e) => setDetails({ ...details, financial_circumstances_summary: e.target.value })}
                placeholder="Summarize your household financial situation clearly in your own words."
              />
              <FieldError message={errors.financial_circumstances_summary} />
            </div>
          </div>
        )}

        {/* STEP 3 — REASON FOR APPLYING */}
        {step === 3 && (
          <div className="space-y-5">
            <p className="text-sm text-[#5A5349] leading-relaxed">
              Take your time explaining your circumstances in plain, straightforward language. Reviewers
              value honesty and clarity over formal wording.
            </p>
            <div>
              <FieldLabel htmlFor="reason_for_applying" required>Why are you seeking assistance right now?</FieldLabel>
              <Textarea
                id="reason_for_applying"
                rows={4}
                value={details.reason_for_applying}
                onChange={(e) => setDetails({ ...details, reason_for_applying: e.target.value })}
                placeholder="Describe what led you to apply for this grant..."
              />
              <FieldError message={errors.reason_for_applying} />
            </div>
            <div>
              <FieldLabel htmlFor="challenges_faced" required>What key financial challenges are you navigating?</FieldLabel>
              <Textarea
                id="challenges_faced"
                rows={4}
                value={details.challenges_faced}
                onChange={(e) => setDetails({ ...details, challenges_faced: e.target.value })}
                placeholder="Share specific obstacles affecting your household, work, health, or housing..."
              />
              <FieldError message={errors.challenges_faced} />
            </div>
            <div>
              <FieldLabel htmlFor="difference_funding_makes" required>What difference would this grant make in your life?</FieldLabel>
              <Textarea
                id="difference_funding_makes"
                rows={4}
                value={details.difference_funding_makes}
                onChange={(e) => setDetails({ ...details, difference_funding_makes: e.target.value })}
                placeholder="Explain the stability, progress, or peace of mind this funding would unlock..."
              />
              <FieldError message={errors.difference_funding_makes} />
            </div>
          </div>
        )}

        {/* STEP 4 — FUNDING REQUEST */}
        {step === 4 && (
          <div className="space-y-6">
            <div className="bg-[#FAF7F1] border border-[#DDD5C7] p-6 space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <FieldLabel htmlFor="requested_amount" required>Requested Grant Amount ($10,000–$50,000)</FieldLabel>
                <span className="font-mono text-2xl font-semibold text-[#12402C] tabular-nums">
                  {formatCurrency(funding.requested_amount)}
                </span>
              </div>
              <input
                type="range"
                min={MIN_GRANT_AMOUNT}
                max={MAX_GRANT_AMOUNT}
                step={500}
                value={funding.requested_amount}
                onChange={(e) => setFunding({ ...funding, requested_amount: Number(e.target.value) })}
                className="w-full accent-[#12402C] cursor-pointer"
                aria-label="Grant amount slider"
              />
              <div className="flex items-center justify-between text-xs font-mono text-[#5A5349] tabular-nums">
                <span>$10,000</span>
                <Input
                  id="requested_amount"
                  type="number"
                  min={MIN_GRANT_AMOUNT}
                  max={MAX_GRANT_AMOUNT}
                  value={funding.requested_amount}
                  onChange={(e) => setFunding({ ...funding, requested_amount: Number(e.target.value) })}
                  className="w-36 text-center font-mono"
                />
                <span>$50,000</span>
              </div>
              <FieldError message={errors.requested_amount} />
            </div>

            <div>
              <FieldLabel htmlFor="primary_category" required>Primary Funding Purpose</FieldLabel>
              <Select
                id="primary_category"
                value={funding.primary_category}
                onChange={(e) => setFunding({ ...funding, primary_category: e.target.value as FundingRequest['primary_category'] })}
              >
                {FUNDING_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </Select>
            </div>

            <div>
              <FieldLabel htmlFor="intended_use" required>Intended Use of Funds</FieldLabel>
              <Textarea
                id="intended_use"
                rows={3}
                value={funding.intended_use}
                onChange={(e) => setFunding({ ...funding, intended_use: e.target.value })}
                placeholder="Outline specifically how the grant funds will be allocated..."
              />
              <FieldError message={errors.intended_use} />
            </div>

            {/* Itemized Estimated Costs */}
            <div className="space-y-3 pt-2 border-t border-[#DDD5C7]">
              <div className="flex items-center justify-between gap-4">
                <p className="text-sm font-medium text-[#191714]">Estimated Cost Breakdown</p>
                <Button type="button" variant="outline" size="sm" onClick={addCostItem}>
                  <Plus className="w-3.5 h-3.5" />
                  Add Cost Line
                </Button>
              </div>
              <div className="space-y-3">
                {funding.estimated_costs.map((item) => (
                  <div key={item.id} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start bg-[#FAF7F1] border border-[#DDD5C7] p-3">
                    <div className="sm:col-span-5">
                      <Input
                        placeholder="Expense description"
                        value={item.label}
                        onChange={(e) => updateCostItem(item.id, { label: e.target.value })}
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <Input
                        type="number"
                        min={0}
                        placeholder="Amount ($)"
                        className="font-mono tabular-nums"
                        value={item.amount}
                        onChange={(e) => updateCostItem(item.id, { amount: Number(e.target.value) })}
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <Input
                        placeholder="Quote / note"
                        value={item.notes}
                        onChange={(e) => updateCostItem(item.id, { notes: e.target.value })}
                      />
                    </div>
                    <div className="sm:col-span-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => removeCostItem(item.id)}
                        className="p-2.5 text-[#5A5349] hover:text-[#7D2626] cursor-pointer"
                        aria-label="Remove cost item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap items-center justify-between text-xs pt-1">
                <span className="text-[#5A5349]">
                  Itemized total should closely match your requested amount.
                </span>
                <span className={`font-mono font-semibold tabular-nums ${Math.abs(itemizedTotal - funding.requested_amount) > 500 ? 'text-[#916E2F]' : 'text-[#12402C]'}`}>
                  Itemized Total: {formatCurrency(itemizedTotal)}
                </span>
              </div>
              <FieldError message={errors.estimated_costs} />
            </div>

            <div>
              <FieldLabel htmlFor="amount_explanation" required>Explanation of Requested Amount</FieldLabel>
              <Textarea
                id="amount_explanation"
                rows={3}
                value={funding.amount_explanation}
                onChange={(e) => setFunding({ ...funding, amount_explanation: e.target.value })}
                placeholder="Explain how you arrived at this figure (quotes, statements, timelines)..."
              />
              <FieldError message={errors.amount_explanation} />
            </div>

            <div>
              <FieldLabel htmlFor="expected_outcome" required>Expected Outcome or Impact</FieldLabel>
              <Textarea
                id="expected_outcome"
                rows={3}
                value={funding.expected_outcome}
                onChange={(e) => setFunding({ ...funding, expected_outcome: e.target.value })}
                placeholder="Describe where your household or goal will stand 6–12 months after receiving funding..."
              />
              <FieldError message={errors.expected_outcome} />
            </div>
          </div>
        )}

        {/* STEP 5 — DOCUMENTS */}
        {step === 5 && (
          <div className="space-y-6">
            <p className="text-sm text-[#5A5349] leading-relaxed">
              Supporting materials help program officers complete your review within 24 hours. Upload
              PDF, PNG, JPG, or WebP files (up to 5 MB each). If you are waiting on a document, you may
              continue now and upload it later from the Applicant Portal.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end bg-[#FAF7F1] border border-[#DDD5C7] p-5">
              <div className="sm:col-span-6">
                <FieldLabel htmlFor="doc_category">Document Category</FieldLabel>
                <Select
                  id="doc_category"
                  value={uploadCategory}
                  onChange={(e) => setUploadCategory(e.target.value as DocumentCategory)}
                >
                  {DOCUMENT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </Select>
              </div>
              <div className="sm:col-span-6">
                <label className="flex items-center justify-center gap-2 min-h-[44px] px-5 bg-[#12402C] text-[#FAF7F1] hover:bg-[#0B2B1E] text-sm font-medium cursor-pointer transition-colors">
                  <Upload className="w-4 h-4" />
                  <span>{uploading ? 'Uploading...' : 'Select File to Upload'}</span>
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg,.webp"
                    onChange={handleFileUpload}
                    disabled={uploading}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>

            {documents.length === 0 ? (
              <div className="border border-dashed border-[#C5BBA9] p-8 text-center text-sm text-[#5A5349]">
                No supporting documents uploaded yet. Optional uploads can also be added after submission.
              </div>
            ) : (
              <div className="border-t border-[#DDD5C7] divide-y divide-[#DDD5C7]">
                {documents.map((doc) => (
                  <div key={doc.id} className="py-3.5 flex items-center justify-between gap-4 text-sm">
                    <div className="flex items-center gap-3 min-w-0">
                      <FileText className="w-4 h-4 text-[#12402C] shrink-0" />
                      <div className="min-w-0">
                        <p className="font-medium text-[#191714] truncate">{doc.file_name}</p>
                        <p className="text-xs text-[#5A5349]">
                          {doc.category} · {formatBytes(doc.size_bytes)}
                        </p>
                      </div>
                    </div>
                    {doc.storage_url && (
                      <a
                        href={doc.storage_url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-medium text-[#12402C] hover:underline shrink-0"
                      >
                        Preview
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* STEP 6 — PAYMENT PREFERENCE */}
        {step === 6 && (
          <div className="space-y-6">
            <p className="text-sm text-[#5A5349] leading-relaxed">
              Select how you would prefer to receive funds if approved. Full banking or mailing details
              are only collected securely inside the Applicant Portal after approval.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setFunding({ ...funding, payment_preference: 'bank_transfer' })}
                className={`text-left p-6 border transition-colors cursor-pointer ${
                  funding.payment_preference === 'bank_transfer'
                    ? 'border-[#12402C] bg-[#E9F0EC]'
                    : 'border-[#DDD5C7] bg-white hover:border-[#C5BBA9]'
                }`}
              >
                <Landmark className="w-5 h-5 text-[#12402C] mb-3" />
                <p className="font-serif text-lg font-medium text-[#191714]">Bank Transfer (ACH)</p>
                <p className="text-xs text-[#5A5349] mt-1.5 leading-relaxed">
                  Direct deposit into a U.S. checking or savings account. Typically settles within 2–3
                  business days after verification.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setFunding({ ...funding, payment_preference: 'physical_check' })}
                className={`text-left p-6 border transition-colors cursor-pointer ${
                  funding.payment_preference === 'physical_check'
                    ? 'border-[#12402C] bg-[#E9F0EC]'
                    : 'border-[#DDD5C7] bg-white hover:border-[#C5BBA9]'
                }`}
              >
                <Mail className="w-5 h-5 text-[#12402C] mb-3" />
                <p className="font-serif text-lg font-medium text-[#191714]">Physical Check Delivery</p>
                <p className="text-xs text-[#5A5349] mt-1.5 leading-relaxed">
                  Official foundation check delivered via tracked USPS Priority Mail within 5–7 business
                  days after award confirmation.
                </p>
              </button>
            </div>

            {funding.payment_preference === 'bank_transfer' ? (
              <div>
                <FieldLabel htmlFor="bank_hint" hint="Optional — full routing and account numbers are submitted only after approval.">
                  Preferred Bank or Credit Union Name
                </FieldLabel>
                <Input
                  id="bank_hint"
                  value={funding.bank_institution_hint || ''}
                  onChange={(e) => setFunding({ ...funding, bank_institution_hint: e.target.value })}
                  placeholder="e.g., Chase, Navy Federal, Local Credit Union"
                />
              </div>
            ) : (
              <div className="space-y-4">
                <label className="flex items-center gap-2.5 text-sm text-[#191714] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(funding.check_mailing_same_as_residential)}
                    onChange={(e) => setFunding({ ...funding, check_mailing_same_as_residential: e.target.checked })}
                    className="w-4 h-4 accent-[#12402C]"
                  />
                  <span>Mail check to my residential address from Step 1</span>
                </label>
                {!funding.check_mailing_same_as_residential && (
                  <div>
                    <FieldLabel htmlFor="check_mailing_address">Alternate Check Mailing Address</FieldLabel>
                    <Textarea
                      id="check_mailing_address"
                      rows={2}
                      value={funding.check_mailing_address || ''}
                      onChange={(e) => setFunding({ ...funding, check_mailing_address: e.target.value })}
                      placeholder="Full mailing address, city, state, ZIP"
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* STEP 7 — REVIEW & SUBMIT */}
        {step === 7 && (
          <div className="space-y-6">
            <div className="border-t border-[#DDD5C7] divide-y divide-[#DDD5C7] text-sm">
              {[
                {
                  num: 1,
                  title: 'Personal Information',
                  content: `${details.first_name} ${details.last_name} · ${details.email} · ${details.mobile_number} · ${details.street_address}, ${details.city}, ${details.state} ${details.zip_code} (Household: ${details.household_size})`,
                },
                {
                  num: 2,
                  title: 'Financial Circumstances',
                  content: `${details.employment_status} · Household Income ${formatCurrency(details.monthly_household_income)}/mo · Housing ${formatCurrency(details.monthly_housing_expense)}/mo · Other ${formatCurrency(details.monthly_other_expenses)}/mo`,
                },
                {
                  num: 3,
                  title: 'Reason for Applying',
                  content: details.reason_for_applying || '—',
                },
                {
                  num: 4,
                  title: 'Funding Request',
                  content: `${formatCurrency(funding.requested_amount)} for ${funding.primary_category} (${funding.estimated_costs.length} cost item${funding.estimated_costs.length === 1 ? '' : 's'})`,
                },
                {
                  num: 5,
                  title: 'Supporting Information',
                  content: documents.length > 0 ? documents.map((d) => d.file_name).join(', ') : 'No files attached (optional)',
                },
                {
                  num: 6,
                  title: 'Payment Preference',
                  content:
                    funding.payment_preference === 'bank_transfer'
                      ? `Bank Transfer (ACH)${funding.bank_institution_hint ? ` · ${funding.bank_institution_hint}` : ''}`
                      : 'Physical Check Delivery (Tracked USPS)',
                },
              ].map((row) => (
                <div key={row.num} className="py-4 flex items-start justify-between gap-6">
                  <div>
                    <p className="font-medium text-[#191714]">{row.num}. {row.title}</p>
                    <p className="text-[#5A5349] mt-1 leading-relaxed">{row.content}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(row.num)}
                    className="text-xs font-medium text-[#12402C] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Edit
                  </button>
                </div>
              ))}
            </div>

            <div className="bg-[#FAF7F1] border border-[#DDD5C7] p-5 space-y-3">
              <label className="flex items-start gap-3 text-sm text-[#191714] cursor-pointer">
                <input
                  type="checkbox"
                  checked={certified}
                  onChange={(e) => {
                    setCertified(e.target.checked);
                    if (e.target.checked) setErrors((prev) => ({ ...prev, certified: '' }));
                  }}
                  className="mt-0.5 w-4 h-4 accent-[#12402C]"
                />
                <span>
                  I certify that all information provided in this application is truthful, accurate, and
                  complete to the best of my knowledge.
                </span>
              </label>
              <FieldError message={errors.certified} />
              <div className="pt-2 flex items-center gap-2 text-xs text-[#5A5349]">
                <ShieldCheck className="w-4 h-4 text-[#12402C] shrink-0" />
                <span>Protected submission channel (Cloudflare Turnstile verification ready in production).</span>
              </div>
            </div>
          </div>
        )}

        {/* Navigation Footer */}
        <div className="pt-6 border-t border-[#DDD5C7] flex flex-wrap items-center justify-between gap-4">
          <Button variant="outline" onClick={goBack} disabled={step === 1}>
            <ArrowLeft className="w-4 h-4" />
            Previous
          </Button>
          {step < 7 ? (
            <Button onClick={goNext}>
              Save &amp; Continue
              <ArrowRight className="w-4 h-4" />
            </Button>
          ) : (
            <Button size="lg" onClick={handleFinalSubmit} disabled={submitting}>
              {submitting ? 'Submitting Application...' : 'Submit Application'}
              <ArrowRight className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
