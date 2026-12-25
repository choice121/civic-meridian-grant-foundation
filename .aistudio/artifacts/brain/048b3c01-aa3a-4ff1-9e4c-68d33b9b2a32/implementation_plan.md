# Civic Meridian Grant Foundation — Implementation Plan

A complete, cohesive platform for the **Civic Meridian Grant Foundation**, a single flagship national direct cash grant program offering **$10,000 to $50,000** in year-round financial assistance to individuals across the United States. The product unifies an editorial public website, a mobile-optimized 7-step grant application system, a full-lifecycle applicant portal, and an internal administration & review console backed by persistent multi-role storage.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> **Confirmed Phase 1 Choices**
> - **Organization Name**: Civic Meridian Grant Foundation
> - **Visual Direction**: Warm civic editorial with deep forest green (`#14452F`), archival warm paper (`#FAF8F4`), antique brass accents, and serif display headlines (`Fraunces` + `Public Sans` + `IBM Plex Mono`).
> - **Database & Stack Choice ("2 with superbase")**: Build the working live application in **React + Vite + Express + TypeScript** using **Firebase Firestore & Authentication** for immediate cloud persistence inside this environment, **paired with a Supabase-compatible repository adapter layer and complete PostgreSQL schema + Row Level Security (RLS) migrations** so you can connect a live Supabase project at any time by supplying `SUPABASE_URL` / `SUPABASE_ANON_KEY`.
> - **Initial Build Scope**: Full public website (all core and legal/policy pages), 7-step application wizard, applicant portal with award & disbursement tracking, and internal administration dashboard.

> [!NOTE]
> **Platform Adaptation & Optional External Services**
> - **Astro vs. React + Vite + Express**: Because this environment runs Vite + React + Express, public pages are delivered as clean, SEO-ready, fast-loading editorial routes inside the React app (with synchronized `<title>`, OpenGraph meta tags, and semantic HTML structure) instead of Astro.
> - **Authentication Default**: Firebase provisioning configures **Google Sign-In** automatically. If you want standard email/password registration alongside Google Sign-In, you can enable the Email/Password provider in Firebase Console after setup—our UI will cleanly support Google Sign-In immediately and guide email/password activation if selected.
> - **Supabase, Google Apps Script, Turnstile, Google Places, PostHog & Sentry**: We will build clean, modular integration hooks and environment-variable templates (no hardcoded keys or API-key settings UI) plus production-ready **Supabase SQL migrations**, **Google Apps Script email sender script** with 9 branded HTML email templates, and **Vitest / Playwright** starter specs ready for your external accounts. Until external email/webhook credentials are set, outbound emails are logged safely to the database `email_logs` collection and previewable in the Admin Console.
> - **Next Step After Approval**: Once you approve this plan, I will open the **Firebase Setup** confirmation UI so we can provision the database and authentication before building the application.

---

## 1. Overview & Core Concept

- **What It Does**: Operates one dedicated direct cash grant program ($10,000–$50,000, nationwide U.S., year-round, hardship recovery and life advancement, paid via bank transfer or physical check). Applicants explore the program, create an account, complete and autosave a 7-step application with document uploads, track progress through a 24-hour target review workflow, accept approved awards, submit disbursement instructions, and follow payment completion. Staff manage reviews, document verification, status transitions, funding allocations, disbursements, and communications from a dedicated internal workspace.
- **Target Audience**:
  - *Applicants*: U.S. individuals facing financial hardship, housing/bill/transportation challenges, emergencies, or pursuing education, career training, relocation, or small business growth—many applying from mobile phones.
  - *Reviewers & Administrators*: Foundation officers reviewing submissions within the 24-hour target window, requesting additional documentation, determining award amounts, tracking disbursements, and overseeing program funding budgets.
- **Key Value**: Removes the friction and clutter of grant directories or crowdfunding platforms—delivering a calm, dignified, transparent single-program grant institution where every step from first visit to completed payment feels unified and trustworthy.

---

## 2. User Experience & Visual Design

### Visual Identity & Theme

- **Aesthetic Direction**: *Warm Civic Editorial* — combining the historical weight and editorial restraint of an established philanthropic foundation (inspired by archival broadsheets and museum annual reports) with the clarity and precision of a modern financial operations console for the portals.
- **Color Palette (60-30-10 Distribution)**:
  - **60% Neutral Canvas**: `--background: #FAF8F4` (archival warm paper), `--surface: #FFFFFF` (crisp white elevated forms, tables, and portal cards).
  - **30% Structural Surfaces**: `--muted: #F0ECE3` (warm limestone band alternates and subtle utility bars), `--border: #DFD9CE` (1px hairline dividers), `--foreground: #1C1A17` (antique charcoal ink), `--muted-foreground: #5C564D` (accessible stone captions, ≥ 4.5:1 contrast).
  - **10% Accent Budget**: `--primary: #14452F` (deep civic forest green; hover `#0E3222`), `--accent: #8C6A2E` (antique brass for hairline highlights, step indices, and award callouts).
  - **Semantic Data States** *(always paired with explicit text labels and icons, never hue alone)*: Forest Green (`Approved`, `Payment Completed`), Amber Bronze (`Under Review`, `Additional Information Required`, `Verification in Progress`), Slate Navy (`Submitted`, `Award Processing`), Deep Burgundy (`Not Approved`), Warm Stone (`Draft`).
- **Typography & Hierarchy (2+1 Rule)**:
  - *Display & Editorial Headings*: **Fraunces** (soft optical-size serif, weights 400 & 600, `text-wrap: balance` to prevent orphan headline words).
  - *Body Prose, Forms & Portal UI*: **Public Sans** (purpose-built civic sans-serif, 15px–16px prose with 65–75ch reading measure and relaxed 1.65–1.75 leading).
  - *Data, Reference IDs & Financial Metrics*: **IBM Plex Mono** with `tabular-nums` strictly for application reference numbers (`CMGF-2026-XXXXX`), dollar amounts, dates, and table columns.
- **Anti-Slop & Structural Discipline**:
  - **Zero-Pill Metadata**: Dates, categories, eligibility labels, and statuses render as clean unboxed typographic text separated by `·` or subtle hairline indicators—never garish rounded capsule badges. Functional filter tabs use clean segmented `<button>` controls.
  - **Top Bar Contract (Public Site)**: Strictly one horizontal row with three zones:
    1. *Left*: Single-line serif wordmark `Civic Meridian` (`whitespace-nowrap shrink-0`).
    2. *Center*: Five concise single-line text links (`Program`, `Eligibility`, `How It Works`, `FAQ`, `About`) with subtle hover underlines.
    3. *Right*: One primary action button (`Apply Now`).
    - Quick access to **Applicant Portal**, **Admin Console**, and **Contact** lives cleanly in the hero operational utility strip and the structured institutional footer (plus mobile navigation drawer).
  - **Depth & Layout**: Single-elevation depth with 1px hairline borders rather than nested shadowed boxes, generous vertical whitespace, no thick left colored borders, no decorative pulsing dots, no ghost watermark text, and ≤ 15% mobile sticky header height.

### Editorial Image Asset Plan (Single Parallel Batch — 5 Slots)

All imagery will be generated locally via `generate_image` in a single batch with documentary editorial photography styling (warm natural window light, rich organic textures, 35mm Leica grade) and resilient styled fallbacks:

| Slot | Ratio | Subject & Role |
| :--- | :--- | :--- |
| Hero Editorial Banner | `16:9` | Sunlit American neighborhood porch and warm home interior in golden morning light—communicating stability and forward momentum. |
| Supported Area: Housing & Family | `4:3` | Quiet warm living room table with morning sunlight and keys—housing stability. |
| Supported Area: Small Business | `4:3` | Independent local craftsperson / café owner working calmly in a sunlit workshop. |
| Supported Area: Education & Career | `4:3` | Adult learner studying at a bright wooden desk with notebook and laptop. |
| About / Institutional Hall | `16:9` | Classic sunlit civic library reading room with timber shelves and warm stone arches. |

### Key Public & Authenticated Pages

1. **Public Website (Primary Product Focus)**:
   - **Homepage**: Exact headline *"Financial Support for Your Next Chapter."* and supporting statement, balanced split hero with featured photograph, operational utility ribbon (`$10,000–$50,000 · Nationwide U.S. · Year-Round · Bank Transfer or Check · Applicant Portal`), program overview, 10 supported funding purposes (housing, bills, transportation, education/career, small business, household needs, emergencies, relocation, personal development, other meaningful goals), eligibility snapshot, 7-step applicant journey, what to expect (24-hour target review transparency), expandable FAQ preview, prominent application call-to-action band, and full institutional footer.
   - **About Us**: Mission, founding principles, stewardship commitment, and operational transparency.
   - **Grant Program**: Deep-dive on the single flagship grant, funding range breakdown, disbursement methods, allowable uses, and application expectations.
   - **Eligibility**: Clear criteria checklist, interactive self-check eligibility helper, who the program serves, and common disqualifiers.
   - **How It Works**: Editorial 7-step journey from exploring the grant through award acceptance and disbursement completion.
   - **Frequently Asked Questions**: Searchable, category-filtered accordion covering requirements, funding amounts, purposes, 24-hour review timelines, payment methods, tracking, and reapplication.
   - **Contact Us**: Working inquiry form persisted to the backend/database, support hours, email/mailing details, and accessibility assistance.
   - **Institutional Policy & Reference Pages**: Complete, cohesive prose views for *Privacy Policy*, *Terms and Conditions*, *Grant Program Guidelines*, *Application Information*, *Accessibility*, and *Contact and Support*.

2. **7-Step Grant Application Wizard** *(Mobile-First, Autosave, Draft Recovery)*:
   - Persistent top step rail showing current chapter (`01 Personal` through `07 Review`) with save status indicator (`Saved just now` / `Saving...`) and smooth resume on return.
   - *Step 1 — Personal Information*: Legal name, DOB, email, mobile number, residential address (with optional Google Places autocomplete hook), state, ZIP, household size & dependents.
   - *Step 2 — Financial Circumstances*: Employment status, occupation, monthly personal & household income, major monthly expenses, financial obligations, summary narrative, plus automatic disposable-income calculation.
   - *Step 3 — Reason for Applying*: Guided narrative fields for current circumstances, financial challenges, why assistance is needed, and expected life impact.
   - *Step 4 — Funding Request*: Interactive `$10,000–$50,000` slider + numeric input, primary funding category, itemized cost breakdown builder (validating total matches requested amount), rationale, and expected outcome.
   - *Step 5 — Supporting Information*: Drag-and-drop / mobile camera document uploader for supporting files (pay stubs, bills, estimates, letters) storing file metadata and validated previews (safe size/type limits; never bloated base64 docs in Firestore).
   - *Step 6 — Payment Preference*: Accessible selection between **Bank Transfer (ACH)** and **Physical Check Delivery**, with dynamic confirmation fields and mailing/delivery explanation.
   - *Step 7 — Review & Submission*: Full structured summary with one-click section edit links, certification checkbox, Cloudflare Turnstile readiness slot, submission action generating a unique `CMGF-2026-XXXXX` reference number, and printable confirmation receipt view.

3. **Applicant Portal** *(Dedicated Workspace Canvas)*:
   - Overview card with welcome message, application reference number, current status (one of the 9 exact lifecycle statuses), 24-hour review target tracker, and next required action callout.
   - Vertical progress timeline pulling from `application_status_history`.
   - Full read-only application summary & uploaded documents vault (plus ability to upload new requested items).
   - **Additional Information Requests** panel allowing applicants to respond inline and attach follow-up documentation.
   - **Award & Payment Section** *(unlocked upon Approval)*: Approval notice, finalized award amount, award agreement acceptance signature box, payment method confirmation, secure bank transfer / check mailing details submission (stored safely in restricted sub-collection/fields), disbursement tracking (`Approved → Award Processing → Payment Completed`), and completion confirmation.
   - Notifications inbox and Profile & Account Settings.

4. **Internal Administration Dashboard** *(Separate Sidebar Console, RBAC-Protected)*:
   - Left sidebar navigation (`256px` desktop, collapsible mobile drawer) with institutional breadcrumb top bar.
   - **Overview**: KPI strip (Total Applications, Pending Review, 24h SLA Compliance, Approved Awards, Committed Funding, Completed Disbursements), interactive funding allocation progress bar, category breakdown chart, and recent activity queue.
   - **Applications & Review Queue**: Dense searchable/filterable table (status tabs, state, category, amount, reviewer assignment, date) with compact tabular rows.
   - **Application Review Detail Drawer/View**: Full applicant dossier, document review status (Verified / Needs Re-upload), structured assessment rubric (eligibility check, financial need evaluation, funding request justification), internal reviewer notes, reviewer assignment, **Request Additional Information** action, **Approve with Custom Award Amount**, and **Not Approved** controls (each atomically recording status history, audit log, applicant notification, and queued branded email log).
   - **Awards & Disbursements Ledger**: Manage award acceptances, verify payment instructions, advance disbursement state (`Pending Verification → Processing → Paid`), record transaction/check tracking reference, and update completed disbursements.
   - **Applicants Directory**: Searchable applicant records linked to application histories.
   - **Communications & Email Logs**: Send applicant messages and inspect rendered previews of all 9 branded HTML email templates queued/sent via Google Apps Script.
   - **Funding Allocations & Program Settings**: Adjust total annual grant pool budget, min/max grant bounds, active intake toggle, target review SLA hours, and check/ACH processing notes.
   - **Reporting & Analytics**: Program totals by state, category, status funnel, monthly applications, and downloadable CSV reports.
   - **Admin & Reviewer Accounts**: Role management (`Applicant`, `Reviewer`, `Admin`, `Super Admin`) with strict security rules.

### Interactive Feedback & Motion

- Routine hover/focus/tab transitions settle in `≤ 200ms` using compositor-only `transform` and `opacity` with smooth easing (`cubic-bezier(0.16, 1, 0.3, 1)`).
- Full WCAG AA focus rings, accessible Radix UI / shadcn-style dialogs, accordions, tabs, drawers, and toast notifications.
- Complete **populated, empty, loading (geometry-matched skeletons), validation error, and permission-denied** states across every portal and admin view.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1 — Single-App Multi-Area Architecture (Public / Portal / Admin) in React + Vite + Express**
  - *Chosen Approach*: Client-side routing via clean path-based navigation separating the editorial Public Site shell, the 7-step Application Wizard, the Applicant Portal, and the Admin Sidebar Console, supported by an Express backend (`server.ts`) for email webhook proxying, document handling, health/config checks, and validation helpers.
  - *Why*: Delivers zero-friction transitions from reading the homepage to applying, tracking, and reviewing—while running natively inside this AI Studio environment with fast builds and Express API support.
  - *Alternatives Considered*: Separate Astro + multi-repo deployment (unsupported directly in this single Vite container, though content sections remain cleanly separated for future Astro migration if ever desired).

- **Decision 2 — Live Firebase Firestore + Modular Supabase PostgreSQL Compatibility Layer**
  - *Chosen Approach*: Implement a strict typed **Data Repository Interface** covering all 13 requested entities. The active runtime adapter connects to **Firebase Firestore & Auth** (provisioned via AI Studio setup with hardened security rules and role-based access). Alongside it, ship a **Supabase adapter** stub/implementation activated by `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`, plus complete **PostgreSQL DDL migration scripts & RLS policies** matching the exact 13 entity tables.
  - *Why*: Honors both the selected Firebase Firestore option for immediate live persistence and the explicit request for Supabase compatibility without fake mock databases.
  - *Alternatives Considered*: Pure `localStorage` mock (fails multi-user persistence, RBAC, and real account workflows).

- **Decision 3 — Modular Email Automation via Google Apps Script**
  - *Chosen Approach*: Route email dispatches through an Express endpoint (`/api/email/send`) using a pluggable `EmailProvider` interface defaulting to a **Google Apps Script Web App webhook** (configured via `GOOGLE_APPS_SCRIPT_WEBHOOK_URL` and shared secret header), storing every event and rendered HTML template preview inside `email_logs`. Also provide the complete deployable Google Apps Script `.gs` source code for all 9 branded email templates.
  - *Why*: Works reliably out-of-the-box with safe logging even before external credentials are configured, while allowing zero-redesign swapping to Resend, SendGrid, or Postmark later.

- **Decision 4 — Safe Document Metadata & Storage Strategy**
  - *Chosen Approach*: Enforce client & server file-type/size validation (PDF, PNG, JPG up to 5 MB), support live image/PDF previews via Express local upload storage / object URLs and Supabase Storage adapter when Supabase is enabled, while persisting clean compact metadata records inside the `documents` collection (respecting Firestore's 1 MB document limit and quota efficiency).
  - *Why*: Prevents Firestore quota bloat and runtime document size errors while delivering a realistic, complete document upload & preview experience.

- **Decision 5 — RBAC & First-Time Admin Access**
  - *Chosen Approach*: Roles (`applicant`, `reviewer`, `admin`, `super_admin`) are stored in `profiles` with strict Firestore security rules protecting PII, reviews, disbursements, and audit logs. Reviewers/admins never expose internal notes or other applicants' records to applicant accounts. During initial setup, the designated foundation administrator email or explicit bootstrap role check allows testing the full Admin Console smoothly without compromising public security rules.

---

## 4. Technical Architecture & Data Strategy

### System Architecture Diagram

```text
┌────────────────────────────────────────────────────────────────────────────┐
│                   CIVIC MERIDIAN GRANT FOUNDATION (SPA)                    │
│              React 19 · TypeScript · Tailwind v4 · shadcn/Radix            │
├──────────────────────┬───────────────────────┬─────────────────────────────┤
│   Public Editorial   │   Applicant System    │   Internal Admin Console    │
│  · Homepage          │  · 7-Step Wizard      │  · Overview & KPI Strip     │
│  · Program & About   │    (RHF + Zod +       │  · Review Queue & Rubric    │
│  · Eligibility Check │     Debounced Save)   │  · Document Verification    │
│  · How It Works (7)  │  · Portal Dashboard   │  · Awards & Disbursements   │
│  · FAQ & Contact     │  · Timeline & Docs    │  · Allocations & Settings   │
│  · 6 Policy Pages    │  · Award Acceptance   │  · Email Logs & Analytics   │
└──────────┬───────────┴───────────┬───────────┴──────────────┬──────────────┘
           │                       │                          │
           ▼                       ▼                          ▼
┌────────────────────────────────────────────────────────────────────────────┐
│               Typed Data Repository & Integration Layer                    │
│   Zod Schemas · Validation Sync · Analytics/Error Hooks (PostHog/Sentry)   │
└───────────────────┬────────────────────────────────────┬───────────────────┘
                    │                                    │
         ┌──────────▼──────────┐             ┌───────────▼──────────┐
         │  Active: Firebase   │             │  Express API Server  │
         │  Auth + Firestore   │             │     (server.ts)      │
         │  Hardened Rules     │             │  · /api/email/send   │
         │  (Enterprise Tier)  │             │  · /api/contact      │
         ├─────────────────────┤             │  · /api/upload       │
         │  Optional Adapter:  │             │  · /api/turnstile    │
         │  Supabase Postgres  │             │  · /api/health       │
         │  + Storage + RLS    │             └───────────┬──────────┘
         └─────────────────────┘                         │
                                                         ▼
                                             ┌──────────────────────┐
                                             │  Google Apps Script  │
                                             │  Webhook (9 Branded  │
                                             │  HTML Email Tmpts)   │
                                             └──────────────────────┘
```

### Data Model (13 Core Entities — Unified Across Firestore & Supabase SQL)

| Entity / Collection | Purpose & Key Relationships |
| :--- | :--- |
| `profiles` | Authenticated user accounts, contact info, role (`applicant`, `reviewer`, `admin`, `super_admin`), timestamps. |
| `applications` | Core grant record per submission: unique `reference_number` (`CMGF-2026-XXXXX`), `applicant_id`, `status` (9 lifecycle states), `assigned_reviewer_id`, `submitted_at`, `sla_due_at`, `decision_at`. |
| `application_details` | Personal, household, employment, income, monthly expenses, financial obligations, and hardship narrative linked to `application_id`. |
| `funding_requests` | Requested amount (`$10,000–$50,000`), funding category, itemized cost rows, rationale, expected outcome, payment preference (`bank_transfer` / `physical_check`). |
| `documents` | Supporting file metadata (`application_id`, `file_name`, `mime_type`, `size_bytes`, `category`, `review_status`, `storage_url`, `uploaded_by`, optional `request_id`). |
| `application_reviews` | Reviewer evaluation rubric (eligibility, financial need, feasibility, notes, recommendation, reviewer ID, timestamps). |
| `application_status_history` | Append-only chronological timeline recording `from_status`, `to_status`, `actor_id`, `actor_role`, `public_note`, `internal_note`, `created_at`. |
| `awards` | Approved grant terms (`application_id`, `approved_amount`, `accepted_at`, `acceptance_signature`, `payment_method`, masked/protected payment destination record, status). |
| `disbursements` | Payment execution ledger (`award_id`, `application_id`, `amount`, `method`, `status`, `reference_code`, `initiated_at`, `completed_at`). |
| `notifications` | In-app applicant & reviewer alerts (`user_id`, `application_id`, `title`, `message`, `type`, `read_at`). |
| `email_logs` | Delivery record & rendered template payload for all 9 transactional email events (`recipient`, `template_key`, `status`, `provider`, `sent_at`). |
| `audit_logs` | Security & compliance trail for admin mutations (status changes, award edits, budget changes, role updates). |
| `program_settings` | Singleton configuration: total annual grant pool, reserved/disbursed totals, min/max grant bounds (`10000` / `50000`), intake open flag, 24h SLA target, support contact metadata. |

*(Plus `contact_inquiries` for the public Contact Us form.)*

### Interactive Component & State Mapping

- **Eligibility Self-Check (Public)**: Radio/checkbox criteria inputs compute real-time preliminary eligibility guidance with direct CTA to start an application.
- **FAQ & Legal Navigation (Public)**: Live text search + category segmented buttons filter FAQ items; smooth accordion expansion; single-click navigation between all 6 policy pages with scroll-to-top reset.
- **7-Step Application Wizard**: Managed via **React Hook Form + Zod** per-step schemas matching exact blueprint volumetric bounds (`maxLength`, numeric `$10,000–$50,000` constraints). Debounced autosave (`≥ 1.2s` / step change / explicit "Save Draft") persists to Firestore/Repository without keystroke write spam. Step 7 requires summary review + certification before generating `CMGF-2026-XXXXX`, transitioning status to `Submitted`, computing `sla_due_at = submitted_at + 24h`, creating the initial `application_status_history` entry, notifying reviewers, and dispatching the confirmation email template.
- **Applicant Portal**: Auth-gated listener/fetch loads the signed-in applicant's records only (`limit`-bounded queries). Applicants can reply to `Additional Information Required` requests (appending docs + returning status to `Verification in Progress`), accept approved awards (recording signature & timestamp), submit payment preference details, and track disbursement progress.
- **Admin Console**: RBAC-gated views perform targeted document updates for status transitions, reviewer assignment, rubric scoring, award amount assignment (updating committed allocation totals inside `program_settings`), disbursement completion, CSV export generation, and manual/templated email dispatch. All list queries are bounded and support live search, status filter tabs, and clear empty/loading/error states.

### Key Lifecycle Sequence (24-Hour Review & Award Disbursement)

```text
Applicant submits ──► Submitted (SLA: +24h, ref CMGF-2026-XXXXX, Email #3/#4)
                          │
                    Reviewer picks up
                          ▼
                     Under Review (Email #5)
                     ├── Needs docs ──► Additional Info Required (Email #6)
                     │                         │ applicant uploads & replies
                     │                         ▼
                     │                  Verification in Progress
                     ├── Denied ──────► Not Approved (Email #7)
                     └── Selected ────► Approved + Award Amount (Email #7)
                                               │ applicant accepts & confirms payment
                                               ▼
                                        Award Processing (Email #8)
                                               │ admin verifies & sends ACH/Check
                                               ▼
                                        Payment Completed (Email #9)
```

### Verification & Testing Blueprint

- Automated **TypeScript + Vite build** (`compile_applet` + `lint_applet`) verifying zero type or import errors.
- **Security Rules Linting & Audit**: Author `firebase-blueprint.json`, `DRAFT_firestore.rules`, run ESLint with `@firebase/eslint-plugin-security-rules`, perform Red Team review against PII isolation / RBAC / array & payload bounds, finalize `firestore.rules`, and deploy rules via RPC.
- **Starter Automated Tests**: Ready-to-run **Vitest** unit suite (Zod validation bounds, `$10k–$50k` budget math, reference number formatting, status transition guards) and **Playwright** E2E spec covering the full applicant journey.
- **Deployment & Ops Readiness**: Document `.env.example` variables for Supabase, Google Apps Script, Cloudflare Turnstile, Google Places API, PostHog, and Sentry—plus Cloudflare Pages / GitHub Actions branch deployment configuration guide.
