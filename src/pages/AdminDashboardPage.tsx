import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BarChart3,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Inbox,
  Landmark,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Search,
  Settings,
  Shield,
  Users,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '../context/AppContext';
import { grantApi } from '../lib/api';
import { EMAIL_TEMPLATE_CATALOG } from '../lib/emailTemplates';
import { downloadCsv, formatBytes, formatCurrency, formatDate, formatDateTime } from '../lib/utils';
import {
  ALL_APPLICATION_STATUSES,
  type ApplicationRecord,
  type ApplicationStatus,
  type DisbursementStatus,
  type EmailLog,
  type EmailTemplateKey,
  type UserRole,
} from '../types/grant';
import { AuthPanel } from '../components/auth/AuthPanel';
import { Button, FieldLabel, Input, Select, StatusText, Textarea } from '../components/ui/Primitives';

type AdminSection =
  | 'overview'
  | 'applications'
  | 'disbursements'
  | 'applicants'
  | 'communications'
  | 'settings'
  | 'analytics'
  | 'accounts';

export function AdminDashboardPage() {
  const { currentUser, isStaff, snapshot, refreshSnapshot, navigate, logout } = useApp();
  const [section, setSection] = useState<AdminSection>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | ApplicationStatus>('All');
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);

  // Review dossier form state
  const [eligVerified, setEligVerified] = useState(true);
  const [eligScore, setEligScore] = useState(4);
  const [needScore, setNeedScore] = useState(4);
  const [impactScore, setImpactScore] = useState(4);
  const [recommendation, setRecommendation] = useState<'Approve' | 'Request Information' | 'Decline'>('Approve');
  const [recommendedAmount, setRecommendedAmount] = useState(20000);
  const [needAssessment, setNeedAssessment] = useState('');
  const [fundingEvaluation, setFundingEvaluation] = useState('');
  const [internalNotes, setInternalNotes] = useState('');

  // Status decision controls
  const [awardAmountInput, setAwardAmountInput] = useState(20000);
  const [decisionNote, setDecisionNote] = useState('');
  const [infoReqTitle, setInfoReqTitle] = useState('');
  const [infoReqBody, setInfoReqBody] = useState('');
  const [actionBusy, setActionBusy] = useState(false);

  // Email preview modal state
  const [previewEmail, setPreviewEmail] = useState<EmailLog | null>(null);
  const [manualEmailTo, setManualEmailTo] = useState('');
  const [manualEmailName, setManualEmailName] = useState('');
  const [manualTemplate, setManualTemplate] = useState<EmailTemplateKey>('status_update');
  const [manualNote, setManualNote] = useState('');

  // Program settings form
  const [poolInput, setPoolInput] = useState(snapshot?.settings.annual_funding_pool || 5000000);
  const [minInput, setMinInput] = useState(snapshot?.settings.min_grant_amount || 10000);
  const [maxInput, setMaxInput] = useState(snapshot?.settings.max_grant_amount || 50000);
  const [slaInput, setSlaInput] = useState(snapshot?.settings.review_sla_hours || 24);
  const [intakeOpen, setIntakeOpen] = useState(snapshot?.settings.intake_open ?? true);

  const applications = snapshot?.applications || [];
  const profiles = snapshot?.profiles || [];
  const settings = snapshot?.settings;

  const selectedApp: ApplicationRecord | null = useMemo(
    () => applications.find((a) => a.id === selectedAppId) || null,
    [applications, selectedAppId]
  );

  const openDossier = (app: ApplicationRecord) => {
    setSelectedAppId(app.id);
    setEligVerified(app.review?.eligibility_verified ?? true);
    setEligScore(app.review?.eligibility_score ?? 4);
    setNeedScore(app.review?.need_score ?? 4);
    setImpactScore(app.review?.impact_score ?? 4);
    setRecommendation(app.review?.recommendation ?? 'Approve');
    setRecommendedAmount(app.review?.recommended_amount ?? app.funding_request.requested_amount);
    setAwardAmountInput(app.award?.approved_amount ?? app.funding_request.requested_amount);
    setNeedAssessment(app.review?.financial_need_assessment ?? '');
    setFundingEvaluation(app.review?.funding_request_evaluation ?? '');
    setInternalNotes(app.review?.internal_notes ?? '');
    setDecisionNote('');
    setInfoReqTitle('');
    setInfoReqBody('');
  };

  // Computed metrics
  const metrics = useMemo(() => {
    const pendingReview = applications.filter((a) =>
      ['Submitted', 'Under Review', 'Verification in Progress'].includes(a.status)
    ).length;
    const approvedApps = applications.filter((a) =>
      ['Approved', 'Award Processing', 'Payment Completed'].includes(a.status)
    );
    const committedFunding = approvedApps.reduce(
      (sum, a) => sum + (a.award?.approved_amount || 0),
      0
    );
    const completedDisbursements = applications
      .filter((a) => a.disbursement?.status === 'Completed')
      .reduce((sum, a) => sum + (a.disbursement?.amount || 0), 0);
    const totalPool = settings?.annual_funding_pool || 5000000;
    const remainingPool = Math.max(0, totalPool - committedFunding);

    return {
      totalApps: applications.length,
      pendingReview,
      approvedCount: approvedApps.length,
      committedFunding,
      completedDisbursements,
      totalPool,
      remainingPool,
      poolPct: Math.min(100, Math.round((committedFunding / totalPool) * 100)),
    };
  }, [applications, settings]);

  const categoryChartData = useMemo(() => {
    const map = new Map<string, { name: string; count: number; requested: number }>();
    for (const app of applications) {
      const short = app.funding_request.primary_category.split('&')[0].trim().slice(0, 18);
      const curr = map.get(short) || { name: short, count: 0, requested: 0 };
      curr.count += 1;
      curr.requested += app.funding_request.requested_amount;
      map.set(short, curr);
    }
    return Array.from(map.values());
  }, [applications]);

  const filteredApplications = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return applications.filter((a) => {
      const matchesStatus = statusFilter === 'All' || a.status === statusFilter;
      const hay = `${a.reference_number} ${a.details.first_name} ${a.details.last_name} ${a.details.email} ${a.details.state} ${a.funding_request.primary_category}`.toLowerCase();
      return matchesStatus && (!q || hay.includes(q));
    });
  }, [applications, searchQuery, statusFilter]);

  if (!currentUser || !isStaff) {
    return (
      <div className="min-h-screen bg-[#FAF7F1] px-5 py-16">
        <div className="max-w-lg mx-auto mb-6 text-center">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="font-serif text-xl font-semibold text-[#12402C] cursor-pointer"
          >
            Civic Meridian
          </button>
        </div>
        <AuthPanel
          title="Internal Administration Console"
          subtitle="Restricted workspace for authorized grant reviewers, program officers, and foundation administrators."
          preferredMode="login"
          allowStaffShortcut
        />
      </div>
    );
  }

  const handleSaveReview = async () => {
    if (!selectedApp) return;
    setActionBusy(true);
    try {
      await grantApi.saveReview(selectedApp.id, {
        reviewer_id: currentUser.id,
        reviewer_name: currentUser.full_name,
        eligibility_verified: eligVerified,
        eligibility_score: eligScore,
        need_score: needScore,
        impact_score: impactScore,
        recommendation,
        recommended_amount: recommendedAmount,
        financial_need_assessment: needAssessment,
        funding_request_evaluation: fundingEvaluation,
        internal_notes: internalNotes,
      });
      await refreshSnapshot();
      toast.success('Review rubric saved.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save review.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleStatusDecision = async (toStatus: ApplicationStatus) => {
    if (!selectedApp) return;
    setActionBusy(true);
    try {
      await grantApi.updateApplicationStatus(selectedApp.id, {
        to_status: toStatus,
        actor_id: currentUser.id,
        actor_name: currentUser.full_name,
        actor_role: currentUser.role,
        public_note: decisionNote.trim() || undefined,
        approved_amount: toStatus === 'Approved' ? Number(awardAmountInput) : undefined,
        assigned_reviewer_id: currentUser.id,
        assigned_reviewer_name: currentUser.full_name,
      });
      await refreshSnapshot();
      setDecisionNote('');
      toast.success(`Application updated to ${toStatus}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Status update failed.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleRequestInfo = async () => {
    if (!selectedApp || !infoReqTitle.trim() || !infoReqBody.trim()) {
      toast.error('Enter both a title and clear instructions for the applicant.');
      return;
    }
    setActionBusy(true);
    try {
      await grantApi.requestAdditionalInfo(selectedApp.id, {
        title: infoReqTitle.trim(),
        instructions: infoReqBody.trim(),
        actor_id: currentUser.id,
        actor_name: currentUser.full_name,
      });
      await refreshSnapshot();
      setInfoReqTitle('');
      setInfoReqBody('');
      toast.success('Additional information request sent.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleExportCsv = () => {
    downloadCsv(
      `civic-meridian-applications-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Reference', 'Applicant', 'Email', 'State', 'Category', 'Requested', 'Awarded', 'Status', 'Submitted'],
      applications.map((a) => [
        a.reference_number,
        `${a.details.first_name} ${a.details.last_name}`,
        a.details.email,
        a.details.state,
        a.funding_request.primary_category,
        a.funding_request.requested_amount,
        a.award?.approved_amount ?? '',
        a.status,
        a.submitted_at || '',
      ])
    );
    toast.success('CSV report downloaded.');
  };

  const navItems: { id: AdminSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'applications', label: 'Applications & Review', icon: Inbox },
    { id: 'disbursements', label: 'Awards & Payments', icon: Landmark },
    { id: 'applicants', label: 'Applicants', icon: Users },
    { id: 'communications', label: 'Emails & Inquiries', icon: Mail },
    { id: 'analytics', label: 'Reporting & Analytics', icon: BarChart3 },
    { id: 'settings', label: 'Funding & Settings', icon: Settings },
    { id: 'accounts', label: 'Staff & Audit Log', icon: Shield },
  ];

  const disbursements = applications.filter((a) => a.disbursement);

  return (
    <div className="min-h-screen flex bg-[#FAF7F1] text-[#191714]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 shrink-0 bg-[#0B2B1E] text-[#FAF7F1] border-r border-[#1A4D38]">
        <div className="px-6 py-6 border-b border-[#FAF7F1]/10">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="font-serif text-xl font-semibold tracking-tight text-[#FAF7F1] cursor-pointer text-left"
          >
            Civic Meridian
          </button>
          <p className="text-[11px] text-[#D9BF84] mt-1 tracking-[0.14em] uppercase">
            Administration Console
          </p>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Admin Navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSection(item.id);
                  setSelectedAppId(null);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-sm transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#12402C] text-[#FAF7F1] font-medium border border-[#D9BF84]/35'
                    : 'text-[#C7D9CE] hover:text-white hover:bg-[#103A29] border border-transparent'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#D9BF84]' : ''}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="px-5 py-4 border-t border-[#FAF7F1]/10 space-y-3 text-xs">
          <div>
            <p className="font-medium text-white">{currentUser.full_name}</p>
            <p className="text-[#9BB7A6] capitalize">{currentUser.role.replace('_', ' ')}</p>
          </div>
          <button
            type="button"
            onClick={logout}
            className="flex items-center gap-2 text-[#C7D9CE] hover:text-[#D9BF84] transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Contextual Top Bar */}
        <header className="h-16 bg-white/95 backdrop-blur-sm border-b border-[#DDD5C7] px-5 md:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(!mobileNavOpen)}
              className="lg:hidden p-2 -ml-2 text-[#191714]"
              aria-label="Toggle admin menu"
            >
              {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <div className="text-sm text-[#5A5349] truncate">
              <span>Admin Console</span>
              <span className="mx-2 text-[#C5BBA9]">/</span>
              <span className="font-medium text-[#0B2B1E]">
                {selectedApp
                  ? selectedApp.reference_number
                  : navItems.find((n) => n.id === section)?.label}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <Button variant="outline" size="sm" onClick={handleExportCsv} className="hidden sm:inline-flex">
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </Button>
            <Button variant="outline" size="sm" onClick={() => navigate('/')}>
              Public Site
            </Button>
          </div>
        </header>

        {/* Mobile Nav Drawer */}
        {mobileNavOpen && (
          <div className="lg:hidden bg-[#0B2B1E] text-white px-4 py-4 space-y-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSection(item.id);
                  setSelectedAppId(null);
                  setMobileNavOpen(false);
                }}
                className="w-full text-left px-3 py-2 text-sm rounded-sm text-[#CFE0D5] hover:bg-[#12402C]"
              >
                {item.label}
              </button>
            ))}
          </div>
        )}

        <main className="flex-1 p-5 md:p-8 max-w-[1320px] w-full mx-auto space-y-8">
          {/* 1. OVERVIEW */}
          {section === 'overview' && (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#DDD5C7] rounded-md bg-white divide-y lg:divide-y-0 lg:divide-x divide-[#DDD5C7] overflow-hidden shadow-[0_12px_32px_-24px_rgba(11,43,30,0.14)]">
                <div className="p-6">
                  <p className="text-xs text-[#5A5349]">Total Applications</p>
                  <p className="font-mono text-2xl font-semibold text-[#191714] mt-1.5 tabular-nums">{metrics.totalApps}</p>
                </div>
                <div className="p-6">
                  <p className="text-xs text-[#5A5349]">Pending Review (24h SLA)</p>
                  <p className="font-mono text-2xl font-semibold text-[#916E2F] mt-1.5 tabular-nums">{metrics.pendingReview}</p>
                </div>
                <div className="p-6">
                  <p className="text-xs text-[#5A5349]">Committed Awards ({metrics.approvedCount})</p>
                  <p className="font-mono text-2xl font-semibold text-[#0B2B1E] mt-1.5 tabular-nums">{formatCurrency(metrics.committedFunding)}</p>
                </div>
                <div className="p-6">
                  <p className="text-xs text-[#5A5349]">Completed Disbursements</p>
                  <p className="font-mono text-2xl font-semibold text-[#12402C] mt-1.5 tabular-nums">{formatCurrency(metrics.completedDisbursements)}</p>
                </div>
              </div>

              {/* Annual Pool Allocation Bar */}
              <div className="bg-white border border-[#DDD5C7] rounded-md p-6 space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                  <span className="font-medium text-[#191714]">Annual Grant Pool Utilization</span>
                  <span className="font-mono text-xs text-[#5A5349] tabular-nums">
                    {formatCurrency(metrics.committedFunding)} committed of {formatCurrency(metrics.totalPool)} ({metrics.poolPct}%) · {formatCurrency(metrics.remainingPool)} remaining
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-[#EFE9DC] overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#0B2B1E] via-[#12402C] to-[#B08A42] transition-all duration-300"
                    style={{ width: `${metrics.poolPct}%` }}
                  />
                </div>
              </div>

              {/* Chart + Pending Queue */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-6 bg-white border border-[#DDD5C7] rounded-md p-6 space-y-4">
                  <h2 className="font-serif text-lg font-medium text-[#191714]">Requested Funding by Category</h2>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={categoryChartData} margin={{ top: 8, right: 10, left: 0, bottom: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E8E0D1" vertical={false} />
                        <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#5A5349' }} angle={-15} textAnchor="end" height={50} />
                        <YAxis tick={{ fontSize: 11, fill: '#5A5349' }} tickFormatter={(v) => `$${Math.round(v / 1000)}k`} />
                        <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                        <Bar dataKey="requested" fill="#12402C" radius={[3, 3, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="lg:col-span-6 bg-white border border-[#DDD5C7] rounded-md p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-serif text-lg font-medium text-[#191714]">Active Queue</h2>
                    <button
                      type="button"
                      onClick={() => setSection('applications')}
                      className="text-xs font-medium text-[#12402C] hover:underline cursor-pointer"
                    >
                      View all
                    </button>
                  </div>
                  <div className="divide-y divide-[#DDD5C7] border-t border-[#DDD5C7]">
                    {applications.slice(0, 5).map((app) => (
                      <div key={app.id} className="py-3 flex items-center justify-between gap-4 text-sm">
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => {
                              setSection('applications');
                              openDossier(app);
                            }}
                            className="font-medium text-[#191714] hover:text-[#12402C] truncate block cursor-pointer text-left"
                          >
                            {app.details.first_name} {app.details.last_name}
                          </button>
                          <p className="text-xs font-mono text-[#5A5349] tabular-nums">
                            {app.reference_number} · {formatCurrency(app.funding_request.requested_amount)}
                          </p>
                        </div>
                        <StatusText status={app.status} />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* 2. APPLICATIONS & REVIEW DOSSIER */}
          {section === 'applications' && !selectedApp && (
            <div className="space-y-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="relative max-w-sm w-full">
                  <Search className="w-4 h-4 text-[#8B8378] absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search reference, name, state..."
                    className="pl-9"
                  />
                </div>
                <Select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as 'All' | ApplicationStatus)}
                  className="w-full md:w-64"
                >
                  <option value="All">All Statuses ({applications.length})</option>
                  {ALL_APPLICATION_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </Select>
              </div>

              <div className="bg-white border border-[#DDD5C7] overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[#DDD5C7] bg-[#FAF7F1] text-left text-xs text-[#5A5349]">
                      <th className="py-3 px-4 font-medium">Reference</th>
                      <th className="py-3 px-4 font-medium">Applicant</th>
                      <th className="py-3 px-4 font-medium hidden md:table-cell">Category</th>
                      <th className="py-3 px-4 font-medium text-right">Amount</th>
                      <th className="py-3 px-4 font-medium">Status</th>
                      <th className="py-3 px-4 font-medium hidden lg:table-cell">Submitted</th>
                      <th className="py-3 px-4 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DDD5C7]">
                    {filteredApplications.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-[#5A5349]">
                          No applications match your current filter.
                        </td>
                      </tr>
                    ) : (
                      filteredApplications.map((app) => (
                        <tr key={app.id} className="hover:bg-[#FAF7F1]/70">
                          <td className="py-3 px-4 font-mono text-xs tabular-nums text-[#191714] whitespace-nowrap">
                            {app.reference_number}
                          </td>
                          <td className="py-3 px-4">
                            <p className="font-medium text-[#191714] whitespace-nowrap">
                              {app.details.first_name} {app.details.last_name}
                            </p>
                            <p className="text-xs text-[#5A5349]">{app.details.city}, {app.details.state}</p>
                          </td>
                          <td className="py-3 px-4 hidden md:table-cell text-[#5A5349] max-w-[200px] truncate">
                            {app.funding_request.primary_category}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-[#191714]">
                            {formatCurrency(app.award?.approved_amount ?? app.funding_request.requested_amount)}
                          </td>
                          <td className="py-3 px-4">
                            <StatusText status={app.status} />
                          </td>
                          <td className="py-3 px-4 hidden lg:table-cell text-xs font-mono text-[#5A5349] tabular-nums">
                            {formatDate(app.submitted_at)}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <Button size="sm" variant="outline" onClick={() => openDossier(app)}>
                              Review
                            </Button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SELECTED APPLICATION REVIEW DOSSIER */}
          {section === 'applications' && selectedApp && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <button
                    type="button"
                    onClick={() => setSelectedAppId(null)}
                    className="text-xs font-medium text-[#12402C] hover:underline cursor-pointer mb-1 block"
                  >
                    ← Back to Applications Queue
                  </button>
                  <h2 className="font-serif text-2xl font-medium text-[#191714]">
                    {selectedApp.details.first_name} {selectedApp.details.last_name}
                  </h2>
                  <p className="text-xs font-mono text-[#5A5349] mt-0.5 tabular-nums">
                    {selectedApp.reference_number} · Requested {formatCurrency(selectedApp.funding_request.requested_amount)} · {selectedApp.funding_request.primary_category}
                  </p>
                </div>
                <StatusText status={selectedApp.status} className="text-sm" />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left: Applicant Dossier & Documents */}
                <div className="lg:col-span-7 space-y-6">
                  <div className="bg-white border border-[#DDD5C7] p-6 space-y-4 text-sm">
                    <h3 className="font-serif text-lg font-medium text-[#191714]">Household &amp; Financial Profile</h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 border-t border-[#DDD5C7] pt-4">
                      <div><p className="text-xs text-[#5A5349]">Email</p><p className="truncate">{selectedApp.details.email}</p></div>
                      <div><p className="text-xs text-[#5A5349]">Phone</p><p className="tabular-nums">{selectedApp.details.mobile_number}</p></div>
                      <div><p className="text-xs text-[#5A5349]">Location</p><p>{selectedApp.details.city}, {selectedApp.details.state}</p></div>
                      <div><p className="text-xs text-[#5A5349]">Household Income</p><p className="font-mono tabular-nums">{formatCurrency(selectedApp.details.monthly_household_income)}/mo</p></div>
                      <div><p className="text-xs text-[#5A5349]">Housing Expense</p><p className="font-mono tabular-nums">{formatCurrency(selectedApp.details.monthly_housing_expense)}/mo</p></div>
                      <div><p className="text-xs text-[#5A5349]">Other Expenses</p><p className="font-mono tabular-nums">{formatCurrency(selectedApp.details.monthly_other_expenses)}/mo</p></div>
                    </div>
                    <div className="pt-3 border-t border-[#DDD5C7] space-y-3">
                      <div><p className="text-xs text-[#5A5349]">Reason for Applying</p><p className="mt-0.5 leading-relaxed">{selectedApp.details.reason_for_applying}</p></div>
                      <div><p className="text-xs text-[#5A5349]">Intended Use of Funds</p><p className="mt-0.5 leading-relaxed">{selectedApp.funding_request.intended_use}</p></div>
                      <div><p className="text-xs text-[#5A5349]">Expected Outcome</p><p className="mt-0.5 leading-relaxed">{selectedApp.funding_request.expected_outcome}</p></div>
                    </div>
                  </div>

                  {/* Supporting Documents Review */}
                  <div className="bg-white border border-[#DDD5C7] p-6 space-y-4">
                    <h3 className="font-serif text-lg font-medium text-[#191714]">Documents ({selectedApp.documents.length})</h3>
                    {selectedApp.documents.length === 0 ? (
                      <p className="text-sm text-[#5A5349]">No supporting documents attached.</p>
                    ) : (
                      <div className="divide-y divide-[#DDD5C7] border-t border-[#DDD5C7]">
                        {selectedApp.documents.map((doc) => (
                          <div key={doc.id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm">
                            <div>
                              <p className="font-medium text-[#191714]">{doc.file_name}</p>
                              <p className="text-xs text-[#5A5349]">{doc.category} · {formatBytes(doc.size_bytes)} · Status: {doc.review_status}</p>
                            </div>
                            <div className="flex items-center gap-2">
                              {doc.storage_url && (
                                <a href={doc.storage_url} target="_blank" rel="noreferrer" className="text-xs text-[#12402C] hover:underline mr-2">
                                  Preview
                                </a>
                              )}
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={async () => {
                                  await grantApi.reviewDocument(doc.id, 'Verified', 'Verified by program officer.');
                                  await refreshSnapshot();
                                  toast.success('Document marked Verified.');
                                }}
                              >
                                Verify
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={async () => {
                                  await grantApi.reviewDocument(doc.id, 'Needs Re-upload', 'Please upload a clearer copy.');
                                  await refreshSnapshot();
                                  toast.message('Flagged for re-upload.');
                                }}
                              >
                                Re-upload
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Right: Review Rubric, Info Request & Decisions */}
                <div className="lg:col-span-5 space-y-6">
                  {/* Rubric */}
                  <div className="bg-white border border-[#DDD5C7] p-6 space-y-4">
                    <h3 className="font-serif text-lg font-medium text-[#191714]">Evaluation Rubric</h3>
                    <label className="flex items-center gap-2.5 text-sm cursor-pointer">
                      <input type="checkbox" checked={eligVerified} onChange={(e) => setEligVerified(e.target.checked)} className="w-4 h-4 accent-[#12402C]" />
                      <span>Core eligibility &amp; U.S. residency verified</span>
                    </label>
                    <div className="grid grid-cols-3 gap-3 text-xs">
                      <div>
                        <FieldLabel>Eligibility (1–5)</FieldLabel>
                        <Select value={eligScore} onChange={(e) => setEligScore(Number(e.target.value))}>
                          {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
                        </Select>
                      </div>
                      <div>
                        <FieldLabel>Need (1–5)</FieldLabel>
                        <Select value={needScore} onChange={(e) => setNeedScore(Number(e.target.value))}>
                          {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
                        </Select>
                      </div>
                      <div>
                        <FieldLabel>Impact (1–5)</FieldLabel>
                        <Select value={impactScore} onChange={(e) => setImpactScore(Number(e.target.value))}>
                          {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
                        </Select>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <FieldLabel>Recommendation</FieldLabel>
                        <Select value={recommendation} onChange={(e) => setRecommendation(e.target.value as 'Approve' | 'Request Information' | 'Decline')}>
                          <option value="Approve">Approve</option>
                          <option value="Request Information">Request Info</option>
                          <option value="Decline">Decline</option>
                        </Select>
                      </div>
                      <div>
                        <FieldLabel>Recommended ($)</FieldLabel>
                        <Input type="number" className="font-mono" value={recommendedAmount} onChange={(e) => setRecommendedAmount(Number(e.target.value))} />
                      </div>
                    </div>
                    <Textarea rows={2} placeholder="Internal reviewer notes (never visible to applicant)" value={internalNotes} onChange={(e) => setInternalNotes(e.target.value)} />
                    <Button variant="outline" size="sm" onClick={handleSaveReview} disabled={actionBusy}>
                      Save Evaluation Notes
                    </Button>
                  </div>

                  {/* Decision & Award Panel */}
                  <div className="bg-white border border-[#DDD5C7] p-6 space-y-4">
                    <h3 className="font-serif text-lg font-medium text-[#191714]">Decision &amp; Award Controls</h3>
                    <div>
                      <FieldLabel>Approved Award Amount ($10,000–$50,000)</FieldLabel>
                      <Input type="number" className="font-mono" value={awardAmountInput} onChange={(e) => setAwardAmountInput(Number(e.target.value))} />
                    </div>
                    <div>
                      <FieldLabel>Applicant-Facing Status / Decision Note</FieldLabel>
                      <Textarea rows={2} value={decisionNote} onChange={(e) => setDecisionNote(e.target.value)} placeholder="Clear explanation shared with applicant and included in email..." />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" variant="outline" disabled={actionBusy} onClick={() => handleStatusDecision('Under Review')}>
                        Under Review
                      </Button>
                      <Button size="sm" variant="outline" disabled={actionBusy} onClick={() => handleStatusDecision('Verification in Progress')}>
                        Verification
                      </Button>
                      <Button size="sm" disabled={actionBusy} onClick={() => handleStatusDecision('Approved')}>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Approve Award
                      </Button>
                      <Button size="sm" variant="danger" disabled={actionBusy} onClick={() => handleStatusDecision('Not Approved')}>
                        Not Approved
                      </Button>
                    </div>
                  </div>

                  {/* Additional Info Request */}
                  <div className="bg-white border border-[#DDD5C7] p-6 space-y-3">
                    <h3 className="font-serif text-lg font-medium text-[#191714]">Request Additional Information</h3>
                    <Input placeholder="Request title (e.g., Utility Arrears Statement)" value={infoReqTitle} onChange={(e) => setInfoReqTitle(e.target.value)} />
                    <Textarea rows={2} placeholder="Exact document or clarification needed..." value={infoReqBody} onChange={(e) => setInfoReqBody(e.target.value)} />
                    <Button size="sm" variant="secondary" disabled={actionBusy} onClick={handleRequestInfo}>
                      Send Info Request &amp; Email
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 3. AWARDS & DISBURSEMENTS */}
          {section === 'disbursements' && (
            <div className="bg-white border border-[#DDD5C7] overflow-x-auto">
              <div className="p-6 border-b border-[#DDD5C7] flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-serif text-xl font-medium text-[#191714]">Disbursement Ledger</h2>
                  <p className="text-sm text-[#5A5349] mt-0.5">Verify payment destinations and record completed ACH or physical check disbursements.</p>
                </div>
              </div>
              {disbursements.length === 0 ? (
                <p className="p-10 text-center text-sm text-[#5A5349]">No accepted awards awaiting disbursement yet.</p>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[#DDD5C7] bg-[#FAF7F1] text-left text-xs text-[#5A5349]">
                      <th className="py-3 px-4 font-medium">Reference</th>
                      <th className="py-3 px-4 font-medium">Recipient</th>
                      <th className="py-3 px-4 font-medium">Method &amp; Destination</th>
                      <th className="py-3 px-4 font-medium text-right">Amount</th>
                      <th className="py-3 px-4 font-medium">Tracking Ref</th>
                      <th className="py-3 px-4 font-medium">Status</th>
                      <th className="py-3 px-4 font-medium text-right">Advance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DDD5C7]">
                    {disbursements.map((app) => {
                      const d = app.disbursement!;
                      return (
                        <tr key={d.id}>
                          <td className="py-3 px-4 font-mono text-xs tabular-nums">{d.reference_number}</td>
                          <td className="py-3 px-4 font-medium">{d.applicant_name}</td>
                          <td className="py-3 px-4 text-xs text-[#5A5349]">{d.destination_summary}</td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums font-medium">{formatCurrency(d.amount)}</td>
                          <td className="py-3 px-4 font-mono text-xs text-[#5A5349]">{d.tracking_reference || '—'}</td>
                          <td className="py-3 px-4 text-xs font-medium text-[#12402C]">{d.status}</td>
                          <td className="py-3 px-4 text-right">
                            {d.status !== 'Completed' ? (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={async () => {
                                  const next: DisbursementStatus =
                                    d.status === 'Pending Verification' ? 'Processing' : 'Completed';
                                  const ref = next === 'Completed' ? `${d.method === 'bank_transfer' ? 'ACH' : 'USPS'}-${Math.floor(100000 + Math.random() * 899999)}` : undefined;
                                  await grantApi.updateDisbursement(d.id, {
                                    status: next,
                                    tracking_reference: ref,
                                    actor_id: currentUser.id,
                                    actor_name: currentUser.full_name,
                                  });
                                  await refreshSnapshot();
                                  toast.success(`Disbursement marked ${next}.`);
                                }}
                              >
                                {d.status === 'Pending Verification' ? 'Mark Processing' : 'Mark Completed'}
                              </Button>
                            ) : (
                              <span className="text-xs text-[#5A5349]">Paid {formatDate(d.completed_at)}</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* 4. APPLICANTS DIRECTORY */}
          {section === 'applicants' && (
            <div className="bg-white border border-[#DDD5C7] overflow-x-auto">
              <div className="p-6 border-b border-[#DDD5C7]">
                <h2 className="font-serif text-xl font-medium text-[#191714]">Applicant Records</h2>
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#DDD5C7] bg-[#FAF7F1] text-left text-xs text-[#5A5349]">
                    <th className="py-3 px-4 font-medium">Name</th>
                    <th className="py-3 px-4 font-medium">Email</th>
                    <th className="py-3 px-4 font-medium">State</th>
                    <th className="py-3 px-4 font-medium">Applications</th>
                    <th className="py-3 px-4 font-medium">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DDD5C7]">
                  {profiles.filter((p) => p.role === 'applicant').map((p) => {
                    const count = applications.filter((a) => a.applicant_id === p.id).length;
                    return (
                      <tr key={p.id}>
                        <td className="py-3 px-4 font-medium">{p.full_name}</td>
                        <td className="py-3 px-4 text-[#5A5349]">{p.email}</td>
                        <td className="py-3 px-4 font-mono text-xs">{p.state || '—'}</td>
                        <td className="py-3 px-4 font-mono tabular-nums">{count}</td>
                        <td className="py-3 px-4 text-xs text-[#5A5349] font-mono tabular-nums">{formatDate(p.created_at)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* 5. EMAILS & CONTACT INQUIRIES */}
          {section === 'communications' && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-5 bg-white border border-[#DDD5C7] p-6 space-y-4">
                  <h2 className="font-serif text-lg font-medium text-[#191714]">Send Branded Email</h2>
                  <p className="text-xs text-[#5A5349]">
                    Dispatches via Google Apps Script webhook when configured, or logs a full HTML preview below.
                  </p>
                  <Input placeholder="Recipient Name" value={manualEmailName} onChange={(e) => setManualEmailName(e.target.value)} />
                  <Input type="email" placeholder="Recipient Email" value={manualEmailTo} onChange={(e) => setManualEmailTo(e.target.value)} />
                  <Select value={manualTemplate} onChange={(e) => setManualTemplate(e.target.value as EmailTemplateKey)}>
                    {EMAIL_TEMPLATE_CATALOG.map((t) => (
                      <option key={t.key} value={t.key}>{t.label}</option>
                    ))}
                  </Select>
                  <Textarea rows={3} placeholder="Optional custom message note..." value={manualNote} onChange={(e) => setManualNote(e.target.value)} />
                  <Button
                    size="sm"
                    onClick={async () => {
                      if (!manualEmailTo) {
                        toast.error('Enter recipient email.');
                        return;
                      }
                      await grantApi.sendEmail({
                        application_id: null,
                        recipient_email: manualEmailTo,
                        recipient_name: manualEmailName || 'Applicant',
                        template_key: manualTemplate,
                        note: manualNote,
                      });
                      await refreshSnapshot();
                      setManualNote('');
                      toast.success('Email queued & logged.');
                    }}
                  >
                    Queue Email
                  </Button>
                </div>

                <div className="lg:col-span-7 bg-white border border-[#DDD5C7] p-6 space-y-4">
                  <h2 className="font-serif text-lg font-medium text-[#191714]">Email Delivery Log ({snapshot?.email_logs.length || 0})</h2>
                  <div className="divide-y divide-[#DDD5C7] border-t border-[#DDD5C7] max-h-[380px] overflow-y-auto">
                    {(snapshot?.email_logs || []).map((log) => (
                      <div key={log.id} className="py-3 flex items-center justify-between gap-4 text-sm">
                        <div className="min-w-0">
                          <p className="font-medium text-[#191714] truncate">{log.subject}</p>
                          <p className="text-xs text-[#5A5349]">{log.recipient_email} · {log.status} · {formatDateTime(log.created_at)}</p>
                        </div>
                        <Button size="sm" variant="outline" onClick={() => setPreviewEmail(log)}>
                          Preview
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="bg-white border border-[#DDD5C7] p-6 space-y-4">
                <h2 className="font-serif text-lg font-medium text-[#191714]">Public Contact Inquiries ({snapshot?.contact_inquiries.length || 0})</h2>
                <div className="divide-y divide-[#DDD5C7] border-t border-[#DDD5C7]">
                  {(snapshot?.contact_inquiries || []).map((inq) => (
                    <div key={inq.id} className="py-4 text-sm space-y-1">
                      <div className="flex flex-wrap justify-between gap-2">
                        <p className="font-medium text-[#191714]">{inq.full_name} <span className="font-normal text-[#5A5349]">· {inq.email} · {inq.topic}</span></p>
                        <span className="text-xs font-mono text-[#5A5349]">{formatDateTime(inq.created_at)}</span>
                      </div>
                      <p className="text-[#5A5349] leading-relaxed">{inq.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 6. ANALYTICS & REPORTING */}
          {section === 'analytics' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-xl font-medium text-[#191714]">Program Reporting &amp; Analytics</h2>
                <Button size="sm" variant="outline" onClick={handleExportCsv}>
                  <FileSpreadsheet className="w-4 h-4" />
                  Download Full CSV
                </Button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white border border-[#DDD5C7] p-6 space-y-4">
                  <h3 className="font-serif text-lg font-medium">Applications by Status</h3>
                  <div className="divide-y divide-[#DDD5C7] border-t border-[#DDD5C7] text-sm">
                    {ALL_APPLICATION_STATUSES.map((st) => {
                      const count = applications.filter((a) => a.status === st).length;
                      return (
                        <div key={st} className="py-2.5 flex items-center justify-between">
                          <StatusText status={st} />
                          <span className="font-mono tabular-nums text-[#191714]">{count}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
                <div className="bg-white border border-[#DDD5C7] p-6 space-y-4">
                  <h3 className="font-serif text-lg font-medium">Funding Distribution by Category</h3>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={categoryChartData} layout="vertical" margin={{ left: 20, right: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E8E2D7" horizontal={false} />
                        <XAxis type="number" tickFormatter={(v) => `$${Math.round(v / 1000)}k`} tick={{ fontSize: 11 }} />
                        <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 11 }} />
                        <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                        <Bar dataKey="requested" fill="#12402C" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 7. FUNDING & SETTINGS */}
          {section === 'settings' && (
            <div className="bg-white border border-[#DDD5C7] p-6 md:p-8 max-w-2xl space-y-5">
              <h2 className="font-serif text-xl font-medium text-[#191714]">Funding Allocation &amp; Program Settings</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <FieldLabel>Annual Grant Pool ($)</FieldLabel>
                  <Input type="number" className="font-mono" value={poolInput} onChange={(e) => setPoolInput(Number(e.target.value))} />
                </div>
                <div>
                  <FieldLabel>Target Review SLA (hours)</FieldLabel>
                  <Input type="number" className="font-mono" value={slaInput} onChange={(e) => setSlaInput(Number(e.target.value))} />
                </div>
                <div>
                  <FieldLabel>Minimum Grant Amount ($)</FieldLabel>
                  <Input type="number" className="font-mono" value={minInput} onChange={(e) => setMinInput(Number(e.target.value))} />
                </div>
                <div>
                  <FieldLabel>Maximum Grant Amount ($)</FieldLabel>
                  <Input type="number" className="font-mono" value={maxInput} onChange={(e) => setMaxInput(Number(e.target.value))} />
                </div>
              </div>
              <label className="flex items-center gap-2.5 text-sm cursor-pointer">
                <input type="checkbox" checked={intakeOpen} onChange={(e) => setIntakeOpen(e.target.checked)} className="w-4 h-4 accent-[#12402C]" />
                <span>Accepting new nationwide grant applications (Year-Round Intake Open)</span>
              </label>
              <Button
                onClick={async () => {
                  await grantApi.updateSettings({
                    annual_funding_pool: poolInput,
                    min_grant_amount: minInput,
                    max_grant_amount: maxInput,
                    review_sla_hours: slaInput,
                    intake_open: intakeOpen,
                    actor_id: currentUser.id,
                    actor_name: currentUser.full_name,
                  });
                  await refreshSnapshot();
                  toast.success('Program settings updated.');
                }}
              >
                Save Program Settings
              </Button>
            </div>
          )}

          {/* 8. STAFF ACCOUNTS & AUDIT LOG */}
          {section === 'accounts' && (
            <div className="space-y-8">
              <div className="bg-white border border-[#DDD5C7] overflow-x-auto">
                <div className="p-6 border-b border-[#DDD5C7]">
                  <h2 className="font-serif text-xl font-medium text-[#191714]">Administrator, Reviewer &amp; User Roles</h2>
                </div>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[#DDD5C7] bg-[#FAF7F1] text-left text-xs text-[#5A5349]">
                      <th className="py-3 px-4 font-medium">Name</th>
                      <th className="py-3 px-4 font-medium">Email</th>
                      <th className="py-3 px-4 font-medium">Role</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DDD5C7]">
                    {profiles.map((p) => (
                      <tr key={p.id}>
                        <td className="py-3 px-4 font-medium">{p.full_name}</td>
                        <td className="py-3 px-4 text-[#5A5349]">{p.email}</td>
                        <td className="py-3 px-4">
                          <Select
                            value={p.role}
                            onChange={async (e) => {
                              await grantApi.updateProfileRole(p.id, e.target.value as UserRole, currentUser.id, currentUser.full_name);
                              await refreshSnapshot();
                              toast.success(`Updated role for ${p.full_name}`);
                            }}
                            className="w-40 min-h-[36px] py-1 text-xs"
                          >
                            <option value="applicant">Applicant</option>
                            <option value="reviewer">Reviewer</option>
                            <option value="admin">Admin</option>
                            <option value="super_admin">Super Admin</option>
                          </Select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="bg-white border border-[#DDD5C7] p-6 space-y-4">
                <h2 className="font-serif text-xl font-medium text-[#191714]">Audit Log</h2>
                <div className="divide-y divide-[#DDD5C7] border-t border-[#DDD5C7] text-sm">
                  {(snapshot?.audit_logs || []).map((a) => (
                    <div key={a.id} className="py-3 flex flex-wrap justify-between gap-2">
                      <div>
                        <span className="font-mono text-xs text-[#916E2F] mr-2">{a.action}</span>
                        <span className="text-[#191714]">{a.summary}</span>
                        <p className="text-xs text-[#5A5349] mt-0.5">By {a.actor_name} ({a.actor_role})</p>
                      </div>
                      <span className="text-xs font-mono text-[#5A5349] tabular-nums">{formatDateTime(a.created_at)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Sandboxed Email HTML Preview Modal */}
      {previewEmail && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="bg-white border border-[#DDD5C7] max-w-2xl w-full max-h-[88vh] flex flex-col">
            <div className="px-6 py-4 border-b border-[#DDD5C7] flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="font-serif text-lg font-medium truncate">{previewEmail.subject}</p>
                <p className="text-xs text-[#5A5349]">To: {previewEmail.recipient_email} · {previewEmail.status}</p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewEmail(null)}
                className="p-1.5 text-[#5A5349] hover:text-[#191714] cursor-pointer"
                aria-label="Close email preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <iframe
              title="Email Template Preview"
              srcDoc={previewEmail.html_preview}
              sandbox=""
              className="w-full h-[540px] border-0 bg-[#FAF7F1]"
            />
          </div>
        </div>
      )}
    </div>
  );
}
