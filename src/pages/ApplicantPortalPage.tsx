import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Bell,
  CheckCircle2,
  Clock,
  FileText,
  Landmark,
  LogOut,
  Mail,
  Upload,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '../context/AppContext';
import { grantApi } from '../lib/api';
import { formatBytes, formatCurrency, formatDate, formatDateTime } from '../lib/utils';
import { awardPaymentSchema, getStatusVisualMeta } from '../lib/validation';
import { DOCUMENT_CATEGORIES, US_STATES, type ApplicationRecord, type DocumentCategory } from '../types/grant';
import { AuthPanel } from '../components/auth/AuthPanel';
import { Button, FieldLabel, Input, Select, StatusText, Textarea } from '../components/ui/Primitives';

const LIFECYCLE_MILESTONES = [
  'Draft',
  'Submitted',
  'Under Review',
  'Verification',
  'Decision',
  'Award Processing',
  'Payment Completed',
];

export function ApplicantPortalPage() {
  const { currentUser, snapshot, refreshSnapshot, navigate, logout, isStaff } = useApp();
  const [activeTab, setActiveTab] = useState<'overview' | 'details' | 'documents' | 'award' | 'notifications' | 'settings'>('overview');

  // Additional info reply state
  const [replyText, setReplyText] = useState('');
  const [replyBusy, setReplyBusy] = useState(false);

  // Document upload state
  const [docCategory, setDocCategory] = useState<DocumentCategory>('Requested Follow-Up');
  const [uploading, setUploading] = useState(false);

  // Award acceptance state
  const [signature, setSignature] = useState('');
  const [payMethod, setPayMethod] = useState<'bank_transfer' | 'physical_check'>('bank_transfer');
  const [bankName, setBankName] = useState('');
  const [routingNumber, setRoutingNumber] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountType, setAccountType] = useState<'checking' | 'savings'>('checking');
  const [payeeName, setPayeeName] = useState('');
  const [mailingAddress, setMailingAddress] = useState('');
  const [awardBusy, setAwardBusy] = useState(false);

  // Profile settings state
  const [profileName, setProfileName] = useState(currentUser?.full_name || '');
  const [profilePhone, setProfilePhone] = useState(currentUser?.phone || '');
  const [profileState, setProfileState] = useState(currentUser?.state || 'IL');
  const [savingProfile, setSavingProfile] = useState(false);

  if (!currentUser) {
    return (
      <div className="max-w-[1100px] mx-auto px-5 md:px-8 py-14 md:py-20">
        <AuthPanel
          title="Applicant Portal Sign In"
          subtitle="Track your reference number, respond to reviewer requests, upload supporting documents, or accept an approved grant award."
          preferredMode="login"
        />
      </div>
    );
  }

  const userApps: ApplicationRecord[] = (snapshot?.applications || []).filter(
    (a) => a.applicant_id === currentUser.id
  );
  const activeApp: ApplicationRecord | null = userApps[0] || null;
  const userNotifications = (snapshot?.notifications || []).filter((n) => n.user_id === currentUser.id);
  const unreadCount = userNotifications.filter((n) => !n.read_at).length;

  const openInfoRequest = activeApp?.info_requests.find((r) => r.status === 'Open') || null;
  const statusMeta = activeApp ? getStatusVisualMeta(activeApp.status) : null;

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeApp) return;
    setUploading(true);
    try {
      await grantApi.uploadDocument(activeApp.id, file, docCategory, currentUser.id, openInfoRequest?.id);
      await refreshSnapshot();
      toast.success(`Uploaded ${file.name}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleInfoReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeApp || !openInfoRequest || !replyText.trim()) return;
    setReplyBusy(true);
    try {
      await grantApi.respondToInfoRequest(activeApp.id, openInfoRequest.id, replyText.trim());
      setReplyText('');
      await refreshSnapshot();
      toast.success('Your response has been sent to your reviewer.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not send response.');
    } finally {
      setReplyBusy(false);
    }
  };

  const handleAcceptAward = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeApp || !activeApp.award) return;

    const paymentPayload =
      payMethod === 'bank_transfer'
        ? {
            payment_method: 'bank_transfer' as const,
            bank_name: bankName,
            routing_number: routingNumber,
            account_number: accountNumber,
            account_type: accountType,
          }
        : {
            payment_method: 'physical_check' as const,
            payee_name: payeeName || currentUser.full_name,
            check_mailing_address: mailingAddress || `${activeApp.details.street_address}, ${activeApp.details.city}, ${activeApp.details.state} ${activeApp.details.zip_code}`,
          };

    const parsed = awardPaymentSchema.safeParse(paymentPayload);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message || 'Check your payment details.');
      return;
    }
    if (signature.trim().length < 2) {
      toast.error('Please type your legal full name to accept the award.');
      return;
    }

    setAwardBusy(true);
    try {
      await grantApi.acceptAward(activeApp.id, {
        ...parsed.data,
        acceptance_signature: signature.trim(),
      });
      await refreshSnapshot();
      toast.success('Award accepted! Your disbursement is now processing.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not submit award acceptance.');
    } finally {
      setAwardBusy(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await grantApi.updateProfile(currentUser.id, {
        full_name: profileName,
        phone: profilePhone,
        state: profileState,
      });
      await refreshSnapshot();
      toast.success('Account settings updated.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const tabs: { id: typeof activeTab; label: string; badge?: number }[] = [
    { id: 'overview', label: 'Overview & Timeline' },
    { id: 'details', label: 'Application Details' },
    { id: 'documents', label: 'Documents' },
    { id: 'award', label: 'Award & Payment' },
    { id: 'notifications', label: 'Notifications', badge: unreadCount || undefined },
    { id: 'settings', label: 'Account Settings' },
  ];

  return (
    <div className="min-h-screen bg-[#FAF7F1]">
      {/* Portal Contextual Header */}
      <div className="bg-[#0B2B1E] text-[#FAF7F1] border-b border-[#1A4D38]">
        <div className="max-w-[1180px] mx-auto px-5 md:px-8 py-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#D9BF84] mb-1">
              Applicant Portal
            </p>
            <h1 className="font-serif text-2xl md:text-3xl font-medium">
              Welcome back, {currentUser.full_name.split(' ')[0]}.
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {isStaff && (
              <Button variant="gold" size="sm" onClick={() => navigate('/admin')}>
                Open Admin Console
              </Button>
            )}
            <Button variant="outlineLight" size="sm" onClick={() => navigate('/')}>
              Public Site
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={logout}
              className="text-[#CFE0D5] hover:text-white hover:bg-[#103A29]"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </Button>
          </div>
        </div>

        {/* Sub-navigation tabs */}
        <div className="bg-white text-[#191714] border-b border-[#DDD5C7]">
          <div className="max-w-[1180px] mx-auto px-5 md:px-8 overflow-x-auto">
            <nav className="flex items-center gap-6 min-w-max" aria-label="Portal sections">
              {tabs.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`py-3.5 text-sm whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
                      active
                        ? 'border-[#B08A42] text-[#0B2B1E] font-semibold'
                        : 'border-transparent text-[#5A5349] hover:text-[#0B2B1E]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {tab.badge ? (
                      <span className="font-mono text-[11px] px-1.5 py-0.5 rounded-sm bg-[#0B2B1E] text-[#D9BF84] tabular-nums">
                        {tab.badge}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      </div>

      <div className="max-w-[1180px] mx-auto px-5 md:px-8 py-10 space-y-8">
        {!activeApp ? (
          <div className="bg-white border border-[#DDD5C7] rounded-md p-10 md:p-16 text-center space-y-4 shadow-[0_14px_38px_-26px_rgba(11,43,30,0.16)]">
            <p className="font-mono text-xs tracking-[0.14em] uppercase text-[#916E2F]">
              $10,000–$50,000 Direct Cash Grant
            </p>
            <h2 className="font-serif text-2xl md:text-3xl font-medium text-[#191714]">
              You have not started a grant application yet.
            </h2>
            <p className="text-sm md:text-base text-[#5A5349] max-w-md mx-auto leading-relaxed">
              Apply for direct, non-repayable cash assistance. Your progress saves automatically
              at every step.
            </p>
            <Button size="lg" onClick={() => navigate('/apply')} className="mt-3">
              Start Application
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        ) : (
          <>
            {/* Summary Strip */}
            <div className="bg-white border border-[#DDD5C7] rounded-md p-6 md:p-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 shadow-[0_12px_32px_-24px_rgba(11,43,30,0.16)]">
              <div>
                <p className="text-xs text-[#5A5349]">Reference Number</p>
                <p className="font-mono text-base font-semibold text-[#191714] mt-1 tabular-nums">
                  {activeApp.reference_number}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#5A5349]">Current Status</p>
                <div className="mt-1.5">
                  <StatusText status={activeApp.status} className="text-sm" />
                </div>
              </div>
              <div>
                <p className="text-xs text-[#5A5349]">
                  {activeApp.award ? 'Approved Award' : 'Requested Amount'}
                </p>
                <p className="font-mono text-lg font-semibold text-[#0B2B1E] mt-1 tabular-nums">
                  {formatCurrency(activeApp.award?.approved_amount ?? activeApp.funding_request.requested_amount)}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#5A5349]">
                  {activeApp.status === 'Draft' ? 'Action' : 'Target Review Update'}
                </p>
                {activeApp.status === 'Draft' ? (
                  <Button size="sm" onClick={() => navigate('/apply')} className="mt-1">
                    Resume Draft
                  </Button>
                ) : (
                  <p className="text-sm text-[#191714] mt-1 tabular-nums">
                    {activeApp.decision_at
                      ? `Decided ${formatDate(activeApp.decision_at)}`
                      : formatDateTime(activeApp.sla_due_at)}
                  </p>
                )}
              </div>
            </div>

            {/* Action Required Alert for Additional Information */}
            {openInfoRequest && activeTab !== 'award' && (
              <div className="bg-[#FBF0EC] border border-[#E5C5B8] p-6 space-y-4">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-[#7D2626] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-[#7D2626] mb-0.5">
                      Action Required · Requested by {openInfoRequest.requested_by_name}
                    </p>
                    <h3 className="font-serif text-xl font-medium text-[#191714]">
                      {openInfoRequest.title}
                    </h3>
                    <p className="text-sm text-[#3A2824] mt-1.5 leading-relaxed">
                      {openInfoRequest.instructions}
                    </p>
                    <p className="text-xs text-[#7D2626] mt-2">
                      Please respond by {formatDate(openInfoRequest.due_date)}.
                    </p>
                  </div>
                </div>

                <form onSubmit={handleInfoReply} className="space-y-3 pt-2 border-t border-[#E5C5B8]">
                  <Textarea
                    rows={3}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Write your response or note any attached document below..."
                  />
                  <div className="flex flex-wrap items-center gap-3">
                    <Button type="submit" size="sm" disabled={replyBusy || !replyText.trim()}>
                      {replyBusy ? 'Submitting...' : 'Send Response'}
                    </Button>
                    <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium border border-[#C5BBA9] bg-white text-[#191714] hover:bg-[#FAF7F1] cursor-pointer min-h-[36px]">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploading ? 'Uploading...' : 'Attach Requested File'}</span>
                      <input type="file" accept=".pdf,.png,.jpg,.jpeg,.webp" onChange={handleUpload} className="sr-only" />
                    </label>
                  </div>
                </form>
              </div>
            )}

            {/* Approval Callout */}
            {activeApp.status === 'Approved' && activeApp.award && !activeApp.award.accepted_at && activeTab !== 'award' && (
              <div className="bg-[#E9F0EC] border border-[#B7CEC0] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-6 h-6 text-[#12402C] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-serif text-xl font-medium text-[#191714]">
                      Your grant of {formatCurrency(activeApp.award.approved_amount)} has been approved.
                    </h3>
                    <p className="text-sm text-[#3A4F43] mt-1">
                      Complete your award acceptance and confirm payment details to initiate disbursement.
                    </p>
                  </div>
                </div>
                <Button onClick={() => setActiveTab('award')}>
                  Accept Award
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            )}

            {/* TAB 1: OVERVIEW & TIMELINE */}
            {activeTab === 'overview' && (
              <div className="space-y-8">
                {/* Horizontal Milestone Stepper */}
                <div className="bg-white border border-[#DDD5C7] p-6 md:p-8 overflow-x-auto">
                  <p className="text-xs font-medium tracking-wider text-[#916E2F] mb-4">Application Progress</p>
                  <div className="grid grid-cols-7 gap-2 min-w-[680px]">
                    {LIFECYCLE_MILESTONES.map((label, idx) => {
                      const currentIdx = statusMeta?.stepIndex ?? 0;
                      const done = idx < currentIdx || (activeApp.status === 'Payment Completed' && idx <= 6);
                      const current = idx === currentIdx && activeApp.status !== 'Payment Completed';
                      return (
                        <div key={label} className="space-y-2">
                          <div
                            className={`h-1.5 ${
                              activeApp.status === 'Not Approved' && idx === 4
                                ? 'bg-[#7D2626]'
                                : done || current
                                  ? 'bg-[#12402C]'
                                  : 'bg-[#DDD5C7]'
                            }`}
                          />
                          <p
                            className={`text-xs ${
                              current ? 'font-semibold text-[#12402C]' : done ? 'text-[#191714]' : 'text-[#8B8378]'
                            }`}
                          >
                            {label}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Vertical History Feed */}
                <div className="bg-white border border-[#DDD5C7] p-6 md:p-8 space-y-5">
                  <h2 className="font-serif text-xl font-medium text-[#191714]">Review Timeline &amp; Updates</h2>
                  <div className="border-t border-[#DDD5C7] divide-y divide-[#DDD5C7]">
                    {[...activeApp.status_history].reverse().map((ev) => (
                      <div key={ev.id} className="py-4 grid grid-cols-1 sm:grid-cols-12 gap-2 text-sm">
                        <div className="sm:col-span-3 font-mono text-xs text-[#5A5349] tabular-nums pt-0.5">
                          {formatDateTime(ev.created_at)}
                        </div>
                        <div className="sm:col-span-9 space-y-1">
                          <StatusText status={ev.to_status} />
                          <p className="text-[#191714] leading-relaxed">{ev.public_note}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: APPLICATION DETAILS */}
            {activeTab === 'details' && (
              <div className="bg-white border border-[#DDD5C7] p-6 md:p-8 space-y-8 text-sm">
                <div>
                  <h2 className="font-serif text-xl font-medium text-[#191714] mb-4">Personal &amp; Household Information</h2>
                  <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4 border-t border-[#DDD5C7] pt-4">
                    <div><dt className="text-xs text-[#5A5349]">Full Name</dt><dd className="text-[#191714] font-medium mt-0.5">{activeApp.details.first_name} {activeApp.details.last_name}</dd></div>
                    <div><dt className="text-xs text-[#5A5349]">Email</dt><dd className="text-[#191714] mt-0.5">{activeApp.details.email}</dd></div>
                    <div><dt className="text-xs text-[#5A5349]">Phone</dt><dd className="text-[#191714] mt-0.5 tabular-nums">{activeApp.details.mobile_number}</dd></div>
                    <div><dt className="text-xs text-[#5A5349]">Address</dt><dd className="text-[#191714] mt-0.5">{activeApp.details.street_address}, {activeApp.details.city}, {activeApp.details.state} {activeApp.details.zip_code}</dd></div>
                    <div><dt className="text-xs text-[#5A5349]">Employment</dt><dd className="text-[#191714] mt-0.5">{activeApp.details.employment_status}</dd></div>
                    <div><dt className="text-xs text-[#5A5349]">Monthly Household Income</dt><dd className="font-mono text-[#191714] mt-0.5 tabular-nums">{formatCurrency(activeApp.details.monthly_household_income)}</dd></div>
                  </dl>
                </div>

                <div className="pt-6 border-t border-[#DDD5C7] space-y-4">
                  <h2 className="font-serif text-xl font-medium text-[#191714]">Funding Request &amp; Narrative</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-[#5A5349]">Primary Category</p>
                      <p className="text-[#191714] font-medium mt-0.5">{activeApp.funding_request.primary_category}</p>
                    </div>
                    <div>
                      <p className="text-xs text-[#5A5349]">Requested Payment Method</p>
                      <p className="text-[#191714] font-medium mt-0.5">
                        {activeApp.funding_request.payment_preference === 'bank_transfer'
                          ? 'Bank Transfer (ACH)'
                          : 'Physical Check Delivery'}
                      </p>
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-[#5A5349]">Reason for Applying</p>
                    <p className="text-[#191714] mt-1 leading-relaxed">{activeApp.details.reason_for_applying}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#5A5349]">Intended Use of Funds</p>
                    <p className="text-[#191714] mt-1 leading-relaxed">{activeApp.funding_request.intended_use}</p>
                  </div>

                  {activeApp.funding_request.estimated_costs.length > 0 && (
                    <div className="pt-3">
                      <p className="text-xs font-medium text-[#5A5349] mb-2">Estimated Cost Breakdown</p>
                      <table className="w-full text-sm border-t border-[#DDD5C7]">
                        <tbody className="divide-y divide-[#DDD5C7]">
                          {activeApp.funding_request.estimated_costs.map((c) => (
                            <tr key={c.id}>
                              <td className="py-2.5 text-[#191714]">{c.label}</td>
                              <td className="py-2.5 text-[#5A5349] hidden sm:table-cell">{c.notes}</td>
                              <td className="py-2.5 text-right font-mono tabular-nums text-[#191714]">{formatCurrency(c.amount)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: DOCUMENTS */}
            {activeTab === 'documents' && (
              <div className="bg-white border border-[#DDD5C7] p-6 md:p-8 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#DDD5C7]">
                  <div>
                    <h2 className="font-serif text-xl font-medium text-[#191714]">Supporting Documents</h2>
                    <p className="text-sm text-[#5A5349] mt-1">PDF, PNG, JPG, or WebP files up to 5 MB each.</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <Select
                      value={docCategory}
                      onChange={(e) => setDocCategory(e.target.value as DocumentCategory)}
                      className="w-56"
                    >
                      {DOCUMENT_CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </Select>
                    <label className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 bg-[#12402C] text-white text-sm font-medium cursor-pointer hover:bg-[#0B2B1E]">
                      <Upload className="w-4 h-4" />
                      <span>{uploading ? 'Uploading...' : 'Upload'}</span>
                      <input type="file" accept=".pdf,.png,.jpg,.jpeg,.webp" onChange={handleUpload} className="sr-only" />
                    </label>
                  </div>
                </div>

                {activeApp.documents.length === 0 ? (
                  <p className="text-sm text-[#5A5349] py-6 text-center">No supporting documents uploaded yet.</p>
                ) : (
                  <div className="divide-y divide-[#DDD5C7]">
                    {activeApp.documents.map((doc) => (
                      <div key={doc.id} className="py-4 flex flex-wrap items-center justify-between gap-4 text-sm">
                        <div className="flex items-center gap-3">
                          <FileText className="w-4 h-4 text-[#12402C] shrink-0" />
                          <div>
                            <p className="font-medium text-[#191714]">{doc.file_name}</p>
                            <p className="text-xs text-[#5A5349]">
                              {doc.category} · {formatBytes(doc.size_bytes)} · Uploaded {formatDate(doc.uploaded_at)}
                            </p>
                            {doc.review_note && (
                              <p className="text-xs text-[#916E2F] mt-0.5">Reviewer note: {doc.review_note}</p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <span className={`text-xs font-medium ${doc.review_status === 'Verified' ? 'text-[#12402C]' : doc.review_status === 'Needs Re-upload' ? 'text-[#7D2626]' : 'text-[#5A5349]'}`}>
                            {doc.review_status}
                          </span>
                          {doc.storage_url && (
                            <a href={doc.storage_url} target="_blank" rel="noreferrer" className="text-xs font-medium text-[#12402C] hover:underline">
                              Preview
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: AWARD & PAYMENT */}
            {activeTab === 'award' && (
              <div className="bg-white border border-[#DDD5C7] p-6 md:p-8 space-y-6">
                {!activeApp.award ? (
                  <div className="py-10 text-center space-y-3">
                    <Clock className="w-8 h-8 text-[#916E2F] mx-auto" />
                    <h2 className="font-serif text-xl font-medium text-[#191714]">No award issued yet</h2>
                    <p className="text-sm text-[#5A5349] max-w-md mx-auto leading-relaxed">
                      Once your application completes review and is approved, your grant amount,
                      electronic award agreement, and payment details form will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    <div className="bg-[#E9F0EC] border border-[#B7CEC0] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <p className="text-xs font-medium text-[#12402C] mb-1">Approved Grant Award</p>
                        <p className="font-mono text-3xl font-semibold text-[#12402C] tabular-nums">
                          {formatCurrency(activeApp.award.approved_amount)}
                        </p>
                        <p className="text-sm text-[#3A4F43] mt-2 max-w-xl leading-relaxed">
                          {activeApp.award.award_terms_summary}
                        </p>
                      </div>
                      <div className="text-xs text-[#12402C] shrink-0">
                        <p>Approved {formatDate(activeApp.award.approved_at)}</p>
                        <p className="mt-1 font-semibold">Status: {activeApp.award.status}</p>
                      </div>
                    </div>

                    {!activeApp.award.accepted_at ? (
                      <form onSubmit={handleAcceptAward} className="space-y-6 pt-2">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <button
                            type="button"
                            onClick={() => setPayMethod('bank_transfer')}
                            className={`text-left p-5 border cursor-pointer ${payMethod === 'bank_transfer' ? 'border-[#12402C] bg-[#E9F0EC]' : 'border-[#DDD5C7]'}`}
                          >
                            <Landmark className="w-5 h-5 text-[#12402C] mb-2" />
                            <p className="font-serif text-lg font-medium">Bank Transfer (ACH)</p>
                            <p className="text-xs text-[#5A5349] mt-1">2–3 business days after verification</p>
                          </button>
                          <button
                            type="button"
                            onClick={() => setPayMethod('physical_check')}
                            className={`text-left p-5 border cursor-pointer ${payMethod === 'physical_check' ? 'border-[#12402C] bg-[#E9F0EC]' : 'border-[#DDD5C7]'}`}
                          >
                            <Mail className="w-5 h-5 text-[#12402C] mb-2" />
                            <p className="font-serif text-lg font-medium">Physical Check Delivery</p>
                            <p className="text-xs text-[#5A5349] mt-1">5–7 business days via tracked USPS</p>
                          </button>
                        </div>

                        {payMethod === 'bank_transfer' ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                              <FieldLabel htmlFor="bank_name" required>Bank or Credit Union Name</FieldLabel>
                              <Input id="bank_name" value={bankName} onChange={(e) => setBankName(e.target.value)} placeholder="Chase Bank" />
                            </div>
                            <div>
                              <FieldLabel htmlFor="account_type" required>Account Type</FieldLabel>
                              <Select id="account_type" value={accountType} onChange={(e) => setAccountType(e.target.value as 'checking' | 'savings')}>
                                <option value="checking">Checking</option>
                                <option value="savings">Savings</option>
                              </Select>
                            </div>
                            <div>
                              <FieldLabel htmlFor="routing_number" required>9-Digit Routing Number</FieldLabel>
                              <Input id="routing_number" inputMode="numeric" maxLength={9} value={routingNumber} onChange={(e) => setRoutingNumber(e.target.value.replace(/\D/g, ''))} className="font-mono" placeholder="021000021" />
                            </div>
                            <div>
                              <FieldLabel htmlFor="account_number" required>Account Number</FieldLabel>
                              <Input id="account_number" inputMode="numeric" value={accountNumber} onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, ''))} className="font-mono" placeholder="Enter account number" />
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-4">
                            <div>
                              <FieldLabel htmlFor="payee_name" required>Legal Payee Name</FieldLabel>
                              <Input id="payee_name" value={payeeName} onChange={(e) => setPayeeName(e.target.value)} placeholder={currentUser.full_name} />
                            </div>
                            <div>
                              <FieldLabel htmlFor="check_addr" required>Complete Mailing Address</FieldLabel>
                              <Textarea id="check_addr" rows={2} value={mailingAddress} onChange={(e) => setMailingAddress(e.target.value)} placeholder={`${activeApp.details.street_address}, ${activeApp.details.city}, ${activeApp.details.state} ${activeApp.details.zip_code}`} />
                            </div>
                          </div>
                        )}

                        <div className="border-t border-[#DDD5C7] pt-5 space-y-3">
                          <FieldLabel htmlFor="signature" required hint="Typing your legal full name serves as your electronic signature accepting the grant award agreement.">
                            Electronic Award Acceptance Signature
                          </FieldLabel>
                          <Input id="signature" value={signature} onChange={(e) => setSignature(e.target.value)} placeholder={currentUser.full_name} className="max-w-md font-serif text-lg" />
                        </div>

                        <Button type="submit" size="lg" disabled={awardBusy}>
                          {awardBusy ? 'Submitting...' : 'Accept Award & Submit Payment Details'}
                        </Button>
                      </form>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 border-t border-[#DDD5C7] pt-6 text-sm">
                        <div>
                          <p className="text-xs text-[#5A5349]">Accepted By</p>
                          <p className="font-serif text-base text-[#191714] mt-1">{activeApp.award.acceptance_signature}</p>
                          <p className="text-xs text-[#5A5349] mt-0.5">{formatDateTime(activeApp.award.accepted_at)}</p>
                        </div>
                        <div>
                          <p className="text-xs text-[#5A5349]">Confirmed Payment Destination</p>
                          <p className="font-medium text-[#191714] mt-1">{activeApp.award.payment_destination_label}</p>
                        </div>
                        {activeApp.disbursement && (
                          <>
                            <div>
                              <p className="text-xs text-[#5A5349]">Disbursement Status</p>
                              <p className="font-semibold text-[#12402C] mt-1">{activeApp.disbursement.status}</p>
                            </div>
                            <div>
                              <p className="text-xs text-[#5A5349]">Tracking / Transfer Reference</p>
                              <p className="font-mono text-[#191714] mt-1 tabular-nums">
                                {activeApp.disbursement.tracking_reference || 'Assigned once initiated'}
                              </p>
                            </div>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* TAB 5: NOTIFICATIONS */}
            {activeTab === 'notifications' && (
              <div className="bg-white border border-[#DDD5C7] p-6 md:p-8 space-y-4">
                <h2 className="font-serif text-xl font-medium text-[#191714]">Notifications</h2>
                {userNotifications.length === 0 ? (
                  <p className="text-sm text-[#5A5349] py-6">No notifications yet.</p>
                ) : (
                  <div className="divide-y divide-[#DDD5C7] border-t border-[#DDD5C7]">
                    {userNotifications.map((n) => (
                      <div key={n.id} className="py-4 flex items-start justify-between gap-4">
                        <div className="flex items-start gap-3">
                          <Bell className={`w-4 h-4 mt-1 shrink-0 ${n.read_at ? 'text-[#8B8378]' : 'text-[#12402C]'}`} />
                          <div>
                            <p className={`text-sm ${n.read_at ? 'text-[#191714]' : 'font-semibold text-[#191714]'}`}>{n.title}</p>
                            <p className="text-sm text-[#5A5349] mt-0.5 leading-relaxed">{n.message}</p>
                            <p className="text-xs text-[#8B8378] mt-1 font-mono">{formatDateTime(n.created_at)}</p>
                          </div>
                        </div>
                        {!n.read_at && (
                          <button
                            type="button"
                            onClick={async () => {
                              await grantApi.markNotificationRead(n.id);
                              await refreshSnapshot();
                            }}
                            className="text-xs font-medium text-[#12402C] hover:underline shrink-0 cursor-pointer"
                          >
                            Mark read
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 6: ACCOUNT SETTINGS */}
            {activeTab === 'settings' && (
              <form onSubmit={handleSaveProfile} className="bg-white border border-[#DDD5C7] p-6 md:p-8 max-w-xl space-y-5">
                <div className="flex items-center gap-2.5 pb-4 border-b border-[#DDD5C7]">
                  <User className="w-5 h-5 text-[#12402C]" />
                  <h2 className="font-serif text-xl font-medium text-[#191714]">Profile &amp; Account Settings</h2>
                </div>
                <div>
                  <FieldLabel htmlFor="prof-email">Email Address</FieldLabel>
                  <Input id="prof-email" value={currentUser.email} disabled className="bg-[#FAF7F1] text-[#5A5349]" />
                </div>
                <div>
                  <FieldLabel htmlFor="prof-name">Legal Full Name</FieldLabel>
                  <Input id="prof-name" value={profileName} onChange={(e) => setProfileName(e.target.value)} />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <FieldLabel htmlFor="prof-phone">Mobile Number</FieldLabel>
                    <Input id="prof-phone" value={profilePhone} onChange={(e) => setProfilePhone(e.target.value)} />
                  </div>
                  <div>
                    <FieldLabel htmlFor="prof-state">State</FieldLabel>
                    <Select id="prof-state" value={profileState} onChange={(e) => setProfileState(e.target.value)}>
                      {US_STATES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </Select>
                  </div>
                </div>
                <Button type="submit" disabled={savingProfile}>
                  {savingProfile ? 'Saving...' : 'Save Account Changes'}
                </Button>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}
