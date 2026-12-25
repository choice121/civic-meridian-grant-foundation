-- =============================================================================
-- Civic Meridian Grant Foundation (CMGF)
-- ISOLATED PostgreSQL Schema Migration — Schema: `cmgf`
-- =============================================================================
-- IMPORTANT — SHARED SUPABASE PROJECT NOTICE:
-- This migration targets the shared Supabase project `Invitation-Homes`
-- (`poqgtsltsziuwvzskgth`), which ALSO hosts:
--   - `public` schema  -> Invitation Homes / Progress Residential (86 tables)
--   - `mba` schema     -> Media Bulk Archiver / Instagram downloader (5 tables)
--   - `pipeline` schema -> Property pipeline importer (4 tables)
--
-- SAFETY GUARANTEES:
--   1. ALL CMGF objects live exclusively inside the `cmgf` schema.
--   2. ZERO objects in `public`, `mba`, or `pipeline` are altered or dropped.
--   3. ZERO triggers are attached to shared `auth.users`.
--   4. Storage uses its own dedicated private bucket `cmgf-documents`.
-- =============================================================================

create schema if not exists cmgf;

-- Expose clean grants so PostgREST can serve `cmgf` (enforced by RLS below)
grant usage on schema cmgf to anon, authenticated, service_role;

-- 1. PROFILES
create table if not exists cmgf.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  phone text not null default '',
  role text not null default 'applicant' check (role in ('applicant', 'reviewer', 'admin', 'super_admin')),
  email_verified boolean not null default false,
  state text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. APPLICATIONS
create table if not exists cmgf.applications (
  id uuid primary key default gen_random_uuid(),
  reference_number text not null unique,
  applicant_id uuid not null references cmgf.profiles(id) on delete cascade,
  status text not null default 'Draft' check (status in (
    'Draft', 'Submitted', 'Under Review', 'Additional Information Required',
    'Verification in Progress', 'Approved', 'Not Approved', 'Award Processing', 'Payment Completed'
  )),
  assigned_reviewer_id uuid references cmgf.profiles(id) on delete set null,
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
create table if not exists cmgf.application_details (
  application_id uuid primary key references cmgf.applications(id) on delete cascade,
  first_name text not null default '',
  last_name text not null default '',
  date_of_birth date,
  email text not null default '',
  mobile_number text not null default '',
  street_address text not null default '',
  city text not null default '',
  state text not null default '',
  zip_code text not null default '',
  household_size int not null default 1,
  dependents_count int not null default 0,
  employment_status text not null default '',
  occupation text not null default '',
  monthly_personal_income numeric(12,2) not null default 0,
  monthly_household_income numeric(12,2) not null default 0,
  monthly_housing_expense numeric(12,2) not null default 0,
  monthly_other_expenses numeric(12,2) not null default 0,
  financial_obligations text not null default '',
  financial_circumstances_summary text not null default '',
  reason_for_applying text not null default '',
  challenges_faced text not null default '',
  difference_funding_makes text not null default ''
);

-- 4. FUNDING_REQUESTS
create table if not exists cmgf.funding_requests (
  application_id uuid primary key references cmgf.applications(id) on delete cascade,
  requested_amount numeric(12,2) not null default 15000 check (requested_amount between 10000 and 50000),
  primary_category text not null default 'Housing Stability & Expenses',
  intended_use text not null default '',
  estimated_costs jsonb not null default '[]'::jsonb,
  amount_explanation text not null default '',
  expected_outcome text not null default '',
  payment_preference text not null default 'bank_transfer' check (payment_preference in ('bank_transfer', 'physical_check')),
  bank_institution_hint text,
  check_mailing_same_as_residential boolean not null default true,
  check_mailing_address text
);

-- 5. DOCUMENTS
create table if not exists cmgf.documents (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references cmgf.applications(id) on delete cascade,
  file_name text not null,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes <= 10485760),
  category text not null,
  review_status text not null default 'Pending' check (review_status in ('Pending', 'Verified', 'Needs Re-upload')),
  review_note text,
  storage_path text not null,
  uploaded_by uuid not null references cmgf.profiles(id) on delete cascade,
  request_id uuid,
  uploaded_at timestamptz not null default now()
);

-- 6. APPLICATION_REVIEWS
create table if not exists cmgf.application_reviews (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null unique references cmgf.applications(id) on delete cascade,
  reviewer_id uuid not null references cmgf.profiles(id),
  eligibility_verified boolean not null default false,
  financial_need_assessment text not null default '',
  funding_request_evaluation text not null default '',
  eligibility_score int check (eligibility_score between 1 and 5),
  need_score int check (need_score between 1 and 5),
  impact_score int check (impact_score between 1 and 5),
  recommendation text check (recommendation in ('Approve', 'Request Information', 'Decline')),
  recommended_amount numeric(12,2) default 0,
  internal_notes text not null default '',
  updated_at timestamptz not null default now()
);

-- 7. APPLICATION_STATUS_HISTORY
create table if not exists cmgf.application_status_history (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references cmgf.applications(id) on delete cascade,
  from_status text,
  to_status text not null,
  actor_id uuid references cmgf.profiles(id) on delete set null,
  actor_name text not null default '',
  actor_role text not null,
  public_note text not null default '',
  internal_note text,
  created_at timestamptz not null default now()
);

-- 8. AWARDS
create table if not exists cmgf.awards (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null unique references cmgf.applications(id) on delete cascade,
  applicant_id uuid not null references cmgf.profiles(id) on delete cascade,
  approved_amount numeric(12,2) not null check (approved_amount between 10000 and 50000),
  award_terms_summary text not null,
  approved_by uuid references cmgf.profiles(id) on delete set null,
  approved_at timestamptz not null default now(),
  accepted_at timestamptz,
  acceptance_signature text,
  payment_method text not null check (payment_method in ('bank_transfer', 'physical_check')),
  payment_details_submitted boolean not null default false,
  payment_destination_label text,
  routing_last4 text,
  account_last4 text,
  check_mailing_address text,
  status text not null default 'Pending Acceptance'
);

-- 9. DISBURSEMENTS
create table if not exists cmgf.disbursements (
  id uuid primary key default gen_random_uuid(),
  award_id uuid not null references cmgf.awards(id) on delete cascade,
  application_id uuid not null references cmgf.applications(id) on delete cascade,
  applicant_name text not null default '',
  reference_number text not null default '',
  amount numeric(12,2) not null,
  method text not null check (method in ('bank_transfer', 'physical_check')),
  destination_summary text not null,
  status text not null default 'Pending Verification' check (status in ('Pending Verification', 'Scheduled', 'Processing', 'Completed')),
  tracking_reference text,
  initiated_at timestamptz,
  completed_at timestamptz,
  updated_by text not null default ''
);

-- 10. NOTIFICATIONS
create table if not exists cmgf.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references cmgf.profiles(id) on delete cascade,
  application_id uuid references cmgf.applications(id) on delete cascade,
  title text not null,
  message text not null,
  category text not null default 'status',
  read_at timestamptz,
  created_at timestamptz not null default now()
);

-- 11. EMAIL_LOGS
create table if not exists cmgf.email_logs (
  id uuid primary key default gen_random_uuid(),
  application_id uuid references cmgf.applications(id) on delete set null,
  recipient_email text not null,
  recipient_name text not null,
  template_key text not null,
  subject text not null,
  html_preview text not null,
  status text not null default 'Logged (Preview)',
  provider text not null default 'local_queue',
  created_at timestamptz not null default now()
);

-- 12. AUDIT_LOGS
create table if not exists cmgf.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references cmgf.profiles(id) on delete set null,
  actor_name text not null default '',
  actor_role text not null,
  action text not null,
  entity_type text not null,
  entity_id text not null,
  summary text not null,
  created_at timestamptz not null default now()
);

-- 13. PROGRAM_SETTINGS
create table if not exists cmgf.program_settings (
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
  support_hours text not null default 'Monday–Friday, 8:00 AM – 6:00 PM ET',
  ach_processing_window text not null default '2–3 business days after award verification',
  check_processing_window text not null default '5–7 business days via tracked USPS Priority Mail',
  updated_at timestamptz not null default now()
);

-- 14. ADDITIONAL_INFO_REQUESTS
create table if not exists cmgf.additional_info_requests (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references cmgf.applications(id) on delete cascade,
  requested_by uuid references cmgf.profiles(id) on delete set null,
  requested_by_name text not null default '',
  title text not null,
  instructions text not null,
  due_date date,
  status text not null default 'Open' check (status in ('Open', 'Responded', 'Resolved')),
  applicant_response text,
  responded_at timestamptz,
  created_at timestamptz not null default now()
);

-- 15. CONTACT_INQUIRIES
create table if not exists cmgf.contact_inquiries (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null,
  phone text not null default '',
  topic text not null,
  reference_number text not null default '',
  message text not null,
  status text not null default 'New',
  created_at timestamptz not null default now()
);

-- INDEXES
create index if not exists idx_cmgf_applications_applicant on cmgf.applications(applicant_id);
create index if not exists idx_cmgf_applications_status on cmgf.applications(status);
create index if not exists idx_cmgf_documents_application on cmgf.documents(application_id);
create index if not exists idx_cmgf_status_history_app on cmgf.application_status_history(application_id, created_at desc);
create index if not exists idx_cmgf_notifications_user on cmgf.notifications(user_id, created_at desc);
create index if not exists idx_cmgf_info_requests_app on cmgf.additional_info_requests(application_id);

-- ISOLATED ROLE HELPER FUNCTIONS (scoped strictly to cmgf.profiles)
create or replace function cmgf.is_staff()
returns boolean language sql security definer stable set search_path = cmgf, public as $$
  select exists (
    select 1 from cmgf.profiles
    where id = auth.uid() and role in ('reviewer', 'admin', 'super_admin')
  );
$$;

create or replace function cmgf.is_admin()
returns boolean language sql security definer stable set search_path = cmgf, public as $$
  select exists (
    select 1 from cmgf.profiles
    where id = auth.uid() and role in ('admin', 'super_admin')
  );
$$;

create or replace function cmgf.owns_application(app_id uuid)
returns boolean language sql security definer stable set search_path = cmgf, public as $$
  select exists (
    select 1 from cmgf.applications
    where id = app_id and applicant_id = auth.uid()
  );
$$;

-- ENABLE ROW LEVEL SECURITY ON EVERY CMGF TABLE
alter table cmgf.profiles enable row level security;
alter table cmgf.applications enable row level security;
alter table cmgf.application_details enable row level security;
alter table cmgf.funding_requests enable row level security;
alter table cmgf.documents enable row level security;
alter table cmgf.application_reviews enable row level security;
alter table cmgf.application_status_history enable row level security;
alter table cmgf.awards enable row level security;
alter table cmgf.disbursements enable row level security;
alter table cmgf.notifications enable row level security;
alter table cmgf.email_logs enable row level security;
alter table cmgf.audit_logs enable row level security;
alter table cmgf.program_settings enable row level security;
alter table cmgf.additional_info_requests enable row level security;
alter table cmgf.contact_inquiries enable row level security;

-- GRANTS (table privileges gated strictly by RLS policies below)
grant select, insert, update, delete on all tables in schema cmgf to authenticated, service_role;
grant select on cmgf.program_settings to anon;
grant insert on cmgf.contact_inquiries to anon;
grant execute on function cmgf.is_staff(), cmgf.is_admin(), cmgf.owns_application(uuid) to anon, authenticated, service_role;

-- RLS POLICIES (Idempotent drop-then-create)
drop policy if exists "cmgf_profiles_select" on cmgf.profiles;
create policy "cmgf_profiles_select" on cmgf.profiles for select using (id = auth.uid() or cmgf.is_staff());
drop policy if exists "cmgf_profiles_insert_self" on cmgf.profiles;
create policy "cmgf_profiles_insert_self" on cmgf.profiles for insert with check (id = auth.uid() and role = 'applicant');
drop policy if exists "cmgf_profiles_update_self_or_admin" on cmgf.profiles;
create policy "cmgf_profiles_update_self_or_admin" on cmgf.profiles for update using (id = auth.uid() or cmgf.is_admin())
  with check ((id = auth.uid() and role = (select role from cmgf.profiles where id = auth.uid())) or cmgf.is_admin());

drop policy if exists "cmgf_applications_select" on cmgf.applications;
create policy "cmgf_applications_select" on cmgf.applications for select using (applicant_id = auth.uid() or cmgf.is_staff());
drop policy if exists "cmgf_applications_insert" on cmgf.applications;
create policy "cmgf_applications_insert" on cmgf.applications for insert with check (applicant_id = auth.uid());
drop policy if exists "cmgf_applications_update" on cmgf.applications;
create policy "cmgf_applications_update" on cmgf.applications for update using (
  (applicant_id = auth.uid() and status in ('Draft', 'Additional Information Required', 'Approved')) or cmgf.is_staff()
);

drop policy if exists "cmgf_details_all" on cmgf.application_details;
create policy "cmgf_details_all" on cmgf.application_details for all
  using (cmgf.owns_application(application_id) or cmgf.is_staff())
  with check (cmgf.owns_application(application_id) or cmgf.is_staff());

drop policy if exists "cmgf_funding_all" on cmgf.funding_requests;
create policy "cmgf_funding_all" on cmgf.funding_requests for all
  using (cmgf.owns_application(application_id) or cmgf.is_staff())
  with check (cmgf.owns_application(application_id) or cmgf.is_staff());

drop policy if exists "cmgf_documents_select" on cmgf.documents;
create policy "cmgf_documents_select" on cmgf.documents for select using (cmgf.owns_application(application_id) or cmgf.is_staff());
drop policy if exists "cmgf_documents_insert" on cmgf.documents;
create policy "cmgf_documents_insert" on cmgf.documents for insert with check (uploaded_by = auth.uid() and (cmgf.owns_application(application_id) or cmgf.is_staff()));
drop policy if exists "cmgf_documents_update_staff" on cmgf.documents;
create policy "cmgf_documents_update_staff" on cmgf.documents for update using (cmgf.is_staff());

drop policy if exists "cmgf_reviews_staff_only" on cmgf.application_reviews;
create policy "cmgf_reviews_staff_only" on cmgf.application_reviews for all using (cmgf.is_staff()) with check (cmgf.is_staff());

drop policy if exists "cmgf_history_select" on cmgf.application_status_history;
create policy "cmgf_history_select" on cmgf.application_status_history for select using (cmgf.owns_application(application_id) or cmgf.is_staff());
drop policy if exists "cmgf_history_insert" on cmgf.application_status_history;
create policy "cmgf_history_insert" on cmgf.application_status_history for insert with check (cmgf.owns_application(application_id) or cmgf.is_staff());

drop policy if exists "cmgf_awards_select" on cmgf.awards;
create policy "cmgf_awards_select" on cmgf.awards for select using (applicant_id = auth.uid() or cmgf.is_staff());
drop policy if exists "cmgf_awards_update" on cmgf.awards;
create policy "cmgf_awards_update" on cmgf.awards for update using (applicant_id = auth.uid() or cmgf.is_staff());
drop policy if exists "cmgf_awards_insert_staff" on cmgf.awards;
create policy "cmgf_awards_insert_staff" on cmgf.awards for insert with check (cmgf.is_staff());

drop policy if exists "cmgf_disbursements_select" on cmgf.disbursements;
create policy "cmgf_disbursements_select" on cmgf.disbursements for select using (cmgf.owns_application(application_id) or cmgf.is_staff());
drop policy if exists "cmgf_disbursements_insert" on cmgf.disbursements;
create policy "cmgf_disbursements_insert" on cmgf.disbursements for insert with check (cmgf.owns_application(application_id) or cmgf.is_staff());
drop policy if exists "cmgf_disbursements_update_staff" on cmgf.disbursements;
create policy "cmgf_disbursements_update_staff" on cmgf.disbursements for update using (cmgf.is_staff());

drop policy if exists "cmgf_notifications_select" on cmgf.notifications;
create policy "cmgf_notifications_select" on cmgf.notifications for select using (user_id = auth.uid() or cmgf.is_staff());
drop policy if exists "cmgf_notifications_update_own" on cmgf.notifications;
create policy "cmgf_notifications_update_own" on cmgf.notifications for update using (user_id = auth.uid());
drop policy if exists "cmgf_notifications_insert" on cmgf.notifications;
create policy "cmgf_notifications_insert" on cmgf.notifications for insert with check (auth.uid() is not null);

drop policy if exists "cmgf_email_logs_select_staff" on cmgf.email_logs;
create policy "cmgf_email_logs_select_staff" on cmgf.email_logs for select using (cmgf.is_staff());
drop policy if exists "cmgf_email_logs_insert_auth" on cmgf.email_logs;
create policy "cmgf_email_logs_insert_auth" on cmgf.email_logs for insert with check (auth.uid() is not null);

drop policy if exists "cmgf_audit_logs_select_staff" on cmgf.audit_logs;
create policy "cmgf_audit_logs_select_staff" on cmgf.audit_logs for select using (cmgf.is_staff());
drop policy if exists "cmgf_audit_logs_insert_staff" on cmgf.audit_logs;
create policy "cmgf_audit_logs_insert_staff" on cmgf.audit_logs for insert with check (cmgf.is_staff());

drop policy if exists "cmgf_program_settings_public_read" on cmgf.program_settings;
create policy "cmgf_program_settings_public_read" on cmgf.program_settings for select using (true);
drop policy if exists "cmgf_program_settings_admin_write" on cmgf.program_settings;
create policy "cmgf_program_settings_admin_write" on cmgf.program_settings for update using (cmgf.is_admin());

drop policy if exists "cmgf_info_requests_select" on cmgf.additional_info_requests;
create policy "cmgf_info_requests_select" on cmgf.additional_info_requests for select using (cmgf.owns_application(application_id) or cmgf.is_staff());
drop policy if exists "cmgf_info_requests_update" on cmgf.additional_info_requests;
create policy "cmgf_info_requests_update" on cmgf.additional_info_requests for update using (cmgf.owns_application(application_id) or cmgf.is_staff());
drop policy if exists "cmgf_info_requests_insert_staff" on cmgf.additional_info_requests;
create policy "cmgf_info_requests_insert_staff" on cmgf.additional_info_requests for insert with check (cmgf.is_staff());

drop policy if exists "cmgf_contact_inquiries_public_insert" on cmgf.contact_inquiries;
create policy "cmgf_contact_inquiries_public_insert" on cmgf.contact_inquiries for insert with check (true);
drop policy if exists "cmgf_contact_inquiries_staff_read" on cmgf.contact_inquiries;
create policy "cmgf_contact_inquiries_staff_read" on cmgf.contact_inquiries for select using (cmgf.is_staff());

-- SEED SINGLETON PROGRAM SETTINGS (Idempotent)
insert into cmgf.program_settings (id)
values ('default')
on conflict (id) do nothing;

-- DEDICATED PRIVATE STORAGE BUCKET (`cmgf-documents`)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'cmgf-documents',
  'cmgf-documents',
  false,
  5242880,
  array['application/pdf', 'image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do nothing;

-- SCOPED STORAGE POLICIES (Strictly isolated to bucket_id = 'cmgf-documents')
drop policy if exists "cmgf_storage_select" on storage.objects;
create policy "cmgf_storage_select" on storage.objects for select
  using (
    bucket_id = 'cmgf-documents'
    and (
      cmgf.is_staff()
      or (storage.foldername(name))[1] = auth.uid()::text
    )
  );

drop policy if exists "cmgf_storage_insert" on storage.objects;
create policy "cmgf_storage_insert" on storage.objects for insert
  with check (
    bucket_id = 'cmgf-documents'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "cmgf_storage_delete" on storage.objects;
create policy "cmgf_storage_delete" on storage.objects for delete
  using (
    bucket_id = 'cmgf-documents'
    and (cmgf.is_staff() or (storage.foldername(name))[1] = auth.uid()::text)
  );
