import { createInitialSeedSnapshot } from '../data/seedData';
import { renderEmailTemplate } from './emailTemplates';
import { generateReferenceNumber, isValidStatusTransition } from './validation';
import { isSupabaseConfigured } from './supabaseClient';
import type {
  ApplicationRecord,
  ApplicationStatus,
  DisbursementStatus,
  DocumentCategory,
  DocumentReviewStatus,
  EmailTemplateKey,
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
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${rand}`;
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
  if (apiMode === 'local') return null;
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

  async forgotPassword(email: string): Promise<{ ok: boolean; message: string }> {
    const remote = await tryExpressJson<{ ok: boolean; message: string }>('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
    if (remote) return remote;
    return { ok: true, message: 'If an account matches that email, recovery instructions have been queued.' };
  },

  async updateProfile(id: string, payload: { full_name?: string; phone?: string; state?: string }): Promise<{ profile: Profile }> {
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
        details: { ...(payload.details as ApplicationRecord['details']), application_id: id },
        funding_request: { ...(payload.funding_request as ApplicationRecord['funding_request']), application_id: id },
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

  async respondToInfoRequest(
    applicationId: string,
    requestId: string,
    responseText: string
  ): Promise<{ application: ApplicationRecord }> {
    const remote = await tryExpressJson<{ application: ApplicationRecord }>(
      `/api/applications/${encodeURIComponent(applicationId)}/info-response`,
      { method: 'POST', body: JSON.stringify({ request_id: requestId, response_text: responseText }) }
    );
    if (remote) return remote;

    const store = readLocalStore();
    const appRec = store.applications.find((a) => a.id === applicationId);
    if (!appRec) throw new Error('Application not found.');
    const req = appRec.info_requests.find((r) => r.id === requestId);
    if (req) {
      req.status = 'Responded';
      req.applicant_response = responseText;
      req.responded_at = new Date().toISOString();
    }
    if (appRec.status === 'Additional Information Required') {
      appRec.status = 'Verification in Progress';
    }
    writeLocalStore(store);
    return { application: appRec };
  },

  async acceptAward(applicationId: string, payload: Record<string, unknown>): Promise<{ application: ApplicationRecord }> {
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
    const dest =
      method === 'bank_transfer'
        ? `${String(payload.bank_name)} · ••••${String(payload.account_number).slice(-4)}`
        : `Check to ${String(payload.payee_name)}`;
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
      const amt = Number(payload.approved_amount || appRec.funding_request.requested_amount);
      appRec.award = {
        id: makeId('awd'),
        application_id: appRec.id,
        applicant_id: appRec.applicant_id,
        approved_amount: amt,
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
    appRec.status_history.push({
      id: makeId('sh'),
      application_id: appRec.id,
      from_status: prev,
      to_status: payload.to_status,
      actor_id: payload.actor_id,
      actor_name: payload.actor_name,
      actor_role: payload.actor_role,
      public_note: payload.public_note || `Status updated to ${payload.to_status}.`,
      created_at: now,
    });
    writeLocalStore(store);
    return { application: appRec };
  },

  async requestAdditionalInfo(
    applicationId: string,
    payload: { title: string; instructions: string; due_date?: string; actor_id: string; actor_name: string }
  ): Promise<{ application: ApplicationRecord }> {
    const remote = await tryExpressJson<{ application: ApplicationRecord }>(
      `/api/admin/applications/${encodeURIComponent(applicationId)}/request-info`,
      { method: 'POST', body: JSON.stringify(payload) }
    );
    if (remote) return remote;

    const store = readLocalStore();
    const appRec = store.applications.find((a) => a.id === applicationId);
    if (!appRec) throw new Error('Application not found.');
    const now = new Date().toISOString();
    appRec.info_requests.unshift({
      id: makeId('req'),
      application_id: appRec.id,
      requested_by: payload.actor_id,
      requested_by_name: payload.actor_name,
      title: payload.title,
      instructions: payload.instructions,
      due_date: payload.due_date || new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
      status: 'Open',
      created_at: now,
    });
    appRec.status = 'Additional Information Required';
    writeLocalStore(store);
    return { application: appRec };
  },

  async reviewDocument(docId: string, reviewStatus: DocumentReviewStatus, reviewNote: string) {
    const remote = await tryExpressJson(`/api/admin/documents/${encodeURIComponent(docId)}/review`, {
      method: 'POST',
      body: JSON.stringify({ review_status: reviewStatus, review_note: reviewNote }),
    });
    if (remote) return remote;

    const store = readLocalStore();
    for (const appRec of store.applications) {
      const doc = appRec.documents.find((d) => d.id === docId);
      if (doc) {
        doc.review_status = reviewStatus;
        doc.review_note = reviewNote;
        writeLocalStore(store);
        return { document: doc };
      }
    }
    throw new Error('Document not found.');
  },

  async updateDisbursement(
    disbursementId: string,
    payload: { status: DisbursementStatus; tracking_reference?: string; actor_id: string; actor_name: string }
  ): Promise<{ application: ApplicationRecord }> {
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
    if (payload.status === 'Completed') {
      appRec.disbursement.completed_at = new Date().toISOString();
      appRec.status = 'Payment Completed';
      if (appRec.award) appRec.award.status = 'Disbursed';
    }
    writeLocalStore(store);
    return { application: appRec };
  },

  async updateSettings(payload: Partial<ProgramSettings> & { actor_id: string; actor_name: string }): Promise<{ settings: ProgramSettings }> {
    const remote = await tryExpressJson<{ settings: ProgramSettings }>('/api/admin/settings', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (remote) return remote;

    const store = readLocalStore();
    store.settings = { ...store.settings, ...payload, updated_at: new Date().toISOString() };
    writeLocalStore(store);
    return { settings: store.settings };
  },

  async updateProfileRole(profileId: string, role: UserRole, actorId: string, actorName: string): Promise<{ profile: Profile }> {
    const remote = await tryExpressJson<{ profile: Profile }>(`/api/admin/profiles/${encodeURIComponent(profileId)}/role`, {
      method: 'POST',
      body: JSON.stringify({ role, actor_id: actorId, actor_name: actorName }),
    });
    if (remote) return remote;

    const store = readLocalStore();
    const p = store.profiles.find((x) => x.id === profileId);
    if (!p) throw new Error('Profile not found.');
    p.role = role;
    writeLocalStore(store);
    return { profile: sanitizeProfile(p) };
  },

  async sendEmail(payload: {
    application_id: string | null;
    recipient_email: string;
    recipient_name: string;
    template_key: EmailTemplateKey;
    subject?: string;
    note?: string;
  }) {
    const remote = await tryExpressJson('/api/admin/email/send', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (remote) return remote;

    const store = readLocalStore();
    const log = pushLocalEmail(store, {
      applicationId: payload.application_id,
      recipientEmail: payload.recipient_email,
      recipientName: payload.recipient_name,
      templateKey: payload.template_key,
      customSubject: payload.subject,
      note: payload.note,
    });
    writeLocalStore(store);
    return { email_log: log };
  },

  async markNotificationRead(id: string) {
    const remote = await tryExpressJson(`/api/notifications/${encodeURIComponent(id)}/read`, { method: 'POST' });
    if (remote) return remote;

    const store = readLocalStore();
    const n = store.notifications.find((x) => x.id === id);
    if (n) n.read_at = new Date().toISOString();
    writeLocalStore(store);
    return { ok: true };
  },

  async submitContact(payload: {
    full_name: string;
    email: string;
    phone?: string;
    topic: string;
    reference_number?: string;
    message: string;
  }) {
    const remote = await tryExpressJson('/api/contact', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (remote) return remote;

    const store = readLocalStore();
    const inquiry = {
      id: makeId('inq'),
      full_name: payload.full_name,
      email: payload.email,
      phone: payload.phone || '',
      topic: payload.topic,
      reference_number: payload.reference_number || '',
      message: payload.message,
      status: 'New' as const,
      created_at: new Date().toISOString(),
    };
    store.contact_inquiries.unshift(inquiry);
    writeLocalStore(store);
    return { inquiry };
  },
};
