import { User as SupabaseUser } from '@supabase/supabase-js';
import { UserProfile, UserRole } from '../../types';
import { STORAGE_KEYS, safeRemoveItem, getLocal, setLocal } from './storageAdapter';
import { supabase } from '../supabase';

export const ADMIN_EMAIL = 'ryopraditya1001@gmail.com';

let currentUserRole: UserRole = 'PESERTA';

export function getUserRole(): UserRole {
  return currentUserRole;
}

export function setUserRole(role: UserRole): void {
  currentUserRole = role;
}

export function resolveUserRole(email?: string): UserRole {
  if (!email) return 'PESERTA';
  return email.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase() ? 'ADMIN' : 'PESERTA';
}

export function mapSupabaseUserToProfile(sbUser: SupabaseUser): UserProfile {
  const email = sbUser.email || (sbUser.is_anonymous ? 'tamu@loloscat.local' : '');
  const role = resolveUserRole(email);
  const metaName =
    (sbUser.user_metadata?.full_name as string | undefined) ||
    (sbUser.user_metadata?.name as string | undefined);
  return {
    id: sbUser.id,
    email,
    name: metaName || (sbUser.is_anonymous ? 'Tamu' : email.split('@')[0] || 'Peserta'),
    role,
    target_score: 550,
    created_at: sbUser.created_at || new Date().toISOString(),
  };
}

export async function authSignUp(email: string, password: string, name?: string) {
  const role = resolveUserRole(email);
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
      if (error) throw error;
      if (data?.user) {
        const profile: UserProfile = {
          id: data.user.id,
          email: data.user.email || email,
          name: displayName,
          role,
          target_score: 550,
          created_at: data.user.created_at || new Date().toISOString(),
        };
        setLocal(STORAGE_KEYS.USER, profile);
        setUserRole(role);
        return { user: profile, error: null };
      }
    } catch (err: any) {
      console.warn('Supabase authSignUp error, falling back to local auth:', err?.message || err);
    }
  }

  // Fallback Local Auth
  const localUser: UserProfile = {
    id: 'usr-local-' + Math.random().toString(36).substring(2, 9),
    email,
    name: name || email.split('@')[0],
    role,
    target_score: 550,
    created_at: new Date().toISOString(),
  };
  setLocal(STORAGE_KEYS.USER, localUser);
  setUserRole(role);
  return { user: localUser, error: null };
}

export async function authSignIn(email: string, password: string) {
  const role = resolveUserRole(email);
  if (supabase) {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;
      if (data?.user) {
        const profile = mapSupabaseUserToProfile(data.user);
        setLocal(STORAGE_KEYS.USER, profile);
        setUserRole(profile.role || role);
        return { user: profile, error: null };
      }
    } catch (err: any) {
      console.warn('Supabase authSignIn error, falling back to local auth:', err?.message || err);
    }
  }

  // Fallback Local Auth
  const localUser: UserProfile = {
    id: 'usr-local-' + Math.random().toString(36).substring(2, 9),
    email,
    name: email.split('@')[0],
    role,
    target_score: 550,
    created_at: new Date().toISOString(),
  };
  setLocal(STORAGE_KEYS.USER, localUser);
  setUserRole(role);
  return { user: localUser, error: null };
}

export async function authSignInWithGoogleOAuth(): Promise<{ error: string | null }> {
  if (!supabase) {
    return { error: 'Supabase belum terhubung.' };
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
    target_score: 550,
    created_at: new Date().toISOString(),
  };
  setLocal(STORAGE_KEYS.USER, guestProfile);
  setUserRole('PESERTA');
  return { user: guestProfile, error: null };
}

export const DEFAULT_GOOGLE_ACCOUNTS: UserProfile[] = [
  {
    id: 'usr-admin-ryo',
    email: ADMIN_EMAIL,
    name: 'Ryo Praditya',
    role: 'ADMIN',
    target_score: 550,
  },
];

export function getSavedGoogleAccounts(): UserProfile[] {
  const registered = getLocal<UserProfile[]>('loloscat_registered_users', []);
  const merged = [...DEFAULT_GOOGLE_ACCOUNTS];
  for (const reg of registered) {
    if (!merged.some((m) => m.email.toLowerCase() === reg.email.toLowerCase())) {
      merged.push(reg);
    }
  }
  return merged;
}

export function removeSavedGoogleAccount(email: string): UserProfile[] {
  const clean = email.trim().toLowerCase();
  const registered = getLocal<UserProfile[]>('loloscat_registered_users', []);
  const filtered = registered.filter((u) => u.email.toLowerCase() !== clean);
  setLocal('loloscat_registered_users', filtered);
  return getSavedGoogleAccounts();
}

export function findRegisteredUser(email: string): UserProfile | null {
  const cleanEmail = email.trim().toLowerCase();
  if (cleanEmail === ADMIN_EMAIL.toLowerCase()) {
    return {
      id: 'usr-admin-ryo',
      email: ADMIN_EMAIL,
      name: 'Ryo Praditya (Administrator)',
      role: 'ADMIN',
      target_score: 550,
    };
  }
  const allAccounts = getSavedGoogleAccounts();
  const found = allAccounts.find((u) => u.email.toLowerCase() === cleanEmail);
  return found || null;
}

export async function authSignInWithGoogleProfile(payload: {
  email: string;
  name?: string;
  target_score?: number;
}): Promise<{ user: UserProfile | null; error: string | null }> {
  const cleanEmail = payload.email.trim().toLowerCase();
  const role = resolveUserRole(cleanEmail);

  const profile: UserProfile = {
    id: cleanEmail === ADMIN_EMAIL.toLowerCase() ? 'usr-admin-ryo' : 'usr-google-' + Math.random().toString(36).substring(2, 9),
    email: cleanEmail,
    name: payload.name?.trim() || (cleanEmail === ADMIN_EMAIL.toLowerCase() ? 'Ryo Praditya (Administrator)' : cleanEmail.split('@')[0]),
    role,
    target_score: payload.target_score || 550,
    created_at: new Date().toISOString(),
  };

  const registeredUsers = getLocal<UserProfile[]>('loloscat_registered_users', []);
  const existingIdx = registeredUsers.findIndex((u) => u.email.toLowerCase() === cleanEmail);
  if (existingIdx >= 0) {
    registeredUsers[existingIdx] = { ...registeredUsers[existingIdx], ...profile };
  } else {
    registeredUsers.push(profile);
  }
  setLocal('loloscat_registered_users', registeredUsers);

  setLocal(STORAGE_KEYS.USER, profile);
  setUserRole(role);

  return { user: profile, error: null };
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

  const stored = getLocal<UserProfile | null>(STORAGE_KEYS.USER, null as unknown as UserProfile);
  if (stored && stored.email) {
    const role = resolveUserRole(stored.email);
    setUserRole(role);
    return {
      ...stored,
      role,
    };
  }
  return null;
}

export async function authSignOut() {
  if (supabase) {
    try {
      await Promise.race([
        supabase.auth.signOut(),
        new Promise((resolve) => setTimeout(resolve, 1000)),
      ]);
    } catch {
      // ignore signOut errors
    }
  }
  safeRemoveItem(STORAGE_KEYS.USER);
  setUserRole('PESERTA');
}

export function getCurrentUser(): UserProfile | null {
  const stored = getLocal<UserProfile | null>(STORAGE_KEYS.USER, null as unknown as UserProfile);
  if (!stored) return null;
  const role = resolveUserRole(stored.email);
  return {
    ...stored,
    role,
  };
}
