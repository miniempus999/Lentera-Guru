import React, { useCallback, useEffect, useRef, useState } from "react";
import { ArabicText } from "./ArabicText";
import {
  BookOpen,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Eye,
  EyeOff,
  Frown,
  Heart,
  HelpCircle,
  Layers,
  LayoutGrid,
  Lightbulb,
  Loader2,
  Maximize2,
  Meh,
  MessageCircle,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Smile,
  Sparkles,
  Square,
  Target,
  Volume2,
  VolumeX,
  X,
  XCircle,
} from "lucide-react";
import { MateriAvatarStyle, MateriPackage, MateriSlideKind } from "../types";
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
import {
  getTeacherAvatarMeta,
  isPjokMapelText,
  normalizeAvatarStyle,
} from "../utils/teacherAvatars";
import { getSelectedTtsVoice } from "../utils/ttsVoices";
import { FloatingTeacherPresenter } from "./FloatingTeacherPresenter";
import { AvatarPose, TeacherAvatar } from "./TeacherAvatar";
import { Pjok2Host } from "./Pjok2Host";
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
  getAuthToken?: () => Promise<string | null>;
}

const SPEEDS = [0.85, 0.95, 1.0, 1.15];

interface SlideTheme {
  canvasBg: string;
  orbA: string;
  orbB: string;
  topBar: string;
  stageAccent: string;
  chipBg: string;
  badgeGrad: string;
  bulletBg: string;
  bulletBorder: string;
  highlightBg: string;
  highlightBorder: string;
  highlightIconBg: string;
  showcaseBar: string;
  accentText: string;
  Icon: React.ComponentType<{ className?: string }>;
}

const SLIDE_THEMES: Record<MateriSlideKind, SlideTheme> = {
  cover: {
    canvasBg: "from-[#0b1936] via-[#132c5c] to-[#0c3b55]",
    orbA: "bg-amber-400/25",
    orbB: "bg-sky-400/25",
    topBar: "from-amber-400 via-yellow-300 to-sky-400",
    stageAccent: "from-amber-400 via-orange-400 to-sky-400",
    chipBg: "bg-amber-400/20 text-amber-200 border border-amber-300/35",
    badgeGrad: "from-amber-400 to-orange-500 text-slate-950",
    bulletBg: "bg-white/10 backdrop-blur-sm text-white",
    bulletBorder: "border-white/20 hover:border-amber-300/60",
    highlightBg: "bg-white/10 text-sky-50",
    highlightBorder: "border-white/20",
    highlightIconBg: "bg-amber-400 text-slate-950",
    showcaseBar: "from-[#0f2952] to-[#0e4f68]",
    accentText: "text-amber-300",
    Icon: Sparkles,
  },
  tujuan: {
    canvasBg: "from-[#d8f6ea] via-[#eefbf6] to-[#d9f1ff]",
    orbA: "bg-emerald-300/45",
    orbB: "bg-teal-300/40",
    topBar: "from-emerald-400 via-teal-500 to-cyan-500",
    stageAccent: "from-emerald-500 via-teal-500 to-cyan-500",
    chipBg: "bg-emerald-100 text-emerald-800 border border-emerald-200/90",
    badgeGrad: "from-emerald-500 to-teal-600 text-white",
    bulletBg: "bg-gradient-to-r from-emerald-50/90 to-white",
    bulletBorder: "border-emerald-200/80 hover:border-emerald-400",
    highlightBg: "bg-gradient-to-r from-amber-50 to-emerald-50/70 text-emerald-950",
    highlightBorder: "border-emerald-200",
    highlightIconBg: "bg-emerald-500 text-white",
    showcaseBar: "from-emerald-700 to-teal-700",
    accentText: "text-emerald-700",
    Icon: Target,
  },
  materi: {
    canvasBg: "from-[#dce9ff] via-[#f2f6ff] to-[#e4e7ff]",
    orbA: "bg-blue-300/45",
    orbB: "bg-indigo-300/40",
    topBar: "from-blue-500 via-indigo-500 to-sky-400",
    stageAccent: "from-blue-600 via-indigo-600 to-sky-500",
    chipBg: "bg-blue-100 text-blue-800 border border-blue-200/90",
    badgeGrad: "from-blue-600 to-indigo-600 text-white",
    bulletBg: "bg-gradient-to-r from-blue-50/85 to-white",
    bulletBorder: "border-blue-200/80 hover:border-blue-400",
    highlightBg: "bg-gradient-to-r from-amber-50 via-yellow-50 to-blue-50/50 text-slate-900",
    highlightBorder: "border-amber-200/90",
    highlightIconBg: "bg-amber-500 text-white",
    showcaseBar: "from-blue-700 to-indigo-700",
    accentText: "text-blue-700",
    Icon: BookOpen,
  },
  contoh: {
    canvasBg: "from-[#ffefd1] via-[#fff9ee] to-[#ffe6d5]",
    orbA: "bg-amber-300/50",
    orbB: "bg-orange-300/40",
    topBar: "from-amber-400 via-orange-500 to-rose-400",
    stageAccent: "from-amber-500 via-orange-500 to-rose-400",
    chipBg: "bg-amber-100 text-amber-900 border border-amber-200/90",
    badgeGrad: "from-amber-500 to-orange-600 text-white",
    bulletBg: "bg-gradient-to-r from-amber-50/90 to-white",
    bulletBorder: "border-amber-200/85 hover:border-orange-400",
    highlightBg: "bg-gradient-to-r from-orange-50 to-amber-50 text-amber-950",
    highlightBorder: "border-orange-200/90",
    highlightIconBg: "bg-orange-500 text-white",
    showcaseBar: "from-amber-600 to-orange-600",
    accentText: "text-amber-700",
    Icon: Lightbulb,
  },
  visual: {
    canvasBg: "from-[#d4f0ff] via-[#eef9ff] to-[#dde8ff]",
    orbA: "bg-sky-300/50",
    orbB: "bg-indigo-300/40",
    topBar: "from-sky-400 via-cyan-500 to-indigo-500",
    stageAccent: "from-sky-500 via-blue-500 to-indigo-500",
    chipBg: "bg-sky-100 text-sky-900 border border-sky-200/90",
    badgeGrad: "from-sky-500 to-blue-600 text-white",
    bulletBg: "bg-gradient-to-r from-sky-50/90 to-white",
    bulletBorder: "border-sky-200/85 hover:border-sky-400",
    highlightBg: "bg-gradient-to-r from-amber-50 to-sky-50/70 text-slate-900",
    highlightBorder: "border-amber-200/90",
    highlightIconBg: "bg-amber-500 text-white",
    showcaseBar: "from-[#0c4a6e] via-[#0369a1] to-[#1d4ed8]",
    accentText: "text-sky-700",
    Icon: Layers,
  },
  rangkuman: {
    canvasBg: "from-[#d2f5ef] via-[#eefcfa] to-[#d9f3ff]",
    orbA: "bg-teal-300/45",
    orbB: "bg-emerald-300/40",
    topBar: "from-teal-400 via-emerald-500 to-sky-500",
    stageAccent: "from-teal-500 via-emerald-500 to-sky-500",
    chipBg: "bg-teal-100 text-teal-900 border border-teal-200/90",
    badgeGrad: "from-teal-500 to-emerald-600 text-white",
    bulletBg: "bg-gradient-to-r from-teal-50/90 to-white",
    bulletBorder: "border-teal-200/85 hover:border-teal-400",
    highlightBg: "bg-gradient-to-r from-emerald-50 to-teal-50 text-teal-950",
    highlightBorder: "border-teal-200/90",
    highlightIconBg: "bg-teal-600 text-white",
    showcaseBar: "from-teal-700 to-emerald-700",
    accentText: "text-teal-700",
    Icon: CheckSquare,
  },
  kuis: {
    canvasBg: "from-[#e0e4ff] via-[#f4f3ff] to-[#ffe4ee]",
    orbA: "bg-indigo-300/50",
    orbB: "bg-pink-300/40",
    topBar: "from-indigo-500 via-violet-500 to-pink-500",
    stageAccent: "from-indigo-500 via-violet-500 to-rose-500",
    chipBg: "bg-indigo-100 text-indigo-900 border border-indigo-200/90",
    badgeGrad: "from-indigo-500 to-violet-600 text-white",
    bulletBg: "bg-gradient-to-r from-indigo-50/90 to-white",
    bulletBorder: "border-indigo-200/85 hover:border-indigo-400",
    highlightBg: "bg-gradient-to-r from-violet-50 to-pink-50 text-indigo-950",
    highlightBorder: "border-indigo-200/90",
    highlightIconBg: "bg-violet-600 text-white",
    showcaseBar: "from-indigo-700 to-violet-700",
    accentText: "text-indigo-700",
    Icon: HelpCircle,
  },
  refleksi: {
    canvasBg: "from-[#ffe4ec] via-[#fff6ea] to-[#fef0d4]",
    orbA: "bg-rose-300/45",
    orbB: "bg-amber-300/45",
    topBar: "from-rose-400 via-amber-400 to-emerald-400",
    stageAccent: "from-rose-500 via-amber-500 to-orange-400",
    chipBg: "bg-rose-100 text-rose-900 border border-rose-200/90",
    badgeGrad: "from-rose-500 to-amber-500 text-white",
    bulletBg: "bg-gradient-to-r from-rose-50/90 to-white",
    bulletBorder: "border-rose-200/85 hover:border-amber-400",
    highlightBg: "bg-gradient-to-r from-amber-50 to-rose-50 text-rose-950",
    highlightBorder: "border-rose-200/90",
    highlightIconBg: "bg-rose-500 text-white",
    showcaseBar: "from-rose-600 to-amber-600",
    accentText: "text-rose-700",
    Icon: Heart,
  },
};

function hashText(input: string): string {
  let h = 5381;
  for (let i = 0; i < input.length; i++) {
    h = ((h << 5) + h) ^ input.charCodeAt(i);
  }
  return (h >>> 0).toString(36);
}

function base64ToBlobUrl(base64: string, mimeType: string): string {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType || "audio/wav" });
  return URL.createObjectURL(blob);
}

function pickBestIndonesianVoice(avatarStyle: MateriAvatarStyle): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  const isMale = avatarStyle !== "bu_guru";
  const scored = voices
    .filter((v) => v.lang.toLowerCase().startsWith("id"))
    .map((v) => {
      const name = v.name.toLowerCase();
      let score = 0;
      if (v.lang.toLowerCase() === "id-id") score += 20;
      if (name.includes("online") || name.includes("natural")) score += 30;
      if (name.includes("google bahasa indonesia")) score += 25;
      if (isMale && (name.includes("ardi") || name.includes("male") || name.includes("pria"))) score += 18;
      if (!isMale && (name.includes("gadis") || name.includes("damayanti") || name.includes("female"))) score += 18;
      return { voice: v, score };
    })
    .sort((a, b) => b.score - a.score);
  return scored[0]?.voice || null;
}

export const MateriPresenter: React.FC<MateriPresenterProps> = ({
  pkg,
  onExit,
  getAuthToken,
}) => {
  const [slideIdx, setSlideIdx] = useState(0);
  const [showGuru, setShowGuru] = useState(true);
  const [showSlideNav, setShowSlideNav] = useState(false);
  const [expandNarration, setExpandNarration] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [speechRate, setSpeechRate] = useState(1.0);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [voiceEngine, setVoiceEngine] = useState<"ai" | "fallback" | null>(null);

  // Per-slide interactive states
  const [revealedSlides, setRevealedSlides] = useState<Record<string, boolean>>({});
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [reflectionMoods, setReflectionMoods] = useState<Record<string, number>>({});
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (typeof document === "undefined") return;
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  const mountedRef = useRef(true);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCacheRef = useRef<Map<string, string>>(new Map());
  const abortFetchRef = useRef<AbortController | null>(null);
  const speechQueueRef = useRef<string[]>([]);
  const speechPauseTimerRef = useRef<number | null>(null);
  const speechSessionRef = useRef(0);
  const mainScrollRef = useRef<HTMLElement | null>(null);

  const slide = pkg.slides[slideIdx];
  const total = pkg.slides.length;
  const [avatarStyle, setAvatarStyle] = useState<MateriAvatarStyle>(() =>
    pkg.params.avatarStyle
      ? normalizeAvatarStyle(pkg.params.avatarStyle)
      : isPjokMapelText(pkg.params.mapel)
        ? "guru_pjok"
        : "bu_guru"
  );

  useEffect(() => {
    setAvatarStyle(
      pkg.params.avatarStyle
        ? normalizeAvatarStyle(pkg.params.avatarStyle)
        : isPjokMapelText(pkg.params.mapel)
          ? "guru_pjok"
          : "bu_guru"
    );
  }, [pkg.id, pkg.params.avatarStyle, pkg.params.mapel]);

  const stopSpeech = useCallback(() => {
    speechSessionRef.current += 1;
    speechQueueRef.current = [];
    if (abortFetchRef.current) {
      abortFetchRef.current.abort();
      abortFetchRef.current = null;
    }
    if (speechPauseTimerRef.current !== null) {
      window.clearTimeout(speechPauseTimerRef.current);
      speechPauseTimerRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    if (mountedRef.current) {
      setIsLoadingAudio(false);
      setIsSpeaking(false);
      setIsPaused(false);
    }
  }, []);

  const speakWithBrowserFallback = useCallback(
    (text: string, sessionId: number) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        if (mountedRef.current && speechSessionRef.current === sessionId) {
          setIsLoadingAudio(false);
          setIsSpeaking(false);
        }
        return;
      }
      const sentences = text
        .replace(/[*#_`~]+/g, "")
        .replace(/\s+/g, " ")
        .trim()
        .split(/(?<=[.!?])\s+/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (sentences.length === 0) return;

      speechQueueRef.current = sentences;
      const bestVoice = pickBestIndonesianVoice(avatarStyle);
      setVoiceEngine("fallback");
      setIsLoadingAudio(false);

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
        utter.rate = Math.max(0.75, Math.min(1.2, speechRate * 0.92));
        utter.pitch = avatarStyle === "bu_guru" ? 1.04 : avatarStyle === "guru_pjok" ? 0.96 : 0.92;
        if (bestVoice) utter.voice = bestVoice;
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
          speechPauseTimerRef.current = window.setTimeout(speakNext, 340);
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
    [avatarStyle, speechRate]
  );

  const playBlobUrl = useCallback(
    (blobUrl: string, sessionId: number) => {
      if (!mountedRef.current || speechSessionRef.current !== sessionId) return;
      const audio = new Audio(blobUrl);
      audio.playbackRate = speechRate;
      audioRef.current = audio;

      audio.onplay = () => {
        if (mountedRef.current && speechSessionRef.current === sessionId) {
          setVoiceEngine("ai");
          setIsLoadingAudio(false);
          setIsSpeaking(true);
          setIsPaused(false);
        }
      };
      audio.onended = () => {
        if (mountedRef.current && speechSessionRef.current === sessionId) {
          audioRef.current = null;
          setIsSpeaking(false);
          setIsPaused(false);
        }
      };
      audio.onerror = () => {
        if (mountedRef.current && speechSessionRef.current === sessionId) {
          audioRef.current = null;
          setIsLoadingAudio(false);
          setIsSpeaking(false);
          setIsPaused(false);
        }
      };

      audio.play().catch(() => {
        if (mountedRef.current && speechSessionRef.current === sessionId) {
          audioRef.current = null;
          setIsLoadingAudio(false);
          setIsSpeaking(false);
        }
      });
    },
    [speechRate]
  );

  const speakText = useCallback(
    async (text: string) => {
      const clean = text.replace(/[*#_`~]+/g, "").replace(/\s+/g, " ").trim();
      if (!clean || !slide) return;
      stopSpeech();
      setShowGuru(true);
      const sessionId = speechSessionRef.current;
      const selectedVoice = getSelectedTtsVoice(avatarStyle);
      const cacheKey = `${slide.id}:${avatarStyle}:${selectedVoice}:${hashText(clean)}`;
      const cachedUrl = audioCacheRef.current.get(cacheKey);
      if (cachedUrl) {
        playBlobUrl(cachedUrl, sessionId);
        return;
      }

      setIsLoadingAudio(true);
      setIsPaused(false);
      setVoiceEngine(null);

      try {
        const token = getAuthToken ? await getAuthToken() : null;
        if (!mountedRef.current || speechSessionRef.current !== sessionId) return;

        const headers: Record<string, string> = { "Content-Type": "application/json" };
        if (token) headers.Authorization = `Bearer ${token}`;

        const controller = new AbortController();
        abortFetchRef.current = controller;

        const res = await fetch("/api/tts", {
          method: "POST",
          headers,
          body: JSON.stringify({ text: clean, avatarStyle, voice: selectedVoice }),
          signal: controller.signal,
        });
        abortFetchRef.current = null;

        if (!mountedRef.current || speechSessionRef.current !== sessionId) return;
        if (!res.ok) throw new Error(`TTS HTTP ${res.status}`);

        const data = (await res.json()) as {
          ok?: boolean;
          audioBase64?: string;
          mimeType?: string;
        };
        if (!data.ok || !data.audioBase64) throw new Error("Audio kosong");

        const blobUrl = base64ToBlobUrl(data.audioBase64, data.mimeType || "audio/wav");
        audioCacheRef.current.set(cacheKey, blobUrl);
        playBlobUrl(blobUrl, sessionId);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (!mountedRef.current || speechSessionRef.current !== sessionId) return;
        speakWithBrowserFallback(clean, sessionId);
      }
    },
    [avatarStyle, getAuthToken, playBlobUrl, slide, speakWithBrowserFallback, stopSpeech]
  );

  // Sync live playbackRate when user taps speed toggle during AI audio playback
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = speechRate;
    }
  }, [speechRate]);

  const togglePauseSpeech = () => {
    if (isLoadingAudio) {
      stopSpeech();
      return;
    }
    if (audioRef.current) {
      if (isSpeaking && !isPaused) {
        audioRef.current.pause();
        setIsPaused(true);
      } else if (isPaused) {
        audioRef.current.play().catch(() => undefined);
        setIsPaused(false);
      }
      return;
    }
    if (voiceEngine === "fallback" && typeof window !== "undefined" && "speechSynthesis" in window) {
      if (isSpeaking && !isPaused) {
        window.speechSynthesis.pause();
        setIsPaused(true);
        return;
      }
      if (isPaused) {
        window.speechSynthesis.resume();
        setIsPaused(false);
        return;
      }
    }
    if (slide) {
      void speakText(slide.narration);
    }
  };

  useEffect(() => {
    mountedRef.current = true;
    const cache = audioCacheRef.current;
    return () => {
      mountedRef.current = false;
      speechSessionRef.current += 1;
      if (abortFetchRef.current) abortFetchRef.current.abort();
      if (speechPauseTimerRef.current !== null) {
        window.clearTimeout(speechPauseTimerRef.current);
      }
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      cache.forEach((url) => URL.revokeObjectURL(url));
      cache.clear();
    };
  }, []);

  useEffect(() => {
    stopSpeech();
    setExpandNarration(false);
    setVoiceEngine(null);
    if (mainScrollRef.current) {
      mainScrollRef.current.scrollTo({ top: 0, behavior: "smooth" });
    }
    if (autoSpeak && slide?.narration) {
      const timer = window.setTimeout(() => {
        void speakText(slide.narration);
      }, 320);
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
  const teacherMeta = getTeacherAvatarMeta(avatarStyle);
  const teacherName = teacherMeta.label;

  const pickedMoodIdx = reflectionMoods[slide.id];
  const avatarPose: AvatarPose =
    isSpeaking && !isPaused
      ? "talking"
      : quizCorrect || isRevealed || pickedMoodIdx === 2
        ? "happy"
        : labMeta || animatedSvgUrl || simEmbedUrl || hasFlowSteps
          ? "pointing"
          : "idle";

  const theme = SLIDE_THEMES[slide.kind] || SLIDE_THEMES.materi;
  const ThemeIcon = theme.Icon;
  const progressPct = total > 0 ? Math.round(((slideIdx + 1) / total) * 100) : 0;
  const isCover = slide.kind === "cover";
  const narrationIsLong = slide.narration.length > 170;

  return (
    <div
      className={`relative min-h-screen lg:h-screen lg:overflow-hidden w-full bg-gradient-to-br ${theme.canvasBg} text-slate-900 flex flex-col transition-colors duration-500`}
    >
      {/* Decorative Ambient Orbs & Subtle Dot Texture */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.22]"
        style={{
          backgroundImage: isCover
            ? "radial-gradient(rgba(255,255,255,0.45) 1px, transparent 1px)"
            : "radial-gradient(rgba(15,23,42,0.22) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      />
      <div
        className={`pointer-events-none absolute -top-24 -left-24 w-80 h-80 rounded-full blur-3xl ${theme.orbA}`}
      />
      <div
        className={`pointer-events-none absolute bottom-12 -right-20 w-96 h-96 rounded-full blur-3xl ${theme.orbB}`}
      />

      {/* Sleek Classroom Projector Header */}
      <header className="relative z-20 h-14 bg-[#09152b]/92 backdrop-blur-md text-white px-4 sm:px-6 flex items-center justify-between gap-3 shrink-0 border-b border-white/10 shadow-lg">
        <div className="flex items-center gap-3 min-w-0">
          <span className="px-2.5 py-1 rounded-full bg-gradient-to-r from-amber-400 to-orange-400 text-[#09152b] font-mono font-extrabold text-xs tabular-nums shrink-0 shadow-sm">
            {slideIdx + 1} / {total}
          </span>
          <div className="min-w-0">
            <h1 className="font-lentera font-bold text-sm sm:text-[15px] truncate leading-tight">
              {pkg.title}
            </h1>
            <p className="text-[11px] text-sky-200/90 truncate hidden sm:block">
              Kelas {pkg.params.kelas} · {pkg.params.mapel}
              {pkg.params.detailMode === "sederhana" ? " · Versi Sederhana" : " · Versi Lengkap"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowSlideNav((v) => !v)}
            className={`h-8 px-2.5 sm:px-3 rounded-full text-[11px] font-semibold inline-flex items-center gap-1.5 border transition whitespace-nowrap shrink-0 ${
              showSlideNav
                ? "bg-amber-400 border-amber-300 text-[#09152b]"
                : "bg-white/10 border-white/15 text-white hover:bg-white/20"
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden md:inline">Daftar Slide</span>
          </button>
          <button
            type="button"
            onClick={() => setAutoSpeak((v) => !v)}
            className={`h-8 px-2.5 sm:px-3 rounded-full text-[11px] font-semibold inline-flex items-center gap-1.5 border transition whitespace-nowrap shrink-0 ${
              autoSpeak
                ? "bg-emerald-500 border-emerald-400 text-white"
                : "bg-white/10 border-white/15 text-sky-100 hover:bg-white/20"
            }`}
            title="Otomatis bacakan narasi saat pindah slide"
          >
            {autoSpeak ? <Volume2 className="w-3.5 h-3.5 shrink-0" /> : <VolumeX className="w-3.5 h-3.5 shrink-0" />}
            <span className="hidden md:inline">Auto-Baca</span>
          </button>
          <button
            type="button"
            onClick={() => {
              const idx = SPEEDS.indexOf(speechRate);
              setSpeechRate(SPEEDS[(idx + 1) % SPEEDS.length]);
            }}
            className="h-8 px-2.5 rounded-full bg-white/10 border border-white/15 hover:bg-white/20 text-[11px] font-mono font-bold text-white transition tabular-nums whitespace-nowrap shrink-0"
            title="Ubah kecepatan suara guru"
          >
            {speechRate}×
          </button>
          <button
            type="button"
            onClick={() => setShowGuru((v) => !v)}
            className="h-8 px-2.5 sm:px-3 rounded-full bg-white/10 border border-white/15 hover:bg-white/20 text-[11px] font-semibold text-white inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0"
          >
            {showGuru ? <EyeOff className="w-3.5 h-3.5 shrink-0" /> : <Eye className="w-3.5 h-3.5 shrink-0" />}
            <span className="hidden lg:inline">
              {showGuru ? "Sembunyikan Guru" : "Tampilkan Guru"}
            </span>
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            title={isFullscreen ? "Keluar layar penuh" : "Mode proyektor layar penuh"}
            className="h-8 w-8 rounded-full bg-white/10 border border-white/15 hover:bg-white/20 text-white grid place-items-center transition shrink-0"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => {
              stopSpeech();
              if (document.fullscreenElement) {
                document.exitFullscreen?.().catch(() => {});
              }
              onExit();
            }}
            className="h-8 px-3 rounded-full bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold inline-flex items-center gap-1 transition shadow-sm whitespace-nowrap shrink-0"
          >
            <X className="w-3.5 h-3.5 shrink-0" />
            <span>Keluar</span>
          </button>
        </div>
      </header>

      {/* Gradient Progress Rail */}
      <div className="relative z-20 h-1.5 w-full bg-slate-900/15 shrink-0 overflow-hidden">
        <div
          className={`h-full bg-gradient-to-r ${theme.topBar} transition-all duration-500`}
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Collapsible Slide Navigator Strip */}
      {showSlideNav && (
        <div className="relative z-20 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 py-3 shrink-0 shadow-md">
          <div className="max-w-[1400px] mx-auto flex gap-2 overflow-x-auto pb-1">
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
                      ? "bg-[#09152b] border-[#09152b] text-white shadow-md"
                      : "bg-slate-50 border-slate-200 text-slate-800 hover:border-blue-400 hover:bg-blue-50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5 mb-1">
                    <span
                      className={`text-[10px] font-mono font-bold tabular-nums ${
                        active ? "text-amber-300" : "text-slate-500"
                      }`}
                    >
                      {idx + 1}. {getSlideKindLabel(s.kind)}
                    </span>
                    <NavIcon
                      className={`w-3.5 h-3.5 shrink-0 ${active ? "text-amber-300" : t.accentText}`}
                    />
                  </div>
                  <p className="text-xs font-bold line-clamp-1 leading-snug">{s.title}</p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Scrollable Slide Stage (Never pushes Bottom Dock off viewport!) */}
      <main
        ref={mainScrollRef}
        className="relative z-10 flex-1 min-h-0 overflow-y-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-5"
      >
        <div
          key={slide.id}
          className="max-w-[1400px] mx-auto w-full animate-slide-enter"
        >
          {isCover ? (
            <div className="max-w-5xl mx-auto w-full space-y-5 py-1 sm:py-3">
              <div className="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-[#0c224d] via-[#173a78] to-[#0b566d] text-white p-7 sm:p-11 lg:p-12 border border-white/15 shadow-[0_28px_70px_-24px_rgba(0,0,0,0.6)]">
                <div className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-amber-400/20 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-24 -left-16 w-72 h-72 rounded-full bg-sky-400/20 blur-3xl" />
                <div className="pointer-events-none absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-amber-300 via-yellow-200 to-sky-300" />
                <div className="relative grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-8 items-center">
                  <div
                    className={`${
                      showGuru ? "md:col-span-8" : "md:col-span-12 text-center"
                    } space-y-5`}
                  >
                    <div
                      className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-bold tracking-wide ${theme.chipBg}`}
                    >
                      <Sparkles className="w-4 h-4 shrink-0" />
                      <span>
                        Kelas {pkg.params.kelas} SD · Fase {pkg.params.fase} · {pkg.params.mapel}
                      </span>
                    </div>
                    <h2 className="font-lentera font-extrabold text-3xl sm:text-5xl lg:text-[52px] tracking-tight leading-[1.1] text-white drop-shadow-sm text-balance">
                      <ArabicText text={slide.title} />
                    </h2>
                    {slide.highlight && (
                      <p className={`text-base sm:text-xl text-sky-100/95 leading-relaxed max-w-2xl ${showGuru ? "" : "mx-auto"}`}>
                        <ArabicText text={slide.highlight} />
                      </p>
                    )}
                    <div className={`flex flex-wrap items-center gap-2.5 pt-1 text-xs sm:text-sm text-sky-100 font-semibold ${showGuru ? "" : "justify-center"}`}>
                      <span className="px-3.5 py-1.5 rounded-xl bg-white/10 border border-white/15 tabular-nums">
                        {total} Slide Interaktif
                      </span>
                      <span className="px-3.5 py-1.5 rounded-xl bg-white/10 border border-white/15">
                        Bersama {teacherName}
                      </span>
                      <span className="px-3.5 py-1.5 rounded-xl bg-amber-400/20 border border-amber-300/35 text-amber-200">
                        Suara AI &amp; Kuis Kelas
                      </span>
                    </div>
                  </div>
                  {showGuru && (
                    <div className="md:col-span-4 flex flex-col items-center justify-center gap-3">
                      <div className="rounded-[30px] bg-white/12 border border-white/25 p-5 backdrop-blur-md shadow-2xl">
                        <TeacherAvatar style={avatarStyle} pose="happy" size="md" />
                      </div>
                        <span className="text-xs sm:text-sm font-bold text-amber-200 text-center">
                        {teacherMeta.greeting}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {slide.bullets.length > 0 && (
                <ul className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm sm:text-base leading-relaxed">
                  {slide.bullets.map((b, i) => (
                    <li
                      key={i}
                      style={{ animationDelay: `${Math.min(i * 80, 400)}ms` }}
                      className={`flex items-start gap-3.5 rounded-2xl border px-4 py-3.5 shadow-sm transition animate-bullet-pop ${theme.bulletBg} ${theme.bulletBorder}`}
                    >
                      <span
                        className={`w-7 h-7 rounded-xl bg-gradient-to-br ${theme.badgeGrad} text-xs font-extrabold grid place-items-center shrink-0 mt-0.5 tabular-nums shadow-sm`}
                      >
                        {i + 1}
                      </span>
                      <span>
                        <ArabicText text={b} />
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            /* Framed Modern Classroom Stage Card */
            <div className="relative overflow-hidden rounded-[28px] bg-white/95 backdrop-blur-sm border border-white shadow-[0_20px_50px_-20px_rgba(15,23,42,0.2)]">
              {/* Vibrant Top Accent Ribbon */}
              <div className={`h-2 w-full bg-gradient-to-r ${theme.stageAccent}`} />

              <div
                className={`p-4 sm:p-6 lg:p-7 grid gap-5 lg:gap-6 items-start ${
                  hasRichVisual ? "grid-cols-1 lg:grid-cols-12" : "grid-cols-1"
                }`}
              >
                {/* Text Column */}
                <div
                  className={`${
                    hasRichVisual ? "lg:col-span-5" : "max-w-5xl mx-auto w-full"
                  } space-y-4 sm:space-y-5`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div
                      className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-extrabold tracking-wide uppercase ${theme.chipBg}`}
                    >
                      <ThemeIcon className="w-3.5 h-3.5 shrink-0" />
                      <span>{getSlideKindLabel(slide.kind)}</span>
                    </div>
                    <span className="text-[11px] font-mono font-bold text-slate-400 tabular-nums">
                      SLIDE {String(slideIdx + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
                    </span>
                  </div>

                  <h2
                    className={`font-lentera font-extrabold text-[#0b1f3a] tracking-tight leading-[1.13] text-balance ${
                      hasRichVisual
                        ? "text-2xl sm:text-3xl lg:text-[34px]"
                        : "text-2xl sm:text-4xl lg:text-[40px]"
                    }`}
                  >
                    <ArabicText text={slide.title} />
                  </h2>

                  {slide.highlight && !(slide.kind === "refleksi" && slide.reflection) && (
                    <div
                      className={`rounded-2xl border px-4 py-3.5 text-sm sm:text-base font-bold shadow-sm flex items-start gap-3 ${theme.highlightBg} ${theme.highlightBorder}`}
                    >
                      <span
                        className={`w-8 h-8 rounded-xl grid place-items-center shrink-0 mt-0.5 shadow-sm ${theme.highlightIconBg}`}
                      >
                        <Lightbulb className="w-4 h-4" />
                      </span>
                      <div className="min-w-0 space-y-0.5">
                        <span className={`block text-[10px] font-extrabold uppercase tracking-wider ${theme.accentText}`}>
                          Poin Penting
                        </span>
                        <span className="leading-snug block">
                          <ArabicText text={slide.highlight} />
                        </span>
                      </div>
                    </div>
                  )}

                  {slide.bullets.length > 0 && slide.kind !== "kuis" && !(slide.kind === "refleksi" && slide.reflection) && (
                    <ul
                      className={`gap-3 text-sm sm:text-[15.5px] lg:text-base text-slate-800 leading-relaxed ${
                        !hasRichVisual && slide.bullets.length >= 2
                          ? "grid grid-cols-1 md:grid-cols-2"
                          : "space-y-2.5"
                      }`}
                    >
                      {slide.bullets.map((b, i) => (
                        <li
                          key={i}
                          style={{ animationDelay: `${Math.min(i * 75, 420)}ms` }}
                          className={`flex items-start gap-3.5 border rounded-2xl px-4 py-3.5 shadow-[0_4px_16px_-10px_rgba(15,23,42,0.2)] transition animate-bullet-pop ${theme.bulletBg} ${theme.bulletBorder}`}
                        >
                          <span
                            className={`w-8 h-8 rounded-xl bg-gradient-to-br ${theme.badgeGrad} text-xs sm:text-sm font-extrabold grid place-items-center shrink-0 mt-0.5 tabular-nums shadow-sm`}
                          >
                            {i + 1}
                          </span>
                          <span className="leading-relaxed">
                            <ArabicText text={b} />
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {/* Reveal Card */}
                  {slide.revealCard && (
                    <div className="rounded-2xl bg-gradient-to-br from-indigo-50 via-sky-50 to-white border-2 border-indigo-200/90 p-4 space-y-2.5 shadow-sm">
                      <p className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-700">
                        Tebak-Tebakan Kelas
                      </p>
                      <p className="text-sm sm:text-base font-bold text-slate-900">
                        <ArabicText text={slide.revealCard.question} />
                      </p>
                      {isRevealed ? (
                        <div className="rounded-xl bg-emerald-100 border border-emerald-300 px-3.5 py-2.5 text-sm font-bold text-emerald-900">
                          <ArabicText text={slide.revealCard.answer} />
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedSlides((prev) => ({ ...prev, [slide.id]: true }))
                          }
                          className="h-9 px-4 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 hover:brightness-105 text-white font-bold text-xs transition shadow-sm"
                        >
                          Lihat Jawaban
                        </button>
                      )}
                    </div>
                  )}

                  {/* Interactive Mini Quiz */}
                  {slide.quiz && (
                    <div className="rounded-2xl bg-gradient-to-br from-indigo-50/70 via-white to-pink-50/60 border-2 border-indigo-200 p-4 sm:p-5 space-y-4 shadow-sm">
                      <p className="text-lg sm:text-xl font-extrabold text-[#0b1f3a] leading-snug">
                        <ArabicText text={slide.quiz.question} />
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {slide.quiz.options.map((opt, idx) => {
                          const isSelected = pickedQuizIdx === idx;
                          const isRight = idx === slide.quiz!.answerIndex;
                          let cls =
                            "bg-white border-slate-200 text-slate-900 hover:border-indigo-400 hover:bg-indigo-50";
                          if (quizAnswered) {
                            if (isRight) {
                              cls =
                                "bg-emerald-100 border-emerald-500 text-emerald-950 font-bold shadow-sm";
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
                              className={`rounded-2xl border-2 p-3.5 text-left text-sm sm:text-base flex items-center gap-3 transition ${cls}`}
                            >
                              <span className="w-7 h-7 rounded-xl bg-white border border-slate-300 text-xs font-extrabold text-slate-800 grid place-items-center shrink-0">
                                {String.fromCharCode(65 + idx)}
                              </span>
                              <span className="flex-1">
                                <ArabicText text={opt} />
                              </span>
                              {quizAnswered && isRight && (
                                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                              )}
                              {quizAnswered && isSelected && !isRight && (
                                <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                      {quizAnswered && (
                        <div
                          className={`rounded-xl p-3.5 sm:p-4 text-sm font-medium border flex flex-col sm:flex-row sm:items-start justify-between gap-3 ${
                            quizCorrect
                              ? "bg-emerald-50 border-emerald-300 text-emerald-900"
                              : "bg-amber-50 border-amber-300 text-amber-950"
                          }`}
                        >
                          <div>
                            <strong className="font-extrabold">
                              {quizCorrect ? "Hebat! Jawaban tepat. " : "Hampir tepat! "}
                            </strong>
                            {slide.quiz.explanation}
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setQuizAnswers((prev) => {
                                const next = { ...prev };
                                delete next[slide.id];
                                return next;
                              })
                            }
                            className="h-8 px-3 rounded-full bg-white border border-slate-300 hover:border-indigo-400 text-slate-800 text-xs font-bold inline-flex items-center gap-1 shrink-0 whitespace-nowrap transition"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Ulangi</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Interactive Lesson Reflection Card */}
                  {slide.kind === "refleksi" && slide.reflection && (
                    <div className="space-y-4">
                      {/* Inti Materi Hari Ini */}
                      <div className="rounded-2xl bg-gradient-to-r from-amber-50 via-white to-rose-50 border-2 border-amber-200/90 p-4 sm:p-5 shadow-sm">
                        <div className="text-[11px] font-extrabold uppercase tracking-wider text-amber-800 mb-1.5 flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                          <span>Inti Materi Hari Ini</span>
                        </div>
                        <p className="text-base sm:text-lg font-extrabold text-slate-900 leading-snug">
                          <ArabicText text={slide.reflection.coreTakeaway} />
                        </p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                        {/* Yang Bisa Kita Pelajari */}
                        <div className="rounded-2xl bg-white/95 border-2 border-emerald-200/90 p-4 space-y-2.5 shadow-sm">
                          <div className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 flex items-center gap-1.5">
                            <Lightbulb className="w-3.5 h-3.5" />
                            <span>Yang Bisa Kita Pelajari</span>
                          </div>
                          <ul className="space-y-2">
                            {slide.reflection.learnablePoints.map((pt, idx) => (
                              <li key={idx} className="flex items-start gap-2.5 text-sm sm:text-[15px] text-slate-800 leading-snug">
                                <span className="w-6 h-6 rounded-lg bg-emerald-500 text-white text-xs font-extrabold grid place-items-center shrink-0 mt-0.5 tabular-nums">
                                  {idx + 1}
                                </span>
                                <span>
                                  <ArabicText text={pt} />
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        {/* Pertanyaan Refleksi Singkat */}
                        <div className="rounded-2xl bg-white/95 border-2 border-rose-200/90 p-4 space-y-2.5 shadow-sm">
                          <div className="text-[11px] font-extrabold uppercase tracking-wider text-rose-700 flex items-center gap-1.5">
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>Pertanyaan Refleksi Singkat</span>
                          </div>
                          <ul className="space-y-2">
                            {slide.reflection.questions.map((q, idx) => (
                              <li
                                key={idx}
                                className="rounded-xl bg-rose-50/80 border border-rose-200/80 px-3 py-2 text-sm sm:text-[15px] font-semibold text-slate-900 leading-snug"
                              >
                                <ArabicText text={q} />
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      {/* Interactive Student Mood Check */}
                      <div className="rounded-2xl bg-white/95 border-2 border-indigo-200/80 p-4 space-y-3 shadow-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-800">
                            Bagaimana Perasaan Belajarmu Hari Ini?
                          </span>
                          {pickedMoodIdx !== undefined && (
                            <span className="text-xs font-bold text-emerald-700">
                              {pickedMoodIdx === 2
                                ? "Hebat! Terus semangat belajar ya!"
                                : pickedMoodIdx === 1
                                  ? "Bagus! Sedikit lagi pasti makin mahir!"
                                  : "Tidak apa-apa, yuk tanya Bu/Pak Guru bagian yang belum jelas!"}
                            </span>
                          )}
                        </div>
                        <div className="grid grid-cols-3 gap-2.5">
                          {(
                            [
                              { idx: 0, label: "Perlu Diulang", Icon: Frown, activeCls: "bg-rose-100 border-rose-400 text-rose-900", iconCls: "text-rose-600" },
                              { idx: 1, label: "Cukup Paham", Icon: Meh, activeCls: "bg-amber-100 border-amber-400 text-amber-900", iconCls: "text-amber-600" },
                              { idx: 2, label: "Paham Sekali!", Icon: Smile, activeCls: "bg-emerald-100 border-emerald-500 text-emerald-900", iconCls: "text-emerald-600" },
                            ] as const
                          ).map(({ idx, label, Icon: MoodIcon, activeCls, iconCls }) => {
                            const active = pickedMoodIdx === idx;
                            return (
                              <button
                                key={idx}
                                type="button"
                                onClick={() =>
                                  setReflectionMoods((prev) => ({ ...prev, [slide.id]: idx }))
                                }
                                className={`rounded-xl border-2 px-3 py-2.5 flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-bold transition cursor-pointer ${
                                  active
                                    ? `${activeCls} shadow-sm scale-[1.01]`
                                    : "bg-slate-50 border-slate-200 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/40"
                                }`}
                              >
                                <MoodIcon className={`w-5 h-5 shrink-0 ${active ? iconCls : "text-slate-500"}`} />
                                <span className="text-center leading-tight">{label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Aksi Kecil di Rumah */}
                      {slide.reflection.actionChallenge && (
                        <div className="rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white px-4 py-3 flex items-center gap-3 shadow-sm">
                          <span className="w-8 h-8 rounded-xl bg-white/20 grid place-items-center shrink-0">
                            <Heart className="w-4 h-4 text-white" />
                          </span>
                          <div className="min-w-0">
                            <div className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-100">
                              Aksi Kecil di Rumah
                            </div>
                            <div className="text-sm font-bold leading-snug">
                              <ArabicText text={slide.reflection.actionChallenge} />
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Rich Visual Showcase Column */}
                {hasRichVisual && (
                  <div className="lg:col-span-7 space-y-4">
                    {labMeta && (
                      <div className="rounded-3xl border border-slate-200/90 bg-white overflow-hidden shadow-[0_14px_34px_-16px_rgba(15,23,42,0.28)]">
                        <div
                          className={`px-4 py-2.5 bg-gradient-to-r ${theme.showcaseBar} text-white flex items-center justify-between gap-2`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-2.5 h-2.5 rounded-full bg-amber-300 shrink-0" />
                            <span className="text-[11px] font-extrabold uppercase tracking-wider truncate">
                              {labMeta.badge} · {labMeta.label}
                            </span>
                          </div>
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/15 shrink-0">
                            Interaktif
                          </span>
                        </div>
                        {labMeta.id === "tata_surya" && <TataSurya3DLab compact />}
                        {labMeta.id === "bangun_ruang" && <BangunRuang3DLab compact />}
                        {labMeta.id === "siklus_air" && (
                          <div className="p-3 sm:p-4 bg-gradient-to-br from-sky-50/80 to-cyan-50/40">
                            <SiklusAirLab />
                          </div>
                        )}
                        {labMeta.id === "pecahan_visual" && (
                          <div className="p-3 sm:p-4 bg-gradient-to-br from-indigo-50/60 to-sky-50/40">
                            <PecahanVisualLab />
                          </div>
                        )}
                        {labMeta.id === "rantai_makanan" && (
                          <div className="p-3 sm:p-4 bg-gradient-to-br from-emerald-50/60 to-amber-50/40">
                            <RantaiMakananLab />
                          </div>
                        )}
                        {labMeta.id === "ekosistem_air" && (
                          <div className="p-3 sm:p-4 bg-gradient-to-br from-cyan-50/70 to-blue-50/40">
                            <EkosistemAirLab />
                          </div>
                        )}
                        {labMeta.id === "pancasila_interaktif" && (
                          <div className="p-3 sm:p-4 bg-gradient-to-br from-amber-50/60 to-rose-50/40">
                            <PancasilaLab />
                          </div>
                        )}
                        {labMeta.id === "kalimat_spok" && (
                          <div className="p-3 sm:p-4 bg-gradient-to-br from-violet-50/60 to-sky-50/40">
                            <KalimatSpokLab />
                          </div>
                        )}
                        {labMeta.id === "gerak_dasar" && <GerakDasarPjokLab />}
                        {labMeta.id === "pjok_pencak_silat" && <PencakSilat3DLab />}
                        {labMeta.id === "pjok_voli_3d" && (
                          <Pjok2Host mode="lapangan" initialSport="bola_voli" standaloneSportOnly />
                        )}
                        {labMeta.id === "pjok_sepak_bola_3d" && (
                          <Pjok2Host mode="lapangan" initialSport="sepak_bola" standaloneSportOnly />
                        )}
                        {labMeta.id === "pjok_basket_3d" && (
                          <Pjok2Host mode="lapangan" initialSport="bola_basket" standaloneSportOnly />
                        )}
                        {labMeta.id === "pjok_badminton_3d" && (
                          <Pjok2Host mode="lapangan" initialSport="bulu_tangkis" standaloneSportOnly />
                        )}
                        {labMeta.id === "pjok_atletik_3d" && (
                          <Pjok2Host mode="lapangan" initialSport="atletik" standaloneSportOnly />
                        )}
                        {labMeta.id === "pjok_senam_3d" && (
                          <Pjok2Host mode="lapangan" initialSport="senam_lantai" standaloneSportOnly />
                        )}
                        {labMeta.id === "pjok_permainan" && (
                          <div className="p-3 sm:p-4">
                            <PermainanOlahragaPjokLab />
                          </div>
                        )}
                        {labMeta.id === "pjok_kebugaran" && (
                          <div className="p-3 sm:p-4">
                            <KebugaranKesehatanPjokLab />
                          </div>
                        )}
                        {labMeta.id === "urutan_wudu" && (
                          <div className="p-3 sm:p-4">
                            <UrutanWuduLab />
                          </div>
                        )}
                      </div>
                    )}

                    {animatedSvgUrl && (
                      <figure className="rounded-3xl bg-white border border-indigo-200 overflow-hidden shadow-md">
                        <div className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-[11px] font-bold">
                          Ilustrasi Animasi AI · {slide.title}
                        </div>
                        <div className="p-3">
                          <img
                            src={animatedSvgUrl}
                            alt={`Ilustrasi animasi ${slide.title}`}
                            className="w-full h-auto max-h-[380px] rounded-2xl mx-auto block"
                          />
                        </div>
                      </figure>
                    )}

                    {simEmbedUrl && (
                      <div className="rounded-3xl overflow-hidden border border-emerald-300 bg-white shadow-md">
                        <div className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 flex items-center justify-between gap-2 text-xs font-bold text-white">
                          <span>Simulasi Interaktif: {slide.simTitle || slide.title}</span>
                          <a
                            href={simEmbedUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[11px] underline text-emerald-100 shrink-0"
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
                      <div className="rounded-3xl border border-slate-200/90 bg-white overflow-hidden shadow-[0_14px_34px_-16px_rgba(15,23,42,0.25)]">
                        <div
                          className={`px-4 py-2.5 bg-gradient-to-r ${theme.showcaseBar} text-white flex items-center justify-between gap-2`}
                        >
                          <span className="text-[11px] font-extrabold uppercase tracking-wider truncate">
                            Diagram Interaktif · {slide.title}
                          </span>
                        </div>
                        <div className="p-3 sm:p-4 bg-gradient-to-br from-slate-50 to-sky-50/40">
                          <AnimatedFlowDiagram
                            title={`Alur: ${slide.title}`}
                            steps={slide.flowSteps}
                            initialLayout={slide.sceneLayout || "process"}
                          />
                        </div>
                      </div>
                    )}

                    {videoEmbed && (
                      <div className="rounded-3xl overflow-hidden border border-slate-200 bg-black shadow-md">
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
                            <span>Cek ikon speaker jika suara video belum terdengar.</span>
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
                      <figure className="rounded-3xl bg-white border border-slate-200 p-3 shadow-md space-y-2">
                        <img
                          src={imageUrl}
                          alt={slide.imageCaption || slide.title}
                          className="w-full max-h-[380px] object-contain rounded-2xl mx-auto"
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
            </div>
          )}
        </div>
      </main>

      {/* Pinned Bottom Dock: Always 100% Visible (Zero Clipping!) */}
      <footer className="relative z-20 shrink-0 bg-white/95 backdrop-blur-xl border-t border-slate-200/90 shadow-[0_-10px_30px_-14px_rgba(15,23,42,0.18)] px-3 sm:px-6 py-2.5">
        <div className="max-w-[1400px] mx-auto flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {showGuru ? (
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <div className="shrink-0 hidden sm:block -my-2">
                <TeacherAvatar style={avatarStyle} pose={avatarPose} size="sm" />
              </div>
              <div className="flex-1 min-w-0 rounded-2xl bg-gradient-to-r from-sky-50/90 via-white to-indigo-50/60 border border-sky-200/90 px-3.5 py-2 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xs font-extrabold text-[#0b5ed7]">{teacherName}</span>
                    {voiceEngine === "ai" && (
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                        Suara AI Alami
                      </span>
                    )}
                    {voiceEngine === "fallback" && (
                      <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">
                        Suara Browser Cadangan
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    {narrationIsLong && (
                      <button
                        type="button"
                        onClick={() => setExpandNarration((v) => !v)}
                        className="h-7 px-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold inline-flex items-center gap-0.5 transition"
                      >
                        {expandNarration ? (
                          <>
                            <ChevronDown className="w-3 h-3" />
                            <span>Ringkas</span>
                          </>
                        ) : (
                          <>
                            <ChevronUp className="w-3 h-3" />
                            <span>Teks</span>
                          </>
                        )}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={togglePauseSpeech}
                      className="h-7 px-3 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:brightness-105 text-white text-[11px] font-bold inline-flex items-center gap-1.5 transition shadow-sm"
                    >
                      {isLoadingAudio ? (
                        <>
                          <Loader2 className="w-3 h-3 animate-spin" />
                          <span>Menyiapkan...</span>
                        </>
                      ) : isSpeaking && !isPaused ? (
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
                    {(isSpeaking || isPaused || isLoadingAudio) && (
                      <button
                        type="button"
                        onClick={stopSpeech}
                        className="h-7 px-2.5 rounded-full bg-slate-200 hover:bg-slate-300 text-slate-800 text-[11px] font-semibold inline-flex items-center gap-1 transition"
                      >
                        <Square className="w-3 h-3" />
                        <span>Stop</span>
                      </button>
                    )}
                  </div>
                </div>
                <p
                  className={`text-xs sm:text-[13px] text-slate-700 leading-snug ${
                    expandNarration ? "max-h-28 overflow-y-auto pr-1" : "line-clamp-2"
                  }`}
                >
                  {slide.narration}
                </p>
              </div>
            </div>
          ) : (
            <div />
          )}

          {/* Crisp Navigation Buttons */}
          <div className="flex items-center justify-end gap-2 shrink-0">
            <span className="hidden xl:inline-flex items-center gap-1 text-[10px] font-mono text-slate-500 mr-1">
              <kbd className="px-1.5 py-0.5 rounded border border-slate-300 bg-slate-50">←</kbd>
              <kbd className="px-1.5 py-0.5 rounded border border-slate-300 bg-slate-50">→</kbd>
            </span>
            <button
              type="button"
              disabled={slideIdx === 0}
              onClick={goPrev}
              className="h-10 px-4 rounded-full bg-white border border-slate-300 hover:border-[#09152b] text-[#09152b] font-bold text-xs sm:text-sm inline-flex items-center gap-1 disabled:opacity-40 transition whitespace-nowrap shrink-0"
            >
              <ChevronLeft className="w-4 h-4 shrink-0" />
              <span>Sebelumnya</span>
            </button>
            <button
              type="button"
              disabled={slideIdx >= total - 1}
              onClick={goNext}
              className="h-10 px-5 rounded-full bg-gradient-to-r from-[#09152b] to-[#1d4ed8] hover:brightness-110 text-white font-bold text-xs sm:text-sm inline-flex items-center gap-1 disabled:opacity-40 transition shadow-sm whitespace-nowrap shrink-0"
            >
              <span>Berikutnya</span>
              <ChevronRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>
      </footer>

      {/* Draggable & Resizable Transparent 3D Teacher Video Presenter */}
      {showGuru && (
        <FloatingTeacherPresenter
          avatarStyle={avatarStyle}
          isTalking={(isSpeaking || isLoadingAudio) && !isPaused}
          onChangeAvatar={(next) => {
            stopSpeech();
            setAvatarStyle(next);
          }}
          onHide={() => setShowGuru(false)}
          storageKey="lentera_slide_presenter_guru_v1"
          defaultScale={1.0}
          bottomClearance={102}
          zIndexClass="z-40"
        />
      )}
    </div>
  );
};
