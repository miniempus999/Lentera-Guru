import React, { useRef } from "react";
import {
  ClipboardList,
  Download,
  Info,
  Loader2,
  MonitorCheck,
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
import { SoalDifficulty, SoalExamType, SoalParams } from "../types";
import { getTotalSoalCount } from "../utils/soal";
import { downloadSoalTemplateCsv, downloadSoalTemplateJson } from "../utils/soalTransfer";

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
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const totalSoal = getTotalSoalCount(params);
  const clampedNum = (raw: string, max: number) => {
    const n = Number.parseInt(raw, 10);
    if (!Number.isFinite(n) || n < 0) return 0;
    return Math.min(max, n);
  };

  return (
    <div className="space-y-6 animate-rise max-w-[1040px]">
      <header className="space-y-1.5">
        <p className="text-xs font-bold tracking-[0.16em] uppercase text-sky-brand">
          Bank Soal SD · Kelas 1–6
        </p>
        <h1 className="font-lentera font-extrabold text-2xl sm:text-3xl tracking-tight text-white">
          Buat Paket <span className="text-sky-brand">Soal &amp; CBT</span>
        </h1>
        <p className="text-sm text-muted max-w-2xl leading-relaxed">
          Satu kali buat langsung menghasilkan <strong className="text-ink">Naskah Soal</strong>,{" "}
          <strong className="text-ink">Kisi-kisi</strong>,{" "}
          <strong className="text-ink">Kunci &amp; Penskoran</strong>, serta langsung siap dibuka
          dalam mode <strong className="text-ink">Simulasi CBT ala TKA</strong>.
        </p>
      </header>

      {/* Clear explainer solving STS / SAS / TKA vs CBT confusion */}
      <section className="bg-panel border border-sky-brand/30 rounded-2xl p-4 sm:p-5 flex items-start gap-3.5">
        <Info className="w-5 h-5 text-sky-brand shrink-0 mt-0.5" />
        <div className="text-xs sm:text-sm text-[#cbd5e1] leading-relaxed space-y-1">
          <p className="font-semibold text-white">
            Cara membedakan Harian, STS, SAS, TKA, dan CBT:
          </p>
          <p className="text-muted text-xs leading-relaxed">
            <strong className="text-ink">Harian, STS, SAS, dan TKA</strong> adalah{" "}
            <em>jenis ujian &amp; cakupan materinya</em>. Sedangkan{" "}
            <strong className="text-sky-brand">CBT</strong> adalah <em>cara mengerjakan soal di layar</em>{" "}
            (ada timer, ragu-ragu, stimulus bacaan, dan nilai otomatis persis seperti CBT TKA/ANBK).
            Jadi, semua jenis soal di bawah ini bisa langsung dicetak <strong>atau</strong> dibuka
            di mode <strong>Simulasi CBT</strong>.
          </p>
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
        <section className="bg-panel border border-line rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <ClipboardList className="w-5 h-5 text-sky-brand shrink-0" />
            <h2 className="font-lentera font-bold text-base sm:text-lg text-white">
              Kelas, Fase, Mata Pelajaran &amp; Materi
            </h2>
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
        <section className="bg-panel border border-line rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h2 className="font-lentera font-bold text-base sm:text-lg text-white">
              Pilih Jenis Asesmen
            </h2>
            <span className="text-xs text-muted">
              Otomatis mengisi rekomendasi jumlah &amp; waktu soal
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {SOAL_EXAM_TYPES.map((item) => {
              const active = params.examType === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectExamType(item.id)}
                  className={`text-left rounded-2xl p-4 border transition-colors ${
                    active
                      ? "bg-sky-brand/12 border-sky-brand text-white"
                      : "bg-panel-alt border-line hover:border-sky-brand/50 text-ink"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`font-lentera font-bold text-sm ${active ? "text-sky-brand" : "text-white"}`}>
                      {item.shortLabel}
                    </span>
                    <span className="text-[11px] font-mono tabular-nums text-muted">
                      {item.defaultDuration} mnt
                    </span>
                  </div>
                  <div className="text-xs font-medium text-ink/90 mt-1">{item.label}</div>
                  <p className="text-[11px] text-muted leading-relaxed mt-1.5">{item.description}</p>
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. Rincian Bentuk Soal, Durasi, Tingkat Kesulitan */}
        <section className="bg-panel border border-line rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-lentera font-bold text-base sm:text-lg text-white">
              Jumlah Soal &amp; Pengaturan Ujian
            </h2>
            <span className="text-xs font-mono tabular-nums font-semibold text-sky-brand">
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

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="text-xs text-muted inline-flex items-center gap-2">
            <MonitorCheck className="w-4 h-4 text-sky-brand shrink-0" />
            <span>Hasil otomatis siap cetak PDF/Word, simpan Drive, dan simulasi CBT TKA.</span>
          </div>

          <button
            type="submit"
            disabled={isGenerating || totalSoal === 0 || totalSoal > 40}
            className="h-12 px-6 rounded-full bg-sky-brand text-[#061826] font-extrabold text-sm inline-flex items-center justify-center gap-2 shadow-[0_5px_0_#0284c7] hover:brightness-105 active:translate-y-0.5 active:shadow-[0_3px_0_#0284c7] disabled:opacity-50 disabled:cursor-not-allowed transition whitespace-nowrap"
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
      <section className="bg-panel border border-line rounded-3xl p-5 sm:p-6 space-y-4">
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
              accept=".csv,.json,text/csv,application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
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
              onClick={downloadSoalTemplateCsv}
              className="h-10 px-4 rounded-full bg-panel-alt border border-line hover:border-sky-brand text-xs font-semibold text-ink inline-flex items-center gap-1.5 transition whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-sky-brand" />
              <span>Template CSV (dgn Kunci)</span>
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
          <span className="font-semibold text-ink">Format Kunci Jawaban di Template CSV:</span>{" "}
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
