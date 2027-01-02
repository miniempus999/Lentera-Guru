import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  ArrowRight,
  BookOpenCheck,
  Camera,
  Check,
  ClipboardList,
  Copy,
  Pause,
  Play,
  Plus,
  Presentation,
  Printer,
  RotateCcw,
  Search,
  Trash2,
  UserPlus,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  IdentityImages,
  MateriLabId,
  MateriPackage,
  MateriParams,
  MateriSlide,
  SchoolIdentity,
  SoalExamType,
  SoalPackage,
  SoalParams,
  SoalQuestion,
  StampPosition,
  UserRole,
} from "../types";
import type { SportId } from "../pjok2/types/pjok";
import {
  addCustomPjokTopic,
  clampScore,
  computePjokScore,
  deletePjokTopic,
  getPjokPredikat,
  loadHiddenPjokTopicIds,
  loadPjokRubricSheets,
  loadPjokTopics,
  PJOK_COOLDOWN_STEPS,
  PJOK_ELEMEN_OPTIONS,
  PJOK_WARMUP_STEPS,
  PjokRubricSheet,
  PjokRubricStudentRow,
  PjokSubView,
  PjokTopicItem,
  restoreDefaultPjokTopics,
  savePjokRubricSheets,
} from "../utils/pjok";
import { copyTextSafe } from "../utils/sanitize";
import { FloatingTeacherPresenter } from "./FloatingTeacherPresenter";
import { Pjok2Host } from "./Pjok2Host";
import { PjokBankSoalSection } from "./PjokBankSoalSection";
import { PjokCaborLabSection } from "./PjokCaborLabSection";
import { PjokSlideSection } from "./PjokSlideSection";
import { SoalDocTab } from "./SoalResultsSection";
import { TeacherAvatar } from "./TeacherAvatar";

const PJOK_HERO_PHOTO = "/assets/aistudio/tim-guru-pjok-lapangan_770264c9.jpg";
const KKG_LOGO_URL = "/assets/aistudio/WhatsApp_Image_2026-01-13_at_21.44.46_f2458d4e.jpeg";

interface PjokWorkspaceSectionProps {
  subView: PjokSubView;
  schoolName?: string;
  teacherName?: string;
  userRole?: UserRole;
  getAuthToken?: () => Promise<string | null>;
  onChangeSubView: (view: PjokSubView) => void;
  onOpenLapangan3D: (sport?: SportId) => void;
  onOpenGenerator: (topic: PjokTopicItem) => void;
  onOpenSoal: (topic: PjokTopicItem) => void;
  onOpenMateri: (topic: PjokTopicItem) => void;
  onPresentLab: (labId: Exclude<MateriLabId, "none">) => void;
  onPrintSheet: (sheet: PjokRubricSheet) => void;
  onNotify: (text: string, type?: "success" | "error" | "info") => void;
  // Slide PJOK props (stays inside PJOK workspace)
  slideParams: MateriParams;
  onChangeSlideParams: (patch: Partial<MateriParams>) => void;
  isGeneratingSlide: boolean;
  onGenerateSlide: () => void;
  slideArchive: MateriPackage[];
  activeSlidePkg: MateriPackage | null;
  slideEditorOpen: boolean;
  onSetSlideEditorOpen: (open: boolean) => void;
  onChangeActiveSlidePkg: (pkg: MateriPackage) => void;
  onSaveSlideArchive: (pkg: MateriPackage) => void;
  onPresentSlidePackage: (pkg: MateriPackage) => void;
  onDeleteSlidePackage: (id: number) => void;
  onGenerateSlideSvg: (slide: MateriSlide, params: MateriParams) => Promise<string>;
  // Nilai & Bank Soal PJOK props (stays inside PJOK workspace)
  nilaiTab?: PjokNilaiTab;
  onChangeNilaiTab?: (tab: PjokNilaiTab) => void;
  soalParams: SoalParams;
  identity: SchoolIdentity;
  images: IdentityImages;
  stampPos: StampPosition;
  isGeneratingSoal: boolean;
  soalArchive: SoalPackage[];
  activeSoalPkg: SoalPackage | null;
  soalResultOpen: boolean;
  soalDriveSaving: boolean;
  soalDriveLinks: { fileUrl: string; folderUrl: string } | null;
  onChangeSoalParams: (patch: Partial<SoalParams>) => void;
  onSelectSoalExamType: (type: SoalExamType) => void;
  onGenerateSoal: () => void;
  onSetSoalResultOpen: (open: boolean) => void;
  onOpenSoalArchivePkg: (pkg: SoalPackage) => void;
  onLaunchCbtPkg: (pkg?: SoalPackage) => void;
  onDeleteSoalArchivePkg: (id: number) => void;
  onEditSoalOverride: (tab: SoalDocTab, cleanHtml: string) => void;
  onUpdateSoalQuestions: (questions: SoalQuestion[]) => void;
  onSaveSoalArchive: () => void;
  onExportSoalWord: (tab: SoalDocTab) => void;
  onPrintSoal: (tab: SoalDocTab) => void;
  onSaveSoalDrive: (tab: SoalDocTab) => void;
}

type PjokBaseLabKey = "gerak_dasar" | "pjok_permainan" | "pjok_kebugaran" | "pjok_pencak_silat";
export type PjokNilaiTab = "rubrik" | "bank_soal" | "rekap_postur";

const SPORT_3D_CARDS: Array<{
  sport: SportId;
  labId: Exclude<MateriLabId, "none">;
  label: string;
  shortDesc: string;
  accentBarCls: string;
  hoverBorderCls: string;
  accentTextCls: string;
}> = [
  {
    sport: "bola_voli",
    labId: "pjok_voli_3d",
    label: "Bola Voli",
    shortDesc: "Passing bawah/atas, servis, blocking, smash & dig dalam lapangan 3D.",
    accentBarCls: "bg-sky-400",
    hoverBorderCls: "hover:border-sky-400/55",
    accentTextCls: "text-sky-300",
  },
  {
    sport: "sepak_bola",
    labId: "pjok_sepak_bola_3d",
    label: "Sepak Bola",
    shortDesc: "Passing kaki dalam, kontrol bola, shooting, sundulan & reaksi kiper.",
    accentBarCls: "bg-emerald-400",
    hoverBorderCls: "hover:border-emerald-400/55",
    accentTextCls: "text-emerald-300",
  },
  {
    sport: "bola_basket",
    labId: "pjok_basket_3d",
    label: "Bola Basket",
    shortDesc: "Chest pass, bounce pass, overhead pass, dribble, shooting & lay-up.",
    accentBarCls: "bg-orange-400",
    hoverBorderCls: "hover:border-orange-400/55",
    accentTextCls: "text-orange-300",
  },
  {
    sport: "bulu_tangkis",
    labId: "pjok_badminton_3d",
    label: "Bulu Tangkis",
    shortDesc: "Servis pendek/panjang, lob, jump smash, dropshot & panduan grip raket.",
    accentBarCls: "bg-teal-400",
    hoverBorderCls: "hover:border-teal-400/55",
    accentTextCls: "text-teal-300",
  },
  {
    sport: "atletik",
    labId: "pjok_atletik_3d",
    label: "Atletik",
    shortDesc: "Lari F1 Kids, start jongkok, sprint, estafet, lari gawang & lompat jauh.",
    accentBarCls: "bg-amber-400",
    hoverBorderCls: "hover:border-amber-400/55",
    accentTextCls: "text-amber-300",
  },
  {
    sport: "senam_lantai",
    labId: "pjok_senam_3d",
    label: "Senam Lantai",
    shortDesc: "Guling depan/belakang, sikap lilin, kayang, pesawat terbang & meroda.",
    accentBarCls: "bg-violet-400",
    hoverBorderCls: "hover:border-violet-400/55",
    accentTextCls: "text-violet-300",
  },
];

const PJOK_LAB_OPTIONS: Array<{
  id: PjokBaseLabKey;
  shortLabel: string;
}> = [
  { id: "gerak_dasar", shortLabel: "Gerak Dasar 3D" },
  { id: "pjok_pencak_silat", shortLabel: "Pencak Silat 3D" },
  { id: "pjok_permainan", shortLabel: "Permainan & Olahraga" },
  { id: "pjok_kebugaran", shortLabel: "Kebugaran & Kesehatan" },
];

type TimerMode = "pemanasan" | "sirkuit" | "pendinginan" | "stopwatch";

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function playWhistleTone(kind: "tick" | "switch" | "done"): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    if (kind === "tick") {
      osc.type = "sine";
      osc.frequency.value = 660;
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);
      osc.start();
      osc.stop(ctx.currentTime + 0.11);
    } else if (kind === "switch") {
      osc.type = "triangle";
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.14, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.28);
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
    } else {
      osc.type = "triangle";
      osc.frequency.value = 1046;
      gain.gain.setValueAtTime(0.16, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.55);
      osc.start();
      osc.stop(ctx.currentTime + 0.58);
    }
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 700);
  } catch {
    // Ignore Web Audio blocks cleanly
  }
}

export const PjokWorkspaceSection: React.FC<PjokWorkspaceSectionProps> = ({
  subView,
  schoolName,
  teacherName,
  userRole,
  getAuthToken,
  onChangeSubView,
  onOpenLapangan3D,
  onOpenGenerator,
  onOpenSoal,
  onOpenMateri,
  onPresentLab,
  onPrintSheet,
  onNotify,
  slideParams,
  onChangeSlideParams,
  isGeneratingSlide,
  onGenerateSlide,
  slideArchive,
  activeSlidePkg,
  slideEditorOpen,
  onSetSlideEditorOpen,
  onChangeActiveSlidePkg,
  onSaveSlideArchive,
  onPresentSlidePackage,
  onDeleteSlidePackage,
  onGenerateSlideSvg,
  nilaiTab: controlledNilaiTab,
  onChangeNilaiTab,
  soalParams,
  identity,
  images,
  stampPos,
  isGeneratingSoal,
  soalArchive,
  activeSoalPkg,
  soalResultOpen,
  soalDriveSaving,
  soalDriveLinks,
  onChangeSoalParams,
  onSelectSoalExamType,
  onGenerateSoal,
  onSetSoalResultOpen,
  onOpenSoalArchivePkg,
  onLaunchCbtPkg,
  onDeleteSoalArchivePkg,
  onEditSoalOverride,
  onUpdateSoalQuestions,
  onSaveSoalArchive,
  onExportSoalWord,
  onPrintSoal,
  onSaveSoalDrive,
}) => {
  // === View 1: Materi PJOK (Kelas 1–6 + Tambah/Hapus Materi) ===
  const [topics, setTopics] = useState<PjokTopicItem[]>(() => loadPjokTopics());
  const [hiddenTopicCount, setHiddenTopicCount] = useState<number>(
    () => loadHiddenPjokTopicIds().length
  );
  const [selectedKelas, setSelectedKelas] = useState<number | "all">("all");
  const [topicQuery, setTopicQuery] = useState("");
  const [confirmDeleteTopicId, setConfirmDeleteTopicId] = useState<string | null>(null);
  const [showPjokGuru, setShowPjokGuru] = useState(false);

  // Add Materi Modal state
  const [addTopicOpen, setAddTopicOpen] = useState(false);
  const [newTopicKelas, setNewTopicKelas] = useState<number>(4);
  const [newTopicElemen, setNewTopicElemen] = useState<string>(PJOK_ELEMEN_OPTIONS[0]);
  const [newTopicTitle, setNewTopicTitle] = useState("");
  const [newTopicRingkasan, setNewTopicRingkasan] = useState("");
  const [newTopicDurasi, setNewTopicDurasi] = useState("3 × 35 menit");
  const [newTopicPeralatan, setNewTopicPeralatan] = useState("");
  const [topicFormError, setTopicFormError] = useState("");

  useEffect(() => {
    if (!addTopicOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAddTopicOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [addTopicOpen]);

  const openAddTopicModal = () => {
    setNewTopicKelas(selectedKelas === "all" ? 4 : selectedKelas);
    setNewTopicElemen(PJOK_ELEMEN_OPTIONS[0]);
    setNewTopicTitle("");
    setNewTopicRingkasan("");
    setNewTopicDurasi("3 × 35 menit");
    setNewTopicPeralatan("");
    setTopicFormError("");
    setAddTopicOpen(true);
  };

  const handleSaveNewTopic = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTopicTitle.trim()) {
      setTopicFormError("Isi judul materi terlebih dahulu.");
      return;
    }
    const { list, created } = addCustomPjokTopic({
      kelas: newTopicKelas,
      elemen: newTopicElemen,
      title: newTopicTitle,
      ringkasan: newTopicRingkasan,
      durasi: newTopicDurasi,
      peralatan: newTopicPeralatan,
    });
    setTopics(list);
    setHiddenTopicCount(loadHiddenPjokTopicIds().length);
    setSelectedKelas(created.kelas);
    setAddTopicOpen(false);
    onNotify(`Materi "${created.title}" ditambahkan ke Kelas ${created.kelas}.`, "success");
  };

  const handleDeleteTopic = (topic: PjokTopicItem) => {
    const next = deletePjokTopic(topic.id);
    setTopics(next);
    setHiddenTopicCount(loadHiddenPjokTopicIds().length);
    setConfirmDeleteTopicId(null);
    onNotify(`Materi "${topic.title}" dihapus.`, "info");
  };

  const handleRestoreDefaultTopics = () => {
    const next = restoreDefaultPjokTopics();
    setTopics(next);
    setHiddenTopicCount(0);
    onNotify("Materi bawaan PJOK dipulihkan.", "success");
  };

  const filteredTopics = useMemo(() => {
    const q = topicQuery.trim().toLowerCase();
    return topics.filter((item) => {
      if (selectedKelas !== "all" && item.kelas !== selectedKelas) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.ringkasan.toLowerCase().includes(q) ||
        item.elemen.toLowerCase().includes(q) ||
        item.peralatan.toLowerCase().includes(q) ||
        `kelas ${item.kelas}`.includes(q)
      );
    });
  }, [topics, selectedKelas, topicQuery]);

  // === View 2: Lab 3D & Video per Cabor ===
  const [selectedBaseLab, setSelectedBaseLab] = useState<PjokBaseLabKey | null>(null);

  const handleOpenSport3D = (sport: SportId) => {
    onOpenLapangan3D(sport);
  };

  const handleOpenTopicLab = (labId?: Exclude<MateriLabId, "none">) => {
    if (
      labId === "gerak_dasar" ||
      labId === "pjok_permainan" ||
      labId === "pjok_kebugaran" ||
      labId === "pjok_pencak_silat"
    ) {
      setSelectedBaseLab(labId);
      onChangeSubView("lab");
    } else if (labId === "pjok_voli_3d") {
      onOpenLapangan3D("bola_voli");
    } else if (labId === "pjok_sepak_bola_3d") {
      onOpenLapangan3D("sepak_bola");
    } else if (labId === "pjok_basket_3d") {
      onOpenLapangan3D("bola_basket");
    } else if (labId === "pjok_badminton_3d") {
      onOpenLapangan3D("bulu_tangkis");
    } else if (labId === "pjok_atletik_3d") {
      onOpenLapangan3D("atletik");
    } else if (labId === "pjok_senam_3d") {
      onOpenLapangan3D("senam_lantai");
    } else {
      setSelectedBaseLab(null);
      onChangeSubView("lab");
    }
  };

  // === View 3: Timer Lapangan & Pemanasan ===
  const [timerMode, setTimerMode] = useState<TimerMode>("pemanasan");
  const [workSeconds, setWorkSeconds] = useState(30);
  const [restSeconds, setRestSeconds] = useState(15);
  const [totalRounds, setTotalRounds] = useState(6);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const [timerRunning, setTimerRunning] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [remainingSec, setRemainingSec] = useState(300);
  const [roundIndex, setRoundIndex] = useState(1);
  const [phase, setPhase] = useState<"kerja" | "istirahat">("kerja");
  const [timerDone, setTimerDone] = useState(false);
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});
  const soundRef = useRef(soundEnabled);

  useEffect(() => {
    soundRef.current = soundEnabled;
  }, [soundEnabled]);

  const resetTimerForMode = useCallback(
    (mode: TimerMode, work = workSeconds) => {
      setTimerRunning(false);
      setTimerDone(false);
      setElapsedSec(0);
      setRoundIndex(1);
      setPhase("kerja");
      if (mode === "pemanasan") setRemainingSec(300);
      else if (mode === "pendinginan") setRemainingSec(180);
      else if (mode === "sirkuit") setRemainingSec(work);
      else setRemainingSec(0);
    },
    [workSeconds]
  );

  const handleSelectTimerMode = (mode: TimerMode) => {
    setTimerMode(mode);
    resetTimerForMode(mode);
  };

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      if (timerMode === "stopwatch") {
        setElapsedSec((prev) => prev + 1);
        return;
      }

      setRemainingSec((prev) => {
        if (prev > 1) {
          if (prev <= 4 && soundRef.current) {
            playWhistleTone("tick");
          }
          return prev - 1;
        }

        if (timerMode === "sirkuit") {
          if (phase === "kerja") {
            if (roundIndex >= totalRounds) {
              setTimerRunning(false);
              setTimerDone(true);
              if (soundRef.current) playWhistleTone("done");
              return 0;
            }
            if (restSeconds > 0) {
              setPhase("istirahat");
              if (soundRef.current) playWhistleTone("switch");
              return restSeconds;
            }
            setRoundIndex((r) => r + 1);
            if (soundRef.current) playWhistleTone("switch");
            return workSeconds;
          } else {
            setPhase("kerja");
            setRoundIndex((r) => r + 1);
            if (soundRef.current) playWhistleTone("switch");
            return workSeconds;
          }
        }

        setTimerRunning(false);
        setTimerDone(true);
        if (soundRef.current) playWhistleTone("done");
        return 0;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, timerMode, phase, roundIndex, totalRounds, workSeconds, restSeconds]);

  const checklistSteps = timerMode === "pendinginan" ? PJOK_COOLDOWN_STEPS : PJOK_WARMUP_STEPS;

  // === View 4: Nilai & Bank Soal PJOK ===
  const [internalNilaiTab, setInternalNilaiTab] = useState<PjokNilaiTab>("rubrik");
  const nilaiTab: PjokNilaiTab = controlledNilaiTab ?? internalNilaiTab;
  const setNilaiTab = (tab: PjokNilaiTab) => {
    setInternalNilaiTab(tab);
    onChangeNilaiTab?.(tab);
  };
  const [sheets, setSheets] = useState<PjokRubricSheet[]>(() => loadPjokRubricSheets());
  const [activeSheetId, setActiveSheetId] = useState<string>(() => {
    const loaded = loadPjokRubricSheets();
    return loaded[0]?.id || "";
  });
  const [newSheetActivity, setNewSheetActivity] = useState("");
  const [pasteNames, setPasteNames] = useState("");
  const [showAddNames, setShowAddNames] = useState(false);

  const persistSheets = (next: PjokRubricSheet[]) => {
    setSheets(next);
    savePjokRubricSheets(next);
  };

  const activeSheet = useMemo(
    () => sheets.find((s) => s.id === activeSheetId) || sheets[0] || null,
    [sheets, activeSheetId]
  );

  const handleCreateSheet = (e: React.FormEvent) => {
    e.preventDefault();
    const aktivitas = newSheetActivity.trim();
    if (!aktivitas) {
      onNotify("Isi nama aktivitas atau materi praktik terlebih dahulu.", "error");
      return;
    }
    const created: PjokRubricSheet = {
      id: `pjok_${Date.now()}`,
      kelas: 0,
      aktivitas,
      tanggal: new Date().toLocaleDateString("id-ID"),
      rows: [],
    };
    const next = [created, ...sheets];
    persistSheets(next);
    setActiveSheetId(created.id);
    setNewSheetActivity("");
    setShowAddNames(true);
    onNotify(`Lembar penilaian "${aktivitas}" dibuat.`, "success");
  };

  const handleDeleteSheet = (sheetId: string) => {
    const next = sheets.filter((s) => s.id !== sheetId);
    persistSheets(next);
    setActiveSheetId(next[0]?.id || "");
    onNotify("Lembar penilaian dihapus.", "info");
  };

  const handleAddStudentNames = () => {
    if (!activeSheet) return;
    const lines = pasteNames
      .split(/\r?\n/)
      .map((l) => l.trim().replace(/^\d+[.)\s]+/, "").trim())
      .filter((l) => l.length > 0);
    if (lines.length === 0) {
      onNotify("Ketik atau tempel minimal satu nama siswa.", "error");
      return;
    }
    const newRows: PjokRubricStudentRow[] = lines.map((nama, idx) => ({
      id: `r_${Date.now()}_${idx}`,
      nama,
      sikapAwal: 3,
      pelaksanaan: 3,
      sikapAkhir: 3,
      sportivitas: 3,
      catatan: "",
    }));
    const next = sheets.map((s) =>
      s.id === activeSheet.id ? { ...s, rows: [...s.rows, ...newRows] } : s
    );
    persistSheets(next);
    setPasteNames("");
    setShowAddNames(false);
    onNotify(`${newRows.length} siswa ditambahkan ke lembar penilaian.`, "success");
  };

  const handleUpdateRow = (rowId: string, patch: Partial<PjokRubricStudentRow>) => {
    if (!activeSheet) return;
    const next = sheets.map((s) =>
      s.id !== activeSheet.id
        ? s
        : {
            ...s,
            rows: s.rows.map((r) => (r.id === rowId ? { ...r, ...patch } : r)),
          }
    );
    persistSheets(next);
  };

  const handleRemoveRow = (rowId: string) => {
    if (!activeSheet) return;
    const next = sheets.map((s) =>
      s.id !== activeSheet.id
        ? s
        : { ...s, rows: s.rows.filter((r) => r.id !== rowId) }
    );
    persistSheets(next);
  };

  const handleCopyCsv = async () => {
    if (!activeSheet || activeSheet.rows.length === 0) {
      onNotify("Belum ada nilai siswa untuk disalin.", "error");
      return;
    }
    const header = [
      "No",
      "Nama Siswa",
      "Sikap Awal (1-4)",
      "Pelaksanaan (1-4)",
      "Sikap Akhir (1-4)",
      "Sportivitas (1-4)",
      "Nilai Akhir",
      "Predikat",
      "Catatan",
    ].join("\t");
    const lines = activeSheet.rows.map((r, i) => {
      const score = computePjokScore(r);
      const pred = getPjokPredikat(score).label;
      return [
        i + 1,
        r.nama,
        r.sikapAwal,
        r.pelaksanaan,
        r.sikapAkhir,
        r.sportivitas,
        score,
        pred,
        r.catatan,
      ].join("\t");
    });
    const ok = await copyTextSafe([header, ...lines].join("\n"));
    onNotify(
      ok
        ? "Rekap nilai disalin (siap ditempel ke Excel / Google Sheets)."
        : "Gagal menyalin rekap nilai.",
      ok ? "success" : "error"
    );
  };

  const avgScore = useMemo(() => {
    if (!activeSheet || activeSheet.rows.length === 0) return 0;
    const total = activeSheet.rows.reduce((sum, r) => sum + computePjokScore(r), 0);
    return Math.round(total / activeSheet.rows.length);
  }, [activeSheet]);

  const isWideView =
    subView === "lab" ||
    subView === "slide" ||
    subView === "postur" ||
    (subView === "nilai" && nilaiTab !== "rubrik");

  const pageTitle =
    subView === "materi"
      ? "Ruang Guru PJOK"
      : subView === "lab"
        ? "Lab 3D & Video PJOK"
        : subView === "slide"
          ? "Slide Presentasi PJOK"
          : subView === "postur"
            ? "Cek Postur & Sensor Kamera AI"
            : subView === "timer"
              ? "Timer Lapangan & Pemanasan"
              : "Nilai, Rekap & Bank Soal";

  return (
    <div
      className={`animate-rise mx-auto ${
        isWideView ? "max-w-[1440px] space-y-5" : "max-w-[1200px] space-y-8"
      }`}
    >
      {/* Clean Single Top Bar with KKG PJOK Logo (Top-Right) — No redundant duplicate nav tabs */}
      {subView !== "materi" && (
        <header className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-line/80">
          <div className="space-y-0.5 min-w-0">
            <div className="text-xs font-medium text-muted">
              Khusus PJOK <span aria-hidden="true">·</span> KKG PJOK Kec. Sukomoro
            </div>
            <h1 className="font-lentera font-bold text-2xl sm:text-[26px] text-white tracking-tight text-balance">
              {pageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0 ml-auto">
            <button
              type="button"
              onClick={() => setShowPjokGuru((v) => !v)}
              title={
                showPjokGuru
                  ? "Sembunyikan karakter 3D Guru PJOK"
                  : "Tampilkan karakter 3D Guru PJOK (bisa digeser & diubah ukuran)"
              }
              className={`group flex items-center gap-2 pr-3 pl-1 py-1 rounded-2xl border transition ${
                showPjokGuru
                  ? "bg-emerald-500/20 border-emerald-400 text-emerald-100"
                  : "bg-panel/90 border-line hover:border-emerald-400/60 text-slate-200"
              }`}
            >
              <TeacherAvatar style="guru_pjok" pose={showPjokGuru ? "happy" : "idle"} size="xs" />
              <div className="text-left leading-tight hidden sm:block">
                <div className="text-[11px] font-bold text-white whitespace-nowrap">
                  Guru PJOK
                </div>
                <div className="text-[10px] text-emerald-300 whitespace-nowrap">
                  {showPjokGuru ? "Aktif di layar" : "Tampilkan 3D"}
                </div>
              </div>
            </button>
            <div className="text-right leading-tight hidden md:block">
              <div className="text-sm sm:text-base font-extrabold text-white tracking-wide">
                KKG PJOK
              </div>
              <div className="text-xs font-semibold text-emerald-300/90">
                Kec. Sukomoro
              </div>
            </div>
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-white p-0.5 shadow-lg overflow-hidden ring-2 ring-white/30 shrink-0">
              <img
                src={KKG_LOGO_URL}
                alt="Logo KKG PJOK Kec. Sukomoro"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain rounded-full"
              />
            </div>
          </div>
        </header>
      )}

      {/* ==================== VIEW 1: MATERI & KURIKULUM PJOK ==================== */}
      {subView === "materi" && (
        <div className="space-y-9">
          {/* Full-Bleed Hero Banner with 3 PJOK Teachers + KKG Logo */}
          <section className="relative overflow-hidden rounded-3xl border border-white/[0.09] bg-[#07111e] min-h-[260px] lg:min-h-[300px] flex flex-col justify-between p-6 sm:p-8 lg:p-10 shadow-xl">
            <img
              src={PJOK_HERO_PHOTO}
              alt="Tim guru PJOK SD di lapangan membawa bola basket, sepak bola, dan voli"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-[76%_22%]"
            />
            {/* Smooth left-to-right gradient scrim so teachers shine clearly on the right */}
            <div className="absolute inset-0 bg-gradient-to-r from-[#07111e] via-[#081525]/92 via-44% to-[#07111e]/10" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#07111e]/85 via-transparent to-[#07111e]/25" />

            {/* Top-left KKG PJOK crest brand */}
            <div className="relative z-10 inline-flex items-center gap-3.5">
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-white p-0.5 shadow-lg overflow-hidden ring-2 ring-white/30 shrink-0">
                <img
                  src={KKG_LOGO_URL}
                  alt="Logo KKG PJOK Kec. Sukomoro"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain rounded-full"
                />
              </div>
              <div className="text-left leading-tight drop-shadow-[0_1px_8px_rgba(0,0,0,0.65)]">
                <div className="text-sm sm:text-base font-extrabold tracking-wide text-white">
                  KKG PJOK Kec. Sukomoro
                </div>
                <div className="text-xs sm:text-[13px] font-medium text-emerald-300">
                  Media Pembelajaran PJOK Terpadu
                </div>
              </div>
            </div>

            {/* Bottom-left focal headline & 3 clear actions */}
            <div className="relative z-10 max-w-xl pt-5 space-y-4">
              <div className="space-y-2">
                <h1 className="font-lentera font-bold text-3xl sm:text-4xl text-white tracking-tight text-balance leading-[1.1]">
                  Ruang Guru PJOK
                </h1>
                <p className="text-sm sm:text-[15px] text-slate-200/90 leading-relaxed max-w-md">
                  Buka 6 lapangan 3D layar penuh, kelola file .glb &amp; video .mp4 per cabor, cek postur lewat kamera AI, dan simpan rubrik praktik siswa.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onOpenLapangan3D("bola_voli")}
                  className="h-11 px-5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-obsidian font-bold text-sm inline-flex items-center gap-2 transition whitespace-nowrap shadow-lg shadow-emerald-500/20"
                >
                  <Presentation className="w-4 h-4" />
                  <span>Buka Lapangan 3D</span>
                </button>
                <button
                  type="button"
                  onClick={() => onChangeSubView("lab")}
                  className="h-11 px-5 rounded-xl bg-white/10 hover:bg-white/18 border border-white/20 text-white font-semibold text-sm inline-flex items-center gap-2 transition whitespace-nowrap"
                >
                  <Activity className="w-4 h-4 text-emerald-300" />
                  <span>Lab 3D &amp; Video</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowPjokGuru((v) => !v)}
                  title={
                    showPjokGuru
                      ? "Sembunyikan karakter 3D Guru PJOK"
                      : "Klik untuk memunculkan karakter 3D Guru PJOK"
                  }
                  className={`h-11 pl-1.5 pr-4 rounded-xl border backdrop-blur-md text-sm font-semibold inline-flex items-center gap-2.5 transition whitespace-nowrap ${
                    showPjokGuru
                      ? "bg-emerald-500/25 border-emerald-300 text-white shadow-lg shadow-emerald-500/15"
                      : "bg-white/10 hover:bg-white/18 border-white/20 hover:border-emerald-400 text-white"
                  }`}
                >
                  <span className="w-8 h-8 rounded-lg bg-gradient-to-b from-white to-slate-200 border border-white/60 overflow-hidden shrink-0 flex items-center justify-center">
                    <img
                      src="/assets/aistudio/Guru_PJOK_3f9901b9.jpeg"
                      alt="Guru PJOK"
                      draggable={false}
                      className="w-full h-full object-contain object-top scale-[1.45] translate-y-[18%] select-none"
                    />
                  </span>
                  <span>{showPjokGuru ? "Karakter Aktif" : "Karakter 3D"}</span>
                </button>
              </div>
            </div>
          </section>

          {/* 6 Cabang Lapangan 3D — Full-screen route */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="space-y-0.5">
                <h2 className="font-lentera font-bold text-xl text-white tracking-tight">
                  Lapangan 3D Layar Penuh
                </h2>
                <p className="text-xs sm:text-sm text-muted">
                  Pilih cabang olahraga untuk membuka lapangan 3D secara penuh agar jelas di proyektor.
                </p>
              </div>
              <span className="text-xs text-muted">6 Cabang Utama</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {SPORT_3D_CARDS.map((card) => (
                <button
                  key={card.sport}
                  type="button"
                  onClick={() => handleOpenSport3D(card.sport)}
                  className={`group text-left bg-panel/90 border border-line/90 ${card.hoverBorderCls} rounded-2xl p-5 flex flex-col justify-between gap-4 transition duration-200 hover:-translate-y-0.5 min-h-[142px]`}
                >
                  <div className="space-y-2">
                    <span className={`block h-1.5 w-8 rounded-full ${card.accentBarCls}`} />
                    <h3 className="font-lentera font-bold text-base text-white leading-snug">
                      {card.label}
                    </h3>
                    <p className="text-xs text-muted leading-relaxed">{card.shortDesc}</p>
                  </div>

                  <div
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold transition-transform duration-200 group-hover:translate-x-0.5 ${card.accentTextCls}`}
                  >
                    <span>Buka Full Layar</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </button>
              ))}
            </div>

            {/* Quiet secondary row for the 4 built-in elementary simulations */}
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <span className="text-xs font-medium text-muted mr-1">Simulasi Dasar:</span>
              {PJOK_LAB_OPTIONS.map((lab) => (
                <button
                  key={lab.id}
                  type="button"
                  onClick={() => {
                    setSelectedBaseLab(lab.id);
                    onChangeSubView("lab");
                  }}
                  className="h-9 px-3.5 rounded-xl bg-panel border border-line/90 hover:border-emerald-400/50 text-xs font-medium text-ink/90 hover:text-emerald-200 transition whitespace-nowrap"
                >
                  {lab.shortLabel}
                </button>
              ))}
            </div>
          </section>

          {/* Materi PJOK — Kelas 1–6 + Tambah & Hapus Materi */}
          <section className="space-y-5 pt-6 border-t border-line/70">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-0.5">
                <h2 className="font-lentera font-bold text-xl text-white tracking-tight">
                  Materi PJOK (Kelas 1–6)
                </h2>
                <p className="text-xs sm:text-sm text-muted">
                  Pilih kelas atau tambahkan materi sendiri, lalu buat Perangkat Ajar, Soal, atau Slide langsung di sini.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={topicQuery}
                    onChange={(e) => setTopicQuery(e.target.value)}
                    placeholder="Cari materi atau peralatan..."
                    className="w-full h-10 pl-10 pr-4 rounded-xl bg-panel border border-line text-xs text-ink placeholder:text-muted/60 focus:outline-none focus:border-emerald-400 transition"
                  />
                </div>
                <button
                  type="button"
                  onClick={openAddTopicModal}
                  className="h-10 px-4 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-obsidian font-bold text-xs inline-flex items-center gap-1.5 transition whitespace-nowrap shadow-md shadow-emerald-500/15"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambah Materi</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-1 p-1 bg-panel border border-line rounded-xl overflow-x-auto max-w-full no-scrollbar">
                <button
                  type="button"
                  onClick={() => setSelectedKelas("all")}
                  className={`h-8 px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition ${
                    selectedKelas === "all"
                      ? "bg-emerald-400 text-obsidian"
                      : "text-muted hover:text-ink"
                  }`}
                >
                  Semua Kelas
                </button>
                {[1, 2, 3, 4, 5, 6].map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setSelectedKelas(k)}
                    className={`h-8 px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition tabular-nums ${
                      selectedKelas === k
                        ? "bg-emerald-400 text-obsidian"
                        : "text-muted hover:text-ink"
                    }`}
                  >
                    Kelas {k}
                  </button>
                ))}
              </div>

              {hiddenTopicCount > 0 && (
                <button
                  type="button"
                  onClick={handleRestoreDefaultTopics}
                  className="text-xs font-semibold text-muted hover:text-emerald-300 inline-flex items-center gap-1.5 transition"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Pulihkan materi bawaan ({hiddenTopicCount})</span>
                </button>
              )}
            </div>

            {filteredTopics.length === 0 ? (
              <div className="bg-panel border border-dashed border-line rounded-2xl p-10 text-center space-y-3">
                <p className="text-sm font-semibold text-white">
                  Belum ada materi PJOK untuk filter ini.
                </p>
                <button
                  type="button"
                  onClick={openAddTopicModal}
                  className="h-9 px-4 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-obsidian font-bold text-xs inline-flex items-center gap-1.5 transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Materi</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {filteredTopics.map((topic) => {
                  const confirmingDelete = confirmDeleteTopicId === topic.id;
                  return (
                    <article
                      key={topic.id}
                      className="bg-panel/90 border border-line/90 hover:border-emerald-400/45 rounded-2xl p-6 flex flex-col justify-between gap-5 transition"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="text-xs text-muted tabular-nums">
                            Kelas {topic.kelas} (Fase {topic.fase}) <span aria-hidden="true">·</span>{" "}
                            {topic.elemen} <span aria-hidden="true">·</span> {topic.durasi}
                            {topic.isCustom && (
                              <>
                                {" "}
                                <span aria-hidden="true">·</span>{" "}
                                <span className="text-emerald-300 font-semibold">Tambahan</span>
                              </>
                            )}
                          </div>
                        </div>
                        <h3 className="font-lentera font-bold text-[17px] text-white leading-snug">
                          {topic.title}
                        </h3>
                        <p className="text-[13px] text-muted leading-relaxed">{topic.ringkasan}</p>
                        <p className="text-xs text-ink/75">
                          <span className="text-muted">Alat:</span> {topic.peralatan}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-4 border-t border-line/60">
                        <button
                          type="button"
                          onClick={() => onOpenGenerator(topic)}
                          className="h-9 px-3.5 rounded-lg bg-lime-brand text-obsidian font-bold text-xs inline-flex items-center gap-1.5 hover:brightness-105 transition whitespace-nowrap"
                        >
                          <BookOpenCheck className="w-3.5 h-3.5" />
                          <span>Perangkat Ajar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenSoal(topic)}
                          className="h-9 px-3 rounded-lg bg-panel-alt border border-line hover:border-sky-brand/60 text-sky-brand font-semibold text-xs inline-flex items-center gap-1.5 transition whitespace-nowrap"
                        >
                          <ClipboardList className="w-3.5 h-3.5" />
                          <span>Soal</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenMateri(topic)}
                          className="h-9 px-3 rounded-lg bg-panel-alt border border-line hover:border-amber-brand/60 text-amber-300 font-semibold text-xs inline-flex items-center gap-1.5 transition whitespace-nowrap"
                        >
                          <Presentation className="w-3.5 h-3.5" />
                          <span>Slide</span>
                        </button>
                        {topic.labId && (
                          <button
                            type="button"
                            onClick={() => handleOpenTopicLab(topic.labId)}
                            className="h-9 px-3 rounded-lg bg-panel-alt border border-line hover:border-emerald-400/60 text-emerald-300 font-semibold text-xs inline-flex items-center gap-1.5 transition whitespace-nowrap"
                          >
                            <Activity className="w-3.5 h-3.5" />
                            <span>Lab</span>
                          </button>
                        )}

                        {confirmingDelete ? (
                          <div className="inline-flex items-center gap-1 ml-auto">
                            <button
                              type="button"
                              onClick={() => handleDeleteTopic(topic)}
                              className="h-9 px-2.5 rounded-lg bg-danger text-white text-xs font-bold"
                            >
                              Hapus
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteTopicId(null)}
                              className="h-9 px-2 rounded-lg text-xs text-muted hover:text-white"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteTopicId(topic.id)}
                            title="Hapus materi"
                            className="h-9 w-9 ml-auto rounded-lg bg-panel-alt border border-line hover:border-danger/60 text-muted hover:text-danger grid place-items-center transition shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Modal Tambah Materi PJOK */}
          {addTopicOpen && (
            <div
              className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm p-4 flex items-center justify-center"
              onClick={() => setAddTopicOpen(false)}
            >
              <div
                className="w-full max-w-lg bg-[#0f172a] border border-line rounded-2xl shadow-2xl overflow-hidden"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="px-6 py-4 border-b border-line/80 flex items-center justify-between gap-3">
                  <div>
                    <h3 className="font-lentera font-bold text-lg text-white">
                      Tambah Materi PJOK
                    </h3>
                    <p className="text-xs text-muted">
                      Materi akan tersimpan di perangkat ini dan muncul sesuai kelas yang dipilih.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAddTopicOpen(false)}
                    className="w-8 h-8 rounded-lg bg-panel-alt border border-line text-muted hover:text-white grid place-items-center transition"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <form onSubmit={handleSaveNewTopic} className="p-6 space-y-4">
                  <div className="space-y-1.5">
                    <span className="text-xs font-semibold text-ink block">Kelas</span>
                    <div className="grid grid-cols-6 gap-1.5">
                      {[1, 2, 3, 4, 5, 6].map((k) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => setNewTopicKelas(k)}
                          className={`h-9 rounded-xl border text-xs font-bold tabular-nums transition ${
                            newTopicKelas === k
                              ? "bg-emerald-400 text-obsidian border-emerald-400"
                              : "bg-panel border-line text-muted hover:text-white"
                          }`}
                        >
                          {k}
                        </button>
                      ))}
                    </div>
                  </div>

                  <label className="space-y-1.5 block">
                    <span className="text-xs font-semibold text-ink block">Judul Materi</span>
                    <input
                      type="text"
                      value={newTopicTitle}
                      onChange={(e) => {
                        setNewTopicTitle(e.target.value);
                        setTopicFormError("");
                      }}
                      placeholder="Contoh: Passing Atas Bola Voli Mini"
                      className="w-full h-10 px-3.5 rounded-xl bg-panel border border-line text-sm text-white placeholder:text-muted/60 focus:outline-none focus:border-emerald-400"
                    />
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="space-y-1.5 block">
                      <span className="text-xs font-semibold text-ink block">Elemen</span>
                      <select
                        value={newTopicElemen}
                        onChange={(e) => setNewTopicElemen(e.target.value)}
                        className="w-full h-10 px-3 rounded-xl bg-panel border border-line text-xs text-white focus:outline-none focus:border-emerald-400"
                      >
                        {PJOK_ELEMEN_OPTIONS.map((el) => (
                          <option key={el} value={el}>
                            {el}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="space-y-1.5 block">
                      <span className="text-xs font-semibold text-ink block">Durasi</span>
                      <input
                        type="text"
                        value={newTopicDurasi}
                        onChange={(e) => setNewTopicDurasi(e.target.value)}
                        placeholder="3 × 35 menit"
                        className="w-full h-10 px-3.5 rounded-xl bg-panel border border-line text-xs text-white placeholder:text-muted/60 focus:outline-none focus:border-emerald-400"
                      />
                    </label>
                  </div>

                  <label className="space-y-1.5 block">
                    <span className="text-xs font-semibold text-ink block">
                      Ringkasan Materi <span className="text-muted font-normal">(opsional)</span>
                    </span>
                    <textarea
                      rows={2}
                      value={newTopicRingkasan}
                      onChange={(e) => setNewTopicRingkasan(e.target.value)}
                      placeholder="Gambaran singkat teknik atau aktivitas yang dipelajari..."
                      className="w-full p-3 rounded-xl bg-panel border border-line text-xs text-white placeholder:text-muted/60 focus:outline-none focus:border-emerald-400"
                    />
                  </label>

                  <label className="space-y-1.5 block">
                    <span className="text-xs font-semibold text-ink block">
                      Peralatan <span className="text-muted font-normal">(opsional)</span>
                    </span>
                    <input
                      type="text"
                      value={newTopicPeralatan}
                      onChange={(e) => setNewTopicPeralatan(e.target.value)}
                      placeholder="Contoh: Bola voli ringan, net rendah, peluit"
                      className="w-full h-10 px-3.5 rounded-xl bg-panel border border-line text-xs text-white placeholder:text-muted/60 focus:outline-none focus:border-emerald-400"
                    />
                  </label>

                  {topicFormError && (
                    <div className="px-3.5 py-2.5 rounded-xl bg-danger/10 border border-danger/40 text-xs text-rose-200">
                      {topicFormError}
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setAddTopicOpen(false)}
                      className="h-10 px-4 rounded-xl text-xs font-semibold text-muted hover:text-white transition"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="h-10 px-5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-obsidian font-bold text-xs transition"
                    >
                      Simpan Materi
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== VIEW 2: LAB 3D & VIDEO PER CABOR ==================== */}
      {subView === "lab" && (
        <PjokCaborLabSection
          initialBaseLab={selectedBaseLab}
          onOpenLapangan={onOpenLapangan3D}
          onPresentLab={onPresentLab}
          userRole={userRole}
          getAuthToken={getAuthToken}
          onNotify={onNotify}
        />
      )}

      {/* ==================== VIEW 2B: SLIDE KHUSUS PJOK ==================== */}
      {subView === "slide" && (
        <PjokSlideSection
          params={slideParams}
          onChangeParams={onChangeSlideParams}
          isGenerating={isGeneratingSlide}
          onGenerate={onGenerateSlide}
          archive={slideArchive}
          activePkg={activeSlidePkg}
          editorOpen={slideEditorOpen}
          onSetEditorOpen={onSetSlideEditorOpen}
          onChangeActivePkg={onChangeActiveSlidePkg}
          onSaveArchive={onSaveSlideArchive}
          onPresentPackage={onPresentSlidePackage}
          onDeletePackage={onDeleteSlidePackage}
          onGenerateAnimatedSvg={onGenerateSlideSvg}
          onNotify={onNotify}
        />
      )}

      {/* ==================== VIEW 3: CEK POSTUR AI ==================== */}
      {subView === "postur" && (
        <Pjok2Host
          mode="postur"
          schoolName={schoolName}
          getAuthToken={getAuthToken}
          onNotify={onNotify}
        />
      )}

      {/* ==================== VIEW 4: TIMER LAPANGAN & PEMANASAN ==================== */}
      {subView === "timer" && (
        <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-6 items-start">
          <section className="bg-panel border border-line rounded-2xl p-7 space-y-7">
            <div className="flex items-center gap-1 p-1 bg-panel-alt border border-line rounded-xl overflow-x-auto no-scrollbar">
              {(
                [
                  { id: "pemanasan", label: "Pemanasan 5m" },
                  { id: "sirkuit", label: "Latihan Pos" },
                  { id: "pendinginan", label: "Pendinginan 3m" },
                  { id: "stopwatch", label: "Stopwatch" },
                ] as Array<{ id: TimerMode; label: string }>
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleSelectTimerMode(m.id)}
                  className={`h-9 px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition ${
                    timerMode === m.id
                      ? "bg-emerald-400 text-obsidian"
                      : "text-muted hover:text-ink"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="text-center py-8 space-y-2 border-y border-line/70">
              <div className="text-xs font-semibold text-muted">
                {timerDone
                  ? "Selesai"
                  : timerMode === "stopwatch"
                    ? "Stopwatch Bebas"
                    : timerMode === "sirkuit"
                      ? `Ronde ${roundIndex} dari ${totalRounds} · ${phase === "kerja" ? "Aktivitas" : "Istirahat"}`
                      : timerMode === "pemanasan"
                        ? "Durasi Pemanasan"
                        : "Durasi Pendinginan"}
              </div>
              <div
                className={`font-mono font-bold tabular-nums text-6xl sm:text-7xl tracking-tight ${
                  timerDone
                    ? "text-emerald-300"
                    : timerMode === "sirkuit" && phase === "istirahat"
                      ? "text-amber-300"
                      : "text-white"
                }`}
              >
                {formatClock(timerMode === "stopwatch" ? elapsedSec : remainingSec)}
              </div>
            </div>

            {timerMode === "sirkuit" && (
              <div className="grid grid-cols-3 gap-4">
                <label className="space-y-1.5 text-xs">
                  <span className="text-muted block">Kerja (dtk)</span>
                  <input
                    type="number"
                    min={10}
                    max={300}
                    disabled={timerRunning}
                    value={workSeconds}
                    onChange={(e) => {
                      const val = Math.min(300, Math.max(10, Number(e.target.value) || 30));
                      setWorkSeconds(val);
                      if (!timerRunning) setRemainingSec(val);
                    }}
                    className="w-full h-10 px-3 rounded-xl bg-panel-alt border border-line font-mono tabular-nums text-sm text-ink focus:outline-none focus:border-emerald-400"
                  />
                </label>
                <label className="space-y-1.5 text-xs">
                  <span className="text-muted block">Istirahat (dtk)</span>
                  <input
                    type="number"
                    min={0}
                    max={180}
                    disabled={timerRunning}
                    value={restSeconds}
                    onChange={(e) =>
                      setRestSeconds(Math.min(180, Math.max(0, Number(e.target.value) || 0)))
                    }
                    className="w-full h-10 px-3 rounded-xl bg-panel-alt border border-line font-mono tabular-nums text-sm text-ink focus:outline-none focus:border-emerald-400"
                  />
                </label>
                <label className="space-y-1.5 text-xs">
                  <span className="text-muted block">Jumlah Pos</span>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    disabled={timerRunning}
                    value={totalRounds}
                    onChange={(e) =>
                      setTotalRounds(Math.min(20, Math.max(1, Number(e.target.value) || 6)))
                    }
                    className="w-full h-10 px-3 rounded-xl bg-panel-alt border border-line font-mono tabular-nums text-sm text-ink focus:outline-none focus:border-emerald-400"
                  />
                </label>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  if (timerDone) resetTimerForMode(timerMode);
                  setTimerRunning((prev) => {
                    const next = !prev;
                    if (next && soundEnabled) playWhistleTone("switch");
                    return next;
                  });
                }}
                className="h-12 px-8 rounded-xl bg-emerald-400 text-obsidian font-bold text-sm inline-flex items-center gap-2 hover:brightness-105 transition"
              >
                {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{timerRunning ? "Jeda" : timerDone ? "Mulai Ulang" : "Mulai"}</span>
              </button>

              <button
                type="button"
                onClick={() => resetTimerForMode(timerMode)}
                className="h-12 px-5 rounded-xl bg-panel-alt border border-line hover:border-ink/40 text-sm font-semibold text-ink inline-flex items-center gap-2 transition"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset</span>
              </button>

              <button
                type="button"
                onClick={() => setSoundEnabled((prev) => !prev)}
                className={`h-12 px-4 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition ${
                  soundEnabled
                    ? "bg-panel-alt border-emerald-400/50 text-emerald-300"
                    : "bg-panel-alt border-line text-muted"
                }`}
              >
                {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                <span>{soundEnabled ? "Peluit Aktif" : "Senyap"}</span>
              </button>
            </div>
          </section>

          <section className="bg-panel border border-line rounded-2xl p-6 space-y-4">
            <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-line/70">
              <h2 className="font-lentera font-bold text-base text-white">
                {timerMode === "pendinginan" ? "Panduan Pendinginan" : "Panduan Pemanasan"}
              </h2>
              <button
                type="button"
                onClick={() => setCheckedSteps({})}
                className="text-xs text-muted hover:text-ink transition"
              >
                Reset centang
              </button>
            </div>

            <div className="space-y-2.5">
              {checklistSteps.map((step) => {
                const done = Boolean(checkedSteps[step.id]);
                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() =>
                      setCheckedSteps((prev) => ({ ...prev, [step.id]: !prev[step.id] }))
                    }
                    className={`w-full text-left p-4 rounded-xl border flex items-start gap-3 transition ${
                      done
                        ? "bg-emerald-400/10 border-emerald-400/40"
                        : "bg-panel-alt border-line hover:border-ink/30"
                    }`}
                  >
                    <span
                      className={`w-5 h-5 mt-0.5 rounded-md border grid place-items-center shrink-0 transition ${
                        done
                          ? "bg-emerald-400 border-emerald-400 text-obsidian"
                          : "border-muted/60 text-transparent"
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                    </span>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <span
                          className={`text-sm font-semibold ${
                            done ? "text-emerald-200 line-through" : "text-white"
                          }`}
                        >
                          {step.label}
                        </span>
                        <span className="text-[11px] font-mono tabular-nums text-muted shrink-0">
                          {step.durationLabel}
                        </span>
                      </div>
                      <p className="text-xs text-muted leading-relaxed">{step.detail}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* ==================== VIEW 5: NILAI, REKAP & BANK SOAL PJOK ==================== */}
      {subView === "nilai" && (
        <div className="space-y-5">
          <div className="inline-flex items-center gap-1 p-1 bg-panel border border-line rounded-xl overflow-x-auto max-w-full no-scrollbar">
            {(
              [
                { id: "rubrik", label: "Rubrik Praktik" },
                { id: "bank_soal", label: "Bank Soal PJOK" },
                { id: "rekap_postur", label: "Rekap Cek Postur" },
              ] as Array<{ id: PjokNilaiTab; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setNilaiTab(tab.id)}
                className={`h-9 px-4 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition ${
                  nilaiTab === tab.id
                    ? "bg-emerald-400 text-obsidian"
                    : "text-muted hover:text-ink"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {nilaiTab === "bank_soal" && (
            <PjokBankSoalSection
              params={soalParams}
              identity={identity}
              images={images}
              stampPos={stampPos}
              isGenerating={isGeneratingSoal}
              archive={soalArchive}
              activePkg={activeSoalPkg}
              resultOpen={soalResultOpen}
              driveSaving={soalDriveSaving}
              driveLinks={soalDriveLinks}
              topics={topics}
              onChangeParams={onChangeSoalParams}
              onSelectExamType={onSelectSoalExamType}
              onGenerate={onGenerateSoal}
              onSetResultOpen={onSetSoalResultOpen}
              onOpenArchivePkg={onOpenSoalArchivePkg}
              onLaunchCbtPkg={onLaunchCbtPkg}
              onDeleteArchivePkg={onDeleteSoalArchivePkg}
              onEditOverride={onEditSoalOverride}
              onUpdateQuestions={onUpdateSoalQuestions}
              onSaveArchive={onSaveSoalArchive}
              onExportWord={onExportSoalWord}
              onPrint={onPrintSoal}
              onSaveDrive={onSaveSoalDrive}
            />
          )}

          {nilaiTab === "rekap_postur" && (
            <Pjok2Host
              mode="rekap"
              schoolName={schoolName}
              getAuthToken={getAuthToken}
              onNotify={onNotify}
            />
          )}

          {nilaiTab === "rubrik" && (
            <div className="space-y-5">
              <form
                onSubmit={handleCreateSheet}
                className="bg-panel border border-line rounded-2xl p-6 flex flex-col md:flex-row md:items-end gap-4"
              >
                <label className="space-y-1.5 text-xs flex-1 min-w-0">
                  <span className="text-muted font-semibold block">
                    Nama Aktivitas / Materi Praktik
                  </span>
                  <input
                    type="text"
                    value={newSheetActivity}
                    onChange={(e) => setNewSheetActivity(e.target.value)}
                    placeholder="Contoh: Passing Bawah Bola Voli Mini"
                    className="w-full h-10 px-3.5 rounded-xl bg-panel-alt border border-line text-sm text-ink placeholder:text-muted/60 focus:outline-none focus:border-emerald-400"
                  />
                </label>
                <button
                  type="submit"
                  className="h-10 px-5 rounded-xl bg-emerald-400 text-obsidian font-bold text-xs inline-flex items-center justify-center gap-1.5 hover:brightness-105 transition whitespace-nowrap shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>Buat Lembar Nilai</span>
                </button>
              </form>

              {sheets.length === 0 ? (
                <div className="bg-panel border border-dashed border-line rounded-2xl p-12 text-center space-y-2.5">
                  <ClipboardList className="w-8 h-8 text-emerald-300 mx-auto" />
                  <p className="text-sm font-bold text-white">Belum ada lembar penilaian praktik</p>
                  <p className="text-xs text-muted max-w-md mx-auto leading-relaxed">
                    Buat lembar baru di atas untuk mencatat nilai unjuk kerja siswa langsung dari lapangan. Data tersimpan otomatis di perangkat ini.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    {sheets.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setActiveSheetId(s.id)}
                        className={`h-9 px-3.5 rounded-xl border text-xs font-semibold transition tabular-nums whitespace-nowrap ${
                          activeSheet?.id === s.id
                            ? "bg-emerald-400 text-obsidian border-emerald-400"
                            : "bg-panel border-line text-muted hover:text-ink"
                        }`}
                      >
                        {s.aktivitas} ({s.rows.length})
                      </button>
                    ))}
                  </div>

                  {activeSheet && (
                    <section className="bg-panel border border-line rounded-2xl p-6 space-y-5">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-line/70">
                        <div className="space-y-0.5 min-w-0">
                          <div className="text-xs text-muted tabular-nums">
                            {activeSheet.tanggal} <span aria-hidden="true">·</span>{" "}
                            {activeSheet.rows.length} siswa
                            {activeSheet.rows.length > 0 && (
                              <>
                                {" "}
                                <span aria-hidden="true">·</span> Rata-rata{" "}
                                <strong className="text-emerald-300 font-mono tabular-nums">
                                  {avgScore}
                                </strong>
                              </>
                            )}
                          </div>
                          <h2 className="font-lentera font-bold text-lg text-white truncate">
                            {activeSheet.aktivitas}
                          </h2>
                          {(schoolName || teacherName) && (
                            <div className="text-[11px] text-muted">
                              {[schoolName, teacherName].filter(Boolean).join(" · ")}
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setShowAddNames((v) => !v)}
                            className="h-9 px-3 rounded-lg bg-panel-alt border border-line hover:border-emerald-400/60 text-xs font-semibold text-emerald-300 inline-flex items-center gap-1.5 transition whitespace-nowrap"
                          >
                            <UserPlus className="w-3.5 h-3.5" />
                            <span>Tambah Siswa</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleCopyCsv()}
                            className="h-9 px-3 rounded-lg bg-panel-alt border border-line hover:border-sky-brand/60 text-xs font-semibold text-sky-brand inline-flex items-center gap-1.5 transition whitespace-nowrap"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            <span>Salin Excel</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onPrintSheet(activeSheet)}
                            className="h-9 px-3 rounded-lg bg-panel-alt border border-line hover:border-ink/40 text-xs font-semibold text-ink inline-flex items-center gap-1.5 transition whitespace-nowrap"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>Cetak</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteSheet(activeSheet.id)}
                            title="Hapus lembar penilaian"
                            className="h-9 px-3 rounded-lg bg-panel-alt border border-line hover:border-danger/60 text-xs font-semibold text-danger inline-flex items-center gap-1.5 transition whitespace-nowrap"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Hapus</span>
                          </button>
                        </div>
                      </div>

                      {showAddNames && (
                        <div className="bg-panel-alt border border-line rounded-xl p-4 space-y-3">
                          <label className="text-xs font-semibold text-ink block">
                            Tempel atau ketik nama siswa (satu nama per baris)
                          </label>
                          <textarea
                            rows={4}
                            value={pasteNames}
                            onChange={(e) => setPasteNames(e.target.value)}
                            placeholder={"Ahmad Pratama\nBudi Santoso\nCitra Lestari"}
                            className="w-full p-3 rounded-xl bg-obsidian border border-line text-sm text-ink placeholder:text-muted/60 focus:outline-none focus:border-emerald-400"
                          />
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setShowAddNames(false)}
                              className="h-9 px-3.5 rounded-lg text-xs font-semibold text-muted hover:text-ink"
                            >
                              Batal
                            </button>
                            <button
                              type="button"
                              onClick={handleAddStudentNames}
                              className="h-9 px-4 rounded-lg bg-emerald-400 text-obsidian font-bold text-xs hover:brightness-105 transition"
                            >
                              Masukkan ke Tabel
                            </button>
                          </div>
                        </div>
                      )}

                      <div className="text-xs text-muted">
                        Skala Rubrik: <strong className="text-ink">1</strong> Perlu Bimbingan ·{" "}
                        <strong className="text-ink">2</strong> Cukup ·{" "}
                        <strong className="text-ink">3</strong> Baik ·{" "}
                        <strong className="text-ink">4</strong> Sangat Baik
                      </div>

                      {activeSheet.rows.length === 0 ? (
                        <div className="py-6 text-center text-xs text-muted">
                          Belum ada siswa. Klik <strong>Tambah Siswa</strong> untuk mulai menilai.
                        </div>
                      ) : (
                        <div className="overflow-x-auto -mx-2 px-2">
                          <table className="w-full text-xs border-collapse min-w-[780px]">
                            <thead>
                              <tr className="border-b border-line text-left text-muted">
                                <th className="py-2.5 px-2 w-8">No</th>
                                <th className="py-2.5 px-2">Nama Siswa</th>
                                <th className="py-2.5 px-2 text-center">Sikap Awal</th>
                                <th className="py-2.5 px-2 text-center">Pelaksanaan</th>
                                <th className="py-2.5 px-2 text-center">Sikap Akhir</th>
                                <th className="py-2.5 px-2 text-center">Sportivitas</th>
                                <th className="py-2.5 px-2 text-right">Nilai</th>
                                <th className="py-2.5 px-2">Predikat</th>
                                <th className="py-2.5 px-2 w-10 text-center">Aksi</th>
                              </tr>
                            </thead>
                            <tbody>
                              {activeSheet.rows.map((row, idx) => {
                                const score = computePjokScore(row);
                                const pred = getPjokPredikat(score);
                                const criteria: Array<{
                                  key: "sikapAwal" | "pelaksanaan" | "sikapAkhir" | "sportivitas";
                                  value: number;
                                }> = [
                                  { key: "sikapAwal", value: row.sikapAwal },
                                  { key: "pelaksanaan", value: row.pelaksanaan },
                                  { key: "sikapAkhir", value: row.sikapAkhir },
                                  { key: "sportivitas", value: row.sportivitas },
                                ];
                                return (
                                  <tr
                                    key={row.id}
                                    className="border-b border-line/60 hover:bg-panel-alt/50 transition"
                                  >
                                    <td className="py-2.5 px-2 font-mono tabular-nums text-muted">
                                      {idx + 1}
                                    </td>
                                    <td className="py-2.5 px-2 font-semibold text-white">
                                      {row.nama}
                                    </td>
                                    {criteria.map((c) => (
                                      <td key={c.key} className="py-2 px-1 text-center">
                                        <div className="inline-flex items-center gap-0.5 bg-panel-alt p-0.5 rounded-lg border border-line/70">
                                          {[1, 2, 3, 4].map((val) => (
                                            <button
                                              key={val}
                                              type="button"
                                              onClick={() =>
                                                handleUpdateRow(row.id, {
                                                  [c.key]: clampScore(val),
                                                })
                                              }
                                              className={`w-7 h-7 rounded-md font-mono tabular-nums font-bold text-[11px] transition ${
                                                c.value === val
                                                  ? "bg-emerald-400 text-obsidian"
                                                  : "text-muted hover:text-ink"
                                              }`}
                                            >
                                              {val}
                                            </button>
                                          ))}
                                        </div>
                                      </td>
                                    ))}
                                    <td className="py-2.5 px-2 text-right font-mono tabular-nums font-bold text-sm text-white">
                                      {score}
                                    </td>
                                    <td
                                      className={`py-2.5 px-2 font-semibold whitespace-nowrap ${pred.textCls}`}
                                    >
                                      {pred.label}
                                    </td>
                                    <td className="py-2.5 px-2 text-center">
                                      <button
                                        type="button"
                                        onClick={() => handleRemoveRow(row.id)}
                                        title="Hapus siswa"
                                        className="w-7 h-7 rounded-lg inline-grid place-items-center text-muted hover:text-danger hover:bg-danger/10 transition"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </section>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Draggable & Resizable Guru PJOK Character inside Khusus PJOK */}
      {showPjokGuru && (
        <FloatingTeacherPresenter
          avatarStyle="guru_pjok"
          isTalking={false}
          onHide={() => setShowPjokGuru(false)}
          storageKey="lentera_pjok_workspace_guru_v1"
          defaultScale={0.95}
          bottomClearance={36}
          zIndexClass="z-50"
          autoPlayOnShow
        />
      )}
    </div>
  );
};
