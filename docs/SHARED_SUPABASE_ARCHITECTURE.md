# Shared Supabase Architecture — Read Before Making Database Changes

This project (**Civic Meridian Grant Foundation**) intentionally shares the Supabase PostgreSQL project **`Invitation-Homes`** (project ref: `poqgtsltsziuwvzskgth`, region: `us-east-1`) with other active applications using **strict PostgreSQL schema isolation**.

> **STOP — Do not run migrations in `public` for this project.**
> `public.applications` and `public.email_logs` already belong to another production application (**Invitation Homes / Progress Residential**).

---

## Schema Map Inside `poqgtsltsziuwvzskgth`

```text
┌────────────────────────────────────────────────────────────────────────────┐
│                Supabase Project: Invitation-Homes (us-east-1)              │
│                    Ref: poqgtsltsziuwvzskgth                               │
├───────────────────┬────────────────────┬─────────────────┬─────────────────┤
│  `public` schema  │   `mba` schema     │ `pipeline`      │  `cmgf` schema  │
│  (86 tables)      │   (5 tables)       │ (4 tables)      │  (15 tables)    │
├───────────────────┼────────────────────┼─────────────────┼─────────────────┤
│ Owner:            │ Owner:             │ Owner:          │ Owner:          │
│ Invitation Homes  │ Media Bulk         │ Property        │ Civic Meridian  │
│ & Progress Res.   │ Archiver (IG bulk  │ Importer        │ Grant           │
│                   │ downloader)        │ Pipeline        │ Foundation      │
│                   │                    │                 │ (THIS REPO)     │
├───────────────────┼────────────────────┼─────────────────┼─────────────────┤
│ Collides on:      │ Tables:            │ DO NOT TOUCH    │ Storage Bucket: │
│ · applications    │ · bookmarks        │                 │ cmgf-documents  │
│ · email_logs      │ · credentials      │                 │ (private, 5 MB) │
│                   │ · downloaded       │                 │                 │
│ 43 Edge Functions │ · fetched_profiles │                 │ PostgREST API:  │
│ 6 Storage Buckets │ · studio_state     │                 │ .schema('cmgf') │
└───────────────────┴────────────────────┴─────────────────┴─────────────────┘
```

### PostgREST Exposed Schemas

```text
public,graphql_public,mba,cmgf
```

If you ever update PostgREST exposed schemas in Supabase Dashboard → API Settings, **always keep all four entries** (`public`, `graphql_public`, `mba`, `cmgf`).

---

## Strict Isolation Rules for Future Developers

1. **Always prefix every SQL object with `cmgf.`** — tables, functions, triggers, indexes, and policies.
2. **Never use `.from('applications')` without `.schema('cmgf')`** — always use the configured helper (`cmgfDb()` in `src/lib/supabaseClient.ts`), which binds `.schema('cmgf')` globally.
3. **Never add unconditional triggers on `auth.users`.** Because Supabase Auth is project-wide, `auth.users` also stores users from Invitation Homes and `mba`. Civic Meridian creates `cmgf.profiles` rows strictly from the Civic Meridian application client/flow so other apps are unaffected.
4. **Never touch existing Storage buckets.** Civic Meridian exclusively uses **`cmgf-documents`** with RLS policies scoped strictly to `bucket_id = 'cmgf-documents'` and user folder prefix `<auth.uid()>/<application_id>/<filename>`.
5. **Never drop or overwrite `public`, `mba`, or `pipeline`.** All 86 `public` tables, 5 `mba` tables, 4 `pipeline` tables, 43 Edge Functions, and 6 legacy storage buckets must remain untouched.
6. **Grant Roles vs. Other App Roles.** Civic Meridian roles (`applicant`, `reviewer`, `admin`, `super_admin`) live solely inside `cmgf.profiles` and are checked solely by `cmgf.is_staff()` / `cmgf.is_admin()`.

---

## Promoting a User to Admin / Reviewer in `cmgf`

1. Have the user create an account on the Civic Meridian site (or sign in via Supabase Auth so their row exists in `auth.users` and `cmgf.profiles`).
2. Run in the Supabase SQL Editor:

```sql
update cmgf.profiles
set role = 'super_admin'
where email = 'your-admin-email@domain.com';
```

(Allowed roles: `'applicant'`, `'reviewer'`, `'admin'`, `'super_admin'`.)

---

## Storage Folder Convention (`cmgf-documents`)

```text
cmgf-documents/
  └── <auth.uid()>/
        └── <application_id>/
              └── <timestamp>-<safe_filename>
```

Applicants can read/write only objects inside their own `<auth.uid()>/` prefix. Staff (`cmgf.is_staff()`) can read and review any document inside `cmgf-documents`.

---

## Tables in `cmgf` (15 Total)

| Table | Purpose |
| :--- | :--- |
| `cmgf.profiles` | Applicant & staff accounts, roles (`applicant`, `reviewer`, `admin`, `super_admin`) |
| `cmgf.applications` | Grant records, unique `reference_number`, 9 lifecycle statuses, 24h SLA timestamps |
| `cmgf.application_details` | Personal, household, income, expenses, obligations, hardship narrative |
| `cmgf.funding_requests` | `$10,000–$50,000` request, category, itemized JSON costs, payment preference |
| `cmgf.documents` | Supporting file metadata linked to `cmgf-documents` bucket |
| `cmgf.application_reviews` | Internal rubric scores (1–5), verification flags, notes, recommendation |
| `cmgf.application_status_history` | Append-only chronological timeline of status changes |
| `cmgf.awards` | Approved award amounts, acceptance signature, masked payment destination |
| `cmgf.disbursements` | ACH / check payout ledger, tracking references, completion timestamps |
| `cmgf.notifications` | In-app applicant and reviewer notifications |
| `cmgf.email_logs` | Delivery audit log and rendered HTML previews for transactional emails |
| `cmgf.audit_logs` | Compliance log for staff mutations |
| `cmgf.program_settings` | Singleton grant pool budget, min/max bounds, SLA hours, intake flag |
| `cmgf.additional_info_requests` | Reviewer follow-up requests and inline applicant replies |
| `cmgf.contact_inquiries` | Public Contact Us form submissions |
