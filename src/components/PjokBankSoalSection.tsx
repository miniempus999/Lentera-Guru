import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  ClipboardList,
  Loader2,
  MonitorCheck,
  Printer,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  SOAL_DIFFICULTY_LABELS,
  SOAL_EXAM_TYPES,
  sdFaseOf,
} from "../constants";
import {
  IdentityImages,
  SchoolIdentity,
  SoalDifficulty,
  SoalExamType,
  SoalPackage,
  SoalParams,
  SoalQuestion,
  StampPosition,
} from "../types";
import { loadPjokTopics, PJOK_MAPEL_LABEL, PjokTopicItem } from "../utils/pjok";
import { getTotalSoalCount } from "../utils/soal";
import { SoalDocTab, SoalResultsSection } from "./SoalResultsSection";

interface PjokBankSoalSectionProps {
  params: SoalParams;
  identity: SchoolIdentity;
  images: IdentityImages;
  stampPos: StampPosition;
  isGenerating: boolean;
  archive: SoalPackage[];
  activePkg: SoalPackage | null;
  resultOpen: boolean;
  driveSaving: boolean;
  driveLinks: { fileUrl: string; folderUrl: string } | null;
  topics?: PjokTopicItem[];
  onChangeParams: (patch: Partial<SoalParams>) => void;
  onSelectExamType: (type: SoalExamType) => void;
  onGenerate: () => void;
  onSetResultOpen: (open: boolean) => void;
  onOpenArchivePkg: (pkg: SoalPackage) => void;
  onLaunchCbtPkg: (pkg?: SoalPackage) => void;
  onDeleteArchivePkg: (id: number) => void;
  onEditOverride: (tab: SoalDocTab, cleanHtml: string) => void;
  onUpdateQuestions: (questions: SoalQuestion[]) => void;
  onSaveArchive: () => void;
  onExportWord: (tab: SoalDocTab) => void;
  onPrint: (tab: SoalDocTab) => void;
  onSaveDrive: (tab: SoalDocTab) => void;
}

function isPjokSoalPkg(pkg: SoalPackage): boolean {
  const m = String(pkg.params?.mapel || "").toLowerCase();
  return m.includes("pjok") || m.includes("jasmani") || m.includes("olahraga");
}

export const PjokBankSoalSection: React.FC<PjokBankSoalSectionProps> = ({
  params,
  identity,
  images,
  stampPos,
  isGenerating,
  archive,
  activePkg,
  resultOpen,
  driveSaving,
  driveLinks,
  topics,
  onChangeParams,
  onSelectExamType,
  onGenerate,
  onSetResultOpen,
  onOpenArchivePkg,
  onLaunchCbtPkg,
  onDeleteArchivePkg,
  onEditOverride,
  onUpdateQuestions,
  onSaveArchive,
  onExportWord,
  onPrint,
  onSaveDrive,
}) => {
  const [archiveKelas, setArchiveKelas] = useState<number | "all">("all");
  const [archiveQuery, setArchiveQuery] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  // Pull live topics from Materi PJOK so custom topics added by the teacher appear automatically!
  const allTopics = useMemo(() => topics ?? loadPjokTopics(), [topics]);
  const topicsForSelectedKelas = useMemo(
    () => allTopics.filter((t) => t.kelas === params.kelas),
    [allTopics, params.kelas]
  );

  const pjokArchive = useMemo(() => archive.filter(isPjokSoalPkg), [archive]);
  const filteredArchive = useMemo(() => {
    const q = archiveQuery.trim().toLowerCase();
    return pjokArchive.filter((pkg) => {
      if (archiveKelas !== "all" && Number(pkg.params.kelas) !== archiveKelas) return false;
      if (!q) return true;
      return (
        pkg.title.toLowerCase().includes(q) ||
        pkg.params.materi.toLowerCase().includes(q) ||
        `kelas ${pkg.params.kelas}`.includes(q)
      );
    });
  }, [pjokArchive, archiveKelas, archiveQuery]);

  const totalSoal = getTotalSoalCount(params);
  const clampedNum = (raw: string, max: number) => {
    const n = Number.parseInt(raw, 10);
    if (!Number.isFinite(n) || n < 0) return 0;
    return Math.min(max, n);
  };

  // Inline Soal Results / Kisi-kisi / Kunci / CBT launcher (stays right inside PJOK!)
  if (resultOpen && activePkg && isPjokSoalPkg(activePkg)) {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onSetResultOpen(false)}
            className="h-9 px-3.5 rounded-xl bg-panel border border-line hover:border-emerald-400/60 text-xs font-semibold text-white inline-flex items-center gap-1.5 transition whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Bank Soal PJOK</span>
          </button>
          <span className="text-xs text-muted tabular-nums">
            Kelas {activePkg.params.kelas} (Fase {activePkg.params.fase}) · {activePkg.questions.length} butir
          </span>
        </div>

        <SoalResultsSection
          pkg={activePkg}
          identity={identity}
          images={images}
          stampPos={stampPos}
          driveSaving={driveSaving}
          driveLinks={driveLinks}
          onEditOverride={onEditOverride}
          onUpdateQuestions={onUpdateQuestions}
          onSaveArchive={onSaveArchive}
          onLaunchCbt={() => onLaunchCbtPkg(activePkg)}
          onExportWord={onExportWord}
          onPrint={onPrint}
          onSaveDrive={onSaveDrive}
          onGoToGenerator={() => onSetResultOpen(false)}
        />
      </div>
    );
  }

  return (
    <div className="space-y-7">
      {/* Unified Dark-Theme PJOK Bank Soal Generator */}
      <section className="bg-panel border border-line rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-line/70">
          <div className="space-y-1">
            <h2 className="font-lentera font-bold text-lg text-white">
              Buat Paket Soal PJOK (AI)
            </h2>
            <p className="text-xs text-muted">
              Mapel otomatis <strong className="text-emerald-300">{PJOK_MAPEL_LABEL}</strong>. Hasil lengkap dengan Naskah Soal, Kisi-kisi, Kunci &amp; Penskoran, serta Simulasi CBT.
            </p>
          </div>
          {activePkg && isPjokSoalPkg(activePkg) && (
            <button
              type="button"
              onClick={() => onSetResultOpen(true)}
              className="h-9 px-3.5 rounded-xl bg-panel-alt border border-line hover:border-emerald-400/60 text-xs font-semibold text-emerald-300 inline-flex items-center gap-1.5 transition whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Buka Hasil Terakhir</span>
            </button>
          )}
        </div>

        {/* Kelas 1–6 */}
        <div className="space-y-2">
          <span className="text-xs font-semibold text-ink block">Pilih Kelas</span>
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-panel-alt border border-line rounded-xl w-fit max-w-full overflow-x-auto no-scrollbar">
            {[1, 2, 3, 4, 5, 6].map((k) => (
              <button
                key={k}
                type="button"
                onClick={() =>
                  onChangeParams({
                    kelas: k,
                    fase: sdFaseOf(k),
                    mapel: PJOK_MAPEL_LABEL,
                    aiModel: "",
                  })
                }
                className={`h-8 px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition tabular-nums ${
                  params.kelas === k ? "bg-emerald-400 text-obsidian" : "text-muted hover:text-ink"
                }`}
              >
                Kelas {k}
              </button>
            ))}
          </div>
        </div>

        {/* Jenis Ujian */}
        <div className="space-y-2">
          <span className="text-xs font-semibold text-ink block">Jenis Evaluasi</span>
          <div className="flex flex-wrap gap-2">
            {SOAL_EXAM_TYPES.map((ex) => {
              const active = params.examType === ex.id;
              return (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => onSelectExamType(ex.id)}
                  className={`h-9 px-3.5 rounded-xl border text-xs font-semibold transition whitespace-nowrap ${
                    active
                      ? "bg-emerald-400/15 border-emerald-400/60 text-emerald-200"
                      : "bg-panel-alt border-line text-muted hover:text-white"
                  }`}
                >
                  {ex.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Dynamic Materi Picker (synced with Materi PJOK + free text) */}
        <div className="space-y-2.5">
          <label className="space-y-1.5 block">
            <span className="text-xs font-semibold text-ink block">
              Materi / Topik Soal <span className="text-muted font-normal">(bisa ketik bebas atau pilih dari daftar)</span>
            </span>
            <input
              type="text"
              value={params.materi}
              onChange={(e) =>
                onChangeParams({
                  materi: e.target.value,
                  mapel: PJOK_MAPEL_LABEL,
                  aiModel: "",
                })
              }
              placeholder="Contoh: Passing Bawah Bola Voli Mini, Senam Lantai, Kebugaran..."
              className="w-full h-11 px-4 rounded-xl bg-panel-alt border border-line text-sm text-white placeholder:text-muted/60 focus:outline-none focus:border-emerald-400 transition"
            />
          </label>

          {topicsForSelectedKelas.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-muted mr-1">Materi Kelas {params.kelas}:</span>
              {topicsForSelectedKelas.map((t) => {
                const picked = params.materi.trim().toLowerCase() === t.title.trim().toLowerCase();
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() =>
                      onChangeParams({
                        materi: t.title,
                        mapel: PJOK_MAPEL_LABEL,
                        aiModel: "",
                      })
                    }
                    className={`h-7 px-2.5 rounded-lg border text-[11px] font-medium transition ${
                      picked
                        ? "bg-emerald-400 text-obsidian border-emerald-400 font-semibold"
                        : "bg-panel-alt border-line text-ink/80 hover:border-emerald-400/50 hover:text-emerald-200"
                    }`}
                  >
                    {t.title}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Question Counts & Difficulty */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <label className="space-y-1 text-xs">
            <span className="text-muted font-medium block">PG</span>
            <input
              type="number"
              min={0}
              max={30}
              value={params.countPg}
              onChange={(e) => onChangeParams({ countPg: clampedNum(e.target.value, 30) })}
              className="w-full h-10 px-3 rounded-xl bg-panel-alt border border-line font-mono tabular-nums text-sm text-white focus:outline-none focus:border-emerald-400"
            />
          </label>
          <label className="space-y-1 text-xs">
            <span className="text-muted font-medium block">PG Kompleks</span>
            <input
              type="number"
              min={0}
              max={20}
              value={params.countPgKompleks}
              onChange={(e) =>
                onChangeParams({ countPgKompleks: clampedNum(e.target.value, 20) })
              }
              className="w-full h-10 px-3 rounded-xl bg-panel-alt border border-line font-mono tabular-nums text-sm text-white focus:outline-none focus:border-emerald-400"
            />
          </label>
          <label className="space-y-1 text-xs">
            <span className="text-muted font-medium block">Benar/Salah</span>
            <input
              type="number"
              min={0}
              max={20}
              value={params.countBenarSalah}
              onChange={(e) =>
                onChangeParams({ countBenarSalah: clampedNum(e.target.value, 20) })
              }
              className="w-full h-10 px-3 rounded-xl bg-panel-alt border border-line font-mono tabular-nums text-sm text-white focus:outline-none focus:border-emerald-400"
            />
          </label>
          <label className="space-y-1 text-xs">
            <span className="text-muted font-medium block">Isian</span>
            <input
              type="number"
              min={0}
              max={20}
              value={params.countIsian}
              onChange={(e) => onChangeParams({ countIsian: clampedNum(e.target.value, 20) })}
              className="w-full h-10 px-3 rounded-xl bg-panel-alt border border-line font-mono tabular-nums text-sm text-white focus:outline-none focus:border-emerald-400"
            />
          </label>
          <label className="space-y-1 text-xs">
            <span className="text-muted font-medium block">Uraian</span>
            <input
              type="number"
              min={0}
              max={15}
              value={params.countUraian}
              onChange={(e) => onChangeParams({ countUraian: clampedNum(e.target.value, 15) })}
              className="w-full h-10 px-3 rounded-xl bg-panel-alt border border-line font-mono tabular-nums text-sm text-white focus:outline-none focus:border-emerald-400"
            />
          </label>
          <label className="space-y-1 text-xs">
            <span className="text-muted font-medium block">Tingkat</span>
            <select
              value={params.difficulty}
              onChange={(e) =>
                onChangeParams({ difficulty: e.target.value as SoalDifficulty })
              }
              className="w-full h-10 px-2.5 rounded-xl bg-panel-alt border border-line text-xs text-white focus:outline-none focus:border-emerald-400"
            >
              {(Object.keys(SOAL_DIFFICULTY_LABELS) as SoalDifficulty[]).map((key) => (
                <option key={key} value={key}>
                  {SOAL_DIFFICULTY_LABELS[key]}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="space-y-1.5 block">
          <span className="text-xs font-semibold text-ink block">
            Catatan Tambahan <span className="text-muted font-normal">(opsional)</span>
          </span>
          <textarea
            rows={2}
            value={params.catatan}
            onChange={(e) => onChangeParams({ catatan: e.target.value, aiModel: "" })}
            placeholder="Misal: fokus teknik dasar & keselamatan di lapangan, gunakan bahasa ramah siswa SD..."
            className="w-full p-3 rounded-xl bg-panel-alt border border-line text-xs text-white placeholder:text-muted/60 focus:outline-none focus:border-emerald-400 transition"
          />
        </label>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <span className="text-xs text-muted tabular-nums">
            Total <strong className="text-white">{totalSoal} butir</strong> (maks. 40) · AI otomatis memilih model terbaik.
          </span>
          <button
            type="button"
            disabled={isGenerating}
            onClick={onGenerate}
            className="h-11 px-6 rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:opacity-60 text-obsidian font-bold text-sm inline-flex items-center gap-2 transition shadow-lg shadow-emerald-500/20"
          >
            {isGenerating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>{isGenerating ? "Menyusun Paket Soal..." : "Buat Paket Soal PJOK"}</span>
          </button>
        </div>
      </section>

      {/* Arsip Bank Soal Khusus PJOK */}
      <section className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <h2 className="font-lentera font-bold text-xl text-white tracking-tight">
              Arsip Bank Soal PJOK
            </h2>
            <p className="text-xs text-muted">
              {pjokArchive.length} paket soal PJOK tersimpan — siap dibuka, dicetak, atau dijalankan sebagai simulasi CBT.
            </p>
          </div>
          <div className="relative w-full md:w-72 shrink-0">
            <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={archiveQuery}
              onChange={(e) => setArchiveQuery(e.target.value)}
              placeholder="Cari paket soal PJOK..."
              className="w-full h-10 pl-10 pr-4 rounded-xl bg-panel border border-line text-xs text-ink placeholder:text-muted/60 focus:outline-none focus:border-emerald-400 transition"
            />
          </div>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-panel border border-line rounded-xl overflow-x-auto max-w-full no-scrollbar">
          <button
            type="button"
            onClick={() => setArchiveKelas("all")}
            className={`h-8 px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition ${
              archiveKelas === "all" ? "bg-emerald-400 text-obsidian" : "text-muted hover:text-ink"
            }`}
          >
            Semua Kelas
          </button>
          {[1, 2, 3, 4, 5, 6].map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setArchiveKelas(k)}
              className={`h-8 px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition tabular-nums ${
                archiveKelas === k ? "bg-emerald-400 text-obsidian" : "text-muted hover:text-ink"
              }`}
            >
              Kelas {k}
            </button>
          ))}
        </div>

        {filteredArchive.length === 0 ? (
          <div className="bg-panel/70 border border-dashed border-line rounded-2xl p-10 text-center space-y-2">
            <ClipboardList className="w-8 h-8 text-sky-300 mx-auto" />
            <p className="text-sm font-bold text-white">
              {pjokArchive.length === 0
                ? "Belum ada paket soal PJOK tersimpan"
                : "Tidak ada paket soal PJOK yang cocok dengan filter ini"}
            </p>
            <p className="text-xs text-muted max-w-md mx-auto leading-relaxed">
              Pilih kelas dan materi di atas lalu klik <strong>Buat Paket Soal PJOK</strong>.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredArchive.map((pkg) => {
              const confirming = confirmDeleteId === pkg.id;
              return (
                <article
                  key={pkg.id}
                  className="bg-panel/90 border border-line/90 hover:border-emerald-400/45 rounded-2xl p-5 flex flex-col justify-between gap-4 transition"
                >
                  <div className="space-y-2">
                    <div className="text-[11px] font-medium text-muted tabular-nums">
                      Kelas {pkg.params.kelas} (Fase {pkg.params.fase}) · {pkg.questions.length} soal
                    </div>
                    <h3 className="font-lentera font-bold text-base text-white leading-snug line-clamp-2">
                      {pkg.title}
                    </h3>
                    <p className="text-xs text-muted line-clamp-2">{pkg.params.materi}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-line/60">
                    <button
                      type="button"
                      onClick={() => onOpenArchivePkg(pkg)}
                      className="h-9 px-3.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-obsidian font-bold text-xs inline-flex items-center gap-1.5 transition"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Buka &amp; Cetak</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onLaunchCbtPkg(pkg)}
                      className="h-9 px-3 rounded-xl bg-panel-alt border border-line hover:border-sky-400/60 text-sky-300 font-semibold text-xs inline-flex items-center gap-1.5 transition"
                    >
                      <MonitorCheck className="w-3.5 h-3.5" />
                      <span>CBT</span>
                    </button>
                    {confirming ? (
                      <div className="inline-flex items-center gap-1 ml-auto">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteArchivePkg(pkg.id);
                            setConfirmDeleteId(null);
                          }}
                          className="h-9 px-2.5 rounded-xl bg-danger text-white text-xs font-bold"
                        >
                          Hapus
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="h-9 px-2 rounded-xl text-xs text-muted hover:text-white"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(pkg.id)}
                        title="Hapus paket soal"
                        className="h-9 w-9 ml-auto rounded-xl bg-panel-alt border border-line hover:border-danger/60 text-muted hover:text-danger grid place-items-center transition"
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
    </div>
  );
};
