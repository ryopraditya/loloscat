import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserProfile, InsforgeConfig } from '../types';
import {
  checkActiveSession,
  authSignIn,
  authSignUp,
  authSignOut,
  authSignInWithGoogleProfile,
  mapSupabaseUserToProfile,
  setUserRole,
  getStoredConfig,
  saveInsforgeConfig,
} from '../lib/insforge';
import { supabase } from '../lib/supabase';
import { STORAGE_KEYS, setLocal, safeRemoveItem } from '../lib/insforge/storageAdapter';

interface AuthContextType {
  user: UserProfile | null;
  insforgeConfig: InsforgeConfig;
  isLoading: boolean;
  signIn: (email: string, pass: string) => Promise<{ error: string | null }>;
  signUp: (email: string, pass: string, name?: string) => Promise<{ error: string | null }>;
  signInWithGoogleProfile: (payload: {
    email: string;
    name?: string;
    target_score?: number;
  }) => Promise<{ user: UserProfile | null; error: string | null }>;
  signOut: () => Promise<void>;
  updateConfig: (cfg: Partial<InsforgeConfig>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [insforgeConfig, setInsforgeConfig] = useState<InsforgeConfig>(getStoredConfig());
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const initAuth = async () => {
      const active = await checkActiveSession();
      if (mounted) {
        setUser(active);
        setInsforgeConfig(getStoredConfig());
        setIsLoading(false);
      }
    };
    initAuth();

    let subscription: { unsubscribe: () => void } | null = null;
    if (supabase) {
      const { data } = supabase.auth.onAuthStateChange((event, session) => {
        if (!mounted) return;
        if (event === 'SIGNED_OUT') {
          safeRemoveItem(STORAGE_KEYS.USER);
          setUserRole('PESERTA');
          setUser(null);
        } else if (session?.user && (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED')) {
          const profile = mapSupabaseUserToProfile(session.user);
          setLocal(STORAGE_KEYS.USER, profile);
          setUserRole(profile.role || 'PESERTA');
          setUser(profile);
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
      return { error: null };
    }
    return { error: res.error || 'Gagal login' };
  };

  const signUp = async (email: string, pass: string, name?: string) => {
    const res = await authSignUp(email, pass, name);
    if (res.user) {
      setUser(res.user);
      return { error: null };
    }
    return { error: res.error || 'Gagal daftar' };
  };

  const signInWithGoogleProfile = async (payload: {
    email: string;
    name?: string;
    target_score?: number;
  }) => {
    const res = await authSignInWithGoogleProfile(payload);
    if (res.user) {
      setUser(res.user);
      return { user: res.user, error: null };
    }
    return { user: null, error: res.error || 'Gagal masuk dengan Google' };
  };

  const signOut = async () => {
    await authSignOut();
    setUser(null);
  };

  const updateConfig = (cfg: Partial<InsforgeConfig>) => {
    const updated = saveInsforgeConfig(cfg);
    setInsforgeConfig(updated);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        insforgeConfig,
        isLoading,
        signIn,
        signUp,
        signInWithGoogleProfile,
        signOut,
        updateConfig,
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
