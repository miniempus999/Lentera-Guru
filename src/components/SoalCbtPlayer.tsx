import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArabicText } from "./ArabicText";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Flag,
  LayoutGrid,
  Loader2,
  Lock,
  LogOut,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  Save,
  ShieldAlert,
  ShieldCheck,
  Trophy,
  X,
  XCircle,
} from "lucide-react";
import {
  CbtSettings,
  SchoolIdentity,
  SoalAttemptRecord,
  SoalExamType,
  SoalMediaItem,
  SoalPackage,
  SoalQuestion,
  SoalQuestionType,
  StudentCbtPublicRules,
  StudentCbtQuestion,
  StudentCbtSubmitResult,
  StudentRecord,
} from "../types";
import { formatAnswerSummary, getExamMeta, getQuestionTypeLabel } from "../utils/soal";
import { SoalMediaStrip } from "./SoalMediaStrip";

type AnswerValue = number | number[] | string;
type PlayerQuestion = SoalQuestion | StudentCbtQuestion;

interface PlayerPacketView {
  id: number;
  title: string;
  durationMinutes: number;
  schoolName: string;
  mapel: string;
  kelas: number;
  fase: "A" | "B" | "C";
  examType: SoalExamType;
  questions: PlayerQuestion[];
}

interface SoalCbtPlayerProps {
  /** Teacher preview package */
  pkg: SoalPackage | null;
  identity: SchoolIdentity;
  cbtSettings?: CbtSettings | null;
  onExit: () => void;
  onGoToGenerator: () => void;
  onSaveResult?: (
    payload: Omit<SoalAttemptRecord, "id" | "submittedAt" | "createdBy">
  ) => Promise<boolean>;

  /** Live student mode props */
  studentMode?: boolean;
  studentInfo?: StudentRecord | null;
  studentPacket?: PlayerPacketView | null;
  studentRules?: StudentCbtPublicRules | null;
  initialSessionStatus?: "mengerjakan" | "terkunci" | "selesai";
  initialTabSwitchCount?: number;
  onHeartbeat?: (payload: {
    packetId: number;
    answeredCount: number;
    tabSwitchCount: number;
    lockEvent?: boolean;
  }) => Promise<{
    status: "mengerjakan" | "terkunci" | "selesai";
    remoteUnlocked: boolean;
    tabSwitchCount: number;
  }>;
  onVerifyPin?: (packetId: number, pin: string) => Promise<boolean>;
  onSubmitStudentExam?: (
    packetId: number,
    answers: Record<number, AnswerValue>
  ) => Promise<StudentCbtSubmitResult>;
}

const OPTION_LETTERS = ["A", "B", "C", "D", "E"];

function isAnswered(q: PlayerQuestion, val: AnswerValue | undefined): boolean {
  if (val === undefined || val === null) return false;
  if (q.type === "pg") return typeof val === "number";
  if (q.type === "pg_kompleks") return Array.isArray(val) && val.length > 0;
  return String(val).trim().length > 0;
}

function isCorrectAutoLocal(q: SoalQuestion, val: AnswerValue | undefined): boolean | null {
  if (q.type === "uraian") return null;
  if (!isAnswered(q, val)) return false;

  if (q.type === "pg" && typeof q.answer === "number") {
    return val === q.answer;
  }
  if (q.type === "pg_kompleks" && Array.isArray(q.answer) && Array.isArray(val)) {
    const a = [...q.answer].sort((x, y) => x - y);
    const b = [...val].sort((x, y) => x - y);
    return a.length === b.length && a.every((n, i) => n === b[i]);
  }
  if (q.type === "benar_salah" || q.type === "isian") {
    return String(val).trim().toLowerCase() === String(q.answer).trim().toLowerCase();
  }
  return false;
}

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function formatUserAnswer(
  qType: SoalQuestionType,
  options: string[] | undefined,
  val: AnswerValue | null | undefined
): string {
  if (val === undefined || val === null || (Array.isArray(val) && val.length === 0) || String(val).trim() === "") {
    return "Belum dijawab";
  }
  if (qType === "pg" && typeof val === "number") {
    return `${OPTION_LETTERS[val] || ""}. ${options?.[val] || ""}`.trim();
  }
  if (qType === "pg_kompleks" && Array.isArray(val)) {
    return val.map((i) => OPTION_LETTERS[i] || String(i + 1)).join(", ");
  }
  return String(val);
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || target.isContentEditable;
}

function requestSafeFullscreen(): void {
  try {
    const el = document.documentElement;
    if (!document.fullscreenElement && typeof el.requestFullscreen === "function") {
      void el.requestFullscreen().catch(() => {
        // Browser may reject if blocked by sandbox/iFrame permissions
      });
    }
  } catch {
    // Ignore unsupported fullscreen API
  }
}

function exitSafeFullscreen(): void {
  try {
    if (document.fullscreenElement && typeof document.exitFullscreen === "function") {
      void document.exitFullscreen().catch(() => {});
    }
  } catch {
    // Ignore
  }
}

function ScoreRing({ score }: { score: number }) {
  const clamped = Math.max(0, Math.min(100, score));
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;
  const color = clamped >= 80 ? "#10b981" : clamped >= 65 ? "#0b5ed7" : "#f59e0b";

  return (
    <div className="relative w-32 h-32 mx-auto sm:mx-0 shrink-0">
      <svg className="w-full h-full -rotate-90" viewBox="0 0 128 128">
        <circle cx="64" cy="64" r={radius} fill="none" stroke="#e2e8f0" strokeWidth="10" />
        <circle
          cx="64"
          cy="64"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-lentera font-extrabold text-3xl text-slate-900 tabular-nums leading-none">
          {clamped}
        </span>
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mt-1">
          Nilai
        </span>
      </div>
    </div>
  );
}

export const SoalCbtPlayer: React.FC<SoalCbtPlayerProps> = ({
  pkg,
  identity,
  cbtSettings,
  onExit,
  onGoToGenerator,
  onSaveResult,
  studentMode = false,
  studentInfo = null,
  studentPacket = null,
  studentRules = null,
  initialSessionStatus = "mengerjakan",
  initialTabSwitchCount = 0,
  onHeartbeat,
  onVerifyPin,
  onSubmitStudentExam,
}) => {
  const activePacket: PlayerPacketView | null = useMemo(() => {
    if (studentMode && studentPacket) return studentPacket;
    if (!pkg) return null;
    return {
      id: pkg.id,
      title: pkg.title,
      durationMinutes: pkg.params.durationMinutes || 30,
      schoolName: identity.sekolah.trim() || "LENTERA GURU",
      mapel: pkg.params.mapel,
      kelas: pkg.params.kelas,
      fase: pkg.params.fase,
      examType: pkg.params.examType,
      questions: pkg.questions,
    };
  }, [studentMode, studentPacket, pkg, identity.sekolah]);

  const showScoreAfterSubmit = studentMode
    ? Boolean(studentRules?.showScoreAfterSubmit)
    : cbtSettings
      ? cbtSettings.showScoreAfterSubmit
      : true;
  const showReviewAfterSubmit = studentMode
    ? Boolean(studentRules?.showReviewAfterSubmit)
    : cbtSettings
      ? cbtSettings.showReviewAfterSubmit
      : true;
  const shuffleQuestions = studentMode
    ? Boolean(studentRules?.shuffleQuestions)
    : Boolean(cbtSettings?.shuffleQuestions);
  const shuffleOptions = studentMode
    ? Boolean(studentRules?.shuffleOptions)
    : Boolean(cbtSettings?.shuffleOptions);
  const antiCheatEnabled = studentMode
    ? Boolean(studentRules?.antiCheatEnabled)
    : Boolean(cbtSettings?.antiCheatEnabled);
  const examBannerTitle = studentMode
    ? studentRules?.examTitle || activePacket?.title || "Ujian CBT"
    : cbtSettings?.examTitle || activePacket?.title || "Simulasi CBT";

  const [started, setStarted] = useState(false);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, AnswerValue>>({});
  const [doubtful, setDoubtful] = useState<Set<number>>(() => new Set());
  const [fontScale, setFontScale] = useState<"sm" | "md" | "lg">("md");
  const [gridOpen, setGridOpen] = useState(false);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [submittingExam, setSubmittingExam] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [serverResult, setServerResult] = useState<StudentCbtSubmitResult | null>(null);
  const [remainingSec, setRemainingSec] = useState((activePacket?.durationMinutes || 30) * 60);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Teacher preview rekap state
  const [studentName, setStudentName] = useState("");
  const [studentNisn, setStudentNisn] = useState("");
  const [studentRombel, setStudentRombel] = useState("");
  const [savingResult, setSavingResult] = useState(false);
  const [resultSaved, setResultSaved] = useState(false);

  // Shuffle & anti-cheat state
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [tabSwitchCount, setTabSwitchCount] = useState(initialTabSwitchCount);
  const [screenLocked, setScreenLocked] = useState(
    studentMode && initialSessionStatus === "terkunci"
  );
  const [lockReason, setLockReason] = useState("Terdeteksi berpindah tab atau keluar dari layar ujian.");
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState("");
  const [verifyingPin, setVerifyingPin] = useState(false);
  const [securityToast, setSecurityToast] = useState("");

  const toastTimerRef = useRef<number | null>(null);
  const blurTimerRef = useRef<number | null>(null);
  const lastViolationAtRef = useRef<number>(0);
  const answersRef = useRef(answers);
  const tabCountRef = useRef(tabSwitchCount);
  const lockedRef = useRef(screenLocked);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  useEffect(() => {
    tabCountRef.current = tabSwitchCount;
  }, [tabSwitchCount]);

  useEffect(() => {
    lockedRef.current = screenLocked;
  }, [screenLocked]);

  const showSecurityNotice = useCallback((msg: string) => {
    setSecurityToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setSecurityToast(""), 2400);
  }, []);

  const orderedQuestions = useMemo(() => {
    if (!activePacket) return [];
    return shuffleQuestions ? shuffleArray(activePacket.questions) : activePacket.questions;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePacket?.id, shuffleQuestions, shuffleSeed]);

  const optionOrderMap = useMemo(() => {
    const map: Record<number, number[]> = {};
    if (!activePacket) return map;
    for (const q of activePacket.questions) {
      if ((q.type === "pg" || q.type === "pg_kompleks") && Array.isArray(q.options)) {
        const indices = q.options.map((_, i) => i);
        map[q.no] = shuffleOptions ? shuffleArray(indices) : indices;
      }
    }
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePacket?.id, shuffleOptions, shuffleSeed]);

  // Reset player when active packet changes
  useEffect(() => {
    setStarted(false);
    setCurrentIdx(0);
    setAnswers({});
    setDoubtful(new Set());
    setSubmitted(false);
    setServerResult(null);
    setConfirmSubmit(false);
    setSubmitError("");
    setResultSaved(false);
    setSavingResult(false);
    setTabSwitchCount(initialTabSwitchCount);
    setScreenLocked(studentMode && initialSessionStatus === "terkunci");
    setPinInput("");
    setPinError("");
    setShuffleSeed((s) => s + 1);
    setRemainingSec((activePacket?.durationMinutes || 30) * 60);
  }, [activePacket?.id, activePacket?.durationMinutes, initialSessionStatus, initialTabSwitchCount, studentMode]);

  // Fullscreen status tracker
  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    onFs();
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const countAnswered = useCallback(
    (ansMap: Record<number, AnswerValue>) => {
      if (!activePacket) return 0;
      return activePacket.questions.filter((q) => isAnswered(q, ansMap[q.no])).length;
    },
    [activePacket]
  );

  const triggerViolationLock = useCallback(
    (reason: string) => {
      const now = Date.now();
      // Debounce rapid back-to-back blur + visibilitychange events into one violation
      if (now - lastViolationAtRef.current < 1200) {
        if (!lockedRef.current) {
          setLockReason(reason);
          setScreenLocked(true);
        }
        return;
      }
      lastViolationAtRef.current = now;
      const nextCount = tabCountRef.current + 1;
      tabCountRef.current = nextCount;
      setTabSwitchCount(nextCount);
      setLockReason(reason);
      setScreenLocked(true);
      setPinError("");

      if (studentMode && onHeartbeat && activePacket) {
        void onHeartbeat({
          packetId: activePacket.id,
          answeredCount: countAnswered(answersRef.current),
          tabSwitchCount: nextCount,
          lockEvent: true,
        }).catch(() => {});
      }
    },
    [studentMode, onHeartbeat, activePacket, countAnswered]
  );

  // Full anti-cheat listeners (only while started & not submitted & antiCheatEnabled)
  useEffect(() => {
    if (!activePacket || !started || submitted || !antiCheatEnabled) return;

    const handleVisibility = () => {
      if (document.hidden) {
        triggerViolationLock("Terdeteksi berpindah tab atau meminimalkan jendela ujian.");
      }
    };

    const handleBlur = () => {
      if (blurTimerRef.current) window.clearTimeout(blurTimerRef.current);
      blurTimerRef.current = window.setTimeout(() => {
        // Skip blur when interacting with embedded YouTube video iframe
        if (document.activeElement?.tagName === "IFRAME") return;
        if (document.hidden) return;
        triggerViolationLock("Jendela ujian kehilangan fokus (beralih ke aplikasi lain).");
      }, 240);
    };

    const handleFullscreenChange = () => {
      if (!document.fullscreenElement && !lockedRef.current) {
        triggerViolationLock("Keluar dari mode layar penuh (Fullscreen) saat ujian berlangsung.");
      }
    };

    const handleContextMenu = (e: MouseEvent) => {
      if (isEditableElement(e.target)) return;
      e.preventDefault();
      showSecurityNotice("Klik kanan dinonaktifkan selama ujian.");
    };

    const handleClipboard = (e: ClipboardEvent) => {
      if (isEditableElement(e.target) && e.type === "paste") {
        // Even in essay/short-answer, block pasting answers
        e.preventDefault();
        showSecurityNotice("Menempel (paste) teks dinonaktifkan selama ujian.");
        return;
      }
      e.preventDefault();
      showSecurityNotice("Salin/potong teks dinonaktifkan selama ujian.");
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (key === "f12") {
        e.preventDefault();
        showSecurityNotice("Shortcut inspeksi diblokir selama ujian.");
        return;
      }
      if ((e.ctrlKey || e.metaKey) && ["c", "v", "x", "u", "p", "s"].includes(key)) {
        if (isEditableElement(e.target) && key === "a") return;
        e.preventDefault();
        showSecurityNotice("Shortcut keyboard ini dinonaktifkan selama ujian.");
        return;
      }
      if ((e.ctrlKey || e.metaKey) && key === "a" && !isEditableElement(e.target)) {
        e.preventDefault();
      }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && ["i", "j", "c"].includes(key)) {
        e.preventDefault();
        showSecurityNotice("Shortcut pengembang diblokir selama ujian.");
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("blur", handleBlur);
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("contextmenu", handleContextMenu);
    document.addEventListener("copy", handleClipboard);
    document.addEventListener("cut", handleClipboard);
    document.addEventListener("paste", handleClipboard);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      if (blurTimerRef.current) window.clearTimeout(blurTimerRef.current);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("blur", handleBlur);
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener("contextmenu", handleContextMenu);
      document.removeEventListener("copy", handleClipboard);
      document.removeEventListener("cut", handleClipboard);
      document.removeEventListener("paste", handleClipboard);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [activePacket, started, submitted, antiCheatEnabled, triggerViolationLock, showSecurityNotice]);

  // Student heartbeat + remote unlock polling
  useEffect(() => {
    if (!studentMode || !onHeartbeat || !activePacket || !started || submitted) return;
    const intervalMs = screenLocked ? 5000 : 12000;
    const id = window.setInterval(() => {
      void onHeartbeat({
        packetId: activePacket.id,
        answeredCount: countAnswered(answersRef.current),
        tabSwitchCount: tabCountRef.current,
      })
        .then((res) => {
          if (res.tabSwitchCount > tabCountRef.current) {
            setTabSwitchCount(res.tabSwitchCount);
          }
          if (screenLocked && res.remoteUnlocked) {
            setScreenLocked(false);
            setPinInput("");
            setPinError("");
            showSecurityNotice("Kunci layar dibuka oleh pengawas dari Pantau Ujian.");
            if (antiCheatEnabled) requestSafeFullscreen();
          }
        })
        .catch(() => {});
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [
    studentMode,
    onHeartbeat,
    activePacket,
    started,
    submitted,
    screenLocked,
    antiCheatEnabled,
    countAnswered,
    showSecurityNotice,
  ]);

  const handleFinalizeSubmit = useCallback(async () => {
    if (!activePacket || submittingExam || submitted) return;
    setSubmitError("");
    if (studentMode && onSubmitStudentExam) {
      setSubmittingExam(true);
      try {
        const res = await onSubmitStudentExam(activePacket.id, answersRef.current);
        setServerResult(res);
        setConfirmSubmit(false);
        setScreenLocked(false);
        setSubmitted(true);
        exitSafeFullscreen();
      } catch (err) {
        setSubmitError(err instanceof Error ? err.message : "Gagal mengirim jawaban ujian.");
      } finally {
        setSubmittingExam(false);
      }
      return;
    }

    setConfirmSubmit(false);
    setScreenLocked(false);
    setSubmitted(true);
    exitSafeFullscreen();
  }, [activePacket, submittingExam, submitted, studentMode, onSubmitStudentExam]);

  // Countdown timer
  useEffect(() => {
    if (!activePacket || !started || submitted) return;
    const timer = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          void handleFinalizeSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activePacket, started, submitted, handleFinalizeSubmit]);

  // Local grading for Teacher Preview mode only
  const localGrading = useMemo(() => {
    if (studentMode || !pkg) {
      return { score: 0, autoTotal: 0, correctCount: 0, manualCount: 0, earnedPts: 0, maxAutoPts: 0 };
    }
    let correctCount = 0;
    let manualCount = 0;
    let earnedPts = 0;
    let maxAutoPts = 0;
    let autoTotal = 0;

    for (const q of pkg.questions) {
      const check = isCorrectAutoLocal(q, answers[q.no]);
      if (check === null) {
        manualCount++;
        continue;
      }
      autoTotal++;
      maxAutoPts += q.points;
      if (check) {
        correctCount++;
        earnedPts += q.points;
      }
    }
    const score = maxAutoPts > 0 ? Math.round((earnedPts / maxAutoPts) * 100) : 0;
    return { score, autoTotal, correctCount, manualCount, earnedPts, maxAutoPts };
  }, [studentMode, pkg, answers]);

  if (!activePacket || activePacket.questions.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#edf4fc] via-[#f5f8fc] to-[#eaf2fb] text-slate-900 grid place-items-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-3xl p-8 text-center space-y-4 shadow-[0_20px_50px_rgba(11,74,150,0.08)]">
          <div className="w-14 h-14 rounded-2xl bg-sky-50 border border-sky-200 text-[#0b5ed7] grid place-items-center mx-auto">
            <BookOpen className="w-7 h-7" />
          </div>
          <h2 className="font-lentera font-bold text-xl">Belum Ada Paket Soal CBT</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            {studentMode
              ? "Guru belum mengaktifkan atau menyinkronkan soal ujian saat ini. Silakan tanyakan kepada pengawas."
              : "Pilih paket soal dari Arsip atau buat paket baru terlebih dahulu untuk memulai simulasi CBT."}
          </p>
          <div className="flex items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onExit}
              className="h-10 px-4 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              Kembali
            </button>
            {!studentMode && (
              <button
                type="button"
                onClick={onGoToGenerator}
                className="h-10 px-5 rounded-xl bg-[#0b5ed7] text-white text-sm font-bold hover:bg-[#094db3] transition"
              >
                Buat Soal
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const total = orderedQuestions.length;
  const currentQ = orderedQuestions[currentIdx] || activePacket.questions[0];
  const examMeta = getExamMeta(activePacket.examType);
  const mins = Math.floor(remainingSec / 60);
  const secs = remainingSec % 60;
  const timeText = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  const answeredCount = countAnswered(answers);
  const progressPct = total > 0 ? Math.round((answeredCount / total) * 100) : 0;

  const textSizeCls =
    fontScale === "sm"
      ? "text-sm leading-relaxed"
      : fontScale === "lg"
        ? "text-lg leading-relaxed"
        : "text-[15.5px] leading-relaxed";

  const toggleDoubt = (no: number) => {
    setDoubtful((prev) => {
      const next = new Set(prev);
      if (next.has(no)) next.delete(no);
      else next.add(no);
      return next;
    });
  };

  const toggleComplexOption = (no: number, optIdx: number) => {
    setAnswers((prev) => {
      const current = Array.isArray(prev[no]) ? (prev[no] as number[]) : [];
      const exists = current.includes(optIdx);
      const next = exists
        ? current.filter((i) => i !== optIdx)
        : [...current, optIdx].sort((a, b) => a - b);
      return { ...prev, [no]: next };
    });
  };

  const handleStartExam = () => {
    if (antiCheatEnabled) {
      requestSafeFullscreen();
    }
    setStarted(true);
    if (studentMode && onHeartbeat) {
      void onHeartbeat({
        packetId: activePacket.id,
        answeredCount: countAnswered(answersRef.current),
        tabSwitchCount: tabCountRef.current,
      }).catch(() => {});
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const resetPreview = () => {
    setStarted(false);
    setCurrentIdx(0);
    setAnswers({});
    setDoubtful(new Set());
    setSubmitted(false);
    setConfirmSubmit(false);
    setResultSaved(false);
    setSavingResult(false);
    setTabSwitchCount(0);
    setScreenLocked(false);
    setPinInput("");
    setPinError("");
    setShuffleSeed((s) => s + 1);
    setRemainingSec(activePacket.durationMinutes * 60);
    exitSafeFullscreen();
  };

  const handleUnlockScreen = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError("");
    if (studentMode && onVerifyPin) {
      if (pinInput.trim().length < 4) {
        setPinError("Masukkan Kode PIN pengawas minimal 4 digit.");
        return;
      }
      setVerifyingPin(true);
      try {
        await onVerifyPin(activePacket.id, pinInput.trim());
        setScreenLocked(false);
        setPinInput("");
        setPinError("");
        if (antiCheatEnabled) requestSafeFullscreen();
      } catch (err) {
        setPinError(err instanceof Error ? err.message : "Kode PIN pengawas tidak sesuai.");
      } finally {
        setVerifyingPin(false);
      }
      return;
    }

    // Teacher preview local PIN check
    const requiredPin = (cbtSettings?.supervisorPin || "").trim();
    if (requiredPin && pinInput.trim() !== requiredPin) {
      setPinError("Kode PIN pengawas tidak sesuai. Periksa kembali.");
      return;
    }
    setScreenLocked(false);
    setPinInput("");
    setPinError("");
    if (antiCheatEnabled) requestSafeFullscreen();
  };

  const handleSaveToRekap = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSaveResult || !pkg || !studentName.trim()) return;
    setSavingResult(true);
    try {
      const ok = await onSaveResult({
        packageId: pkg.id,
        packageTitle: pkg.title,
        examType: pkg.params.examType,
        mapel: pkg.params.mapel,
        kelas: pkg.params.kelas,
        rombel: studentRombel.trim().toUpperCase(),
        studentUsername: "",
        studentName: studentName.trim(),
        studentNisn: studentNisn.replace(/\D/g, "").slice(0, 20),
        score: localGrading.score,
        earnedPts: localGrading.earnedPts,
        maxAutoPts: localGrading.maxAutoPts,
        correctCount: localGrading.correctCount,
        autoTotal: localGrading.autoTotal,
        answeredCount,
        totalQuestions: total,
        manualCount: localGrading.manualCount,
      });
      if (ok) setResultSaved(true);
    } finally {
      setSavingResult(false);
    }
  };

  // ==================== START BRIEFING SCREEN ====================
  if (!started && !submitted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#e7f1fc] via-[#f4f8fd] to-[#e4f0fb] text-slate-900 flex flex-col">
        <header className="bg-gradient-to-r from-[#092b54] via-[#0b4a96] to-[#0e67c2] text-white px-5 sm:px-8 h-16 flex items-center justify-between gap-4 shadow-md">
          <div className="min-w-0">
            <div className="text-[11px] uppercase tracking-[0.14em] text-sky-200 font-bold truncate">
              {activePacket.schoolName} · {examMeta.shortLabel}
            </div>
            <div className="font-lentera font-bold text-sm sm:text-base truncate">
              {examBannerTitle}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              exitSafeFullscreen();
              onExit();
            }}
            className="h-9 px-3.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold inline-flex items-center gap-1.5 transition shrink-0"
          >
            {studentMode ? <LogOut className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
            <span>{studentMode ? "Keluar" : "Tutup"}</span>
          </button>
        </header>

        <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
          <div className="max-w-2xl w-full bg-white rounded-3xl border border-slate-200/90 shadow-[0_24px_60px_rgba(11,74,150,0.12)] overflow-hidden">
            {/* Gradient Hero Strip */}
            <div className="bg-gradient-to-r from-[#092b54] via-[#0b4f9f] to-[#1272d4] p-6 sm:p-8 text-white relative overflow-hidden">
              <div className="absolute -right-10 -top-10 w-44 h-44 rounded-full bg-white/10 blur-xl pointer-events-none" />
              <div className="absolute right-8 -bottom-12 w-32 h-32 rounded-full bg-cyan-300/20 blur-lg pointer-events-none" />
              <div className="relative space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-sky-200">
                  {studentMode && studentInfo
                    ? `Peserta: ${studentInfo.nama} · Kelas ${studentInfo.kelas}${studentInfo.rombel ? `-${studentInfo.rombel}` : ""}`
                    : "Mode Pratinjau Guru (Simulasi CBT)"}
                </div>
                <h1 className="font-lentera font-extrabold text-2xl sm:text-3xl leading-tight">
                  {activePacket.title}
                </h1>
                <p className="text-sm text-sky-100/90 max-w-lg">
                  Bacalah setiap soal dengan teliti. Pastikan koneksi stabil sebelum menekan tombol
                  mulai di bawah ini.
                </p>
              </div>
            </div>

            <div className="p-6 sm:p-8 space-y-6">
              {/* Exam summary metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5">
                  <div className="text-[11px] font-semibold text-slate-500">Mata Pelajaran</div>
                  <div className="font-bold text-sm text-slate-900 mt-1 line-clamp-2">
                    {activePacket.mapel}
                  </div>
                </div>
                <div className="rounded-2xl bg-sky-50/70 border border-sky-200/70 p-3.5">
                  <div className="text-[11px] font-semibold text-sky-700">Kelas / Fase</div>
                  <div className="font-bold text-sm text-slate-900 mt-1">
                    Kelas {activePacket.kelas} ({activePacket.fase})
                  </div>
                </div>
                <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200/70 p-3.5">
                  <div className="text-[11px] font-semibold text-emerald-700">Durasi</div>
                  <div className="font-bold text-sm text-slate-900 mt-1 tabular-nums">
                    {activePacket.durationMinutes} Menit
                  </div>
                </div>
                <div className="rounded-2xl bg-amber-50/70 border border-amber-200/70 p-3.5">
                  <div className="text-[11px] font-semibold text-amber-800">Jumlah Soal</div>
                  <div className="font-bold text-sm text-slate-900 mt-1 tabular-nums">
                    {total} Butir
                  </div>
                </div>
              </div>

              {/* Rules Checklist */}
              <div className="rounded-2xl bg-[#f8fbff] border border-sky-100 p-4 sm:p-5 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0b4f9f]">
                  {antiCheatEnabled ? (
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <BookOpen className="w-4 h-4 text-[#0b4f9f]" />
                  )}
                  <span>Tata Tertib &amp; Pengaturan Ujian</span>
                </div>
                <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700">
                  {antiCheatEnabled ? (
                    <>
                      <li className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>
                          <strong>Layar penuh otomatis:</strong> Ujian akan dibuka dalam mode
                          Fullscreen. Keluar fullscreen atau berpindah tab akan mengunci layar.
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>
                          <strong>Proteksi anti-curang:</strong> Copy, paste, klik kanan, dan
                          shortcut cetak/inspeksi dinonaktifkan selama ujian.
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>
                          Jika layar terkunci, hanya <strong>PIN pengawas</strong> atau tombol buka
                          kunci dari layar <strong>Pantau Ujian</strong> guru yang bisa melanjutkan.
                        </span>
                      </li>
                    </>
                  ) : (
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                      <span>
                        Mode latihan santai aktif (proteksi pindah tab sedang dimatikan oleh guru).
                      </span>
                    </li>
                  )}
                  {(shuffleQuestions || shuffleOptions) && (
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                      <span>
                        Urutan {[shuffleQuestions && "nomor soal", shuffleOptions && "pilihan A-B-C-D"].filter(Boolean).join(" dan ")} diacak otomatis per peserta.
                      </span>
                    </li>
                  )}
                </ul>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleStartExam}
                  className="w-full sm:flex-1 h-13 px-6 rounded-2xl bg-gradient-to-r from-[#0b5ed7] to-[#0284c7] hover:brightness-105 active:scale-[0.99] text-white font-lentera font-extrabold text-base shadow-[0_10px_24px_rgba(11,94,215,0.3)] inline-flex items-center justify-center gap-2.5 transition"
                >
                  <Play className="w-5 h-5 fill-current" />
                  <span>Mulai Kerjakan Ujian</span>
                </button>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // ==================== RESULT & REVIEW SCREEN ====================
  if (submitted) {
    const displayShowScore = studentMode
      ? Boolean(serverResult?.showScore)
      : showScoreAfterSubmit;
    const displayShowReview = studentMode
      ? Boolean(serverResult?.showReview && Array.isArray(serverResult?.review))
      : showReviewAfterSubmit;

    const finalScore = studentMode ? Number(serverResult?.score ?? 0) : localGrading.score;
    const finalEarned = studentMode
      ? Number(serverResult?.earnedPts ?? 0)
      : localGrading.earnedPts;
    const finalMax = studentMode
      ? Number(serverResult?.maxAutoPts ?? 0)
      : localGrading.maxAutoPts;
    const finalCorrect = studentMode
      ? Number(serverResult?.correctCount ?? 0)
      : localGrading.correctCount;
    const finalAutoTotal = studentMode
      ? Number(serverResult?.autoTotal ?? 0)
      : localGrading.autoTotal;
    const finalManual = studentMode
      ? Number(serverResult?.manualCount ?? 0)
      : localGrading.manualCount;
    const finalAnswered = studentMode
      ? Number(serverResult?.answeredCount ?? answeredCount)
      : answeredCount;

    const encouragement =
      finalScore >= 85
        ? "Luar biasa! Pertahankan semangat belajarmu."
        : finalScore >= 70
          ? "Bagus sekali! Terus berlatih agar semakin hebat."
          : "Kerja bagus sudah menyelesaikan ujian! Tetap semangat belajar.";

    const reviewList = studentMode
      ? (serverResult?.review || []).map((item) => ({
          key: item.no,
          no: item.no,
          type: item.type,
          level: item.level,
          stimulus: item.stimulus,
          question: item.question,
          media: item.media as SoalMediaItem[] | undefined,
          options: item.options,
          userAnsText: formatUserAnswer(item.type, item.options, item.userAnswer),
          correctSummary: item.correctSummary,
          check: item.correct,
          points: item.points,
          explanation: item.explanation,
        }))
      : (pkg?.questions || []).map((q) => ({
          key: q.no,
          no: q.no,
          type: q.type,
          level: q.level,
          stimulus: q.stimulus,
          question: q.question,
          media: q.media,
          options: q.options,
          userAnsText: formatUserAnswer(q.type, q.options, answers[q.no]),
          correctSummary: formatAnswerSummary(q),
          check: isCorrectAutoLocal(q, answers[q.no]),
          points: q.points,
          explanation: q.explanation,
        }));

    return (
      <div className="min-h-screen bg-gradient-to-br from-[#e7f1fc] via-[#f4f8fd] to-[#e4f0fb] text-slate-900 flex flex-col">
        <header className="bg-gradient-to-r from-[#092b54] via-[#0b4a96] to-[#0e67c2] text-white px-5 sm:px-8 h-16 flex items-center justify-between gap-4 shadow-md">
          <div className="min-w-0">
            <div className="text-[11px] uppercase tracking-[0.14em] text-sky-200 truncate">
              Hasil {studentMode ? "Ujian CBT" : "Simulasi CBT"} · {examMeta.shortLabel}
            </div>
            <div className="font-lentera font-bold text-sm sm:text-base truncate">
              {activePacket.mapel} — Kelas {activePacket.kelas} (Fase {activePacket.fase})
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {!studentMode && (
              <button
                type="button"
                onClick={resetPreview}
                className="h-9 px-3.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold inline-flex items-center gap-1.5 transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Ulangi</span>
              </button>
            )}
            <button
              type="button"
              onClick={onExit}
              className="h-9 px-4 rounded-xl bg-white text-[#0b4f9f] text-xs font-extrabold inline-flex items-center gap-1.5 hover:bg-sky-50 transition"
            >
              {studentMode ? <LogOut className="w-3.5 h-3.5" /> : <ArrowLeft className="w-3.5 h-3.5" />}
              <span>{studentMode ? "Selesai & Keluar" : "Kembali"}</span>
            </button>
          </div>
        </header>

        <main className="flex-1 max-w-4xl w-full mx-auto p-5 sm:p-8 space-y-6">
          {displayShowScore ? (
            <section className="bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-[0_18px_45px_rgba(11,74,150,0.09)] flex flex-col sm:flex-row items-center gap-6">
              <ScoreRing score={finalScore} />
              <div className="flex-1 text-center sm:text-left space-y-3 w-full">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700">
                    <Trophy className="w-4 h-4" />
                    <span>Ujian Selesai Dinilai</span>
                  </div>
                  <h2 className="font-lentera font-extrabold text-2xl text-slate-900 mt-1">
                    {encouragement}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Skor otomatis: <strong>{finalEarned}</strong> dari <strong>{finalMax}</strong>{" "}
                    poin (soal objektif &amp; isian)
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2.5 text-center">
                  <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3">
                    <div className="text-[11px] font-semibold text-slate-500">Dijawab</div>
                    <div className="font-lentera font-extrabold text-xl text-slate-900 tabular-nums mt-0.5">
                      {finalAnswered}/{total}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-emerald-50 border border-emerald-200/80 p-3">
                    <div className="text-[11px] font-semibold text-emerald-700">Benar</div>
                    <div className="font-lentera font-extrabold text-xl text-emerald-700 tabular-nums mt-0.5">
                      {finalCorrect}/{finalAutoTotal}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-amber-50 border border-amber-200/80 p-3">
                    <div className="text-[11px] font-semibold text-amber-800">Uraian</div>
                    <div className="font-lentera font-extrabold text-xl text-amber-800 tabular-nums mt-0.5">
                      {finalManual}
                    </div>
                  </div>
                </div>
              </div>
            </section>
          ) : (
            <section className="bg-white border border-slate-200/80 rounded-3xl p-8 text-center space-y-3 shadow-[0_18px_45px_rgba(11,74,150,0.09)]">
              <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 grid place-items-center mx-auto">
                <Award className="w-8 h-8" />
              </div>
              <h2 className="font-lentera font-extrabold text-2xl text-slate-900">
                Ujian Berhasil Dikirim!
              </h2>
              <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                Terima kasih sudah mengerjakan dengan jujur. Kamu telah menjawab{" "}
                <strong>{finalAnswered}</strong> dari <strong>{total}</strong> soal. Nilai akan
                diumumkan oleh guru sesuai jadwal.
              </p>
            </section>
          )}

          {studentMode ? (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-center gap-3 text-emerald-800 text-sm font-semibold">
              <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
              <span>
                Jawaban atas nama <strong>{studentInfo?.nama || "Siswa"}</strong> sudah tersimpan
                otomatis di Rekap Nilai guru.
              </span>
            </div>
          ) : (
            onSaveResult && (
              <section className="bg-white border border-sky-200 rounded-3xl p-5 sm:p-6 shadow-sm">
                {resultSaved ? (
                  <div className="flex items-center gap-3 text-emerald-700">
                    <CheckCircle2 className="w-5 h-5 shrink-0" />
                    <div className="text-sm font-semibold">
                      Nilai <span className="font-bold">{studentName}</span> ({localGrading.score})
                      berhasil dicatat ke menu Rekap Nilai!
                    </div>
                  </div>
                ) : (
                  <form onSubmit={(e) => void handleSaveToRekap(e)} className="space-y-3">
                    <div>
                      <h2 className="font-lentera font-bold text-base text-slate-900">
                        Simpan ke Rekap Nilai Kelas (Mode Pratinjau Guru)
                      </h2>
                      <p className="text-xs text-slate-500">
                        Masukkan nama siswa jika Anda ingin mencatat hasil uji coba ini ke menu
                        Rekap Nilai.
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <input
                        type="text"
                        value={studentName}
                        onChange={(e) => setStudentName(e.target.value)}
                        placeholder="Nama Lengkap Siswa *"
                        required
                        className="sm:col-span-2 h-10 px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#0b5ed7]"
                      />
                      <input
                        type="text"
                        inputMode="numeric"
                        value={studentNisn}
                        onChange={(e) =>
                          setStudentNisn(e.target.value.replace(/\D/g, "").slice(0, 20))
                        }
                        placeholder="NISN (opsional)"
                        className="h-10 px-3.5 rounded-xl border border-slate-300 text-sm font-mono text-slate-900 focus:outline-none focus:border-[#0b5ed7]"
                      />
                      <input
                        type="text"
                        value={studentRombel}
                        onChange={(e) =>
                          setStudentRombel(e.target.value.toUpperCase().slice(0, 10))
                        }
                        placeholder="Rombel (A/B)"
                        className="h-10 px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#0b5ed7]"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={savingResult || studentName.trim().length < 2}
                      className="h-10 px-5 rounded-xl bg-[#0b5ed7] text-white text-xs font-bold inline-flex items-center gap-2 hover:bg-[#094db3] disabled:opacity-50 transition"
                    >
                      {savingResult ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Save className="w-4 h-4" />
                      )}
                      <span>Simpan ke Rekap Nilai</span>
                    </button>
                  </form>
                )}
              </section>
            )
          )}

          {displayShowReview ? (
            <section className="space-y-3">
              <h2 className="font-lentera font-bold text-lg text-slate-900">
                Pembahasan per Soal
              </h2>
              {reviewList.map((item) => (
                <div
                  key={item.key}
                  className={`bg-white border-2 rounded-2xl p-5 space-y-2.5 shadow-sm ${
                    item.check === true
                      ? "border-emerald-200"
                      : item.check === false
                        ? "border-rose-200"
                        : "border-amber-200"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-bold text-slate-600">
                      No. {item.no} · {getQuestionTypeLabel(item.type)} · {item.level}
                    </div>
                    {item.check === true ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                        <CheckCircle2 className="w-4 h-4" />
                        Benar (+{item.points})
                      </span>
                    ) : item.check === false ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-600">
                        <XCircle className="w-4 h-4" />
                        Belum Tepat
                      </span>
                    ) : (
                      <span className="text-xs font-bold text-amber-700">
                        Koreksi Guru ({item.points} poin)
                      </span>
                    )}
                  </div>

                  {item.stimulus && (
                    <p className="text-xs text-slate-700 bg-[#fffaf0] border border-[#f2e2be] rounded-xl p-3 leading-relaxed">
                      {item.stimulus}
                    </p>
                  )}
                  <p className="text-sm font-semibold text-slate-900 leading-relaxed">
                    {item.question}
                  </p>
                  <SoalMediaStrip media={item.media} variant="light" />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1">
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5">
                      <span className="text-slate-500 block">Jawaban Anda:</span>
                      <span className="font-semibold text-slate-900">{item.userAnsText}</span>
                    </div>
                    <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-2.5">
                      <span className="text-emerald-700 block">Kunci / Pokok Jawaban:</span>
                      <span className="font-semibold text-emerald-900">
                        {item.correctSummary}
                      </span>
                    </div>
                  </div>
                  {item.explanation && (
                    <p className="text-xs text-slate-600 leading-relaxed pt-1">
                      <strong className="text-slate-800">Pembahasan:</strong> {item.explanation}
                    </p>
                  )}
                </div>
              ))}
            </section>
          ) : (
            <section className="bg-white border border-slate-200 rounded-2xl p-6 text-center text-sm text-slate-600 shadow-sm">
              Review dan pembahasan jawaban disembunyikan oleh pengawas pada pengaturan ujian ini.
            </section>
          )}
        </main>
      </div>
    );
  }

  // ==================== ACTIVE MODERN CBT EXAM SCREEN ====================
  const timerUrgent = remainingSec <= 300;
  const timerWarn = remainingSec > 300 && remainingSec <= 600;

  return (
    <div
      className={`min-h-screen bg-gradient-to-br from-[#e7f1fc] via-[#f4f8fd] to-[#e4f0fb] text-slate-900 flex flex-col ${
        antiCheatEnabled ? "select-none" : ""
      }`}
    >
      {/* Elevated Navy-to-Sky Header */}
      <header className="bg-gradient-to-r from-[#092b54] via-[#0b4a96] to-[#0f67be] text-white px-4 sm:px-6 h-16 flex items-center justify-between gap-3 shadow-[0_6px_24px_rgba(9,43,84,0.22)] sticky top-0 z-30">
        <div className="min-w-0">
          <div className="text-[10.5px] uppercase tracking-[0.14em] text-sky-200 font-bold truncate">
            {activePacket.schoolName}
            {studentMode && studentInfo ? ` · ${studentInfo.nama}` : ` · ${examMeta.shortLabel}`}
          </div>
          <div className="font-lentera font-bold text-sm sm:text-base truncate">
            {activePacket.mapel} · Kelas {activePacket.kelas}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Dynamic Countdown Timer */}
          <div
            className={`h-9 px-3 rounded-xl font-mono font-extrabold text-xs sm:text-sm tabular-nums inline-flex items-center gap-1.5 border transition ${
              timerUrgent
                ? "bg-rose-500 border-rose-300 text-white animate-pulse"
                : timerWarn
                  ? "bg-amber-400 border-amber-200 text-slate-950"
                  : "bg-white/15 border-white/20 text-white"
            }`}
          >
            <Clock className="w-4 h-4 shrink-0" />
            <span>{timeText}</span>
          </div>

          {/* Fullscreen Toggle */}
          <button
            type="button"
            onClick={() => (isFullscreen ? exitSafeFullscreen() : requestSafeFullscreen())}
            title={isFullscreen ? "Keluar layar penuh" : "Mode layar penuh"}
            aria-label={isFullscreen ? "Keluar layar penuh" : "Mode layar penuh"}
            className="hidden sm:grid w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 place-items-center transition"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          {/* Mobile Question Grid Button */}
          <button
            type="button"
            onClick={() => setGridOpen(true)}
            className="lg:hidden h-9 px-3 rounded-xl bg-white text-[#0b4f9f] font-bold text-xs inline-flex items-center gap-1.5 hover:bg-sky-50 transition"
          >
            <LayoutGrid className="w-4 h-4" />
            <span className="hidden sm:inline">Soal</span>
          </button>

          {/* Exit Button */}
          <button
            type="button"
            onClick={() => {
              if (studentMode) {
                setConfirmSubmit(true);
              } else {
                exitSafeFullscreen();
                onExit();
              }
            }}
            title={studentMode ? "Selesai Ujian" : "Keluar Simulasi"}
            aria-label={studentMode ? "Selesai Ujian" : "Keluar Simulasi"}
            className="h-9 w-9 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 grid place-items-center transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Thin Progress Line */}
      <div className="h-1.5 w-full bg-slate-200/80 sticky top-16 z-20 overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-[#0ea5e9] via-[#0b5ed7] to-[#10b981] transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Transient Security Toast */}
      {securityToast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[60] px-4 py-2 rounded-xl bg-slate-900/95 text-amber-300 text-xs font-bold shadow-xl border border-amber-400/40 pointer-events-none">
          {securityToast}
        </div>
      )}

      {/* Main Two-Column Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-7 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_272px] gap-6 items-start">
        {/* Left: Question Card + Bottom Nav */}
        <div className="space-y-4 min-w-0">
          <div className="bg-white border border-slate-200/85 rounded-3xl shadow-[0_14px_38px_rgba(11,74,150,0.08)] overflow-hidden">
            {/* Card Header Toolbar */}
            <div className="px-5 sm:px-7 py-3.5 bg-[#f8fbff] border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5 text-sm">
                <span className="inline-flex items-center gap-1.5 font-lentera font-extrabold text-slate-900">
                  <span>Soal</span>
                  <span className="min-w-[34px] h-7 px-2 rounded-lg bg-[#0b5ed7] text-white text-xs font-mono grid place-items-center tabular-nums">
                    {String(currentIdx + 1).padStart(2, "0")}
                  </span>
                  <span className="text-xs font-semibold text-slate-400">/ {total}</span>
                </span>
                <span className="text-xs font-semibold text-slate-500">
                  {getQuestionTypeLabel(currentQ.type)} · {currentQ.points} poin
                </span>
                {antiCheatEnabled && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-lg">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    Anti-Curang
                    {tabSwitchCount > 0 ? ` (${tabSwitchCount}×)` : ""}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 text-xs">
                <span className="hidden sm:inline text-slate-500 mr-1">Huruf:</span>
                <div className="inline-flex bg-slate-100 border border-slate-200 rounded-xl p-0.5">
                  {(
                    [
                      { id: "sm", label: "A-" },
                      { id: "md", label: "A" },
                      { id: "lg", label: "A+" },
                    ] as const
                  ).map((btn) => (
                    <button
                      key={btn.id}
                      type="button"
                      onClick={() => setFontScale(btn.id)}
                      className={`h-7 px-2.5 rounded-lg font-bold transition ${
                        fontScale === btn.id
                          ? "bg-[#0b5ed7] text-white shadow-sm"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Split Stimulus & Question */}
            <div
              className={`grid grid-cols-1 ${
                currentQ.stimulus ? "xl:grid-cols-2" : ""
              }`}
            >
              {currentQ.stimulus && (
                <div className="p-5 sm:p-7 bg-[#fffbf2] border-b xl:border-b-0 xl:border-r border-[#efe1be] space-y-2.5">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-amber-800">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Bacaan / Stimulus</span>
                  </div>
                  <p className={`text-slate-800 whitespace-pre-line ${textSizeCls}`}>
                    <ArabicText text={currentQ.stimulus} />
                  </p>
                </div>
              )}

              <div className="p-5 sm:p-7 space-y-5">
                <p className={`font-semibold text-slate-900 whitespace-pre-line ${textSizeCls}`}>
                  <ArabicText text={currentQ.question} />
                </p>

                <SoalMediaStrip media={currentQ.media} variant="light" />

                {/* PG (Single Answer) */}
                {currentQ.type === "pg" && currentQ.options && (
                  <div className="space-y-3">
                    {(optionOrderMap[currentQ.no] || currentQ.options.map((_, i) => i)).map(
                      (origIdx, displayIdx) => {
                        const opt = currentQ.options![origIdx];
                        const selected = answers[currentQ.no] === origIdx;
                        return (
                          <button
                            key={origIdx}
                            type="button"
                            onClick={() =>
                              setAnswers((prev) => ({ ...prev, [currentQ.no]: origIdx }))
                            }
                            className={`w-full text-left p-4 rounded-2xl border-2 flex items-start gap-3.5 transition-all duration-150 ${
                              selected
                                ? "border-[#0b5ed7] bg-[#e9f3ff] text-slate-900 shadow-[0_6px_18px_rgba(11,94,215,0.14)]"
                                : "border-slate-200 bg-white hover:border-sky-300 hover:bg-sky-50/40 text-slate-800"
                            }`}
                          >
                            <span
                              className={`w-8 h-8 rounded-full font-extrabold text-xs grid place-items-center shrink-0 mt-0.5 border-2 transition ${
                                selected
                                  ? "bg-[#0b5ed7] text-white border-[#0b5ed7]"
                                  : "bg-slate-50 text-slate-700 border-slate-300"
                              }`}
                            >
                              {OPTION_LETTERS[displayIdx] || displayIdx + 1}
                            </span>
                            <span className={`flex-1 ${textSizeCls}`}>
                              <ArabicText text={opt} />
                            </span>
                            {selected && (
                              <span className="w-6 h-6 rounded-full bg-[#0b5ed7] text-white grid place-items-center shrink-0 mt-1">
                                <Check className="w-3.5 h-3.5" />
                              </span>
                            )}
                          </button>
                        );
                      }
                    )}
                  </div>
                )}

                {/* PG Kompleks (Multi Answer) */}
                {currentQ.type === "pg_kompleks" && currentQ.options && (
                  <div className="space-y-3">
                    <p className="text-xs font-bold text-[#0b5ed7]">
                      * Pilih lebih dari satu jawaban yang benar.
                    </p>
                    {(optionOrderMap[currentQ.no] || currentQ.options.map((_, i) => i)).map(
                      (origIdx, displayIdx) => {
                        const opt = currentQ.options![origIdx];
                        const selected =
                          Array.isArray(answers[currentQ.no]) &&
                          (answers[currentQ.no] as number[]).includes(origIdx);
                        return (
                          <button
                            key={origIdx}
                            type="button"
                            onClick={() => toggleComplexOption(currentQ.no, origIdx)}
                            className={`w-full text-left p-4 rounded-2xl border-2 flex items-start gap-3.5 transition-all duration-150 ${
                              selected
                                ? "border-[#0b5ed7] bg-[#e9f3ff] text-slate-900 shadow-[0_6px_18px_rgba(11,94,215,0.14)]"
                                : "border-slate-200 bg-white hover:border-sky-300 hover:bg-sky-50/40 text-slate-800"
                            }`}
                          >
                            <span
                              className={`w-7 h-7 rounded-lg font-bold text-xs grid place-items-center shrink-0 mt-0.5 border-2 transition ${
                                selected
                                  ? "bg-[#0b5ed7] text-white border-[#0b5ed7]"
                                  : "bg-white text-transparent border-slate-300"
                              }`}
                            >
                              <Check className="w-4 h-4" />
                            </span>
                            <span className={`flex-1 ${textSizeCls}`}>
                              <strong className="mr-1.5">
                                {OPTION_LETTERS[displayIdx] || displayIdx + 1}.
                              </strong>
                              <ArabicText text={opt} />
                            </span>
                          </button>
                        );
                      }
                    )}
                  </div>
                )}

                {/* Benar / Salah */}
                {currentQ.type === "benar_salah" && (
                  <div className="grid grid-cols-2 gap-3 max-w-md">
                    {(["Benar", "Salah"] as const).map((label) => {
                      const selected = answers[currentQ.no] === label;
                      const isTrue = label === "Benar";
                      return (
                        <button
                          key={label}
                          type="button"
                          onClick={() =>
                            setAnswers((prev) => ({ ...prev, [currentQ.no]: label }))
                          }
                          className={`h-16 rounded-2xl border-2 font-lentera font-extrabold text-base inline-flex items-center justify-center gap-2 transition ${
                            selected
                              ? isTrue
                                ? "border-emerald-600 bg-emerald-50 text-emerald-800 shadow-[0_6px_18px_rgba(16,185,129,0.18)]"
                                : "border-rose-600 bg-rose-50 text-rose-800 shadow-[0_6px_18px_rgba(225,29,72,0.18)]"
                              : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                          }`}
                        >
                          {isTrue ? (
                            <CheckCircle2 className="w-5 h-5" />
                          ) : (
                            <XCircle className="w-5 h-5" />
                          )}
                          <span>{label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Isian Singkat */}
                {currentQ.type === "isian" && (
                  <div className="space-y-2">
                    <label htmlFor="cbt_isian" className="text-xs font-bold text-slate-600">
                      Ketik jawaban singkat Anda:
                    </label>
                    <input
                      id="cbt_isian"
                      type="text"
                      value={String(answers[currentQ.no] || "")}
                      onChange={(e) =>
                        setAnswers((prev) => ({ ...prev, [currentQ.no]: e.target.value }))
                      }
                      placeholder="Tulis jawaban di sini..."
                      className="select-text w-full h-12 px-4 rounded-2xl border-2 border-slate-300 focus:border-[#0b5ed7] focus:ring-4 focus:ring-[#0b5ed7]/10 focus:outline-none text-slate-900 bg-white text-base transition"
                    />
                  </div>
                )}

                {/* Uraian */}
                {currentQ.type === "uraian" && (
                  <div className="space-y-2">
                    <label htmlFor="cbt_uraian" className="text-xs font-bold text-slate-600">
                      Ketik jawaban uraian Anda (dikoreksi guru setelah selesai):
                    </label>
                    <textarea
                      id="cbt_uraian"
                      rows={5}
                      value={String(answers[currentQ.no] || "")}
                      onChange={(e) =>
                        setAnswers((prev) => ({ ...prev, [currentQ.no]: e.target.value }))
                      }
                      placeholder="Tuliskan penjelasan lengkap Anda di sini..."
                      className="select-text w-full p-4 rounded-2xl border-2 border-slate-300 focus:border-[#0b5ed7] focus:ring-4 focus:ring-[#0b5ed7]/10 focus:outline-none text-slate-900 bg-white text-base transition"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Bottom Navigation Bar */}
          <div className="bg-white/95 backdrop-blur border border-slate-200/85 rounded-2xl p-3 sm:p-3.5 shadow-[0_8px_24px_rgba(11,74,150,0.06)] flex flex-wrap items-center justify-between gap-2.5">
            <button
              type="button"
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              className="h-11 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-800 font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 transition"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Sebelumnya</span>
            </button>

            <button
              type="button"
              onClick={() => toggleDoubt(currentQ.no)}
              className={`h-11 px-5 rounded-xl font-bold text-xs sm:text-sm inline-flex items-center gap-2 transition ${
                doubtful.has(currentQ.no)
                  ? "bg-amber-500 text-white shadow-sm"
                  : "bg-amber-100 hover:bg-amber-200 text-amber-900"
              }`}
            >
              <Flag className="w-4 h-4" />
              <span>{doubtful.has(currentQ.no) ? "Batalkan Ragu" : "Ragu-ragu"}</span>
            </button>

            {currentIdx < total - 1 ? (
              <button
                type="button"
                onClick={() => setCurrentIdx((i) => Math.min(total - 1, i + 1))}
                className="h-11 px-5 rounded-xl bg-[#0b5ed7] hover:bg-[#094db3] text-white font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 shadow-[0_6px_16px_rgba(11,94,215,0.28)] transition"
              >
                <span>Berikutnya</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmSubmit(true)}
                className="h-11 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 shadow-[0_6px_16px_rgba(16,185,129,0.28)] transition"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Selesai &amp; Kumpulkan</span>
              </button>
            )}
          </div>
        </div>

        {/* Right: Persistent Desktop Quick-Jump Question Grid Sidebar */}
        <aside className="hidden lg:flex flex-col bg-white border border-slate-200/85 rounded-3xl p-5 shadow-[0_14px_38px_rgba(11,74,150,0.08)] sticky top-24 space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-lentera font-bold text-slate-900">Navigasi Soal</span>
              <span className="font-mono font-bold text-[#0b5ed7] tabular-nums">
                {answeredCount}/{total}
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#0ea5e9] to-[#10b981] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-5 gap-2 max-h-[360px] overflow-y-auto pr-0.5">
            {orderedQuestions.map((q, idx) => {
              const isDoubt = doubtful.has(q.no);
              const done = isAnswered(q, answers[q.no]);
              const isCurrent = idx === currentIdx;
              return (
                <button
                  key={q.no}
                  type="button"
                  onClick={() => setCurrentIdx(idx)}
                  className={`h-10 rounded-xl font-mono font-bold text-xs border-2 transition ${
                    isDoubt
                      ? "bg-amber-400 border-amber-500 text-slate-950"
                      : done
                        ? "bg-[#0b5ed7] border-[#0b5ed7] text-white"
                        : "bg-slate-50 border-slate-200 text-slate-700 hover:border-sky-300"
                  } ${isCurrent ? "ring-2 ring-offset-2 ring-slate-900" : ""}`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-3 gap-1.5 text-[10.5px] font-semibold text-slate-600 pt-2 border-t border-slate-100 text-center">
            <div>
              <span className="block w-3 h-3 rounded bg-[#0b5ed7] mx-auto mb-1" />
              Jawab ({answeredCount})
            </div>
            <div>
              <span className="block w-3 h-3 rounded bg-amber-400 mx-auto mb-1" />
              Ragu ({doubtful.size})
            </div>
            <div>
              <span className="block w-3 h-3 rounded bg-slate-100 border border-slate-300 mx-auto mb-1" />
              Kosong ({total - answeredCount})
            </div>
          </div>

          <button
            type="button"
            onClick={() => setConfirmSubmit(true)}
            className="w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-[0_6px_16px_rgba(16,185,129,0.24)] transition"
          >
            Selesai &amp; Kumpulkan
          </button>
        </aside>
      </main>

      {/* Mobile Question Grid Drawer */}
      {gridOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setGridOpen(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-md w-full p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-lentera font-bold text-lg text-slate-900">Daftar Nomor Soal</h3>
              <button
                type="button"
                onClick={() => setGridOpen(false)}
                className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 grid place-items-center text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-5 gap-2 max-h-[55vh] overflow-y-auto">
              {orderedQuestions.map((q, idx) => {
                const isDoubt = doubtful.has(q.no);
                const done = isAnswered(q, answers[q.no]);
                const isCurrent = idx === currentIdx;
                return (
                  <button
                    key={q.no}
                    type="button"
                    onClick={() => {
                      setCurrentIdx(idx);
                      setGridOpen(false);
                    }}
                    className={`h-11 rounded-xl font-mono font-bold text-sm border-2 transition ${
                      isDoubt
                        ? "bg-amber-400 border-amber-500 text-slate-950"
                        : done
                          ? "bg-[#0b5ed7] border-[#0b5ed7] text-white"
                          : "bg-slate-50 border-slate-200 text-slate-700"
                    } ${isCurrent ? "ring-2 ring-offset-1 ring-slate-900" : ""}`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-4 text-[11px] font-semibold text-slate-600 pt-2 border-t border-slate-200">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-[#0b5ed7]" /> Dijawab ({answeredCount})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-amber-400" /> Ragu ({doubtful.size})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-slate-100 border border-slate-300" /> Kosong (
                {total - answeredCount})
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                setGridOpen(false);
                setConfirmSubmit(true);
              }}
              className="w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm transition"
            >
              Selesai &amp; Kumpulkan
            </button>
          </div>
        </div>
      )}

      {/* Submit Confirmation Modal */}
      {confirmSubmit && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !submittingExam && setConfirmSubmit(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-sm w-full p-6 space-y-4 shadow-2xl text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 grid place-items-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h3 className="font-lentera font-bold text-lg text-slate-900">
              Kumpulkan Jawaban Ujian?
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Kamu sudah menjawab <strong>{answeredCount}</strong> dari <strong>{total}</strong>{" "}
              soal{doubtful.size > 0 ? ` (${doubtful.size} masih ragu-ragu)` : ""}.{" "}
              {studentMode
                ? "Setelah dikirim, jawaban langsung masuk ke Rekap Nilai guru."
                : "Hasil simulasi akan ditampilkan sesuai pengaturan ujian."}
            </p>
            {submitError && (
              <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl p-2.5">
                {submitError}
              </p>
            )}
            <div className="flex items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                disabled={submittingExam}
                onClick={() => setConfirmSubmit(false)}
                className="h-10 px-4 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Periksa Lagi
              </button>
              <button
                type="button"
                disabled={submittingExam}
                onClick={() => void handleFinalizeSubmit()}
                className="h-10 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                {submittingExam && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Ya, Kumpulkan</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Anti-Cheat Lock Overlay */}
      {screenLocked && (
        <div className="fixed inset-0 z-[70] bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4">
          <form
            onSubmit={(e) => void handleUnlockScreen(e)}
            className="bg-white rounded-3xl max-w-sm w-full p-6 space-y-4 shadow-2xl text-center"
          >
            <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 grid place-items-center mx-auto">
              <Lock className="w-7 h-7" />
            </div>
            <div className="space-y-1.5">
              <h3 className="font-lentera font-extrabold text-xl text-slate-900">
                Layar Ujian Terkunci
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">{lockReason}</p>
              <p className="text-xs font-bold text-rose-600">
                Total peringatan: {tabSwitchCount} kali
              </p>
            </div>

            <div className="space-y-1.5 text-left">
              <label
                htmlFor="cbt_pin_unlock"
                className="block text-xs font-bold text-slate-700"
              >
                Kode PIN Buka Blokir Pengawas
              </label>
              <input
                id="cbt_pin_unlock"
                type="password"
                inputMode="numeric"
                value={pinInput}
                onChange={(e) => {
                  setPinInput(e.target.value.replace(/\D/g, "").slice(0, 8));
                  setPinError("");
                }}
                placeholder="Masukkan PIN pengawas"
                className="select-text w-full h-11 px-3.5 rounded-xl border-2 border-slate-300 text-center font-mono text-base tracking-[0.25em] text-slate-900 focus:outline-none focus:border-[#0b5ed7]"
              />
              {pinError && <p className="text-xs font-semibold text-rose-600">{pinError}</p>}
            </div>

            <div className="space-y-2 pt-1">
              <button
                type="submit"
                disabled={verifyingPin}
                className="w-full h-11 rounded-xl bg-[#0b5ed7] hover:bg-[#094db3] text-white text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60 transition"
              >
                {verifyingPin && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Buka Kunci &amp; Lanjutkan</span>
              </button>
              {studentMode ? (
                <p className="text-[11px] text-slate-500 leading-relaxed pt-1">
                  Pengawas juga dapat membuka kunci layarmu secara langsung dari menu{" "}
                  <strong>Pantau Ujian (Live)</strong>. Layar akan terbuka otomatis dalam beberapa
                  detik.
                </p>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    exitSafeFullscreen();
                    onExit();
                  }}
                  className="w-full h-9 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition"
                >
                  Akhiri Pratinjau Simulasi
                </button>
              )}
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
