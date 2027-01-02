import React, { useMemo, useState } from "react";
import {
  Download,
  FileText,
  MonitorPlay,
  Search,
  Trash2,
  Wand2,
} from "lucide-react";
import { SoalPackage } from "../types";
import { getExamMeta } from "../utils/soal";
import { exportSoalToFormat, exportSoalToJson } from "../utils/soalTransfer";

interface SoalArchiveSectionProps {
  items: SoalPackage[];
  onOpenResults: (pkg: SoalPackage) => void;
  onLaunchCbt: (pkg: SoalPackage) => void;
  onDelete: (id: number) => void;
  onGoToGenerator: () => void;
}

export const SoalArchiveSection: React.FC<SoalArchiveSectionProps> = ({
  items,
  onOpenResults,
  onLaunchCbt,
  onDelete,
  onGoToGenerator,
}) => {
  const [search, setSearch] = useState("");
  const [confirmId, setConfirmId] = useState<number | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (pkg) =>
        pkg.title.toLowerCase().includes(q) ||
        pkg.params.mapel.toLowerCase().includes(q) ||
        pkg.params.materi.toLowerCase().includes(q) ||
        getExamMeta(pkg.params.examType).label.toLowerCase().includes(q)
    );
  }, [items, search]);

  return (
    <div className="space-y-6 animate-rise max-w-[1040px]">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[0.16em] uppercase text-sky-brand">
            Bank Soal SD
          </p>
          <h1 className="font-lentera font-extrabold text-2xl sm:text-3xl text-white mt-1">
            Arsip Paket Soal
          </h1>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari mapel, materi, atau jenis ujian..."
            className="w-full h-10 pl-10 pr-4 rounded-full bg-panel border border-line text-xs text-ink placeholder:text-muted/60 focus:outline-none focus:border-sky-brand transition"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-panel border border-line rounded-3xl p-10 text-center space-y-4">
          <FileText className="w-10 h-10 text-muted mx-auto" />
          <p className="text-sm text-muted">
            {search.trim()
              ? "Tidak ada paket soal yang cocok dengan pencarian Anda."
              : "Belum ada paket soal tersimpan di arsip. Buat paket soal pertama Anda lalu klik Simpan Arsip."}
          </p>
          {!search.trim() && (
            <button
              type="button"
              onClick={onGoToGenerator}
              className="h-10 px-5 rounded-full bg-sky-brand text-[#061826] font-bold text-xs inline-flex items-center gap-2 hover:brightness-105 transition"
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>Buat Paket Soal</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5">
          {filtered.map((pkg) => {
            const examMeta = getExamMeta(pkg.params.examType);
            const isConfirming = confirmId === pkg.id;
            return (
              <div
                key={pkg.id}
                className="bg-panel border border-line rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                    <span className="text-sky-brand font-semibold">{examMeta.shortLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>Kelas {pkg.params.kelas} (Fase {pkg.params.fase})</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{pkg.questions.length} soal</span>
                    <span aria-hidden="true">·</span>
                    <span>{pkg.createdAt}</span>
                  </div>
                  <h2 className="font-lentera font-bold text-base text-white truncate">
                    {pkg.params.mapel} — {pkg.params.materi}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenResults(pkg)}
                    className="h-9 px-3.5 rounded-full bg-panel-alt border border-line hover:border-sky-brand text-xs font-semibold text-ink inline-flex items-center gap-1.5 transition whitespace-nowrap"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Buka / Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => exportSoalToFormat(pkg, "xls")}
                    title="Ekspor soal + kunci ke Excel (.xls)"
                    className="h-9 px-3 rounded-full bg-panel-alt border border-line hover:border-emerald-400 text-xs font-semibold text-emerald-300 inline-flex items-center gap-1 transition whitespace-nowrap cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>XLS</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => exportSoalToFormat(pkg, "pdf")}
                    title="Ekspor soal + kunci ke PDF siap cetak"
                    className="h-9 px-3 rounded-full bg-panel-alt border border-line hover:border-rose-400 text-xs font-semibold text-rose-300 inline-flex items-center gap-1 transition whitespace-nowrap cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => exportSoalToFormat(pkg, "word")}
                    title="Ekspor soal + kunci ke Microsoft Word (.doc)"
                    className="h-9 px-3 rounded-full bg-panel-alt border border-line hover:border-sky-brand text-xs font-semibold text-sky-brand inline-flex items-center gap-1 transition whitespace-nowrap cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Word</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => exportSoalToJson(pkg)}
                    title="Ekspor ke JSON"
                    className="h-9 px-3 rounded-full bg-panel-alt border border-line hover:border-amber-brand text-xs font-semibold text-ink inline-flex items-center gap-1 transition whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5 text-amber-brand" />
                    <span>JSON</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onLaunchCbt(pkg)}
                    className="h-9 px-3.5 rounded-full bg-amber-brand text-obsidian font-bold text-xs inline-flex items-center gap-1.5 hover:brightness-105 transition whitespace-nowrap"
                  >
                    <MonitorPlay className="w-3.5 h-3.5" />
                    <span>Simulasi CBT</span>
                  </button>

                  {isConfirming ? (
                    <div className="inline-flex items-center gap-1.5 bg-danger/10 border border-danger/35 rounded-lg px-2 py-1">
                      <span className="text-xs text-[#ffb4b4]">Hapus?</span>
                      <button
                        type="button"
                        onClick={() => {
                          onDelete(pkg.id);
                          setConfirmId(null);
                        }}
                        className="h-7 px-2.5 rounded bg-danger text-white text-xs font-bold"
                      >
                        Ya
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmId(null)}
                        className="h-7 px-2 rounded bg-panel-alt border border-line text-xs text-muted"
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      aria-label={`Hapus paket soal ${pkg.title}`}
                      onClick={() => setConfirmId(pkg.id)}
                      className="h-9 w-9 rounded-full bg-panel-alt border border-line hover:border-danger hover:text-danger text-muted grid place-items-center transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
