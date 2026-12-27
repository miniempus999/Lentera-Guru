import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  BookOpenCheck,
  Check,
  ClipboardList,
  Copy,
  MonitorPlay,
  Pause,
  Play,
  Plus,
  Presentation,
  Printer,
  RotateCcw,
  Search,
  Timer,
  Trash2,
  UserPlus,
  Volume2,
  VolumeX,
} from "lucide-react";
import { MateriLabId } from "../types";
import {
  clampScore,
  computePjokScore,
  getPjokPredikat,
  loadPjokRubricSheets,
  PJOK_COOLDOWN_STEPS,
  PJOK_TOPICS,
  PJOK_WARMUP_STEPS,
  PjokRubricSheet,
  PjokRubricStudentRow,
  PjokSubView,
  PjokTopicItem,
  savePjokRubricSheets,
} from "../utils/pjok";
import { copyTextSafe } from "../utils/sanitize";
import { LabResourcesPanel } from "./LabResourcesPanel";
import { GerakDasarPjokLab } from "./labs/GerakDasarPjokLab";
import { KebugaranKesehatanPjokLab } from "./labs/KebugaranKesehatanPjokLab";
import { PencakSilat3DLab } from "./labs/PencakSilat3DLab";
import { PermainanOlahragaPjokLab } from "./labs/PermainanOlahragaPjokLab";

interface PjokWorkspaceSectionProps {
  subView: PjokSubView;
  schoolName?: string;
  teacherName?: string;
  onChangeSubView: (view: PjokSubView) => void;
  onOpenGenerator: (topic: PjokTopicItem) => void;
  onOpenSoal: (topic: PjokTopicItem) => void;
  onOpenMateri: (topic: PjokTopicItem) => void;
  onPresentLab: (labId: Exclude<MateriLabId, "none">) => void;
  onPrintSheet: (sheet: PjokRubricSheet) => void;
  onNotify: (text: string, type?: "success" | "error" | "info") => void;
}

type PjokLabKey = "gerak_dasar" | "pjok_permainan" | "pjok_kebugaran" | "pjok_pencak_silat";

const PJOK_LAB_OPTIONS: Array<{
  id: PjokLabKey;
  shortLabel: string;
  title: string;
  desc: string;
  kelasLabel: string;
}> = [
  {
    id: "gerak_dasar",
    shortLabel: "Gerak Dasar 3D",
    title: "Pola Gerak Dasar 3D",
    desc: "Visualisasi gerak lokomotor, non-lokomotor, dan manipulatif dengan sudut pandang putar 3D.",
    kelasLabel: "Kelas 1–6",
  },
  {
    id: "pjok_permainan",
    shortLabel: "Permainan & Olahraga",
    title: "Permainan & Olahraga",
    desc: "Simulasi formasi, aturan dasar, dan teknik inti sepak bola, bola voli, kasti, serta basket mini.",
    kelasLabel: "Kelas 1–6",
  },
  {
    id: "pjok_kebugaran",
    shortLabel: "Kebugaran & Kesehatan",
    title: "Kebugaran & Kesehatan",
    desc: "Latihan daya tahan, kelincahan, pola hidup sehat, denyut nadi, dan pencegahan cedera ringan.",
    kelasLabel: "Kelas 1–6",
  },
  {
    id: "pjok_pencak_silat",
    shortLabel: "Pencak Silat 3D",
    title: "Pencak Silat 3D",
    desc: "Peraga sikap kuda-kuda, pukulan, tangkisan, dan langkah dasar pencak silat dalam tampilan 3D.",
    kelasLabel: "Kelas 4–6",
  },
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
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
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
  onChangeSubView,
  onOpenGenerator,
  onOpenSoal,
  onOpenMateri,
  onPresentLab,
  onPrintSheet,
  onNotify,
}) => {
  // === View 1: Materi & Kurikulum PJOK ===
  const [selectedKelas, setSelectedKelas] = useState<number | "all">("all");
  const [topicQuery, setTopicQuery] = useState("");

  const filteredTopics = useMemo(() => {
    const q = topicQuery.trim().toLowerCase();
    return PJOK_TOPICS.filter((item) => {
      if (selectedKelas !== "all" && item.kelas !== selectedKelas) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.ringkasan.toLowerCase().includes(q) ||
        item.elemen.toLowerCase().includes(q) ||
        item.peralatan.toLowerCase().includes(q)
      );
    });
  }, [selectedKelas, topicQuery]);

  // === View 2: Lab 3D & Gerak PJOK ===
  const [activeLab, setActiveLab] = useState<PjokLabKey>("gerak_dasar");
  const activeLabMeta =
    PJOK_LAB_OPTIONS.find((item) => item.id === activeLab) || PJOK_LAB_OPTIONS[0];

  const handleOpenTopicLab = (labId?: Exclude<MateriLabId, "none">) => {
    if (
      labId === "gerak_dasar" ||
      labId === "pjok_permainan" ||
      labId === "pjok_kebugaran" ||
      labId === "pjok_pencak_silat"
    ) {
      setActiveLab(labId);
    }
    onChangeSubView("lab");
  };

  // === View 3: Timer Lapangan & Pemanasan ===
  const [timerMode, setTimerMode] = useState<TimerMode>("pemanasan");
  const [workSeconds, setWorkSeconds] = useState(30);
  const [restSeconds, setRestSeconds] = useState(15);
  const [totalRounds, setTotalRounds] = useState(6);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const [timerRunning, setTimerRunning] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0); // for stopwatch
  const [remainingSec, setRemainingSec] = useState(300); // default 5 min pemanasan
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

        // Phase / timer finished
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

  // === View 4: Penilaian Praktik / Rubrik PJOK ===
  const [sheets, setSheets] = useState<PjokRubricSheet[]>(() => loadPjokRubricSheets());
  const [activeSheetId, setActiveSheetId] = useState<string>(() => {
    const loaded = loadPjokRubricSheets();
    return loaded[0]?.id || "";
  });
  const [newSheetKelas, setNewSheetKelas] = useState(4);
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
      kelas: newSheetKelas,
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

  const handleUpdateRow = (
    rowId: string,
    patch: Partial<PjokRubricStudentRow>
  ) => {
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

  return (
    <div className="space-y-6 animate-rise max-w-[1160px] mx-auto">
      {/* Workspace Header */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-line">
        <div className="space-y-1.5 min-w-0">
          <div className="text-xs font-medium text-muted">
            Khusus PJOK <span aria-hidden="true">·</span> Kurikulum Merdeka SD{" "}
            <span aria-hidden="true">·</span> Kelas 1–6
          </div>
          <h1 className="font-lentera font-bold text-2xl sm:text-3xl text-white tracking-tight text-balance">
            {subView === "materi"
              ? "Ruang Guru PJOK"
              : subView === "lab"
                ? "Lab 3D & Peraga Gerak PJOK"
                : subView === "timer"
                  ? "Timer Lapangan & Pemanasan"
                  : "Penilaian Praktik & Rubrik PJOK"}
          </h1>
          <p className="text-sm text-muted max-w-2xl">
            {subView === "materi"
              ? "Pilih topik PJOK per kelas untuk langsung membuat Perangkat Ajar, Bank Soal, Slide Materi, atau membuka peraga 3D."
              : subView === "lab"
                ? "Empat simulasi interaktif PJOK siap diputar langsung di kelas atau ditampilkan lewat proyektor."
                : subView === "timer"
                  ? "Stopwatch dan pengatur interval latihan pos lapangan lengkap dengan peluit suara dan daftar pemanasan."
                  : "Nilai praktik unjuk kerja siswa dengan rubrik 1–4 yang otomatis dihitung menjadi skor 0–100 dan predikat."}
          </p>
        </div>

        {/* Inline segmented switcher for quick desktop/mobile navigation */}
        <div className="flex items-center gap-1 p-1 bg-panel border border-line rounded-xl overflow-x-auto max-w-full shrink-0">
          {(
            [
              { id: "materi", label: "Materi", icon: <Activity className="w-3.5 h-3.5" /> },
              { id: "lab", label: "Lab 3D", icon: <Presentation className="w-3.5 h-3.5" /> },
              { id: "timer", label: "Timer", icon: <Timer className="w-3.5 h-3.5" /> },
              { id: "nilai", label: "Rubrik", icon: <ClipboardList className="w-3.5 h-3.5" /> },
            ] as Array<{ id: PjokSubView; label: string; icon: React.ReactNode }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeSubView(tab.id)}
              className={`h-9 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0 ${
                subView === tab.id
                  ? "bg-emerald-400 text-obsidian"
                  : "text-muted hover:text-ink hover:bg-panel-alt"
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </header>

      {/* ==================== VIEW 1: MATERI & KURIKULUM PJOK ==================== */}
      {subView === "materi" && (
        <div className="space-y-6">
          {/* Quick access to the 4 core tools */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {PJOK_LAB_OPTIONS.map((lab) => (
              <button
                key={lab.id}
                type="button"
                onClick={() => {
                  setActiveLab(lab.id);
                  onChangeSubView("lab");
                }}
                className="text-left bg-panel border border-line hover:border-emerald-400/60 rounded-2xl p-4 transition group flex flex-col justify-between gap-2"
              >
                <div className="text-[11px] text-emerald-300 font-medium">
                  Lab Interaktif <span aria-hidden="true">·</span> {lab.kelasLabel}
                </div>
                <div className="font-lentera font-bold text-sm text-white group-hover:text-emerald-200 transition-colors leading-snug">
                  {lab.title}
                </div>
              </button>
            ))}
          </div>

          {/* Filter Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-panel border border-line rounded-xl overflow-x-auto">
              <button
                type="button"
                onClick={() => setSelectedKelas("all")}
                className={`h-8 px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition ${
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
                  className={`h-8 px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition tabular-nums ${
                    selectedKelas === k
                      ? "bg-emerald-400 text-obsidian"
                      : "text-muted hover:text-ink"
                  }`}
                >
                  Kelas {k}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64 shrink-0">
              <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={topicQuery}
                onChange={(e) => setTopicQuery(e.target.value)}
                placeholder="Cari topik atau alat..."
                className="w-full h-10 pl-9 pr-3 rounded-xl bg-panel border border-line text-xs text-ink placeholder:text-muted/60 focus:outline-none focus:border-emerald-400 transition"
              />
            </div>
          </div>

          {/* Topic Grid */}
          {filteredTopics.length === 0 ? (
            <div className="bg-panel border border-line rounded-2xl p-8 text-center text-sm text-muted">
              Tidak ada topik PJOK yang cocok dengan pencarian Anda.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredTopics.map((topic) => (
                <article
                  key={topic.id}
                  className="bg-panel border border-line hover:border-emerald-400/50 rounded-2xl p-5 flex flex-col justify-between gap-4 transition"
                >
                  <div className="space-y-2">
                    <div className="text-xs text-muted tabular-nums">
                      Kelas {topic.kelas} (Fase {topic.fase}) <span aria-hidden="true">·</span>{" "}
                      {topic.elemen} <span aria-hidden="true">·</span> {topic.durasi}
                    </div>
                    <h2 className="font-lentera font-bold text-base text-white leading-snug">
                      {topic.title}
                    </h2>
                    <p className="text-xs text-muted leading-relaxed">{topic.ringkasan}</p>
                    <p className="text-xs text-ink/80">
                      <span className="text-muted">Alat:</span> {topic.peralatan}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-line/70">
                    <button
                      type="button"
                      onClick={() => onOpenGenerator(topic)}
                      className="h-9 px-3 rounded-lg bg-lime-brand text-obsidian font-bold text-xs inline-flex items-center gap-1.5 hover:brightness-105 transition whitespace-nowrap"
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
                      <span>Bank Soal</span>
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
                        <span>Buka Lab</span>
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ==================== VIEW 2: LAB 3D & GERAK PJOK ==================== */}
      {subView === "lab" && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-panel border border-line rounded-xl overflow-x-auto">
              {PJOK_LAB_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setActiveLab(opt.id)}
                  className={`h-9 px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition ${
                    activeLab === opt.id
                      ? "bg-emerald-400 text-obsidian"
                      : "text-muted hover:text-ink hover:bg-panel-alt"
                  }`}
                >
                  {opt.shortLabel}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onPresentLab(activeLabMeta.id)}
              className="h-10 px-4 rounded-xl bg-amber-brand text-obsidian font-bold text-xs inline-flex items-center justify-center gap-1.5 hover:brightness-105 transition whitespace-nowrap shrink-0"
            >
              <MonitorPlay className="w-4 h-4" />
              <span>Presentasi Layar Penuh</span>
            </button>
          </div>

          <div className="bg-panel border border-line rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="space-y-1">
              <div className="text-xs text-muted">
                {activeLabMeta.kelasLabel} <span aria-hidden="true">·</span> Simulasi Interaktif PJOK
              </div>
              <h2 className="font-lentera font-bold text-lg text-white">
                {activeLabMeta.title}
              </h2>
              <p className="text-xs text-muted">{activeLabMeta.desc}</p>
            </div>

            {activeLab === "gerak_dasar" && <GerakDasarPjokLab />}
            {activeLab === "pjok_pencak_silat" && <PencakSilat3DLab />}
            {activeLab === "pjok_permainan" && (
              <div className="bg-white rounded-2xl p-4 sm:p-6">
                <PermainanOlahragaPjokLab />
              </div>
            )}
            {activeLab === "pjok_kebugaran" && (
              <div className="bg-white rounded-2xl p-4 sm:p-6">
                <KebugaranKesehatanPjokLab />
              </div>
            )}
          </div>

          <LabResourcesPanel labId={activeLabMeta.id} labLabel={activeLabMeta.title} />
        </div>
      )}

      {/* ==================== VIEW 3: TIMER LAPANGAN & PEMANASAN ==================== */}
      {subView === "timer" && (
        <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-5 items-start">
          {/* Main Timer Deck */}
          <section className="bg-panel border border-line rounded-2xl p-6 space-y-6">
            <div className="flex items-center gap-1 p-1 bg-panel-alt border border-line rounded-xl overflow-x-auto">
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
                  className={`h-9 px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition ${
                    timerMode === m.id
                      ? "bg-emerald-400 text-obsidian"
                      : "text-muted hover:text-ink"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="text-center py-6 space-y-2 border-y border-line/70">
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
              <div className="grid grid-cols-3 gap-3">
                <label className="space-y-1 text-xs">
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
                <label className="space-y-1 text-xs">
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
                <label className="space-y-1 text-xs">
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
                className="h-12 px-7 rounded-xl bg-emerald-400 text-obsidian font-bold text-sm inline-flex items-center gap-2 hover:brightness-105 transition"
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

          {/* Guided Warmup / Cooldown Checklist */}
          <section className="bg-panel border border-line rounded-2xl p-5 space-y-4">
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

            <div className="space-y-2">
              {checklistSteps.map((step) => {
                const done = Boolean(checkedSteps[step.id]);
                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() =>
                      setCheckedSteps((prev) => ({ ...prev, [step.id]: !prev[step.id] }))
                    }
                    className={`w-full text-left p-3.5 rounded-xl border flex items-start gap-3 transition ${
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

      {/* ==================== VIEW 4: PENILAIAN PRAKTIK / RUBRIK ==================== */}
      {subView === "nilai" && (
        <div className="space-y-5">
          {/* Create Sheet Form */}
          <form
            onSubmit={handleCreateSheet}
            className="bg-panel border border-line rounded-2xl p-5 flex flex-col md:flex-row md:items-end gap-3"
          >
            <label className="space-y-1 text-xs md:w-32 shrink-0">
              <span className="text-muted font-semibold block">Kelas</span>
              <select
                value={newSheetKelas}
                onChange={(e) => setNewSheetKelas(Number(e.target.value))}
                className="w-full h-10 px-3 rounded-xl bg-panel-alt border border-line text-sm text-ink focus:outline-none focus:border-emerald-400"
              >
                {[1, 2, 3, 4, 5, 6].map((k) => (
                  <option key={k} value={k}>
                    Kelas {k}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-xs flex-1 min-w-0">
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
            <div className="bg-panel border border-dashed border-line rounded-2xl p-10 text-center space-y-2">
              <ClipboardList className="w-8 h-8 text-emerald-300 mx-auto" />
              <p className="text-sm font-bold text-white">Belum ada lembar penilaian praktik</p>
              <p className="text-xs text-muted max-w-md mx-auto">
                Buat lembar baru di atas untuk mencatat nilai unjuk kerja siswa langsung dari lapangan. Data tersimpan otomatis di perangkat ini.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Sheet selector */}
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
                    Kls {s.kelas} · {s.aktivitas} ({s.rows.length})
                  </button>
                ))}
              </div>

              {activeSheet && (
                <section className="bg-panel border border-line rounded-2xl p-5 space-y-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-line/70">
                    <div className="space-y-0.5 min-w-0">
                      <div className="text-xs text-muted tabular-nums">
                        Kelas {activeSheet.kelas} <span aria-hidden="true">·</span>{" "}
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
                                <td className={`py-2.5 px-2 font-semibold whitespace-nowrap ${pred.textCls}`}>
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
  );
};
