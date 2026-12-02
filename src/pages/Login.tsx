import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { usePlatform } from '../context/PlatformContext';

interface LoginProps {
  onSuccess?: () => void;
}

export const Login: React.FC<LoginProps> = ({ onSuccess }) => {
  const { user, authError, clearAuthError, signIn, signUp, signInWithGoogle, signInAsGuest } = useAuth();
  const { appSettings } = usePlatform();
  const navigate = useNavigate();

  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (authError) {
      setErrorMsg(authError);
    }
  }, [authError]);

  useEffect(() => {
    if (user) {
      if (onSuccess) onSuccess();
      navigate('/', { replace: true });
    }
  }, [user, navigate, onSuccess]);

  const handleGoogleLogin = async () => {
    setLoading(true);
    setErrorMsg(null);
    clearAuthError();
    try {
      const res = await signInWithGoogle();
      if (res.error) {
        setErrorMsg(res.error);
        setLoading(false);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gagal membuka login Google');
      setLoading(false);
    }
  };

  const handleGuestLogin = async () => {
    setLoading(true);
    setErrorMsg(null);
    clearAuthError();
    try {
      const res = await signInAsGuest();
      if (res.error) {
        setErrorMsg(res.error);
      } else {
        if (onSuccess) onSuccess();
        navigate('/', { replace: true });
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gagal masuk sebagai tamu');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    clearAuthError();

    try {
      const res = isRegister
        ? await signUp(email, password, name)
        : await signIn(email, password);
      if (res.error) {
        setErrorMsg(res.error);
      } else {
        if (onSuccess) onSuccess();
        navigate('/', { replace: true });
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Terjadi kesalahan saat masuk');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="hero-sky-bg min-h-[calc(100vh-74px)] flex flex-col justify-center items-center p-4 sm:p-6">
      <div className="w-full max-w-md space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-[#5BB4FF] to-[#1F84E0] text-white shadow-ticket mb-1">
            <span className="material-symbols-outlined text-3xl">school</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight">
            Masuk ke Lolos<span className="text-sky-brand">CAT</span>
          </h1>
          <p className="text-secondary text-xs sm:text-sm max-w-sm mx-auto leading-relaxed">
            Simulasi CAT CPNS 2026 (SKD &amp; SKB Multi-Formasi termasuk Statistisi Ahli Pertama BPS).
          </p>
        </div>

        {/* Auth Card */}
        <div className="card-academic p-6 sm:p-7 space-y-4">
          {/* Real Google OAuth Button */}
          <button
            type="button"
            disabled={loading}
            onClick={handleGoogleLogin}
            className="w-full py-3 px-4 bg-surface-container-lowest border border-surface-border rounded-xl text-on-surface font-semibold text-xs sm:text-sm hover:bg-surface-container transition-colors flex items-center justify-center gap-3 disabled:opacity-60 cursor-pointer shadow-subtle"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.34 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.93 6.72-4.93z"
              />
            </svg>
            <span>Lanjutkan dengan Google</span>
          </button>

          {/* Skip / Guest Login Button */}
          {appSettings.feature_flags.guest_mode && (
            <button
              type="button"
              disabled={loading}
              onClick={handleGuestLogin}
              className="w-full py-2.5 px-4 bg-surface-container-low border border-surface-border rounded-xl text-secondary hover:text-on-surface hover:bg-surface-container font-semibold text-xs sm:text-[13px] transition-colors flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px] text-sky-brand">person_outline</span>
              <span>Lewati / Masuk sebagai Tamu</span>
            </button>
          )}

          {/* Divider */}
          <div className="relative flex items-center justify-center py-1">
            <div className="border-t border-surface-border w-full" />
            <span className="bg-surface-container-lowest px-3 text-[10.5px] text-muted-text uppercase tracking-wider relative">
              atau dengan email
            </span>
          </div>

          {/* Error Notice */}
          {errorMsg && (
            <div className="p-3 bg-twk-soft border border-status-danger/25 text-status-danger rounded-xl text-xs flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px] shrink-0">error</span>
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Email / Password Form */}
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
                  className="w-full px-3.5 py-2.5 border border-surface-border rounded-xl bg-surface-container-lowest text-xs sm:text-sm text-on-surface focus:border-primary outline-none"
                  required={isRegister}
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-on-surface mb-1">
                Alamat Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                className="w-full px-3.5 py-2.5 border border-surface-border rounded-xl bg-surface-container-lowest text-xs sm:text-sm text-on-surface focus:border-primary outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-on-surface mb-1">
                Kata Sandi
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="w-full px-3.5 py-2.5 border border-surface-border rounded-xl bg-surface-container-lowest text-xs sm:text-sm text-on-surface focus:border-primary outline-none"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full btn-primary py-3 text-xs sm:text-sm"
            >
              {loading ? (
                <span>Memproses...</span>
              ) : isRegister ? (
                <>
                  <span>Daftar Akun Peserta</span>
                  <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                </>
              ) : (
                <>
                  <span>Masuk ke Akun</span>
                  <span className="material-symbols-outlined text-[16px]">login</span>
                </>
              )}
            </button>
          </form>

          {/* Toggle Register / Login */}
          {appSettings.feature_flags.registration && (
            <div className="text-center pt-2 border-t border-surface-border text-xs text-secondary">
              {isRegister ? (
                <p>
                  Sudah punya akun?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setIsRegister(false);
                      setErrorMsg(null);
                    }}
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
                    onClick={() => {
                      setIsRegister(true);
                      setErrorMsg(null);
                    }}
                    className="text-sky-brand font-bold hover:underline cursor-pointer"
                  >
                    Daftar Peserta Baru
                  </button>
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
