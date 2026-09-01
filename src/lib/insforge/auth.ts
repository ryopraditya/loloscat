import { UserProfile, UserRole } from '../../types';
import { STORAGE_KEYS, safeSetItem, safeRemoveItem, getLocal, setLocal } from './storageAdapter';
import { getClient } from './client';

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

export async function authSignUp(email: string, password: string, name?: string) {
  const role = resolveUserRole(email);
  const client = getClient();
  if (client) {
    try {
      const { data, error } = await client.auth.signUp({
        email,
        password,
        name: name || email.split('@')[0],
      });
      if (error) throw error;
      if (data?.user) {
        const profile: UserProfile = {
          id: data.user.id,
          email: data.user.email,
          name: name || data.user.name,
          role,
          target_score: 550,
          created_at: new Date().toISOString(),
        };
        setLocal(STORAGE_KEYS.USER, profile);
        setUserRole(role);
        return { user: profile, error: null };
      }
    } catch (err: any) {
      console.warn('Insforge remote authSignUp error, falling back to local auth:', err?.message || err);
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
  const client = getClient();
  if (client) {
    try {
      const { data, error } = await client.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;
      if (data?.user) {
        const profile: UserProfile = {
          id: data.user.id,
          email: data.user.email,
          name: data.user.name || email.split('@')[0],
          role,
          target_score: 550,
          created_at: new Date().toISOString(),
        };
        setLocal(STORAGE_KEYS.USER, profile);
        setUserRole(role);
        return { user: profile, error: null };
      }
    } catch (err: any) {
      console.warn('Insforge remote authSignIn error, falling back to local auth:', err?.message || err);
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
    role: role,
    target_score: payload.target_score || 550,
    created_at: new Date().toISOString(),
  };

  // Persist into registered users list
  const registeredUsers = getLocal<UserProfile[]>('loloscat_registered_users', []);
  const existingIdx = registeredUsers.findIndex((u) => u.email.toLowerCase() === cleanEmail);
  if (existingIdx >= 0) {
    registeredUsers[existingIdx] = { ...registeredUsers[existingIdx], ...profile };
  } else {
    registeredUsers.push(profile);
  }
  setLocal('loloscat_registered_users', registeredUsers);

  // Set active session
  setLocal(STORAGE_KEYS.USER, profile);
  setUserRole(role);

  return { user: profile, error: null };
}

export async function checkActiveSession(): Promise<UserProfile | null> {
  const stored = getLocal<UserProfile | null>(STORAGE_KEYS.USER, null as any);
  if (stored && stored.email) {
    const role = resolveUserRole(stored.email);
    return {
      ...stored,
      role,
    };
  }
  return null;
}

export async function authSignOut() {
  const client = getClient();
  if (client && client.auth) {
    try {
      await Promise.race([
        client.auth.signOut(),
        new Promise((resolve) => setTimeout(resolve, 800)),
      ]);
    } catch (e) {
      // ignore network errors on signOut
    }
  }
  safeRemoveItem(STORAGE_KEYS.USER);
  setUserRole('PESERTA');
}

export function getCurrentUser(): UserProfile | null {
  const stored = getLocal<UserProfile | null>(STORAGE_KEYS.USER, null as any);
  if (!stored) return null;
  const role = resolveUserRole(stored.email);
  return {
    ...stored,
    role,
  };
}
