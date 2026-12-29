import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  Edit3,
  Loader2,
  Play,
  Presentation,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { sdFaseOf } from "../constants";
import {
  MateriAvatarStyle,
  MateriPackage,
  MateriParams,
  MateriSlide,
} from "../types";
import { PJOK_MAPEL_LABEL } from "../utils/pjok";
import { MateriEditorSection } from "./MateriEditorSection";
import { TeacherAvatar } from "./TeacherAvatar";

const SLIDE_COUNTS = [4, 5, 6, 8, 10, 12];

interface PjokSlideSectionProps {
  params: MateriParams;
  onChangeParams: (patch: Partial<MateriParams>) => void;
  isGenerating: boolean;
  onGenerate: () => void;
  archive: MateriPackage[];
  activePkg: MateriPackage | null;
  editorOpen: boolean;
  onSetEditorOpen: (open: boolean) => void;
  onChangeActivePkg: (pkg: MateriPackage) => void;
  onSaveArchive: (pkg: MateriPackage) => void;
  onPresentPackage: (pkg: MateriPackage) => void;
  onDeletePackage: (id: number) => void;
  onGenerateAnimatedSvg: (slide: MateriSlide, params: MateriParams) => Promise<string>;
  onNotify: (text: string, type?: "success" | "error" | "info") => void;
}

function isPjokPackage(pkg: MateriPackage): boolean {
  const m = String(pkg.params?.mapel || "").toLowerCase();
  return m.includes("pjok") || m.includes("jasmani") || m.includes("olahraga");
}

export const PjokSlideSection: React.FC<PjokSlideSectionProps> = ({
  params,
  onChangeParams,
  isGenerating,
  onGenerate,
  archive,
  activePkg,
  editorOpen,
  onSetEditorOpen,
  onChangeActivePkg,
  onSaveArchive,
  onPresentPackage,
  onDeletePackage,
  onGenerateAnimatedSvg,
  onNotify,
}) => {
  const [archiveKelas, setArchiveKelas] = useState<number | "all">("all");
  const [archiveQuery, setArchiveQuery] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const pjokArchive = useMemo(() => archive.filter(isPjokPackage), [archive]);

  const filteredArchive = useMemo(() => {
    const q = archiveQuery.trim().toLowerCase();
    return pjokArchive.filter((pkg) => {
      if (archiveKelas !== "all" && Number(pkg.params.kelas) !== archiveKelas) return false;
      if (!q) return true;
      return (
        pkg.title.toLowerCase().includes(q) ||
        pkg.params.topik.toLowerCase().includes(q) ||
        `kelas ${pkg.params.kelas}`.includes(q)
      );
    });
  }, [pjokArchive, archiveKelas, archiveQuery]);

  // Inline Slide Editor mode (stays completely inside PJOK!)
  if (editorOpen && activePkg) {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onSetEditorOpen(false)}
            className="h-9 px-3.5 rounded-xl bg-panel border border-line hover:border-emerald-400/60 text-xs font-semibold text-white inline-flex items-center gap-1.5 transition whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Daftar Slide PJOK</span>
          </button>

          <span className="text-xs text-muted truncate">
            Editor Slide PJOK · Kelas {activePkg.params.kelas} (Fase {activePkg.params.fase})
          </span>
        </div>

        <MateriEditorSection
          pkg={activePkg}
          pjokOnly
          onChange={onChangeActivePkg}
          onSaveArchive={onSaveArchive}
          onStartPresent={onPresentPackage}
          onGenerateAnimatedSvg={onGenerateAnimatedSvg}
          onNotify={onNotify}
        />
      </div>
    );
  }

  return (
    <div className="space-y-7">
      {/* Compact PJOK-only Slide Generator */}
      <section className="bg-panel border border-line rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-line/70">
          <div className="space-y-1">
            <h2 className="font-lentera font-bold text-lg text-white">
              Buat Slide Presentasi PJOK (AI)
            </h2>
            <p className="text-xs text-muted">
              Mapel otomatis diset ke <strong className="text-emerald-300">{PJOK_MAPEL_LABEL}</strong>. Setelah dibuat, slide bisa langsung diedit dan dipresentasikan tanpa keluar dari menu PJOK.
            </p>
          </div>
          {activePkg && isPjokPackage(activePkg) && (
            <button
              type="button"
              onClick={() => onSetEditorOpen(true)}
              className="h-9 px-3.5 rounded-xl bg-panel-alt border border-line hover:border-emerald-400/60 text-xs font-semibold text-emerald-300 inline-flex items-center gap-1.5 transition whitespace-nowrap"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Lanjut Edit Slide Terakhir</span>
            </button>
          )}
        </div>

        {/* Kelas 1-6 */}
        <div className="space-y-2">
          <span className="text-xs font-semibold text-ink block">Pilih Kelas</span>
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-panel-alt border border-line rounded-xl w-fit max-w-full overflow-x-auto no-scrollbar">
            {[1, 2, 3, 4, 5, 6].map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => onChangeParams({ kelas: k, fase: sdFaseOf(k) })}
                className={`h-8 px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition tabular-nums ${
                  params.kelas === k
                    ? "bg-emerald-400 text-obsidian"
                    : "text-muted hover:text-ink"
                }`}
              >
                Kelas {k}
              </button>
            ))}
          </div>
        </div>

        <label className="space-y-1.5 block">
          <span className="text-xs font-semibold text-ink block">Topik / Materi PJOK</span>
          <input
            type="text"
            value={params.topik}
            onChange={(e) => onChangeParams({ topik: e.target.value, aiModel: "" })}
            placeholder="Contoh: Passing Bawah Bola Voli Mini"
            className="w-full h-11 px-4 rounded-xl bg-panel-alt border border-line text-sm text-white placeholder:text-muted/60 focus:outline-none focus:border-emerald-400 transition"
          />
        </label>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          {/* Slide count */}
          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-ink block">Jumlah Slide</span>
            <div className="grid grid-cols-6 gap-1 p-1 bg-panel-alt border border-line rounded-xl">
              {SLIDE_COUNTS.map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => onChangeParams({ slideCount: cnt })}
                  className={`h-8 rounded-lg text-xs font-bold tabular-nums transition ${
                    params.slideCount === cnt
                      ? "bg-emerald-400 text-obsidian"
                      : "text-muted hover:text-white"
                  }`}
                >
                  {cnt}
                </button>
              ))}
            </div>
          </div>

          {/* Detail mode */}
          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-ink block">Gaya Penjelasan</span>
            <div className="grid grid-cols-2 gap-1 p-1 bg-panel-alt border border-line rounded-xl">
              {(
                [
                  { id: "sederhana", label: "Sederhana" },
                  { id: "lengkap", label: "Lengkap" },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onChangeParams({ detailMode: m.id })}
                  className={`h-8 rounded-lg text-xs font-semibold transition ${
                    (params.detailMode || "sederhana") === m.id
                      ? "bg-white/15 text-white"
                      : "text-muted hover:text-white"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Teacher avatar */}
          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-ink block">Karakter Guru</span>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: "bu_guru", label: "Bu Guru" },
                  { id: "pak_guru", label: "Pak Guru" },
                ] as Array<{ id: MateriAvatarStyle; label: string }>
              ).map((av) => (
                <button
                  key={av.id}
                  type="button"
                  onClick={() => onChangeParams({ avatarStyle: av.id })}
                  className={`h-10 px-2.5 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-2 transition ${
                    params.avatarStyle === av.id
                      ? "bg-emerald-400/15 border-emerald-400/60 text-emerald-200"
                      : "bg-panel-alt border-line text-muted hover:text-white"
                  }`}
                >
                  <span className="w-7 h-7 overflow-hidden rounded-full shrink-0 relative grid place-items-center">
                    <span className="scale-[0.35] origin-center">
                      <TeacherAvatar style={av.id} pose="happy" size="sm" />
                    </span>
                  </span>
                  <span>{av.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <label className="space-y-1.5 block">
          <span className="text-xs font-semibold text-ink block">
            Catatan Tambahan <span className="text-muted font-normal">(opsional)</span>
          </span>
          <textarea
            rows={2}
            value={params.catatan}
            onChange={(e) => onChangeParams({ catatan: e.target.value })}
            placeholder="Misal: tekankan keselamatan saat pemanasan, beri contoh permainan tim sederhana..."
            className="w-full p-3.5 rounded-xl bg-panel-alt border border-line text-xs text-white placeholder:text-muted/60 focus:outline-none focus:border-emerald-400 transition"
          />
        </label>

        <div className="flex items-center justify-end pt-1">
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
            <span>{isGenerating ? "Menyusun Slide PJOK..." : "Buat Slide PJOK"}</span>
          </button>
        </div>
      </section>

      {/* Arsip Slide Khusus PJOK */}
      <section className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <h2 className="font-lentera font-bold text-xl text-white tracking-tight">
              Arsip Slide PJOK
            </h2>
            <p className="text-xs text-muted">
              {pjokArchive.length} paket slide PJOK tersimpan — klik Presentasi untuk langsung menayangkan di proyektor.
            </p>
          </div>

          <div className="relative w-full md:w-72 shrink-0">
            <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={archiveQuery}
              onChange={(e) => setArchiveQuery(e.target.value)}
              placeholder="Cari judul slide PJOK..."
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
            <Presentation className="w-8 h-8 text-amber-300 mx-auto" />
            <p className="text-sm font-bold text-white">
              {pjokArchive.length === 0
                ? "Belum ada slide PJOK tersimpan"
                : "Tidak ada slide PJOK yang cocok dengan filter ini"}
            </p>
            <p className="text-xs text-muted max-w-md mx-auto leading-relaxed">
              Isi topik di formulir atas lalu klik <strong>Buat Slide PJOK</strong>, atau pilih tombol <strong>Slide</strong> pada kartu materi di menu Materi PJOK.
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
                      Kelas {pkg.params.kelas} (Fase {pkg.params.fase}) · {pkg.slides.length} slide
                    </div>
                    <h3 className="font-lentera font-bold text-base text-white leading-snug line-clamp-2">
                      {pkg.title}
                    </h3>
                    <p className="text-xs text-muted line-clamp-2">{pkg.params.topik}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-line/60">
                    <button
                      type="button"
                      onClick={() => onPresentPackage(pkg)}
                      className="h-9 px-3.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-obsidian font-bold text-xs inline-flex items-center gap-1.5 transition"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>Presentasi</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onChangeActivePkg(pkg);
                        onSetEditorOpen(true);
                      }}
                      className="h-9 px-3 rounded-xl bg-panel-alt border border-line hover:border-sky-400/60 text-sky-300 font-semibold text-xs inline-flex items-center gap-1.5 transition"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    {confirming ? (
                      <div className="inline-flex items-center gap-1 ml-auto">
                        <button
                          type="button"
                          onClick={() => {
                            onDeletePackage(pkg.id);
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
                        title="Hapus slide"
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
