import { User as SupabaseUser } from '@supabase/supabase-js';
import { UserProfile, UserRole } from '../../types';
import { STORAGE_KEYS, clearAllUserSessionData, safeGetItem, setLocal } from './storageAdapter';
import { supabase } from '../supabase';

export const ADMIN_EMAIL = 'ryopraditya01@gmail.com';

let currentUserRole: UserRole = 'PESERTA';

export function getUserRole(): UserRole {
  return currentUserRole;
}

export function setUserRole(role: UserRole): void {
  currentUserRole = role;
}

export function resolveUserRole(email?: string, provider?: string): UserRole {
  if (!email) return 'PESERTA';
  const normalizedEmail = email.trim().toLowerCase();
  const normalizedProvider = (provider || '').trim().toLowerCase();
  if (normalizedEmail === ADMIN_EMAIL.toLowerCase() && normalizedProvider === 'google') {
    return 'ADMIN';
  }
  return 'PESERTA';
}

export function isVerifiedAdmin(user?: UserProfile | null): boolean {
  if (!user) return false;
  return (
    (user.email || '').trim().toLowerCase() === ADMIN_EMAIL.toLowerCase() &&
    (user.auth_provider || '').toLowerCase() === 'google' &&
    user.role === 'ADMIN'
  );
}

export function mapSupabaseUserToProfile(sbUser: SupabaseUser): UserProfile {
  const isAnon = Boolean(sbUser.is_anonymous);
  const providers = (sbUser.app_metadata?.providers as string[] | undefined) || [];
  const primaryProvider = (sbUser.app_metadata?.provider as string | undefined) || '';
  const hasGoogleIdentity = Boolean(sbUser.identities?.some((id) => id.provider === 'google'));
  const isGoogle =
    !isAnon &&
    (primaryProvider.toLowerCase() === 'google' ||
      providers.some((p) => p.toLowerCase() === 'google') ||
      hasGoogleIdentity);

  const authProvider = isAnon ? 'anonymous' : isGoogle ? 'google' : primaryProvider || 'email';
  const email = sbUser.email || (isAnon ? 'tamu@loloscat.local' : '');
  const role = resolveUserRole(email, authProvider);
  const metaName =
    (sbUser.user_metadata?.full_name as string | undefined) ||
    (sbUser.user_metadata?.name as string | undefined);
  return {
    id: sbUser.id,
    email,
    name: metaName || (isAnon ? 'Tamu' : email.split('@')[0] || 'Peserta'),
    role,
    auth_provider: authProvider,
    target_score: 550,
    created_at: sbUser.created_at || new Date().toISOString(),
  };
}

export async function authSignUp(email: string, password: string, name?: string) {
  const role = resolveUserRole(email, 'email');
  if (supabase) {
    try {
      const displayName = name || email.split('@')[0];
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: displayName },
        },
      });
      if (error) {
        return { user: null, error: error.message };
      }
      if (data?.user) {
        const profile: UserProfile = {
          id: data.user.id,
          email: data.user.email || email,
          name: displayName,
          role,
          auth_provider: 'email',
          target_score: 550,
          created_at: data.user.created_at || new Date().toISOString(),
        };
        setLocal(STORAGE_KEYS.USER, profile);
        setUserRole(role);
        return { user: profile, error: null };
      }
    } catch (err: any) {
      return { user: null, error: err?.message || 'Gagal mendaftar ke Supabase Auth' };
    }
  }

  // Fallback Local Auth (test / offline mode)
  const localUser: UserProfile = {
    id: 'usr-local-' + Math.random().toString(36).substring(2, 9),
    email,
    name: name || email.split('@')[0],
    role,
    auth_provider: 'email',
    target_score: 550,
    created_at: new Date().toISOString(),
  };
  setLocal(STORAGE_KEYS.USER, localUser);
  setUserRole(role);
  return { user: localUser, error: null };
}

export async function authSignIn(email: string, password: string) {
  const role = resolveUserRole(email, 'email');
  if (supabase) {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) {
        return { user: null, error: error.message };
      }
      if (data?.user) {
        const profile = mapSupabaseUserToProfile(data.user);
        setLocal(STORAGE_KEYS.USER, profile);
        setUserRole(profile.role || role);
        return { user: profile, error: null };
      }
    } catch (err: any) {
      return { user: null, error: err?.message || 'Gagal login dengan email & kata sandi' };
    }
  }

  // Fallback Local Auth (test / offline mode)
  const localUser: UserProfile = {
    id: 'usr-local-' + Math.random().toString(36).substring(2, 9),
    email,
    name: email.split('@')[0],
    role,
    auth_provider: 'email',
    target_score: 550,
    created_at: new Date().toISOString(),
  };
  setLocal(STORAGE_KEYS.USER, localUser);
  setUserRole(role);
  return { user: localUser, error: null };
}

export async function authSignInWithGoogleOAuth(): Promise<{ error: string | null }> {
  if (!supabase) {
    return { error: 'Layanan autentikasi cloud belum aktif di environment ini.' };
  }
  const redirectTo = typeof window !== 'undefined' ? window.location.origin : undefined;
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      queryParams: { prompt: 'select_account' },
    },
  });
  return { error: error ? error.message : null };
}

export async function authSignInAsGuest(): Promise<{ user: UserProfile | null; error: string | null }> {
  if (supabase) {
    try {
      const { data, error } = await supabase.auth.signInAnonymously();
      if (!error && data?.user) {
        const profile = mapSupabaseUserToProfile(data.user);
        setLocal(STORAGE_KEYS.USER, profile);
        setUserRole('PESERTA');
        return { user: profile, error: null };
      }
    } catch (err: any) {
      console.warn('Supabase anonymous sign-in fallback:', err?.message || err);
    }
  }

  const guestProfile: UserProfile = {
    id: 'usr-guest-' + Math.random().toString(36).substring(2, 9),
    email: 'tamu@loloscat.local',
    name: 'Tamu',
    role: 'PESERTA',
    auth_provider: 'guest',
    target_score: 550,
    created_at: new Date().toISOString(),
  };
  setLocal(STORAGE_KEYS.USER, guestProfile);
  setUserRole('PESERTA');
  return { user: guestProfile, error: null };
}

function readStoredUser(): UserProfile | null {
  const raw = safeGetItem(STORAGE_KEYS.USER);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as UserProfile | null;
    if (!parsed || !parsed.email) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function checkActiveSession(): Promise<UserProfile | null> {
  if (supabase) {
    try {
      const { data, error } = await supabase.auth.getSession();
      if (!error && data?.session?.user) {
        const profile = mapSupabaseUserToProfile(data.session.user);
        setLocal(STORAGE_KEYS.USER, profile);
        setUserRole(profile.role || 'PESERTA');
        return profile;
      }
    } catch (err) {
      console.warn('Supabase checkActiveSession warning:', err);
    }
  }

  const stored = readStoredUser();
  if (stored) {
    // Prevent spoofed localStorage ADMIN session when Supabase Auth has no verified Google session
    const role = supabase ? 'PESERTA' : resolveUserRole(stored.email, stored.auth_provider);
    setUserRole(role);
    return {
      ...stored,
      auth_provider: supabase ? 'guest' : stored.auth_provider,
      role,
    };
  }
  return null;
}

export async function authSignOut(): Promise<void> {
  if (supabase) {
    try {
      await Promise.race([
        supabase.auth.signOut(),
        new Promise((resolve) => setTimeout(resolve, 1000)),
      ]);
    } catch {
      // ignore signOut network errors
    }
  }
  clearAllUserSessionData();
  setUserRole('PESERTA');
}

export function getCurrentUser(): UserProfile | null {
  const stored = readStoredUser();
  if (!stored) return null;
  const role = resolveUserRole(stored.email, stored.auth_provider);
  return {
    ...stored,
    role,
  };
}
