import { z } from 'zod';
import type { ApplicationStatus, FundingCategory, PaymentMethod } from '../types/grant';
import { FUNDING_CATEGORIES } from '../types/grant';

export const MIN_GRANT_AMOUNT = 10000;
export const MAX_GRANT_AMOUNT = 50000;

export const step1PersonalSchema = z.object({
  first_name: z.string().trim().min(2, 'Enter your legal first name').max(80),
  last_name: z.string().trim().min(2, 'Enter your legal last name').max(80),
  date_of_birth: z.string().min(4, 'Select your date of birth'),
  email: z.string().trim().email('Enter a valid email address').max(140),
  mobile_number: z.string().trim().min(7, 'Enter a valid mobile phone number').max(30),
  street_address: z.string().trim().min(4, 'Enter your residential street address').max(200),
  city: z.string().trim().min(2, 'Enter your city').max(100),
  state: z.string().length(2, 'Select your U.S. state'),
  zip_code: z.string().trim().regex(/^\d{5}(-\d{4})?$/, 'Enter a valid 5-digit ZIP code'),
  household_size: z.coerce.number().int().min(1, 'At least 1').max(20),
  dependents_count: z.coerce.number().int().min(0).max(18),
});

export const step2FinancialSchema = z.object({
  employment_status: z.string().trim().min(2, 'Select employment status'),
  occupation: z.string().trim().max(120).optional().default(''),
  monthly_personal_income: z.coerce.number().min(0, 'Must be 0 or higher').max(500000),
  monthly_household_income: z.coerce.number().min(0, 'Must be 0 or higher').max(1000000),
  monthly_housing_expense: z.coerce.number().min(0).max(250000),
  monthly_other_expenses: z.coerce.number().min(0).max(250000),
  financial_obligations: z.string().trim().max(1000).optional().default(''),
  financial_circumstances_summary: z
    .string()
    .trim()
    .min(20, 'Please briefly describe your financial circumstances (at least 20 characters)')
    .max(2500),
});

export const step3ReasonSchema = z.object({
  reason_for_applying: z
    .string()
    .trim()
    .min(30, 'Please explain why you are seeking assistance (at least 30 characters)')
    .max(3000),
  challenges_faced: z
    .string()
    .trim()
    .min(20, 'Describe the challenges you are facing (at least 20 characters)')
    .max(3000),
  difference_funding_makes: z
    .string()
    .trim()
    .min(20, 'Share how this grant would improve your situation (at least 20 characters)')
    .max(3000),
});

export const costLineItemSchema = z.object({
  id: z.string().min(1),
  label: z.string().trim().min(2, 'Describe the cost item').max(120),
  amount: z.coerce.number().min(1, 'Enter amount').max(MAX_GRANT_AMOUNT),
  notes: z.string().trim().max(240).optional().default(''),
});

export const step4FundingSchema = z.object({
  requested_amount: z.coerce
    .number()
    .min(MIN_GRANT_AMOUNT, `Minimum grant request is $${MIN_GRANT_AMOUNT.toLocaleString()}`)
    .max(MAX_GRANT_AMOUNT, `Maximum grant request is $${MAX_GRANT_AMOUNT.toLocaleString()}`),
  primary_category: z.enum(FUNDING_CATEGORIES as [FundingCategory, ...FundingCategory[]]),
  intended_use: z.string().trim().min(25, 'Describe how you will use the grant funds (min 25 chars)').max(2500),
  estimated_costs: z.array(costLineItemSchema).min(1, 'Include at least one estimated cost item').max(12),
  amount_explanation: z.string().trim().min(20, 'Explain how you arrived at this requested amount').max(2000),
  expected_outcome: z.string().trim().min(20, 'Share the expected outcome or stability gained').max(2000),
});

export const step6PaymentSchema = z.object({
  payment_preference: z.enum(['bank_transfer', 'physical_check'] as [PaymentMethod, ...PaymentMethod[]]),
  bank_institution_hint: z.string().trim().max(120).optional().default(''),
  check_mailing_same_as_residential: z.boolean().optional().default(true),
  check_mailing_address: z.string().trim().max(300).optional().default(''),
});

export const contactFormSchema = z.object({
  full_name: z.string().trim().min(2, 'Enter your full name').max(120),
  email: z.string().trim().email('Enter a valid email address').max(140),
  phone: z.string().trim().max(30).optional(),
  topic: z.string().trim().min(2, 'Select an inquiry topic').max(80),
  reference_number: z.string().trim().max(40).optional(),
  message: z.string().trim().min(15, 'Please share a bit more detail (at least 15 characters)').max(3000),
});

export const awardPaymentSchema = z.discriminatedUnion('payment_method', [
  z.object({
    payment_method: z.literal('bank_transfer'),
    bank_name: z.string().trim().min(2, 'Enter your bank or credit union name').max(120),
    routing_number: z.string().trim().regex(/^\d{9}$/, 'Routing number must be exactly 9 digits'),
    account_number: z.string().trim().min(4, 'Enter your account number').max(20),
    account_type: z.enum(['checking', 'savings']),
  }),
  z.object({
    payment_method: z.literal('physical_check'),
    payee_name: z.string().trim().min(2, 'Enter legal payee name').max(120),
    check_mailing_address: z.string().trim().min(10, 'Enter complete mailing address').max(300),
  }),
]);

export function calculateMonthlyNet(income: number, housing: number, other: number): number {
  const safe = (n: number) => (Number.isFinite(n) ? n : 0);
  return Math.round(safe(income) - safe(housing) - safe(other));
}

export function calculateEstimatedTotal(items: { amount: number }[]): number {
  return Math.round(items.reduce((sum, item) => sum + (Number.isFinite(Number(item.amount)) ? Number(item.amount) : 0), 0));
}

export function generateReferenceNumber(sequence?: number): string {
  const year = new Date().getFullYear();
  if (typeof sequence === 'number' && Number.isFinite(sequence)) {
    return `CMGF-${year}-${String(sequence).padStart(5, '0')}`;
  }
  const rand = Math.floor(10000 + Math.random() * 89999);
  return `CMGF-${year}-${rand}`;
}

export const ALLOWED_TRANSITIONS: Record<ApplicationStatus, ApplicationStatus[]> = {
  Draft: ['Submitted'],
  Submitted: ['Under Review', 'Additional Information Required', 'Verification in Progress'],
  'Under Review': ['Additional Information Required', 'Verification in Progress', 'Approved', 'Not Approved'],
  'Additional Information Required': ['Verification in Progress', 'Under Review', 'Not Approved'],
  'Verification in Progress': ['Under Review', 'Additional Information Required', 'Approved', 'Not Approved'],
  Approved: ['Award Processing', 'Payment Completed'],
  'Not Approved': [],
  'Award Processing': ['Payment Completed'],
  'Payment Completed': [],
};

export function isValidStatusTransition(from: ApplicationStatus, to: ApplicationStatus): boolean {
  if (from === to) return true;
  return ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;
}

export function getStatusVisualMeta(status: ApplicationStatus): {
  label: string;
  textClass: string;
  dotColor: string;
  surfaceClass: string;
  borderClass: string;
  stepIndex: number;
} {
  switch (status) {
    case 'Draft':
      return {
        label: 'Draft',
        textClass: 'text-[#5C564D]',
        dotColor: '#8B8378',
        surfaceClass: 'bg-[#F0ECE3]',
        borderClass: 'border-[#DFD9CE]',
        stepIndex: 0,
      };
    case 'Submitted':
      return {
        label: 'Submitted',
        textClass: 'text-[#24405B]',
        dotColor: '#24405B',
        surfaceClass: 'bg-[#EDF1F5]',
        borderClass: 'border-[#C9D6E2]',
        stepIndex: 1,
      };
    case 'Under Review':
      return {
        label: 'Under Review',
        textClass: 'text-[#8C6A2E]',
        dotColor: '#8C6A2E',
        surfaceClass: 'bg-[#F7F1E5]',
        borderClass: 'border-[#E2D2B2]',
        stepIndex: 2,
      };
    case 'Additional Information Required':
      return {
        label: 'Additional Info Required',
        textClass: 'text-[#7D2626]',
        dotColor: '#9C4221',
        surfaceClass: 'bg-[#FBF0EC]',
        borderClass: 'border-[#E5C5B8]',
        stepIndex: 2,
      };
    case 'Verification in Progress':
      return {
        label: 'Verification in Progress',
        textClass: 'text-[#24405B]',
        dotColor: '#24405B',
        surfaceClass: 'bg-[#EDF1F5]',
        borderClass: 'border-[#C9D6E2]',
        stepIndex: 3,
      };
    case 'Approved':
      return {
        label: 'Approved',
        textClass: 'text-[#14452F]',
        dotColor: '#14452F',
        surfaceClass: 'bg-[#EBF2EE]',
        borderClass: 'border-[#BCD1C4]',
        stepIndex: 4,
      };
    case 'Not Approved':
      return {
        label: 'Not Approved',
        textClass: 'text-[#7D2626]',
        dotColor: '#7D2626',
        surfaceClass: 'bg-[#F8ECEC]',
        borderClass: 'border-[#E2C2C2]',
        stepIndex: 4,
      };
    case 'Award Processing':
      return {
        label: 'Award Processing',
        textClass: 'text-[#24405B]',
        dotColor: '#24405B',
        surfaceClass: 'bg-[#EDF1F5]',
        borderClass: 'border-[#C9D6E2]',
        stepIndex: 5,
      };
    case 'Payment Completed':
      return {
        label: 'Payment Completed',
        textClass: 'text-[#14452F]',
        dotColor: '#14452F',
        surfaceClass: 'bg-[#EBF2EE]',
        borderClass: 'border-[#BCD1C4]',
        stepIndex: 6,
      };
  }
}
