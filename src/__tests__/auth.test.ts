import { describe, it, expect, beforeEach } from 'vitest';
import {
  resolveUserRole,
  isVerifiedAdmin,
  ADMIN_EMAIL,
  authSignUp,
  authSignIn,
  authSignInAsGuest,
  authSignOut,
  checkActiveSession,
  getUserRole,
  safeClearStorage,
  safeSetItem,
  safeGetItem,
  STORAGE_KEYS,
} from '../lib/backend';

describe('Auth & Strict Google Admin Lock (backend/auth.ts)', () => {
  beforeEach(() => {
    safeClearStorage();
  });

  it('grants ADMIN role strictly to ryopraditya01@gmail.com via Google OAuth only', () => {
    expect(ADMIN_EMAIL).toBe('ryopraditya01@gmail.com');
    expect(resolveUserRole(ADMIN_EMAIL, 'google')).toBe('ADMIN');
    expect(resolveUserRole('  RyoPraditya01@Gmail.com  ', 'google')).toBe('ADMIN');

    // Non-Google providers or other emails must NEVER get ADMIN
    expect(resolveUserRole(ADMIN_EMAIL, 'email')).toBe('PESERTA');
    expect(resolveUserRole(ADMIN_EMAIL, 'anonymous')).toBe('PESERTA');
    expect(resolveUserRole(ADMIN_EMAIL)).toBe('PESERTA');
    expect(resolveUserRole('other@gmail.com', 'google')).toBe('PESERTA');
    expect(resolveUserRole('ryopraditya1001@gmail.com', 'google')).toBe('PESERTA');
    expect(resolveUserRole('', 'google')).toBe('PESERTA');
    expect(resolveUserRole(undefined, 'google')).toBe('PESERTA');
  });

  it('verifies isVerifiedAdmin strictly requires email + google provider + ADMIN role', () => {
    expect(
      isVerifiedAdmin({
        id: 'u-admin',
        email: ADMIN_EMAIL,
        auth_provider: 'google',
        role: 'ADMIN',
      })
    ).toBe(true);

    expect(
      isVerifiedAdmin({
        id: 'u-spoof',
        email: ADMIN_EMAIL,
        auth_provider: 'email',
        role: 'ADMIN',
      })
    ).toBe(false);

    expect(
      isVerifiedAdmin({
        id: 'u-other',
        email: 'user@gmail.com',
        auth_provider: 'google',
        role: 'ADMIN',
      })
    ).toBe(false);
  });

  it('creates a valid candidate session with offline fallback and denies email-based admin escalation', async () => {
    const res = await authSignUp('calon.asn@gmail.com', 'password123', 'Budi Santoso');
    expect(res.error).toBeNull();
    expect(res.user).toBeDefined();
    expect(res.user?.email).toBe('calon.asn@gmail.com');
    expect(res.user?.role).toBe('PESERTA');

    const active = await checkActiveSession();
    expect(active?.email).toBe('calon.asn@gmail.com');

    // Even signing in via email/password with ADMIN_EMAIL stays PESERTA
    const pwAdminAttempt = await authSignIn(ADMIN_EMAIL, 'password123');
    expect(pwAdminAttempt.error).toBeNull();
    expect(pwAdminAttempt.user?.role).toBe('PESERTA');
    expect(getUserRole()).toBe('PESERTA');
  });

  it('allows bypassing login via guest mode with PESERTA role', async () => {
    const res = await authSignInAsGuest();
    expect(res.error).toBeNull();
    expect(res.user).toBeDefined();
    expect(res.user?.email).toBe('tamu@loloscat.local');
    expect(res.user?.name).toBe('Tamu');
    expect(res.user?.role).toBe('PESERTA');
  });

  it('wipes all user history and session data on signOut while preserving UI theme', async () => {
    await authSignUp('test@example.com', 'pass');
    expect(await checkActiveSession()).not.toBeNull();

    safeSetItem(STORAGE_KEYS.RESULTS, JSON.stringify([{ id: 'res-1', total_score: 400 }]));
    safeSetItem(STORAGE_KEYS.MISTAKES, JSON.stringify([{ id: 'mis-1' }]));
    safeSetItem(STORAGE_KEYS.DECKS, JSON.stringify([{ id: 'deck-1' }]));
    safeSetItem(STORAGE_KEYS.PACKAGES, JSON.stringify([{ id: 'pkg-1' }]));
    safeSetItem('loloscat_duel_mmr', '1450');
    safeSetItem('loloscat_completed_plan_tasks', JSON.stringify(['t1']));
    safeSetItem('loloscat_duel_bus_ROOM1', JSON.stringify({ event: 'test' }));
    safeSetItem('loloscat_theme_mode', 'dark');
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.setItem('loloscat_duel_pid', 'pid-123');
    }

    await authSignOut();

    expect(await checkActiveSession()).toBeNull();
    expect(getUserRole()).toBe('PESERTA');
    expect(safeGetItem(STORAGE_KEYS.USER)).toBeNull();
    expect(safeGetItem(STORAGE_KEYS.RESULTS)).toBeNull();
    expect(safeGetItem(STORAGE_KEYS.MISTAKES)).toBeNull();
    expect(safeGetItem(STORAGE_KEYS.DECKS)).toBeNull();
    expect(safeGetItem(STORAGE_KEYS.PACKAGES)).toBeNull();
    expect(safeGetItem('loloscat_duel_mmr')).toBeNull();
    expect(safeGetItem('loloscat_completed_plan_tasks')).toBeNull();
    expect(safeGetItem('loloscat_duel_bus_ROOM1')).toBeNull();
    expect(safeGetItem('loloscat_theme_mode')).toBe('dark');
    if (typeof window !== 'undefined' && window.sessionStorage) {
      expect(window.sessionStorage.getItem('loloscat_duel_pid')).toBeNull();
    }
  });
});
