import React, { useRef, useState } from "react";
import {
  ChevronDown,
  ClipboardList,
  Download,
  FileCheck2,
  Info,
  Loader2,
  MonitorCheck,
  SlidersHorizontal,
  Sparkles,
  Upload,
} from "lucide-react";
import {
  AI_MODEL_OPTIONS,
  SD_MAPEL_LIST,
  SOAL_DIFFICULTY_LABELS,
  SOAL_EXAM_TYPES,
  sdFaseOf,
} from "../constants";
import { SoalDifficulty, SoalExamType, SoalPackage, SoalParams } from "../types";
import { getTotalSoalCount } from "../utils/soal";
import {
  downloadSoalTemplateJson,
  downloadSoalTemplateXls,
  parseImportedSoalSpreadsheetFile,
} from "../utils/soalTransfer";

interface SoalGeneratorSectionProps {
  params: SoalParams;
  mapelSelect: string;
  mapelLain: string;
  groqReady: boolean;
  isGenerating: boolean;
  onChangeMapelSelect: (value: string) => void;
  onChangeMapelLain: (value: string) => void;
  onChangeParams: (patch: Partial<SoalParams>) => void;
  onSelectExamType: (type: SoalExamType) => void;
  onGenerate: () => void;
  onImportFile: (fileName: string, content: string) => void;
  onImportPackage?: (pkg: SoalPackage, fileName: string) => void;
}

const inputCls =
  "w-full h-11 px-3.5 rounded-xl bg-panel-alt border border-line text-sm text-ink placeholder:text-muted/60 focus:outline-none focus:border-sky-brand focus:ring-2 focus:ring-sky-brand/20 transition";
const labelCls = "text-xs font-semibold text-muted";

export const SoalGeneratorSection: React.FC<SoalGeneratorSectionProps> = ({
  params,
  mapelSelect,
  mapelLain,
  groqReady,
  isGenerating,
  onChangeMapelSelect,
  onChangeMapelLain,
  onChangeParams,
  onSelectExamType,
  onGenerate,
  onImportFile,
  onImportPackage,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [showExamGuide, setShowExamGuide] = useState(false);
  const totalSoal = getTotalSoalCount(params);
  const clampedNum = (raw: string, max: number) => {
    const n = Number.parseInt(raw, 10);
    if (!Number.isFinite(n) || n < 0) return 0;
    return Math.min(max, n);
  };

  return (
    <div className="space-y-6 animate-rise max-w-[1120px] mx-auto">
      {/* Art-Led Editorial Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-sky-400/25 bg-gradient-to-br from-[#0a1d36] via-[#0c182c] to-[#07101f]">
        <img
          src="/src/assets/images/tile_bank_soal_1798425234373.jpg"
          alt="Perangkat evaluasi digital dan naskah ujian di meja kerja"
          className="absolute inset-0 w-full h-full object-cover object-right opacity-55 pointer-events-none select-none"
          onError={(e) => {
            e.currentTarget.style.display = "none";
          }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#07101f] via-[#081529]/92 to-[#07101f]/35 pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#07101f]/80 via-transparent to-transparent pointer-events-none"
        />

        <div className="relative z-10 p-6 sm:p-8 lg:p-9 flex flex-col gap-5">
          <div className="space-y-2.5 max-w-2xl">
            <div className="text-xs font-bold tracking-[0.16em] uppercase text-sky-300">
              Bank Soal SD · Kelas 1–6
            </div>
            <h1 className="font-lentera font-extrabold text-2xl sm:text-4xl tracking-tight text-white leading-[1.12]">
              Buat Paket <span className="text-sky-300">Soal &amp; CBT</span> Siap Cetak
            </h1>
            <p className="text-sm text-slate-200/90 leading-relaxed max-w-xl">
              Susun <strong className="text-white">Naskah Soal</strong>,{" "}
              <strong className="text-white">Kisi-kisi</strong>,{" "}
              <strong className="text-white">Kunci &amp; Penskoran</strong>, sekaligus langsung
              bisa dijalankan dalam <strong className="text-sky-200">Simulasi CBT ala TKA</strong>.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-white/10">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <FileCheck2 className="w-3.5 h-3.5 text-sky-300" />
                Naskah &amp; Kisi-kisi
              </span>
              <span className="text-white/25" aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5">
                <MonitorCheck className="w-3.5 h-3.5 text-emerald-300" />
                Timer &amp; Nilai Otomatis CBT
              </span>
              <span className="text-white/25" aria-hidden="true">·</span>
              <span className="tabular-nums text-sky-200 font-semibold">
                {totalSoal} butir dipilih
              </span>
            </div>

            <button
              type="button"
              onClick={() => setShowExamGuide((v) => !v)}
              className="h-8 px-3.5 rounded-full bg-white/10 hover:bg-white/18 border border-white/15 text-xs font-semibold text-white inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0"
            >
              <Info className="w-3.5 h-3.5 text-sky-300" />
              <span>Bedanya Harian, STS, TKA &amp; CBT</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${showExamGuide ? "rotate-180" : ""}`}
              />
            </button>
          </div>

          {showExamGuide && (
            <div className="rounded-2xl bg-[#07101f]/90 border border-sky-400/25 p-4 text-xs sm:text-sm text-slate-200 leading-relaxed space-y-1">
              <p className="font-semibold text-white">
                Ringkasan singkat jenis ujian vs mode CBT:
              </p>
              <p className="text-slate-300 text-xs leading-relaxed">
                <strong className="text-white">Harian, STS, SAS, dan TKA</strong> adalah{" "}
                <em>jenis ujian &amp; cakupan materinya</em>. Sedangkan{" "}
                <strong className="text-sky-300">CBT</strong> adalah <em>cara mengerjakan soal di layar</em>{" "}
                (timer, tombol ragu-ragu, stimulus bacaan, dan skor otomatis ala ANBK/TKA). Semua paket
                bisa langsung dicetak PDF/Word <strong>atau</strong> dibuka di mode <strong>Simulasi CBT</strong>.
              </p>
            </div>
          )}
        </div>
      </section>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          onGenerate();
        }}
        className="space-y-5"
      >
        {/* 1. Identitas Kelas, Fase, Mapel, Materi */}
        <section className="bg-panel border border-line/90 rounded-3xl p-5 sm:p-6 space-y-4 shadow-[0_12px_32px_rgba(0,0,0,0.18)]">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-line/70">
            <div className="flex items-center gap-3">
              <span className="w-7 h-7 rounded-xl bg-sky-500/15 border border-sky-400/30 text-sky-300 text-xs font-extrabold grid place-items-center tabular-nums">
                01
              </span>
              <h2 className="font-lentera font-bold text-base sm:text-lg text-white">
                Kelas, Fase, Mata Pelajaran &amp; Materi
              </h2>
            </div>
            <ClipboardList className="w-4 h-4 text-sky-300/80 hidden sm:block" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4">
            <div className="flex flex-col gap-1.5 lg:col-span-3">
              <label htmlFor="soal_kelas" className={labelCls}>
                Kelas (SD)
              </label>
              <select
                id="soal_kelas"
                value={params.kelas}
                onChange={(e) => {
                  const k = Number(e.target.value);
                  onChangeParams({ kelas: k, fase: sdFaseOf(k) });
                }}
                className={inputCls}
              >
                {[1, 2, 3, 4, 5, 6].map((k) => (
                  <option key={k} value={k}>
                    Kelas {k} (Fase {sdFaseOf(k)})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5 lg:col-span-2">
              <label htmlFor="soal_fase" className={labelCls}>
                Fase
              </label>
              <input
                id="soal_fase"
                type="text"
                readOnly
                value={`Fase ${params.fase}`}
                className={`${inputCls} font-semibold text-sky-brand cursor-default`}
              />
            </div>

            <div className="flex flex-col gap-1.5 lg:col-span-7">
              <label htmlFor="soal_mapel" className={labelCls}>
                Mata Pelajaran
              </label>
              <select
                id="soal_mapel"
                value={mapelSelect}
                onChange={(e) => onChangeMapelSelect(e.target.value)}
                className={inputCls}
              >
                {SD_MAPEL_LIST.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            {mapelSelect === "Muatan Lokal / Lainnya" && (
              <div className="flex flex-col gap-1.5 sm:col-span-2 lg:col-span-12">
                <label htmlFor="soal_mapel_lain" className={labelCls}>
                  Tulis Nama Mata Pelajaran / Muatan Lokal
                </label>
                <input
                  id="soal_mapel_lain"
                  type="text"
                  required
                  value={mapelLain}
                  onChange={(e) => onChangeMapelLain(e.target.value)}
                  placeholder="Contoh: Bahasa Jawa, Pendidikan Agama Kristen, Baca Tulis Al-Qur'an"
                  className={inputCls}
                />
              </div>
            )}

            <div className="flex flex-col gap-1.5 sm:col-span-2 lg:col-span-12">
              <label htmlFor="soal_materi" className={labelCls}>
                Materi / Lingkup Topik (diisi manual sesuai ajar di kelas)
              </label>
              <input
                id="soal_materi"
                type="text"
                required
                value={params.materi}
                onChange={(e) => onChangeParams({ materi: e.target.value })}
                placeholder="Contoh: Pecahan senilai dan penjumlahan pecahan / Wudu dan tayamum / Permainan bola besar"
                className={inputCls}
              />
            </div>
          </div>
        </section>

        {/* 2. Jenis Asesmen */}
        <section className="bg-panel border border-line/90 rounded-3xl p-5 sm:p-6 space-y-4 shadow-[0_12px_32px_rgba(0,0,0,0.18)]">
          <div className="flex items-center justify-between gap-2 flex-wrap pb-3 border-b border-line/70">
            <div className="flex items-center gap-3">
              <span className="w-7 h-7 rounded-xl bg-sky-500/15 border border-sky-400/30 text-sky-300 text-xs font-extrabold grid place-items-center tabular-nums">
                02
              </span>
              <h2 className="font-lentera font-bold text-base sm:text-lg text-white">
                Pilih Jenis Asesmen
              </h2>
            </div>
            <span className="text-xs text-muted">
              Otomatis mengisi rekomendasi jumlah &amp; waktu soal
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {SOAL_EXAM_TYPES.map((item) => {
              const active = params.examType === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectExamType(item.id)}
                  className={`relative overflow-hidden text-left rounded-2xl p-4 border transition-all duration-150 ${
                    active
                      ? "bg-gradient-to-b from-sky-500/18 to-sky-950/30 border-sky-400/80 text-white shadow-[0_10px_24px_rgba(14,165,233,0.14)]"
                      : "bg-panel-alt/80 border-line hover:border-sky-400/45 hover:bg-panel-alt text-ink"
                  }`}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-transparent via-sky-300 to-transparent"
                    />
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <span className={`font-lentera font-extrabold text-sm ${active ? "text-sky-300" : "text-white"}`}>
                      {item.shortLabel}
                    </span>
                    <span className="text-[11px] font-mono tabular-nums text-muted">
                      {item.defaultDuration} mnt
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-ink/95 mt-1.5">{item.label}</div>
                  <p className="text-[11px] text-muted leading-relaxed mt-1.5">{item.description}</p>
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. Rincian Bentuk Soal, Durasi, Tingkat Kesulitan */}
        <section className="bg-panel border border-line/90 rounded-3xl p-5 sm:p-6 space-y-4 shadow-[0_12px_32px_rgba(0,0,0,0.18)]">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-line/70">
            <div className="flex items-center gap-3">
              <span className="w-7 h-7 rounded-xl bg-sky-500/15 border border-sky-400/30 text-sky-300 text-xs font-extrabold grid place-items-center tabular-nums">
                03
              </span>
              <h2 className="font-lentera font-bold text-base sm:text-lg text-white">
                Jumlah Soal &amp; Pengaturan Ujian
              </h2>
            </div>
            <span className="text-xs font-mono tabular-nums font-bold text-sky-300 inline-flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Total: {totalSoal} soal
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="soal_pg" className={labelCls}>
                PG Tunggal
              </label>
              <input
                id="soal_pg"
                type="number"
                min={0}
                max={25}
                value={params.countPg}
                onChange={(e) => onChangeParams({ countPg: clampedNum(e.target.value, 25) })}
                className={`${inputCls} font-mono tabular-nums`}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="soal_pgk" className={labelCls}>
                PG Kompleks
              </label>
              <input
                id="soal_pgk"
                type="number"
                min={0}
                max={15}
                value={params.countPgKompleks}
                onChange={(e) =>
                  onChangeParams({ countPgKompleks: clampedNum(e.target.value, 15) })
                }
                className={`${inputCls} font-mono tabular-nums`}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="soal_bs" className={labelCls}>
                Benar / Salah
              </label>
              <input
                id="soal_bs"
                type="number"
                min={0}
                max={15}
                value={params.countBenarSalah}
                onChange={(e) =>
                  onChangeParams({ countBenarSalah: clampedNum(e.target.value, 15) })
                }
                className={`${inputCls} font-mono tabular-nums`}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="soal_isian" className={labelCls}>
                Isian Singkat
              </label>
              <input
                id="soal_isian"
                type="number"
                min={0}
                max={15}
                value={params.countIsian}
                onChange={(e) => onChangeParams({ countIsian: clampedNum(e.target.value, 15) })}
                className={`${inputCls} font-mono tabular-nums`}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="soal_uraian" className={labelCls}>
                Uraian
              </label>
              <input
                id="soal_uraian"
                type="number"
                min={0}
                max={10}
                value={params.countUraian}
                onChange={(e) => onChangeParams({ countUraian: clampedNum(e.target.value, 10) })}
                className={`${inputCls} font-mono tabular-nums`}
              />
            </div>
          </div>

          <p className="text-[11px] text-muted">
            Tip: Untuk hasil tercepat dan rapi, disarankan total 5–25 butir soal per paket. Semua
            bentuk soal tetap bisa dikerjakan di mode <strong className="text-ink">Simulasi CBT</strong>.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-line">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="soal_diff" className={labelCls}>
                Tingkat Kesulitan
              </label>
              <select
                id="soal_diff"
                value={params.difficulty}
                onChange={(e) =>
                  onChangeParams({ difficulty: e.target.value as SoalDifficulty })
                }
                className={inputCls}
              >
                {(Object.keys(SOAL_DIFFICULTY_LABELS) as SoalDifficulty[]).map((key) => (
                  <option key={key} value={key}>
                    {SOAL_DIFFICULTY_LABELS[key]}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="soal_dur" className={labelCls}>
                Waktu Ujian (Menit, dipakai di CBT)
              </label>
              <input
                id="soal_dur"
                type="number"
                min={5}
                max={180}
                value={params.durationMinutes}
                onChange={(e) => {
                  const n = Number.parseInt(e.target.value, 10);
                  onChangeParams({
                    durationMinutes: Number.isFinite(n) ? Math.max(5, Math.min(180, n)) : 60,
                  });
                }}
                className={`${inputCls} font-mono tabular-nums`}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="soal_model" className={labelCls}>
                Pilihan Mesin AI
              </label>
              <select
                id="soal_model"
                value={params.aiModel}
                onChange={(e) => onChangeParams({ aiModel: e.target.value })}
                className={inputCls}
              >
                {AI_MODEL_OPTIONS.map((opt) => (
                  <option
                    key={opt.value || "auto"}
                    value={opt.value}
                    disabled={opt.value.startsWith("groq:") && !groqReady}
                  >
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="soal_catatan" className={labelCls}>
              Catatan Tambahan Guru (Opsional)
            </label>
            <textarea
              id="soal_catatan"
              rows={2}
              value={params.catatan}
              onChange={(e) => onChangeParams({ catatan: e.target.value })}
              placeholder="Misal: gunakan konteks kehidupan sehari-hari siswa SD, sertakan stimulus cerita pendek, hindari angka pecahan terlalu besar."
              className="w-full p-3.5 rounded-xl bg-panel-alt border border-line text-sm text-ink placeholder:text-muted/60 focus:outline-none focus:border-sky-brand focus:ring-2 focus:ring-sky-brand/20 transition"
            />
          </div>
        </section>

        <div className="rounded-3xl bg-gradient-to-r from-[#0a1c33] to-panel border border-sky-400/25 p-4 sm:px-6 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-300 inline-flex items-center gap-2">
            <MonitorCheck className="w-4 h-4 text-sky-300 shrink-0" />
            <span>Hasil otomatis siap cetak PDF/Word, simpan Drive, dan simulasi CBT TKA.</span>
          </div>

          <button
            type="submit"
            disabled={isGenerating || totalSoal === 0 || totalSoal > 40}
            className="h-11 px-6 rounded-full bg-sky-brand text-[#061826] font-extrabold text-sm inline-flex items-center justify-center gap-2 shadow-[0_8px_22px_rgba(14,165,233,0.28)] hover:brightness-105 disabled:opacity-50 disabled:cursor-not-allowed transition whitespace-nowrap shrink-0"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Menyusun {totalSoal} Soal...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Buat Paket Soal ({totalSoal} Butir)</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Unified Manual Import Card (same place as Create Soal Package) */}
      <section className="bg-panel border border-line/90 rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-lentera font-bold text-base sm:text-lg text-white">
              Atau Import Soal Manual (Lengkap Kunci Jawaban)
            </h2>
            <p className="text-xs text-muted leading-relaxed max-w-2xl">
              Punya naskah soal sendiri di Excel atau JSON? Unduh template resmi yang sudah
              memuat kolom <strong className="text-ink">Kunci Jawaban</strong>,{" "}
              <strong className="text-ink">Pembahasan</strong>,{" "}
              <strong className="text-ink">Indikator</strong>, dan{" "}
              <strong className="text-ink">Bobot Skor</strong> — langsung jadi naskah cetak dan
              simulasi CBT tanpa memakai kuota AI.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.json,.csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/json,text/csv"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const lower = file.name.toLowerCase();
                if ((lower.endsWith(".xls") || lower.endsWith(".xlsx")) && onImportPackage) {
                  void parseImportedSoalSpreadsheetFile(file, params)
                    .then((pkg) => onImportPackage(pkg, file.name))
                    .catch((err) =>
                      onImportFile(
                        file.name,
                        JSON.stringify({ __error: err instanceof Error ? err.message : "Gagal membaca Excel." })
                      )
                    )
                    .finally(() => {
                      if (fileInputRef.current) fileInputRef.current.value = "";
                    });
                  return;
                }
                const reader = new FileReader();
                reader.onload = () => {
                  onImportFile(file.name, String(reader.result || ""));
                  if (fileInputRef.current) fileInputRef.current.value = "";
                };
                reader.readAsText(file, "utf-8");
              }}
            />
            <button
              type="button"
              onClick={downloadSoalTemplateXls}
              className="h-10 px-4 rounded-full bg-panel-alt border border-line hover:border-emerald-400 text-xs font-semibold text-emerald-300 inline-flex items-center gap-1.5 transition whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Template XLS (dgn Kunci)</span>
            </button>
            <button
              type="button"
              onClick={downloadSoalTemplateJson}
              className="h-10 px-4 rounded-full bg-panel-alt border border-line hover:border-amber-brand text-xs font-semibold text-ink inline-flex items-center gap-1.5 transition whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-amber-brand" />
              <span>Template JSON</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="h-10 px-5 rounded-full bg-sky-brand text-obsidian font-bold text-xs inline-flex items-center gap-1.5 hover:brightness-105 transition whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Import File Soal</span>
            </button>
          </div>
        </div>

        <div className="pt-3 border-t border-line text-xs text-muted leading-relaxed">
          <span className="font-semibold text-ink">Format Kunci Jawaban di Template XLS:</span>{" "}
          PG tunggal tulis huruf (<span className="font-mono text-sky-brand">A</span> /{" "}
          <span className="font-mono text-sky-brand">B</span> /{" "}
          <span className="font-mono text-sky-brand">C</span> /{" "}
          <span className="font-mono text-sky-brand">D</span>) · PG Kompleks pisah koma (
          <span className="font-mono text-sky-brand">A,C</span>) · Benar/Salah tulis{" "}
          <span className="font-mono text-sky-brand">Benar</span> atau{" "}
          <span className="font-mono text-sky-brand">Salah</span> · Isian &amp; Uraian tulis teks
          kunci atau rubrik singkat.
        </div>
      </section>
    </div>
  );
};
