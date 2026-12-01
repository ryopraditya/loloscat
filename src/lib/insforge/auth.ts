import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { UserProfile, UserRole } from '../../types';
import { STORAGE_KEYS, safeRemoveItem, getLocal, setLocal } from './storageAdapter';
import { firebaseAuth, firestoreDb, stripUndefined } from '../firebase';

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

async function syncUserDocToFirestore(profile: UserProfile): Promise<void> {
  if (!firestoreDb || !firebaseAuth?.currentUser) return;
  try {
    await setDoc(
      doc(firestoreDb, 'users', firebaseAuth.currentUser.uid),
      stripUndefined({
        id: firebaseAuth.currentUser.uid,
        email: profile.email,
        name: profile.name || profile.email.split('@')[0],
        role: profile.role === 'ADMIN' && profile.email.toLowerCase() === ADMIN_EMAIL.toLowerCase() ? 'ADMIN' : 'PESERTA',
        target_score: profile.target_score || 550,
        updated_at: new Date().toISOString(),
      }),
      { merge: true }
    );
  } catch (err) {
    console.warn('Firestore user profile sync warning:', err);
  }
}

export async function authSignUp(email: string, password: string, name?: string) {
  const role = resolveUserRole(email);
  if (firebaseAuth) {
    try {
      const cred = await createUserWithEmailAndPassword(firebaseAuth, email, password);
      const displayName = name || email.split('@')[0];
      if (displayName) {
        await updateProfile(cred.user, { displayName }).catch(() => {});
      }
      const profile: UserProfile = {
        id: cred.user.uid,
        email: cred.user.email || email,
        name: displayName,
        role,
        target_score: 550,
        created_at: new Date().toISOString(),
      };
      setLocal(STORAGE_KEYS.USER, profile);
      setUserRole(role);
      await syncUserDocToFirestore(profile);
      return { user: profile, error: null };
    } catch (err: any) {
      console.warn('Firebase authSignUp error, falling back to local auth:', err?.message || err);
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
  if (firebaseAuth) {
    try {
      const cred = await signInWithEmailAndPassword(firebaseAuth, email, password);
      const profile: UserProfile = {
        id: cred.user.uid,
        email: cred.user.email || email,
        name: cred.user.displayName || email.split('@')[0],
        role,
        target_score: 550,
        created_at: new Date().toISOString(),
      };
      setLocal(STORAGE_KEYS.USER, profile);
      setUserRole(role);
      await syncUserDocToFirestore(profile);
      return { user: profile, error: null };
    } catch (err: any) {
      console.warn('Firebase authSignIn error, falling back to local auth:', err?.message || err);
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
  if (firebaseAuth?.currentUser?.email) {
    const fbUser = firebaseAuth.currentUser;
    const role = resolveUserRole(fbUser.email);
    const profile: UserProfile = {
      id: fbUser.uid,
      email: fbUser.email,
      name: fbUser.displayName || fbUser.email.split('@')[0],
      role,
      target_score: 550,
    };
    setLocal(STORAGE_KEYS.USER, profile);
    setUserRole(role);
    return profile;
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
  if (firebaseAuth) {
    try {
      await Promise.race([
        firebaseSignOut(firebaseAuth),
        new Promise((resolve) => setTimeout(resolve, 800)),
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
