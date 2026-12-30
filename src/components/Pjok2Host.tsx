import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Save } from "lucide-react";
import { PoseStage } from "../pjok2/components/PoseStage";
import { CalibrationDrawer } from "../pjok2/components/CalibrationDrawer";
import { SaveScoreModal } from "../pjok2/components/SaveScoreModal";
import { ScoresView } from "../pjok2/components/ScoresView";
import { QuizBankView } from "../pjok2/components/QuizBankView";
import { TestQuizModal } from "../pjok2/components/TestQuizModal";
import { Court3DView } from "../pjok2/components/Court3DView";
import { SoccerCourt3DView } from "../pjok2/components/SoccerCourt3DView";
import { BasketballCourt3DView } from "../pjok2/components/BasketballCourt3DView";
import { AthleticsCourt3DView } from "../pjok2/components/AthleticsCourt3DView";
import { BadmintonCourt3DView } from "../pjok2/components/BadmintonCourt3DView";
import { GymnasticsCourt3DView } from "../pjok2/components/GymnasticsCourt3DView";
import { LabSidebar } from "../pjok2/components/LabSidebar";
import { BrandingModal } from "../pjok2/components/BrandingModal";
import {
  DEFAULT_CALIBRATION,
  type CalibrationConfig,
  type InputSourceMode,
  type QuizQuestion,
  type ReferencePoseRecord,
  type SportId,
  type StudentScoreRecord,
  type TechniqueEvaluation,
  type TechniqueId,
} from "../pjok2/types/pjok";
import {
  getDefaultTechniqueForSport,
  getTechniqueSpec,
  isAthleticsTechnique,
  isBadmintonTechnique,
  isBasketballTechnique,
  isPostureCheckTechnique,
  isSenamTechnique,
  isSoccerTechnique,
} from "../pjok2/lib/volleyballRules";
import { AudioCoach } from "../pjok2/lib/audioFeedback";
import { sportAudio } from "../pjok2/lib/sportAudioEngine";
import type { BallEvent } from "../pjok2/lib/volleyballPhysics";
import {
  computeGrade,
  loadScoreRecords,
  saveScoreRecords,
} from "../pjok2/lib/scoreStorage";
import {
  getReferenceKey,
  loadAllReferences,
  saveReferenceMap,
  type ReferencePoseMap,
} from "../pjok2/lib/referenceStorage";
import {
  DEFAULT_QUIZ_QUESTIONS,
  loadQuizQuestions,
  pickQuizForTechnique,
  saveQuizQuestions,
} from "../pjok2/lib/quizStorage";
import {
  loadBranding,
  saveBranding,
  type BrandingConfig,
  type SportBranchId,
} from "../pjok2/lib/brandingStorage";
import { disposePoseLandmarker, type ModelQuality } from "../pjok2/lib/poseLandmarker";

export type Pjok2HostMode = "lapangan" | "postur" | "soal" | "rekap";

interface Pjok2HostProps {
  mode: Pjok2HostMode;
  initialSport?: SportId;
  standaloneSportOnly?: boolean;
  fullScreen?: boolean;
  schoolName?: string;
  getAuthToken?: () => Promise<string | null>;
  onSportChange?: (sport: SportId) => void;
  onNotify?: (text: string, type?: "success" | "error" | "info") => void;
}

const CALIBRATION_KEY = "volitrack_pjok_calibration_v2";
const HOLD_TARGET_SEC = 1.5;
const TEST_TARGET_BALLS = 5;

function loadCalibration(): CalibrationConfig {
  try {
    const raw = window.localStorage.getItem(CALIBRATION_KEY);
    if (!raw) return DEFAULT_CALIBRATION;
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_CALIBRATION, ...parsed };
  } catch {
    return DEFAULT_CALIBRATION;
  }
}

export const Pjok2Host: React.FC<Pjok2HostProps> = ({
  mode,
  initialSport,
  standaloneSportOnly = false,
  fullScreen = false,
  schoolName,
  getAuthToken,
  onSportChange,
  onNotify,
}) => {
  const [techniqueId, setTechniqueId] = useState<TechniqueId>(() =>
    getDefaultTechniqueForSport(initialSport || "bola_voli")
  );
  const [sourceMode, setSourceMode] = useState<InputSourceMode>("demo");
  const [calibration, setCalibration] = useState<CalibrationConfig>(loadCalibration);
  const [calibrationOpen, setCalibrationOpen] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [modelQuality, setModelQuality] = useState<ModelQuality>("lite");
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState("");
  const [evaluation, setEvaluation] = useState<TechniqueEvaluation | null>(null);
  const [validReps, setValidReps] = useState(0);
  const [holdProgress, setHoldProgress] = useState(0);
  const [totalHoldSec, setTotalHoldSec] = useState(0);
  const [sessionAvgScore, setSessionAvgScore] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  const [resetSignal, setResetSignal] = useState(0);
  const [localToast, setLocalToast] = useState<string | null>(null);
  const [records, setRecords] = useState<StudentScoreRecord[]>(() => loadScoreRecords());
  const [references, setReferences] = useState<ReferencePoseMap>(() => loadAllReferences());
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>(() => loadQuizQuestions());
  const [branding, setBranding] = useState<BrandingConfig>(() => {
    const loaded = loadBranding();
    return {
      ...loaded,
      orgName: loaded.orgName || schoolName || "KKG PJOK",
      activeSport: (initialSport || loaded.activeSport || "bola_voli") as SportBranchId,
    };
  });
  const [brandingOpen, setBrandingOpen] = useState(false);

  // 5-ball Test Mode + Quick Quiz state
  const [testModeActive, setTestModeActive] = useState(false);
  const [testResults, setTestResults] = useState<Array<"hit_ideal" | "hit_weak" | "miss">>([]);
  const [quizOpen, setQuizOpen] = useState(false);
  const [activeQuizQuestions, setActiveQuizQuestions] = useState<QuizQuestion[]>([]);
  const [pendingPracticeScore, setPendingPracticeScore] = useState(0);
  const [pendingSuccessCount, setPendingSuccessCount] = useState(0);

  const audioRef = useRef(new AudioCoach());
  const scoreSumRef = useRef(0);
  const scoreCountRef = useRef(0);
  const lastEvalTimeRef = useRef<number | null>(null);
  const currentHoldRef = useRef(0);
  const repCountedForHoldRef = useRef(false);
  const voiceRef = useRef(voiceEnabled);
  const sourceModeRef = useRef(sourceMode);
  const testModeRef = useRef(testModeActive);
  const techniqueIdRef = useRef(techniqueId);
  const quizQuestionsRef = useRef(quizQuestions);
  const testResultsRef = useRef(testResults);

  const showToast = useCallback(
    (msg: string) => {
      if (onNotify) {
        onNotify(msg, "info");
        return;
      }
      setLocalToast(msg);
      window.setTimeout(() => {
        setLocalToast((prev) => (prev === msg ? null : prev));
      }, 2800);
    },
    [onNotify]
  );

  // Sync external initialSport prop when parent switches sport shortcut
  useEffect(() => {
    if (!initialSport) return;
    setBranding((prev) =>
      prev.activeSport === initialSport
        ? prev
        : { ...prev, activeSport: initialSport as SportBranchId }
    );
  }, [initialSport]);

  useEffect(() => {
    voiceRef.current = voiceEnabled;
    if (!voiceEnabled) audioRef.current.stop();
  }, [voiceEnabled]);

  useEffect(() => {
    sourceModeRef.current = sourceMode;
  }, [sourceMode]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CALIBRATION_KEY, JSON.stringify(calibration));
    } catch {
      // ignore storage errors
    }
  }, [calibration]);

  useEffect(() => {
    saveScoreRecords(records);
  }, [records]);

  useEffect(() => {
    saveReferenceMap(references);
  }, [references]);

  useEffect(() => {
    saveQuizQuestions(quizQuestions);
    quizQuestionsRef.current = quizQuestions;
  }, [quizQuestions]);

  useEffect(() => {
    saveBranding(branding);
  }, [branding]);

  useEffect(() => {
    testModeRef.current = testModeActive;
  }, [testModeActive]);

  useEffect(() => {
    techniqueIdRef.current = techniqueId;
  }, [techniqueId]);

  useEffect(() => {
    testResultsRef.current = testResults;
  }, [testResults]);

  useEffect(() => {
    sportAudio.setAuthTokenProvider(getAuthToken ?? null);
  }, [getAuthToken]);

  useEffect(() => {
    return () => {
      disposePoseLandmarker();
      audioRef.current.stop();
    };
  }, []);

  const resetSession = useCallback(() => {
    scoreSumRef.current = 0;
    scoreCountRef.current = 0;
    lastEvalTimeRef.current = null;
    currentHoldRef.current = 0;
    repCountedForHoldRef.current = false;
    setValidReps(0);
    setHoldProgress(0);
    setTotalHoldSec(0);
    setSessionAvgScore(0);
    setBestScore(0);
    setResetSignal((n) => n + 1);
  }, []);

  const activeSport: SportId =
    standaloneSportOnly && initialSport
      ? initialSport
      : branding.activeSport === "sepak_bola"
        ? "sepak_bola"
        : branding.activeSport === "bola_basket"
          ? "bola_basket"
          : branding.activeSport === "atletik"
            ? "atletik"
            : branding.activeSport === "bulu_tangkis"
              ? "bulu_tangkis"
              : branding.activeSport === "senam_lantai"
                ? "senam_lantai"
                : "bola_voli";

  // Ensure valid posture-check sport & technique when entering postur mode
  useEffect(() => {
    if (mode !== "postur") return;
    if (activeSport !== "bola_voli" && activeSport !== "sepak_bola") {
      setBranding((prev) => ({ ...prev, activeSport: "bola_voli" }));
      setTechniqueId(getDefaultTechniqueForSport("bola_voli"));
      resetSession();
    } else if (!isPostureCheckTechnique(techniqueId)) {
      setTechniqueId(getDefaultTechniqueForSport(activeSport));
      resetSession();
    }
  }, [mode, activeSport, techniqueId, resetSession]);

  const handleSelectTechnique = useCallback(
    (id: TechniqueId) => {
      setTechniqueId(id);
      setTestModeActive(false);
      setTestResults([]);
      resetSession();
      setEvaluation(null);
    },
    [resetSession]
  );

  const handleChangeSport = useCallback(
    (sport: SportId) => {
      setBranding((prev) => ({ ...prev, activeSport: sport as SportBranchId }));
      onSportChange?.(sport);
      const cur = techniqueIdRef.current;
      const needsSwitch =
        (sport === "sepak_bola" && !isSoccerTechnique(cur)) ||
        (sport === "bola_basket" && !isBasketballTechnique(cur)) ||
        (sport === "atletik" && !isAthleticsTechnique(cur)) ||
        (sport === "bulu_tangkis" && !isBadmintonTechnique(cur)) ||
        (sport === "senam_lantai" && !isSenamTechnique(cur)) ||
        (sport === "bola_voli" &&
          (isSoccerTechnique(cur) ||
            isBasketballTechnique(cur) ||
            isAthleticsTechnique(cur) ||
            isBadmintonTechnique(cur) ||
            isSenamTechnique(cur)));
      if (needsSwitch) {
        setTechniqueId(getDefaultTechniqueForSport(sport));
        setTestModeActive(false);
        setTestResults([]);
        resetSession();
        setEvaluation(null);
      }
      showToast(
        sport === "sepak_bola"
          ? "Cabang aktif: Sepak Bola"
          : sport === "bola_basket"
            ? "Cabang aktif: Bola Basket"
            : sport === "atletik"
              ? "Cabang aktif: Atletik"
              : sport === "bulu_tangkis"
                ? "Cabang aktif: Bulu Tangkis"
                : sport === "senam_lantai"
                  ? "Cabang aktif: Senam Lantai"
                  : "Cabang aktif: Bola Voli"
      );
    },
    [onSportChange, resetSession, showToast]
  );

  useEffect(() => {
    const needsSwitch =
      (activeSport === "sepak_bola" && !isSoccerTechnique(techniqueId)) ||
      (activeSport === "bola_basket" && !isBasketballTechnique(techniqueId)) ||
      (activeSport === "atletik" && !isAthleticsTechnique(techniqueId)) ||
      (activeSport === "bulu_tangkis" && !isBadmintonTechnique(techniqueId)) ||
      (activeSport === "senam_lantai" && !isSenamTechnique(techniqueId)) ||
      (activeSport === "bola_voli" &&
        (isSoccerTechnique(techniqueId) ||
          isBasketballTechnique(techniqueId) ||
          isAthleticsTechnique(techniqueId) ||
          isBadmintonTechnique(techniqueId) ||
          isSenamTechnique(techniqueId)));
    if (needsSwitch) {
      setTechniqueId(getDefaultTechniqueForSport(activeSport));
    }
  }, [activeSport, techniqueId]);

  const handleStartTest = useCallback(() => {
    setCalibration((prev) => ({ ...prev, showBall: true }));
    resetSession();
    setTestResults([]);
    setTestModeActive(true);
    setQuizOpen(false);
    showToast(`Mode Tes dimulai! Lakukan ${TEST_TARGET_BALLS} percobaan bola`);
  }, [resetSession, showToast]);

  const handleCancelTest = useCallback(() => {
    setTestModeActive(false);
    setTestResults([]);
    showToast("Mode Tes dibatalkan");
  }, [showToast]);

  const handleBallEvent = useCallback((evt: BallEvent) => {
    if (evt.type === "hit_ideal") {
      audioRef.current.playBallHit("ideal", voiceRef.current);
      setValidReps((prev) => prev + 1);
    } else if (evt.type === "hit_weak") {
      audioRef.current.playBallHit("weak", voiceRef.current);
      if (sourceModeRef.current !== "demo") {
        audioRef.current.speak(evt.feedbackText, voiceRef.current);
      }
    } else if (evt.type === "miss") {
      audioRef.current.playBallHit("miss", voiceRef.current);
    }

    if (testModeRef.current) {
      const next = [...testResultsRef.current, evt.type];
      testResultsRef.current = next;
      setTestResults(next);
      if (next.length >= TEST_TARGET_BALLS) {
        const ballAvg =
          next.reduce(
            (sum, r) => sum + (r === "hit_ideal" ? 100 : r === "hit_weak" ? 60 : 25),
            0
          ) / next.length;
        const postureAvg =
          scoreCountRef.current > 0 ? scoreSumRef.current / scoreCountRef.current : ballAvg;
        const practice = Math.round(ballAvg * 0.55 + postureAvg * 0.45);
        const successes = next.filter((r) => r === "hit_ideal").length;
        setPendingPracticeScore(practice);
        setPendingSuccessCount(successes);
        setActiveQuizQuestions(
          pickQuizForTechnique(quizQuestionsRef.current, techniqueIdRef.current, 2)
        );
        setTestModeActive(false);
        setQuizOpen(true);
        audioRef.current.chimeSuccess(voiceRef.current);
      }
    }
  }, []);

  const handleEvaluation = useCallback(
    (evalRes: TechniqueEvaluation | null) => {
      setEvaluation(evalRes);
      const now = performance.now();
      const dt =
        lastEvalTimeRef.current !== null
          ? Math.min(0.4, Math.max(0, (now - lastEvalTimeRef.current) / 1000))
          : 0;
      lastEvalTimeRef.current = now;
      if (!evalRes || evalRes.status === "tidak_terlihat") {
        currentHoldRef.current = 0;
        repCountedForHoldRef.current = false;
        setHoldProgress(0);
        return;
      }
      scoreSumRef.current += evalRes.overallScore;
      scoreCountRef.current += 1;
      setSessionAvgScore(Math.round(scoreSumRef.current / scoreCountRef.current));
      setBestScore((prev) => Math.max(prev, evalRes.overallScore));
      if (evalRes.status === "ideal") {
        currentHoldRef.current += dt;
        setTotalHoldSec((prev) => prev + dt);
        setHoldProgress(Math.min(1, currentHoldRef.current / HOLD_TARGET_SEC));
        if (currentHoldRef.current >= HOLD_TARGET_SEC && !repCountedForHoldRef.current) {
          repCountedForHoldRef.current = true;
          if (!calibration.showBall) {
            setValidReps((prev) => prev + 1);
            audioRef.current.chimeSuccess(voiceRef.current);
          }
        }
      } else {
        currentHoldRef.current = Math.max(0, currentHoldRef.current - dt * 1.5);
        if (currentHoldRef.current < 0.25) {
          repCountedForHoldRef.current = false;
        }
        setHoldProgress(Math.min(1, currentHoldRef.current / HOLD_TARGET_SEC));
      }
    },
    [calibration.showBall]
  );

  const handleDevicesLoaded = useCallback(
    (list: MediaDeviceInfo[]) => {
      setDevices(list);
      if (list.length > 0 && !selectedDeviceId) {
        setSelectedDeviceId(list[0].deviceId);
      }
    },
    [selectedDeviceId]
  );

  const technique = useMemo(() => getTechniqueSpec(techniqueId), [techniqueId]);
  const activeRefKey = getReferenceKey(techniqueId, calibration.viewAngle);
  const activeReferencePose = references[activeRefKey] ?? null;

  const handleSaveReference = useCallback(
    (record: ReferencePoseRecord) => {
      const key = getReferenceKey(record.techniqueId, record.viewAngle);
      setReferences((prev) => ({ ...prev, [key]: record }));
      setCalibration((prev) => ({ ...prev, showReferenceGhost: true }));
      showToast(`Acuan ${technique.shortTitle} berhasil disimpan!`);
    },
    [technique.shortTitle, showToast]
  );

  const handleDeleteReference = useCallback(() => {
    setReferences((prev) => {
      const next = { ...prev };
      delete next[activeRefKey];
      return next;
    });
    showToast(`Acuan ${technique.shortTitle} dihapus, kembali ke standar bawaan`);
  }, [activeRefKey, technique.shortTitle, showToast]);

  const handleSaveRecord = useCallback(
    (payload: { studentName: string; className: string; notes: string }) => {
      const avg = sessionAvgScore > 0 ? sessionAvgScore : evaluation?.overallScore ?? 0;
      const best = Math.max(bestScore, evaluation?.overallScore ?? 0, avg);
      const record: StudentScoreRecord = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        studentName: payload.studentName,
        className: payload.className,
        techniqueId: technique.id,
        techniqueTitle: technique.title,
        averageScore: avg,
        bestScore: best,
        validReps,
        holdSeconds: totalHoldSec,
        grade: computeGrade(avg),
        notes: payload.notes,
        createdAt: new Date().toISOString(),
        practiceScore: avg,
      };
      setRecords((prev) => [record, ...prev]);
      showToast(`Nilai ${record.studentName} berhasil disimpan`);
    },
    [sessionAvgScore, evaluation, bestScore, technique, validReps, totalHoldSec, showToast]
  );

  const handleSaveTestResult = useCallback(
    (payload: {
      studentName: string;
      className: string;
      notes: string;
      finalScore: number;
      practiceScore: number;
      quizScore: number;
      quizCorrect: number;
      quizTotal: number;
    }) => {
      const record: StudentScoreRecord = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        studentName: payload.studentName,
        className: payload.className,
        techniqueId: technique.id,
        techniqueTitle: technique.title,
        averageScore: payload.finalScore,
        bestScore: Math.max(bestScore, payload.practiceScore, payload.finalScore),
        validReps: pendingSuccessCount,
        holdSeconds: totalHoldSec,
        grade: computeGrade(payload.finalScore),
        notes: payload.notes,
        createdAt: new Date().toISOString(),
        practiceScore: payload.practiceScore,
        quizScore: payload.quizScore,
        quizCorrect: payload.quizCorrect,
        quizTotal: payload.quizTotal,
        testSuccessCount: pendingSuccessCount,
      };
      setRecords((prev) => [record, ...prev]);
      showToast(`Nilai tes ${record.studentName} berhasil disimpan`);
    },
    [technique, bestScore, pendingSuccessCount, totalHoldSec, showToast]
  );

  const handleSaveQuizQuestion = useCallback(
    (q: QuizQuestion) => {
      setQuizQuestions((prev) => {
        const idx = prev.findIndex((item) => item.id === q.id);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = q;
          return next;
        }
        return [q, ...prev];
      });
      showToast("Soal berhasil disimpan");
    },
    [showToast]
  );

  const handleSaveManyQuizQuestions = useCallback(
    (incoming: QuizQuestion[]) => {
      if (incoming.length === 0) return;
      setQuizQuestions((prev) => [...incoming, ...prev]);
      showToast(`${incoming.length} soal ditambahkan ke Bank Soal PJOK`);
    },
    [showToast]
  );

  const handleDeleteQuizQuestion = useCallback(
    (id: string) => {
      setQuizQuestions((prev) => prev.filter((q) => q.id !== id));
      showToast("Soal dihapus");
    },
    [showToast]
  );

  const handleResetQuizDefaults = useCallback(() => {
    setQuizQuestions(DEFAULT_QUIZ_QUESTIONS);
    showToast("Bank soal dikembalikan ke soal bawaan");
  }, [showToast]);

  const renderCourt = () => {
    if (activeSport === "sepak_bola") return <SoccerCourt3DView />;
    if (activeSport === "bola_basket") return <BasketballCourt3DView />;
    if (activeSport === "atletik") return <AthleticsCourt3DView />;
    if (activeSport === "bulu_tangkis") return <BadmintonCourt3DView />;
    if (activeSport === "senam_lantai") return <GymnasticsCourt3DView />;
    return <Court3DView />;
  };

  return (
    <div
      className={
        mode === "rekap"
          ? "w-full flex flex-col bg-transparent text-ink"
          : `pjok2-surface w-full flex flex-col bg-[#F5F7FA] text-[#0F172A] overflow-hidden ${
              fullScreen
                ? "h-full flex-1 min-h-0 rounded-none border-0 shadow-none"
                : "rounded-2xl border border-line/80 shadow-xl"
            }`
      }
    >
      {/* Compact Context Bar for Cek Postur & Identitas */}
      {mode === "postur" && (
        <div className="shrink-0 bg-[#131A4D] text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-white/10">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setBrandingOpen(true)}
              title="Ubah identitas / logo PJOK"
              className="w-7 h-7 rounded-full bg-white p-0.5 flex items-center justify-center shrink-0 overflow-hidden"
            >
              <img
                src="/assets/aistudio/WhatsApp_Image_2026-01-13_at_21.44.46_f2458d4e.jpeg"
                alt="Logo KKG PJOK Kec. Sukomoro"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain rounded-full"
              />
            </button>
            <div className="min-w-0">
              <div className="text-xs font-bold leading-tight truncate">
                Sensor Kamera & Analisis Postur AI
              </div>
              <div className="text-[11px] text-slate-300 truncate">
                {technique.title} · Skor tersimpan: {records.length}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSaveOpen(true)}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#FACC15] hover:bg-[#FDE047] text-[#0F172A] text-xs font-bold transition whitespace-nowrap shrink-0"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Simpan Skor</span>
          </button>
        </div>
      )}

      {/* MODE 1: 6-Sport 3D Courts */}
      {mode === "lapangan" && (
        <div
          className={`relative w-full flex flex-col md:flex-row overflow-hidden ${
            fullScreen
              ? "flex-1 h-full min-h-0"
              : standaloneSportOnly
                ? "h-[calc(100vh-124px)] min-h-[580px]"
                : "h-[calc(100vh-176px)] min-h-[600px]"
          }`}
        >
          {!standaloneSportOnly && (
            <LabSidebar activeSport={activeSport} onChangeSport={handleChangeSport} />
          )}
          <div className="relative flex-1 min-w-0 min-h-0 w-full flex flex-col">
            {renderCourt()}
          </div>
        </div>
      )}

      {/* MODE 2: AI Camera Posture Check */}
      {mode === "postur" && (
        <div className="relative w-full h-[calc(100vh-196px)] min-h-[600px] flex flex-col overflow-hidden">
          <PoseStage
            activeSport={activeSport}
            onChangeSport={handleChangeSport}
            techniqueId={techniqueId}
            onSelectTechnique={handleSelectTechnique}
            sourceMode={sourceMode}
            onChangeSourceMode={(nextMode) => {
              setSourceMode(nextMode);
              resetSession();
            }}
            calibration={calibration}
            onToggleMirror={() =>
              setCalibration((prev) => ({ ...prev, mirror: !prev.mirror }))
            }
            onChangeViewAngle={(viewAngle) => {
              setCalibration((prev) => ({ ...prev, viewAngle }));
              resetSession();
            }}
            onToggleBall={() =>
              setCalibration((prev) => ({ ...prev, showBall: !prev.showBall }))
            }
            onToggleGuide={() =>
              setCalibration((prev) => ({ ...prev, showGuide: !prev.showGuide }))
            }
            onToggleAngles={() =>
              setCalibration((prev) => ({ ...prev, showAngles: !prev.showAngles }))
            }
            onOpenCalibration={() => setCalibrationOpen(true)}
            modelQuality={modelQuality}
            selectedDeviceId={selectedDeviceId}
            onDevicesLoaded={handleDevicesLoaded}
            evaluation={evaluation}
            onEvaluation={handleEvaluation}
            onBallEvent={handleBallEvent}
            voiceEnabled={voiceEnabled}
            onToggleVoice={() => setVoiceEnabled((prev) => !prev)}
            sessionAvgScore={sessionAvgScore}
            validReps={validReps}
            holdProgress={holdProgress}
            onResetSession={resetSession}
            resetSignal={resetSignal}
            referencePose={activeReferencePose}
            onSaveReference={handleSaveReference}
            onDeleteReference={handleDeleteReference}
            onToggleReferenceGhost={() =>
              setCalibration((prev) => ({
                ...prev,
                showReferenceGhost: !prev.showReferenceGhost,
              }))
            }
            testModeActive={testModeActive}
            testResults={testResults}
            testTargetCount={TEST_TARGET_BALLS}
            ballPaused={quizOpen}
            onStartTest={handleStartTest}
            onCancelTest={handleCancelTest}
          />
        </div>
      )}

      {/* MODE 3: Quiz Bank PJOK */}
      {mode === "soal" && (
        <div className="w-full overflow-x-hidden">
          <QuizBankView
            questions={quizQuestions}
            branding={branding}
            onChangeSport={handleChangeSport}
            onOpenBranding={() => setBrandingOpen(true)}
            onSaveQuestion={handleSaveQuizQuestion}
            onSaveManyQuestions={handleSaveManyQuizQuestions}
            onDeleteQuestion={handleDeleteQuizQuestion}
            onResetDefaults={handleResetQuizDefaults}
            onNotify={showToast}
            getAuthToken={getAuthToken}
          />
        </div>
      )}

      {/* MODE 4: Posture Scores Recap */}
      {mode === "rekap" && (
        <div className="w-full overflow-x-hidden">
          <ScoresView
            records={records}
            branding={branding}
            onChangeSport={handleChangeSport}
            onOpenBranding={() => setBrandingOpen(true)}
            onDeleteRecord={(id) =>
              setRecords((prev) => prev.filter((r) => r.id !== id))
            }
            onClearAll={() => {
              setRecords([]);
              showToast("Semua rekap nilai cek postur telah dihapus");
            }}
          />
        </div>
      )}

      {/* Modals & Drawers */}
      <CalibrationDrawer
        open={calibrationOpen}
        onClose={() => setCalibrationOpen(false)}
        config={calibration}
        onChange={setCalibration}
        devices={devices}
        selectedDeviceId={selectedDeviceId}
        onSelectDevice={setSelectedDeviceId}
        modelQuality={modelQuality}
        onChangeModelQuality={setModelQuality}
      />
      <SaveScoreModal
        open={saveOpen}
        onClose={() => setSaveOpen(false)}
        technique={technique}
        averageScore={sessionAvgScore}
        bestScore={bestScore}
        validReps={validReps}
        holdSeconds={totalHoldSec}
        defaultNotes={evaluation?.primaryFeedback ?? ""}
        onSave={handleSaveRecord}
      />
      <TestQuizModal
        open={quizOpen}
        technique={technique}
        questions={activeQuizQuestions}
        practiceScore={pendingPracticeScore}
        successCount={pendingSuccessCount}
        totalAttempts={TEST_TARGET_BALLS}
        onSaveResult={handleSaveTestResult}
        onNextStudent={() => {
          setQuizOpen(false);
          handleStartTest();
        }}
        onClose={() => setQuizOpen(false)}
      />
      <BrandingModal
        open={brandingOpen}
        branding={branding}
        onSave={setBranding}
        onClose={() => setBrandingOpen(false)}
        onNotify={showToast}
      />

      {localToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-16 right-5 z-50 px-5 py-3 rounded-lg bg-[#131A4D] border border-[#FACC15]/50 text-white text-sm font-semibold shadow-lg"
        >
          {localToast}
        </div>
      )}
    </div>
  );
};
