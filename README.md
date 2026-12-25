# Civic Meridian Grant Foundation

National direct cash grant platform providing **$10,000–$50,000** in year-round financial assistance across the United States.

- **Public Website**: Editorial overview, Grant Program, Eligibility self-check, 7-step How It Works, searchable FAQ, Contact Us, and 6 legal/policy pages.
- **7-Step Grant Application**: Mobile-optimized wizard with React/Zod validation, debounced autosave, itemized cost breakdown, document uploads, payment preference, and printable confirmation receipt.
- **Applicant Portal**: Reference tracking, 9-status timeline, inline responses to additional info requests, document vault, award acceptance signature, payment details submission, notifications, and account settings.
- **Internal Administration Console**: Sidebar operations dashboard, KPI strip, funding allocation bar, Recharts analytics, full review rubric dossier, document verification, award & disbursement ledger, branded HTML email previewer, CSV export, program settings, roles, and audit log.

---

## Live Deployment

- **GitHub Repository**: `https://github.com/choice121/civic-meridian-grant-foundation`
- **Cloudflare Pages (Auto-Deploy from `main`)**: `https://civic-meridian-grant-foundation.pages.dev`
  - Build command: `npm run build`
  - Output directory: `dist`
  - Node version: `22`

Every push to `main` triggers an automatic Cloudflare Pages production build and deploy.

---

## Shared Supabase Database (IMPORTANT)

This project connects to Supabase project **`Invitation-Homes`** (`poqgtsltsziuwvzskgth`, `us-east-1`) using a **fully isolated PostgreSQL schema (`cmgf`)** and private storage bucket (**`cmgf-documents`**).

- `public` (Invitation Homes / Progress Residential), `mba` (Media Bulk Archiver / Instagram bulk downloader), and `pipeline` are **strictly untouched**.
- **Read [`docs/SHARED_SUPABASE_ARCHITECTURE.md`](docs/SHARED_SUPABASE_ARCHITECTURE.md) before modifying any SQL, Auth trigger, or Storage policy.**

---

## Environment Variables

See `.env.example` for all supported variables:

| Variable | Purpose |
| :--- | :--- |
| `VITE_SUPABASE_URL` | Supabase project URL (`https://poqgtsltsziuwvzskgth.supabase.co`) |
| `VITE_SUPABASE_ANON_KEY` | Public Supabase anon/publishable key (browser-safe; protected by `cmgf` RLS) |
| `GOOGLE_APPS_SCRIPT_WEBHOOK_URL` | Optional deployed `integrations/google-apps-script/EmailDispatcher.gs` URL |
| `GOOGLE_APPS_SCRIPT_SECRET` | Shared secret checked by the Apps Script webhook |
| `VITE_CLOUDFLARE_TURNSTILE_SITE_KEY` | Optional Turnstile bot protection site key |
| `VITE_GOOGLE_PLACES_API_KEY` | Optional address autocomplete key |
| `VITE_POSTHOG_KEY` / `VITE_SENTRY_DSN` | Optional analytics and error monitoring |

---

## Local Development

```bash
npm install
npm run dev      # Starts Express + Vite dev server on http://localhost:3000
npm run build    # Produces production static bundle in dist/
npm run lint     # TypeScript check (tsc --noEmit)
```
