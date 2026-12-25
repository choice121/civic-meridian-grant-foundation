export type UserRole = 'applicant' | 'reviewer' | 'admin' | 'super_admin';

export type ApplicationStatus =
  | 'Draft'
  | 'Submitted'
  | 'Under Review'
  | 'Additional Information Required'
  | 'Verification in Progress'
  | 'Approved'
  | 'Not Approved'
  | 'Award Processing'
  | 'Payment Completed';

export type PaymentMethod = 'bank_transfer' | 'physical_check';

export type FundingCategory =
  | 'Housing Stability & Expenses'
  | 'Outstanding Bills & Financial Relief'
  | 'Transportation & Vehicle Needs'
  | 'Education, Training & Career'
  | 'Small Business Launch or Expansion'
  | 'Family & Household Needs'
  | 'Emergency Financial Situation'
  | 'Relocation & Rebuilding'
  | 'Personal Development & Advancement'
  | 'Other Meaningful Purpose';

export type DocumentCategory =
  | 'Government ID'
  | 'Income Verification'
  | 'Housing / Utility Statement'
  | 'Cost Estimate / Quote'
  | 'Business or Education Plan'
  | 'Hardship Supporting Letter'
  | 'Requested Follow-Up';

export type DocumentReviewStatus = 'Pending' | 'Verified' | 'Needs Re-upload';

export type DisbursementStatus = 'Pending Verification' | 'Scheduled' | 'Processing' | 'Completed';

export type EmailTemplateKey =
  | 'welcome_account'
  | 'email_verification'
  | 'application_submitted'
  | 'reference_confirmation'
  | 'status_update'
  | 'additional_info_required'
  | 'decision_approved'
  | 'decision_not_approved'
  | 'award_accepted'
  | 'payment_update';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  role: UserRole;
  email_verified: boolean;
  password_hash?: string;
  state: string;
  created_at: string;
  updated_at: string;
}

export interface CostLineItem {
  id: string;
  label: string;
  amount: number;
  notes: string;
}

export interface ApplicationDetails {
  application_id: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  email: string;
  mobile_number: string;
  street_address: string;
  city: string;
  state: string;
  zip_code: string;
  household_size: number;
  dependents_count: number;
  employment_status: string;
  occupation: string;
  monthly_personal_income: number;
  monthly_household_income: number;
  monthly_housing_expense: number;
  monthly_other_expenses: number;
  financial_obligations: string;
  financial_circumstances_summary: string;
  reason_for_applying: string;
  challenges_faced: string;
  difference_funding_makes: string;
}

export interface FundingRequest {
  application_id: string;
  requested_amount: number;
  primary_category: FundingCategory;
  intended_use: string;
  estimated_costs: CostLineItem[];
  amount_explanation: string;
  expected_outcome: string;
  payment_preference: PaymentMethod;
  bank_institution_hint?: string;
  check_mailing_same_as_residential?: boolean;
  check_mailing_address?: string;
}

export interface GrantDocument {
  id: string;
  application_id: string;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  category: DocumentCategory;
  review_status: DocumentReviewStatus;
  review_note?: string;
  storage_url: string;
  uploaded_by: string;
  request_id?: string | null;
  uploaded_at: string;
}

export interface AdditionalInfoRequest {
  id: string;
  application_id: string;
  requested_by: string;
  requested_by_name: string;
  title: string;
  instructions: string;
  due_date: string;
  status: 'Open' | 'Responded' | 'Resolved';
  applicant_response?: string;
  responded_at?: string | null;
  created_at: string;
}

export interface ApplicationReview {
  id: string;
  application_id: string;
  reviewer_id: string;
  reviewer_name: string;
  eligibility_verified: boolean;
  financial_need_assessment: string;
  funding_request_evaluation: string;
  eligibility_score: number; // 1-5 internal rubric
  need_score: number; // 1-5 internal rubric
  impact_score: number; // 1-5 internal rubric
  recommendation: 'Approve' | 'Request Information' | 'Decline';
  recommended_amount: number;
  internal_notes: string;
  updated_at: string;
}

export interface ApplicationStatusHistory {
  id: string;
  application_id: string;
  from_status: ApplicationStatus | null;
  to_status: ApplicationStatus;
  actor_id: string;
  actor_name: string;
  actor_role: UserRole;
  public_note: string;
  internal_note?: string;
  created_at: string;
}

export interface Award {
  id: string;
  application_id: string;
  applicant_id: string;
  approved_amount: number;
  award_terms_summary: string;
  approved_by: string;
  approved_at: string;
  accepted_at: string | null;
  acceptance_signature: string | null;
  payment_method: PaymentMethod;
  payment_details_submitted: boolean;
  payment_destination_label: string | null; // Masked e.g. "Chase Bank ••••4821" or mailing address summary
  routing_last4?: string | null;
  account_last4?: string | null;
  check_mailing_address?: string | null;
  status: 'Pending Acceptance' | 'Accepted' | 'Payment Info Submitted' | 'Processing' | 'Disbursed';
}

export interface Disbursement {
  id: string;
  award_id: string;
  application_id: string;
  applicant_name: string;
  reference_number: string;
  amount: number;
  method: PaymentMethod;
  destination_summary: string;
  status: DisbursementStatus;
  tracking_reference: string | null;
  initiated_at: string | null;
  completed_at: string | null;
  updated_by: string;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  application_id: string | null;
  title: string;
  message: string;
  category: 'status' | 'action_required' | 'award' | 'payment' | 'system';
  read_at: string | null;
  created_at: string;
}

export interface EmailLog {
  id: string;
  application_id: string | null;
  recipient_email: string;
  recipient_name: string;
  template_key: EmailTemplateKey;
  subject: string;
  html_preview: string;
  status: 'Logged (Preview)' | 'Sent' | 'Failed';
  provider: 'google_apps_script' | 'local_queue';
  created_at: string;
}

export interface AuditLog {
  id: string;
  actor_id: string;
  actor_name: string;
  actor_role: UserRole;
  action: string;
  entity_type: string;
  entity_id: string;
  summary: string;
  created_at: string;
}

export interface ProgramSettings {
  id: string;
  organization_name: string;
  program_name: string;
  annual_funding_pool: number;
  min_grant_amount: number;
  max_grant_amount: number;
  intake_open: boolean;
  review_sla_hours: number;
  support_email: string;
  support_phone: string;
  mailing_address: string;
  support_hours: string;
  ach_processing_window: string;
  check_processing_window: string;
  updated_at: string;
}

export interface ContactInquiry {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  topic: string;
  reference_number: string;
  message: string;
  status: 'New' | 'In Progress' | 'Resolved';
  created_at: string;
}

export interface ApplicationRecord {
  id: string;
  reference_number: string;
  applicant_id: string;
  status: ApplicationStatus;
  assigned_reviewer_id: string | null;
  assigned_reviewer_name: string | null;
  current_step: number;
  certified: boolean;
  certified_at: string | null;
  submitted_at: string | null;
  sla_due_at: string | null;
  decision_at: string | null;
  decision_reason: string | null;
  created_at: string;
  updated_at: string;
  details: ApplicationDetails;
  funding_request: FundingRequest;
  documents: GrantDocument[];
  info_requests: AdditionalInfoRequest[];
  review: ApplicationReview | null;
  status_history: ApplicationStatusHistory[];
  award: Award | null;
  disbursement: Disbursement | null;
}

export interface PlatformSnapshot {
  settings: ProgramSettings;
  applications: ApplicationRecord[];
  profiles: Profile[];
  notifications: NotificationItem[];
  email_logs: EmailLog[];
  audit_logs: AuditLog[];
  contact_inquiries: ContactInquiry[];
  backend_mode: 'express_json' | 'supabase';
}

export const ALL_APPLICATION_STATUSES: ApplicationStatus[] = [
  'Draft',
  'Submitted',
  'Under Review',
  'Additional Information Required',
  'Verification in Progress',
  'Approved',
  'Not Approved',
  'Award Processing',
  'Payment Completed',
];

export const FUNDING_CATEGORIES: FundingCategory[] = [
  'Housing Stability & Expenses',
  'Outstanding Bills & Financial Relief',
  'Transportation & Vehicle Needs',
  'Education, Training & Career',
  'Small Business Launch or Expansion',
  'Family & Household Needs',
  'Emergency Financial Situation',
  'Relocation & Rebuilding',
  'Personal Development & Advancement',
  'Other Meaningful Purpose',
];

export const DOCUMENT_CATEGORIES: DocumentCategory[] = [
  'Government ID',
  'Income Verification',
  'Housing / Utility Statement',
  'Cost Estimate / Quote',
  'Business or Education Plan',
  'Hardship Supporting Letter',
  'Requested Follow-Up',
];

export const US_STATES = [
  'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'DC', 'FL', 'GA', 'HI', 'ID', 'IL', 'IN', 'IA',
  'KS', 'KY', 'LA', 'ME', 'MD', 'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ', 'NM',
  'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC', 'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA',
  'WV', 'WI', 'WY',
] as const;

export const EMPLOYMENT_STATUS_OPTIONS = [
  'Employed Full-Time',
  'Employed Part-Time',
  'Self-Employed / Small Business Owner',
  'Unemployed — Seeking Work',
  'Student / In Training',
  'Retired / Fixed Income',
  'Unable to Work / Medical Leave',
  'Caregiver / Homemaker',
] as const;
