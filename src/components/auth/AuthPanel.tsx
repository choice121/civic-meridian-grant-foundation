import React, { useState } from 'react';
import { ArrowRight, KeyRound, Lock, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '../../context/AppContext';
import { grantApi } from '../../lib/api';
import { US_STATES } from '../../types/grant';
import { Button, FieldLabel, Input, Select } from '../ui/Primitives';

interface AuthPanelProps {
  title?: string;
  subtitle?: string;
  preferredMode?: 'login' | 'register';
  allowStaffShortcut?: boolean;
  onSuccess?: () => void;
}

export function AuthPanel({
  title = 'Applicant Account',
  subtitle = 'Sign in or create an account to save your progress, upload documents, and track your application.',
  preferredMode = 'register',
  allowStaffShortcut = false,
  onSuccess,
}: AuthPanelProps) {
  const { snapshot, loginAs, refreshSnapshot } = useApp();
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>(preferredMode);
  const [busy, setBusy] = useState(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [state, setState] = useState('IL');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setBusy(true);
    try {
      if (mode === 'register') {
        const res = await grantApi.register({ email, full_name: fullName, phone, state, password });
        await refreshSnapshot();
        loginAs(res.profile);
        onSuccess?.();
      } else if (mode === 'login') {
        const res = await grantApi.login(email, password);
        loginAs(res.profile);
        onSuccess?.();
      } else {
        const res = await grantApi.forgotPassword(email);
        toast.success(res.message);
        setMode('login');
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  };

  const sampleProfiles = grantApi.isSupabaseMode ? [] : snapshot?.profiles || [];
  const quickAccounts = allowStaffShortcut
    ? sampleProfiles.filter((p) => ['director@civicmeridian.org', 'm.bennett@civicmeridian.org'].includes(p.email))
    : sampleProfiles.filter((p) =>
        ['hannah.chen@example.com', 'marcus.vance@example.com', 'elena.alvarez@example.com'].includes(p.email)
      );

  return (
    <div className="max-w-lg mx-auto bg-white border border-[#DFD9CE] p-7 md:p-9 space-y-6">
      <div>
        <p className="text-xs font-medium tracking-wider text-[#8C6A2E] mb-1.5">Civic Meridian Portal</p>
        <h2 className="font-serif text-2xl md:text-3xl font-medium text-[#1C1A17]">{title}</h2>
        <p className="mt-2 text-sm text-[#5C564D] leading-relaxed">{subtitle}</p>
      </div>

      {/* Mode segmented switch */}
      {mode !== 'forgot' && (
        <div className="grid grid-cols-2 p-1 bg-[#F0ECE3] border border-[#DFD9CE]">
          <button
            type="button"
            onClick={() => { setMode('register'); setFormError(null); }}
            className={`py-2 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              mode === 'register' ? 'bg-white text-[#14452F] shadow-sm' : 'text-[#5C564D]'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            Create Account
          </button>
          <button
            type="button"
            onClick={() => { setMode('login'); setFormError(null); }}
            className={`py-2 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              mode === 'login' ? 'bg-white text-[#14452F] shadow-sm' : 'text-[#5C564D]'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            Sign In
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === 'register' && (
          <div>
            <FieldLabel htmlFor="auth-name" required>Legal Full Name</FieldLabel>
            <Input
              id="auth-name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Jordan Taylor"
            />
          </div>
        )}

        <div>
          <FieldLabel htmlFor="auth-email" required>Email Address</FieldLabel>
          <Input
            id="auth-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </div>

        {mode === 'register' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <FieldLabel htmlFor="auth-phone">Mobile Number</FieldLabel>
              <Input
                id="auth-phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="(555) 123-4567"
              />
            </div>
            <div>
              <FieldLabel htmlFor="auth-state">State</FieldLabel>
              <Select id="auth-state" value={state} onChange={(e) => setState(e.target.value)}>
                {US_STATES.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </Select>
            </div>
          </div>
        )}

        {mode !== 'forgot' && (
          <div>
            <FieldLabel htmlFor="auth-pass" required={mode === 'register'}>Password</FieldLabel>
            <Input
              id="auth-pass"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === 'register' ? 'Create a secure password' : 'Enter password'}
              required={mode === 'register'}
            />
          </div>
        )}

        {formError && (
          <p role="alert" className="text-xs text-[#7D2626] bg-[#F8ECEC] border border-[#E2C2C2] px-3 py-2">
            {formError}
          </p>
        )}

        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {busy
            ? 'Please wait...'
            : mode === 'register'
              ? 'Create Account & Continue'
              : mode === 'login'
                ? 'Sign In'
                : 'Send Recovery Link'}
          <ArrowRight className="w-4 h-4" />
        </Button>

        <div className="text-center">
          {mode === 'login' ? (
            <button
              type="button"
              onClick={() => { setMode('forgot'); setFormError(null); }}
              className="text-xs text-[#5C564D] hover:text-[#14452F] underline cursor-pointer inline-flex items-center gap-1"
            >
              <KeyRound className="w-3 h-3" />
              Forgot your password?
            </button>
          ) : mode === 'forgot' ? (
            <button
              type="button"
              onClick={() => { setMode('login'); setFormError(null); }}
              className="text-xs text-[#14452F] underline cursor-pointer"
            >
              Back to Sign In
            </button>
          ) : null}
        </div>
      </form>

      {quickAccounts.length > 0 && (
        <div className="pt-5 border-t border-[#DFD9CE] space-y-2.5">
          <p className="text-xs font-medium text-[#5C564D]">
            {allowStaffShortcut ? 'Authorized staff profiles (quick access):' : 'Preview an existing applicant file:'}
          </p>
          <div className="space-y-2">
            {quickAccounts.map((acct) => (
              <button
                key={acct.id}
                type="button"
                onClick={() => {
                  loginAs(acct);
                  onSuccess?.();
                }}
                className="w-full text-left px-3.5 py-2.5 border border-[#DFD9CE] hover:border-[#14452F] hover:bg-[#FAF8F4] transition-colors flex items-center justify-between text-xs cursor-pointer"
              >
                <div>
                  <span className="font-medium text-[#1C1A17] block">{acct.full_name}</span>
                  <span className="text-[#5C564D]">{acct.email}</span>
                </div>
                <span className="text-[#14452F] font-medium capitalize">
                  {acct.role.replace('_', ' ')}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
