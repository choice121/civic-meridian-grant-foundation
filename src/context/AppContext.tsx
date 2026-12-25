import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { grantApi } from '../lib/api';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import { trackEvent } from '../lib/telemetry';
import type { FundingCategory, PlatformSnapshot, Profile } from '../types/grant';

const SESSION_KEY = 'cmgf_active_profile_id';

export interface GrantPreset {
  amount: number;
  category: FundingCategory;
}

interface AppContextValue {
  route: string;
  navigate: (path: string) => void;
  snapshot: PlatformSnapshot | null;
  loading: boolean;
  error: string | null;
  refreshSnapshot: () => Promise<void>;
  currentUser: Profile | null;
  loginAs: (profile: Profile) => void;
  logout: () => void;
  isStaff: boolean;
  grantPreset: GrantPreset | null;
  startApplicationWithPreset: (amount: number, category: FundingCategory) => void;
  clearGrantPreset: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<string>(() => {
    const raw = window.location.pathname || '/';
    return raw === '' ? '/' : raw;
  });
  const [snapshot, setSnapshot] = useState<PlatformSnapshot | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [grantPreset, setGrantPreset] = useState<GrantPreset | null>(null);
  const [activeProfileId, setActiveProfileId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(SESSION_KEY);
    } catch {
      return null;
    }
  });

  const navigate = useCallback((path: string) => {
    const normalized = path.startsWith('/') ? path : `/${path}`;
    if (window.location.pathname !== normalized) {
      window.history.pushState({}, '', normalized);
    }
    setRoute(normalized);
    window.scrollTo({ top: 0, behavior: 'auto' });
    trackEvent('page_view', { path: normalized });
  }, []);

  const startApplicationWithPreset = useCallback(
    (amount: number, category: FundingCategory) => {
      setGrantPreset({ amount, category });
      trackEvent('grant_explorer_apply_click', { amount, category });
      navigate('/apply');
    },
    [navigate]
  );

  const clearGrantPreset = useCallback(() => {
    setGrantPreset(null);
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(window.location.pathname || '/');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const refreshSnapshot = useCallback(async () => {
    try {
      setError(null);
      const data = await grantApi.fetchSnapshot();
      setSnapshot(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load foundation data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSnapshot();
  }, [refreshSnapshot]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      const uid = data.session?.user?.id || null;
      setActiveProfileId(uid);
      try {
        if (uid) localStorage.setItem(SESSION_KEY, uid);
        else localStorage.removeItem(SESSION_KEY);
      } catch {
        // ignore storage errors
      }
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      const uid = session?.user?.id || null;
      setActiveProfileId(uid);
      try {
        if (uid) localStorage.setItem(SESSION_KEY, uid);
        else localStorage.removeItem(SESSION_KEY);
      } catch {
        // ignore storage errors
      }
      if (event !== 'INITIAL_SESSION') {
        void refreshSnapshot();
      }
    });
    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [refreshSnapshot]);

  const currentUser =
    snapshot && activeProfileId
      ? snapshot.profiles.find((p) => p.id === activeProfileId) || null
      : null;

  const loginAs = useCallback((profile: Profile) => {
    setActiveProfileId(profile.id);
    try {
      localStorage.setItem(SESSION_KEY, profile.id);
    } catch {
      // ignore storage quota errors
    }
    toast.success(`Signed in as ${profile.full_name}`);
    trackEvent('user_signed_in', { role: profile.role });
  }, []);

  const logout = useCallback(() => {
    void grantApi.signOutSupabase();
    setActiveProfileId(null);
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      // ignore
    }
    toast.message('You have signed out.');
    navigate('/');
  }, [navigate]);

  const isStaff = Boolean(
    currentUser && ['reviewer', 'admin', 'super_admin'].includes(currentUser.role)
  );

  return (
    <AppContext.Provider
      value={{
        route,
        navigate,
        snapshot,
        loading,
        error,
        refreshSnapshot,
        currentUser,
        loginAs,
        logout,
        isStaff,
        grantPreset,
        startApplicationWithPreset,
        clearGrantPreset,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
