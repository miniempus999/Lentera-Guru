import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Headphones,
  HelpCircle,
  Loader2,
  RotateCcw,
  Save,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { MateriAvatarStyle, UserRole } from "../types";
import { sportAudio } from "../pjok2/lib/sportAudioEngine";
import type { PjokCaborId } from "../utils/pjokMediaStore";
import {
  buildBuiltinVideoNarration,
  canCaptureVideoFrames,
  captureKeyframesFromVideoUrl,
  findActiveSegmentIndex,
  getCachedAiVideoNarration,
  saveCachedAiVideoNarration,
  type VideoNarrationScript,
  type VideoQuizQuestion,
} from "../utils/pjokVideoNarration";
import { getStaticPjokAudioUrl } from "../utils/pjokStaticAudio";
import {
  fetchSharedMediaAudio,
  generateAndSaveSharedMediaAudio,
  makeVideoAudioKey,
  normalizeSharedNarrationText,
  type SharedMediaAudioRecord,
} from "../utils/sharedMediaAudio";
import { getSelectedTtsVoice } from "../utils/ttsVoices";
import { FloatingTeacherPresenter } from "./FloatingTeacherPresenter";
import { TtsVoicePreviewModal } from "./TtsVoicePreviewModal";

interface PjokVideoNarratorPlayerProps {
  videoUrl: string;
  title: string;
  fileName: string;
  cabor: PjokCaborId;
  caborLabel: string;
  description?: string;
  userRole?: UserRole;
  getAuthToken?: () => Promise<string | null>;
  onNotify?: (text: string, type?: "success" | "error" | "info") => void;
}

const VOICE_OPTIONS: Array<{ id: MateriAvatarStyle; label: string }> = [
  { id: "guru_pjok", label: "PJOK" },
  { id: "pak_guru", label: "Pak Guru" },
  { id: "bu_guru", label: "Bu Guru" },
];

type SyncPhaseState = "idle" | "loading" | "playing" | "holding";
const QUIZ_LETTERS = ["A", "B", "C"] as const;

export const PjokVideoNarratorPlayer: React.FC<PjokVideoNarratorPlayerProps> = ({
  videoUrl,
  title,
  fileName,
  cabor,
  caborLabel,
  description,
  userRole,
  getAuthToken,
  onNotify,
}) => {
  const isSuperAdmin = userRole === "superadmin";
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const autoAiAttemptedRef = useRef<boolean>(false);

  // Phase-lock synchronization refs (prevents video from racing ahead of AI voice)
  const syncTokenRef = useRef<number>(0);
  const lockedSegIdxRef = useRef<number>(-1);
  const waitingForVoiceRef = useRef<boolean>(false);
  const holdingAtEndRef = useRef<boolean>(false);
  const syncPausedRef = useRef<boolean>(false);
  const programmaticSeekRef = useRef<boolean>(false);
  const programmaticPlayRef = useRef<boolean>(false);
  const seekGuardTimerRef = useRef<number | null>(null);
  const autoNarrateRef = useRef<boolean>(true);
  const scriptSegmentsRef = useRef<VideoNarrationScript["segments"]>([]);

  const cacheKey = useMemo(
    () => `${cabor}:${(fileName || title).toLowerCase().trim()}`,
    [cabor, fileName, title]
  );

  const staticAudioRef = useRef<HTMLAudioElement | null>(null);
  const staticAudioDurationRef = useRef<number>(0);
  const staticAudioUrl = useMemo(
    () => getStaticPjokAudioUrl(fileName, title),
    [fileName, title]
  );
  const videoAudioKey = useMemo(
    () => makeVideoAudioKey(cabor, fileName, title),
    [cabor, fileName, title]
  );

  const [script, setScript] = useState<VideoNarrationScript>(() => {
    const builtin = buildBuiltinVideoNarration(title, fileName, cabor, caborLabel);
    if (getStaticPjokAudioUrl(fileName, title)) {
      return builtin;
    }
    const cached = getCachedAiVideoNarration(cacheKey);
    if (cached) {
      return {
        ...cached,
        quiz: cached.quiz && cached.quiz.length > 0 ? cached.quiz : builtin.quiz,
      };
    }
    return builtin;
  });
  const [activeSegIdx, setActiveSegIdx] = useState<number>(0);
  const [autoNarrate, setAutoNarrate] = useState<boolean>(true);
  const [showFloatingGuru, setShowFloatingGuru] = useState<boolean>(true);
  const [voiceStyle, setVoiceStyle] = useState<MateriAvatarStyle>("guru_pjok");
  const [voicePrefRev, setVoicePrefRev] = useState<number>(0);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [videoDuration, setVideoDuration] = useState<number>(0);
  const [voiceModalOpen, setVoiceModalOpen] = useState<boolean>(false);
  const [syncState, setSyncState] = useState<SyncPhaseState>("idle");
  const [sharedLoaded, setSharedLoaded] = useState<boolean>(false);
  const [sharedChecked, setSharedChecked] = useState<boolean>(false);
  const [cloudAudio, setCloudAudio] = useState<SharedMediaAudioRecord | null>(null);
  const [isSavingMp3, setIsSavingMp3] = useState<boolean>(false);
  const [quizOpen, setQuizOpen] = useState<boolean>(false);
  const [quizIdx, setQuizIdx] = useState<number>(0);
  const [quizSelected, setQuizSelected] = useState<number | null>(null);
  const [quizCorrectCount, setQuizCorrectCount] = useState<number>(0);
  const [quizFinished, setQuizFinished] = useState<boolean>(false);
  const [engineInfo, setEngineInfo] = useState<{
    engine: "ai" | "browser" | null;
    code?: string;
    message?: string;
  }>({ engine: null });

  const quizItemsRef = useRef<VideoQuizQuestion[]>([]);
  const quizSectionRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    quizItemsRef.current = script.quiz || [];
  }, [script.quiz]);

  useEffect(() => {
    autoNarrateRef.current = autoNarrate;
  }, [autoNarrate]);

  useEffect(() => {
    scriptSegmentsRef.current = script.segments;
  }, [script.segments]);

  const fullNarrationText = useMemo(
    () =>
      normalizeSharedNarrationText(
        script.segments
          .map((s) => s.text.trim())
          .filter(Boolean)
          .join(" ")
      ),
    [script.segments]
  );

  const cloudAudioMatches = Boolean(
    cloudAudio &&
      cloudAudio.audioKey === videoAudioKey &&
      fullNarrationText.length > 0 &&
      cloudAudio.text === fullNarrationText
  );

  const activeMp3Url = cloudAudioMatches
    ? cloudAudio!.blobUrl
    : staticAudioUrl && voiceStyle === "guru_pjok" && script.source !== "ai"
      ? staticAudioUrl
      : null;

  const useStaticAudio = Boolean(activeMp3Url);
  const useStaticAudioRef = useRef<boolean>(useStaticAudio);
  useEffect(() => {
    useStaticAudioRef.current = useStaticAudio;
  }, [useStaticAudio]);

  useEffect(() => {
    staticAudioDurationRef.current = 0;
  }, [activeMp3Url]);

  const stopStaticAudio = useCallback(() => {
    const a = staticAudioRef.current;
    if (a) {
      try {
        a.pause();
      } catch {
        // ignore
      }
    }
    const v = videoRef.current;
    if (v && v.playbackRate !== 1) {
      try {
        v.playbackRate = 1;
      } catch {
        // ignore
      }
    }
  }, []);

  const syncStaticPlaybackRate = useCallback(() => {
    const v = videoRef.current;
    const a = staticAudioRef.current;
    if (!v || !a || !useStaticAudioRef.current || !autoNarrateRef.current) return;
    const vDur = Number.isFinite(v.duration) && v.duration > 0 ? v.duration : 0;
    const aDur =
      staticAudioDurationRef.current > 0
        ? staticAudioDurationRef.current
        : Number.isFinite(a.duration) && a.duration > 0
          ? a.duration
          : 0;
    if (vDur > 0 && aDur > 0) {
      const rate = aDur > vDur ? Math.max(0.6, vDur / aDur) : 1;
      try {
        if (Math.abs(v.playbackRate - rate) > 0.01) {
          v.playbackRate = rate;
        }
      } catch {
        // ignore
      }
    }
  }, []);

  const syncStaticAudioTimeToVideo = useCallback(() => {
    const v = videoRef.current;
    const a = staticAudioRef.current;
    if (!v || !a || !useStaticAudioRef.current) return;
    const vDur = Number.isFinite(v.duration) && v.duration > 0 ? v.duration : 0;
    const aDur =
      staticAudioDurationRef.current > 0
        ? staticAudioDurationRef.current
        : Number.isFinite(a.duration) && a.duration > 0
          ? a.duration
          : 0;
    if (vDur > 0 && aDur > 0) {
      const target = Math.max(0, Math.min(aDur - 0.05, (v.currentTime / vDur) * aDur));
      if (Math.abs(a.currentTime - target) > 0.35) {
        try {
          a.currentTime = target;
        } catch {
          // ignore
        }
      }
    }
  }, []);

  const playStaticAudioForVideo = useCallback(
    (forceSyncTime = false) => {
      const a = staticAudioRef.current;
      const v = videoRef.current;
      if (!a || !v || !useStaticAudioRef.current || !autoNarrateRef.current) return;
      syncStaticPlaybackRate();
      if (forceSyncTime) {
        syncStaticAudioTimeToVideo();
      }
      const p = a.play();
      if (p && typeof p.catch === "function") {
        p.catch(() => {
          // Autoplay blocked until user interaction
        });
      }
      setEngineInfo({ engine: "ai" });
    },
    [syncStaticPlaybackRate, syncStaticAudioTimeToVideo]
  );

  const clearSyncState = useCallback(
    (stopAudio: boolean) => {
      syncTokenRef.current += 1;
      waitingForVoiceRef.current = false;
      holdingAtEndRef.current = false;
      syncPausedRef.current = false;
      if (seekGuardTimerRef.current !== null) {
        window.clearTimeout(seekGuardTimerRef.current);
        seekGuardTimerRef.current = null;
      }
      programmaticSeekRef.current = false;
      if (stopAudio) {
        stopStaticAudio();
        sportAudio.stopSpeech();
      }
      setSyncState("idle");
    },
    [stopStaticAudio]
  );

  const safeSeekVideo = useCallback((el: HTMLVideoElement, targetSec: number) => {
    if (!Number.isFinite(el.duration) || el.duration <= 0) return;
    const clamped = Math.max(0, Math.min(el.duration - 0.05, targetSec));
    if (Math.abs(el.currentTime - clamped) <= 0.08) return;
    programmaticSeekRef.current = true;
    if (seekGuardTimerRef.current !== null) {
      window.clearTimeout(seekGuardTimerRef.current);
    }
    seekGuardTimerRef.current = window.setTimeout(() => {
      programmaticSeekRef.current = false;
      seekGuardTimerRef.current = null;
    }, 280);
    try {
      el.currentTime = clamped;
    } catch {
      programmaticSeekRef.current = false;
    }
  }, []);

  const safePlayVideo = useCallback((el: HTMLVideoElement) => {
    syncPausedRef.current = false;
    programmaticPlayRef.current = true;
    const playPromise = el.play();
    if (playPromise && typeof playPromise.then === "function") {
      playPromise
        .catch(() => {
          programmaticPlayRef.current = false;
        })
        .finally(() => {
          window.setTimeout(() => {
            programmaticPlayRef.current = false;
          }, 120);
        });
    } else {
      window.setTimeout(() => {
        programmaticPlayRef.current = false;
      }, 120);
    }
  }, []);

  const safePauseVideoForSync = useCallback((el: HTMLVideoElement) => {
    if (el.paused) {
      syncPausedRef.current = true;
      return;
    }
    syncPausedRef.current = true;
    el.pause();
  }, []);

  const speakQuizQuestion = useCallback(
    (q: VideoQuizQuestion | undefined) => {
      if (!q) return;
      const choicesText = q.options
        .map((opt, i) => `${QUIZ_LETTERS[i] || i + 1}: ${opt}`)
        .join(". ");
      sportAudio.setAvatarStyle(voiceStyle);
      sportAudio.speak(`${q.question} ${choicesText}.`, { force: true });
    },
    [voiceStyle]
  );

  const openQuizAt = useCallback(
    (startIndex = 0, shouldSpeak = true) => {
      const items = quizItemsRef.current;
      if (!items.length) return;
      const safeIdx = Math.max(0, Math.min(items.length - 1, startIndex));
      clearSyncState(true);
      if (videoRef.current && !videoRef.current.paused) {
        videoRef.current.pause();
      }
      setQuizOpen(true);
      setQuizIdx(safeIdx);
      setQuizSelected(null);
      setQuizFinished(false);
      if (safeIdx === 0) setQuizCorrectCount(0);
      setShowFloatingGuru(true);
      window.setTimeout(() => {
        quizSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }, 60);
      if (shouldSpeak) {
        speakQuizQuestion(items[safeIdx]);
      }
    },
    [clearSyncState, speakQuizQuestion]
  );

  // Core stage-locked playback helper: keeps video frame, active pill, and AI voice on the same stage
  const startSyncedSegment = useCallback(
    (
      idx: number,
      opts?: {
        seekToStart?: boolean;
        resumeVideo?: boolean;
        segmentsOverride?: VideoNarrationScript["segments"];
      }
    ) => {
      const segments = opts?.segmentsOverride ?? scriptSegmentsRef.current;
      const seg = segments[idx];
      if (!seg) return;

      const token = ++syncTokenRef.current;
      const el = videoRef.current;
      const hasDuration = Boolean(el && Number.isFinite(el.duration) && el.duration > 0);
      const startSec = hasDuration && el ? (el.duration * seg.startPct) / 100 : 0;

      lockedSegIdxRef.current = idx;
      setActiveSegIdx(idx);
      waitingForVoiceRef.current = true;
      holdingAtEndRef.current = false;
      setShowFloatingGuru(true);

      if (el && opts?.seekToStart && hasDuration) {
        safeSeekVideo(el, startSec);
      }

      if (useStaticAudioRef.current) {
        waitingForVoiceRef.current = false;
        holdingAtEndRef.current = false;
        if (el) {
          syncStaticPlaybackRate();
          if (opts?.resumeVideo ?? autoNarrateRef.current) {
            safePlayVideo(el);
            playStaticAudioForVideo(true);
            setSyncState("playing");
          } else {
            syncStaticAudioTimeToVideo();
            setSyncState("idle");
          }
        }
        return;
      }

      sportAudio.setAvatarStyle(voiceStyle);
      const shouldSyncVideo = Boolean(opts?.resumeVideo ?? autoNarrateRef.current);
      const cached = sportAudio.isCached(seg.text);

      if (el && shouldSyncVideo) {
        if (!cached) {
          // Wait briefly on this stage's frame until AI audio is ready so video never runs ahead
          setSyncState("loading");
          safePauseVideoForSync(el);
        } else {
          setSyncState("playing");
          safePlayVideo(el);
        }
      } else {
        setSyncState(cached ? "playing" : "loading");
      }

      sportAudio.speak(seg.text, {
        force: true,
        onStart: () => {
          if (syncTokenRef.current !== token) return;
          setSyncState("playing");
          const currentEl = videoRef.current;
          if (currentEl && shouldSyncVideo && currentEl.paused && syncPausedRef.current) {
            safePlayVideo(currentEl);
          }
        },
        onEnd: () => {
          if (syncTokenRef.current !== token) return;
          waitingForVoiceRef.current = false;
          const wasHolding = holdingAtEndRef.current;
          const currentEl = videoRef.current;
          holdingAtEndRef.current = false;

          if (!autoNarrateRef.current) {
            syncPausedRef.current = false;
            setSyncState("idle");
            return;
          }

          const latestSegments = scriptSegmentsRef.current;
          const nextIdx = idx + 1;

          if (wasHolding || currentEl?.ended) {
            if (nextIdx < latestSegments.length) {
              // Automatically advance BOTH video and AI voice to the next stage together
              startSyncedSegment(nextIdx, {
                seekToStart: true,
                resumeVideo: true,
                segmentsOverride: latestSegments,
              });
            } else {
              syncPausedRef.current = false;
              setSyncState("idle");
              if (quizItemsRef.current.length > 0) {
                openQuizAt(0, true);
              }
            }
            return;
          }

          // Voice finished early while video is still playing inside this stage
          setSyncState("idle");
        },
      });
    },
    [
      voiceStyle,
      safePauseVideoForSync,
      safePlayVideo,
      safeSeekVideo,
      openQuizAt,
      syncStaticPlaybackRate,
      syncStaticAudioTimeToVideo,
      playStaticAudioForVideo,
    ]
  );

  // Reset script & sync state when switching to another video
  useEffect(() => {
    clearSyncState(true);
    staticAudioDurationRef.current = 0;
    const builtin = buildBuiltinVideoNarration(title, fileName, cabor, caborLabel);
    if (staticAudioUrl) {
      setScript(builtin);
    } else {
      const cached = getCachedAiVideoNarration(cacheKey);
      setScript(
        cached
          ? {
              ...cached,
              quiz: cached.quiz && cached.quiz.length > 0 ? cached.quiz : builtin.quiz,
            }
          : builtin
      );
    }
    setActiveSegIdx(0);
    setVideoDuration(0);
    setQuizOpen(false);
    setQuizIdx(0);
    setQuizSelected(null);
    setQuizCorrectCount(0);
    setQuizFinished(false);
    setSharedLoaded(false);
    setSharedChecked(false);
    lockedSegIdxRef.current = -1;
    autoAiAttemptedRef.current = false;
  }, [cacheKey, title, fileName, cabor, caborLabel, staticAudioUrl, clearSyncState]);

  // Check shared server/Firestore narration & quiz first so all admin/teacher accounts see the same content automatically
  useEffect(() => {
    if (!getAuthToken || staticAudioUrl) {
      setSharedChecked(true);
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const token = await getAuthToken();
        if (cancelled) return;
        if (!token) {
          setSharedChecked(true);
          return;
        }
        const params = new URLSearchParams({
          cabor,
          fileName: fileName || "",
          title: title || "",
        });
        const res = await fetch(`/api/pjok/video-narration?${params.toString()}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (cancelled) return;
        const data = (await res.json().catch(() => null)) as {
          ok?: boolean;
          found?: boolean;
          narration?: {
            title?: string;
            segments?: VideoNarrationScript["segments"];
            quiz?: VideoQuizQuestion[];
            updatedAt?: string;
          };
        } | null;

        if (
          res.ok &&
          data?.ok &&
          data.found &&
          data.narration?.segments &&
          data.narration.segments.length >= 2
        ) {
          const builtinFallback = buildBuiltinVideoNarration(title, fileName, cabor, caborLabel);
          const sharedScript: VideoNarrationScript = {
            title: data.narration.title || title,
            source: "ai",
            segments: data.narration.segments,
            quiz:
              Array.isArray(data.narration.quiz) && data.narration.quiz.length > 0
                ? data.narration.quiz
                : builtinFallback.quiz,
            updatedAt: data.narration.updatedAt,
          };
          setScript(sharedScript);
          saveCachedAiVideoNarration(cacheKey, sharedScript);
          setSharedLoaded(true);
        }
      } catch {
        // Ignore network errors and keep local/builtin narration
      } finally {
        if (!cancelled) setSharedChecked(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [getAuthToken, cabor, fileName, title, caborLabel, cacheKey, staticAudioUrl]);

  // Check permanent SuperAdmin-saved MP3 in Firestore so all 22 schools play with zero delay & zero quota
  useEffect(() => {
    setCloudAudio(null);
    if (!getAuthToken || !videoAudioKey) return;
    let cancelled = false;
    void fetchSharedMediaAudio(videoAudioKey, getAuthToken).then((record) => {
      if (!cancelled && record) {
        setCloudAudio(record);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [videoAudioKey, getAuthToken]);

  const handleSaveSharedMp3 = useCallback(async () => {
    if (!isSuperAdmin || !getAuthToken || isSavingMp3) return;
    if (!fullNarrationText) {
      onNotify?.("Naskah narasi video belum tersedia untuk disimpan.", "info");
      return;
    }
    setIsSavingMp3(true);
    try {
      const selectedVoice = getSelectedTtsVoice(voiceStyle);
      const { savedToCloud, audio } = await generateAndSaveSharedMediaAudio(
        {
          audioKey: videoAudioKey,
          kind: "video",
          title: title || fileName || "Video PJOK",
          text: fullNarrationText,
          voice: selectedVoice,
        },
        getAuthToken
      );
      setCloudAudio(audio);
      staticAudioDurationRef.current = 0;
      onNotify?.(
        savedToCloud
          ? "Audio MP3 tersimpan permanen! Semua sekolah langsung memutar tanpa delay."
          : "Audio MP3 siap di sesi ini, tetapi gagal disimpan ke penyimpanan bersama.",
        savedToCloud ? "success" : "info"
      );
    } catch (err) {
      onNotify?.(
        err instanceof Error ? err.message : "Gagal menyimpan audio MP3 permanen.",
        "error"
      );
    } finally {
      setIsSavingMp3(false);
    }
  }, [isSuperAdmin, getAuthToken, isSavingMp3, fullNarrationText, voiceStyle, videoAudioKey, title, fileName, onNotify]);

  // Configure sportAudio engine and subscribe to speaking state
  useEffect(() => {
    sportAudio.setAuthTokenProvider(getAuthToken ?? null);
    sportAudio.setAvatarStyle(voiceStyle);
    sportAudio.setVoiceEnabled(autoNarrate);
  }, [getAuthToken, voiceStyle, autoNarrate]);

  useEffect(() => {
    const unsubSpeak = sportAudio.subscribeSpeaking((speaking) => {
      setIsSpeaking(speaking);
    });
    const unsubStatus = sportAudio.subscribeEngineStatus((info) => {
      setEngineInfo(info);
    });
    return () => {
      unsubSpeak();
      unsubStatus();
      clearSyncState(true);
    };
  }, [clearSyncState]);

  // Silently preload TTS audio for all stages sequentially so stage transitions have zero lag
  useEffect(() => {
    if (useStaticAudio || !autoNarrate || !getAuthToken || script.segments.length === 0) return;
    let cancelled = false;
    sportAudio.setAvatarStyle(voiceStyle);

    void (async () => {
      for (const seg of script.segments) {
        if (cancelled) return;
        await sportAudio.preload(seg.text);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [useStaticAudio, autoNarrate, getAuthToken, script.segments, voiceStyle, voicePrefRev]);

  const handleAnalyzeWithAi = useCallback(
    async (silentIfNoAuth = false) => {
      if (isAnalyzing) return;
      setIsAnalyzing(true);
      try {
        const token = getAuthToken ? await getAuthToken() : null;
        if (!token) {
          if (!silentIfNoAuth) {
            onNotify?.("Masuk dengan akun guru untuk membaca video dengan AI.", "info");
          }
          return;
        }

        const captured = await captureKeyframesFromVideoUrl(videoUrl, 3);
        const res = await fetch("/api/pjok/video-narrate", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            title,
            fileName,
            cabor,
            durationSec: captured.durationSec || videoDuration || undefined,
            frames: captured.frames,
          }),
        });

        const data = (await res.json().catch(() => null)) as {
          ok?: boolean;
          segments?: Array<{
            id?: string;
            label: string;
            text: string;
            startPct: number;
            endPct: number;
          }>;
          quiz?: VideoQuizQuestion[];
          usedVisualFrames?: boolean;
          error?: string;
        } | null;

        if (!res.ok || !data?.ok || !Array.isArray(data.segments) || data.segments.length === 0) {
          if (!silentIfNoAuth) {
            onNotify?.(
              data?.error || "Gagal membaca video dengan AI. Narasi bawaan tetap aktif.",
              "error"
            );
          }
          return;
        }

        const builtinFallback = buildBuiltinVideoNarration(title, fileName, cabor, caborLabel);
        const validAiQuiz = Array.isArray(data.quiz)
          ? data.quiz.filter(
              (q) => q && typeof q.question === "string" && Array.isArray(q.options) && q.options.length === 3
            )
          : [];

        const nextScript: VideoNarrationScript = {
          title,
          source: "ai",
          segments: data.segments.map((seg, i) => ({
            id: seg.id || `ai_${i}`,
            label: seg.label,
            text: seg.text,
            startPct: seg.startPct,
            endPct: seg.endPct,
          })),
          quiz: validAiQuiz.length > 0 ? validAiQuiz : builtinFallback.quiz,
        };
        setScript(nextScript);
        saveCachedAiVideoNarration(cacheKey, nextScript);
        setSharedLoaded(true);
        clearSyncState(true);
        lockedSegIdxRef.current = -1;
        setActiveSegIdx(0);
        setQuizOpen(false);
        setQuizIdx(0);
        setQuizSelected(null);
        setQuizCorrectCount(0);
        setQuizFinished(false);

        if (!silentIfNoAuth) {
          onNotify?.(
            data.usedVisualFrames
              ? "Narasi AI selesai dibuat dari isi visual video!"
              : "Narasi AI selesai dibuat untuk video ini.",
            "success"
          );
        }

        if (autoNarrateRef.current && videoRef.current && !videoRef.current.paused) {
          startSyncedSegment(0, {
            seekToStart: true,
            resumeVideo: true,
            segmentsOverride: nextScript.segments,
          });
        }
      } catch {
        if (!silentIfNoAuth) {
          onNotify?.("Tidak dapat terhubung ke layanan AI. Menggunakan narasi bawaan.", "error");
        }
      } finally {
        setIsAnalyzing(false);
      }
    },
    [
      isAnalyzing,
      getAuthToken,
      videoUrl,
      title,
      fileName,
      cabor,
      caborLabel,
      videoDuration,
      cacheKey,
      clearSyncState,
      startSyncedSegment,
      onNotify,
    ]
  );

  // For newly uploaded unrecognized videos, wait for shared lookup first, then auto-analyze once with AI
  useEffect(() => {
    if (!sharedChecked || script.source !== "fallback" || autoAiAttemptedRef.current || !getAuthToken) return;
    autoAiAttemptedRef.current = true;
    void handleAnalyzeWithAi(true);
  }, [sharedChecked, script.source, getAuthToken, handleAnalyzeWithAi]);

  const handleVideoLoadedMetadata = () => {
    const el = videoRef.current;
    if (el && Number.isFinite(el.duration) && el.duration > 0) {
      setVideoDuration(el.duration);
      if (useStaticAudioRef.current && autoNarrateRef.current) {
        syncStaticPlaybackRate();
      }
    }
  };

  const handleVideoPlay = () => {
    if (programmaticPlayRef.current) {
      programmaticPlayRef.current = false;
      return;
    }
    if (!autoNarrateRef.current) return;

    if (useStaticAudioRef.current) {
      playStaticAudioForVideo(true);
      setSyncState("playing");
      return;
    }

    const el = videoRef.current;
    const pct =
      el && Number.isFinite(el.duration) && el.duration > 0
        ? (el.currentTime / el.duration) * 100
        : 0;
    const idx = findActiveSegmentIndex(scriptSegmentsRef.current, pct);
    if (idx < 0) return;

    // If user resumed playback during a sync pause on the same stage, keep the current voice running
    if (syncPausedRef.current && waitingForVoiceRef.current && lockedSegIdxRef.current === idx) {
      syncPausedRef.current = false;
      return;
    }

    syncPausedRef.current = false;
    holdingAtEndRef.current = false;

    if (lockedSegIdxRef.current !== idx || !waitingForVoiceRef.current) {
      startSyncedSegment(idx, { seekToStart: false, resumeVideo: true });
    }
  };

  const handleVideoTimeUpdate = () => {
    const el = videoRef.current;
    if (!el || !Number.isFinite(el.duration) || el.duration <= 0) return;

    const segments = scriptSegmentsRef.current;
    if (segments.length === 0) return;

    const pct = (el.currentTime / el.duration) * 100;
    const naturalIdx = findActiveSegmentIndex(segments, pct);

    if (!autoNarrateRef.current || useStaticAudioRef.current) {
      if (naturalIdx >= 0 && naturalIdx !== activeSegIdx) {
        setActiveSegIdx(naturalIdx);
      }
      if (useStaticAudioRef.current && !el.paused) {
        syncStaticAudioTimeToVideo();
      }
      return;
    }

    if (el.paused) return;

    const lockedIdx = lockedSegIdxRef.current;
    if (lockedIdx < 0 || lockedIdx >= segments.length) {
      startSyncedSegment(Math.max(0, naturalIdx), { seekToStart: false, resumeVideo: true });
      return;
    }

    const lockedSeg = segments[lockedIdx];
    const startSec = (el.duration * lockedSeg.startPct) / 100;
    const endSec = (el.duration * lockedSeg.endPct) / 100;

    const holdThresholdSec = Math.min(endSec, Math.max(startSec + 0.08, endSec - 0.14));
    if (waitingForVoiceRef.current) {
      // Keep the active stage & video frame LOCKED until the voice finishes this stage
      if (el.currentTime >= holdThresholdSec) {
        if (el.currentTime > endSec) {
          safeSeekVideo(el, Math.max(startSec, endSec - 0.06));
        }
        holdingAtEndRef.current = true;
        setSyncState("holding");
        safePauseVideoForSync(el);
      }
      return;
    }

    // Voice for the locked stage has already finished -> advance smoothly when video reaches next stage
    if (naturalIdx > lockedIdx) {
      startSyncedSegment(naturalIdx, { seekToStart: false, resumeVideo: true });
    }
  };

  const handleVideoSeeked = () => {
    if (programmaticSeekRef.current) {
      programmaticSeekRef.current = false;
      if (seekGuardTimerRef.current !== null) {
        window.clearTimeout(seekGuardTimerRef.current);
        seekGuardTimerRef.current = null;
      }
      return;
    }

    const el = videoRef.current;
    if (!el || !Number.isFinite(el.duration) || el.duration <= 0) return;
    const pct = (el.currentTime / el.duration) * 100;
    const targetIdx = findActiveSegmentIndex(scriptSegmentsRef.current, pct);
    if (targetIdx < 0) return;

    if (!autoNarrateRef.current || useStaticAudioRef.current) {
      setActiveSegIdx(targetIdx);
      if (useStaticAudioRef.current) {
        syncStaticAudioTimeToVideo();
      }
      return;
    }

    if (targetIdx !== lockedSegIdxRef.current) {
      if (!el.paused) {
        startSyncedSegment(targetIdx, { seekToStart: false, resumeVideo: true });
      } else {
        clearSyncState(true);
        lockedSegIdxRef.current = targetIdx;
        setActiveSegIdx(targetIdx);
      }
    }
  };

  const handleVideoPause = () => {
    // Ignore automatic pauses triggered while holding the frame for AI narration
    if (syncPausedRef.current) return;
    clearSyncState(true);
  };

  const handleVideoEnded = () => {
    const el = videoRef.current;
    if (useStaticAudioRef.current) {
      stopStaticAudio();
      setSyncState("idle");
      if (autoNarrateRef.current && quizItemsRef.current.length > 0) {
        openQuizAt(0, true);
      }
      return;
    }
    const lastIdx = scriptSegmentsRef.current.length - 1;
    if (autoNarrateRef.current && waitingForVoiceRef.current && lockedSegIdxRef.current >= 0) {
      // Hold at end until the current stage's narration completes (then onEnd advances/stops)
      holdingAtEndRef.current = true;
      setSyncState("holding");
      if (el && lockedSegIdxRef.current < lastIdx) {
        const seg = scriptSegmentsRef.current[lockedSegIdxRef.current];
        if (seg && Number.isFinite(el.duration) && el.duration > 0) {
          safeSeekVideo(el, Math.max(0, (el.duration * seg.endPct) / 100 - 0.08));
        }
      }
      return;
    }
    clearSyncState(false);
  };

  const handleJumpSegment = (idx: number) => {
    startSyncedSegment(idx, { seekToStart: true, resumeVideo: true });
  };

  const handleToggleSpeak = () => {
    if (isSpeaking || syncState === "loading" || syncState === "holding") {
      clearSyncState(true);
      if (videoRef.current && !videoRef.current.paused && autoNarrateRef.current) {
        videoRef.current.pause();
      }
      return;
    }
    startSyncedSegment(activeSegIdx >= 0 ? activeSegIdx : 0, {
      seekToStart: true,
      resumeVideo: true,
    });
  };

  const quizItems = script.quiz || [];
  const activeQuizQuestion = quizItems[quizIdx];

  const handleSelectQuizOption = (optionIdx: number) => {
    if (!activeQuizQuestion || quizSelected !== null) return;
    setQuizSelected(optionIdx);
    const isCorrect = optionIdx === activeQuizQuestion.correctIndex;
    if (isCorrect) {
      setQuizCorrectCount((c) => c + 1);
    }
    const rightLetter = QUIZ_LETTERS[activeQuizQuestion.correctIndex] || "";
    const spokenFeedback = isCorrect
      ? activeQuizQuestion.explanation
      : `Hampir benar! Jawaban yang tepat adalah ${rightLetter}. ${activeQuizQuestion.explanation}`;
    sportAudio.setAvatarStyle(voiceStyle);
    sportAudio.speak(spokenFeedback, { force: true });
  };

  const handleNextQuiz = () => {
    if (quizIdx + 1 < quizItems.length) {
      const nextIdx = quizIdx + 1;
      setQuizIdx(nextIdx);
      setQuizSelected(null);
      speakQuizQuestion(quizItems[nextIdx]);
    } else {
      setQuizFinished(true);
      const finalScore = quizCorrectCount;
      sportAudio.setAvatarStyle(voiceStyle);
      sportAudio.speak(
        `Kuis selesai! Skor kelas kita ${finalScore} dari ${quizItems.length}. Hebat sekali, tetap semangat berlatih ya!`,
        { force: true }
      );
    }
  };

  const activeSegment = script.segments[activeSegIdx] || script.segments[0];
  const allowCorsAttr =
    canCaptureVideoFrames(videoUrl) && !videoUrl.startsWith("blob:") && !videoUrl.startsWith("/");

  const syncStatusLabel =
    syncState === "loading"
      ? `Menyiapkan suara tahap ${activeSegIdx + 1}...`
      : syncState === "holding"
        ? `Menunggu suara tahap ${activeSegIdx + 1} selesai...`
        : null;

  return (
    <div className="space-y-3.5">
      {/* Video Surface */}
      <div className="relative rounded-xl overflow-hidden bg-black border border-white/10">
        <video
          ref={videoRef}
          src={videoUrl}
          crossOrigin={allowCorsAttr ? "anonymous" : undefined}
          controls
          autoPlay
          playsInline
          onLoadedMetadata={handleVideoLoadedMetadata}
          onPlay={handleVideoPlay}
          onTimeUpdate={handleVideoTimeUpdate}
          onSeeked={handleVideoSeeked}
          onPause={handleVideoPause}
          onEnded={handleVideoEnded}
          className="w-full max-h-[56vh] mx-auto"
        />
        {activeMp3Url && (
          <audio
            ref={staticAudioRef}
            src={activeMp3Url}
            preload="auto"
            onLoadedMetadata={(e) => {
              const dur = e.currentTarget.duration;
              if (Number.isFinite(dur) && dur > 0) {
                staticAudioDurationRef.current = dur;
                syncStaticPlaybackRate();
              }
            }}
            onPlay={() => setIsSpeaking(true)}
            onPause={() => setIsSpeaking(false)}
            onEnded={() => setIsSpeaking(false)}
            className="hidden"
          />
        )}
      </div>

      {/* Narrator Controls Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 bg-white/[0.04] border border-white/10 rounded-xl px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          {/* Voice style switcher */}
          <div
            className="inline-flex items-center h-9 rounded-lg bg-black/40 border border-white/15 p-0.5 text-[11px] font-bold"
            role="group"
            aria-label="Pilih karakter suara guru"
          >
            {VOICE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  clearSyncState(true);
                  setVoiceStyle(opt.id);
                  sportAudio.setAvatarStyle(opt.id);
                }}
                className={`h-full px-2.5 rounded-md transition whitespace-nowrap ${
                  voiceStyle === opt.id
                    ? opt.id === "guru_pjok"
                      ? "bg-emerald-400 text-[#051020]"
                      : "bg-white text-[#051020]"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              clearSyncState(true);
              setVoiceModalOpen(true);
            }}
            className="h-9 px-3 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-slate-100 inline-flex items-center gap-1.5 transition whitespace-nowrap"
          >
            <Headphones className="w-3.5 h-3.5 text-sky-300" />
            <span>Contoh Suara</span>
          </button>

          <button
            type="button"
            onClick={() => setShowFloatingGuru((v) => !v)}
            className={`h-9 px-3 rounded-lg text-xs font-bold border transition whitespace-nowrap ${
              showFloatingGuru
                ? "bg-amber-400 border-amber-300 text-[#051020]"
                : "bg-white/10 border-white/15 text-slate-100 hover:bg-white/20"
            }`}
          >
            {showFloatingGuru ? "Karakter: Aktif" : "Karakter 3D"}
          </button>

          <button
            type="button"
            onClick={() => {
              setAutoNarrate((prev) => {
                const next = !prev;
                if (!next) {
                  clearSyncState(true);
                  lockedSegIdxRef.current = -1;
                }
                return next;
              });
            }}
            className={`h-9 px-3 rounded-lg text-xs font-semibold border inline-flex items-center gap-1.5 transition whitespace-nowrap ${
              autoNarrate
                ? "bg-emerald-500/20 border-emerald-400/50 text-emerald-200"
                : "bg-white/5 border-white/15 text-slate-300 hover:text-white"
            }`}
          >
            {autoNarrate ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>{autoNarrate ? "Auto Narasi" : "Narasi Manual"}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {quizItems.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if (quizOpen) {
                  sportAudio.stopSpeech();
                  setQuizOpen(false);
                } else {
                  openQuizAt(0, true);
                }
              }}
              className={`h-9 px-3 rounded-lg text-xs font-bold border inline-flex items-center gap-1.5 transition whitespace-nowrap ${
                quizOpen
                  ? "bg-amber-400 border-amber-300 text-[#051020]"
                  : "bg-amber-500/15 hover:bg-amber-500/25 border-amber-400/45 text-amber-200"
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Kuis SD</span>
            </button>
          )}

          {getAuthToken && (
            <button
              type="button"
              disabled={isAnalyzing}
              onClick={() => void handleAnalyzeWithAi(false)}
              title="Biarkan AI melihat cuplikan video untuk membuat narasi lebih spesifik"
              className="h-9 px-3 rounded-lg bg-violet-500/20 hover:bg-violet-500/30 border border-violet-400/50 text-violet-200 text-xs font-bold inline-flex items-center gap-1.5 transition disabled:opacity-60 whitespace-nowrap"
            >
              {isAnalyzing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              <span>{isAnalyzing ? "Membaca video..." : "Baca Video AI"}</span>
            </button>
          )}

          {isSuperAdmin && getAuthToken && (
            <button
              type="button"
              disabled={isSavingMp3 || !fullNarrationText}
              onClick={() => void handleSaveSharedMp3()}
              title={
                cloudAudioMatches
                  ? "Perbarui audio MP3 permanen dari naskah narasi saat ini untuk seluruh sekolah"
                  : "Buat & simpan audio MP3 permanen dari naskah narasi saat ini agar semua sekolah langsung memutar tanpa delay"
              }
              className={`h-9 px-3 rounded-lg text-xs font-bold border inline-flex items-center gap-1.5 transition disabled:opacity-60 whitespace-nowrap ${
                cloudAudioMatches
                  ? "bg-emerald-500/20 hover:bg-emerald-500/30 border-emerald-400/55 text-emerald-200"
                  : "bg-amber-500/20 hover:bg-amber-500/30 border-amber-400/55 text-amber-200"
              }`}
            >
              {isSavingMp3 ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              <span>
                {isSavingMp3
                  ? "Menyimpan MP3..."
                  : cloudAudioMatches
                    ? "Perbarui MP3"
                    : "Simpan MP3"}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={handleToggleSpeak}
            className={`h-9 px-4 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition whitespace-nowrap ${
              isSpeaking || syncState === "loading" || syncState === "holding"
                ? "bg-rose-500 hover:bg-rose-600 text-white"
                : "bg-[#38bdf8] hover:brightness-105 text-[#051020]"
            }`}
          >
            {isSpeaking || syncState === "loading" || syncState === "holding" ? (
              <>
                <Square className="w-3.5 h-3.5" />
                <span>Hentikan</span>
              </>
            ) : (
              <>
                <Volume2 className="w-3.5 h-3.5" />
                <span>Bacakan</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Live Subtitle / Coaching Narration Panel */}
      {activeSegment && (
        <div className="bg-[#0f172a] border border-emerald-400/25 rounded-xl p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {script.segments.map((seg, idx) => (
                <button
                  key={seg.id}
                  type="button"
                  onClick={() => handleJumpSegment(idx)}
                  className={`h-7 px-2.5 rounded-md text-[11px] font-semibold transition whitespace-nowrap ${
                    idx === activeSegIdx
                      ? "bg-emerald-400 text-[#051020]"
                      : "bg-white/[0.06] text-slate-300 hover:bg-white/[0.12] hover:text-white"
                  }`}
                >
                  {idx + 1}. {seg.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 whitespace-nowrap">
              {syncStatusLabel && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-300">
                  {syncState === "loading" && <Loader2 className="w-3 h-3 animate-spin" />}
                  <span>{syncStatusLabel}</span>
                </span>
              )}
              <span className="text-[11px] text-slate-400 font-medium">
                {cloudAudioMatches
                  ? "MP3 Permanen Siap"
                  : useStaticAudio
                    ? "Audio MP3 Siap"
                    : script.source === "ai"
                      ? sharedLoaded
                        ? "Narasi AI Bersama"
                        : "Narasi AI Visual"
                      : script.source === "builtin"
                        ? "Narasi Teknik PJOK"
                        : "Narasi Otomatis"}
              </span>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-slate-100 leading-relaxed">
            {activeSegment.text}
          </p>
        </div>
      )}

      {/* Written + Spoken SD Comprehension Quiz Card (Projector-friendly) */}
      {quizOpen && quizItems.length > 0 && (
        <div
          ref={quizSectionRef}
          className="rounded-2xl bg-[#0d182d] border-2 border-amber-400/55 p-4 sm:p-5 space-y-4 shadow-xl"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-amber-400/20 border border-amber-400/50 grid place-items-center text-amber-300 shrink-0">
                <HelpCircle className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h4 className="font-lentera font-bold text-sm sm:text-base text-amber-200 truncate">
                  Cek Pemahaman Siswa
                </h4>
                <p className="text-[11px] sm:text-xs text-slate-400">
                  {quizFinished
                    ? `Selesai · Skor ${quizCorrectCount} dari ${quizItems.length}`
                    : `Pertanyaan ${quizIdx + 1} dari ${quizItems.length}`}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                sportAudio.stopSpeech();
                setQuizOpen(false);
              }}
              aria-label="Tutup kuis"
              className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white grid place-items-center shrink-0 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {!quizFinished && activeQuizQuestion && (
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <p className="text-base sm:text-lg font-bold text-white leading-snug flex-1 min-w-[220px]">
                  {activeQuizQuestion.question}
                </p>
                <button
                  type="button"
                  onClick={() => speakQuizQuestion(activeQuizQuestion)}
                  className="h-9 px-3 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/45 text-sky-200 text-xs font-bold inline-flex items-center gap-1.5 shrink-0 transition whitespace-nowrap"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Bacakan Soal</span>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                {activeQuizQuestion.options.map((option, optIdx) => {
                  const answered = quizSelected !== null;
                  const isChosen = quizSelected === optIdx;
                  const isRight = optIdx === activeQuizQuestion.correctIndex;

                  let styleClass =
                    "bg-white/[0.06] hover:bg-white/[0.13] border-white/15 text-slate-100";
                  if (answered) {
                    if (isRight) {
                      styleClass =
                        "bg-emerald-500/25 border-emerald-400 text-emerald-100";
                    } else if (isChosen && !isRight) {
                      styleClass =
                        "bg-rose-500/25 border-rose-400 text-rose-100";
                    } else {
                      styleClass =
                        "bg-white/[0.03] border-white/10 text-slate-400 opacity-75";
                    }
                  }

                  return (
                    <button
                      key={optIdx}
                      type="button"
                      disabled={answered}
                      onClick={() => handleSelectQuizOption(optIdx)}
                      className={`w-full text-left px-4 py-3 rounded-xl border text-sm sm:text-base font-semibold flex items-center gap-3 transition disabled:cursor-default ${styleClass}`}
                    >
                      <span
                        className={`w-7 h-7 rounded-lg grid place-items-center text-xs font-extrabold shrink-0 ${
                          answered && isRight
                            ? "bg-emerald-400 text-[#051020]"
                            : answered && isChosen && !isRight
                              ? "bg-rose-400 text-[#051020]"
                              : "bg-white/15 text-white"
                        }`}
                      >
                        {QUIZ_LETTERS[optIdx] || optIdx + 1}
                      </span>
                      <span className="flex-1 leading-snug">{option}</span>
                      {answered && isRight && (
                        <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {quizSelected !== null && (
                <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-white/10">
                  <p className="text-xs sm:text-sm text-emerald-100 leading-relaxed flex-1">
                    {activeQuizQuestion.explanation}
                  </p>
                  <button
                    type="button"
                    onClick={handleNextQuiz}
                    className="h-9 px-4 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#051020] text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 transition whitespace-nowrap"
                  >
                    <span>
                      {quizIdx + 1 < quizItems.length
                        ? "Pertanyaan Berikutnya"
                        : "Lihat Skor"}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          )}

          {quizFinished && (
            <div className="py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-lg sm:text-xl font-bold text-white">
                  Skor Kelas: {quizCorrectCount} / {quizItems.length}
                </p>
                <p className="text-xs sm:text-sm text-slate-300">
                  {quizCorrectCount === quizItems.length
                    ? "Luar biasa! Semua jawaban benar, ayo lanjut praktikkan gerakannya."
                    : "Bagus sekali! Ulangi video atau kuis bila masih ada yang ingin dipelajari lagi."}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => openQuizAt(0, true)}
                  className="h-9 px-3.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-[#051020] text-xs font-bold inline-flex items-center gap-1.5 transition whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Ulangi Kuis</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sportAudio.stopSpeech();
                    setQuizOpen(false);
                  }}
                  className="h-9 px-3.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition whitespace-nowrap"
                >
                  Tutup
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {engineInfo.engine === "browser" && engineInfo.message && (
        <div className="rounded-xl bg-amber-500/10 border border-amber-400/35 px-3.5 py-2 flex items-start gap-2 text-xs text-amber-100 leading-relaxed">
          <AlertCircle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
          <span>{engineInfo.message}</span>
        </div>
      )}

      {description && (
        <p className="text-xs text-slate-400 leading-relaxed">{description}</p>
      )}

      {/* Draggable & Resizable Animated 3D Teacher Narrator */}
      {showFloatingGuru && (
        <FloatingTeacherPresenter
          avatarStyle={voiceStyle}
          isTalking={isSpeaking}
          onChangeAvatar={(next) => {
            clearSyncState(true);
            setVoiceStyle(next);
            sportAudio.setAvatarStyle(next);
          }}
          onHide={() => setShowFloatingGuru(false)}
          storageKey="lentera_pjok_video_guru_v1"
          defaultScale={0.82}
          bottomClearance={48}
          zIndexClass="z-[70]"
        />
      )}

      <TtsVoicePreviewModal
        open={voiceModalOpen}
        activeAvatarStyle={voiceStyle}
        getAuthToken={getAuthToken}
        onClose={() => setVoiceModalOpen(false)}
        onSelectVoice={(av) => {
          clearSyncState(true);
          setVoiceStyle(av);
          sportAudio.setAvatarStyle(av);
          setVoicePrefRev((r) => r + 1);
        }}
        onNotify={onNotify}
      />
    </div>
  );
};
