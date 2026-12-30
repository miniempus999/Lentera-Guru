import React, { useState } from "react";
import {
  Award,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  LogIn,
  ShieldCheck,
} from "lucide-react";
import { LenteraBrand } from "./LenteraBrand";

interface LoginScreenProps {
  notice?: string;
  signingIn: boolean;
  signingInLocal: boolean;
  onGoogleSignIn: () => void;
  onLocalSignIn: (username: string, password: string) => void;
  onOpenStudentPortal?: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  notice,
  signingIn,
  signingInLocal,
  onGoogleSignIn,
  onLocalSignIn,
  onOpenStudentPortal,
}) => {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const busy = signingIn || signingInLocal;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) return;
    onLocalSignIn(username.trim(), password);
  };

  return (
    <div className="min-h-screen w-full bg-obsidian app-bg-glow flex items-center justify-center p-4 sm:p-6 lg:p-10">
      <div className="w-full max-w-[1040px] grid grid-cols-1 lg:grid-cols-12 bg-panel border border-line rounded-3xl overflow-hidden surface-elevated animate-rise">
        {/* Left Hero Panel with full uncropped Trio Guru Batik PGRI illustration */}
        <div className="preserve-dark lg:col-span-7 flex flex-col bg-[#0d131c] border-b lg:border-b-0 lg:border-r border-line overflow-hidden">
          <div className="relative w-full aspect-[16/9] shrink-0 overflow-hidden bg-[#0d131c]">
            {!heroImgFailed ? (
              <img
                src="/assets/aistudio/guru-pgri_545f3def.jpg"
                alt="Ilustrasi tiga guru Indonesia berseragam Korpri, PNS, dan batik PGRI"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="w-full h-full object-cover object-center block"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#131b26] via-[#0d131c] to-[#1a1f16]">
                <Award className="w-20 h-20 text-lime-brand/40" />
              </div>
            )}
            {/* Smooth bottom fade blending the illustration into the dark panel below */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 sm:h-28 bg-gradient-to-t from-[#0d131c] via-[#0d131c]/70 to-transparent" />
          </div>

          <div className="relative z-10 flex-1 flex flex-col items-center justify-center text-center px-6 sm:px-10 pt-4 pb-8 sm:pt-5 sm:pb-10 -mt-3">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-lime-300/45 bg-lime-400/15 text-lime-300 text-[11px] font-bold tracking-[0.14em] uppercase mb-4">
              <Award className="w-3.5 h-3.5 shrink-0" />
              <span>Portal Terpadu Guru SD</span>
            </div>
            <h2
              className="font-display font-extrabold text-2xl sm:text-[32px] leading-[1.15] text-white tracking-tight mb-3 max-w-lg"
              style={{ textWrap: "balance" }}
            >
              Hidup Guru! Solidaritas Yes!
            </h2>
            <p className="text-sm text-[#cbd5e1] leading-relaxed max-w-md">
              Satu ruang kerja untuk guru SD: perangkat ajar, bank soal, materi interaktif, game
              seru semua mapel, hingga refleksi kelas — praktis dan tersimpan aman di Google Drive
              pribadi.
            </p>
            <div className="mt-6 pt-4 border-t border-white/10 max-w-md text-center space-y-1">
              <p className="text-[11px] font-bold tracking-wide text-slate-300">
                &copy; 2026 LENTERA GURU &middot; Hak Cipta Dilindungi
              </p>
              <p className="text-[10.5px] leading-relaxed text-slate-400">
                Dilarang menyalin, menggandakan, memodifikasi, memperjualbelikan, atau
                mendistribusikan ulang kode, desain, dan konten aplikasi ini tanpa izin tertulis
                dari pemilik.
              </p>
            </div>
          </div>
        </div>

        {/* Right Dual Auth Panel (Google Email + Username/Password) */}
        <div className="relative lg:col-span-5 p-6 pt-14 sm:p-9 sm:pt-12 flex flex-col justify-center bg-panel">
          {onOpenStudentPortal && (
            <button
              type="button"
              onClick={onOpenStudentPortal}
              title="Portal Ujian Siswa"
              aria-label="Portal Ujian Siswa"
              className="absolute top-4 right-4 sm:top-5 sm:right-5 w-10 h-10 rounded-full bg-sky-500/12 hover:bg-sky-500/20 border border-sky-500/35 text-sky-brand grid place-items-center transition cursor-pointer"
            >
              <GraduationCap className="w-5 h-5" />
            </button>
          )}
          <div className="mb-6">
            <LenteraBrand
              size="lg"
              subtitle="Perangkat · Soal · Materi · Game · Refleksi"
            />
          </div>

          <h1 className="font-lentera font-bold text-xl text-white tracking-tight mb-1.5">
            Masuk ke{" "}
            <span className="lentera-wordmark">
              LENTERA GURU
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-muted mb-5 leading-relaxed">
            Gunakan akun <strong className="text-ink">Google</strong> yang terdaftar atau{" "}
            <strong className="text-ink">Username &amp; Password</strong> dari SuperAdmin.
          </p>

          {notice && (
            <div
              role="alert"
              className="mb-4 px-3.5 py-2.5 rounded-xl bg-amber-500/12 border border-amber-400/35 text-amber-200 text-xs font-medium leading-relaxed"
            >
              {notice}
            </div>
          )}

          {/* Option 1: Official-style Sign in with Google button */}
          <button
            type="button"
            disabled={busy}
            onClick={onGoogleSignIn}
            className="w-full h-11 px-5 rounded-full bg-white hover:bg-[#f1f3f4] active:bg-[#e8eaed] text-[#1f1f1f] font-semibold text-sm inline-flex items-center justify-center gap-3 border border-[#dadce0] shadow-[0_6px_20px_rgba(0,0,0,0.3)] disabled:opacity-60 disabled:cursor-not-allowed transition cursor-pointer"
          >
            {signingIn ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-[#1f1f1f]" />
                <span>Menghubungkan ke Google...</span>
              </>
            ) : (
              <>
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                <span>Sign in with Google</span>
              </>
            )}
          </button>

          {/* Divider */}
          <div className="my-5 flex items-center gap-3 text-[11px] uppercase tracking-wider text-muted font-semibold">
            <span className="h-px flex-1 bg-line" />
            <span>atau</span>
            <span className="h-px flex-1 bg-line" />
          </div>

          {/* Option 2: Username & Password form */}
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="auth_user" className="text-xs font-semibold text-muted">
                Username
              </label>
              <input
                id="auth_user"
                type="text"
                autoComplete="username"
                required
                disabled={busy}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Masukkan username dari SuperAdmin"
                className="w-full h-11 px-3.5 rounded-xl bg-panel-alt border border-line text-sm text-ink placeholder:text-muted/60 focus:outline-none focus:border-lime-brand focus:ring-2 focus:ring-lime-brand/20 transition disabled:opacity-60"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="auth_pass" className="text-xs font-semibold text-muted">
                Password
              </label>
              <div className="relative">
                <input
                  id="auth_pass"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  disabled={busy}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  className="w-full h-11 pl-3.5 pr-11 rounded-xl bg-panel-alt border border-line text-sm text-ink placeholder:text-muted/60 focus:outline-none focus:border-lime-brand focus:ring-2 focus:ring-lime-brand/20 transition disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Sembunyikan password" : "Lihat password"}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg grid place-items-center text-muted hover:text-ink transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full h-11 mt-1 rounded-full bg-lime-brand text-obsidian font-bold text-sm inline-flex items-center justify-center gap-2 shadow-[0_5px_0_#6d9a12] hover:brightness-105 active:translate-y-0.5 active:shadow-[0_3px_0_#6d9a12] disabled:opacity-50 disabled:cursor-not-allowed transition"
            >
              {signingInLocal ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Memeriksa akun...</span>
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>Masuk dengan Username</span>
                </>
              )}
            </button>
          </form>

          <div className="mt-5 px-3.5 py-2.5 rounded-xl bg-panel-alt border border-line text-muted text-[11px] leading-relaxed flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-lime-brand shrink-0 mt-0.5" />
            <span>
              <strong className="text-ink">Peringatan Keamanan:</strong> Jangan bagikan akun ke luar
              sekolah &amp; silahkan hubungi superadmin untuk aktivasi akun.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
