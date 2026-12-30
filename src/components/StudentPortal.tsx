import React, { useCallback, useState } from "react";
import {
  ArrowLeft,
  BookOpenCheck,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Loader2,
  LogIn,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import {
  DEFAULT_IDENTITY,
} from "../constants";
import { StudentCbtActivePayload, StudentRecord } from "../types";
import {
  fetchStudentActiveExam,
  sendStudentHeartbeat,
  studentLoginWithToken,
  studentLogout,
  submitStudentExam,
  unlockStudentExamWithPin,
} from "../utils/cbt";
import { SoalCbtPlayer } from "./SoalCbtPlayer";
import { useBrandLogo } from "../utils/brandLogo";

interface StudentPortalProps {
  onBackToTeacherLogin: () => void;
}

export const StudentPortal: React.FC<StudentPortalProps> = ({ onBackToTeacherLogin }) => {
  const { logoUrl } = useBrandLogo();
  const [logoImgFailed, setLogoImgFailed] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [examToken, setExamToken] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Active student session (token strictly in JS memory, never localStorage)
  const [stuToken, setStuToken] = useState("");
  const [student, setStudent] = useState<StudentRecord | null>(null);
  const [examData, setExamData] = useState<StudentCbtActivePayload | null>(null);
  const [loadingExam, setLoadingExam] = useState(false);
  const [examLoadError, setExamLoadError] = useState("");

  const loadActiveExam = useCallback(async (token: string) => {
    setLoadingExam(true);
    setExamLoadError("");
    try {
      const data = await fetchStudentActiveExam(token);
      setExamData(data);
    } catch (err) {
      setExamData(null);
      setExamLoadError(
        err instanceof Error ? err.message : "Belum ada paket ujian aktif saat ini."
      );
    } finally {
      setLoadingExam(false);
    }
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    if (!username.trim() || !password || !examToken.trim()) {
      setErrorMsg("Lengkapi Username, Password, dan Token Ujian dari pengawas.");
      return;
    }

    setLoggingIn(true);
    try {
      const res = await studentLoginWithToken(username, password, examToken);
      setStuToken(res.token);
      setStudent(res.student);
      await loadActiveExam(res.token);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal masuk ke portal ujian.");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleStudentLogout = async () => {
    if (stuToken) {
      await studentLogout(stuToken);
    }
    setStuToken("");
    setStudent(null);
    setExamData(null);
    setExamLoadError("");
    setPassword("");
    setExamToken("");
    setErrorMsg("");
  };

  // --- Authenticated Student Active Exam ---
  if (stuToken && student && examData) {
    return (
      <SoalCbtPlayer
        pkg={null}
        identity={DEFAULT_IDENTITY}
        studentMode
        studentInfo={student}
        studentPacket={{
          id: examData.packet.id,
          title: examData.packet.title,
          durationMinutes: examData.packet.durationMinutes,
          schoolName: examData.packet.schoolName,
          mapel: examData.packet.mapel,
          kelas: examData.packet.kelas,
          fase: examData.packet.fase,
          examType: examData.packet.examType,
          questions: examData.packet.questions,
        }}
        studentRules={examData.rules}
        initialSessionStatus={examData.session.status}
        initialTabSwitchCount={examData.session.tabSwitchCount}
        onHeartbeat={(payload) => sendStudentHeartbeat(stuToken, payload)}
        onVerifyPin={(packetId, pin) => unlockStudentExamWithPin(stuToken, packetId, pin)}
        onSubmitStudentExam={(packetId, answers) => submitStudentExam(stuToken, packetId, answers)}
        onExit={() => void handleStudentLogout()}
        onGoToGenerator={() => void handleStudentLogout()}
      />
    );
  }

  // --- Authenticated Student waiting for Active Packet ---
  if (stuToken && student) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#e7f1fc] via-[#f4f8fd] to-[#e4f0fb] text-slate-900 grid place-items-center p-5">
        <div className="max-w-md w-full bg-white border border-slate-200/90 rounded-3xl p-7 shadow-[0_24px_60px_rgba(11,74,150,0.12)] text-center space-y-4">
          {loadingExam ? (
            <>
              <Loader2 className="w-8 h-8 animate-spin text-[#0b5ed7] mx-auto" />
              <h2 className="font-lentera font-bold text-lg text-slate-900">
                Menyiapkan Naskah Ujian...
              </h2>
              <p className="text-xs text-slate-600">
                Halo <strong>{student.nama}</strong>, sedang memuat paket ujian aktif dari guru.
              </p>
            </>
          ) : (
            <>
              <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 grid place-items-center mx-auto">
                <BookOpenCheck className="w-7 h-7" />
              </div>
              <h2 className="font-lentera font-bold text-xl text-slate-900">
                Paket Ujian Belum Siap
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                {examLoadError ||
                  "Belum ada paket ujian yang diaktifkan oleh guru saat ini."}
              </p>
              <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => void loadActiveExam(stuToken)}
                  className="flex-1 h-11 rounded-xl bg-[#0b5ed7] hover:bg-[#094db3] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Cek Lagi</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleStudentLogout()}
                  className="h-11 px-4 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
                >
                  Keluar
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  // --- Dedicated Student Login Page ---
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#082447] via-[#0c3f7e] to-[#0f64bd] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-[920px] grid grid-cols-1 md:grid-cols-12 bg-white rounded-3xl overflow-hidden shadow-[0_32px_90px_rgba(0,0,0,0.35)]">
        {/* Left Friendly Welcome Panel */}
        <div className="md:col-span-5 bg-gradient-to-br from-[#092b54] via-[#0c4b97] to-[#1374d4] text-white p-7 sm:p-9 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-white/10 blur-2xl pointer-events-none" />
          <div className="absolute -left-10 bottom-0 w-40 h-40 rounded-full bg-cyan-300/20 blur-2xl pointer-events-none" />

          <div className="relative space-y-5">
            <div className="inline-flex items-center gap-2.5">
              <div className="w-11 h-11 rounded-2xl bg-[#21090c] border border-amber-300/60 grid place-items-center overflow-hidden shadow-md shrink-0">
                {!logoImgFailed ? (
                  <img
                    src={logoUrl}
                    alt="Logo LENTERA GURU"
                    onError={() => setLogoImgFailed(true)}
                    className="w-full h-full object-cover block"
                  />
                ) : (
                  <GraduationCap className="w-6 h-6 text-amber-300" />
                )}
              </div>
              <div>
                <div className="font-lentera font-extrabold text-base tracking-tight leading-none">
                  LENTERA GURU
                </div>
                <div className="text-[11px] text-sky-200 font-semibold mt-0.5">
                  Portal Ujian CBT Siswa
                </div>
              </div>
            </div>

            <div className="space-y-2.5 pt-2">
              <h1 className="font-lentera font-extrabold text-2xl sm:text-3xl leading-tight">
                Selamat Datang di Ruang Ujian!
              </h1>
              <p className="text-sm text-sky-100/90 leading-relaxed">
                Masukkan akun peserta dari kartu login dan <strong>Token Ujian</strong> yang
                diberikan oleh guru/pengawas di kelas.
              </p>
            </div>
          </div>

          <div className="relative mt-8 space-y-2.5 text-xs text-sky-100/90">
            <div className="flex items-start gap-2.5 bg-white/10 border border-white/15 rounded-2xl p-3.5">
              <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
              <span>
                Kerjakan dengan jujur dan teliti. Nilai otomatis tersimpan ke guru setelah tombol
                kumpulkan ditekan.
              </span>
            </div>
          </div>
        </div>

        {/* Right Login Form */}
        <div className="md:col-span-7 p-7 sm:p-10 flex flex-col justify-center">
          <div className="mb-6 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-lentera font-extrabold text-xl text-slate-900">
                Login Peserta Ujian
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Gunakan Username, Password, dan Token Aktif
              </p>
            </div>
            <button
              type="button"
              onClick={onBackToTeacherLogin}
              className="text-xs font-semibold text-slate-500 hover:text-[#0b5ed7] inline-flex items-center gap-1 transition whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Login Guru</span>
            </button>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="mb-4 px-4 py-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold leading-relaxed"
            >
              {errorMsg}
            </div>
          )}

          <form onSubmit={(e) => void handleLogin(e)} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="stu_user" className="block text-xs font-bold text-slate-700">
                Username Siswa
              </label>
              <input
                id="stu_user"
                type="text"
                autoComplete="username"
                required
                disabled={loggingIn}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Contoh: ahmad.fauzi"
                className="w-full h-11 px-4 rounded-xl bg-slate-50 border-2 border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0b5ed7] focus:bg-white transition"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="stu_pass" className="block text-xs font-bold text-slate-700">
                Password
              </label>
              <div className="relative">
                <input
                  id="stu_pass"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  disabled={loggingIn}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password dari kartu login"
                  className="w-full h-11 pl-4 pr-11 rounded-xl bg-slate-50 border-2 border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0b5ed7] focus:bg-white transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  aria-label={showPassword ? "Sembunyikan password" : "Lihat password"}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg grid place-items-center text-slate-500 hover:text-slate-800"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="stu_token"
                className="block text-xs font-bold text-slate-700 flex items-center gap-1.5"
              >
                <KeyRound className="w-3.5 h-3.5 text-[#0b5ed7]" />
                <span>Token Ujian (dari Pengawas)</span>
              </label>
              <input
                id="stu_token"
                type="text"
                autoComplete="off"
                required
                disabled={loggingIn}
                value={examToken}
                onChange={(e) =>
                  setExamToken(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8))
                }
                placeholder="CONTOH: TKA26X"
                className="w-full h-12 px-4 rounded-xl bg-sky-50/70 border-2 border-sky-200 text-center font-mono font-extrabold text-lg tracking-[0.24em] text-[#092b54] placeholder:text-slate-400 placeholder:text-xs placeholder:tracking-normal placeholder:font-sans focus:outline-none focus:border-[#0b5ed7] focus:bg-white transition"
              />
            </div>

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full h-12 mt-2 rounded-2xl bg-gradient-to-r from-[#0b5ed7] to-[#0284c7] hover:brightness-105 text-white font-lentera font-extrabold text-sm inline-flex items-center justify-center gap-2 shadow-[0_10px_24px_rgba(11,94,215,0.28)] disabled:opacity-60 transition"
            >
              {loggingIn ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Memeriksa akun &amp; token...</span>
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>Masuk ke Ruang Ujian</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
