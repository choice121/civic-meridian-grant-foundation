import { createInitialSeedSnapshot } from '../data/seedData';
import { renderEmailTemplate } from './emailTemplates';
import { generateReferenceNumber, isValidStatusTransition } from './validation';
import { cmgfDb, CMGF_STORAGE_BUCKET, isSupabaseConfigured, supabase } from './supabaseClient';
import type {
  ApplicationDetails,
  ApplicationRecord,
  ApplicationStatus,
  DisbursementStatus,
  DocumentCategory,
  DocumentReviewStatus,
  EmailTemplateKey,
  FundingRequest,
  GrantDocument,
  PlatformSnapshot,
  Profile,
  ProgramSettings,
  UserRole,
} from '../types/grant';

const LOCAL_STORE_KEY = 'cmgf_local_platform_store_v1';

function readLocalStore(): PlatformSnapshot {
  try {
    const raw = localStorage.getItem(LOCAL_STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PlatformSnapshot;
      if (parsed && parsed.settings && Array.isArray(parsed.applications)) return parsed;
    }
  } catch {
    // ignore storage read errors
  }
  const seed = createInitialSeedSnapshot();
  writeLocalStore(seed);
  return seed;
}

function writeLocalStore(snapshot: PlatformSnapshot): void {
  try {
    localStorage.setItem(LOCAL_STORE_KEY, JSON.stringify(snapshot));
  } catch {
    // ignore quota errors
  }
}

function sanitizeProfile(profile: Profile): Profile {
  const { password_hash: _ignored, ...safe } = profile;
  return safe;
}

function makeId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

function isUuid(id?: string | null): boolean {
  if (!id) return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}

function mapSettings(row: Record<string, unknown> | null): ProgramSettings {
  const fallback = createInitialSeedSnapshot().settings;
  if (!row) return fallback;
  return {
    id: String(row.id || 'default'),
    organization_name: String(row.organization_name || fallback.organization_name),
    program_name: String(row.program_name || fallback.program_name),
    annual_funding_pool: Number(row.annual_funding_pool ?? fallback.annual_funding_pool),
    min_grant_amount: Number(row.min_grant_amount ?? fallback.min_grant_amount),
    max_grant_amount: Number(row.max_grant_amount ?? fallback.max_grant_amount),
    intake_open: Boolean(row.intake_open ?? true),
    review_sla_hours: Number(row.review_sla_hours ?? 24),
    support_email: String(row.support_email || fallback.support_email),
    support_phone: String(row.support_phone || fallback.support_phone),
    mailing_address: String(row.mailing_address || fallback.mailing_address),
    support_hours: String(row.support_hours || fallback.support_hours),
    ach_processing_window: String(row.ach_processing_window || fallback.ach_processing_window),
    check_processing_window: String(row.check_processing_window || fallback.check_processing_window),
    updated_at: String(row.updated_at || new Date().toISOString()),
  };
}

async function supabaseFetchSnapshot(): Promise<PlatformSnapshot> {
  const db = cmgfDb();
  const { data: settingsRow } = await db.from('program_settings').select('*').eq('id', 'default').maybeSingle();
  const settings = mapSettings(settingsRow as Record<string, unknown> | null);

  const { data: sessionData } = await supabase!.auth.getSession();
  const authUser = sessionData.session?.user;

  if (!authUser) {
    return {
      backend_mode: 'supabase',
      settings,
      applications: [],
      profiles: [],
      notifications: [],
      email_logs: [],
      audit_logs: [],
      contact_inquiries: [],
    };
  }

  const [
    profilesRes,
    appsRes,
    detailsRes,
    fundingRes,
    docsRes,
    reviewsRes,
    historyRes,
    awardsRes,
    disbRes,
    infoRes,
    notifRes,
    emailRes,
    auditRes,
    contactRes,
  ] = await Promise.all([
    db.from('profiles').select('*').limit(500),
    db.from('applications').select('*').order('created_at', { ascending: false }).limit(500),
    db.from('application_details').select('*').limit(500),
    db.from('funding_requests').select('*').limit(500),
    db.from('documents').select('*').limit(1000),
    db.from('application_reviews').select('*').limit(500),
    db.from('application_status_history').select('*').order('created_at', { ascending: true }).limit(2000),
    db.from('awards').select('*').limit(500),
    db.from('disbursements').select('*').limit(500),
    db.from('additional_info_requests').select('*').order('created_at', { ascending: false }).limit(500),
    db.from('notifications').select('*').order('created_at', { ascending: false }).limit(200),
    db.from('email_logs').select('*').order('created_at', { ascending: false }).limit(200),
    db.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(200),
    db.from('contact_inquiries').select('*').order('created_at', { ascending: false }).limit(200),
  ]);

  const profiles = (profilesRes.data || []) as Profile[];
  const profileMap = new Map(profiles.map((p) => [p.id, p]));

  const detailsMap = new Map(((detailsRes.data || []) as ApplicationDetails[]).map((d) => [d.application_id, d]));
  const fundingMap = new Map(((fundingRes.data || []) as FundingRequest[]).map((f) => [f.application_id, f]));

  const rawDocs = (docsRes.data || []) as (Record<string, unknown> & { storage_path?: string })[];
  const docPaths = rawDocs.map((d) => String(d.storage_path || '')).filter(Boolean);
  const signedUrlMap = new Map<string, string>();
  if (docPaths.length > 0) {
    const { data: signedList } = await supabase!.storage
      .from(CMGF_STORAGE_BUCKET)
      .createSignedUrls(docPaths, 3600);
    for (const item of signedList || []) {
      if (item.path && item.signedUrl) {
        signedUrlMap.set(item.path, item.signedUrl);
      }
    }
  }
  const docsWithUrls: GrantDocument[] = rawDocs.map((d) => {
    const path = String(d.storage_path || '');
    return {
      id: String(d.id),
      application_id: String(d.application_id),
      file_name: String(d.file_name),
      mime_type: String(d.mime_type),
      size_bytes: Number(d.size_bytes),
      category: d.category as DocumentCategory,
      review_status: d.review_status as DocumentReviewStatus,
      review_note: d.review_note ? String(d.review_note) : undefined,
      storage_url: signedUrlMap.get(path) || path,
      uploaded_by: String(d.uploaded_by),
      request_id: d.request_id ? String(d.request_id) : null,
      uploaded_at: String(d.uploaded_at),
    };
  });

  const apps: ApplicationRecord[] = (appsRes.data || []).map((row) => {
    const appId = String(row.id);
    const revRow = (reviewsRes.data || []).find((r) => r.application_id === appId) || null;
    const awdRow = (awardsRes.data || []).find((a) => a.application_id === appId) || null;
    const dsbRow = (disbRes.data || []).find((d) => d.application_id === appId) || null;
    const reviewer = row.assigned_reviewer_id ? profileMap.get(String(row.assigned_reviewer_id)) : null;

    const details: ApplicationDetails = detailsMap.get(appId) || {
      application_id: appId,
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
    };

    const funding_request: FundingRequest = fundingMap.get(appId) || {
      application_id: appId,
      requested_amount: 15000,
      primary_category: 'Housing Stability & Expenses',
      intended_use: '',
      estimated_costs: [{ id: 'cost-1', label: '', amount: 15000, notes: '' }],
      amount_explanation: '',
      expected_outcome: '',
      payment_preference: 'bank_transfer',
      bank_institution_hint: '',
      check_mailing_same_as_residential: true,
      check_mailing_address: '',
    };

    return {
      id: appId,
      reference_number: String(row.reference_number),
      applicant_id: String(row.applicant_id),
      status: row.status as ApplicationStatus,
      assigned_reviewer_id: row.assigned_reviewer_id ? String(row.assigned_reviewer_id) : null,
      assigned_reviewer_name: reviewer?.full_name || null,
      current_step: Number(row.current_step || 1),
      certified: Boolean(row.certified),
      certified_at: row.certified_at ? String(row.certified_at) : null,
      submitted_at: row.submitted_at ? String(row.submitted_at) : null,
      sla_due_at: row.sla_due_at ? String(row.sla_due_at) : null,
      decision_at: row.decision_at ? String(row.decision_at) : null,
      decision_reason: row.decision_reason ? String(row.decision_reason) : null,
      created_at: String(row.created_at),
      updated_at: String(row.updated_at),
      details: {
        ...details,
        monthly_personal_income: Number(details.monthly_personal_income || 0),
        monthly_household_income: Number(details.monthly_household_income || 0),
        monthly_housing_expense: Number(details.monthly_housing_expense || 0),
        monthly_other_expenses: Number(details.monthly_other_expenses || 0),
      },
      funding_request: {
        ...funding_request,
        requested_amount: Number(funding_request.requested_amount || 15000),
        estimated_costs: Array.isArray(funding_request.estimated_costs) ? funding_request.estimated_costs : [],
      },
      documents: docsWithUrls.filter((d) => d.application_id === appId),
      info_requests: (infoRes.data || []).filter((r) => r.application_id === appId) as ApplicationRecord['info_requests'],
      review: revRow
        ? {
            ...(revRow as NonNullable<ApplicationRecord['review']>),
            reviewer_name: profileMap.get(String(revRow.reviewer_id))?.full_name || 'Program Officer',
            recommended_amount: Number(revRow.recommended_amount || 0),
          }
        : null,
      status_history: (historyRes.data || []).filter((h) => h.application_id === appId) as ApplicationRecord['status_history'],
      award: awdRow
        ? {
            ...(awdRow as NonNullable<ApplicationRecord['award']>),
            approved_amount: Number(awdRow.approved_amount || 0),
          }
        : null,
      disbursement: dsbRow
        ? {
            ...(dsbRow as NonNullable<ApplicationRecord['disbursement']>),
            amount: Number(dsbRow.amount || 0),
          }
        : null,
    };
  });

  return {
    backend_mode: 'supabase',
    settings,
    applications: apps,
    profiles,
    notifications: (notifRes.data || []) as PlatformSnapshot['notifications'],
    email_logs: (emailRes.data || []) as PlatformSnapshot['email_logs'],
    audit_logs: (auditRes.data || []) as PlatformSnapshot['audit_logs'],
    contact_inquiries: (contactRes.data || []) as PlatformSnapshot['contact_inquiries'],
  };
}

function pushLocalEmail(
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
) {
  const rendered = renderEmailTemplate(params.templateKey, {
    recipientName: params.recipientName,
    referenceNumber: params.referenceNumber,
    statusLabel: params.statusLabel,
    note: params.note,
    amount: params.amount,
    paymentMethodLabel: params.paymentMethodLabel,
    trackingReference: params.trackingReference,
  });
  const log = {
    id: makeId('eml'),
    application_id: params.applicationId,
    recipient_email: params.recipientEmail,
    recipient_name: params.recipientName,
    template_key: params.templateKey,
    subject: params.customSubject || rendered.subject,
    html_preview: rendered.html,
    status: 'Logged (Preview)' as const,
    provider: 'local_queue' as const,
    created_at: new Date().toISOString(),
  };
  store.email_logs.unshift(log);
  return log;
}

let apiMode: 'unknown' | 'express' | 'local' = 'unknown';

async function tryExpressJson<T>(url: string, options?: RequestInit): Promise<T | null> {
  if (isSupabaseConfigured || apiMode === 'local') return null;
  try {
    const res = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...(options?.headers || {}),
      },
      ...options,
    });
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      apiMode = 'local';
      return null;
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 404 && url === '/api/snapshot') {
        apiMode = 'local';
        return null;
      }
      throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
    }
    apiMode = 'express';
    return data as T;
  } catch (err) {
    if (err instanceof TypeError) {
      apiMode = 'local';
      return null;
    }
    throw err;
  }
}

export const grantApi = {
  isSupabaseMode: isSupabaseConfigured,

  async fetchSnapshot(): Promise<PlatformSnapshot> {
    if (isSupabaseConfigured) return supabaseFetchSnapshot();
    const remote = await tryExpressJson<PlatformSnapshot>('/api/snapshot');
    if (remote) return remote;
    const store = readLocalStore();
    return { ...store, profiles: store.profiles.map(sanitizeProfile) };
  },

  async register(payload: {
    email: string;
    full_name: string;
    phone?: string;
    state?: string;
    password?: string;
  }): Promise<{ profile: Profile }> {
    if (isSupabaseConfigured) {
      if (!payload.password || payload.password.length < 6) {
        throw new Error('Password must be at least 6 characters.');
      }
      const { data, error } = await supabase!.auth.signUp({
        email: payload.email.trim().toLowerCase(),
        password: payload.password,
        options: {
          data: {
            app: 'cmgf',
            full_name: payload.full_name.trim(),
          },
        },
      });
      if (error) throw new Error(error.message);
      if (!data.user) throw new Error('Account created — please check your email to confirm before signing in.');

      const now = new Date().toISOString();
      const row = {
        id: data.user.id,
        email: payload.email.trim().toLowerCase(),
        full_name: payload.full_name.trim(),
        phone: (payload.phone || '').trim(),
        role: 'applicant' as UserRole,
        email_verified: Boolean(data.user.email_confirmed_at),
        state: (payload.state || '').trim().toUpperCase(),
        created_at: now,
        updated_at: now,
      };
      if (data.session) {
        const db = cmgfDb();
        await db.from('profiles').upsert(row, { onConflict: 'id' });
        const welcome = renderEmailTemplate('welcome_account', { recipientName: row.full_name });
        await db.from('email_logs').insert({
          recipient_email: row.email,
          recipient_name: row.full_name,
          template_key: 'welcome_account',
          subject: welcome.subject,
          html_preview: welcome.html,
          status: 'Logged (Preview)',
          provider: 'local_queue',
        });
      }
      return { profile: row };
    }

    const remote = await tryExpressJson<{ profile: Profile }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (remote) return remote;

    const store = readLocalStore();
    const email = payload.email.trim().toLowerCase();
    if (store.profiles.some((p) => p.email.toLowerCase() === email)) {
      throw new Error('An account with this email already exists. Please sign in.');
    }
    const now = new Date().toISOString();
    const profile: Profile = {
      id: makeId('usr'),
      email,
      full_name: payload.full_name.trim(),
      phone: (payload.phone || '').trim(),
      role: 'applicant',
      email_verified: false,
      state: (payload.state || '').trim().toUpperCase(),
      created_at: now,
      updated_at: now,
    };
    store.profiles.push(profile);
    pushLocalEmail(store, { applicationId: null, recipientEmail: profile.email, recipientName: profile.full_name, templateKey: 'welcome_account' });
    writeLocalStore(store);
    return { profile };
  },

  async login(email: string, password?: string): Promise<{ profile: Profile }> {
    if (isSupabaseConfigured) {
      if (!password) throw new Error('Enter your password to sign in.');
      const { data, error } = await supabase!.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      if (error) throw new Error(error.message);
      const db = cmgfDb();
      let { data: prof } = await db.from('profiles').select('*').eq('id', data.user.id).maybeSingle();
      if (!prof) {
        const now = new Date().toISOString();
        const inserted = {
          id: data.user.id,
          email: data.user.email || email.trim().toLowerCase(),
          full_name: String(data.user.user_metadata?.full_name || data.user.email?.split('@')[0] || 'Applicant'),
          phone: '',
          role: 'applicant' as UserRole,
          email_verified: Boolean(data.user.email_confirmed_at),
          state: '',
          created_at: now,
          updated_at: now,
        };
        const { data: created } = await db.from('profiles').insert(inserted).select('*').single();
        prof = created || inserted;
      }
      return { profile: prof as Profile };
    }

    const remote = await tryExpressJson<{ profile: Profile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (remote) return remote;

    const store = readLocalStore();
    const profile = store.profiles.find((p) => p.email.toLowerCase() === email.trim().toLowerCase());
    if (!profile) throw new Error('No account found for that email address.');
    return { profile: sanitizeProfile(profile) };
  },

  async signOutSupabase(): Promise<void> {
    if (isSupabaseConfigured) {
      await supabase!.auth.signOut();
    }
  },

  async forgotPassword(email: string): Promise<{ ok: boolean; message: string }> {
    if (isSupabaseConfigured) {
      const { error } = await supabase!.auth.resetPasswordForEmail(email.trim().toLowerCase());
      if (error) throw new Error(error.message);
      return { ok: true, message: 'Password reset instructions have been sent to your email.' };
    }
    const remote = await tryExpressJson<{ ok: boolean; message: string }>('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
    if (remote) return remote;
    return { ok: true, message: 'If an account matches that email, recovery instructions have been queued.' };
  },

  async updateProfile(id: string, payload: { full_name?: string; phone?: string; state?: string }): Promise<{ profile: Profile }> {
    if (isSupabaseConfigured) {
      const db = cmgfDb();
      const { data, error } = await db
        .from('profiles')
        .update({ ...payload, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      return { profile: data as Profile };
    }
    const remote = await tryExpressJson<{ profile: Profile }>(`/api/profiles/${encodeURIComponent(id)}`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (remote) return remote;

    const store = readLocalStore();
    const p = store.profiles.find((x) => x.id === id);
    if (!p) throw new Error('Profile not found.');
    if (payload.full_name) p.full_name = payload.full_name.trim();
    if (payload.phone !== undefined) p.phone = payload.phone.trim();
    if (payload.state) p.state = payload.state.trim().toUpperCase();
    p.updated_at = new Date().toISOString();
    writeLocalStore(store);
    return { profile: sanitizeProfile(p) };
  },

  async saveDraft(payload: Partial<ApplicationRecord> & { applicant_id: string }): Promise<{ application: ApplicationRecord }> {
    if (isSupabaseConfigured) {
      const db = cmgfDb();
      const now = new Date().toISOString();
      let appId = isUuid(payload.id) ? payload.id! : '';

      if (!appId) {
        const { data: created, error } = await db
          .from('applications')
          .insert({
            reference_number: generateReferenceNumber(),
            applicant_id: payload.applicant_id,
            status: 'Draft',
            current_step: Number(payload.current_step) || 1,
            certified: Boolean(payload.certified),
            updated_at: now,
          })
          .select('*')
          .single();
        if (error) throw new Error(error.message);
        appId = String(created.id);
        await db.from('application_status_history').insert({
          application_id: appId,
          from_status: null,
          to_status: 'Draft',
          actor_id: payload.applicant_id,
          actor_name: `${payload.details?.first_name || ''} ${payload.details?.last_name || ''}`.trim() || 'Applicant',
          actor_role: 'applicant',
          public_note: 'Draft application created.',
        });
      } else {
        await db
          .from('applications')
          .update({
            current_step: Number(payload.current_step) || 1,
            certified: Boolean(payload.certified),
            updated_at: now,
          })
          .eq('id', appId);
      }

      if (payload.details) {
        await db.from('application_details').upsert(
          {
            ...payload.details,
            application_id: appId,
            date_of_birth: payload.details.date_of_birth || null,
          },
          { onConflict: 'application_id' }
        );
      }
      if (payload.funding_request) {
        await db.from('funding_requests').upsert(
          {
            ...payload.funding_request,
            application_id: appId,
          },
          { onConflict: 'application_id' }
        );
      }
      const snap = await supabaseFetchSnapshot();
      const updated = snap.applications.find((a) => a.id === appId);
      if (!updated) throw new Error('Draft saved but could not reload.');
      return { application: updated };
    }

    const remote = await tryExpressJson<{ application: ApplicationRecord }>('/api/applications/draft', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (remote) return remote;

    const store = readLocalStore();
    const now = new Date().toISOString();
    let appRec = store.applications.find((a) => a.id === payload.id && a.applicant_id === payload.applicant_id);
    if (!appRec) {
      const id = payload.id || makeId('app');
      appRec = {
        id,
        reference_number: generateReferenceNumber(10500 + store.applications.length + 1),
        applicant_id: payload.applicant_id,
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
        details: { ...(payload.details as ApplicationDetails), application_id: id },
        funding_request: { ...(payload.funding_request as FundingRequest), application_id: id },
        documents: [],
        info_requests: [],
        review: null,
        status_history: [
          {
            id: makeId('sh'),
            application_id: id,
            from_status: null,
            to_status: 'Draft',
            actor_id: payload.applicant_id,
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
      if (payload.funding_request) appRec.funding_request = { ...appRec.funding_request, ...payload.funding_request, application_id: appRec.id };
    }
    writeLocalStore(store);
    return { application: appRec };
  },

  async submitApplication(
    id: string,
    payload: Pick<ApplicationRecord, 'details' | 'funding_request'>
  ): Promise<{ application: ApplicationRecord }> {
    if (isSupabaseConfigured) {
      const db = cmgfDb();
      const now = new Date().toISOString();
      const slaDue = new Date(Date.now() + 24 * 3600000).toISOString();

      await db.from('application_details').upsert(
        { ...payload.details, application_id: id, date_of_birth: payload.details.date_of_birth || null },
        { onConflict: 'application_id' }
      );
      await db.from('funding_requests').upsert(
        { ...payload.funding_request, application_id: id },
        { onConflict: 'application_id' }
      );
      const { data: updatedRow, error } = await db
        .from('applications')
        .update({ status: 'Submitted', current_step: 7, certified: true, certified_at: now, submitted_at: now, sla_due_at: slaDue, updated_at: now })
        .eq('id', id)
        .select('*')
        .single();
      if (error) throw new Error(error.message);

      const applicantName = `${payload.details.first_name} ${payload.details.last_name}`.trim() || 'Applicant';
      await db.from('application_status_history').insert({
        application_id: id,
        from_status: 'Draft',
        to_status: 'Submitted',
        actor_id: updatedRow.applicant_id,
        actor_name: applicantName,
        actor_role: 'applicant',
        public_note: `Application submitted with reference ${updatedRow.reference_number}. Target review update within 24 hours.`,
      });
      await db.from('notifications').insert({
        user_id: updatedRow.applicant_id,
        application_id: id,
        title: 'Application Submitted',
        message: `Your application (${updatedRow.reference_number}) has been received.`,
        category: 'status',
      });
      const rendered = renderEmailTemplate('application_submitted', {
        recipientName: applicantName,
        referenceNumber: String(updatedRow.reference_number),
        amount: payload.funding_request.requested_amount,
      });
      await db.from('email_logs').insert({
        application_id: id,
        recipient_email: payload.details.email,
        recipient_name: applicantName,
        template_key: 'application_submitted',
        subject: rendered.subject,
        html_preview: rendered.html,
        status: 'Logged (Preview)',
        provider: 'local_queue',
      });

      const snap = await supabaseFetchSnapshot();
      return { application: snap.applications.find((a) => a.id === id)! };
    }

    const remote = await tryExpressJson<{ application: ApplicationRecord }>(`/api/applications/${encodeURIComponent(id)}/submit`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (remote) return remote;

    const store = readLocalStore();
    const appRec = store.applications.find((a) => a.id === id);
    if (!appRec) throw new Error('Application not found.');
    const now = new Date().toISOString();
    appRec.details = { ...appRec.details, ...payload.details, application_id: appRec.id };
    appRec.funding_request = { ...appRec.funding_request, ...payload.funding_request, application_id: appRec.id };
    appRec.status = 'Submitted';
    appRec.current_step = 7;
    appRec.certified = true;
    appRec.certified_at = now;
    appRec.submitted_at = now;
    appRec.sla_due_at = new Date(Date.now() + store.settings.review_sla_hours * 3600000).toISOString();
    appRec.updated_at = now;
    const name = `${appRec.details.first_name} ${appRec.details.last_name}`.trim() || 'Applicant';
    appRec.status_history.push({
      id: makeId('sh'),
      application_id: appRec.id,
      from_status: 'Draft',
      to_status: 'Submitted',
      actor_id: appRec.applicant_id,
      actor_name: name,
      actor_role: 'applicant',
      public_note: `Application submitted with reference ${appRec.reference_number}.`,
      created_at: now,
    });
    pushLocalEmail(store, {
      applicationId: appRec.id,
      recipientEmail: appRec.details.email,
      recipientName: name,
      templateKey: 'application_submitted',
      referenceNumber: appRec.reference_number,
      amount: appRec.funding_request.requested_amount,
    });
    writeLocalStore(store);
    return { application: appRec };
  },

  async uploadDocument(
    applicationId: string,
    file: File,
    category: DocumentCategory,
    uploadedBy: string,
    requestId?: string
  ) {
    if (isSupabaseConfigured) {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const path = `${uploadedBy}/${applicationId}/${Date.now()}-${safeName}`;
      const { error: uploadErr } = await supabase!.storage
        .from(CMGF_STORAGE_BUCKET)
        .upload(path, file, { contentType: file.type, upsert: false });
      if (uploadErr) throw new Error(uploadErr.message);

      const db = cmgfDb();
      const { data: docRow, error: insErr } = await db
        .from('documents')
        .insert({
          application_id: applicationId,
          file_name: file.name,
          mime_type: file.type,
          size_bytes: file.size,
          category,
          review_status: 'Pending',
          storage_path: path,
          uploaded_by: uploadedBy,
          request_id: requestId || null,
        })
        .select('*')
        .single();
      if (insErr) throw new Error(insErr.message);

      const { data: signed } = await supabase!.storage.from(CMGF_STORAGE_BUCKET).createSignedUrl(path, 3600);
      return {
        document: {
          ...docRow,
          storage_url: signed?.signedUrl || '',
        } as GrantDocument,
      };
    }

    if (apiMode !== 'local') {
      try {
        const form = new FormData();
        form.append('file', file);
        form.append('category', category);
        form.append('uploaded_by', uploadedBy);
        if (requestId) form.append('request_id', requestId);
        const res = await fetch(`/api/applications/${encodeURIComponent(applicationId)}/upload`, {
          method: 'POST',
          body: form,
        });
        const contentType = res.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
          const data = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error((data as { error?: string }).error || 'Upload failed');
          apiMode = 'express';
          return data;
        }
        apiMode = 'local';
      } catch (err) {
        if (!(err instanceof TypeError)) throw err;
        apiMode = 'local';
      }
    }

    const store = readLocalStore();
    const appRec = store.applications.find((a) => a.id === applicationId);
    if (!appRec) throw new Error('Application not found.');
    const doc = {
      id: makeId('doc'),
      application_id: applicationId,
      file_name: file.name,
      mime_type: file.type,
      size_bytes: file.size,
      category,
      review_status: 'Pending' as DocumentReviewStatus,
      storage_url: '',
      uploaded_by: uploadedBy,
      request_id: requestId || null,
      uploaded_at: new Date().toISOString(),
    };
    appRec.documents.push(doc);
    writeLocalStore(store);
    return { document: doc };
  },

  async respondToInfoRequest(applicationId: string, requestId: string, responseText: string): Promise<{ application: ApplicationRecord }> {
    if (isSupabaseConfigured) {
      const db = cmgfDb();
      const now = new Date().toISOString();
      await db.from('additional_info_requests').update({ status: 'Responded', applicant_response: responseText, responded_at: now }).eq('id', requestId);
      await db.from('applications').update({ status: 'Verification in Progress', updated_at: now }).eq('id', applicationId);
      const snap = await supabaseFetchSnapshot();
      return { application: snap.applications.find((a) => a.id === applicationId)! };
    }
    const remote = await tryExpressJson<{ application: ApplicationRecord }>(
      `/api/applications/${encodeURIComponent(applicationId)}/info-response`,
      { method: 'POST', body: JSON.stringify({ request_id: requestId, response_text: responseText }) }
    );
    if (remote) return remote;
    const store = readLocalStore();
    const appRec = store.applications.find((a) => a.id === applicationId);
    if (!appRec) throw new Error('Application not found.');
    const req = appRec.info_requests.find((r) => r.id === requestId);
    if (req) { req.status = 'Responded'; req.applicant_response = responseText; req.responded_at = new Date().toISOString(); }
    if (appRec.status === 'Additional Information Required') appRec.status = 'Verification in Progress';
    writeLocalStore(store);
    return { application: appRec };
  },

  async acceptAward(applicationId: string, payload: Record<string, unknown>): Promise<{ application: ApplicationRecord }> {
    if (isSupabaseConfigured) {
      const db = cmgfDb();
      const snap = await supabaseFetchSnapshot();
      const appRec = snap.applications.find((a) => a.id === applicationId);
      if (!appRec || !appRec.award) throw new Error('Award not found.');
      const now = new Date().toISOString();
      const method = payload.payment_method === 'physical_check' ? 'physical_check' : 'bank_transfer';
      const dest =
        method === 'bank_transfer'
          ? `${String(payload.bank_name)} · ••••${String(payload.account_number).slice(-4)}`
          : `Check to ${String(payload.payee_name)}`;
      await db.from('awards').update({
        accepted_at: now,
        acceptance_signature: String(payload.acceptance_signature),
        payment_method: method,
        payment_details_submitted: true,
        payment_destination_label: dest,
        status: 'Payment Info Submitted',
      }).eq('id', appRec.award.id);
      await db.from('disbursements').insert({
        award_id: appRec.award.id,
        application_id: applicationId,
        applicant_name: `${appRec.details.first_name} ${appRec.details.last_name}`.trim(),
        reference_number: appRec.reference_number,
        amount: appRec.award.approved_amount,
        method,
        destination_summary: dest,
        status: 'Pending Verification',
        initiated_at: now,
        updated_by: String(payload.acceptance_signature),
      });
      await db.from('applications').update({ status: 'Award Processing', updated_at: now }).eq('id', applicationId);
      const updated = await supabaseFetchSnapshot();
      return { application: updated.applications.find((a) => a.id === applicationId)! };
    }
    const remote = await tryExpressJson<{ application: ApplicationRecord }>(
      `/api/applications/${encodeURIComponent(applicationId)}/accept-award`,
      { method: 'POST', body: JSON.stringify(payload) }
    );
    if (remote) return remote;
    const store = readLocalStore();
    const appRec = store.applications.find((a) => a.id === applicationId);
    if (!appRec || !appRec.award) throw new Error('Award not found.');
    const now = new Date().toISOString();
    const method = payload.payment_method === 'physical_check' ? 'physical_check' : 'bank_transfer';
    const dest = method === 'bank_transfer' ? `${String(payload.bank_name)} · ••••${String(payload.account_number).slice(-4)}` : `Check to ${String(payload.payee_name)}`;
    appRec.award.accepted_at = now;
    appRec.award.acceptance_signature = String(payload.acceptance_signature);
    appRec.award.payment_method = method;
    appRec.award.payment_details_submitted = true;
    appRec.award.payment_destination_label = dest;
    appRec.award.status = 'Payment Info Submitted';
    appRec.status = 'Award Processing';
    appRec.disbursement = {
      id: makeId('disb'),
      award_id: appRec.award.id,
      application_id: appRec.id,
      applicant_name: `${appRec.details.first_name} ${appRec.details.last_name}`.trim(),
      reference_number: appRec.reference_number,
      amount: appRec.award.approved_amount,
      method,
      destination_summary: dest,
      status: 'Pending Verification',
      tracking_reference: null,
      initiated_at: now,
      completed_at: null,
      updated_by: String(payload.acceptance_signature),
    };
    writeLocalStore(store);
    return { application: appRec };
  },

  async saveReview(applicationId: string, payload: Record<string, unknown>): Promise<{ application: ApplicationRecord }> {
    if (isSupabaseConfigured) {
      const db = cmgfDb();
      const { error } = await db.from('application_reviews').upsert({
        application_id: applicationId,
        reviewer_id: String(payload.reviewer_id),
        eligibility_verified: Boolean(payload.eligibility_verified),
        financial_need_assessment: String(payload.financial_need_assessment || ''),
        funding_request_evaluation: String(payload.funding_request_evaluation || ''),
        eligibility_score: Number(payload.eligibility_score || 4),
        need_score: Number(payload.need_score || 4),
        impact_score: Number(payload.impact_score || 4),
        recommendation: String(payload.recommendation || 'Approve'),
        recommended_amount: Number(payload.recommended_amount || 0),
        internal_notes: String(payload.internal_notes || ''),
        updated_at: new Date().toISOString(),
      }, { onConflict: 'application_id' });
      if (error) throw new Error(error.message);
      const snap = await supabaseFetchSnapshot();
      return { application: snap.applications.find((a) => a.id === applicationId)! };
    }
    const remote = await tryExpressJson<{ application: ApplicationRecord }>(
      `/api/admin/applications/${encodeURIComponent(applicationId)}/review`,
      { method: 'POST', body: JSON.stringify(payload) }
    );
    if (remote) return remote;
    const store = readLocalStore();
    const appRec = store.applications.find((a) => a.id === applicationId);
    if (!appRec) throw new Error('Application not found.');
    appRec.review = {
      id: appRec.review?.id || makeId('rev'),
      application_id: appRec.id,
      reviewer_id: String(payload.reviewer_id || 'usr-admin-01'),
      reviewer_name: String(payload.reviewer_name || 'Claire Henderson'),
      eligibility_verified: Boolean(payload.eligibility_verified),
      financial_need_assessment: String(payload.financial_need_assessment || ''),
      funding_request_evaluation: String(payload.funding_request_evaluation || ''),
      eligibility_score: Number(payload.eligibility_score || 4),
      need_score: Number(payload.need_score || 4),
      impact_score: Number(payload.impact_score || 4),
      recommendation: (payload.recommendation as 'Approve' | 'Request Information' | 'Decline') || 'Approve',
      recommended_amount: Number(payload.recommended_amount || appRec.funding_request.requested_amount),
      internal_notes: String(payload.internal_notes || ''),
      updated_at: new Date().toISOString(),
    };
    writeLocalStore(store);
    return { application: appRec };
  },

  async updateApplicationStatus(
    applicationId: string,
    payload: {
      to_status: ApplicationStatus;
      actor_id: string;
      actor_name: string;
      actor_role: UserRole;
      public_note?: string;
      internal_note?: string;
      approved_amount?: number;
      award_terms_summary?: string;
      assigned_reviewer_id?: string;
      assigned_reviewer_name?: string;
    }
  ): Promise<{ application: ApplicationRecord }> {
    if (isSupabaseConfigured) {
      const db = cmgfDb();
      const snap = await supabaseFetchSnapshot();
      const appRec = snap.applications.find((a) => a.id === applicationId);
      if (!appRec) throw new Error('Application not found.');
      if (!isValidStatusTransition(appRec.status, payload.to_status)) {
        throw new Error(`Transition from "${appRec.status}" to "${payload.to_status}" is not permitted.`);
      }
      const now = new Date().toISOString();
      await db.from('applications').update({ status: payload.to_status, updated_at: now, decision_at: ['Approved', 'Not Approved'].includes(payload.to_status) ? now : appRec.decision_at }).eq('id', applicationId);
      if (payload.to_status === 'Approved') {
        await db.from('awards').upsert({
          application_id: applicationId,
          applicant_id: appRec.applicant_id,
          approved_amount: Number(payload.approved_amount || appRec.funding_request.requested_amount),
          award_terms_summary: payload.award_terms_summary || 'Direct non-repayable grant award.',
          approved_by: payload.actor_id,
          approved_at: now,
          payment_method: appRec.funding_request.payment_preference,
          status: 'Pending Acceptance',
        }, { onConflict: 'application_id' });
      }
      await db.from('application_status_history').insert({
        application_id: applicationId,
        from_status: appRec.status,
        to_status: payload.to_status,
        actor_id: payload.actor_id,
        actor_name: payload.actor_name,
        actor_role: payload.actor_role,
        public_note: payload.public_note || `Status updated to ${payload.to_status}.`,
      });
      await db.from('audit_logs').insert({
        actor_id: payload.actor_id,
        actor_name: payload.actor_name,
        actor_role: payload.actor_role,
        action: 'STATUS_CHANGED',
        entity_type: 'application',
        entity_id: applicationId,
        summary: `Updated ${appRec.reference_number} from ${appRec.status} to ${payload.to_status}.`,
      });
      const updated = await supabaseFetchSnapshot();
      return { application: updated.applications.find((a) => a.id === applicationId)! };
    }
    const remote = await tryExpressJson<{ application: ApplicationRecord }>(
      `/api/admin/applications/${encodeURIComponent(applicationId)}/status`,
      { method: 'POST', body: JSON.stringify(payload) }
    );
    if (remote) return remote;
    const store = readLocalStore();
    const appRec = store.applications.find((a) => a.id === applicationId);
    if (!appRec) throw new Error('Application not found.');
    if (!isValidStatusTransition(appRec.status, payload.to_status)) {
      throw new Error(`Transition from "${appRec.status}" to "${payload.to_status}" is not permitted.`);
    }
    const now = new Date().toISOString();
    const prev = appRec.status;
    appRec.status = payload.to_status;
    appRec.updated_at = now;
    if (payload.to_status === 'Approved') {
      appRec.award = {
        id: makeId('awd'),
        application_id: appRec.id,
        applicant_id: appRec.applicant_id,
        approved_amount: Number(payload.approved_amount || appRec.funding_request.requested_amount),
        award_terms_summary: payload.award_terms_summary || 'Direct non-repayable grant award.',
        approved_by: payload.actor_name,
        approved_at: now,
        accepted_at: null,
        acceptance_signature: null,
        payment_method: appRec.funding_request.payment_preference,
        payment_details_submitted: false,
        payment_destination_label: null,
        status: 'Pending Acceptance',
      };
    }
    appRec.status_history.push({ id: makeId('sh'), application_id: appRec.id, from_status: prev, to_status: payload.to_status, actor_id: payload.actor_id, actor_name: payload.actor_name, actor_role: payload.actor_role, public_note: payload.public_note || `Status updated to ${payload.to_status}.`, created_at: now });
    writeLocalStore(store);
    return { application: appRec };
  },

  async requestAdditionalInfo(applicationId: string, payload: { title: string; instructions: string; due_date?: string; actor_id: string; actor_name: string }): Promise<{ application: ApplicationRecord }> {
    if (isSupabaseConfigured) {
      const db = cmgfDb();
      await db.from('additional_info_requests').insert({
        application_id: applicationId,
        requested_by: payload.actor_id,
        requested_by_name: payload.actor_name,
        title: payload.title,
        instructions: payload.instructions,
        due_date: payload.due_date || new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
        status: 'Open',
      });
      await db.from('applications').update({ status: 'Additional Information Required', updated_at: new Date().toISOString() }).eq('id', applicationId);
      const updated = await supabaseFetchSnapshot();
      return { application: updated.applications.find((a) => a.id === applicationId)! };
    }
    const remote = await tryExpressJson<{ application: ApplicationRecord }>(
      `/api/admin/applications/${encodeURIComponent(applicationId)}/request-info`,
      { method: 'POST', body: JSON.stringify(payload) }
    );
    if (remote) return remote;
    const store = readLocalStore();
    const appRec = store.applications.find((a) => a.id === applicationId);
    if (!appRec) throw new Error('Application not found.');
    appRec.info_requests.unshift({ id: makeId('req'), application_id: appRec.id, requested_by: payload.actor_id, requested_by_name: payload.actor_name, title: payload.title, instructions: payload.instructions, due_date: payload.due_date || new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10), status: 'Open', created_at: new Date().toISOString() });
    appRec.status = 'Additional Information Required';
    writeLocalStore(store);
    return { application: appRec };
  },

  async reviewDocument(docId: string, reviewStatus: DocumentReviewStatus, reviewNote: string) {
    if (isSupabaseConfigured) {
      const { data, error } = await cmgfDb().from('documents').update({ review_status: reviewStatus, review_note: reviewNote }).eq('id', docId).select('*').single();
      if (error) throw new Error(error.message);
      return { document: data };
    }
    const remote = await tryExpressJson(`/api/admin/documents/${encodeURIComponent(docId)}/review`, { method: 'POST', body: JSON.stringify({ review_status: reviewStatus, review_note: reviewNote }) });
    if (remote) return remote;
    const store = readLocalStore();
    for (const appRec of store.applications) {
      const doc = appRec.documents.find((d) => d.id === docId);
      if (doc) { doc.review_status = reviewStatus; doc.review_note = reviewNote; writeLocalStore(store); return { document: doc }; }
    }
    throw new Error('Document not found.');
  },

  async updateDisbursement(disbursementId: string, payload: { status: DisbursementStatus; tracking_reference?: string; actor_id: string; actor_name: string }): Promise<{ application: ApplicationRecord }> {
    if (isSupabaseConfigured) {
      const db = cmgfDb();
      const now = new Date().toISOString();
      const { data: dRow, error } = await db.from('disbursements').update({
        status: payload.status,
        tracking_reference: payload.tracking_reference || null,
        completed_at: payload.status === 'Completed' ? now : null,
        updated_by: payload.actor_name,
      }).eq('id', disbursementId).select('*').single();
      if (error) throw new Error(error.message);
      if (payload.status === 'Completed') {
        await db.from('applications').update({ status: 'Payment Completed', updated_at: now }).eq('id', dRow.application_id);
        await db.from('awards').update({ status: 'Disbursed' }).eq('id', dRow.award_id);
      }
      const updated = await supabaseFetchSnapshot();
      return { application: updated.applications.find((a) => a.id === dRow.application_id)! };
    }
    const remote = await tryExpressJson<{ application: ApplicationRecord }>(
      `/api/admin/disbursements/${encodeURIComponent(disbursementId)}/update`,
      { method: 'POST', body: JSON.stringify(payload) }
    );
    if (remote) return remote;
    const store = readLocalStore();
    const appRec = store.applications.find((a) => a.disbursement?.id === disbursementId);
    if (!appRec || !appRec.disbursement) throw new Error('Disbursement not found.');
    appRec.disbursement.status = payload.status;
    if (payload.tracking_reference) appRec.disbursement.tracking_reference = payload.tracking_reference;
    if (payload.status === 'Completed') { appRec.disbursement.completed_at = new Date().toISOString(); appRec.status = 'Payment Completed'; if (appRec.award) appRec.award.status = 'Disbursed'; }
    writeLocalStore(store);
    return { application: appRec };
  },

  async updateSettings(payload: Partial<ProgramSettings> & { actor_id: string; actor_name: string }): Promise<{ settings: ProgramSettings }> {
    if (isSupabaseConfigured) {
      const { actor_id: _a, actor_name: _b, ...updates } = payload;
      const { data, error } = await cmgfDb().from('program_settings').update({ ...updates, updated_at: new Date().toISOString() }).eq('id', 'default').select('*').single();
      if (error) throw new Error(error.message);
      return { settings: mapSettings(data as Record<string, unknown>) };
    }
    const remote = await tryExpressJson<{ settings: ProgramSettings }>('/api/admin/settings', { method: 'POST', body: JSON.stringify(payload) });
    if (remote) return remote;
    const store = readLocalStore();
    store.settings = { ...store.settings, ...payload, updated_at: new Date().toISOString() };
    writeLocalStore(store);
    return { settings: store.settings };
  },

  async updateProfileRole(profileId: string, role: UserRole, actorId: string, actorName: string): Promise<{ profile: Profile }> {
    if (isSupabaseConfigured) {
      const { data, error } = await cmgfDb().from('profiles').update({ role, updated_at: new Date().toISOString() }).eq('id', profileId).select('*').single();
      if (error) throw new Error(error.message);
      return { profile: data as Profile };
    }
    const remote = await tryExpressJson<{ profile: Profile }>(`/api/admin/profiles/${encodeURIComponent(profileId)}/role`, { method: 'POST', body: JSON.stringify({ role, actor_id: actorId, actor_name: actorName }) });
    if (remote) return remote;
    const store = readLocalStore();
    const p = store.profiles.find((x) => x.id === profileId);
    if (!p) throw new Error('Profile not found.');
    p.role = role;
    writeLocalStore(store);
    return { profile: sanitizeProfile(p) };
  },

  async sendEmail(payload: { application_id: string | null; recipient_email: string; recipient_name: string; template_key: EmailTemplateKey; subject?: string; note?: string }) {
    if (isSupabaseConfigured) {
      const rendered = renderEmailTemplate(payload.template_key, { recipientName: payload.recipient_name, note: payload.note });
      const { data, error } = await cmgfDb().from('email_logs').insert({
        application_id: payload.application_id,
        recipient_email: payload.recipient_email,
        recipient_name: payload.recipient_name,
        template_key: payload.template_key,
        subject: payload.subject || rendered.subject,
        html_preview: rendered.html,
        status: 'Logged (Preview)',
        provider: 'local_queue',
      }).select('*').single();
      if (error) throw new Error(error.message);
      return { email_log: data };
    }
    const remote = await tryExpressJson('/api/admin/email/send', { method: 'POST', body: JSON.stringify(payload) });
    if (remote) return remote;
    const store = readLocalStore();
    const log = pushLocalEmail(store, { applicationId: payload.application_id, recipientEmail: payload.recipient_email, recipientName: payload.recipient_name, templateKey: payload.template_key, customSubject: payload.subject, note: payload.note });
    writeLocalStore(store);
    return { email_log: log };
  },

  async markNotificationRead(id: string) {
    if (isSupabaseConfigured) {
      await cmgfDb().from('notifications').update({ read_at: new Date().toISOString() }).eq('id', id);
      return { ok: true };
    }
    const remote = await tryExpressJson(`/api/notifications/${encodeURIComponent(id)}/read`, { method: 'POST' });
    if (remote) return remote;
    const store = readLocalStore();
    const n = store.notifications.find((x) => x.id === id);
    if (n) n.read_at = new Date().toISOString();
    writeLocalStore(store);
    return { ok: true };
  },

  async submitContact(payload: { full_name: string; email: string; phone?: string; topic: string; reference_number?: string; message: string }) {
    if (isSupabaseConfigured) {
      const { error } = await cmgfDb().from('contact_inquiries').insert({
        full_name: payload.full_name,
        email: payload.email,
        phone: payload.phone || '',
        topic: payload.topic,
        reference_number: payload.reference_number || '',
        message: payload.message,
        status: 'New',
      });
      if (error) throw new Error(error.message);
      return { ok: true };
    }
    const remote = await tryExpressJson('/api/contact', { method: 'POST', body: JSON.stringify(payload) });
    if (remote) return remote;
    const store = readLocalStore();
    const inquiry = { id: makeId('inq'), full_name: payload.full_name, email: payload.email, phone: payload.phone || '', topic: payload.topic, reference_number: payload.reference_number || '', message: payload.message, status: 'New' as const, created_at: new Date().toISOString() };
    store.contact_inquiries.unshift(inquiry);
    writeLocalStore(store);
    return { inquiry };
  },
};
