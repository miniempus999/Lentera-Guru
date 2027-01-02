import * as XLSX from "xlsx";
import { sdFaseOf } from "../constants";
import {
  SoalAttemptRecord,
  SoalPackage,
  SoalParams,
  SoalQuestion,
  SoalQuestionType,
} from "../types";
import { sanitizeFileName } from "./sanitize";
import { getExamMeta, stripOptionPrefix } from "./soal";
import { exportTable, TableExportFormat } from "./tableExport";

const OPTION_LETTERS = ["A", "B", "C", "D", "E"];

/** Neutralize spreadsheet formula injection (=, +, -, @, tab, CR) on CSV export. */
function csvCell(value: unknown): string {
  let text = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }
  const escaped = text.replace(/"/g, '""');
  return `"${escaped}"`;
}

function downloadBlob(content: string, fileName: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Minimal RFC-4180 CSV parser supporting quoted fields, embedded commas, and newlines. */
function parseCsvRows(raw: string): string[][] {
  const text = raw.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n") {
      row.push(cell);
      if (row.some((c) => c.trim().length > 0)) {
        rows.push(row);
      }
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }

  row.push(cell);
  if (row.some((c) => c.trim().length > 0)) {
    rows.push(row);
  }
  return rows;
}

function normalizeQuestionType(raw: string): SoalQuestionType {
  const s = raw.trim().toLowerCase().replace(/[\s-]+/g, "_");
  if (s === "pg_kompleks" || s === "pilihan_ganda_kompleks" || s === "pgk") return "pg_kompleks";
  if (s === "benar_salah" || s === "bs") return "benar_salah";
  if (s === "isian" || s === "isian_singkat") return "isian";
  if (s === "uraian" || s === "essay") return "uraian";
  return "pg";
}

function normalizeLevel(raw: string): SoalQuestion["level"] {
  const s = raw.trim().toUpperCase();
  if (s === "C1" || s === "C2" || s === "C3" || s === "C4" || s === "C5" || s === "C6") return s;
  return "C2";
}

function letterToIndex(ch: string): number {
  const idx = OPTION_LETTERS.indexOf(ch.trim().toUpperCase());
  return idx >= 0 ? idx : -1;
}

function buildSoalExportOptions(pkg: SoalPackage) {
  const examLabel = getExamMeta(pkg.params.examType).shortLabel;
  const rows = pkg.questions.map((q) => {
    let keyText = "";
    if (q.type === "pg" && typeof q.answer === "number") {
      keyText = OPTION_LETTERS[q.answer] || "A";
    } else if (q.type === "pg_kompleks" && Array.isArray(q.answer)) {
      keyText = q.answer.map((i) => OPTION_LETTERS[i] || "A").join(", ");
    } else {
      keyText = String(q.answer ?? "");
    }

    return [
      q.no,
      q.type.toUpperCase(),
      q.level,
      q.indicator,
      q.stimulus || "",
      q.question,
      q.options?.[0] || "",
      q.options?.[1] || "",
      q.options?.[2] || "",
      q.options?.[3] || "",
      keyText,
      q.explanation,
      q.points,
    ];
  });

  return {
    fileName: `Soal_${examLabel}_${pkg.params.mapel}_Kelas_${pkg.params.kelas}`,
    title: `Paket Soal ${examLabel} — ${pkg.params.mapel} (Kelas ${pkg.params.kelas})`,
    subtitle: `Materi: ${pkg.params.materi} · Fase ${pkg.params.fase} · ${pkg.questions.length} butir soal · Dibuat ${pkg.createdAt}`,
    sheetName: "Bank Soal",
    orientation: "landscape" as const,
    summaryItems: [
      { label: "Jenis Ujian", value: examLabel },
      { label: "Kelas / Fase", value: `Kelas ${pkg.params.kelas} (${pkg.params.fase})` },
      { label: "Total Soal", value: `${pkg.questions.length} butir` },
    ],
    headers: [
      "No",
      "Tipe",
      "Level",
      "Indikator",
      "Stimulus",
      "Pertanyaan",
      "Opsi A",
      "Opsi B",
      "Opsi C",
      "Opsi D",
      "Kunci",
      "Pembahasan",
      "Bobot",
    ],
    colWidths: [5, 11, 7, 26, 22, 34, 16, 16, 16, 16, 12, 28, 7],
    colAlign: [
      "center",
      "center",
      "center",
      "left",
      "left",
      "left",
      "left",
      "left",
      "left",
      "left",
      "center",
      "left",
      "center",
    ] as Array<"left" | "center" | "right">,
    rows,
  };
}

export function exportSoalToFormat(pkg: SoalPackage, format: TableExportFormat): void {
  exportTable(format, buildSoalExportOptions(pkg));
}

export function downloadSoalTemplateXls(): void {
  const headers = [
    "No",
    "Tipe (pg / pg_kompleks / benar_salah / isian / uraian)",
    "Level (C1-C6)",
    "Indikator Kisi-Kisi",
    "Stimulus / Bacaan (Opsional)",
    "Pertanyaan",
    "Opsi A",
    "Opsi B",
    "Opsi C",
    "Opsi D",
    "Kunci Jawaban (PG: A-D | PGK: A,C | BS: Benar/Salah | Isian/Uraian: teks kunci)",
    "Pembahasan Kunci Jawaban",
    "Bobot Skor",
  ];
  const samples = [
    [
      1,
      "pg",
      "C2",
      "Siswa dapat menentukan hasil penjumlahan pecahan senilai.",
      "",
      "Hasil dari 1/2 + 1/4 adalah ...",
      "2/6",
      "3/4",
      "1/6",
      "3/6",
      "B",
      "Samakan penyebut menjadi 4: 2/4 + 1/4 = 3/4.",
      2,
    ],
    [
      2,
      "pg_kompleks",
      "C3",
      "Siswa memilih dua bilangan yang merupakan kelipatan 3.",
      "",
      "Manakah bilangan berikut yang habis dibagi 3? (pilih lebih dari satu)",
      "6",
      "8",
      "12",
      "14",
      "A,C",
      "6 dan 12 habis dibagi 3 tanpa sisa.",
      3,
    ],
    [
      3,
      "benar_salah",
      "C2",
      "Siswa menilai kebenaran sifat bangun datar.",
      "Persegi memiliki empat sisi yang sama panjang.",
      "Semua sudut pada persegi berbentuk siku-siku (90 derajat).",
      "",
      "",
      "",
      "",
      "Benar",
      "Keempat sudut persegi adalah sudut siku-siku.",
      2,
    ],
    [
      4,
      "isian",
      "C2",
      "Siswa menuliskan hasil perkalian dasar.",
      "",
      "Hasil dari 7 × 8 adalah ...",
      "",
      "",
      "",
      "",
      "56",
      "7 × 8 = 56.",
      2,
    ],
    [
      5,
      "uraian",
      "C4",
      "Siswa menjelaskan langkah penyelesaian masalah kontekstual.",
      "Siti membeli 3 kotak pensil. Setiap kotak berisi 12 pensil.",
      "Berapa jumlah seluruh pensil Siti? Tuliskan langkah pengerjaannya!",
      "",
      "",
      "",
      "",
      "3 × 12 = 36 pensil.",
      "Kalikan banyak kotak dengan isi tiap kotak (3 × 12 = 36).",
      5,
    ],
  ];

  exportTable("xls", {
    fileName: "Template_Import_Soal_dan_Kunci_Lentera_Guru",
    title: "Template Import Soal & Kunci Jawaban — Lentera Guru",
    subtitle: "Isi baris di bawah header tanpa menghapus kolom, lalu unggah kembali lewat tombol Import File Soal.",
    sheetName: "Template Soal",
    headers,
    colWidths: [5, 16, 9, 28, 24, 36, 14, 14, 14, 14, 22, 32, 10],
    rows: samples,
  });
}

export function downloadSoalTemplateJson(): void {
  const sample = {
    format: "lentera-guru-soal-v1",
    title: "STS Matematika Kelas 4 — Pecahan & Kelipatan",
    params: {
      kelas: 4,
      fase: "B",
      mapel: "Matematika",
      materi: "Pecahan & Kelipatan",
      examType: "sts",
      difficulty: "campuran",
      durationMinutes: 60,
      countPg: 1,
      countPgKompleks: 1,
      countBenarSalah: 1,
      countIsian: 1,
      countUraian: 1,
      catatan: "",
      aiModel: "",
    },
    questions: [
      {
        no: 1,
        type: "pg",
        level: "C2",
        indicator: "Siswa menentukan hasil penjumlahan pecahan senilai.",
        stimulus: "",
        question: "Hasil dari 1/2 + 1/4 adalah ...",
        options: ["2/6", "3/4", "1/6", "3/6"],
        answer: 1,
        explanation: "Samakan penyebut menjadi 4: 2/4 + 1/4 = 3/4 (opsi B).",
        points: 2,
      },
      {
        no: 2,
        type: "pg_kompleks",
        level: "C3",
        indicator: "Siswa memilih bilangan kelipatan 3.",
        stimulus: "",
        question: "Manakah bilangan berikut yang habis dibagi 3? (pilih lebih dari satu)",
        options: ["6", "8", "12", "14"],
        answer: [0, 2],
        explanation: "6 dan 12 habis dibagi 3 tanpa sisa (opsi A dan C).",
        points: 3,
      },
      {
        no: 3,
        type: "benar_salah",
        level: "C2",
        indicator: "Siswa menilai sifat bangun datar persegi.",
        stimulus: "Persegi memiliki empat sisi yang sama panjang.",
        question: "Semua sudut pada persegi berbentuk siku-siku (90 derajat).",
        answer: "Benar",
        explanation: "Keempat sudut persegi adalah sudut siku-siku.",
        points: 2,
      },
      {
        no: 4,
        type: "isian",
        level: "C2",
        indicator: "Siswa menghitung perkalian dasar.",
        stimulus: "",
        question: "Hasil dari 7 × 8 adalah ...",
        answer: "56",
        explanation: "7 × 8 = 56.",
        points: 2,
      },
      {
        no: 5,
        type: "uraian",
        level: "C4",
        indicator: "Siswa menyelesaikan soal cerita perkalian.",
        stimulus: "Siti membeli 3 kotak pensil. Setiap kotak berisi 12 pensil.",
        question: "Berapa jumlah seluruh pensil Siti? Tuliskan langkah pengerjaannya!",
        answer: "3 × 12 = 36 pensil.",
        explanation: "Kalikan banyak kotak dengan isi tiap kotak (3 × 12 = 36).",
        points: 5,
      },
    ],
  };

  downloadBlob(
    JSON.stringify(sample, null, 2),
    "Template_Import_Soal_dan_Kunci_Lentera_Guru.json",
    "application/json;charset=utf-8"
  );
}

export function exportSoalToJson(pkg: SoalPackage): void {
  const payload = {
    format: "lentera-guru-soal-v1",
    exportedAt: new Date().toISOString(),
    title: pkg.title,
    params: pkg.params,
    questions: pkg.questions,
  };
  const fileName = `${sanitizeFileName(
    `Paket_${getExamMeta(pkg.params.examType).shortLabel}_${pkg.params.mapel}_Kelas_${pkg.params.kelas}`
  )}.json`;
  downloadBlob(JSON.stringify(payload, null, 2), fileName, "application/json;charset=utf-8");
}

function buildQuestionFromRow(row: string[], fallbackNo: number): SoalQuestion | null {
  const type = normalizeQuestionType(row[1] || "pg");
  const level = normalizeLevel(row[2] || "C2");
  const indicator = String(row[3] || "").trim() || "Sesuai materi pembelajaran.";
  const stimulus = String(row[4] || "").trim();
  const question = String(row[5] || "").trim();
  if (!question) return null;

  const opts = [row[6], row[7], row[8], row[9]]
    .map((x) => stripOptionPrefix(String(x || "").trim()))
    .filter((x) => x.length > 0);
  const rawKey = String(row[10] || "").trim();
  const explanation = String(row[11] || "").trim() || "Sesuai kunci jawaban.";
  const parsedPts = Number.parseInt(String(row[12] || ""), 10);
  const points = Number.isFinite(parsedPts)
    ? Math.max(1, Math.min(20, parsedPts))
    : type === "uraian"
      ? 5
      : 2;

  if (type === "pg") {
    const safeOpts =
      opts.length >= 2 ? opts : ["Pilihan A", "Pilihan B", "Pilihan C", "Pilihan D"];
    let ans = letterToIndex(rawKey);
    if (ans < 0 || ans >= safeOpts.length) {
      const asNum = Number.parseInt(rawKey, 10);
      ans = Number.isInteger(asNum) && asNum >= 0 && asNum < safeOpts.length ? asNum : 0;
    }
    return {
      no: fallbackNo,
      type,
      level,
      indicator,
      stimulus: stimulus || undefined,
      question,
      options: safeOpts,
      answer: ans,
      explanation,
      points,
    };
  }

  if (type === "pg_kompleks") {
    const safeOpts =
      opts.length >= 2 ? opts : ["Pilihan A", "Pilihan B", "Pilihan C", "Pilihan D"];
    const tokens = rawKey
      .split(/[,;\s]+/)
      .map((t) => {
        const idx = letterToIndex(t);
        if (idx >= 0 && idx < safeOpts.length) return idx;
        const asNum = Number.parseInt(t, 10);
        return Number.isInteger(asNum) && asNum >= 0 && asNum < safeOpts.length ? asNum : -1;
      })
      .filter((n) => n >= 0);
    const uniqueSorted = Array.from(new Set(tokens)).sort((a, b) => a - b);
    return {
      no: fallbackNo,
      type,
      level,
      indicator,
      stimulus: stimulus || undefined,
      question,
      options: safeOpts,
      answer: uniqueSorted.length > 0 ? uniqueSorted : [0],
      explanation,
      points,
    };
  }

  if (type === "benar_salah") {
    const ans = /^s/i.test(rawKey) || rawKey === "0" || /^f/i.test(rawKey) ? "Salah" : "Benar";
    return {
      no: fallbackNo,
      type,
      level,
      indicator,
      stimulus: stimulus || undefined,
      question,
      answer: ans,
      explanation,
      points,
    };
  }

  return {
    no: fallbackNo,
    type,
    level,
    indicator,
    stimulus: stimulus || undefined,
    question,
    answer: rawKey || "-",
    explanation,
    points,
  };
}

function recountParams(questions: SoalQuestion[], base: SoalParams): SoalParams {
  return {
    ...base,
    fase: sdFaseOf(base.kelas),
    countPg: questions.filter((q) => q.type === "pg").length,
    countPgKompleks: questions.filter((q) => q.type === "pg_kompleks").length,
    countBenarSalah: questions.filter((q) => q.type === "benar_salah").length,
    countIsian: questions.filter((q) => q.type === "isian").length,
    countUraian: questions.filter((q) => q.type === "uraian").length,
  };
}

export function parseImportedSoalFile(
  fileName: string,
  content: string,
  fallbackParams: SoalParams
): SoalPackage {
  const lower = fileName.toLowerCase();

  if (lower.endsWith(".json")) {
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(content) as Record<string, unknown>;
    } catch {
      throw new Error("File JSON tidak valid atau rusak.");
    }
    const rawQuestions = Array.isArray(parsed.questions) ? parsed.questions : [];
    if (rawQuestions.length === 0) {
      throw new Error("File JSON tidak berisi daftar soal (questions).");
    }
    if (rawQuestions.length > 60) {
      throw new Error("Maksimal 60 butir soal per file import.");
    }

    const questions: SoalQuestion[] = [];
    rawQuestions.forEach((item, idx) => {
      if (!item || typeof item !== "object") return;
      const q = item as Record<string, unknown>;
      const type = normalizeQuestionType(String(q.type || "pg"));
      const questionText = String(q.question || "").trim();
      if (!questionText) return;
      const options = Array.isArray(q.options)
        ? q.options.map((o) => stripOptionPrefix(String(o || "").trim())).filter(Boolean).slice(0, 5)
        : undefined;
      const rowAns = Array.isArray(q.answer)
        ? q.answer.join(",")
        : typeof q.answer === "number"
          ? OPTION_LETTERS[q.answer] || String(q.answer)
          : String(q.answer ?? "");
      const rebuilt = buildQuestionFromRow(
        [
          String(idx + 1),
          type,
          String(q.level || "C2"),
          String(q.indicator || ""),
          String(q.stimulus || ""),
          questionText,
          options?.[0] || "",
          options?.[1] || "",
          options?.[2] || "",
          options?.[3] || "",
          rowAns,
          String(q.explanation || ""),
          String(q.points ?? ""),
        ],
        questions.length + 1
      );
      if (rebuilt) questions.push(rebuilt);
    });

    if (questions.length === 0) {
      throw new Error("Tidak ada butir soal valid di dalam file JSON.");
    }

    const rawP = (parsed.params || {}) as Partial<SoalParams>;
    const kelas =
      Number.isInteger(rawP.kelas) && (rawP.kelas as number) >= 1 && (rawP.kelas as number) <= 6
        ? (rawP.kelas as number)
        : fallbackParams.kelas;
    const examType =
      rawP.examType === "harian" ||
      rawP.examType === "sts" ||
      rawP.examType === "sas" ||
      rawP.examType === "tka"
        ? rawP.examType
        : fallbackParams.examType;

    const mergedParams = recountParams(questions, {
      ...fallbackParams,
      kelas,
      examType,
      mapel: String(rawP.mapel || fallbackParams.mapel || "Matematika").trim().slice(0, 100),
      materi: String(rawP.materi || fallbackParams.materi || "Soal Import Manual").trim().slice(0, 160),
      durationMinutes:
        Number.isFinite(Number(rawP.durationMinutes)) && Number(rawP.durationMinutes) >= 10
          ? Math.min(180, Math.round(Number(rawP.durationMinutes)))
          : fallbackParams.durationMinutes,
    });

    return {
      id: Date.now(),
      title: String(
        parsed.title ||
          `${getExamMeta(mergedParams.examType).shortLabel} ${mergedParams.mapel} Kelas ${mergedParams.kelas} — ${mergedParams.materi}`
      )
        .trim()
        .slice(0, 180),
      createdAt: new Date().toLocaleString("id-ID"),
      params: mergedParams,
      questions,
      htmlOverrides: {},
      model: "Import JSON",
    };
  }

  // CSV Import
  const rows = parseCsvRows(content);
  if (rows.length < 2) {
    throw new Error("File CSV kosong atau tidak memiliki baris data soal di bawah header.");
  }

  const dataRows = rows.slice(1).slice(0, 60);
  const questions: SoalQuestion[] = [];
  dataRows.forEach((row) => {
    const built = buildQuestionFromRow(row, questions.length + 1);
    if (built) questions.push(built);
  });

  if (questions.length === 0) {
    throw new Error(
      "Tidak ada soal valid yang terbaca dari file. Unduh Template XLS terlebih dahulu untuk memastikan urutan kolom."
    );
  }

  const cleanBaseName = fileName.replace(/\.(csv|txt)$/i, "").replace(/[_-]+/g, " ").trim();
  const mergedParams = recountParams(questions, {
    ...fallbackParams,
    mapel: fallbackParams.mapel || "Mata Pelajaran",
    materi: fallbackParams.materi || cleanBaseName || "Soal Import CSV",
  });

  return {
    id: Date.now(),
    title: `${getExamMeta(mergedParams.examType).shortLabel} ${mergedParams.mapel} Kelas ${mergedParams.kelas} — ${mergedParams.materi}`,
    createdAt: new Date().toLocaleString("id-ID"),
    params: mergedParams,
    questions,
    htmlOverrides: {},
    model: "Import CSV",
  };
}

export async function parseImportedSoalSpreadsheetFile(
  file: File,
  fallbackParams: SoalParams
): Promise<SoalPackage> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: "array" });
  const sheetName = wb.SheetNames[0];
  if (!sheetName) {
    throw new Error("File Excel kosong atau tidak memiliki lembar kerja.");
  }
  const sheet = wb.Sheets[sheetName];
  const rawRows = XLSX.utils.sheet_to_json<Array<string | number>>(sheet, {
    header: 1,
    defval: "",
  });

  // Auto-detect header row (handles our styled template where row 4 is the table header)
  let headerIdx = rawRows.findIndex((r) => {
    const joined = r.map((c) => String(c || "").toLowerCase()).join(" ");
    return joined.includes("pertanyaan") && (joined.includes("kunci") || joined.includes("tipe"));
  });
  if (headerIdx < 0) headerIdx = 0;

  const dataRows = rawRows.slice(headerIdx + 1).slice(0, 60);
  const questions: SoalQuestion[] = [];
  dataRows.forEach((row) => {
    const strRow = row.map((c) => String(c ?? ""));
    if (!strRow.some((c) => c.trim().length > 0)) return;
    const built = buildQuestionFromRow(strRow, questions.length + 1);
    if (built) questions.push(built);
  });

  if (questions.length === 0) {
    throw new Error(
      "Tidak ada soal valid yang terbaca dari file Excel. Unduh Template XLS terlebih dahulu agar urutan kolom sesuai."
    );
  }

  const cleanBaseName = file.name.replace(/\.(xlsx|xls)$/i, "").replace(/[_-]+/g, " ").trim();
  const mergedParams = recountParams(questions, {
    ...fallbackParams,
    mapel: fallbackParams.mapel || "Mata Pelajaran",
    materi: fallbackParams.materi || cleanBaseName || "Soal Import Excel",
  });

  return {
    id: Date.now(),
    title: `${getExamMeta(mergedParams.examType).shortLabel} ${mergedParams.mapel} Kelas ${mergedParams.kelas} — ${mergedParams.materi}`,
    createdAt: new Date().toLocaleString("id-ID"),
    params: mergedParams,
    questions,
    htmlOverrides: {},
    model: "Import Excel",
  };
}

export function exportRekapNilai(
  records: SoalAttemptRecord[],
  format: TableExportFormat
): void {
  const scores = records.map((r) => r.score);
  const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
  const max = scores.length ? Math.max(...scores) : 0;
  const min = scores.length ? Math.min(...scores) : 0;
  const stamp = new Date().toISOString().slice(0, 10);

  exportTable(format, {
    fileName: `Rekap_Nilai_CBT_${stamp}`,
    title: "Rekapitulasi Nilai Ujian CBT Siswa",
    subtitle: `Total ${records.length} hasil ujian · Rata-rata ${avg} · Tertinggi ${max} · Terendah ${min} · Diunduh ${new Date().toLocaleString("id-ID")}`,
    sheetName: "Rekap Nilai CBT",
    orientation: "landscape",
    summaryItems: [
      { label: "Total Data", value: `${records.length}` },
      { label: "Rata-Rata", value: records.length ? String(avg) : "-" },
      { label: "Tertinggi", value: records.length ? String(max) : "-" },
      { label: "Terendah", value: records.length ? String(min) : "-" },
    ],
    headers: [
      "No",
      "Waktu Submit",
      "Nama Siswa",
      "NISN",
      "Kelas",
      "Rombel",
      "Ujian",
      "Mapel",
      "Benar",
      "Skor",
      "Nilai",
      "Uraian",
    ],
    colWidths: [5, 19, 24, 14, 9, 8, 9, 16, 10, 11, 8, 8],
    colAlign: [
      "center",
      "left",
      "left",
      "center",
      "center",
      "center",
      "center",
      "left",
      "center",
      "center",
      "center",
      "center",
    ],
    rows: records.map((r, idx) => [
      idx + 1,
      r.submittedAt,
      r.studentName,
      r.studentNisn || "-",
      `Kelas ${r.kelas}`,
      r.rombel || "-",
      getExamMeta(r.examType).shortLabel,
      r.mapel,
      `${r.correctCount}/${r.autoTotal}`,
      `${r.earnedPts}/${r.maxAutoPts}`,
      r.score,
      r.manualCount > 0 ? `+${r.manualCount}` : "-",
    ]),
  });
}
