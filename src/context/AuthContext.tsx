import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserProfile, BackendConfig } from '../types';
import {
  checkActiveSession,
  authSignIn,
  authSignUp,
  authSignOut,
  authSignInWithGoogleOAuth,
  authSignInAsGuest,
  mapSupabaseUserToProfile,
  isVerifiedAdmin,
  setUserRole,
  getStoredConfig,
  saveBackendConfig,
  clearAllUserSessionData,
  syncCurrentUserProfile,
  STORAGE_KEYS,
  setLocal,
} from '../lib/backend';
import { getSelectedFormationId } from '../lib/formations';
import { supabase } from '../lib/supabase';

interface AuthContextType {
  user: UserProfile | null;
  isAdmin: boolean;
  backendConfig: BackendConfig;
  isLoading: boolean;
  authError: string | null;
  signIn: (email: string, pass: string) => Promise<{ error: string | null }>;
  signUp: (email: string, pass: string, name?: string) => Promise<{ error: string | null }>;
  signInWithGoogle: () => Promise<{ error: string | null }>;
  signInAsGuest: () => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  updateConfig: (cfg: Partial<BackendConfig>) => void;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function extractOAuthErrorFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const searchParams = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const errDesc =
      searchParams.get('error_description') ||
      hashParams.get('error_description') ||
      searchParams.get('error') ||
      hashParams.get('error');
    if (errDesc) {
      const cleanUrl = window.location.pathname;
      window.history.replaceState({}, document.title, cleanUrl);
      return decodeURIComponent(errDesc.replace(/\+/g, ' '));
    }
  } catch {
    // ignore URL parse errors
  }
  return null;
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [backendConfig, setBackendConfig] = useState<BackendConfig>(getStoredConfig());
  const [isLoading, setIsLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(() => extractOAuthErrorFromUrl());

  useEffect(() => {
    let mounted = true;

    const enrichAndSetUser = async (profile: UserProfile | null) => {
      if (!profile) {
        if (mounted) setUser(null);
        return;
      }
      if (mounted) setUser(profile);
      const status = await syncCurrentUserProfile(profile, getSelectedFormationId());
      if (mounted && (status.is_suspended || status.suspended_reason)) {
        setUser((prev) =>
          prev && prev.id === profile.id
            ? { ...prev, is_suspended: status.is_suspended, suspended_reason: status.suspended_reason }
            : prev
        );
      }
    };

    const initAuth = async () => {
      const active = await checkActiveSession();
      if (mounted) {
        await enrichAndSetUser(active);
        setBackendConfig(getStoredConfig());
        setIsLoading(false);
      }
    };
    initAuth();

    let subscription: { unsubscribe: () => void } | null = null;
    if (supabase) {
      const { data } = supabase.auth.onAuthStateChange((event, session) => {
        if (!mounted) return;
        if (event === 'SIGNED_OUT') {
          clearAllUserSessionData();
          setUserRole('PESERTA');
          setUser(null);
        } else if (
          session?.user &&
          (event === 'INITIAL_SESSION' ||
            event === 'SIGNED_IN' ||
            event === 'TOKEN_REFRESHED' ||
            event === 'USER_UPDATED')
        ) {
          const profile = mapSupabaseUserToProfile(session.user);
          setLocal(STORAGE_KEYS.USER, profile);
          setUserRole(profile.role || 'PESERTA');
          setAuthError(null);
          void enrichAndSetUser(profile);
        }
      });
      subscription = data.subscription;
    }

    return () => {
      mounted = false;
      subscription?.unsubscribe();
    };
  }, []);

  const signIn = async (email: string, pass: string) => {
    const res = await authSignIn(email, pass);
    if (res.user) {
      setUser(res.user);
      setAuthError(null);
      return { error: null };
    }
    return { error: res.error || 'Gagal login' };
  };

  const signUp = async (email: string, pass: string, name?: string) => {
    const res = await authSignUp(email, pass, name);
    if (res.user) {
      setUser(res.user);
      setAuthError(null);
      return { error: null };
    }
    return { error: res.error || 'Gagal daftar' };
  };

  const signInWithGoogle = async () => {
    const res = await authSignInWithGoogleOAuth();
    if (res.error) {
      setAuthError(res.error);
    }
    return res;
  };

  const signInAsGuest = async () => {
    const res = await authSignInAsGuest();
    if (res.user) {
      setUser(res.user);
      setAuthError(null);
      return { error: null };
    }
    return { error: res.error || 'Gagal masuk sebagai tamu' };
  };

  const signOut = async () => {
    await authSignOut();
    setUser(null);
  };

  const updateConfig = (cfg: Partial<BackendConfig>) => {
    const updated = saveBackendConfig(cfg);
    setBackendConfig(updated);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAdmin: isVerifiedAdmin(user),
        backendConfig,
        isLoading,
        authError,
        signIn,
        signUp,
        signInWithGoogle,
        signInAsGuest,
        signOut,
        updateConfig,
        clearAuthError: () => setAuthError(null),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
