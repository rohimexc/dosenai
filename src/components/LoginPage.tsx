import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  Mail,
  X,
} from 'lucide-react';
import { isAccessExpired } from '../data/adminDefaults';
import type { ManagedUser, ThemeMode } from '../types';
import { Logo } from './Logo';
import { ThemeToggle } from './ThemeToggle';

interface LoginPageProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  users: ManagedUser[];
  onLoginSuccess: (user: ManagedUser) => void;
  onGoogleLogin: (email: string, name: string) => { ok: boolean; error?: string };
  onBackToLanding: () => void;
}

export function LoginPage({
  theme,
  onToggleTheme,
  users,
  onLoginSuccess,
  onGoogleLogin,
  onBackToLanding,
}: LoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [googleModalOpen, setGoogleModalOpen] = useState(false);
  const [googleEmail, setGoogleEmail] = useState('');
  const [googleName, setGoogleName] = useState('');
  const [googleError, setGoogleError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !password) {
      setError('Mohon masukkan email dan kata sandi Anda.');
      return;
    }

    setIsSubmitting(true);
    window.setTimeout(() => {
      const matched = users.find((u) => u.email.toLowerCase() === trimmedEmail);
      if (!matched) {
        setError('Email tidak terdaftar. Periksa kembali atau hubungi Admin.');
        setIsSubmitting(false);
        return;
      }

      const expectedPass = matched.password || 'user123';
      if (password !== expectedPass) {
        setError('Kata sandi salah. Silakan coba lagi.');
        setIsSubmitting(false);
        return;
      }

      if (matched.status === 'suspended') {
        setError('Akun Anda sedang disuspend oleh Admin. Silakan hubungi pengelola.');
        setIsSubmitting(false);
        return;
      }

      if (isAccessExpired(matched.expiresAt)) {
        setError('Masa akses akun Anda telah berakhir. Silakan hubungi Admin untuk perpanjangan.');
        setIsSubmitting(false);
        return;
      }

      setIsSubmitting(false);
      onLoginSuccess(matched);
    }, 320);
  };

  const handleGoogleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setGoogleError(null);
    const trimmed = googleEmail.trim().toLowerCase();
    if (!trimmed || !trimmed.includes('@')) {
      setGoogleError('Masukkan alamat email Google yang valid.');
      return;
    }
    const derivedName =
      googleName.trim() ||
      trimmed
        .split('@')[0]
        .replace(/[._-]+/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());
    const result = onGoogleLogin(trimmed, derivedName);
    if (!result.ok) {
      setGoogleError(result.error || 'Gagal masuk dengan Google.');
      return;
    }
    setGoogleModalOpen(false);
  };

  return (
    <div
      className="min-h-screen flex flex-col lg:flex-row"
      style={{ backgroundColor: 'var(--bg-page)' }}
    >
      {/* Left Brand Showcase Panel (Desktop) */}
      <aside
        className="hidden lg:flex lg:w-[46%] xl:w-[44%] flex-col justify-between p-10 xl:p-14 relative overflow-hidden"
        style={{ backgroundColor: '#142B50', color: '#FFFFFF' }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full blur-3xl opacity-30"
          style={{ background: 'radial-gradient(circle, #1454E9 0%, transparent 70%)' }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-16 w-80 h-80 rounded-full blur-3xl opacity-25"
          style={{ background: 'radial-gradient(circle, #0A829E 0%, transparent 70%)' }}
        />

        <div className="relative z-10">
          <Logo variant="light" onClick={onBackToLanding} />
        </div>

        <div className="relative z-10 space-y-6 max-w-md">
          <span
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-extrabold tracking-wide uppercase"
            style={{ backgroundColor: '#FFBA49', color: '#142B50' }}
          >
            Portal Akademik Dosen AI
          </span>
          <h1 className="text-3xl xl:text-4xl font-extrabold leading-tight text-white">
            Masuk sekali, seluruh perangkat ajar siap dalam menit.
          </h1>
          <p className="text-sm text-[#CFE3F3]/85 leading-relaxed">
            Kelola RPS OBE 16 minggu, SAP, bank soal HOTS, hingga narasi laporan BKD SISTER dalam satu workspace terpadu.
          </p>

          <ul className="space-y-2.5 pt-2 text-xs sm:text-sm text-[#F0F7FC]">
            {[
              'Hak akses & masa berlaku akun dikelola aman oleh Admin',
              'Pengaturan model AI terpusat untuk kualitas optimal',
              'Identitas dosen otomatis terisi dari menu Settings',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#FFBA49] shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative z-10 text-xs text-[#CFE3F3]/60">
          © 2026 Dosen AI | AI Untuk Dosen Indonesia
        </div>
      </aside>

      {/* Right Login Form Panel */}
      <main className="flex-1 flex flex-col">
        {/* Top Bar */}
        <div className="px-4 sm:px-8 h-[72px] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToLanding}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer hover:bg-[var(--bg-muted)]"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-heading)',
              }}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Beranda</span>
            </button>
            <div className="lg:hidden">
              <Logo compact onClick={onBackToLanding} />
            </div>
          </div>

          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </div>

        {/* Card Container (top-aligned on mobile, vertically centered on desktop) */}
        <div className="flex-1 flex items-start lg:items-center justify-center px-4 sm:px-8 pt-4 pb-24 sm:pt-8 lg:py-8">
          <div
            className="surface-card rounded-3xl w-full max-w-[440px] p-6 sm:p-8 space-y-6"
            style={{ boxShadow: 'var(--shadow-lg)' }}
          >
            <div className="space-y-1.5">
              <h2 className="text-2xl font-extrabold tracking-tight">Masuk ke Akun Anda</h2>
              <p className="text-xs sm:text-sm" style={{ color: 'var(--text-muted)' }}>
                Gunakan email dan kata sandi akun Dosen AI Anda.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3 rounded-xl text-xs font-semibold border"
                style={{
                  backgroundColor: 'rgba(220, 38, 38, 0.08)',
                  borderColor: 'rgba(220, 38, 38, 0.25)',
                  color: '#DC2626',
                }}
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="login-email"
                  className="block text-xs font-bold"
                  style={{ color: 'var(--text-heading)' }}
                >
                  Alamat Email
                </label>
                <div className="relative">
                  <Mail
                    className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    style={{ color: 'var(--text-muted)' }}
                  />
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@kampus.ac.id"
                    className="ui-input w-full pl-10 pr-3.5"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="login-password"
                  className="block text-xs font-bold"
                  style={{ color: 'var(--text-heading)' }}
                >
                  Kata Sandi
                </label>
                <div className="relative">
                  <Lock
                    className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    style={{ color: 'var(--text-muted)' }}
                  />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan kata sandi"
                    className="ui-input w-full pl-10 pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="p-2 rounded-lg absolute right-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
                    style={{ color: 'var(--text-muted)' }}
                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-[44px] rounded-xl text-sm font-extrabold text-white inline-flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-70 hover:-translate-y-0.5"
                style={{
                  backgroundColor: 'var(--accent-teal)',
                  boxShadow: 'var(--shadow-glow-teal)',
                }}
              >
                <LogIn className="w-4 h-4" />
                <span>{isSubmitting ? 'Memverifikasi...' : 'Masuk ke Workspace'}</span>
              </button>
            </form>

            {/* Divider */}
            <div className="relative flex items-center gap-3">
              <div className="flex-1 h-px" style={{ backgroundColor: 'var(--border-subtle)' }} />
              <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                atau
              </span>
              <div className="flex-1 h-px" style={{ backgroundColor: 'var(--border-subtle)' }} />
            </div>

            {/* Google Sign-In Button */}
            <button
              type="button"
              onClick={() => {
                setGoogleError(null);
                setGoogleModalOpen(true);
              }}
              className="w-full h-[44px] rounded-xl text-sm font-bold border inline-flex items-center justify-center gap-2.5 transition-all cursor-pointer hover:border-[var(--border-strong)] hover:-translate-y-0.5"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-heading)',
                boxShadow: 'var(--shadow-sm)',
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                />
                <path
                  fill="#34A853"
                  d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
                />
                <path
                  fill="#EA4335"
                  d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                />
              </svg>
              <span>Masuk dengan Google</span>
            </button>

            <p className="text-[11px] sm:text-xs text-center leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              Ingin mencoba demo fitur? Pilih <strong>Masuk dengan Google</strong> untuk mendapatkan akses demo selama <strong>1 jam</strong>.
            </p>
          </div>
        </div>
      </main>

      {/* Google Account Dialog */}
      {googleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#071120]/65 backdrop-blur-sm">
          <div
            className="surface-card rounded-2xl w-full max-w-md shadow-2xl overflow-hidden"
            style={{ backgroundColor: 'var(--bg-surface)' }}
          >
            <div
              className="px-5 py-4 flex items-center justify-between border-b"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <div className="flex items-center gap-2.5">
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
                  <path fill="#34A853" d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z" />
                  <path fill="#FBBC05" d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z" />
                  <path fill="#EA4335" d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
                </svg>
                <h3 className="text-sm sm:text-base font-extrabold">Masuk dengan Google</h3>
              </div>
              <button
                type="button"
                onClick={() => setGoogleModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[var(--bg-muted)] cursor-pointer"
                aria-label="Tutup dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleGoogleSubmit} className="p-5 space-y-4">
              <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                Masukkan akun Google Anda untuk melanjutkan ke <strong>Dosen AI</strong>. Akun baru otomatis mendapat akses <strong>demo 1 jam</strong> dan dapat diperpanjang oleh Admin.
              </p>

              {googleError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 p-2.5 rounded-xl text-xs font-semibold border"
                  style={{
                    backgroundColor: 'rgba(220, 38, 38, 0.08)',
                    borderColor: 'rgba(220, 38, 38, 0.25)',
                    color: '#DC2626',
                  }}
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{googleError}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="google-email" className="block text-xs font-bold" style={{ color: 'var(--text-heading)' }}>
                  Email Google *
                </label>
                <input
                  id="google-email"
                  type="email"
                  required
                  value={googleEmail}
                  onChange={(e) => setGoogleEmail(e.target.value)}
                  placeholder="nama@gmail.com"
                  className="ui-input w-full"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="google-name" className="block text-xs font-bold" style={{ color: 'var(--text-heading)' }}>
                  Nama Lengkap (Opsional)
                </label>
                <input
                  id="google-name"
                  type="text"
                  value={googleName}
                  onChange={(e) => setGoogleName(e.target.value)}
                  placeholder="Contoh: Dr. Budi Santoso, M.Pd."
                  className="ui-input w-full"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setGoogleModalOpen(false)}
                  className="px-4 h-[40px] rounded-xl text-xs font-bold border cursor-pointer"
                  style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-heading)' }}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 h-[40px] rounded-xl text-xs font-bold text-white cursor-pointer"
                  style={{ backgroundColor: 'var(--accent-brand)' }}
                >
                  Lanjutkan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
