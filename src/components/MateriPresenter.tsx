import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  HelpCircle,
  Layers,
  LayoutGrid,
  Lightbulb,
  Pause,
  Play,
  Sparkles,
  Square,
  Target,
  Volume2,
  VolumeX,
  X,
  XCircle,
} from "lucide-react";
import { MateriPackage, MateriSlideKind } from "../types";
import {
  detectRecommendedLab,
  getCuratedLabMeta,
  getSlideKindLabel,
  getSlideVideoEmbedUrl,
  getSlideVideoWatchUrl,
  sanitizeSlideImageUrl,
} from "../utils/materi";
import { isAllowedSimEmbedUrl } from "../utils/phetCatalog";
import { svgToSafeDataUrl } from "../utils/svgSanitize";
import { AvatarPose, TeacherAvatar } from "./TeacherAvatar";
import { AnimatedFlowDiagram } from "./labs/AnimatedFlowDiagram";
import { BangunRuang3DLab } from "./labs/BangunRuang3DLab";
import { EkosistemAirLab } from "./labs/EkosistemAirLab";
import { GerakDasarPjokLab } from "./labs/GerakDasarPjokLab";
import { KalimatSpokLab } from "./labs/KalimatSpokLab";
import { KebugaranKesehatanPjokLab } from "./labs/KebugaranKesehatanPjokLab";
import { PancasilaLab } from "./labs/PancasilaLab";
import { PecahanVisualLab } from "./labs/PecahanVisualLab";
import { PencakSilat3DLab } from "./labs/PencakSilat3DLab";
import { PermainanOlahragaPjokLab } from "./labs/PermainanOlahragaPjokLab";
import { RantaiMakananLab } from "./labs/RantaiMakananLab";
import { SiklusAirLab } from "./labs/SiklusAirLab";
import { TataSurya3DLab } from "./labs/TataSurya3DLab";
import { UrutanWuduLab } from "./labs/UrutanWuduLab";

interface MateriPresenterProps {
  pkg: MateriPackage;
  onExit: () => void;
}

const SPEEDS = [0.78, 0.86, 0.95, 1.05];

interface SlideTheme {
  bg: string;
  bar: string;
  labelClass: string;
  badgeBg: string;
  iconBg: string;
  accentText: string;
  Icon: React.ComponentType<{ className?: string }>;
}

const SLIDE_THEMES: Record<MateriSlideKind, SlideTheme> = {
  cover: {
    bg: "from-[#eff6ff] via-[#f8fafc] to-[#ecfeff]",
    bar: "bg-amber-400",
    labelClass: "text-amber-200",
    badgeBg: "bg-[#0b5ed7] text-white",
    iconBg: "bg-white/15 text-amber-300",
    accentText: "text-amber-300",
    Icon: Sparkles,
  },
  tujuan: {
    bg: "from-[#ecfdf5] via-[#ffffff] to-[#f0fdf4]",
    bar: "bg-emerald-500",
    labelClass: "text-emerald-800",
    badgeBg: "bg-emerald-600 text-white",
    iconBg: "bg-emerald-100 text-emerald-700",
    accentText: "text-emerald-700",
    Icon: Target,
  },
  materi: {
    bg: "from-[#eff6ff] via-[#ffffff] to-[#eef2ff]",
    bar: "bg-[#0b5ed7]",
    labelClass: "text-blue-900",
    badgeBg: "bg-[#0b5ed7] text-white",
    iconBg: "bg-blue-100 text-blue-700",
    accentText: "text-blue-700",
    Icon: BookOpen,
  },
  contoh: {
    bg: "from-[#fffbeb] via-[#ffffff] to-[#fff7ed]",
    bar: "bg-amber-500",
    labelClass: "text-amber-900",
    badgeBg: "bg-amber-600 text-white",
    iconBg: "bg-amber-100 text-amber-700",
    accentText: "text-amber-700",
    Icon: Lightbulb,
  },
  visual: {
    bg: "from-[#f0f9ff] via-[#ffffff] to-[#ecfeff]",
    bar: "bg-sky-500",
    labelClass: "text-sky-900",
    badgeBg: "bg-sky-600 text-white",
    iconBg: "bg-sky-100 text-sky-700",
    accentText: "text-sky-700",
    Icon: Layers,
  },
  rangkuman: {
    bg: "from-[#f0fdfa] via-[#ffffff] to-[#ecfdf5]",
    bar: "bg-teal-500",
    labelClass: "text-teal-900",
    badgeBg: "bg-teal-600 text-white",
    iconBg: "bg-teal-100 text-teal-700",
    accentText: "text-teal-700",
    Icon: CheckSquare,
  },
  kuis: {
    bg: "from-[#eef2ff] via-[#ffffff] to-[#fff1f2]",
    bar: "bg-indigo-500",
    labelClass: "text-indigo-900",
    badgeBg: "bg-indigo-600 text-white",
    iconBg: "bg-indigo-100 text-indigo-700",
    accentText: "text-indigo-700",
    Icon: HelpCircle,
  },
};

function pickIndonesianVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  return (
    voices.find((v) => v.lang.toLowerCase() === "id-id") ||
    voices.find((v) => v.lang.toLowerCase().startsWith("id")) ||
    null
  );
}

export const MateriPresenter: React.FC<MateriPresenterProps> = ({ pkg, onExit }) => {
  const [slideIdx, setSlideIdx] = useState(0);
  const [showGuru, setShowGuru] = useState(true);
  const [showSlideNav, setShowSlideNav] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [speechRate, setSpeechRate] = useState(0.86);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [speechSupported] = useState(
    () => typeof window !== "undefined" && "speechSynthesis" in window
  );

  // Per-slide interactive states
  const [revealedSlides, setRevealedSlides] = useState<Record<string, boolean>>({});
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});

  const mountedRef = useRef(true);
  const speechQueueRef = useRef<string[]>([]);
  const speechPauseTimerRef = useRef<number | null>(null);
  const speechSessionRef = useRef(0);
  const slide = pkg.slides[slideIdx];
  const total = pkg.slides.length;

  const stopSpeech = useCallback(() => {
    speechSessionRef.current += 1;
    speechQueueRef.current = [];
    if (speechPauseTimerRef.current !== null) {
      window.clearTimeout(speechPauseTimerRef.current);
      speechPauseTimerRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    if (mountedRef.current) {
      setIsSpeaking(false);
      setIsPaused(false);
    }
  }, []);

  const speakText = useCallback(
    (text: string) => {
      if (!speechSupported || !text.trim()) return;
      stopSpeech();
      const sessionId = speechSessionRef.current;
      const sentences = text
        .replace(/\s+/g, " ")
        .trim()
        .split(/(?<=[.!?])\s+/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (sentences.length === 0) return;

      speechQueueRef.current = sentences;
      const idVoice = pickIndonesianVoice();

      const speakNext = () => {
        if (!mountedRef.current || speechSessionRef.current !== sessionId) return;
        const nextSentence = speechQueueRef.current.shift();
        if (!nextSentence) {
          setIsSpeaking(false);
          setIsPaused(false);
          return;
        }
        const utter = new SpeechSynthesisUtterance(nextSentence);
        utter.lang = "id-ID";
        utter.rate = speechRate;
        utter.pitch = 1.02;
        if (idVoice) utter.voice = idVoice;
        utter.onstart = () => {
          if (mountedRef.current && speechSessionRef.current === sessionId) {
            setIsSpeaking(true);
            setIsPaused(false);
          }
        };
        utter.onend = () => {
          if (!mountedRef.current || speechSessionRef.current !== sessionId) return;
          if (speechQueueRef.current.length === 0) {
            setIsSpeaking(false);
            setIsPaused(false);
            return;
          }
          // Natural calm teacher breath pause between sentences
          speechPauseTimerRef.current = window.setTimeout(speakNext, 450);
        };
        utter.onerror = () => {
          if (mountedRef.current && speechSessionRef.current === sessionId) {
            setIsSpeaking(false);
            setIsPaused(false);
          }
        };
        window.speechSynthesis.speak(utter);
      };

      setIsSpeaking(true);
      setIsPaused(false);
      speakNext();
    },
    [speechRate, speechSupported, stopSpeech]
  );

  const togglePauseSpeech = () => {
    if (!speechSupported) return;
    if (isSpeaking && !isPaused) {
      window.speechSynthesis.pause();
      setIsPaused(true);
    } else if (isPaused) {
      window.speechSynthesis.resume();
      setIsPaused(false);
    } else if (slide) {
      speakText(slide.narration);
    }
  };

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      speechSessionRef.current += 1;
      if (speechPauseTimerRef.current !== null) {
        window.clearTimeout(speechPauseTimerRef.current);
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    stopSpeech();
    if (autoSpeak && slide?.narration) {
      const timer = window.setTimeout(() => {
        speakText(slide.narration);
      }, 280);
      return () => window.clearTimeout(timer);
    }
  }, [slideIdx, autoSpeak, slide?.narration, speakText, stopSpeech]);

  const goPrev = useCallback(() => {
    setSlideIdx((i) => Math.max(0, i - 1));
  }, []);

  const goNext = useCallback(() => {
    setSlideIdx((i) => Math.min(total - 1, i + 1));
  }, [total]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === "PageDown") {
        goNext();
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        goPrev();
      } else if (e.key === "Escape") {
        stopSpeech();
        onExit();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goNext, goPrev, onExit, stopSpeech]);

  if (!slide) return null;

  const isRevealed = Boolean(revealedSlides[slide.id]);
  const pickedQuizIdx = quizAnswers[slide.id];
  const quizAnswered = pickedQuizIdx !== undefined && Boolean(slide.quiz);
  const quizCorrect =
    quizAnswered && slide.quiz ? pickedQuizIdx === slide.quiz.answerIndex : false;

  const imageUrl = sanitizeSlideImageUrl(slide.imageUrl);
  const animatedSvgUrl = svgToSafeDataUrl(slide.animatedSvg);
  const simEmbedUrl = isAllowedSimEmbedUrl(slide.simUrl);
  const videoEmbed = getSlideVideoEmbedUrl(slide);
  const videoWatchUrl = getSlideVideoWatchUrl(slide);
  const hasAnyDeckLab = pkg.slides.some((s) => s.labId && s.labId !== "none");
  const fallbackLabId =
    !hasAnyDeckLab && slide.kind === "visual"
      ? detectRecommendedLab(pkg.params.mapel, pkg.params.topik)
      : "none";
  const effectiveLabId = slide.labId && slide.labId !== "none" ? slide.labId : fallbackLabId;
  const labMeta = getCuratedLabMeta(effectiveLabId);
  const hasFlowSteps = Boolean(slide.flowSteps && slide.flowSteps.length >= 2);
  const hasRichVisual = Boolean(
    labMeta || animatedSvgUrl || simEmbedUrl || hasFlowSteps || videoEmbed || imageUrl
  );
  const teacherName = pkg.params.avatarStyle === "pak_guru" ? "Pak Guru" : "Bu Guru";

  const avatarPose: AvatarPose = isSpeaking && !isPaused
    ? "talking"
    : quizCorrect || isRevealed
      ? "happy"
      : labMeta || animatedSvgUrl || simEmbedUrl || hasFlowSteps
        ? "pointing"
        : "idle";

  const theme = SLIDE_THEMES[slide.kind] || SLIDE_THEMES.materi;
  const ThemeIcon = theme.Icon;
  const progressPct = total > 0 ? Math.round(((slideIdx + 1) / total) * 100) : 0;

  return (
    <div className={`min-h-screen w-full bg-gradient-to-br ${theme.bg} text-slate-900 flex flex-col transition-colors duration-300`}>
      {/* Dark Navy Classroom Projector Header */}
      <header className="h-14 sm:h-16 bg-[#0b1f3a] text-white px-4 sm:px-6 flex items-center justify-between gap-3 shrink-0 shadow-md">
        <div className="flex items-center gap-3 min-w-0">
          <span className="px-2.5 py-1 rounded-full bg-amber-400 text-[#0b1f3a] font-mono font-bold text-xs tabular-nums shrink-0">
            {slideIdx + 1} / {total}
          </span>
          <div className="min-w-0">
            <h1 className="font-lentera font-bold text-sm sm:text-base truncate leading-tight">
              {pkg.title}
            </h1>
            <p className="text-[11px] text-sky-200 truncate hidden sm:block">
              Kelas {pkg.params.kelas} · {pkg.params.mapel} · {getSlideKindLabel(slide.kind)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowSlideNav((v) => !v)}
            className={`h-8 px-2.5 sm:px-3 rounded-full text-[11px] font-semibold inline-flex items-center gap-1.5 border transition ${
              showSlideNav
                ? "bg-amber-400 border-amber-300 text-[#0b1f3a]"
                : "bg-white/10 border-white/20 text-white hover:bg-white/20"
            }`}
            title="Buka daftar slide untuk pindah cepat"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Daftar Slide</span>
          </button>
          {speechSupported && (
            <>
              <button
                type="button"
                onClick={() => setAutoSpeak((v) => !v)}
                className={`h-8 px-2.5 sm:px-3 rounded-full text-[11px] font-semibold inline-flex items-center gap-1.5 border transition ${
                  autoSpeak
                    ? "bg-emerald-500 border-emerald-400 text-white"
                    : "bg-white/10 border-white/20 text-sky-100 hover:bg-white/20"
                }`}
                title="Otomatis bacakan narasi saat pindah slide"
              >
                {autoSpeak ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                <span className="hidden md:inline">Auto-Baca</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const idx = SPEEDS.indexOf(speechRate);
                  setSpeechRate(SPEEDS[(idx + 1) % SPEEDS.length]);
                }}
                className="h-8 px-2.5 rounded-full bg-white/10 border border-white/20 hover:bg-white/20 text-[11px] font-mono font-bold text-white transition"
                title="Ubah kecepatan suara guru"
              >
                {speechRate}×
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setShowGuru((v) => !v)}
            className="h-8 px-2.5 sm:px-3 rounded-full bg-white/10 border border-white/20 hover:bg-white/20 text-[11px] font-semibold text-white inline-flex items-center gap-1.5 transition"
          >
            {showGuru ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span className="hidden md:inline">{showGuru ? "Sembunyikan Guru" : "Tampilkan Guru"}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              stopSpeech();
              onExit();
            }}
            className="h-8 px-3 rounded-full bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold inline-flex items-center gap-1 transition"
          >
            <X className="w-3.5 h-3.5" />
            <span>Keluar</span>
          </button>
        </div>
      </header>

      {/* Classroom Progress Bar */}
      <div className="h-1.5 w-full bg-slate-200/80 shrink-0 overflow-hidden">
        <div
          className={`h-full ${theme.bar} transition-all duration-300`}
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Collapsible Slide Navigator Strip */}
      {showSlideNav && (
        <div className="bg-white/95 border-b border-slate-200 px-4 sm:px-6 py-3 shrink-0 shadow-sm">
          <div className="max-w-[1380px] mx-auto flex gap-2 overflow-x-auto pb-1">
            {pkg.slides.map((s, idx) => {
              const t = SLIDE_THEMES[s.kind] || SLIDE_THEMES.materi;
              const NavIcon = t.Icon;
              const active = idx === slideIdx;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setSlideIdx(idx);
                    setShowSlideNav(false);
                  }}
                  className={`shrink-0 w-44 rounded-2xl border p-2.5 text-left transition ${
                    active
                      ? "bg-[#0b1f3a] border-[#0b1f3a] text-white shadow-sm"
                      : "bg-slate-50 border-slate-200 text-slate-800 hover:border-blue-400 hover:bg-blue-50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5 mb-1">
                    <span className={`text-[10px] font-mono font-bold tabular-nums ${active ? "text-amber-300" : "text-slate-500"}`}>
                      {idx + 1}. {getSlideKindLabel(s.kind)}
                    </span>
                    <NavIcon className={`w-3.5 h-3.5 shrink-0 ${active ? "text-amber-300" : t.accentText}`} />
                  </div>
                  <p className="text-xs font-bold line-clamp-1 leading-snug">{s.title}</p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Projector Slide Stage */}
      <main className="flex-1 w-full max-w-[1380px] mx-auto px-4 sm:px-8 py-5 sm:py-7 flex flex-col gap-5 justify-between">
        <div
          key={slide.id}
          className={`flex-1 grid gap-6 items-start animate-slide-enter ${
            hasRichVisual && slide.kind !== "cover" ? "grid-cols-1 lg:grid-cols-12" : "grid-cols-1"
          }`}
        >
          {/* Slide Text Column */}
          {slide.kind === "cover" ? (
            <div className="max-w-5xl mx-auto w-full space-y-6 py-2 sm:py-6">
              <div className="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-[#0b1f3a] via-[#12386b] to-[#0f4c5c] text-white p-7 sm:p-12 shadow-xl">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                  <div className={`${showGuru ? "md:col-span-8" : "md:col-span-12 text-center"} space-y-4`}>
                    <div className={`inline-flex items-center gap-2 text-xs sm:text-sm font-bold tracking-wide ${theme.labelClass}`}>
                      <Sparkles className="w-4 h-4" />
                      <span>
                        Kelas {pkg.params.kelas} SD · Fase {pkg.params.fase} · {pkg.params.mapel}
                      </span>
                    </div>
                    <h2 className="font-lentera font-extrabold text-3xl sm:text-5xl tracking-tight leading-[1.12] text-white">
                      {slide.title}
                    </h2>
                    {slide.highlight && (
                      <p className="text-base sm:text-xl text-sky-100 leading-relaxed max-w-2xl">
                        {slide.highlight}
                      </p>
                    )}
                    <div className={`text-xs sm:text-sm text-sky-200/90 font-medium pt-1 ${showGuru ? "" : "mx-auto"}`}>
                      {total} slide interaktif · Bersama {teacherName}
                    </div>
                  </div>
                  {showGuru && (
                    <div className="md:col-span-4 flex flex-col items-center justify-center gap-2">
                      <div className="rounded-3xl bg-white/10 border border-white/15 p-4 backdrop-blur-sm">
                        <TeacherAvatar style={pkg.params.avatarStyle} pose="happy" size="md" />
                      </div>
                      <span className="text-xs font-bold text-amber-200">Halo, bersama {teacherName}!</span>
                    </div>
                  )}
                </div>
              </div>

              {slide.bullets.length > 0 && (
                <ul className="grid grid-cols-1 md:grid-cols-2 gap-3 text-base sm:text-lg text-slate-800 leading-relaxed">
                  {slide.bullets.map((b, i) => (
                    <li
                      key={i}
                      style={{ animationDelay: `${Math.min(i * 90, 450)}ms` }}
                      className="flex items-start gap-3 bg-white border border-slate-200/90 rounded-2xl px-4 py-3.5 shadow-sm animate-bullet-pop"
                    >
                      <span className={`w-7 h-7 rounded-full ${theme.badgeBg} text-xs font-extrabold grid place-items-center shrink-0 mt-0.5 tabular-nums`}>
                        {i + 1}
                      </span>
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            <div
              className={`${
                hasRichVisual ? "lg:col-span-5" : "max-w-4xl mx-auto w-full"
              } space-y-5`}
            >
              <div className="flex items-center gap-2.5">
                <div className={`w-9 h-9 rounded-2xl ${theme.iconBg} grid place-items-center shrink-0`}>
                  <ThemeIcon className="w-5 h-5" />
                </div>
                <span className={`text-xs sm:text-sm font-extrabold tracking-wide uppercase ${theme.labelClass}`}>
                  {getSlideKindLabel(slide.kind)}
                </span>
              </div>

              <h2 className="font-lentera font-extrabold text-[#0b1f3a] tracking-tight leading-tight text-2xl sm:text-4xl">
                {slide.title}
              </h2>

              {slide.highlight && (
                <div className="rounded-2xl bg-amber-50 border border-amber-200/90 px-5 py-3.5 text-sm sm:text-lg font-bold text-amber-950 shadow-sm text-left flex items-start gap-3">
                  <Lightbulb className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <span>{slide.highlight}</span>
                </div>
              )}

              {slide.bullets.length > 0 && slide.kind !== "kuis" && (
                <ul className="space-y-3 text-base sm:text-xl text-slate-800 leading-relaxed">
                  {slide.bullets.map((b, i) => (
                    <li
                      key={i}
                      style={{ animationDelay: `${Math.min(i * 90, 450)}ms` }}
                      className="flex items-start gap-3.5 bg-white/95 border border-slate-200/90 rounded-2xl px-4 py-3.5 shadow-sm animate-bullet-pop"
                    >
                      <span className={`w-7 h-7 rounded-full ${theme.badgeBg} text-xs font-extrabold grid place-items-center shrink-0 mt-0.5 tabular-nums`}>
                        {i + 1}
                      </span>
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              )}

            {/* Reveal Card (Tebak-tebakan) */}
            {slide.revealCard && (
              <div className="rounded-3xl bg-gradient-to-br from-indigo-50 to-sky-50 border-2 border-indigo-200 p-5 space-y-3 text-left shadow-sm">
                <p className="text-xs font-extrabold uppercase tracking-wider text-indigo-700">
                  Tebak-Tebakan Kelas
                </p>
                <p className="text-base sm:text-xl font-bold text-slate-900">
                  {slide.revealCard.question}
                </p>
                {isRevealed ? (
                  <div className="rounded-2xl bg-emerald-100 border border-emerald-300 px-4 py-3 text-base sm:text-lg font-bold text-emerald-900">
                    {slide.revealCard.answer}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      setRevealedSlides((prev) => ({ ...prev, [slide.id]: true }))
                    }
                    className="h-10 px-5 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm transition"
                  >
                    Lihat Jawaban
                  </button>
                )}
              </div>
            )}

            {/* Interactive Mini Quiz */}
            {slide.quiz && (
              <div className="rounded-3xl bg-white border-2 border-blue-200 p-5 sm:p-6 space-y-4 shadow-sm text-left">
                <p className="text-lg sm:text-2xl font-extrabold text-[#0b1f3a] leading-snug">
                  {slide.quiz.question}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {slide.quiz.options.map((opt, idx) => {
                    const isSelected = pickedQuizIdx === idx;
                    const isRight = idx === slide.quiz!.answerIndex;
                    let cls =
                      "bg-slate-50 border-slate-200 text-slate-900 hover:border-blue-400 hover:bg-blue-50";
                    if (quizAnswered) {
                      if (isRight) {
                        cls = "bg-emerald-100 border-emerald-500 text-emerald-950 font-bold";
                      } else if (isSelected && !isRight) {
                        cls = "bg-rose-100 border-rose-500 text-rose-950";
                      } else {
                        cls = "bg-slate-50 border-slate-200 text-slate-500 opacity-75";
                      }
                    }
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() =>
                          setQuizAnswers((prev) => ({ ...prev, [slide.id]: idx }))
                        }
                        className={`rounded-2xl border-2 p-4 text-left text-base sm:text-lg flex items-center gap-3 transition ${cls}`}
                      >
                        <span className="w-8 h-8 rounded-full bg-white border border-slate-300 text-sm font-extrabold text-slate-800 grid place-items-center shrink-0">
                          {String.fromCharCode(65 + idx)}
                        </span>
                        <span className="flex-1">{opt}</span>
                        {quizAnswered && isRight && (
                          <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                        )}
                        {quizAnswered && isSelected && !isRight && (
                          <XCircle className="w-6 h-6 text-rose-600 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
                {quizAnswered && (
                  <div
                    className={`rounded-2xl p-4 text-sm sm:text-base font-medium border ${
                      quizCorrect
                        ? "bg-emerald-50 border-emerald-300 text-emerald-900"
                        : "bg-amber-50 border-amber-300 text-amber-950"
                    }`}
                  >
                    <strong className="font-extrabold">
                      {quizCorrect ? "Hebat! Jawaban tepat. " : "Hampir tepat! "}
                    </strong>
                    {slide.quiz.explanation}
                  </div>
                )}
              </div>
            )}
            </div>
          )}

          {/* Rich Visual / Lab / Video / Image Stage */}
          {hasRichVisual && (
            <div className={`${slide.kind !== "cover" ? "lg:col-span-7" : "max-w-4xl mx-auto w-full"} space-y-4`}>
              {labMeta && (
                <div className="rounded-3xl border-2 border-slate-200 bg-white overflow-hidden shadow-md">
                  {labMeta.id === "tata_surya" && <TataSurya3DLab compact />}
                  {labMeta.id === "bangun_ruang" && <BangunRuang3DLab compact />}
                  {labMeta.id === "siklus_air" && (
                    <div className="p-4 sm:p-5">
                      <SiklusAirLab />
                    </div>
                  )}
                  {labMeta.id === "pecahan_visual" && (
                    <div className="p-4 sm:p-5">
                      <PecahanVisualLab />
                    </div>
                  )}
                  {labMeta.id === "rantai_makanan" && (
                    <div className="p-4 sm:p-5">
                      <RantaiMakananLab />
                    </div>
                  )}
                  {labMeta.id === "ekosistem_air" && (
                    <div className="p-4 sm:p-5">
                      <EkosistemAirLab />
                    </div>
                  )}
                  {labMeta.id === "pancasila_interaktif" && (
                    <div className="p-4 sm:p-5">
                      <PancasilaLab />
                    </div>
                  )}
                  {labMeta.id === "kalimat_spok" && (
                    <div className="p-4 sm:p-5">
                      <KalimatSpokLab />
                    </div>
                  )}
                  {labMeta.id === "gerak_dasar" && <GerakDasarPjokLab />}
                  {labMeta.id === "pjok_pencak_silat" && <PencakSilat3DLab />}
                  {labMeta.id === "pjok_permainan" && (
                    <div className="p-4 sm:p-5">
                      <PermainanOlahragaPjokLab />
                    </div>
                  )}
                  {labMeta.id === "pjok_kebugaran" && (
                    <div className="p-4 sm:p-5">
                      <KebugaranKesehatanPjokLab />
                    </div>
                  )}
                  {labMeta.id === "urutan_wudu" && (
                    <div className="p-4 sm:p-5">
                      <UrutanWuduLab />
                    </div>
                  )}
                </div>
              )}

              {animatedSvgUrl && (
                <figure className="rounded-3xl bg-white border-2 border-indigo-200 p-2 sm:p-3 shadow-md space-y-1.5">
                  <img
                    src={animatedSvgUrl}
                    alt={`Ilustrasi animasi ${slide.title}`}
                    className="w-full h-auto max-h-[420px] rounded-2xl mx-auto block"
                  />
                  <figcaption className="text-center text-[11px] font-bold text-indigo-700">
                    Ilustrasi Animasi AI · {slide.title}
                  </figcaption>
                </figure>
              )}

              {simEmbedUrl && (
                <div className="rounded-3xl overflow-hidden border-2 border-emerald-300 bg-white shadow-md">
                  <div className="px-4 py-2 bg-emerald-50 border-b border-emerald-200 flex items-center justify-between gap-2 text-xs font-bold text-emerald-900">
                    <span>Simulasi Interaktif: {slide.simTitle || slide.title}</span>
                    <a
                      href={simEmbedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] underline text-emerald-700 shrink-0"
                    >
                      Buka Penuh
                    </a>
                  </div>
                  <div className="aspect-[16/10] w-full bg-slate-100">
                    <iframe
                      src={simEmbedUrl}
                      title={slide.simTitle || `Simulasi ${slide.title}`}
                      className="w-full h-full border-0"
                      sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-forms"
                      allowFullScreen
                    />
                  </div>
                </div>
              )}

              {!labMeta && !animatedSvgUrl && !simEmbedUrl && hasFlowSteps && slide.flowSteps && (
                <div className="rounded-3xl border-2 border-slate-200 bg-white p-4 sm:p-6 shadow-md">
                  <AnimatedFlowDiagram
                    title={`Visual Interaktif: ${slide.title}`}
                    steps={slide.flowSteps}
                    initialLayout={slide.sceneLayout || "process"}
                  />
                </div>
              )}

              {videoEmbed && (
                <div className="rounded-3xl overflow-hidden border-2 border-slate-200 bg-black shadow-md">
                  <div className="aspect-video w-full">
                    <iframe
                      src={videoEmbed}
                      title={`Video pembelajaran ${slide.title}`}
                      className="w-full h-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      referrerPolicy="strict-origin-when-cross-origin"
                      allowFullScreen
                    />
                  </div>
                  {videoWatchUrl && (
                    <div className="px-4 py-2 bg-slate-900 text-slate-200 text-[11px] flex flex-wrap items-center justify-between gap-2">
                      <span>Jika suara video belum terdengar, cek ikon speaker di pemutar video.</span>
                      <a
                        href={videoWatchUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-bold text-amber-300 hover:text-amber-200 underline shrink-0"
                      >
                        Buka di YouTube
                      </a>
                    </div>
                  )}
                </div>
              )}

              {imageUrl && (
                <figure className="rounded-3xl bg-white border-2 border-slate-200 p-3 shadow-md space-y-2">
                  <img
                    src={imageUrl}
                    alt={slide.imageCaption || slide.title}
                    className="w-full max-h-[420px] object-contain rounded-2xl mx-auto"
                  />
                  {slide.imageCaption && (
                    <figcaption className="text-center text-xs sm:text-sm font-semibold text-slate-600">
                      {slide.imageCaption}
                    </figcaption>
                  )}
                </figure>
              )}
            </div>
          )}
        </div>

        {/* Bottom Dock: Teacher Avatar + Narration + Slide Controls */}
        <div className="flex flex-col md:flex-row items-stretch md:items-end justify-between gap-4 pt-2 border-t border-slate-200">
          {showGuru ? (
            <div className="flex items-end gap-3 flex-1 min-w-0">
              <TeacherAvatar style={pkg.params.avatarStyle} pose={avatarPose} size="md" />
              <div className="flex-1 min-w-0 rounded-3xl bg-white border-2 border-sky-200 px-4 py-3 shadow-sm space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#0b5ed7]">{teacherName}</span>
                  {speechSupported && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={togglePauseSpeech}
                        className="h-7 px-3 rounded-full bg-[#0b5ed7] hover:bg-blue-700 text-white text-[11px] font-bold inline-flex items-center gap-1 transition"
                      >
                        {isSpeaking && !isPaused ? (
                          <>
                            <Pause className="w-3 h-3" />
                            <span>Jeda</span>
                          </>
                        ) : (
                          <>
                            <Play className="w-3 h-3" />
                            <span>{isPaused ? "Lanjut" : "Bacakan"}</span>
                          </>
                        )}
                      </button>
                      {(isSpeaking || isPaused) && (
                        <button
                          type="button"
                          onClick={stopSpeech}
                          className="h-7 px-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold inline-flex items-center gap-1 transition"
                        >
                          <Square className="w-3 h-3" />
                          <span>Stop</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  {slide.narration}
                </p>
              </div>
            </div>
          ) : (
            <div />
          )}

          {/* Slide Navigation */}
          <div className="flex items-center justify-end gap-2 shrink-0">
            <button
              type="button"
              disabled={slideIdx === 0}
              onClick={goPrev}
              className="h-11 px-4 rounded-full bg-white border-2 border-slate-300 hover:border-[#0b1f3a] text-[#0b1f3a] font-bold text-sm inline-flex items-center gap-1.5 disabled:opacity-40 transition"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Sebelumnya</span>
            </button>
            <button
              type="button"
              disabled={slideIdx >= total - 1}
              onClick={goNext}
              className="h-11 px-5 rounded-full bg-[#0b1f3a] hover:bg-[#13325b] text-white font-bold text-sm inline-flex items-center gap-1.5 disabled:opacity-40 transition"
            >
              <span>Berikutnya</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};
