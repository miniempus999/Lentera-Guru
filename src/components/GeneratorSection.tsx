import React from "react";
import {
  AlertTriangle,
  BookOpen,
  CalendarDays,
  Check,
  Cpu,
  ListChecks,
  Loader2,
  Plus,
  ShieldCheck,
  Square,
  Trash2,
  Wand2,
} from "lucide-react";
import {
  AI_MODEL_OPTIONS,
  DOC_DEFINITIONS,
  HARI_OPTIONS,
  KELAS_BY_JENJANG,
  LEARNING_MODELS,
  MAPEL_LIST,
  faseOf,
} from "../constants";
import { DocLength, JadwalRow, Jenjang } from "../types";

interface GeneratorSectionProps {
  jenjang: Jenjang;
  kelas: number;
  mapelSelect: string;
  mapelLain: string;
  elemen: string;
  materi: string;
  subTema: string;
  waktu: string;
  pertemuan: string;
  model: string;
  catatan: string;
  aiModel: string;
  length: DocLength;
  selectedDocs: Set<string>;
  jadwalRows: JadwalRow[];
  isRunning: boolean;
  progressText: string;
  progressPercent: number;
  groqReady: boolean;
  onChangeField: (field: string, value: string | number) => void;
  onToggleDoc: (id: string) => void;
  onSelectAllDocs: (all: boolean) => void;
  onChangeLength: (len: DocLength) => void;
  onAddJadwalRow: () => void;
  onUpdateJadwalRow: (index: number, patch: Partial<JadwalRow>) => void;
  onRemoveJadwalRow: (index: number) => void;
  onGenerate: () => void;
  onStop: () => void;
}

const inputCls =
  "w-full h-11 px-3.5 rounded-xl bg-panel-alt border border-line text-sm text-ink placeholder:text-muted/60 focus:outline-none focus:border-lime-brand focus:ring-2 focus:ring-lime-brand/20 transition";
const labelCls = "text-xs font-semibold text-muted";

export const GeneratorSection: React.FC<GeneratorSectionProps> = ({
  jenjang,
  kelas,
  mapelSelect,
  mapelLain,
  elemen,
  materi,
  subTema,
  waktu,
  pertemuan,
  model,
  catatan,
  aiModel,
  length,
  selectedDocs,
  jadwalRows,
  isRunning,
  progressText,
  progressPercent,
  groqReady,
  onChangeField,
  onToggleDoc,
  onSelectAllDocs,
  onChangeLength,
  onAddJadwalRow,
  onUpdateJadwalRow,
  onRemoveJadwalRow,
  onGenerate,
  onStop,
}) => {
  const fase = faseOf(kelas);
  const effectiveMapel = mapelSelect === "Lainnya" ? mapelLain || "Mata Pelajaran" : mapelSelect;

  const modelGroups = Array.from(new Set(AI_MODEL_OPTIONS.map((o) => o.group)));

  return (
    <div className="space-y-6 animate-rise">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[0.16em] uppercase text-amber-brand">
            Langkah 2
          </p>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight text-white mt-1.5">
            Atur &amp; <span className="text-lime-brand">Generate</span>
          </h1>
        </div>
        <div className="text-sm font-semibold text-sky-brand whitespace-nowrap">
          Fase {fase} · Kelas {kelas} ({jenjang})
        </div>
      </div>

      {/* Mata Pelajaran & Materi */}
      <section className="bg-panel border border-line rounded-2xl p-5 sm:p-6">
        <div className="flex items-center gap-2.5 mb-1">
          <BookOpen className="w-5 h-5 text-lime-brand shrink-0" />
          <h2 className="font-display font-bold text-base sm:text-lg text-white">
            Mata Pelajaran &amp; Materi
          </h2>
        </div>
        <p className="text-sm text-muted mb-5">
          Mendukung seluruh jenjang dan mata pelajaran. Fase ditentukan otomatis berdasarkan kelas.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="g_jenjang" className={labelCls}>
              Jenjang
            </label>
            <select
              id="g_jenjang"
              value={jenjang}
              onChange={(e) => {
                const nextJenjang = e.target.value as Jenjang;
                onChangeField("jenjang", nextJenjang);
                onChangeField("kelas", KELAS_BY_JENJANG[nextJenjang][0]);
              }}
              className={inputCls}
            >
              <option value="SD">SD</option>
              <option value="SMP">SMP</option>
              <option value="SMA">SMA</option>
              <option value="SMK">SMK</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="g_kelas" className={labelCls}>
              Kelas
            </label>
            <select
              id="g_kelas"
              value={kelas}
              onChange={(e) => onChangeField("kelas", Number(e.target.value))}
              className={inputCls}
            >
              {KELAS_BY_JENJANG[jenjang].map((k) => (
                <option key={k} value={k}>
                  Kelas {k}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="g_mapel" className={labelCls}>
              Mata Pelajaran
            </label>
            <select
              id="g_mapel"
              value={mapelSelect}
              onChange={(e) => onChangeField("mapelSelect", e.target.value)}
              className={inputCls}
            >
              {MAPEL_LIST.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          {mapelSelect === "Lainnya" && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="g_mapel_lain" className={labelCls}>
                Nama Mapel Lain
              </label>
              <input
                id="g_mapel_lain"
                value={mapelLain}
                onChange={(e) => onChangeField("mapelLain", e.target.value)}
                placeholder="Tulis nama mata pelajaran"
                className={inputCls}
              />
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label htmlFor="g_elemen" className={labelCls}>
              Elemen / Bab
            </label>
            <input
              id="g_elemen"
              value={elemen}
              onChange={(e) => onChangeField("elemen", e.target.value)}
              placeholder="Contoh: Bilangan / Bab 3"
              className={inputCls}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="g_materi" className={labelCls}>
              Topik / Materi
            </label>
            <input
              id="g_materi"
              value={materi}
              onChange={(e) => onChangeField("materi", e.target.value)}
              placeholder="Contoh: Pecahan senilai"
              className={inputCls}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="g_sub_tema" className={labelCls}>
              Sub Tema <span className="font-normal text-muted/70">(opsional)</span>
            </label>
            <input
              id="g_sub_tema"
              value={subTema}
              onChange={(e) => onChangeField("subTema", e.target.value)}
              placeholder="Contoh: Membandingkan pecahan sederhana"
              className={inputCls}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="g_waktu" className={labelCls}>
              Alokasi Waktu
            </label>
            <input
              id="g_waktu"
              value={waktu}
              onChange={(e) => onChangeField("waktu", e.target.value)}
              placeholder="2 x 35 menit"
              className={inputCls}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="g_pertemuan" className={labelCls}>
              Jumlah Pertemuan
            </label>
            <select
              id="g_pertemuan"
              value={pertemuan}
              onChange={(e) => onChangeField("pertemuan", e.target.value)}
              className={inputCls}
            >
              <option value="1">1 Pertemuan</option>
              <option value="2">2 Pertemuan</option>
              <option value="3">3 Pertemuan</option>
              <option value="4">4 Pertemuan</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5 md:col-span-2">
            <label htmlFor="g_model" className={labelCls}>
              Model / Pendekatan Pembelajaran
            </label>
            <select
              id="g_model"
              value={model}
              onChange={(e) => onChangeField("model", e.target.value)}
              className={inputCls}
            >
              {LEARNING_MODELS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5 md:col-span-2 lg:col-span-3">
            <label htmlFor="g_catatan" className={labelCls}>
              Catatan Tambahan untuk AI (Opsional)
            </label>
            <textarea
              id="g_catatan"
              rows={2}
              value={catatan}
              onChange={(e) => onChangeField("catatan", e.target.value)}
              placeholder="Contoh: sekolah di daerah pesisir, siswa dominan visual, sertakan kearifan lokal Jawa Timur"
              className="w-full px-3.5 py-2.5 rounded-xl bg-panel-alt border border-line text-sm text-ink placeholder:text-muted/60 focus:outline-none focus:border-lime-brand focus:ring-2 focus:ring-lime-brand/20 transition resize-y"
            />
          </div>
        </div>
      </section>

      {/* AI Engine Selector */}
      <section className="bg-panel border border-line rounded-2xl p-5 sm:p-6">
        <div className="flex items-center gap-2.5 mb-1">
          <Cpu className="w-5 h-5 text-lime-brand shrink-0" />
          <h2 className="font-display font-bold text-base sm:text-lg text-white">
            Mesin AI Terpadu
          </h2>
        </div>
        <p className="text-sm text-muted mb-4">
          Server otomatis berpindah ke mesin cadangan apabila salah satu sedang sibuk.
          {!groqReady && " (Saat ini mesin utama Gemini aktif di server.)"}
        </p>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="g_ai_model" className={labelCls}>
            Prioritas Model AI
          </label>
          <select
            id="g_ai_model"
            value={aiModel}
            onChange={(e) => onChangeField("aiModel", e.target.value)}
            className={inputCls}
          >
            {modelGroups.map((group) => (
              <optgroup key={group} label={group}>
                {AI_MODEL_OPTIONS.filter((o) => o.group === group).map((opt) => (
                  <option
                    key={opt.value || "auto"}
                    value={opt.value}
                    disabled={opt.value.startsWith("groq:") && !groqReady}
                  >
                    {opt.label}
                    {opt.value.startsWith("groq:") && !groqReady ? " (belum aktif)" : ""}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>

        {/* AI Model Hint Box */}
        {!aiModel ? (
          <div className="mt-3 px-3.5 py-2.5 rounded-xl bg-panel-alt border border-line text-xs text-muted flex items-start gap-2.5 leading-relaxed">
            <ShieldCheck className="w-4 h-4 text-lime-brand shrink-0 mt-0.5" />
            <span>
              <strong className="text-ink">Mode Otomatis Anti-Limit Aktif:</strong> Server menjalankan
              estafet otomatis lintas 8 versi Gemini{groqReady ? " + 2 mesin Groq Cloud" : ""} agar
              bebas antrean dan limit saat dipakai banyak guru.
            </span>
          </div>
        ) : aiModel.includes("pro") ? (
          <div className="mt-3 px-3.5 py-2.5 rounded-xl bg-amber-brand/10 border border-amber-brand/45 text-xs text-[#ffd0a6] flex items-start gap-2.5 leading-relaxed">
            <AlertTriangle className="w-4 h-4 text-amber-brand shrink-0 mt-0.5" />
            <span>
              <strong className="text-white">Mode Uji Coba Pro:</strong> Kuota tier gratis Gemini
              Pro sangat terbatas. Jika limit Pro tercapai, server otomatis melanjutkan sisa
              dokumen ke model Flash &amp; cadangan lain.
            </span>
          </div>
        ) : (
          <div className="mt-3 px-3.5 py-2.5 rounded-xl bg-panel-alt border border-sky-brand/35 text-xs text-muted flex items-start gap-2.5 leading-relaxed">
            <Cpu className="w-4 h-4 text-sky-brand shrink-0 mt-0.5" />
            <span>
              Prioritas pilihan:{" "}
              <strong className="text-sky-brand">
                {aiModel.replace(/^(gemini|groq):/, "").toUpperCase()}
              </strong>{" "}
              (tetap dilindungi estafet cadangan otomatis apabila limit tercapai).
            </span>
          </div>
        )}
      </section>

      {/* 14 Documents Picker */}
      <section className="bg-panel border border-line rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-1">
          <div className="flex items-center gap-2.5">
            <ListChecks className="w-5 h-5 text-lime-brand shrink-0" />
            <h2 className="font-display font-bold text-base sm:text-lg text-white">
              Dokumen yang Dibuat (14 Perangkat Lengkap)
            </h2>
          </div>
          <span className="text-xs font-mono tabular-nums text-muted">
            {selectedDocs.size} / {DOC_DEFINITIONS.length} dipilih
          </span>
        </div>
        <p className="text-sm text-muted mb-5">
          Pilih perangkat ajar yang dibutuhkan. <strong className="text-ink">Jadwal Pelajaran</strong>{" "}
          otomatis disusun instan dari tabel di bawah tanpa memakai kuota AI.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {DOC_DEFINITIONS.map((doc) => {
            const active = selectedDocs.has(doc.id);
            return (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => onToggleDoc(doc.id)}
                  className={`min-h-11 px-3.5 py-2 rounded-xl border text-left text-[13px] font-semibold flex items-center gap-2.5 transition ${
                    active
                      ? "bg-lime-brand/15 border-lime-brand text-white"
                      : `bg-panel-alt border-line text-muted hover:text-ink hover:border-line/80 ${
                          doc.nonAi ? "border-dashed" : ""
                        }`
                  }`}
                >
                  <span
                    className={`w-4.5 h-4.5 rounded-md border grid place-items-center shrink-0 transition ${
                      active
                        ? "bg-lime-brand border-lime-brand text-obsidian"
                        : "border-muted/50 bg-transparent"
                    }`}
                  >
                    {active && <Check className="w-3 h-3 stroke-[3]" />}
                  </span>
                  <span className="leading-snug flex-1">{doc.name}</span>
                  {doc.nonAi && (
                    <span className="ml-auto text-[11px] font-medium text-sky-brand shrink-0">
                      Instan
                    </span>
                  )}
                </button>
            );
          })}
        </div>

        {/* Jadwal Pelajaran Quick Builder */}
        {selectedDocs.has("jadwal") && (
          <div className="mt-5 pt-5 border-t border-line">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-2 text-sm font-bold text-sky-brand">
                <CalendarDays className="w-4 h-4 shrink-0" />
                Isian Cepat Jadwal Pelajaran
              </div>
              <button
                type="button"
                onClick={onAddJadwalRow}
                className="h-9 px-3.5 rounded-lg bg-panel-alt border border-line hover:border-sky-brand text-xs font-semibold text-ink inline-flex items-center gap-1.5 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah Baris
              </button>
            </div>

            <div className="space-y-2.5">
              {jadwalRows.map((row, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 sm:grid-cols-[120px_145px_100px_1fr_40px] gap-2 items-center"
                >
                  <select
                    value={row.hari}
                    onChange={(e) => onUpdateJadwalRow(idx, { hari: e.target.value })}
                    aria-label="Hari"
                    className="h-10 px-2.5 rounded-lg bg-panel-alt border border-line text-xs text-ink focus:outline-none focus:border-lime-brand"
                  >
                    {HARI_OPTIONS.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                  <input
                    value={row.jam}
                    onChange={(e) => onUpdateJadwalRow(idx, { jam: e.target.value })}
                    placeholder="07.30 - 08.40"
                    aria-label="Jam"
                    className="h-10 px-2.5 rounded-lg bg-panel-alt border border-line text-xs text-ink font-mono focus:outline-none focus:border-lime-brand"
                  />
                  <input
                    value={row.kelas}
                    onChange={(e) => onUpdateJadwalRow(idx, { kelas: e.target.value })}
                    placeholder="IV-A"
                    aria-label="Kelas"
                    className="h-10 px-2.5 rounded-lg bg-panel-alt border border-line text-xs text-ink focus:outline-none focus:border-lime-brand"
                  />
                  <input
                    value={row.mapel}
                    onChange={(e) => onUpdateJadwalRow(idx, { mapel: e.target.value })}
                    placeholder={effectiveMapel}
                    aria-label="Mata pelajaran"
                    className="h-10 px-2.5 rounded-lg bg-panel-alt border border-line text-xs text-ink focus:outline-none focus:border-lime-brand"
                  />
                  <button
                    type="button"
                    onClick={() => onRemoveJadwalRow(idx)}
                    aria-label="Hapus baris jadwal"
                    className="h-10 w-10 rounded-lg bg-panel-alt border border-line hover:border-danger hover:text-danger text-muted grid place-items-center transition justify-self-end sm:justify-self-auto"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Length & Quick Selection */}
        <div className="mt-5 pt-5 border-t border-line flex flex-wrap items-center gap-3">
          <span className="text-xs font-semibold text-muted">Panjang isi:</span>
          <div className="inline-flex p-1 rounded-xl bg-panel-alt border border-line">
            {(["singkat", "sedang", "lengkap"] as DocLength[]).map((len) => (
              <button
                key={len}
                type="button"
                onClick={() => onChangeLength(len)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize transition whitespace-nowrap ${
                  length === len
                    ? "bg-amber-brand text-[#160a02]"
                    : "text-muted hover:text-ink"
                }`}
              >
                {len}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 sm:ml-auto">
            <button
              type="button"
              onClick={() => onSelectAllDocs(true)}
              className="h-9 px-3.5 rounded-lg bg-panel-alt border border-line hover:border-lime-brand text-xs font-semibold text-ink transition whitespace-nowrap"
            >
              Pilih Semua
            </button>
            <button
              type="button"
              onClick={() => onSelectAllDocs(false)}
              className="h-9 px-3.5 rounded-lg bg-panel-alt border border-line hover:border-danger hover:text-danger text-xs font-semibold text-muted transition whitespace-nowrap"
            >
              Kosongkan
            </button>
          </div>
        </div>
      </section>

      {/* Sticky Generation Bar */}
      <div className="sticky bottom-4 z-10 bg-panel/95 backdrop-blur-md border border-line rounded-2xl p-4 sm:px-5 flex flex-wrap items-center justify-between gap-4 shadow-[0_18px_40px_rgba(0,0,0,0.5)]">
        <div className="min-w-0 flex-1">
          <p className="text-sm text-ink font-medium truncate">{progressText}</p>
          <div className="h-1.5 w-full max-w-[280px] rounded-full bg-panel-alt overflow-hidden mt-2">
            <div
              className="h-full bg-gradient-to-r from-lime-brand to-amber-brand transition-all duration-300"
              style={{ width: `${Math.max(0, Math.min(100, progressPercent))}%` }}
            />
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={!isRunning}
            onClick={onStop}
            className="h-11 px-4 rounded-full bg-panel-alt border border-line hover:border-danger text-sm font-semibold text-ink inline-flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed transition whitespace-nowrap"
          >
            <Square className="w-3.5 h-3.5 fill-current" />
            Hentikan
          </button>
          <button
            type="button"
            disabled={isRunning}
            onClick={onGenerate}
            className="h-11 px-5 rounded-full bg-lime-brand text-obsidian font-bold text-sm inline-flex items-center gap-2 shadow-[0_5px_0_#6d9a12] hover:brightness-105 active:translate-y-0.5 active:shadow-[0_3px_0_#6d9a12] disabled:opacity-50 disabled:cursor-not-allowed transition whitespace-nowrap"
          >
            {isRunning ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Sedang Menulis...
              </>
            ) : (
              <>
                <Wand2 className="w-4 h-4" />
                Generate dengan AI
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
