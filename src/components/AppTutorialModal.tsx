import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Briefcase,
  ClipboardList,
  Copy,
  FileDown,
  Gamepad2,
  HardDrive,
  Loader2,
  NotebookPen,
  Pause,
  Play,
  Presentation,
  School,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
  Wand2,
  X,
} from "lucide-react";
import type { UserRole } from "../types";
import { ADMIN_DRIVE_WA_GUIDE } from "../utils/adminDriveGuide";
import { copyTextSafe } from "../utils/sanitize";
import { ChromaKeyVideoAvatar } from "./ChromaKeyVideoAvatar";

const TUTORIAL_BU_GURU_VIDEO_URL = "/assets/bu-guru-tutorial.mp4";

interface TutorialChapter {
  id: string;
  shortTitle: string;
  title: string;
  description: string;
  points: string[];
  tip: string;
  tts: string;
  trySection?: string;
  tryLabel?: string;
  adminOnly?: boolean;
  accent: string;
  icon: React.ReactNode;
  stage: React.ReactNode;
  extraAction?: "copy_wa_drive";
}

interface AppTutorialModalProps {
  open: boolean;
  initialChapterId?: string;
  userRole: UserRole;
  getAuthToken?: () => Promise<string | null>;
  onClose: () => void;
  onNavigate: (section: string) => void;
  onNotify: (text: string, type?: "success" | "error" | "info") => void;
}

const AUTO_ADVANCE_MS = 9500;
const AUTO_ADVANCE_AFTER_AUDIO_MS = 1100;

function base64ToBlobUrl(base64: string, mimeType: string): string {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return URL.createObjectURL(new Blob([bytes], { type: mimeType || "audio/wav" }));
}

const TUTORIAL_BU_GURU_VOICE = "Kore" as const;
const TUTORIAL_STATIC_AUDIO_IDS = new Set([
  "welcome",
  "identitas",
  "perangkat",
  "soal",
  "materi",
  "pjok",
  "kepsek",
  "refleksi",
  "game",
  "drive",
  "admin",
  "export",
]);
const TUTORIAL_AUDIO_VERSION = "20270102b";
const tutorialAudioBlobCache = new Map<string, string>();
const tutorialAudioInFlight = new Map<string, Promise<string>>();

function tutorialCacheKey(chapterId: string, text: string): string {
  return `${chapterId}:${TUTORIAL_AUDIO_VERSION}:${TUTORIAL_BU_GURU_VOICE}:${text}`;
}

function getStaticTutorialAudioUrl(chapterId: string): string | null {
  return TUTORIAL_STATIC_AUDIO_IDS.has(chapterId)
    ? `/audio/tutorial/${encodeURIComponent(chapterId)}.mp3?v=${TUTORIAL_AUDIO_VERSION}`
    : null;
}

class TutorialTtsError extends Error {
  status: number;
  code: string;
  retryAfterMs: number;
  constructor(message: string, status: number, code = "", retryAfterMs = 0) {
    super(message);
    this.status = status;
    this.code = code;
    this.retryAfterMs = retryAfterMs;
  }
}

function waitMs(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

async function fetchTutorialAudioClip(
  chapterId: string,
  text: string,
  getAuthToken?: () => Promise<string | null>,
  opts?: { isPrefetch?: boolean }
): Promise<string> {
  const key = tutorialCacheKey(chapterId, text);
  const cached = tutorialAudioBlobCache.get(key);
  if (cached) return cached;

  const existing = tutorialAudioInFlight.get(key);
  if (existing) return existing;

  const isPrefetch = Boolean(opts?.isPrefetch);
  const retryDelays = isPrefetch ? [] : [1800, 3200];

  const task = (async () => {
    // 1. Prefer pre-generated static MP3 (instant playback, zero Gemini TTS API quota)
    const staticUrl = getStaticTutorialAudioUrl(chapterId);
    if (staticUrl) {
      try {
        const staticRes = await fetch(staticUrl);
        const contentType = (staticRes.headers.get("content-type") || "").toLowerCase();
        if (staticRes.ok && contentType.startsWith("audio/")) {
          const blob = await staticRes.blob();
          if (blob.size > 1000) {
            const blobUrl = URL.createObjectURL(blob);
            tutorialAudioBlobCache.set(key, blobUrl);
            return blobUrl;
          }
        }
      } catch {
        // Fall through cleanly to /api/tts if static asset cannot be loaded
      }
    }

    // 2. Fallback: live Gemini TTS synthesis via server
    const token = getAuthToken ? await getAuthToken() : null;
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (token) headers.Authorization = `Bearer ${token}`;

    let lastError: TutorialTtsError | null = null;
    for (let attempt = 0; attempt <= retryDelays.length; attempt += 1) {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers,
        body: JSON.stringify({
          text,
          avatarStyle: "bu_guru",
          voice: TUTORIAL_BU_GURU_VOICE,
          mode: "tutorial",
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as {
          ok?: boolean;
          audioBase64?: string;
          mimeType?: string;
        };
        if (!data.ok || !data.audioBase64) {
          throw new TutorialTtsError("Audio kosong.", 502);
        }
        const blobUrl = base64ToBlobUrl(data.audioBase64, data.mimeType || "audio/wav");
        tutorialAudioBlobCache.set(key, blobUrl);
        return blobUrl;
      }

      let errCode = "";
      let retryAfterMs = retryDelays[attempt] || 4000;
      try {
        const errBody = (await res.json()) as { code?: string; retryAfterMs?: number };
        errCode = errBody.code || "";
        if (typeof errBody.retryAfterMs === "number" && errBody.retryAfterMs > 0) {
          retryAfterMs = Math.max(retryAfterMs, Math.min(8000, errBody.retryAfterMs));
        }
      } catch {
        // Ignore JSON parse errors
      }

      lastError = new TutorialTtsError(`TTS HTTP ${res.status}`, res.status, errCode, retryAfterMs);
      if (errCode === "NO_GEMINI_KEY") throw lastError;

      const shouldRetry = res.status === 429 || res.status === 502 || res.status === 503;
      if (shouldRetry && attempt < retryDelays.length) {
        await waitMs(retryAfterMs);
        continue;
      }
      throw lastError;
    }

    throw lastError || new TutorialTtsError("Gagal memuat suara AI.", 502);
  })();

  tutorialAudioInFlight.set(key, task);
  try {
    return await task;
  } finally {
    tutorialAudioInFlight.delete(key);
  }
}

function pickFemaleIndonesianFallbackVoice(): SpeechSynthesisVoice | undefined {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return undefined;
  const voices = window.speechSynthesis.getVoices();
  let best: SpeechSynthesisVoice | undefined;
  let bestScore = -1;
  for (const v of voices) {
    const lang = v.lang.toLowerCase();
    if (!lang.startsWith("id")) continue;
    const name = v.name.toLowerCase();
    let score = 10;
    if (name.includes("gadis") || name.includes("damayanti") || name.includes("female")) score += 25;
    if (name.includes("google")) score += 12;
    if (name.includes("neural") || name.includes("natural")) score += 15;
    if (name.includes("ardi") || name.includes("male")) score -= 20;
    if (score > bestScore) {
      bestScore = score;
      best = v;
    }
  }
  return best;
}

function StageCard({
  accent,
  children,
}: {
  accent: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl border bg-[#08101c] p-5 sm:p-6 min-h-[210px] sm:min-h-[235px] flex items-center justify-center ${accent}`}
    >
      <div className="pointer-events-none absolute -top-20 -right-20 w-56 h-56 rounded-full bg-lime-brand/10 blur-3xl animate-pulse" />
      <div className="pointer-events-none absolute -bottom-20 -left-20 w-56 h-56 rounded-full bg-sky-brand/10 blur-3xl animate-pulse" />
      <div className="relative z-10 w-full max-w-2xl">{children}</div>
    </div>
  );
}

export const AppTutorialModal: React.FC<AppTutorialModalProps> = ({
  open,
  initialChapterId,
  userRole,
  getAuthToken,
  onClose,
  onNavigate,
  onNotify,
}) => {
  const isAdmin = userRole === "admin_sekolah" || userRole === "superadmin";

  const chapters = useMemo<TutorialChapter[]>(() => {
    const all: TutorialChapter[] = [
      {
        id: "welcome",
        shortTitle: "Selamat Datang",
        title: "Selamat Datang di Lentera Guru",
        description:
          "Satu portal terpadu untuk guru, kepala sekolah, dan admin — dari perangkat ajar, soal & CBT, materi interaktif, PJOK, administrasi kepsek, refleksi, sampai game edukasi 3D.",
        points: [
          "Semua menu tersusun rapi di Dashboard utama — cukup klik kartu yang ingin dibuka.",
          "Bisa dipakai dengan akun Google maupun akun Username & Password dari Admin Sekolah.",
          "Gunakan tombol Narasi Suara atau Putar Otomatis di atas bila ingin menyimak panduan sambil bersantai.",
        ],
        tip: "💡 Tips Pertama: Gunakan tombol panah kiri/kanan (← / →) di keyboard untuk berpindah bab dengan cepat!",
        tts: "Halo Bapak dan Ibu guru, selamat datang di Lentera Guru. Nah, di satu portal ini semuanya sudah menyatu rapi, mulai dari perangkat ajar, bank soal, materi interaktif, PJOK, administrasi kepala sekolah, jurnal refleksi, sampai game edukasi tiga dimensi.",
        accent: "border-lime-brand/40",
        icon: <Sparkles className="w-4 h-4" />,
        stage: (
          <StageCard accent="border-lime-brand/40">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
              {[
                { label: "Perangkat Ajar", cls: "border-lime-brand/40 text-lime-brand", delay: "0s" },
                { label: "Bank Soal & CBT", cls: "border-sky-brand/40 text-sky-brand", delay: "0.15s" },
                { label: "Materi & PhET", cls: "border-blue-400/40 text-blue-300", delay: "0.3s" },
                { label: "Ruang PJOK", cls: "border-emerald-400/40 text-emerald-300", delay: "0.45s" },
                { label: "Kepala Sekolah", cls: "border-amber-brand/40 text-amber-brand", delay: "0.6s" },
                { label: "Refleksi Mapel", cls: "border-rose-400/40 text-rose-300", delay: "0.75s" },
                { label: "Game Kota 3D", cls: "border-violet-400/40 text-violet-300", delay: "0.9s" },
                { label: "Drive Sekolah", cls: "border-cyan-400/40 text-cyan-300", delay: "1.05s" },
              ].map((item) => (
                <div
                  key={item.label}
                  style={{ animationDelay: item.delay }}
                  className={`rounded-xl bg-panel/90 border px-3 py-3 text-xs font-bold shadow-lg animate-pulse ${item.cls}`}
                >
                  {item.label}
                </div>
              ))}
            </div>
          </StageCard>
        ),
      },
      {
        id: "identitas",
        shortTitle: "Identitas & KOP",
        title: "Atur Identitas & KOP Sekolah (2 Lapis)",
        description:
          "Isi data sekolah sekali saja agar setiap dokumen Modul Ajar, Soal, SK, maupun Refleksi otomatis memiliki KOP resmi, logo, tanda tangan, dan stempel.",
        points: [
          "Lapis 1 (Data Sekolah Bersama): Nama sekolah, NPSN, alamat, kepala sekolah — diisi oleh Admin Sekolah / SuperAdmin.",
          "Lapis 2 (Biodata Pribadi GTK): Nama guru, NIP/NIY, kelas/mapel, status — diisi masing-masing akun guru.",
          "Unggah logo sekolah, tanda tangan, dan stempel transparan agar otomatis muncul rapi di cetak Word & PDF.",
        ],
        tip: "💡 Tips: Data GTK yang sudah diisi guru otomatis siap ditarik ke SK Pembagian Tugas & Database GTK di menu Kepala Sekolah.",
        tts: "Langkah pertama, yuk lengkapi dulu menu Identitas dan Kop Sekolah. Data sekolah bersama cukup diisi admin, sedangkan biodata pribadi diisi masing-masing guru. Nanti kop surat, logo, dan tanda tangan otomatis terpasang rapi di setiap dokumen.",
        trySection: "identitas",
        tryLabel: "Buka Identitas & KOP",
        accent: "border-sky-brand/40",
        icon: <School className="w-4 h-4" />,
        stage: (
          <StageCard accent="border-sky-brand/40">
            <div className="rounded-xl border border-line bg-white/95 p-4 text-slate-900 shadow-2xl">
              <div className="flex items-center gap-3 border-b-2 border-slate-900 pb-2.5">
                <div className="w-11 h-11 rounded-xl bg-sky-600 text-white font-extrabold text-xs grid place-items-center shrink-0 animate-bounce">
                  LOGO
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[10px] font-semibold tracking-wider uppercase text-slate-500">
                    Pemerintah Kabupaten / Dinas Pendidikan
                  </div>
                  <div className="text-sm sm:text-base font-extrabold truncate">
                    SD NEGERI CONTOH 01 · KOP OTOMATIS
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5 mt-3 text-[11px]">
                <div className="rounded-lg bg-sky-50 border border-sky-200 px-3 py-2">
                  <div className="font-bold text-sky-900">Lapis 1 · Data Sekolah</div>
                  <div className="text-sky-700">Sinkron ke semua guru</div>
                </div>
                <div className="rounded-lg bg-lime-50 border border-lime-200 px-3 py-2">
                  <div className="font-bold text-lime-900">Lapis 2 · Biodata Guru</div>
                  <div className="text-lime-700">NIP, Mapel &amp; Tanda Tangan</div>
                </div>
              </div>
            </div>
          </StageCard>
        ),
      },
      {
        id: "perangkat",
        shortTitle: "Perangkat & Modul",
        title: "Generator Perangkat & Modul Ajar Terbaru",
        description:
          "Sudah mengikuti acuan Permendikdasmen No. 13 Tahun 2025 dengan 8 Dimensi Profil Lulusan, Pembelajaran Mendalam, dan Kokurikuler lintas disiplin.",
        points: [
          "Pilih jenjang, kelas, mapel, topik, lalu centang dokumen yang dibutuhkan (CP, TP, ATP, Modul Ajar, LKPD, Asesmen, dll.).",
          "Cukup 1 kali klik Generate — sistem mengantrekan otomatis 1 per 1 dengan jeda singkat agar tabel & isi dokumen utuh tanpa terpotong.",
          "Edit langsung hasil dokumen di layar, lalu simpan ke Draft, unduh Word, cetak PDF, atau simpan ke Drive Sekolah.",
        ],
        tip: "💡 Tips: Gunakan mode singkat untuk draf cepat atau mode lengkap untuk dokumen siap supervisi pengawas.",
        tts: "Di menu Perangkat Ajar, formatnya sudah mengikuti aturan terbaru delapan dimensi profil lulusan dan pembelajaran mendalam. Bapak Ibu bisa centang banyak dokumen sekaligus ya, nanti sistem menyusunnya satu per satu supaya isinya tetap utuh dan tidak terpotong.",
        trySection: "generator",
        tryLabel: "Coba Perangkat Ajar",
        accent: "border-lime-brand/40",
        icon: <Wand2 className="w-4 h-4" />,
        stage: (
          <StageCard accent="border-lime-brand/40">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-bold">
                <span className="px-3 py-1.5 rounded-full bg-lime-brand/20 border border-lime-brand/50 text-lime-brand">
                  1. Memahami
                </span>
                <span className="text-muted">→</span>
                <span className="px-3 py-1.5 rounded-full bg-sky-brand/20 border border-sky-brand/50 text-sky-brand">
                  2. Mengaplikasi
                </span>
                <span className="text-muted">→</span>
                <span className="px-3 py-1.5 rounded-full bg-amber-brand/20 border border-amber-brand/50 text-amber-brand">
                  3. Merefleksi
                </span>
              </div>
              <div className="rounded-xl bg-panel border border-line p-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between text-ink font-semibold">
                  <span>Antrean Otomatis (1 per 1 · anti-terpotong)</span>
                  <span className="text-lime-brand font-mono">100%</span>
                </div>
                <div className="h-2.5 rounded-full bg-panel-alt overflow-hidden">
                  <div className="h-full w-4/5 rounded-full bg-gradient-to-r from-lime-brand via-sky-brand to-amber-brand animate-pulse" />
                </div>
                <div className="grid grid-cols-3 gap-2 pt-1 text-[11px] text-muted">
                  <div className="rounded-lg bg-panel-alt px-2.5 py-1.5 border border-lime-brand/30 text-lime-brand">✓ Modul Ajar</div>
                  <div className="rounded-lg bg-panel-alt px-2.5 py-1.5 border border-sky-brand/30 text-sky-brand">✓ LKPD Siswa</div>
                  <div className="rounded-lg bg-panel-alt px-2.5 py-1.5 border border-amber-brand/30 text-amber-brand">⏳ Asesmen</div>
                </div>
              </div>
            </div>
          </StageCard>
        ),
      },
      {
        id: "soal",
        shortTitle: "Bank Soal & CBT",
        title: "Bank Soal, Kisi-Kisi & Ujian CBT",
        description:
          "Buat paket soal lengkap beserta kisi-kisi, kunci jawaban, dan rubrik penilaian — lalu aktifkan langsung menjadi ujian CBT online untuk siswa.",
        points: [
          "Atur jenis ujian (Formatif, STS, SAS, dll.), jumlah PG/Isian/Esai, serta tingkat kesulitan (termasuk HOTS).",
          "Tab Hasil & Cetak memisahkan Naskah Soal, Kisi-Kisi, Kunci & Rubrik agar siap difotokopi atau disimpan ke Drive.",
          "Aktifkan di menu Paket Ujian & CBT agar siswa bisa mengerjakan dengan token ruang ujian dan nilai langsung terekap.",
        ],
        tip: "💡 Tips: Selalu periksa kunci jawaban di tab Kunci & Rubrik sebelum mengaktifkan paket ujian CBT.",
        tts: "Nah, di Bank Soal, Bapak Ibu bisa membuat soal pilihan ganda, isian, dan esai lengkap dengan kisi-kisi serta kunci jawabannya. Kalau sudah siap, paket soalnya bisa langsung diaktifkan menjadi ujian CBT online untuk siswa.",
        trySection: "soal",
        tryLabel: "Buka Bank Soal",
        accent: "border-sky-brand/40",
        icon: <ClipboardList className="w-4 h-4" />,
        stage: (
          <StageCard accent="border-sky-brand/40">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="rounded-xl bg-panel border border-sky-brand/40 p-3.5 space-y-1.5">
                <div className="font-bold text-sky-brand">Naskah Soal</div>
                <div className="h-2 w-full rounded bg-slate-700" />
                <div className="h-2 w-5/6 rounded bg-slate-700" />
                <div className="h-2 w-2/3 rounded bg-sky-brand/40" />
              </div>
              <div className="rounded-xl bg-panel border border-lime-brand/40 p-3.5 space-y-1.5">
                <div className="font-bold text-lime-brand">Kisi-Kisi &amp; Kunci</div>
                <div className="h-2 w-4/5 rounded bg-lime-brand/40" />
                <div className="h-2 w-full rounded bg-slate-700" />
                <div className="h-2 w-3/4 rounded bg-slate-700" />
              </div>
              <div className="rounded-xl bg-panel border border-amber-brand/40 p-3.5 space-y-1.5">
                <div className="font-bold text-amber-brand">CBT Live Siswa</div>
                <div className="text-[11px] font-mono text-white">TOKEN: LNT-26</div>
                <div className="h-2 w-full rounded bg-amber-brand/40 animate-pulse" />
              </div>
            </div>
          </StageCard>
        ),
      },
      {
        id: "materi",
        shortTitle: "Materi & PhET",
        title: "Materi Interaktif, Simulasi PhET & Slide Refleksi",
        description:
          "Ubah satu topik pelajaran menjadi presentasi kelas menarik lengkap dengan simulasi PhET siap pakai, kuis, dan slide refleksi perasaan siswa.",
        points: [
          "Pilih gaya Sederhana atau Lengkap — AI otomatis menyusun slide terstruktur hingga Slide Refleksi penutup.",
          "Tambahkan simulasi PhET (termasuk Tata Surya, Energi, Pecahan, dll.) cukup dari daftar pilihan tanpa wajib mencari link manual.",
          "Saat presentasi, siswa bisa langsung mengikuti cek pemahaman: Perlu Diulang, Cukup Paham, atau Paham Sekali.",
        ],
        tip: "💡 Tips: Jika memakai dropdown simulasi PhET, tidak perlu menempel ulang URL manual di kolom link.",
        tts: "Di Materi Interaktif, satu topik pelajaran bisa langsung berubah jadi slide presentasi yang menarik. Sudah ada simulasi PhET siap pakai dan slide refleksi di akhir, supaya kita bisa langsung tahu apakah siswa sudah paham atau masih perlu diulang.",
        trySection: "materi",
        tryLabel: "Buka Materi Interaktif",
        accent: "border-blue-400/40",
        icon: <Presentation className="w-4 h-4" />,
        stage: (
          <StageCard accent="border-blue-400/40">
            <div className="rounded-xl bg-panel border border-blue-400/40 p-4 space-y-3">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-blue-300">Slide Refleksi · Penutup Kelas</span>
                <span className="text-amber-brand">★ Simulasi PhET Aktif</span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-xs font-semibold">
                <div className="rounded-xl bg-rose-500/15 border border-rose-400/40 text-rose-200 py-2.5">
                  Perlu Diulang
                </div>
                <div className="rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-200 py-2.5">
                  Cukup Paham
                </div>
                <div className="rounded-xl bg-lime-brand/15 border border-lime-brand/40 text-lime-brand py-2.5 animate-pulse">
                  Paham Sekali!
                </div>
              </div>
            </div>
          </StageCard>
        ),
      },
      {
        id: "pjok",
        shortTitle: "Ruang PJOK",
        title: "Ruang Khusus PJOK & Visual 3D",
        description:
          "Dirancang khusus untuk guru olahraga: panduan gerak dasar, peragaan visual 3D, narasi suara, dan rubrik penilaian praktik PJOK.",
        points: [
          "Putar peragaan teknik olahraga 3D langsung di proyektor kelas agar siswa lebih mudah meniru gerakan.",
          "Lengkapi narasi suara otomatis untuk panduan praktik atau pemanasan di lapangan.",
          "Catat penilaian gerak dan sikap siswa dengan rubrik PJOK siap pakai.",
        ],
        tip: "💡 Tips: Buka peragaan 3D dengan layar penuh saat mengajar di dalam kelas atau aula.",
        tts: "Untuk guru olahraga, Ruang PJOK sudah menyediakan panduan gerak dasar, peragaan tiga dimensi yang interaktif, narasi suara, dan rubrik penilaian praktik agar siswa lebih mudah meniru gerakan dengan aman.",
        trySection: "pjok",
        tryLabel: "Buka Ruang PJOK",
        accent: "border-emerald-400/40",
        icon: <Activity className="w-4 h-4" />,
        stage: (
          <StageCard accent="border-emerald-400/40">
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 text-center sm:text-left">
              <div className="w-20 h-20 rounded-2xl bg-emerald-500/15 border border-emerald-400/50 text-emerald-300 grid place-items-center shrink-0 animate-bounce">
                <Activity className="w-9 h-9" />
              </div>
              <div className="space-y-1.5 max-w-sm">
                <div className="text-sm font-extrabold text-white">Peragaan Gerak 3D + Rubrik</div>
                <div className="text-xs text-muted">
                  Tampilkan sudut pandang depan/samping untuk mempermudah siswa memahami teknik dasar olahraga secara aman.
                </div>
              </div>
            </div>
          </StageCard>
        ),
      },
      {
        id: "kepsek",
        shortTitle: "Kepala Sekolah",
        title: "Ruang Kerja Kepala Sekolah & Madrasah",
        description:
          "Tersedia 21 template dokumen resmi AI + 18 tabel Excel siap pakai, lengkap dengan pilihan mode Sekolah (SD) dan Madrasah (MI/MTs/MA).",
        points: [
          "Mode Sekolah memakai EDS, KSP, PKKS, SPMB — mode Madrasah otomatis berganti ke EDM, KOM, PKKM, PMBM.",
          "Dokumen dibuat 1 per 1 agar tabel RKT, RKJM, SK Pembagian Tugas, SOP, dan Laporan tetap lengkap tanpa terpotong.",
          "18 template Excel (Absensi, Database GTK, Piket, Supervisi, Inventaris, BOS/RKAS, UKS) bisa langsung diedit dan diunduh .xlsx.",
        ],
        tip: "💡 Tips: Klik tombol tarik data GTK di SK Pembagian Tugas / Database GTK agar nama & NIP guru terisi otomatis.",
        tts: "Di ruang Kepala Sekolah, tersedia dua puluh satu template dokumen resmi dan delapan belas tabel Excel siap pakai. Tinggal pilih mode Sekolah atau Madrasah ya, nanti seluruh istilahnya otomatis menyesuaikan.",
        trySection: "kepsek",
        tryLabel: "Buka Kepala Sekolah",
        accent: "border-amber-brand/40",
        icon: <Briefcase className="w-4 h-4" />,
        stage: (
          <StageCard accent="border-amber-brand/40">
            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="rounded-xl bg-panel border border-sky-brand/40 p-4">
                <div className="font-display font-extrabold text-2xl text-sky-brand">21</div>
                <div className="text-xs font-semibold text-white mt-1">Dokumen Resmi AI</div>
                <div className="text-[11px] text-muted mt-1">RKT · RKJM · KSP/KOM · SK · SOP</div>
              </div>
              <div className="rounded-xl bg-panel border border-amber-brand/40 p-4">
                <div className="font-display font-extrabold text-2xl text-amber-brand">18</div>
                <div className="text-xs font-semibold text-white mt-1">Tabel Excel Siap Pakai</div>
                <div className="text-[11px] text-muted mt-1">GTK · Supervisi · BOS · Aset · UKS</div>
              </div>
            </div>
          </StageCard>
        ),
      },
      {
        id: "refleksi",
        shortTitle: "Refleksi Mapel",
        title: "Jurnal Refleksi Pembelajaran",
        description:
          "Catat jalannya setiap pertemuan dengan cepat — suasana kelas, tingkat ketercapaian, kendala, serta tindak lanjut pertemuan berikutnya.",
        points: [
          "Gunakan template cepat atau bantuan AI untuk merapikan catatan refleksi harian.",
          "Tersedia rekap otomatis yang siap diunduh ke Word, Excel, cetak PDF, atau simpan ke Drive Sekolah.",
          "Semua riwayat jurnal tersusun rapi sehingga mudah dipakai sebagai bukti supervisi & portofolio guru.",
        ],
        tip: "💡 Tips: Luangkan 2 menit sepulang mengajar agar catatan refleksi selalu lengkap di akhir semester.",
        tts: "Menu Jurnal Refleksi membantu kita mencatat suasana kelas, ketercapaian belajar, dan tindak lanjut setiap pertemuan dengan cepat. Nanti rekapnya langsung siap diunduh ke Word maupun Excel.",
        trySection: "refleksi",
        tryLabel: "Buka Refleksi Mapel",
        accent: "border-rose-400/40",
        icon: <NotebookPen className="w-4 h-4" />,
        stage: (
          <StageCard accent="border-rose-400/40">
            <div className="rounded-xl bg-panel border border-rose-400/40 p-4 space-y-2.5 text-xs">
              <div className="font-bold text-rose-300">Catatan Pertemuan · Otomatis Jadi Rekap</div>
              <div className="grid grid-cols-3 gap-2 text-muted">
                <div className="rounded-lg bg-panel-alt p-2 border border-line">Suasana Kelas</div>
                <div className="rounded-lg bg-panel-alt p-2 border border-line">Ketercapaian</div>
                <div className="rounded-lg bg-panel-alt p-2 border border-line">Tindak Lanjut</div>
              </div>
              <div className="text-[11px] text-lime-brand font-semibold">
                ✓ Siap cetak PDF · Unduh Word/Excel · Simpan ke Drive
              </div>
            </div>
          </StageCard>
        ),
      },
      {
        id: "game",
        shortTitle: "Game Kota 3D",
        title: "Game Edukasi 3D & 10 Mini-Game Kelas",
        description:
          "Hidupkan suasana kelas dengan dunia 3D interaktif dan berbagai lomba edukatif (Roda Putar, Tarik Tambang, Ular Tangga, Balon, Penalti, dll.).",
        points: [
          "Gunakan proyektor atau TV kelas untuk bermain beregu menggunakan soal dari guru sendiri.",
          "Di dalam menu Game juga tersedia tombol Tutorial Animasi 14 Bab khusus cara main tiap mini-game.",
          "Pilih Mode Terang di dalam game bila ruang kelas sangat terang atau terkena pantulan matahari.",
        ],
        tip: "💡 Tips: Siapkan daftar nama siswa per kelas di menu Game agar bisa langsung ditarik ke Roda Putar & Ular Tangga.",
        tts: "Biar suasana kelas makin seru, coba buka Game Edukasi tiga dimensi. Ada sepuluh mini game lomba kelas yang bisa dimainkan bersama siswa, dan di dalamnya juga sudah tersedia tutorial animasi cara bermainnya.",
        trySection: "kota3d",
        tryLabel: "Buka Game 3D",
        accent: "border-violet-400/40",
        icon: <Gamepad2 className="w-4 h-4" />,
        stage: (
          <StageCard accent="border-violet-400/40">
            <div className="flex flex-wrap items-center justify-center gap-2.5 text-xs font-bold">
              {["Roda Putar", "Tarik Tambang", "Ular Tangga", "Panjat Pinang", "Adu Penalti", "Cerdas Cermat"].map(
                (g, i) => (
                  <span
                    key={g}
                    style={{ animationDelay: `${i * 0.15}s` }}
                    className="px-3 py-2 rounded-xl bg-violet-500/15 border border-violet-400/40 text-violet-200 animate-pulse"
                  >
                    {g}
                  </span>
                )
              )}
            </div>
          </StageCard>
        ),
      },
      {
        id: "drive",
        shortTitle: "Drive Sekolah",
        title: "Google Drive Sekolah (1 Akun per Sekolah)",
        description:
          "Prinsip privasi penuh: file setiap sekolah tersimpan di Google Drive sekolahnya sendiri — Admin Sekolah cukup mengatur 1 kali (±3 menit), lalu semua guru tinggal klik Simpan!",
        points: [
          "Admin Sekolah membuka menu Drive & Pengaturan → klik Buat Kode Acak → Salin Kode Apps Script → tempel & Deploy sebagai Web App di script.google.com akun Google Sekolah.",
          "Setel Execute as: Me dan Who has access: Anyone (Siapa saja), lalu tempel URL berakhiran /exec ke Lentera Guru dan klik Simpan & Hubungkan.",
          "Setelah aktif, SEMUA guru (termasuk yang login pakai Username biasa) otomatis menyimpan ke subfolder rapi (Modul Ajar / Kelas ..., Bank Soal, Kepala Sekolah, Jurnal Refleksi) tanpa login Google lagi!",
          "Jika mengalami kesulitan saat pemasangan atau penggunaan, silakan hubungi SuperAdmin untuk bantuan.",
        ],
        tip: "💡 Tips: Klik tombol 'Salin Panduan WA (Admin Sekolah)' di bawah untuk langsung mengirim langkah pemasangan lengkap lewat WhatsApp ke Admin Sekolah. Jika mengalami kesulitan, silakan hubungi SuperAdmin untuk bantuan.",
        tts: "Untuk penyimpanan, setiap sekolah menyimpan arsipnya di Google Drive sekolahnya sendiri. Admin sekolah cukup memasang penghubung satu kali sekitar tiga menit di Google Apps Script. Setelah aktif, semua guru otomatis menyimpan ke subfolder rapi tanpa perlu login Google lagi. Jika mengalami kesulitan, silakan hubungi superadmin untuk bantuan.",
        trySection: "drive",
        tryLabel: "Buka Drive & Pengaturan",
        accent: "border-cyan-400/40",
        icon: <HardDrive className="w-4 h-4" />,
        extraAction: "copy_wa_drive",
        stage: (
          <StageCard accent="border-cyan-400/40">
            <div className="space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-center gap-2 font-bold">
                <span className="px-3 py-1.5 rounded-lg bg-panel border border-sky-brand/40 text-sky-brand">
                  1. Buat Kode Acak
                </span>
                <span className="text-muted">→</span>
                <span className="px-3 py-1.5 rounded-lg bg-panel border border-amber-brand/40 text-amber-brand">
                  2. Deploy Web App
                </span>
                <span className="text-muted">→</span>
                <span className="px-3 py-1.5 rounded-lg bg-panel border border-lime-brand/40 text-lime-brand">
                  3. Tempel URL /exec
                </span>
              </div>
              <div className="rounded-xl bg-panel border border-cyan-400/35 p-3 font-mono text-[11px] space-y-1 text-left">
                <div className="text-white font-bold">📁 Lentera Guru - SDN Sukomoro 02</div>
                <div className="pl-4 text-lime-brand">├── 📂 Modul Ajar / Kelas 4</div>
                <div className="pl-4 text-sky-brand">├── 📂 Bank Soal / Kelas 5</div>
                <div className="pl-4 text-amber-brand">├── 📂 Kepala Sekolah / Perencanaan</div>
                <div className="pl-4 text-rose-300">└── 📂 Jurnal Refleksi / Kelas 4</div>
              </div>
            </div>
          </StageCard>
        ),
      },
      ...(isAdmin
        ? [
            {
              id: "admin",
              shortTitle: "Panel Admin",
              title: "Kelola Akun Guru & Akses Sekolah",
              description:
                "Menu khusus Admin Sekolah untuk membuat dan mengelola akun guru maupun kepala sekolah, serta memastikan kesiapan kunci AI sekolah.",
              points: [
                "Buat akun guru baru dengan username & password tanpa mewajibkan guru memiliki email Google.",
                "Atur peran akun (Guru atau Kepala Sekolah) agar setiap pengguna langsung terhubung ke sekolah yang sesuai.",
                "Periksa indikator Kunci AI Khusus agar setiap sekolah tetap lancar memakai generator AI.",
              ],
              tip: "💡 Tips: Jika sekolah ingin menonaktifkan akses seorang guru, cukup ubah atau hapus akunnya dari Panel Admin.",
              tts: "Di Panel Admin, Bapak Ibu bisa membuat dan mengelola akun username guru serta kepala sekolah, mengatur peran akses, dan mengecek kesiapan kunci AI sekolah.",
              trySection: "admin",
              tryLabel: "Buka Panel Admin",
              adminOnly: true,
              accent: "border-amber-brand/40",
              icon: <ShieldCheck className="w-4 h-4" />,
              stage: (
                <StageCard accent="border-amber-brand/40">
                  <div className="grid grid-cols-2 gap-3 text-center text-xs">
                    <div className="rounded-xl bg-amber-500/10 border border-amber-400/50 p-4">
                      <div className="text-amber-300 font-extrabold text-base">+ AKUN GURU</div>
                      <div className="text-muted mt-1">Username &amp; password instan</div>
                    </div>
                    <div className="rounded-xl bg-sky-500/10 border border-sky-400/50 p-4">
                      <div className="text-sky-300 font-extrabold text-base">ATUR PERAN</div>
                      <div className="text-muted mt-1">Guru · Kepala Sekolah</div>
                    </div>
                  </div>
                </StageCard>
              ),
            } as TutorialChapter,
          ]
        : []),
      {
        id: "export",
        shortTitle: "Cetak & Penutup",
        title: "Cetak PDF, Unduh Word/Excel & Selamat Berkarya!",
        description:
          "Semua dokumen siap diedit langsung, dicetak rapi ukuran A4 atau F4, diunduh ke Microsoft Word (.doc), Excel (.xls/.xlsx), maupun disimpan sebagai PDF dan diarsipkan otomatis ke Google Drive Sekolah.",
        points: [
          "Pilih orientasi Portrait (tegak) untuk surat & naskah, atau Landscape (mendatar) untuk tabel lebar seperti RKT, ATP, dan Prosem.",
          "Gunakan tombol Simpan sebagai PDF pada jendela cetak browser untuk arsip digital siap cetak dan siap kirim.",
          "Buka kembali menu Panduan & Tutorial kapan saja dari bar atas Dashboard atau sidebar, dan hubungi SuperAdmin bila ada kendala teknis.",
          "Langkah pertama yang disarankan: lengkapi Identitas Sekolah, lalu coba buat 1 perangkat ajar atau bank soal pertama Anda.",
        ],
        tip: "✨ Terima kasih telah menggunakan Lentera Guru! Biarlah administrasi terasa jauh lebih ringan, sehingga lebih banyak waktu dan energi terbaik dapat Bapak/Ibu curahkan untuk membimbing serta menginspirasi setiap peserta didik.",
        tts: "Alhamdulillah, selesai sudah seluruh panduan Lentera Guru. Mulai dari pengaturan identitas, pembuatan perangkat ajar, bank soal, jurnal refleksi, game interaktif, hingga cetak rapi ukuran A4 atau F4 serta unduh ke Word, Excel, dan PDF, semuanya siap membantu Bapak dan Ibu setiap hari. Jika suatu saat memerlukan bantuan, silakan buka kembali panduan ini atau hubungi superadmin. Terima kasih atas dedikasi Bapak dan Ibu dalam mendidik. Selamat mengajar, tetap semangat, dan semoga setiap langkah kebaikan di kelas selalu dimudahkan serta penuh keberkahan. Salam hangat dari Lentera Guru!",
        trySection: "identitas",
        tryLabel: "Mulai dari Identitas",
        accent: "border-lime-brand/40",
        icon: <FileDown className="w-4 h-4" />,
        stage: (
          <StageCard accent="border-lime-brand/40">
            <div className="text-center space-y-3.5 py-1">
              <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-bold">
                <span className="px-3 py-1 rounded-full bg-lime-brand/15 border border-lime-brand/45 text-lime-brand">
                  A4 / F4 &amp; PDF
                </span>
                <span className="px-3 py-1 rounded-full bg-sky-brand/15 border border-sky-brand/45 text-sky-brand">
                  Word (.doc)
                </span>
                <span className="px-3 py-1 rounded-full bg-amber-brand/15 border border-amber-brand/45 text-amber-brand">
                  Excel (.xls/.xlsx)
                </span>
                <span className="px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/45 text-cyan-200">
                  Drive Sekolah
                </span>
              </div>
              <div className="space-y-1.5">
                <div className="text-xl sm:text-2xl font-display font-extrabold text-white">
                  Selamat Mengajar &amp; Menginspirasi!
                </div>
                <p className="text-xs sm:text-sm text-ink/85 max-w-lg mx-auto leading-relaxed">
                  Administrasi selesai lebih cepat agar Bapak/Ibu punya lebih banyak ruang untuk mendampingi, menyapa, dan menyalakan semangat belajar siswa.
                </p>
              </div>
              <div className="pt-2 border-t border-white/10 text-[11px] text-muted">
                Lentera Guru · <strong className="text-amber-200">Layanan Edukasi, Terpadu, &amp; Refleksi Ajar</strong>
              </div>
            </div>
          </StageCard>
        ),
      },
    ];
    return all;
  }, [isAdmin]);

  const [idx, setIdx] = useState(0);
  const [voiceOn, setVoiceOn] = useState(false);
  const [voiceLoading, setVoiceLoading] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [avatarVisible, setAvatarVisible] = useState(true);
  const [autoPlay, setAutoPlay] = useState(false);
  const [cachedTick, setCachedTick] = useState(0);

  const autoTimerRef = useRef<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const speechSessionRef = useRef(0);
  const mountedRef = useRef(true);
  const autoPlayRef = useRef(autoPlay);
  const voiceOnRef = useRef(voiceOn);
  const prefetchRunRef = useRef(0);

  useEffect(() => {
    autoPlayRef.current = autoPlay;
  }, [autoPlay]);

  useEffect(() => {
    voiceOnRef.current = voiceOn;
  }, [voiceOn]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      prefetchRunRef.current += 1;
    };
  }, []);

  const safeIdx = Math.min(idx, Math.max(0, chapters.length - 1));
  const chapter = chapters[safeIdx];

  const clearAutoTimer = useCallback(() => {
    if (autoTimerRef.current !== null) {
      window.clearTimeout(autoTimerRef.current);
      autoTimerRef.current = null;
    }
  }, []);

  const scheduleNextChapter = useCallback(
    (delayMs: number) => {
      clearAutoTimer();
      if (!autoPlayRef.current) return;
      autoTimerRef.current = window.setTimeout(() => {
        if (!mountedRef.current || !autoPlayRef.current) return;
        setIdx((prev) => (prev + 1 < chapters.length ? prev + 1 : 0));
      }, delayMs);
    },
    [chapters.length, clearAutoTimer]
  );

  const stopSpeech = useCallback(() => {
    speechSessionRef.current += 1;
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.onplay = null;
      audioRef.current.pause();
      audioRef.current = null;
    }
    try {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // Ignore speech errors
    }
    if (mountedRef.current) {
      setVoiceLoading(false);
      setIsSpeaking(false);
    }
  }, []);

  const speakWithFemaleFallback = useCallback(
    (text: string, sessionId: number) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        if (autoPlayRef.current && mountedRef.current && speechSessionRef.current === sessionId) {
          scheduleNextChapter(AUTO_ADVANCE_MS);
        }
        return;
      }
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = "id-ID";
        utter.rate = 0.94;
        utter.pitch = 1.06;
        const chosen = pickFemaleIndonesianFallbackVoice();
        if (chosen) utter.voice = chosen;
        utter.onstart = () => {
          if (mountedRef.current && speechSessionRef.current === sessionId) {
            setIsSpeaking(true);
          }
        };
        utter.onend = () => {
          if (mountedRef.current && speechSessionRef.current === sessionId) {
            setIsSpeaking(false);
            if (autoPlayRef.current) {
              scheduleNextChapter(AUTO_ADVANCE_AFTER_AUDIO_MS);
            }
          }
        };
        utter.onerror = () => {
          if (mountedRef.current && speechSessionRef.current === sessionId) {
            setIsSpeaking(false);
            if (autoPlayRef.current) {
              scheduleNextChapter(AUTO_ADVANCE_MS);
            }
          }
        };
        setIsSpeaking(true);
        window.speechSynthesis.speak(utter);
      } catch {
        if (autoPlayRef.current && mountedRef.current && speechSessionRef.current === sessionId) {
          scheduleNextChapter(AUTO_ADVANCE_MS);
        }
      }
    },
    [scheduleNextChapter]
  );

  const playBlobUrl = useCallback(
    (blobUrl: string, sessionId: number) => {
      if (!mountedRef.current || speechSessionRef.current !== sessionId) return;
      const audio = new Audio(blobUrl);
      audioRef.current = audio;

      audio.onplay = () => {
        if (mountedRef.current && speechSessionRef.current === sessionId) {
          setVoiceLoading(false);
          setIsSpeaking(true);
        }
      };
      audio.onended = () => {
        if (mountedRef.current && speechSessionRef.current === sessionId) {
          audioRef.current = null;
          setVoiceLoading(false);
          setIsSpeaking(false);
          if (autoPlayRef.current) {
            scheduleNextChapter(AUTO_ADVANCE_AFTER_AUDIO_MS);
          }
        }
      };
      audio.onerror = () => {
        if (mountedRef.current && speechSessionRef.current === sessionId) {
          audioRef.current = null;
          setVoiceLoading(false);
          setIsSpeaking(false);
          if (autoPlayRef.current) {
            scheduleNextChapter(AUTO_ADVANCE_MS);
          }
        }
      };

      audio.play().catch(() => {
        if (mountedRef.current && speechSessionRef.current === sessionId) {
          audioRef.current = null;
          setVoiceLoading(false);
          setIsSpeaking(false);
        }
      });
    },
    [scheduleNextChapter]
  );

  const startBackgroundPrefetch = useCallback(
    async (startIdx: number, runId: number) => {
      // Wait briefly so the active chapter always gets first priority
      await waitMs(1200);
      const total = chapters.length;
      for (let offset = 1; offset < total; offset += 1) {
        if (!mountedRef.current || !voiceOnRef.current || prefetchRunRef.current !== runId) return;
        const target = chapters[(startIdx + offset) % total];
        const key = tutorialCacheKey(target.id, target.tts);
        if (tutorialAudioBlobCache.has(key)) continue;

        try {
          await fetchTutorialAudioClip(target.id, target.tts, getAuthToken, {
            isPrefetch: true,
          });
          if (!mountedRef.current || prefetchRunRef.current !== runId) return;
          setCachedTick((t) => t + 1);
          await waitMs(1500);
        } catch (err) {
          if (!mountedRef.current || prefetchRunRef.current !== runId) return;
          if (err instanceof TutorialTtsError && err.code === "NO_GEMINI_KEY") {
            return;
          }
          // Back off gently on rate-limit/transient issues without spamming the API
          await waitMs(err instanceof TutorialTtsError && err.status === 429 ? 12000 : 5000);
        }
      }
    },
    [chapters, getAuthToken]
  );

  const speakText = useCallback(
    async (chapterIndex: number, chapterId: string, text: string) => {
      if (!voiceOnRef.current) return;
      stopSpeech();
      clearAutoTimer();
      const sessionId = speechSessionRef.current;
      const key = tutorialCacheKey(chapterId, text);
      const cachedUrl = tutorialAudioBlobCache.get(key);
      if (cachedUrl) {
        playBlobUrl(cachedUrl, sessionId);
        const runId = ++prefetchRunRef.current;
        void startBackgroundPrefetch(chapterIndex, runId);
        return;
      }

      setVoiceLoading(true);
      try {
        const blobUrl = await fetchTutorialAudioClip(chapterId, text, getAuthToken, {
          isPrefetch: false,
        });
        if (!mountedRef.current || speechSessionRef.current !== sessionId) return;
        setCachedTick((t) => t + 1);
        playBlobUrl(blobUrl, sessionId);

        const runId = ++prefetchRunRef.current;
        void startBackgroundPrefetch(chapterIndex, runId);
      } catch (err) {
        if (!mountedRef.current || speechSessionRef.current !== sessionId) return;
        setVoiceLoading(false);

        if (err instanceof TutorialTtsError && err.code === "NO_GEMINI_KEY") {
          speakWithFemaleFallback(text, sessionId);
          return;
        }

        const isRateLimit = err instanceof TutorialTtsError && err.status === 429;
        onNotify(
          isRateLimit
            ? "Suara Bu Guru sedang antre sebentar (batas kuota menit). Tunggu beberapa detik lalu ulangi bab ini agar suaranya tetap sama."
            : "Suara AI Bu Guru gagal dimuat sementara. Klik ulang bab ini beberapa detik lagi agar suaranya tetap sama.",
          "info"
        );
        if (autoPlayRef.current) {
          scheduleNextChapter(AUTO_ADVANCE_MS);
        }
      }
    },
    [
      clearAutoTimer,
      getAuthToken,
      onNotify,
      playBlobUrl,
      scheduleNextChapter,
      speakWithFemaleFallback,
      startBackgroundPrefetch,
      stopSpeech,
    ]
  );

  // Sync starting chapter when opened
  useEffect(() => {
    if (!open) {
      stopSpeech();
      clearAutoTimer();
      setAutoPlay(false);
      return;
    }
    if (initialChapterId) {
      const found = chapters.findIndex((c) => c.id === initialChapterId);
      setIdx(found >= 0 ? found : 0);
    } else {
      setIdx(0);
    }
  }, [open, initialChapterId, chapters, stopSpeech, clearAutoTimer]);

  // Voice narration when chapter changes while voice is enabled
  useEffect(() => {
    if (!open) return;
    if (voiceOn) {
      void speakText(safeIdx, chapter.id, chapter.tts);
    } else {
      prefetchRunRef.current += 1;
      stopSpeech();
    }
  }, [open, safeIdx, voiceOn, chapter.id, chapter.tts, speakText, stopSpeech]);

  // Auto-advance timer when voice narration is OFF (when voice is ON, audio.onended advances)
  useEffect(() => {
    clearAutoTimer();
    if (!open || !autoPlay || voiceOn) return;
    autoTimerRef.current = window.setTimeout(() => {
      setIdx((prev) => (prev + 1 < chapters.length ? prev + 1 : 0));
    }, AUTO_ADVANCE_MS);
    return clearAutoTimer;
  }, [open, autoPlay, voiceOn, safeIdx, chapters.length, clearAutoTimer]);

  // Keyboard shortcuts
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowRight") {
        setIdx((p) => (p + 1 < chapters.length ? p + 1 : p));
      } else if (e.key === "ArrowLeft") {
        setIdx((p) => (p > 0 ? p - 1 : p));
      } else if (e.key === " " && (e.target as HTMLElement)?.tagName !== "BUTTON") {
        e.preventDefault();
        setAutoPlay((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, chapters.length, onClose]);

  const handleCopyWaGuide = async () => {
    const ok = await copyTextSafe(ADMIN_DRIVE_WA_GUIDE);
    onNotify(
      ok
        ? "Panduan WhatsApp untuk Admin Sekolah disalin! Tinggal tempel & kirim ke grup/WA Admin."
        : "Gagal menyalin panduan. Coba ulangi.",
      ok ? "success" : "error"
    );
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Panduan dan Tutorial Lentera Guru"
      className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md p-2.5 sm:p-5 flex items-center justify-center"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-6xl max-h-[94vh] bg-[#0c1424] border border-line rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-line flex flex-wrap items-center justify-between gap-2 bg-[#0a111f]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-lime-brand/15 border border-lime-brand/40 text-lime-brand grid place-items-center shrink-0">
              <BookOpen className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-extrabold text-sm sm:text-base text-white truncate">
                Panduan &amp; Tutorial Interaktif — Lentera Guru ({chapters.length} Bab)
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => {
                setVoiceOn((prev) => {
                  const next = !prev;
                  if (next) setAvatarVisible(true);
                  return next;
                });
              }}
              title="Putar narasi suara & tampilkan karakter 3D Bu Guru"
              className={`h-8 px-3 rounded-full border text-xs font-semibold inline-flex items-center gap-1.5 transition whitespace-nowrap cursor-pointer ${
                voiceOn
                  ? "bg-sky-brand/20 border-sky-brand/60 text-sky-brand"
                  : "bg-panel-alt border-line text-muted hover:text-ink"
              }`}
            >
              {voiceOn ? (
                voiceLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5" />
                )
              ) : (
                <VolumeX className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">
                {voiceOn ? (voiceLoading ? "Memuat Suara..." : "Bu Guru Aktif") : "Putar Suara Bu Guru"}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setAutoPlay((a) => !a)}
              className={`h-8 px-3 rounded-full border text-xs font-semibold inline-flex items-center gap-1.5 transition whitespace-nowrap ${
                autoPlay
                  ? "bg-lime-brand/20 border-lime-brand/60 text-lime-brand"
                  : "bg-panel-alt border-line text-muted hover:text-ink"
              }`}
            >
              {autoPlay ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{autoPlay ? "Jeda" : "Putar Otomatis"}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup tutorial"
              className="w-8 h-8 rounded-full bg-panel-alt border border-line hover:border-danger/60 hover:text-danger text-muted grid place-items-center transition shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Step Progress Bars */}
        <div className="px-4 sm:px-6 pt-3 pb-1 flex gap-1 bg-[#0a111f]">
          {chapters.map((c, i) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setIdx(i)}
              aria-label={`Buka Bab ${i + 1}: ${c.shortTitle}`}
              className="h-1.5 flex-1 rounded-full bg-panel-alt overflow-hidden cursor-pointer"
            >
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  i < safeIdx
                    ? "w-full bg-lime-brand"
                    : i === safeIdx
                      ? "w-full bg-sky-brand animate-pulse"
                      : "w-0"
                }`}
              />
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[240px_1fr] overflow-hidden">
          {/* TOC Sidebar */}
          <aside className="hidden lg:flex flex-col border-r border-line bg-[#0a111f]/70 p-3 overflow-y-auto">
            <div className="px-2 pb-2 text-[11px] font-bold uppercase tracking-wider text-muted/80">
              Daftar Isi ({chapters.length} Bab)
            </div>
            <div className="space-y-1">
              {chapters.map((c, i) => {
                const active = i === safeIdx;
                const audioReady =
                  cachedTick >= 0 &&
                  voiceOn &&
                  tutorialAudioBlobCache.has(tutorialCacheKey(c.id, c.tts));
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setIdx(i)}
                    className={`w-full px-3 py-2 rounded-xl text-left text-xs font-semibold flex items-center gap-2.5 border transition ${
                      active
                        ? "bg-sky-brand/15 border-sky-brand/45 text-white"
                        : "bg-transparent border-transparent text-muted hover:bg-panel-alt/60 hover:text-ink"
                    }`}
                  >
                    <span
                      className={`w-5 h-5 rounded-md text-[10px] font-bold grid place-items-center shrink-0 ${
                        active ? "bg-sky-brand text-[#061826]" : "bg-panel-alt text-muted"
                      }`}
                    >
                      {i + 1}
                    </span>
                    <span className="truncate flex-1">{c.shortTitle}</span>
                    {audioReady && (
                      <span
                        title="Suara Bu Guru siap diputar instan"
                        className="w-1.5 h-1.5 rounded-full bg-lime-brand/80 shrink-0"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Active Chapter */}
          <div className="flex flex-col overflow-y-auto p-4 sm:p-6 space-y-4">
            {/* Mobile chapter selector */}
            <div className="lg:hidden">
              <select
                value={safeIdx}
                onChange={(e) => setIdx(Number(e.target.value))}
                className="w-full h-10 px-3 rounded-xl bg-panel-alt border border-line text-xs font-semibold text-white"
              >
                {chapters.map((c, i) => (
                  <option key={c.id} value={i}>
                    Bab {i + 1}: {c.shortTitle}
                  </option>
                ))}
              </select>
            </div>

            {chapter.stage}

            <div className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1 flex-1 min-w-[220px]">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-sky-brand">
                    {chapter.icon}
                    <span>
                      Bab {safeIdx + 1} dari {chapters.length}
                    </span>
                  </div>
                  <h3 className="font-display font-extrabold text-xl sm:text-2xl text-white">
                    {chapter.title}
                  </h3>
                  <p className="text-sm text-muted leading-relaxed">{chapter.description}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {chapter.extraAction === "copy_wa_drive" && (
                    <button
                      type="button"
                      onClick={() => void handleCopyWaGuide()}
                      className="h-9 px-3.5 rounded-full bg-emerald-500/15 border border-emerald-400/50 hover:bg-emerald-500/25 text-emerald-300 text-xs font-bold inline-flex items-center gap-1.5 transition whitespace-nowrap"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      Salin Panduan WA
                    </button>
                  )}
                  {chapter.trySection && (
                    <button
                      type="button"
                      onClick={() => {
                        const target = chapter.trySection!;
                        onClose();
                        onNavigate(target);
                      }}
                      className="h-9 px-4 rounded-full bg-lime-brand text-obsidian text-xs font-bold inline-flex items-center gap-1.5 shadow-[0_3px_0_#6d9a12] hover:brightness-105 transition whitespace-nowrap"
                    >
                      {chapter.tryLabel || "Coba Langsung"}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <ul className="space-y-2 text-sm text-ink/90">
                {chapter.points.map((pt, i) => (
                  <li key={i} className="flex items-start gap-2.5 leading-relaxed">
                    <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-lime-brand shrink-0" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>

              <div className="rounded-xl bg-amber-brand/10 border border-amber-brand/35 px-4 py-3 text-xs sm:text-sm text-amber-100 leading-relaxed">
                {chapter.tip}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3 border-t border-line bg-[#0a111f] flex flex-wrap items-center justify-between gap-2">
          <div className="text-[11px] text-muted hidden sm:block">
            Tips: Klik bab di kiri, tekan <strong className="text-ink">← / →</strong> untuk pindah,{" "}
            <strong className="text-ink">Spasi</strong> putar/jeda, atau{" "}
            <strong className="text-ink">Esc</strong> tutup.
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              type="button"
              disabled={safeIdx === 0}
              onClick={() => setIdx((p) => Math.max(0, p - 1))}
              className="h-9 px-4 rounded-full bg-panel-alt border border-line hover:border-sky-brand text-xs font-semibold text-ink inline-flex items-center gap-1.5 disabled:opacity-40 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Sebelumnya
            </button>
            {safeIdx < chapters.length - 1 ? (
              <button
                type="button"
                onClick={() => setIdx((p) => Math.min(chapters.length - 1, p + 1))}
                className="h-9 px-5 rounded-full bg-sky-brand text-[#061826] text-xs font-bold inline-flex items-center gap-1.5 hover:brightness-105 transition"
              >
                Berikutnya
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="h-9 px-5 rounded-full bg-lime-brand text-obsidian text-xs font-bold inline-flex items-center gap-1.5 shadow-[0_3px_0_#6d9a12] hover:brightness-105 transition"
              >
                Selesai
              </button>
            )}
          </div>
        </div>
        {/* Floating 3D Bu Guru Character (appears automatically when voice narration is active) */}
        {voiceOn && avatarVisible && (
          <div className="pointer-events-none fixed sm:absolute right-3 sm:right-5 bottom-[64px] sm:bottom-[58px] z-30 flex flex-col items-end animate-rise">
            <div className="relative w-[138px] h-[184px] sm:w-[196px] sm:h-[260px]">
              <ChromaKeyVideoAvatar
                style="bu_guru"
                playing={isSpeaking}
                videoUrlOverride={TUTORIAL_BU_GURU_VIDEO_URL}
                posterTimeOverride={0}
              />
              <button
                type="button"
                onClick={() => setAvatarVisible(false)}
                title="Sembunyikan karakter Bu Guru (suara tetap aktif)"
                aria-label="Sembunyikan karakter Bu Guru"
                className="pointer-events-auto absolute top-2 right-1 w-6 h-6 rounded-full bg-[#0a111f]/85 border border-white/20 text-white/80 hover:text-white hover:border-sky-brand grid place-items-center backdrop-blur-sm transition cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
            <div className="pointer-events-auto -mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0a111f]/90 border border-sky-brand/45 shadow-lg text-[10px] sm:text-[11px] font-bold text-sky-200 backdrop-blur-md">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isSpeaking ? "bg-lime-brand animate-pulse" : "bg-sky-brand/70"
                }`}
              />
              <span>{voiceLoading ? "Menyiapkan..." : isSpeaking ? "Bu Guru Menjelaskan" : "Bu Guru Siap"}</span>
            </div>
          </div>
        )}

        {voiceOn && !avatarVisible && (
          <button
            type="button"
            onClick={() => setAvatarVisible(true)}
            className="absolute right-4 bottom-[62px] z-30 h-8 px-3 rounded-full bg-sky-brand/20 hover:bg-sky-brand/30 border border-sky-brand/55 text-[11px] font-bold text-sky-200 inline-flex items-center gap-1.5 backdrop-blur-md shadow-lg transition cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>Tampilkan Bu Guru</span>
          </button>
        )}
      </div>
    </div>
  );
};
