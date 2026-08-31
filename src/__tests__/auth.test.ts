import { describe, it, expect, beforeEach } from 'vitest';
import {
  resolveUserRole,
  ADMIN_EMAIL,
  authSignUp,
  authSignIn,
  authSignInWithGoogleProfile,
  authSignOut,
  checkActiveSession,
  getUserRole,
  setUserRole,
  safeClearStorage,
  getSavedGoogleAccounts
} from '../lib/insforge';

describe('Auth & Role Management (insforge.ts)', () => {
  beforeEach(() => {
    safeClearStorage();
  });

  it('accurately resolves ADMIN role for admin email and PESERTA for candidates', () => {
    expect(resolveUserRole(ADMIN_EMAIL)).toBe('ADMIN');
    expect(resolveUserRole('  ryopraditya1001@gmail.com  ')).toBe('ADMIN');
    expect(resolveUserRole('peserta@example.com')).toBe('PESERTA');
    expect(resolveUserRole('')).toBe('PESERTA');
    expect(resolveUserRole(undefined)).toBe('PESERTA');
  });

  it('creates a valid candidate session with offline fallback', async () => {
    const res = await authSignUp('calon.asn@gmail.com', 'password123', 'Budi Santoso');
    expect(res.error).toBeNull();
    expect(res.user).toBeDefined();
    expect(res.user?.email).toBe('calon.asn@gmail.com');
    expect(res.user?.role).toBe('PESERTA');

    const active = await checkActiveSession();
    expect(active?.email).toBe('calon.asn@gmail.com');
  });

  it('authenticates admin with Google profile payload and grants ADMIN role', async () => {
    const res = await authSignInWithGoogleProfile({
      email: ADMIN_EMAIL,
      name: 'Ryo Praditya',
      target_score: 550,
    });

    expect(res.error).toBeNull();
    expect(res.user?.role).toBe('ADMIN');
    expect(getUserRole()).toBe('ADMIN');
  });

  it('provides instant 1-click Google accounts list and supports account management', () => {
    const defaultAccounts = getSavedGoogleAccounts();
    expect(defaultAccounts.length).toBeGreaterThanOrEqual(1);
    expect(defaultAccounts.some((a) => a.email === ADMIN_EMAIL && a.role === 'ADMIN')).toBe(true);
  });

  it('clears session on signOut and resets role to PESERTA', async () => {
    await authSignUp('test@example.com', 'pass');
    expect(await checkActiveSession()).not.toBeNull();

    await authSignOut();
    expect(await checkActiveSession()).toBeNull();
    expect(getUserRole()).toBe('PESERTA');
  });
});