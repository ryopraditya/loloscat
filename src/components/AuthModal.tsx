import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { usePlatform } from '../context/PlatformContext';

interface AuthModalProps {
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ onClose }) => {
  const { signIn, signUp, signInWithGoogle, signInAsGuest, backendConfig } = useAuth();
  const { appSettings } = usePlatform();
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await signInWithGoogle();
      if (res.error) {
        setErrorMsg(res.error);
        setLoading(false);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gagal masuk dengan Google');
      setLoading(false);
    }
  };

  const handleGuestLogin = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await signInAsGuest();
      if (res.error) {
        setErrorMsg(res.error);
      } else {
        onClose();
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gagal masuk sebagai tamu');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setLoading(true);

    try {
      if (isRegister) {
        const res = await signUp(email, password, name);
        if (res.error) {
          setErrorMsg(res.error);
        } else {
          setSuccessMsg('Pendaftaran berhasil! Anda telah masuk.');
          setTimeout(onClose, 800);
        }
      } else {
        const res = await signIn(email, password);
        if (res.error) {
          setErrorMsg(res.error);
        } else {
          setSuccessMsg('Berhasil masuk!');
          setTimeout(onClose, 600);
        }
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Terjadi kesalahan');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#12304D]/55 backdrop-blur-xs p-4">
      <div className="bg-surface-container-lowest border border-surface-border rounded-3xl w-full max-w-md p-6 shadow-ticket relative">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 text-secondary hover:text-on-surface cursor-pointer"
        >
          <span className="material-symbols-outlined">close</span>
        </button>

        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#5BB4FF] to-[#1F84E0] flex items-center justify-center text-white">
            <span className="material-symbols-outlined text-[22px]">key</span>
          </div>
          <div>
            <h3 className="text-lg font-bold text-on-surface">
              {isRegister ? 'Daftar Akun LolosCAT' : 'Masuk ke LolosCAT'}
            </h3>
            <p className="text-xs text-secondary">
              Sinkronisasi data latihan &amp; riwayat simulasi CAT
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={loading}
          className="w-full mb-2.5 py-2.5 px-4 bg-surface-container-lowest border border-surface-border rounded-xl text-on-surface font-semibold text-xs hover:bg-surface-container transition-all flex items-center justify-center gap-2.5 shadow-subtle cursor-pointer"
        >
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z" />
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.34 24 12 24z" />
            <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z" />
            <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.93 6.72-4.93z" />
          </svg>
          <span>Lanjutkan dengan Google</span>
        </button>

        {appSettings.feature_flags.guest_mode && (
          <button
            type="button"
            onClick={handleGuestLogin}
            disabled={loading}
            className="w-full mb-3 py-2 px-4 bg-surface-container-low border border-surface-border rounded-xl text-secondary hover:text-on-surface font-semibold text-xs hover:bg-surface-container transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px] text-sky-brand">person_outline</span>
            <span>Lewati / Masuk sebagai Tamu</span>
          </button>
        )}

        <div className="relative flex items-center justify-center my-3">
          <div className="border-t border-surface-border w-full" />
          <span className="bg-surface-container-lowest px-2 text-[10px] text-muted-text uppercase">
            atau email
          </span>
        </div>

        <div className="mb-4 p-2.5 rounded-xl bg-surface-container-low border border-surface-border text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div
              className={`w-2 h-2 rounded-full ${
                backendConfig.isConnected ? 'bg-tkp' : 'bg-sun'
              }`}
            />
            <span className="text-on-surface font-medium">
              {backendConfig.isConnected ? 'Supabase Cloud Aktif' : 'Mode Offline / Lokal'}
            </span>
          </div>
          <span className="text-secondary text-[11px]">
            {backendConfig.isConnected ? 'PostgreSQL' : 'Browser Storage'}
          </span>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 bg-twk-soft text-status-danger text-xs rounded-xl border border-status-danger/25 flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px]">error</span>
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="mb-4 p-3 bg-tkp-soft text-tkp text-xs rounded-xl border border-tkp/25 flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px]">check_circle</span>
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {isRegister && (
            <div>
              <label className="block text-xs font-semibold text-on-surface mb-1">
                Nama Lengkap
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nama Peserta"
                className="w-full px-3.5 py-2 border border-surface-border rounded-xl text-sm focus:outline-none focus:border-primary bg-surface-container-lowest text-on-surface"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              className="w-full px-3.5 py-2 border border-surface-border rounded-xl text-sm focus:outline-none focus:border-primary bg-surface-container-lowest text-on-surface"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 6 karakter"
              className="w-full px-3.5 py-2 border border-surface-border rounded-xl text-sm focus:outline-none focus:border-primary bg-surface-container-lowest text-on-surface"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full btn-primary py-2.5 text-sm mt-2"
          >
            {loading ? (
              <span className="material-symbols-outlined animate-spin text-[20px]">
                progress_activity
              </span>
            ) : (
              <>
                <span className="material-symbols-outlined text-[18px]">
                  {isRegister ? 'person_add' : 'login'}
                </span>
                <span>{isRegister ? 'Daftar Sekarang' : 'Masuk'}</span>
              </>
            )}
          </button>
        </form>

        {appSettings.feature_flags.registration && (
          <div className="mt-4 pt-3 border-t border-surface-border text-center text-xs text-secondary">
            {isRegister ? (
              <p>
                Sudah punya akun?{' '}
                <button
                  type="button"
                  onClick={() => setIsRegister(false)}
                  className="text-sky-brand font-bold hover:underline cursor-pointer"
                >
                  Masuk di sini
                </button>
              </p>
            ) : (
              <p>
                Belum punya akun?{' '}
                <button
                  type="button"
                  onClick={() => setIsRegister(true)}
                  className="text-sky-brand font-bold hover:underline cursor-pointer"
                >
                  Daftar baru
                </button>
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
