import type { EmailTemplateKey } from '../types/grant';
import { formatCurrency } from './utils';

interface EmailTemplatePayload {
  recipientName: string;
  referenceNumber?: string;
  statusLabel?: string;
  note?: string;
  amount?: number;
  paymentMethodLabel?: string;
  trackingReference?: string;
  portalUrl?: string;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function wrapBrandedLayout(subject: string, heading: string, bodyHtml: string, payload: EmailTemplatePayload): string {
  const safeUrl = escapeHtml(payload.portalUrl || 'https://civicmeridian.org/portal');
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#FAF8F4;font-family:'Public Sans',Arial,sans-serif;color:#1C1A17;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#FAF8F4;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background-color:#FFFFFF;border:1px solid #DFD9CE;">
          <tr>
            <td style="background-color:#14452F;padding:24px 32px;color:#FAF8F4;">
              <div style="font-family:Georgia,serif;font-size:20px;font-weight:600;letter-spacing:0.01em;">Civic Meridian Grant Foundation</div>
              <div style="font-size:12px;color:#C8DDD1;margin-top:4px;letter-spacing:0.06em;text-transform:uppercase;">National Direct Cash Grant Program</div>
            </td>
          </tr>
          <tr>
            <td style="padding:36px 32px 24px 32px;">
              ${
                payload.referenceNumber
                  ? `<div style="font-family:'Courier New',monospace;font-size:12px;color:#8C6A2E;margin-bottom:12px;">Reference: ${escapeHtml(payload.referenceNumber)}</div>`
                  : ''
              }
              <h1 style="font-family:Georgia,serif;font-size:26px;font-weight:500;color:#1C1A17;margin:0 0 18px 0;line-height:1.25;">${escapeHtml(heading)}</h1>
              <p style="font-size:15px;line-height:1.65;margin:0 0 16px 0;color:#3A352E;">Dear ${escapeHtml(payload.recipientName)},</p>
              ${bodyHtml}
              <div style="margin-top:28px;margin-bottom:12px;">
                <a href="${safeUrl}" style="display:inline-block;background-color:#14452F;color:#FAF8F4;text-decoration:none;font-size:14px;font-weight:600;padding:12px 24px;">Open Applicant Portal</a>
              </div>
            </td>
          </tr>
          <tr>
            <td style="border-top:1px solid #DFD9CE;background-color:#F0ECE3;padding:20px 32px;font-size:12px;line-height:1.6;color:#5C564D;">
              Civic Meridian Grant Foundation · 1420 Meridian Plaza, Suite 400, Washington, DC 20005<br />
              Questions? Reply to grants@civicmeridian.org or call (800) 555-0194 (Mon–Fri, 8am–6pm ET).
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function renderEmailTemplate(
  templateKey: EmailTemplateKey,
  payload: EmailTemplatePayload
): { subject: string; html: string } {
  const ref = payload.referenceNumber || 'CMGF-PENDING';
  const noteBlock = payload.note
    ? `<div style="background-color:#FAF8F4;border:1px solid #DFD9CE;padding:14px 18px;margin:18px 0;font-size:14px;line-height:1.6;color:#1C1A17;">${escapeHtml(payload.note)}</div>`
    : '';

  switch (templateKey) {
    case 'welcome_account': {
      const subject = 'Welcome to Civic Meridian Grant Foundation';
      return {
        subject,
        html: wrapBrandedLayout(
          subject,
          'Your applicant account is ready.',
          `<p style="font-size:15px;line-height:1.65;color:#3A352E;">Thank you for creating an account with the Civic Meridian Grant Foundation. You may begin, save, and resume your direct cash grant application ($10,000–$50,000) whenever you are ready.</p>
           <p style="font-size:15px;line-height:1.65;color:#3A352E;">Complete applications receive a decision or clear verification update within 24 hours of submission.</p>`,
          payload
        ),
      };
    }
    case 'email_verification': {
      const subject = 'Verify your email address — Civic Meridian';
      return {
        subject,
        html: wrapBrandedLayout(
          subject,
          'Please confirm your email address.',
          `<p style="font-size:15px;line-height:1.65;color:#3A352E;">Confirming your email ensures you promptly receive application updates, additional document requests, and grant award instructions.</p>`,
          payload
        ),
      };
    }
    case 'application_submitted': {
      const subject = `Application Received — ${ref}`;
      return {
        subject,
        html: wrapBrandedLayout(
          subject,
          'We have received your grant application.',
          `<p style="font-size:15px;line-height:1.65;color:#3A352E;">Your application for <strong>${formatCurrency(payload.amount || 0)}</strong> has been submitted successfully. Our review team targets a decision or clear verification update within <strong>24 hours</strong>.</p>${noteBlock}`,
          payload
        ),
      };
    }
    case 'reference_confirmation': {
      const subject = `Reference Number Confirmation — ${ref}`;
      return {
        subject,
        html: wrapBrandedLayout(
          subject,
          'Save your application reference number.',
          `<p style="font-size:15px;line-height:1.65;color:#3A352E;">Please retain <strong>${escapeHtml(ref)}</strong> for all future inquiries regarding your direct cash grant submission. You can track live status updates inside your Applicant Portal at any time.</p>`,
          payload
        ),
      };
    }
    case 'status_update': {
      const subject = `Application Status Update: ${payload.statusLabel || 'Updated'} — ${ref}`;
      return {
        subject,
        html: wrapBrandedLayout(
          subject,
          `Your status is now ${payload.statusLabel || 'updated'}.`,
          `<p style="font-size:15px;line-height:1.65;color:#3A352E;">Our review team has updated your grant application status to <strong>${escapeHtml(payload.statusLabel || 'Updated')}</strong>.</p>${noteBlock}`,
          payload
        ),
      };
    }
    case 'additional_info_required': {
      const subject = `Action Needed: Additional Information Requested — ${ref}`;
      return {
        subject,
        html: wrapBrandedLayout(
          subject,
          'Please provide additional information.',
          `<p style="font-size:15px;line-height:1.65;color:#3A352E;">Before our reviewers can complete your evaluation, please sign in to the Applicant Portal and respond to the request noted below.</p>${noteBlock}`,
          payload
        ),
      };
    }
    case 'decision_approved': {
      const subject = `Grant Decision: Approved — ${ref}`;
      return {
        subject,
        html: wrapBrandedLayout(
          subject,
          'Your direct cash grant has been approved.',
          `<p style="font-size:15px;line-height:1.65;color:#3A352E;">We are pleased to share that the Civic Meridian Grant Foundation has approved your application for an award of <strong>${formatCurrency(payload.amount || 0)}</strong>.</p>
           <p style="font-size:15px;line-height:1.65;color:#3A352E;">Please visit your Applicant Portal to accept your award agreement and confirm your preferred payment method (${escapeHtml(payload.paymentMethodLabel || 'bank transfer or physical check')}).</p>${noteBlock}`,
          payload
        ),
      };
    }
    case 'decision_not_approved': {
      const subject = `Grant Decision Update — ${ref}`;
      return {
        subject,
        html: wrapBrandedLayout(
          subject,
          'Update regarding your grant application.',
          `<p style="font-size:15px;line-height:1.65;color:#3A352E;">Thank you for taking the time to share your circumstances with us. After careful evaluation, we are unable to approve funding for this application cycle.</p>${noteBlock}
           <p style="font-size:15px;line-height:1.65;color:#3A352E;">Applicants may submit a new application after 90 days if their circumstances or supporting materials change.</p>`,
          payload
        ),
      };
    }
    case 'award_accepted': {
      const subject = `Award Agreement Accepted — ${ref}`;
      return {
        subject,
        html: wrapBrandedLayout(
          subject,
          'Thank you for accepting your grant award.',
          `<p style="font-size:15px;line-height:1.65;color:#3A352E;">We have recorded your acceptance of the <strong>${formatCurrency(payload.amount || 0)}</strong> grant award. Our disbursement team is verifying your payment details (${escapeHtml(payload.paymentMethodLabel || 'selected method')}).</p>${noteBlock}`,
          payload
        ),
      };
    }
    case 'payment_update': {
      const subject = `Disbursement Update — ${ref}`;
      return {
        subject,
        html: wrapBrandedLayout(
          subject,
          'Your grant payment status has been updated.',
          `<p style="font-size:15px;line-height:1.65;color:#3A352E;">Status for your <strong>${formatCurrency(payload.amount || 0)}</strong> disbursement via ${escapeHtml(payload.paymentMethodLabel || 'selected method')}: <strong>${escapeHtml(payload.statusLabel || 'Processing')}</strong>.</p>
           ${payload.trackingReference ? `<p style="font-family:'Courier New',monospace;font-size:13px;color:#14452F;">Tracking / Reference: ${escapeHtml(payload.trackingReference)}</p>` : ''}${noteBlock}`,
          payload
        ),
      };
    }
  }
}

export const EMAIL_TEMPLATE_CATALOG: { key: EmailTemplateKey; label: string; trigger: string }[] = [
  { key: 'welcome_account', label: 'Welcome & Account Creation', trigger: 'New applicant registration' },
  { key: 'email_verification', label: 'Email Verification', trigger: 'Verification link dispatch' },
  { key: 'application_submitted', label: 'Application Submitted', trigger: 'Step 7 submission' },
  { key: 'reference_confirmation', label: 'Reference Number Confirmation', trigger: 'CMGF-XXXX generated' },
  { key: 'status_update', label: 'Status Update', trigger: 'Any status transition' },
  { key: 'additional_info_required', label: 'Additional Information Request', trigger: 'Reviewer requests docs/details' },
  { key: 'decision_approved', label: 'Decision: Approved', trigger: 'Grant approved with award amount' },
  { key: 'decision_not_approved', label: 'Decision: Not Approved', trigger: 'Grant declined' },
  { key: 'award_accepted', label: 'Award Acceptance', trigger: 'Applicant signs award agreement' },
  { key: 'payment_update', label: 'Payment Update / Completed', trigger: 'Disbursement initiated or completed' },
];
