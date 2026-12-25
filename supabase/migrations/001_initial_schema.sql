-- Civic Meridian Grant Foundation
-- Supabase PostgreSQL Initial Schema & Row Level Security (RLS) Migration
-- Covers all 13 core entities + contact_inquiries + additional_info_requests

create extension if not exists "pgcrypto";

-- 1. PROFILES
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  phone text default '',
  role text not null default 'applicant' check (role in ('applicant', 'reviewer', 'admin', 'super_admin')),
  email_verified boolean not null default false,
  state char(2) default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. APPLICATIONS
create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  reference_number text not null unique,
  applicant_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'Draft' check (status in (
    'Draft', 'Submitted', 'Under Review', 'Additional Information Required',
    'Verification in Progress', 'Approved', 'Not Approved', 'Award Processing', 'Payment Completed'
  )),
  assigned_reviewer_id uuid references public.profiles(id) on delete set null,
  current_step int not null default 1 check (current_step between 1 and 7),
  certified boolean not null default false,
  certified_at timestamptz,
  submitted_at timestamptz,
  sla_due_at timestamptz,
  decision_at timestamptz,
  decision_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. APPLICATION_DETAILS
create table if not exists public.application_details (
  application_id uuid primary key references public.applications(id) on delete cascade,
  first_name text not null,
  last_name text not null,
  date_of_birth date,
  email text not null,
  mobile_number text not null,
  street_address text not null,
  city text not null,
  state char(2) not null,
  zip_code text not null,
  household_size int not null default 1,
  dependents_count int not null default 0,
  employment_status text default '',
  occupation text default '',
  monthly_personal_income numeric(12,2) not null default 0,
  monthly_household_income numeric(12,2) not null default 0,
  monthly_housing_expense numeric(12,2) not null default 0,
  monthly_other_expenses numeric(12,2) not null default 0,
  financial_obligations text default '',
  financial_circumstances_summary text default '',
  reason_for_applying text default '',
  challenges_faced text default '',
  difference_funding_makes text default ''
);

-- 4. FUNDING_REQUESTS
create table if not exists public.funding_requests (
  application_id uuid primary key references public.applications(id) on delete cascade,
  requested_amount numeric(12,2) not null check (requested_amount between 10000 and 50000),
  primary_category text not null,
  intended_use text not null,
  estimated_costs jsonb not null default '[]'::jsonb,
  amount_explanation text not null,
  expected_outcome text not null,
  payment_preference text not null check (payment_preference in ('bank_transfer', 'physical_check')),
  bank_institution_hint text,
  check_mailing_same_as_residential boolean default true,
  check_mailing_address text
);

-- 5. DOCUMENTS
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications(id) on delete cascade,
  file_name text not null,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes <= 10485760),
  category text not null,
  review_status text not null default 'Pending' check (review_status in ('Pending', 'Verified', 'Needs Re-upload')),
  review_note text,
  storage_path text not null,
  uploaded_by uuid not null references public.profiles(id),
  request_id uuid,
  uploaded_at timestamptz not null default now()
);

-- 6. APPLICATION_REVIEWS
create table if not exists public.application_reviews (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null unique references public.applications(id) on delete cascade,
  reviewer_id uuid not null references public.profiles(id),
  eligibility_verified boolean not null default false,
  financial_need_assessment text default '',
  funding_request_evaluation text default '',
  eligibility_score int check (eligibility_score between 1 and 5),
  need_score int check (need_score between 1 and 5),
  impact_score int check (impact_score between 1 and 5),
  recommendation text check (recommendation in ('Approve', 'Request Information', 'Decline')),
  recommended_amount numeric(12,2) default 0,
  internal_notes text default '',
  updated_at timestamptz not null default now()
);

-- 7. APPLICATION_STATUS_HISTORY
create table if not exists public.application_status_history (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications(id) on delete cascade,
  from_status text,
  to_status text not null,
  actor_id uuid references public.profiles(id),
  actor_role text not null,
  public_note text not null default '',
  internal_note text default '',
  created_at timestamptz not null default now()
);

-- 8. AWARDS
create table if not exists public.awards (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null unique references public.applications(id) on delete cascade,
  applicant_id uuid not null references public.profiles(id),
  approved_amount numeric(12,2) not null check (approved_amount between 10000 and 50000),
  award_terms_summary text not null,
  approved_by uuid not null references public.profiles(id),
  approved_at timestamptz not null default now(),
  accepted_at timestamptz,
  acceptance_signature text,
  payment_method text not null check (payment_method in ('bank_transfer', 'physical_check')),
  payment_details_submitted boolean not null default false,
  payment_destination_label text,
  status text not null default 'Pending Acceptance'
);

-- 9. DISBURSEMENTS
create table if not exists public.disbursements (
  id uuid primary key default gen_random_uuid(),
  award_id uuid not null references public.awards(id) on delete cascade,
  application_id uuid not null references public.applications(id) on delete cascade,
  amount numeric(12,2) not null,
  method text not null check (method in ('bank_transfer', 'physical_check')),
  destination_summary text not null,
  status text not null default 'Pending Verification' check (status in ('Pending Verification', 'Scheduled', 'Processing', 'Completed')),
  tracking_reference text,
  initiated_at timestamptz,
  completed_at timestamptz,
  updated_by uuid references public.profiles(id)
);

-- 10. NOTIFICATIONS
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  application_id uuid references public.applications(id) on delete cascade,
  title text not null,
  message text not null,
  category text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

-- 11. EMAIL_LOGS
create table if not exists public.email_logs (
  id uuid primary key default gen_random_uuid(),
  application_id uuid references public.applications(id) on delete set null,
  recipient_email text not null,
  recipient_name text not null,
  template_key text not null,
  subject text not null,
  html_preview text not null,
  status text not null,
  provider text not null,
  created_at timestamptz not null default now()
);

-- 12. AUDIT_LOGS
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id),
  actor_role text not null,
  action text not null,
  entity_type text not null,
  entity_id text not null,
  summary text not null,
  created_at timestamptz not null default now()
);

-- 13. PROGRAM_SETTINGS
create table if not exists public.program_settings (
  id text primary key default 'default',
  organization_name text not null default 'Civic Meridian Grant Foundation',
  program_name text not null default 'National Direct Cash Grant Program',
  annual_funding_pool numeric(14,2) not null default 5000000,
  min_grant_amount numeric(12,2) not null default 10000,
  max_grant_amount numeric(12,2) not null default 50000,
  intake_open boolean not null default true,
  review_sla_hours int not null default 24,
  support_email text not null default 'grants@civicmeridian.org',
  support_phone text not null default '(800) 555-0194',
  mailing_address text not null default '1420 Meridian Plaza, Suite 400, Washington, DC 20005',
  updated_at timestamptz not null default now()
);

-- ADDITIONAL INFO REQUESTS & CONTACT INQUIRIES
create table if not exists public.additional_info_requests (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications(id) on delete cascade,
  requested_by uuid references public.profiles(id),
  title text not null,
  instructions text not null,
  due_date date,
  status text not null default 'Open' check (status in ('Open', 'Responded', 'Resolved')),
  applicant_response text,
  responded_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.contact_inquiries (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null,
  phone text default '',
  topic text not null,
  reference_number text default '',
  message text not null,
  status text not null default 'New',
  created_at timestamptz not null default now()
);

-- INDEXES
create index if not exists idx_applications_applicant on public.applications(applicant_id);
create index if not exists idx_applications_status on public.applications(status);
create index if not exists idx_documents_application on public.documents(application_id);
create index if not exists idx_status_history_app on public.application_status_history(application_id, created_at desc);
create index if not exists idx_notifications_user on public.notifications(user_id, created_at desc);

-- HELPER ROLE FUNCTION
create or replace function public.is_staff()
returns boolean language sql security definer stable as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('reviewer', 'admin', 'super_admin')
  );
$$;

-- ENABLE ROW LEVEL SECURITY
alter table public.profiles enable row level security;
alter table public.applications enable row level security;
alter table public.application_details enable row level security;
alter table public.funding_requests enable row level security;
alter table public.documents enable row level security;
alter table public.application_reviews enable row level security;
alter table public.application_status_history enable row level security;
alter table public.awards enable row level security;
alter table public.disbursements enable row level security;
alter table public.notifications enable row level security;
alter table public.email_logs enable row level security;
alter table public.audit_logs enable row level security;
alter table public.program_settings enable row level security;
alter table public.additional_info_requests enable row level security;
alter table public.contact_inquiries enable row level security;

-- POLICIES (Key Examples — Staff Read/Write vs Applicant Own-Record Isolation)
create policy "profiles_self_read" on public.profiles for select using (id = auth.uid() or public.is_staff());
create policy "applications_select_own_or_staff" on public.applications for select using (applicant_id = auth.uid() or public.is_staff());
create policy "applications_insert_own" on public.applications for insert with check (applicant_id = auth.uid());
create policy "applications_update_own_draft_or_staff" on public.applications for update using (
  (applicant_id = auth.uid() and status in ('Draft', 'Additional Information Required')) or public.is_staff()
);
create policy "reviews_staff_only" on public.application_reviews for all using (public.is_staff());
create policy "audit_logs_staff_read" on public.audit_logs for select using (public.is_staff());
create policy "program_settings_public_read" on public.program_settings for select using (true);
create policy "program_settings_admin_write" on public.program_settings for update using (
  exists (select 1 from public.profiles where id = auth.uid() and role in ('admin', 'super_admin'))
);
create policy "contact_inquiries_public_insert" on public.contact_inquiries for insert with check (true);
create policy "contact_inquiries_staff_read" on public.contact_inquiries for select using (public.is_staff());
