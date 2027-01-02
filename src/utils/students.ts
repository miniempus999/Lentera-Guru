import * as XLSX from "xlsx";
import { StudentRecord } from "../types";
import { exportTable, TableExportFormat } from "./tableExport";

export interface StudentPayload {
  username: string;
  nama: string;
  nisn: string;
  kelas: number;
  rombel: string;
  jk: "L" | "P" | "";
  password: string;
  active: boolean;
}

export interface StagedStudentRow {
  rowId: string;
  nama: string;
  nisn: string;
  kelas: number;
  rombel: string;
  jk: "L" | "P" | "";
  username: string;
  password: string;
}

const PASSWORD_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";

export function generateStudentPassword(length = 8): string {
  const bytes = new Uint32Array(length);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < length; i++) {
    out += PASSWORD_ALPHABET[bytes[i] % PASSWORD_ALPHABET.length];
  }
  return out;
}

export function generateStudentUsername(
  nama: string,
  kelas: number,
  nisn: string,
  taken: Set<string> = new Set()
): string {
  const firstWord = nama
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .split(/\s+/)[0];
  const base = (firstWord || "siswa").slice(0, 14);
  const digits = nisn.replace(/\D/g, "");

  const randomSuffix = (len: number) => {
    const buf = new Uint32Array(len);
    crypto.getRandomValues(buf);
    return Array.from(buf, (n) => String(n % 10)).join("");
  };

  let candidate = `${base}.${digits.length >= 3 ? digits.slice(-3) : `${kelas}${randomSuffix(2)}`}`
    .replace(/[^a-z0-9._-]/g, "");

  let attempt = 0;
  while (taken.has(candidate) && attempt < 30) {
    candidate = `${base}.${randomSuffix(4)}`.replace(/[^a-z0-9._-]/g, "");
    attempt++;
  }
  return candidate;
}

function escapeCsvCell(value: unknown): string {
  const raw = String(value ?? "");
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

function parseKelasAndRombel(
  rawKelas: unknown,
  rawRombel: unknown,
  defaultKelas: number
): { kelas: number; rombel: string } {
  const text = String(rawKelas ?? "").trim().toUpperCase();
  const explicitRombel = String(rawRombel ?? "").trim().toUpperCase().slice(0, 10);

  let kelas = defaultKelas;
  let detectedRombel = "";

  const cleaned = text.replace(/^KELAS\s*/i, "").replace(/^KLS\.?\s*/i, "").trim();

  // Roman numerals I..VI with optional rombel (e.g., "VI-A", "IV B", "V")
  const romanMap: Record<string, number> = {
    VI: 6,
    IV: 4,
    V: 5,
    III: 3,
    II: 2,
    I: 1,
  };
  const romanMatch = cleaned.match(/^(VI|IV|V|III|II|I)(?:[\s\-/]*([A-Z0-9]+))?$/);
  if (romanMatch) {
    kelas = romanMap[romanMatch[1]] || defaultKelas;
    detectedRombel = (romanMatch[2] || "").slice(0, 10);
  } else {
    const numMatch = cleaned.match(/^([1-6])(?:[\s\-/]*([A-Z]))?$/);
    if (numMatch) {
      kelas = Number(numMatch[1]);
      detectedRombel = (numMatch[2] || "").slice(0, 10);
    } else {
      const anyDigit = cleaned.match(/[1-6]/);
      if (anyDigit) {
        kelas = Number(anyDigit[0]);
      }
    }
  }

  return {
    kelas: kelas >= 1 && kelas <= 6 ? kelas : defaultKelas,
    rombel: explicitRombel || detectedRombel,
  };
}

function sanitizeImportedText(value: unknown, maxLen: number): string {
  const raw = String(value ?? "").trim();
  const stripped = raw.replace(/^[=+\-@\t\r]+/, "").trim();
  return stripped.slice(0, maxLen);
}

export async function listStudents(authToken: string): Promise<StudentRecord[]> {
  const res = await fetch("/api/students", {
    headers: { Authorization: `Bearer ${authToken}` },
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Gagal memuat daftar akun siswa.");
  }
  return (data.students || []) as StudentRecord[];
}

export async function upsertStudent(
  authToken: string,
  payload: StudentPayload
): Promise<{ message: string; student: StudentRecord }> {
  const res = await fetch("/api/students", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Gagal menyimpan akun siswa.");
  }
  return {
    message: String(data.message || "Akun siswa berhasil disimpan."),
    student: data.student as StudentRecord,
  };
}

export async function bulkUpsertStudents(
  authToken: string,
  students: Array<Omit<StudentPayload, "active">>
): Promise<{ message: string; created: number; updated: number; skipped: number }> {
  const res = await fetch("/api/students/bulk", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify({ students }),
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Gagal mengimport data siswa.");
  }
  return {
    message: String(data.message || "Import siswa selesai."),
    created: Number(data.created || 0),
    updated: Number(data.updated || 0),
    skipped: Number(data.skipped || 0),
  };
}

export async function deleteStudent(authToken: string, username: string): Promise<string> {
  const res = await fetch(`/api/students/${encodeURIComponent(username)}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${authToken}` },
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Gagal menghapus akun siswa.");
  }
  return String(data.message || "Akun siswa berhasil dihapus.");
}

export function downloadStudentTemplateXlsx(): void {
  const rows = [
    ["Nama Lengkap", "NISN", "Kelas", "Rombel", "L/P"],
    ["Ahmad Fauzi Ramadhan", "0148291001", "6", "A", "L"],
    ["Nadia Putri Azzahra", "0148291002", "6", "A", "P"],
    ["Rizky Pratama Wijaya", "0148291003", "6", "B", "L"],
  ];
  const sheet = XLSX.utils.aoa_to_sheet(rows);
  sheet["!cols"] = [{ wch: 28 }, { wch: 16 }, { wch: 10 }, { wch: 10 }, { wch: 8 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, sheet, "Data Siswa");
  XLSX.writeFile(wb, "Template_Data_Siswa_Lentera_Guru.xlsx");
}

export function downloadStudentTemplateCsv(): void {
  const header = [
    "Nama Lengkap",
    "NISN",
    "Kelas (1-6)",
    "Rombel",
    "L/P",
  ]
    .map(escapeCsvCell)
    .join(",");
  const rows = [
    ["Ahmad Fauzi Ramadhan", "0148291001", "6", "A", "L"],
    ["Nadia Putri Azzahra", "0148291002", "6", "A", "P"],
    ["Rizky Pratama Wijaya", "0148291003", "6", "B", "L"],
  ].map((r) => r.map(escapeCsvCell).join(","));

  const csv = "\uFEFF" + [header, ...rows].join("\r\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "Template_Data_Siswa_Lentera_Guru.csv";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportStagedCredentials(
  rows: StagedStudentRow[],
  format: TableExportFormat
): void {
  const stamp = new Date().toISOString().slice(0, 10);
  const kelasSet = Array.from(new Set(rows.map((r) => `Kelas ${r.kelas}${r.rombel ? `-${r.rombel}` : ""}`)));
  exportTable(format, {
    fileName: `Daftar_Kredensial_Siswa_CBT_${stamp}`,
    title: "Daftar Akun & Kredensial Login Siswa CBT",
    subtitle: `${kelasSet.slice(0, 4).join(", ")}${kelasSet.length > 4 ? ", ..." : ""} · Total ${rows.length} siswa · Diunduh ${new Date().toLocaleString("id-ID")}`,
    sheetName: "Kredensial CBT",
    orientation: "landscape",
    summaryItems: [
      { label: "Total Siswa", value: `${rows.length} siswa` },
      { label: "Kelas", value: kelasSet.slice(0, 3).join(", ") || "-" },
      { label: "Status", value: "Siap Dibagikan" },
    ],
    headers: ["No", "Nama Lengkap", "NISN", "Kelas", "Rombel", "L/P", "Username", "Password"],
    colWidths: [6, 28, 16, 8, 9, 6, 20, 16],
    colAlign: ["center", "left", "center", "center", "center", "center", "left", "left"],
    rows: rows.map((r, idx) => [
      idx + 1,
      r.nama,
      r.nisn || "-",
      r.kelas,
      r.rombel || "-",
      r.jk || "-",
      r.username,
      r.password,
    ]),
    footerNote: "Simpan dan bagikan kartu/daftar login ini hanya kepada siswa atau wali murid bersangkutan.",
  });
}

export async function parseStudentSpreadsheetFile(
  file: File,
  defaultKelas: number
): Promise<StagedStudentRow[]> {
  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Ukuran file maksimal 5 MB.");
  }

  const ext = file.name.toLowerCase().split(".").pop() || "";
  if (!["xlsx", "xls", "csv"].includes(ext)) {
    throw new Error("Format file tidak didukung. Gunakan file Excel (.xlsx / .xls) atau .csv.");
  }

  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, {
    type: "array",
    cellFormula: false,
    cellHTML: false,
    cellStyles: false,
    cellDates: false,
  });

  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error("File Excel tidak memiliki lembar kerja (sheet).");
  }
  const sheet = workbook.Sheets[firstSheetName];
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: "",
    raw: false,
  });

  const nonEmptyRows = matrix.filter((row) =>
    Array.isArray(row) && row.some((cell) => String(cell ?? "").trim().length > 0)
  );
  if (nonEmptyRows.length === 0) {
    throw new Error("File data siswa kosong.");
  }

  // Detect column indices from first row header
  const firstRow = nonEmptyRows[0].map((c) => String(c ?? "").trim().toLowerCase());
  const findCol = (patterns: RegExp[]): number =>
    firstRow.findIndex((h) => patterns.some((p) => p.test(h)));

  let namaIdx = findCol([/nama/]);
  let nisnIdx = findCol([/nisn/]);
  let kelasIdx = findCol([/kelas/, /\bkls\b/, /tingkat/]);
  let rombelIdx = findCol([/rombel/, /sub/]);
  let jkIdx = findCol([/^jk$/, /l\s*\/\s*p/, /kelamin/, /gender/]);
  let userIdx = findCol([/username/, /^user$/]);
  let passIdx = findCol([/password/, /^pass$/, /sandi/]);

  const hasHeader = namaIdx >= 0 || nisnIdx >= 0 || kelasIdx >= 0;
  const dataRows = hasHeader ? nonEmptyRows.slice(1) : nonEmptyRows;

  if (!hasHeader) {
    // Positional fallback: detect if col 0 is mostly numeric (NISN) or text (Nama)
    const sample0 = String(dataRows[0]?.[0] ?? "").trim();
    if (/^\d{4,}$/.test(sample0)) {
      nisnIdx = 0;
      namaIdx = 1;
      kelasIdx = 2;
      rombelIdx = 3;
      jkIdx = 4;
    } else {
      namaIdx = 0;
      nisnIdx = 1;
      kelasIdx = 2;
      rombelIdx = 3;
      jkIdx = 4;
    }
  }

  const parsed: StagedStudentRow[] = [];
  for (let i = 0; i < Math.min(dataRows.length, 100); i++) {
    const cols = dataRows[i];
    if (!Array.isArray(cols)) continue;

    const nama = namaIdx >= 0 ? sanitizeImportedText(cols[namaIdx], 120) : "";
    if (nama.length < 2) continue;

    const nisn =
      nisnIdx >= 0
        ? String(cols[nisnIdx] ?? "").replace(/\D/g, "").slice(0, 20)
        : "";
    const { kelas, rombel } = parseKelasAndRombel(
      kelasIdx >= 0 ? cols[kelasIdx] : defaultKelas,
      rombelIdx >= 0 ? cols[rombelIdx] : "",
      defaultKelas
    );
    const rawJk = jkIdx >= 0 ? String(cols[jkIdx] ?? "").trim().toUpperCase() : "";
    const jk: "L" | "P" | "" = rawJk.startsWith("L") ? "L" : rawJk.startsWith("P") ? "P" : "";
    const username =
      userIdx >= 0
        ? sanitizeImportedText(cols[userIdx], 40)
            .toLowerCase()
            .replace(/[^a-z0-9._-]/g, "")
        : "";
    const password = passIdx >= 0 ? sanitizeImportedText(cols[passIdx], 64) : "";

    parsed.push({
      rowId: `${Date.now()}-${i}`,
      nama,
      nisn,
      kelas,
      rombel,
      jk,
      username,
      password,
    });
  }

  if (parsed.length === 0) {
    throw new Error(
      "Tidak ada baris siswa yang valid. Pastikan kolom Nama, NISN, dan Kelas tersedia."
    );
  }
  return parsed;
}
