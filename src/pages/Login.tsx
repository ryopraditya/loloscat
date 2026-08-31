import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ADMIN_EMAIL } from '../lib/insforge';
import { GoogleAccountChooserModal } from '../components/GoogleAccountChooserModal';

interface LoginProps {
  onSuccess?: () => void;
}

export const Login: React.FC<LoginProps> = ({ onSuccess }) => {
  const { user, signIn, signUp, signInWithGoogleProfile } = useAuth();
  const navigate = useNavigate();

  // Form Email/Pass states
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Google Modal State
  const [showGoogleModal, setShowGoogleModal] = useState(false);

  // Automatically redirect if user session is active
  useEffect(() => {
    if (user) {
      if (onSuccess) onSuccess();
      navigate('/', { replace: true });
    }
  }, [user, navigate, onSuccess]);

  // Direct 1-Click Google Account Selection Handler
  const handleSelectGoogleAccount = async (payload: {
    email: string;
    name?: string;
    target_score?: number;
  }) => {
    setLoading(true);
    setErrorMsg(null);

    try {
      const res = await signInWithGoogleProfile(payload);
      if (res.error) {
        setErrorMsg(res.error);
      } else {
        setShowGoogleModal(false);
        if (onSuccess) onSuccess();
        navigate('/', { replace: true });
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal masuk dengan Google');
    } finally {
      setLoading(false);
    }
  };

  // Form Email/Password Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    try {
      if (isRegister) {
        const res = await signUp(email, password, name);
        if (res.error) {
          setErrorMsg(res.error);
        } else {
          if (onSuccess) onSuccess();
          navigate('/', { replace: true });
        }
      } else {
        const res = await signIn(email, password);
        if (res.error) {
          setErrorMsg(res.error);
        } else {
          if (onSuccess) onSuccess();
          navigate('/', { replace: true });
        }
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Terjadi kesalahan saat masuk');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface flex flex-col justify-center items-center p-4 sm:p-6 selection:bg-primary selection:text-on-primary relative">
      {/* Background Subtle Accent */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/5 via-transparent to-transparent pointer-events-none" />

      <div className="w-full max-w-md space-y-6 relative z-10">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-primary text-on-primary shadow-lg shadow-primary/20 mb-2">
            <span className="material-symbols-outlined text-3xl">psychology</span>
          </div>
          <h1 className="font-display-lg text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight">
            LolosCAT
          </h1>
          <p className="font-body-md text-secondary text-xs sm:text-sm max-w-sm mx-auto leading-relaxed">
            Workspace Persiapan CPNS Formasi <b>Arsiparis Ahli Pertama</b> & Simulasi CAT Standar BKN
          </p>
        </div>

        {/* Auth Card */}
        <div className="card-util p-6 sm:p-8 bg-surface-container-lowest border border-surface-border shadow-xl rounded-2xl space-y-5">
          {/* Google Sign-In Trigger */}
          <div className="space-y-3">
            <button
              type="button"
              disabled={loading}
              onClick={() => setShowGoogleModal(true)}
              className="w-full py-3 px-4 bg-white border border-surface-border rounded-xl text-on-surface font-bold text-xs sm:text-sm hover:bg-slate-50 transition-all flex items-center justify-center gap-3 shadow-sm hover:border-slate-400 active:scale-[0.99] disabled:opacity-60"
            >
              {/* Google 4-Color SVG Icon */}
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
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
          </div>

          {/* Divider */}
          <div className="relative flex items-center justify-center">
            <div className="border-t border-surface-border w-full" />
            <span className="bg-surface-container-lowest px-3 text-[11px] text-secondary font-label-caps uppercase tracking-wider relative">
              atau dengan email
            </span>
          </div>

          {/* Error Notice */}
          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 text-status-danger rounded text-xs flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px]">error</span>
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Email / Password Form */}
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {isRegister && (
              <div>
                <label className="block text-xs font-bold text-on-surface mb-1">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nama Peserta"
                  className="w-full px-3 py-2 border border-surface-border rounded bg-surface-bright text-xs text-on-surface focus:border-primary focus:ring-1 focus:ring-primary outline-none"
                  required={isRegister}
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-on-surface mb-1">
                Alamat Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                className="w-full px-3 py-2 border border-surface-border rounded bg-surface-bright text-xs text-on-surface focus:border-primary focus:ring-1 focus:ring-primary outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-on-surface mb-1">
                Kata Sandi
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3 py-2 border border-surface-border rounded bg-surface-bright text-xs text-on-surface focus:border-primary focus:ring-1 focus:ring-primary outline-none"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-primary text-on-primary font-bold text-xs rounded hover:bg-surface-tint transition-all disabled:opacity-50 shadow-sm flex items-center justify-center gap-2"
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
          <div className="text-center pt-1 border-t border-surface-border text-xs text-secondary">
            {isRegister ? (
              <p>
                Sudah punya akun?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setIsRegister(false);
                    setErrorMsg(null);
                  }}
                  className="text-primary font-bold hover:underline"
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
                  className="text-primary font-bold hover:underline"
                >
                  Daftar Peserta Baru
                </button>
              </p>
            )}
          </div>
        </div>

        {/* Informative Footer */}
        <p className="text-center text-[11px] text-secondary">
          Akun dengan email <code className="font-data-mono text-primary font-bold">{ADMIN_EMAIL}</code> mendapatkan hak akses Administrator secara otomatis.
        </p>
      </div>

      {/* 1-CLICK GOOGLE ACCOUNT CHOOSER MODAL */}
      <GoogleAccountChooserModal
        isOpen={showGoogleModal}
        onClose={() => setShowGoogleModal(false)}
        onSelectAccount={handleSelectGoogleAccount}
        loading={loading}
      />
    </div>
  );
};
