import express from 'express';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import { createInitialSeedSnapshot } from './src/data/seedData';
import { renderEmailTemplate } from './src/lib/emailTemplates';
import { generateReferenceNumber, isValidStatusTransition } from './src/lib/validation';
import type {
  ApplicationRecord,
  ApplicationStatus,
  DisbursementStatus,
  DocumentCategory,
  DocumentReviewStatus,
  EmailLog,
  EmailTemplateKey,
  PlatformSnapshot,
  Profile,
  UserRole,
} from './src/types/grant';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.cwd(), 'data');
const UPLOAD_DIR = path.resolve(DATA_DIR, 'uploads');
const STORE_PATH = path.resolve(DATA_DIR, 'grant-platform-store.json');

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

function loadStore(): PlatformSnapshot {
  if (fs.existsSync(STORE_PATH)) {
    try {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as PlatformSnapshot;
      if (parsed && parsed.settings && Array.isArray(parsed.applications)) {
        return parsed;
      }
    } catch {
      // Fall back to fresh seed if store is corrupted
    }
  }
  const seed = createInitialSeedSnapshot();
  saveStore(seed);
  return seed;
}

function saveStore(snapshot: PlatformSnapshot): void {
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(snapshot, null, 2), 'utf-8');
  fs.renameSync(tmpPath, STORE_PATH);
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, expectedHex] = stored.split(':');
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function sanitizeProfile(profile: Profile): Omit<Profile, 'password_hash'> {
  const { password_hash: _ignored, ...safe } = profile;
  return safe;
}

async function dispatchTransactionalEmail(
  store: PlatformSnapshot,
  params: {
    applicationId: string | null;
    recipientEmail: string;
    recipientName: string;
    templateKey: EmailTemplateKey;
    referenceNumber?: string;
    statusLabel?: string;
    note?: string;
    amount?: number;
    paymentMethodLabel?: string;
    trackingReference?: string;
    customSubject?: string;
  }
): Promise<EmailLog> {
  const rendered = renderEmailTemplate(params.templateKey, {
    recipientName: params.recipientName,
    referenceNumber: params.referenceNumber,
    statusLabel: params.statusLabel,
    note: params.note,
    amount: params.amount,
    paymentMethodLabel: params.paymentMethodLabel,
    trackingReference: params.trackingReference,
    portalUrl: `${process.env.APP_URL || 'http://localhost:3000'}/portal`,
  });

  const subject = params.customSubject || rendered.subject;
  const webhookUrl = process.env.GOOGLE_APPS_SCRIPT_WEBHOOK_URL;
  let status: EmailLog['status'] = 'Logged (Preview)';
  let provider: EmailLog['provider'] = 'local_queue';

  if (webhookUrl) {
    try {
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          secret: process.env.GOOGLE_APPS_SCRIPT_SECRET || '',
          to: params.recipientEmail,
          subject,
          htmlBody: rendered.html,
          fromName: process.env.EMAIL_FROM_NAME || store.settings.organization_name,
          replyTo: process.env.EMAIL_FROM_ADDRESS || store.settings.support_email,
          templateKey: params.templateKey,
        }),
      });
      if (response.ok) {
        status = 'Sent';
        provider = 'google_apps_script';
      } else {
        status = 'Failed';
        provider = 'google_apps_script';
      }
    } catch {
      status = 'Failed';
      provider = 'google_apps_script';
    }
  }

  const log: EmailLog = {
    id: `eml-${crypto.randomUUID().slice(0, 8)}`,
    application_id: params.applicationId,
    recipient_email: params.recipientEmail,
    recipient_name: params.recipientName,
    template_key: params.templateKey,
    subject,
    html_preview: rendered.html,
    status,
    provider,
    created_at: new Date().toISOString(),
  };

  store.email_logs.unshift(log);
  return log;
}

function addAudit(
  store: PlatformSnapshot,
  actor: { id: string; name: string; role: UserRole },
  action: string,
  entityType: string,
  entityId: string,
  summary: string
): void {
  store.audit_logs.unshift({
    id: `aud-${crypto.randomUUID().slice(0, 8)}`,
    actor_id: actor.id,
    actor_name: actor.name,
    actor_role: actor.role,
    action,
    entity_type: entityType,
    entity_id: entityId,
    summary,
    created_at: new Date().toISOString(),
  });
}

function addNotification(
  store: PlatformSnapshot,
  userId: string,
  applicationId: string | null,
  title: string,
  message: string,
  category: 'status' | 'action_required' | 'award' | 'payment' | 'system'
): void {
  store.notifications.unshift({
    id: `notif-${crypto.randomUUID().slice(0, 8)}`,
    user_id: userId,
    application_id: applicationId,
    title,
    message,
    category,
    read_at: null,
    created_at: new Date().toISOString(),
  });
}

// Upload config with strict allowlist
const allowedMimes = new Set(['application/pdf', 'image/png', 'image/jpeg', 'image/webp']);
const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase().replace(/[^a-z0-9.]/g, '');
      const safeExt = ['.pdf', '.png', '.jpg', '.jpeg', '.webp'].includes(ext) ? ext : '.bin';
      cb(null, `${Date.now()}-${crypto.randomUUID().slice(0, 8)}${safeExt}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (allowedMimes.has(file.mimetype)) cb(null, true);
    else cb(new Error('Only PDF, PNG, JPG, and WebP files up to 5 MB are accepted.'));
  },
});

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      emailProvider: process.env.GOOGLE_APPS_SCRIPT_WEBHOOK_URL ? 'google_apps_script' : 'local_queue',
      supabaseConfigured: Boolean(process.env.VITE_SUPABASE_URL && process.env.VITE_SUPABASE_ANON_KEY),
    });
  });

  // Safe file serving
  app.get('/api/uploads/:filename', (req, res) => {
    const safeName = path.basename(req.params.filename);
    const fullPath = path.resolve(UPLOAD_DIR, safeName);
    if (!fullPath.startsWith(UPLOAD_DIR) || !fs.existsSync(fullPath)) {
      res.status(404).json({ error: 'File not found' });
      return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.sendFile(fullPath);
  });

  // Full platform snapshot
  app.get('/api/snapshot', (_req, res) => {
    const store = loadStore();
    res.json({
      ...store,
      profiles: store.profiles.map(sanitizeProfile),
    });
  });

  // Auth: Register
  app.post('/api/auth/register', async (req, res) => {
    const { email, full_name, phone, state, password } = req.body || {};
    if (!email || !full_name || typeof email !== 'string' || !email.includes('@')) {
      res.status(400).json({ error: 'Valid full name and email address are required.' });
      return;
    }
    const store = loadStore();
    const normalizedEmail = email.trim().toLowerCase();
    const existing = store.profiles.find((p) => p.email.toLowerCase() === normalizedEmail);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
      return;
    }
    const now = new Date().toISOString();
    const newProfile: Profile = {
      id: `usr-${crypto.randomUUID().slice(0, 8)}`,
      email: normalizedEmail,
      full_name: String(full_name).trim().slice(0, 120),
      phone: String(phone || '').trim().slice(0, 30),
      role: 'applicant',
      email_verified: false,
      password_hash: password ? hashPassword(String(password)) : undefined,
      state: String(state || '').trim().slice(0, 2).toUpperCase(),
      created_at: now,
      updated_at: now,
    };
    store.profiles.push(newProfile);

    await dispatchTransactionalEmail(store, {
      applicationId: null,
      recipientEmail: newProfile.email,
      recipientName: newProfile.full_name,
      templateKey: 'welcome_account',
    });
    await dispatchTransactionalEmail(store, {
      applicationId: null,
      recipientEmail: newProfile.email,
      recipientName: newProfile.full_name,
      templateKey: 'email_verification',
    });

    addNotification(
      store,
      newProfile.id,
      null,
      'Welcome to Civic Meridian',
      'Your applicant account is ready. You can save your draft at any point and return anytime.',
      'system'
    );
    saveStore(store);
    res.status(201).json({ profile: sanitizeProfile(newProfile) });
  });

  // Auth: Login
  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body || {};
    if (!email || typeof email !== 'string') {
      res.status(400).json({ error: 'Email is required.' });
      return;
    }
    const store = loadStore();
    const profile = store.profiles.find((p) => p.email.toLowerCase() === email.trim().toLowerCase());
    if (!profile) {
      res.status(401).json({ error: 'No account found for that email address.' });
      return;
    }
    if (profile.password_hash && password) {
      if (!verifyPassword(String(password), profile.password_hash)) {
        res.status(401).json({ error: 'Incorrect password.' });
        return;
      }
    }
    res.json({ profile: sanitizeProfile(profile) });
  });

  // Auth: Password Recovery Trigger
  app.post('/api/auth/forgot-password', async (req, res) => {
    const { email } = req.body || {};
    if (!email || typeof email !== 'string') {
      res.status(400).json({ error: 'Enter your email address.' });
      return;
    }
    const store = loadStore();
    const profile = store.profiles.find((p) => p.email.toLowerCase() === email.trim().toLowerCase());
    if (profile) {
      await dispatchTransactionalEmail(store, {
        applicationId: null,
        recipientEmail: profile.email,
        recipientName: profile.full_name,
        templateKey: 'email_verification',
        customSubject: 'Password Reset Instructions — Civic Meridian',
        note: 'A password reset request was initiated for your account. Sign in via the Applicant Portal to update your credentials.',
      });
      saveStore(store);
    }
    res.json({ ok: true, message: 'If an account matches that email, recovery instructions have been queued.' });
  });

  // Update Profile
  app.post('/api/profiles/:id', (req, res) => {
    const store = loadStore();
    const profile = store.profiles.find((p) => p.id === req.params.id);
    if (!profile) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }
    const { full_name, phone, state } = req.body || {};
    if (typeof full_name === 'string' && full_name.trim()) profile.full_name = full_name.trim().slice(0, 120);
    if (typeof phone === 'string') profile.phone = phone.trim().slice(0, 30);
    if (typeof state === 'string') profile.state = state.trim().slice(0, 2).toUpperCase();
    profile.updated_at = new Date().toISOString();
    saveStore(store);
    res.json({ profile: sanitizeProfile(profile) });
  });

  // Save Draft (create or update)
  app.post('/api/applications/draft', (req, res) => {
    const store = loadStore();
    const payload = req.body || {};
    const applicantId = String(payload.applicant_id || '');
    if (!applicantId) {
      res.status(400).json({ error: 'Applicant account is required to save a draft.' });
      return;
    }
    const now = new Date().toISOString();
    let appRec = store.applications.find((a) => a.id === payload.id && a.applicant_id === applicantId);

    if (!appRec) {
      const id = payload.id || `app-${crypto.randomUUID().slice(0, 8)}`;
      const seq = 10500 + store.applications.length + 1;
      appRec = {
        id,
        reference_number: generateReferenceNumber(seq),
        applicant_id: applicantId,
        status: 'Draft',
        assigned_reviewer_id: null,
        assigned_reviewer_name: null,
        current_step: Number(payload.current_step) || 1,
        certified: Boolean(payload.certified),
        certified_at: null,
        submitted_at: null,
        sla_due_at: null,
        decision_at: null,
        decision_reason: null,
        created_at: now,
        updated_at: now,
        details: {
          application_id: id,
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
          ...(payload.details || {}),
        },
        funding_request: {
          application_id: id,
          requested_amount: 15000,
          primary_category: 'Housing Stability & Expenses',
          intended_use: '',
          estimated_costs: [{ id: 'item-1', label: '', amount: 15000, notes: '' }],
          amount_explanation: '',
          expected_outcome: '',
          payment_preference: 'bank_transfer',
          bank_institution_hint: '',
          check_mailing_same_as_residential: true,
          check_mailing_address: '',
          ...(payload.funding_request || {}),
        },
        documents: [],
        info_requests: [],
        review: null,
        status_history: [
          {
            id: `sh-${crypto.randomUUID().slice(0, 8)}`,
            application_id: id,
            from_status: null,
            to_status: 'Draft',
            actor_id: applicantId,
            actor_name: `${payload.details?.first_name || ''} ${payload.details?.last_name || ''}`.trim() || 'Applicant',
            actor_role: 'applicant',
            public_note: 'Draft application saved.',
            created_at: now,
          },
        ],
        award: null,
        disbursement: null,
      };
      store.applications.unshift(appRec);
    } else if (appRec.status === 'Draft') {
      appRec.current_step = Number(payload.current_step) || appRec.current_step;
      appRec.certified = Boolean(payload.certified);
      appRec.updated_at = now;
      if (payload.details) appRec.details = { ...appRec.details, ...payload.details, application_id: appRec.id };
      if (payload.funding_request) {
        appRec.funding_request = { ...appRec.funding_request, ...payload.funding_request, application_id: appRec.id };
      }
    }

    saveStore(store);
    res.json({ application: appRec });
  });

  // Submit Application
  app.post('/api/applications/:id/submit', async (req, res) => {
    const store = loadStore();
    const appRec = store.applications.find((a) => a.id === req.params.id);
    if (!appRec) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }
    const { details, funding_request } = req.body || {};
    if (details) appRec.details = { ...appRec.details, ...details, application_id: appRec.id };
    if (funding_request) appRec.funding_request = { ...appRec.funding_request, ...funding_request, application_id: appRec.id };

    const amount = Number(appRec.funding_request.requested_amount);
    if (!Number.isFinite(amount) || amount < store.settings.min_grant_amount || amount > store.settings.max_grant_amount) {
      res.status(400).json({
        error: `Requested amount must be between $${store.settings.min_grant_amount.toLocaleString()} and $${store.settings.max_grant_amount.toLocaleString()}.`,
      });
      return;
    }

    const now = new Date().toISOString();
    const slaDue = new Date(Date.now() + store.settings.review_sla_hours * 3600000).toISOString();
    const prevStatus = appRec.status;

    if (!appRec.reference_number || appRec.reference_number.startsWith('DRAFT')) {
      appRec.reference_number = generateReferenceNumber(10500 + store.applications.length);
    }
    appRec.status = 'Submitted';
    appRec.current_step = 7;
    appRec.certified = true;
    appRec.certified_at = now;
    appRec.submitted_at = now;
    appRec.sla_due_at = slaDue;
    appRec.updated_at = now;

    // Assign default reviewer if available
    const defaultReviewer = store.profiles.find((p) => p.role === 'reviewer') || store.profiles.find((p) => p.role === 'super_admin');
    if (defaultReviewer) {
      appRec.assigned_reviewer_id = defaultReviewer.id;
      appRec.assigned_reviewer_name = defaultReviewer.full_name;
    }

    const applicantName = `${appRec.details.first_name} ${appRec.details.last_name}`.trim() || 'Applicant';

    appRec.status_history.push({
      id: `sh-${crypto.randomUUID().slice(0, 8)}`,
      application_id: appRec.id,
      from_status: prevStatus,
      to_status: 'Submitted',
      actor_id: appRec.applicant_id,
      actor_name: applicantName,
      actor_role: 'applicant',
      public_note: `Application submitted with reference ${appRec.reference_number}. Target review update within ${store.settings.review_sla_hours} hours.`,
      created_at: now,
    });

    // Notify applicant & admins
    addNotification(
      store,
      appRec.applicant_id,
      appRec.id,
      'Application Submitted',
      `Your application (${appRec.reference_number}) requesting $${amount.toLocaleString()} has been received.`,
      'status'
    );
    store.profiles
      .filter((p) => p.role === 'admin' || p.role === 'super_admin' || p.role === 'reviewer')
      .forEach((staff) => {
        addNotification(
          store,
          staff.id,
          appRec.id,
          'New Application Ready for Review',
          `${applicantName} submitted ${appRec.reference_number} for $${amount.toLocaleString()} (${appRec.funding_request.primary_category}).`,
          'status'
        );
      });

    await dispatchTransactionalEmail(store, {
      applicationId: appRec.id,
      recipientEmail: appRec.details.email,
      recipientName: applicantName,
      templateKey: 'application_submitted',
      referenceNumber: appRec.reference_number,
      amount,
      note: `We target a decision or clear verification update within ${store.settings.review_sla_hours} hours.`,
    });
    await dispatchTransactionalEmail(store, {
      applicationId: appRec.id,
      recipientEmail: appRec.details.email,
      recipientName: applicantName,
      templateKey: 'reference_confirmation',
      referenceNumber: appRec.reference_number,
    });

    saveStore(store);
    res.json({ application: appRec });
  });

  // Upload Document
  app.post('/api/applications/:id/upload', upload.single('file'), (req, res) => {
    const store = loadStore();
    const appRec = store.applications.find((a) => a.id === req.params.id);
    if (!appRec) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }
    if (!req.file) {
      res.status(400).json({ error: 'No file attached.' });
      return;
    }
    const category = (req.body.category as DocumentCategory) || 'Hardship Supporting Letter';
    const docItem = {
      id: `doc-${crypto.randomUUID().slice(0, 8)}`,
      application_id: appRec.id,
      file_name: req.file.originalname.slice(0, 140),
      mime_type: req.file.mimetype,
      size_bytes: req.file.size,
      category,
      review_status: 'Pending' as DocumentReviewStatus,
      storage_url: `/api/uploads/${req.file.filename}`,
      uploaded_by: String(req.body.uploaded_by || appRec.applicant_id),
      request_id: req.body.request_id ? String(req.body.request_id) : null,
      uploaded_at: new Date().toISOString(),
    };
    appRec.documents.push(docItem);
    appRec.updated_at = docItem.uploaded_at;
    saveStore(store);
    res.status(201).json({ document: docItem });
  });

  // Applicant responds to Additional Info Request
  app.post('/api/applications/:id/info-response', (req, res) => {
    const store = loadStore();
    const appRec = store.applications.find((a) => a.id === req.params.id);
    if (!appRec) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }
    const { request_id, response_text } = req.body || {};
    const infoReq = appRec.info_requests.find((r) => r.id === request_id);
    if (!infoReq) {
      res.status(404).json({ error: 'Information request not found.' });
      return;
    }
    const now = new Date().toISOString();
    infoReq.status = 'Responded';
    infoReq.applicant_response = String(response_text || '').trim().slice(0, 3000);
    infoReq.responded_at = now;

    if (appRec.status === 'Additional Information Required') {
      const prev = appRec.status;
      appRec.status = 'Verification in Progress';
      appRec.status_history.push({
        id: `sh-${crypto.randomUUID().slice(0, 8)}`,
        application_id: appRec.id,
        from_status: prev,
        to_status: 'Verification in Progress',
        actor_id: appRec.applicant_id,
        actor_name: `${appRec.details.first_name} ${appRec.details.last_name}`.trim() || 'Applicant',
        actor_role: 'applicant',
        public_note: `Applicant responded to "${infoReq.title}". Verification in progress.`,
        created_at: now,
      });
    }
    appRec.updated_at = now;
    saveStore(store);
    res.json({ application: appRec });
  });

  // Applicant accepts award & submits payment details
  app.post('/api/applications/:id/accept-award', async (req, res) => {
    const store = loadStore();
    const appRec = store.applications.find((a) => a.id === req.params.id);
    if (!appRec || !appRec.award) {
      res.status(404).json({ error: 'Approved award not found.' });
      return;
    }
    const {
      acceptance_signature,
      payment_method,
      bank_name,
      routing_number,
      account_number,
      account_type,
      payee_name,
      check_mailing_address,
    } = req.body || {};

    if (!acceptance_signature || String(acceptance_signature).trim().length < 2) {
      res.status(400).json({ error: 'Please type your legal full name to sign the award agreement.' });
      return;
    }

    const now = new Date().toISOString();
    let destSummary = '';
    if (payment_method === 'bank_transfer') {
      if (!bank_name || !routing_number || !account_number) {
        res.status(400).json({ error: 'Complete bank transfer details are required.' });
        return;
      }
      const rLast4 = String(routing_number).slice(-4);
      const aLast4 = String(account_number).slice(-4);
      destSummary = `${String(bank_name).trim()} · ${account_type === 'savings' ? 'Savings' : 'Checking'} ••••${aLast4}`;
      appRec.award.routing_last4 = rLast4;
      appRec.award.account_last4 = aLast4;
    } else {
      if (!payee_name || !check_mailing_address) {
        res.status(400).json({ error: 'Payee name and mailing address are required for physical check delivery.' });
        return;
      }
      destSummary = `Check to ${String(payee_name).trim()} — ${String(check_mailing_address).trim()}`;
      appRec.award.check_mailing_address = String(check_mailing_address).trim();
    }

    appRec.award.accepted_at = now;
    appRec.award.acceptance_signature = String(acceptance_signature).trim();
    appRec.award.payment_method = payment_method === 'physical_check' ? 'physical_check' : 'bank_transfer';
    appRec.award.payment_details_submitted = true;
    appRec.award.payment_destination_label = destSummary;
    appRec.award.status = 'Payment Info Submitted';

    const prevStatus = appRec.status;
    appRec.status = 'Award Processing';
    appRec.updated_at = now;

    const applicantName = `${appRec.details.first_name} ${appRec.details.last_name}`.trim() || 'Applicant';

    appRec.disbursement = {
      id: `disb-${crypto.randomUUID().slice(0, 8)}`,
      award_id: appRec.award.id,
      application_id: appRec.id,
      applicant_name: applicantName,
      reference_number: appRec.reference_number,
      amount: appRec.award.approved_amount,
      method: appRec.award.payment_method,
      destination_summary: destSummary,
      status: 'Pending Verification',
      tracking_reference: null,
      initiated_at: now,
      completed_at: null,
      updated_by: applicantName,
    };

    appRec.status_history.push({
      id: `sh-${crypto.randomUUID().slice(0, 8)}`,
      application_id: appRec.id,
      from_status: prevStatus,
      to_status: 'Award Processing',
      actor_id: appRec.applicant_id,
      actor_name: applicantName,
      actor_role: 'applicant',
      public_note: `Award accepted and payment destination confirmed (${destSummary}).`,
      created_at: now,
    });

    await dispatchTransactionalEmail(store, {
      applicationId: appRec.id,
      recipientEmail: appRec.details.email,
      recipientName: applicantName,
      templateKey: 'award_accepted',
      referenceNumber: appRec.reference_number,
      amount: appRec.award.approved_amount,
      paymentMethodLabel: appRec.award.payment_method === 'bank_transfer' ? 'Bank Transfer (ACH)' : 'Physical Check Delivery',
    });

    saveStore(store);
    res.json({ application: appRec });
  });

  // Admin: Save Review Rubric
  app.post('/api/admin/applications/:id/review', (req, res) => {
    const store = loadStore();
    const appRec = store.applications.find((a) => a.id === req.params.id);
    if (!appRec) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }
    const {
      reviewer_id,
      reviewer_name,
      eligibility_verified,
      financial_need_assessment,
      funding_request_evaluation,
      eligibility_score,
      need_score,
      impact_score,
      recommendation,
      recommended_amount,
      internal_notes,
    } = req.body || {};

    const now = new Date().toISOString();
    appRec.review = {
      id: appRec.review?.id || `rev-${crypto.randomUUID().slice(0, 8)}`,
      application_id: appRec.id,
      reviewer_id: String(reviewer_id || 'usr-admin-01'),
      reviewer_name: String(reviewer_name || 'Claire Henderson'),
      eligibility_verified: Boolean(eligibility_verified),
      financial_need_assessment: String(financial_need_assessment || '').slice(0, 2000),
      funding_request_evaluation: String(funding_request_evaluation || '').slice(0, 2000),
      eligibility_score: Math.min(5, Math.max(1, Number(eligibility_score) || 3)),
      need_score: Math.min(5, Math.max(1, Number(need_score) || 3)),
      impact_score: Math.min(5, Math.max(1, Number(impact_score) || 3)),
      recommendation: recommendation || 'Approve',
      recommended_amount: Number(recommended_amount) || appRec.funding_request.requested_amount,
      internal_notes: String(internal_notes || '').slice(0, 3000),
      updated_at: now,
    };
    appRec.updated_at = now;
    addAudit(
      store,
      { id: appRec.review.reviewer_id, name: appRec.review.reviewer_name, role: 'reviewer' },
      'REVIEW_SAVED',
      'application',
      appRec.id,
      `Saved evaluation rubric for ${appRec.reference_number} (${appRec.review.recommendation}).`
    );
    saveStore(store);
    res.json({ application: appRec });
  });

  // Admin: Status Transition (incl. Approve w/ Award & Not Approved)
  app.post('/api/admin/applications/:id/status', async (req, res) => {
    const store = loadStore();
    const appRec = store.applications.find((a) => a.id === req.params.id);
    if (!appRec) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }
    const {
      to_status,
      actor_id,
      actor_name,
      actor_role,
      public_note,
      internal_note,
      approved_amount,
      award_terms_summary,
      assigned_reviewer_id,
      assigned_reviewer_name,
    } = req.body || {};

    const nextStatus = to_status as ApplicationStatus;
    if (!isValidStatusTransition(appRec.status, nextStatus)) {
      res.status(400).json({ error: `Transition from "${appRec.status}" to "${nextStatus}" is not permitted.` });
      return;
    }

    const now = new Date().toISOString();
    const prev = appRec.status;
    appRec.status = nextStatus;
    appRec.updated_at = now;

    if (assigned_reviewer_id) {
      appRec.assigned_reviewer_id = assigned_reviewer_id;
      appRec.assigned_reviewer_name = assigned_reviewer_name || 'Program Officer';
    }

    const applicantName = `${appRec.details.first_name} ${appRec.details.last_name}`.trim() || 'Applicant';

    if (nextStatus === 'Approved') {
      const awardAmt = Number(approved_amount || appRec.funding_request.requested_amount);
      if (awardAmt < store.settings.min_grant_amount || awardAmt > store.settings.max_grant_amount) {
        res.status(400).json({
          error: `Award amount must be between $${store.settings.min_grant_amount.toLocaleString()} and $${store.settings.max_grant_amount.toLocaleString()}.`,
        });
        return;
      }
      appRec.decision_at = now;
      appRec.decision_reason = public_note || 'Approved by the Civic Meridian review committee.';
      appRec.award = {
        id: `awd-${crypto.randomUUID().slice(0, 8)}`,
        application_id: appRec.id,
        applicant_id: appRec.applicant_id,
        approved_amount: awardAmt,
        award_terms_summary:
          award_terms_summary ||
          'Direct non-repayable grant awarded for the stated hardship recovery or life advancement purpose.',
        approved_by: actor_name || 'Claire Henderson',
        approved_at: now,
        accepted_at: null,
        acceptance_signature: null,
        payment_method: appRec.funding_request.payment_preference,
        payment_details_submitted: false,
        payment_destination_label: null,
        status: 'Pending Acceptance',
      };
      await dispatchTransactionalEmail(store, {
        applicationId: appRec.id,
        recipientEmail: appRec.details.email,
        recipientName: applicantName,
        templateKey: 'decision_approved',
        referenceNumber: appRec.reference_number,
        amount: awardAmt,
        paymentMethodLabel:
          appRec.funding_request.payment_preference === 'bank_transfer'
            ? 'Bank transfer (ACH)'
            : 'Physical check delivery',
        note: public_note,
      });
    } else if (nextStatus === 'Not Approved') {
      appRec.decision_at = now;
      appRec.decision_reason = public_note || 'Unable to approve for the current grant cycle.';
      await dispatchTransactionalEmail(store, {
        applicationId: appRec.id,
        recipientEmail: appRec.details.email,
        recipientName: applicantName,
        templateKey: 'decision_not_approved',
        referenceNumber: appRec.reference_number,
        note: public_note,
      });
    } else {
      await dispatchTransactionalEmail(store, {
        applicationId: appRec.id,
        recipientEmail: appRec.details.email,
        recipientName: applicantName,
        templateKey: 'status_update',
        referenceNumber: appRec.reference_number,
        statusLabel: nextStatus,
        note: public_note,
      });
    }

    appRec.status_history.push({
      id: `sh-${crypto.randomUUID().slice(0, 8)}`,
      application_id: appRec.id,
      from_status: prev,
      to_status: nextStatus,
      actor_id: actor_id || 'usr-admin-01',
      actor_name: actor_name || 'Claire Henderson',
      actor_role: actor_role || 'admin',
      public_note: public_note || `Status updated to ${nextStatus}.`,
      internal_note: internal_note || undefined,
      created_at: now,
    });

    addNotification(
      store,
      appRec.applicant_id,
      appRec.id,
      nextStatus === 'Approved' ? 'Grant Approved!' : `Status Updated: ${nextStatus}`,
      public_note || `Application ${appRec.reference_number} is now ${nextStatus}.`,
      nextStatus === 'Approved' ? 'award' : 'status'
    );

    addAudit(
      store,
      { id: actor_id || 'usr-admin-01', name: actor_name || 'Claire Henderson', role: actor_role || 'admin' },
      'STATUS_CHANGED',
      'application',
      appRec.id,
      `Changed ${appRec.reference_number} from ${prev} to ${nextStatus}${nextStatus === 'Approved' && appRec.award ? ` ($${appRec.award.approved_amount.toLocaleString()})` : ''}.`
    );

    saveStore(store);
    res.json({ application: appRec });
  });

  // Admin: Request Additional Information
  app.post('/api/admin/applications/:id/request-info', async (req, res) => {
    const store = loadStore();
    const appRec = store.applications.find((a) => a.id === req.params.id);
    if (!appRec) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }
    const { title, instructions, due_date, actor_id, actor_name } = req.body || {};
    if (!title || !instructions) {
      res.status(400).json({ error: 'Title and clear instructions are required.' });
      return;
    }
    const now = new Date().toISOString();
    appRec.info_requests.unshift({
      id: `req-${crypto.randomUUID().slice(0, 8)}`,
      application_id: appRec.id,
      requested_by: actor_id || 'usr-rev-01',
      requested_by_name: actor_name || 'Samuel Bennett',
      title: String(title).trim(),
      instructions: String(instructions).trim(),
      due_date: due_date || new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
      status: 'Open',
      created_at: now,
    });
    const prev = appRec.status;
    appRec.status = 'Additional Information Required';
    appRec.updated_at = now;
    appRec.status_history.push({
      id: `sh-${crypto.randomUUID().slice(0, 8)}`,
      application_id: appRec.id,
      from_status: prev,
      to_status: 'Additional Information Required',
      actor_id: actor_id || 'usr-rev-01',
      actor_name: actor_name || 'Samuel Bennett',
      actor_role: 'reviewer',
      public_note: `Additional information requested: ${String(title).trim()}`,
      created_at: now,
    });

    const applicantName = `${appRec.details.first_name} ${appRec.details.last_name}`.trim() || 'Applicant';
    addNotification(store, appRec.applicant_id, appRec.id, 'Action Needed: Information Requested', String(title), 'action_required');
    await dispatchTransactionalEmail(store, {
      applicationId: appRec.id,
      recipientEmail: appRec.details.email,
      recipientName: applicantName,
      templateKey: 'additional_info_required',
      referenceNumber: appRec.reference_number,
      note: String(instructions),
    });
    addAudit(
      store,
      { id: actor_id || 'usr-rev-01', name: actor_name || 'Samuel Bennett', role: 'reviewer' },
      'INFO_REQUESTED',
      'application',
      appRec.id,
      `Requested additional info for ${appRec.reference_number}: ${title}`
    );

    saveStore(store);
    res.json({ application: appRec });
  });

  // Admin: Document Review
  app.post('/api/admin/documents/:docId/review', (req, res) => {
    const store = loadStore();
    const { review_status, review_note } = req.body || {};
    for (const appRec of store.applications) {
      const doc = appRec.documents.find((d) => d.id === req.params.docId);
      if (doc) {
        doc.review_status = review_status as DocumentReviewStatus;
        doc.review_note = String(review_note || '').slice(0, 400);
        appRec.updated_at = new Date().toISOString();
        saveStore(store);
        res.json({ document: doc });
        return;
      }
    }
    res.status(404).json({ error: 'Document not found.' });
  });

  // Admin: Update Disbursement
  app.post('/api/admin/disbursements/:id/update', async (req, res) => {
    const store = loadStore();
    const { status, tracking_reference, actor_id, actor_name } = req.body || {};
    const appRec = store.applications.find((a) => a.disbursement?.id === req.params.id);
    if (!appRec || !appRec.disbursement) {
      res.status(404).json({ error: 'Disbursement record not found.' });
      return;
    }
    const now = new Date().toISOString();
    appRec.disbursement.status = status as DisbursementStatus;
    if (typeof tracking_reference === 'string') appRec.disbursement.tracking_reference = tracking_reference.trim() || null;
    appRec.disbursement.updated_by = actor_name || 'Claire Henderson';

    if (status === 'Completed') {
      appRec.disbursement.completed_at = now;
      appRec.status = 'Payment Completed';
      if (appRec.award) appRec.award.status = 'Disbursed';
      appRec.status_history.push({
        id: `sh-${crypto.randomUUID().slice(0, 8)}`,
        application_id: appRec.id,
        from_status: 'Award Processing',
        to_status: 'Payment Completed',
        actor_id: actor_id || 'usr-admin-01',
        actor_name: actor_name || 'Claire Henderson',
        actor_role: 'admin',
        public_note: `Disbursement completed${appRec.disbursement.tracking_reference ? ` (Ref: ${appRec.disbursement.tracking_reference})` : ''}.`,
        created_at: now,
      });
    } else if (status === 'Processing' && appRec.award) {
      appRec.award.status = 'Processing';
    }
    appRec.updated_at = now;

    const applicantName = `${appRec.details.first_name} ${appRec.details.last_name}`.trim() || 'Applicant';
    await dispatchTransactionalEmail(store, {
      applicationId: appRec.id,
      recipientEmail: appRec.details.email,
      recipientName: applicantName,
      templateKey: 'payment_update',
      referenceNumber: appRec.reference_number,
      amount: appRec.disbursement.amount,
      statusLabel: status,
      paymentMethodLabel:
        appRec.disbursement.method === 'bank_transfer' ? 'Bank transfer (ACH)' : 'Physical check delivery',
      trackingReference: appRec.disbursement.tracking_reference || undefined,
    });
    addNotification(
      store,
      appRec.applicant_id,
      appRec.id,
      status === 'Completed' ? 'Payment Completed' : `Disbursement ${status}`,
      `Grant payment of $${appRec.disbursement.amount.toLocaleString()} is now ${status}.`,
      'payment'
    );
    addAudit(
      store,
      { id: actor_id || 'usr-admin-01', name: actor_name || 'Claire Henderson', role: 'admin' },
      'DISBURSEMENT_UPDATED',
      'disbursement',
      appRec.disbursement.id,
      `Updated disbursement for ${appRec.reference_number} to ${status}.`
    );

    saveStore(store);
    res.json({ application: appRec });
  });

  // Admin: Update Program Settings
  app.post('/api/admin/settings', (req, res) => {
    const store = loadStore();
    const { actor_id, actor_name, ...updates } = req.body || {};
    store.settings = {
      ...store.settings,
      ...updates,
      annual_funding_pool: Number(updates.annual_funding_pool ?? store.settings.annual_funding_pool),
      min_grant_amount: Number(updates.min_grant_amount ?? store.settings.min_grant_amount),
      max_grant_amount: Number(updates.max_grant_amount ?? store.settings.max_grant_amount),
      review_sla_hours: Number(updates.review_sla_hours ?? store.settings.review_sla_hours),
      updated_at: new Date().toISOString(),
    };
    addAudit(
      store,
      { id: actor_id || 'usr-admin-01', name: actor_name || 'Claire Henderson', role: 'super_admin' },
      'SETTINGS_UPDATED',
      'program_settings',
      'default',
      'Updated foundation grant pool & program configuration.'
    );
    saveStore(store);
    res.json({ settings: store.settings });
  });

  // Admin: Update Role
  app.post('/api/admin/profiles/:id/role', (req, res) => {
    const store = loadStore();
    const profile = store.profiles.find((p) => p.id === req.params.id);
    if (!profile) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    const { role, actor_id, actor_name } = req.body || {};
    if (!['applicant', 'reviewer', 'admin', 'super_admin'].includes(role)) {
      res.status(400).json({ error: 'Invalid role.' });
      return;
    }
    profile.role = role as UserRole;
    profile.updated_at = new Date().toISOString();
    addAudit(
      store,
      { id: actor_id || 'usr-admin-01', name: actor_name || 'Claire Henderson', role: 'super_admin' },
      'ROLE_UPDATED',
      'profile',
      profile.id,
      `Updated ${profile.full_name} (${profile.email}) role to ${role}.`
    );
    saveStore(store);
    res.json({ profile: sanitizeProfile(profile) });
  });

  // Admin: Send Email Log
  app.post('/api/admin/email/send', async (req, res) => {
    const store = loadStore();
    const { application_id, recipient_email, recipient_name, template_key, subject, note } = req.body || {};
    if (!recipient_email || !template_key) {
      res.status(400).json({ error: 'Recipient email and template are required.' });
      return;
    }
    const log = await dispatchTransactionalEmail(store, {
      applicationId: application_id || null,
      recipientEmail: String(recipient_email).trim(),
      recipientName: String(recipient_name || 'Applicant').trim(),
      templateKey: template_key as EmailTemplateKey,
      customSubject: subject ? String(subject).trim() : undefined,
      note: note ? String(note).trim() : undefined,
    });
    saveStore(store);
    res.status(201).json({ email_log: log });
  });

  // Notifications: Mark read
  app.post('/api/notifications/:id/read', (req, res) => {
    const store = loadStore();
    const n = store.notifications.find((item) => item.id === req.params.id);
    if (n) {
      n.read_at = new Date().toISOString();
      saveStore(store);
    }
    res.json({ ok: true });
  });

  // Public Contact Form
  app.post('/api/contact', async (req, res) => {
    const { full_name, email, phone, topic, reference_number, message } = req.body || {};
    if (!full_name || !email || !message) {
      res.status(400).json({ error: 'Name, email, and message are required.' });
      return;
    }
    const store = loadStore();
    const inquiry = {
      id: `inq-${crypto.randomUUID().slice(0, 8)}`,
      full_name: String(full_name).trim().slice(0, 120),
      email: String(email).trim().slice(0, 140),
      phone: String(phone || '').trim().slice(0, 30),
      topic: String(topic || 'General Question').trim().slice(0, 80),
      reference_number: String(reference_number || '').trim().slice(0, 40),
      message: String(message).trim().slice(0, 3000),
      status: 'New' as const,
      created_at: new Date().toISOString(),
    };
    store.contact_inquiries.unshift(inquiry);
    saveStore(store);
    res.status(201).json({ inquiry });
  });

  // Vite integration in dev vs static dist in prod
  const distPath = path.resolve(process.cwd(), 'dist');
  if (process.env.NODE_ENV === 'production' && fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Civic Meridian server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
