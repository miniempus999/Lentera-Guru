import * as XLSX from "xlsx";
import type { SchoolIdentity } from "../types";
import type { PaperOrientation, PaperSize } from "./export";
import { escapeHtml, sanitizeFileName } from "./sanitize";

export type RefleksiRole =
  | "Wali Kelas"
  | "Guru Mapel"
  | "Guru PAI"
  | "Guru PJOK"
  | "Guru Mulok";

export type RefleksiKetercapaian =
  | "tercapai_penuh"
  | "sebagian_besar"
  | "perlu_penguatan"
  | "belum_tercapai";

export type RefleksiSuasana =
  | "sangat_antusias"
  | "aktif"
  | "cukup_kondusif"
  | "kurang_fokus";

export interface RefleksiEntry {
  id: string;
  tanggal: string; // YYYY-MM-DD
  pertemuanKe: string;
  semester: "Ganjil" | "Genap";
  tahunAjaran: string;
  mapel: string;
  kelas: string; // e.g. "Kelas 4"
  rombel: string; // e.g. "A"
  role: RefleksiRole;
  materi: string;
  metode: string[];
  metodeLainnya: string;
  ketercapaian: RefleksiKetercapaian;
  persenPaham: number; // 0-100
  suasana: RefleksiSuasana;
  halBaik: string;
  kendala: string;
  tindakLanjut: string;
  catatanSiswa: string;
  paperSize: PaperSize;
  orientation: PaperOrientation;
  updatedAt: string;
}

export interface RefleksiPrintPayload {
  mode: "single" | "rekap";
  title: string;
  subtitle: string;
  bodyHtml: string;
  paperSize: PaperSize;
  orientation: PaperOrientation;
  roleLabel: string;
}

export const REFLEKSI_STORAGE_KEY = "lentera_refleksi_entries_v1";

export const REFLEKSI_ROLES: RefleksiRole[] = [
  "Wali Kelas",
  "Guru Mapel",
  "Guru PAI",
  "Guru PJOK",
  "Guru Mulok",
];

export const KELAS_OPTIONS = [
  "Kelas 1",
  "Kelas 2",
  "Kelas 3",
  "Kelas 4",
  "Kelas 5",
  "Kelas 6",
];

export const KETERCAPAIAN_OPTIONS: Array<{
  id: RefleksiKetercapaian;
  label: string;
  shortLabel: string;
  badgeCls: string;
  defaultPct: number;
}> = [
  {
    id: "tercapai_penuh",
    label: "Tercapai Penuh",
    shortLabel: "Tercapai",
    badgeCls: "bg-emerald-500/15 text-emerald-300 border-emerald-400/35",
    defaultPct: 90,
  },
  {
    id: "sebagian_besar",
    label: "Sebagian Besar",
    shortLabel: "Sebagian",
    badgeCls: "bg-sky-500/15 text-sky-300 border-sky-400/35",
    defaultPct: 75,
  },
  {
    id: "perlu_penguatan",
    label: "Perlu Penguatan",
    shortLabel: "Penguatan",
    badgeCls: "bg-amber-500/15 text-amber-300 border-amber-400/35",
    defaultPct: 55,
  },
  {
    id: "belum_tercapai",
    label: "Belum Tercapai",
    shortLabel: "Remedial",
    badgeCls: "bg-rose-500/15 text-rose-300 border-rose-400/35",
    defaultPct: 35,
  },
];

export const SUASANA_OPTIONS: Array<{
  id: RefleksiSuasana;
  label: string;
}> = [
  { id: "sangat_antusias", label: "Sangat Antusias" },
  { id: "aktif", label: "Aktif & Terlibat" },
  { id: "cukup_kondusif", label: "Cukup Kondusif" },
  { id: "kurang_fokus", label: "Kurang Fokus" },
];

export const METODE_CHIPS: string[] = [
  "Diskusi Kelompok",
  "Tanya Jawab",
  "Praktik Langsung",
  "LKPD",
  "Alat Peraga",
  "Slide / Proyektor",
  "Lab 3D",
  "Kuis / CBT",
  "Bercerita",
  "Permainan Edukatif",
];

export interface RefleksiTemplatePreset {
  id: string;
  label: string;
  role: RefleksiRole;
  mapel: string;
  kelas: string;
  materi: string;
  metode: string[];
  ketercapaian: RefleksiKetercapaian;
  persenPaham: number;
  suasana: RefleksiSuasana;
  halBaik: string;
  kendala: string;
  tindakLanjut: string;
  catatanSiswa: string;
}

export const REFLEKSI_STARTER_TEMPLATES: RefleksiTemplatePreset[] = [
  {
    id: "wali_ipas",
    label: "Wali Kelas (IPAS)",
    role: "Wali Kelas",
    mapel: "IPAS",
    kelas: "Kelas 4",
    materi: "Bagian Tubuh Tumbuhan dan Fungsinya",
    metode: ["Diskusi Kelompok", "Alat Peraga", "Lab 3D"],
    ketercapaian: "sebagian_besar",
    persenPaham: 82,
    suasana: "sangat_antusias",
    halBaik:
      "Siswa sangat antusias saat mengamati daun dan akar asli bersama model 3D tumbuhan. Sebagian besar kelompok mampu menyebutkan fungsi akar, batang, dan daun dengan tepat.",
    kendala:
      "Sekitar 5 siswa masih tertukar antara fungsi batang dan xylem/floem, serta waktu presentasi kelompok terakhir agak terpotong.",
    tindakLanjut:
      "Pada pertemuan berikutnya, awali dengan ulasan singkat 5 menit memakai bagan sederhana, dan beri kartu ringkasan bagi 5 siswa yang perlu penguatan.",
    catatanSiswa:
      "Umpan balik 3-2-1: mayoritas siswa menyukai kegiatan observasi langsung dibanding hanya mencatat di buku.",
  },
  {
    id: "pai_ibadah",
    label: "Guru PAI",
    role: "Guru PAI",
    mapel: "Pendidikan Agama Islam",
    kelas: "Kelas 3",
    materi: "Tata Cara Wudu dan Doa Sesudah Wudu",
    metode: ["Praktik Langsung", "Tanya Jawab", "Bercerita"],
    ketercapaian: "tercapai_penuh",
    persenPaham: 90,
    suasana: "aktif",
    halBaik:
      "Hampir seluruh siswa mampu mempraktikkan urutan rukun wudu secara tertib di tempat wudu sekolah dengan bimbingan teman sebaya.",
    kendala:
      "Beberapa siswa masih terburu-buru saat membasuh siku dan melafalkan doa sesudah wudu belum lancar.",
    tindakLanjut:
      "Pembiasaan murajaah doa sesudah wudu selama 3 menit sebelum pulang dan pendampingan hafalan berpasangan pekan depan.",
    catatanSiswa:
      "Siswa merasa senang karena pembelajaran dilakukan langsung di luar kelas secara terarah.",
  },
  {
    id: "pjok_gerak",
    label: "Guru PJOK",
    role: "Guru PJOK",
    mapel: "PJOK",
    kelas: "Kelas 5",
    materi: "Gerak Dasar Passing Bawah Bola Voli Mini",
    metode: ["Praktik Langsung", "Permainan Edukatif"],
    ketercapaian: "perlu_penguatan",
    persenPaham: 65,
    suasana: "sangat_antusias",
    halBaik:
      "Pemanasan dinamis berlangsung semangat dan seluruh siswa aktif bergerak serta menunjukkan sportivitas saat permainan estafet bola.",
    kendala:
      "Sekitar sepertiga siswa masih menekuk siku saat melakukan passing bawah sehingga arah pantulan bola belum terkendali.",
    tindakLanjut:
      "Gunakan bola plastik ringan/balon untuk latihan perkenaan lengan bawah tanpa rasa sakit, lalu bagi kelompok latihan bertahap dari jarak dekat.",
    catatanSiswa:
      "Beberapa siswa meminta waktu tambahan untuk bermain voli mini beregu setelah latihan teknik.",
  },
  {
    id: "mulok_daerah",
    label: "Bahasa Daerah / Mulok",
    role: "Guru Mulok",
    mapel: "Bahasa Jawa",
    kelas: "Kelas 2",
    materi: "Kosakata Anggota Tubuh dan Ungkapan Sopan Santun",
    metode: ["Bercerita", "Permainan Edukatif", "LKPD"],
    ketercapaian: "sebagian_besar",
    persenPaham: 78,
    suasana: "aktif",
    halBaik:
      "Lagu daerah pembuka membantu siswa cepat mengingat kosakata baru dan berani berbicara di depan teman sebangku.",
    kendala:
      "Pelafalan beberapa kata masih terpengaruh bahasa sehari-hari dan pengerjaan LKPD bagian menyusun kalimat perlu bimbingan lebih.",
    tindakLanjut:
      "Tambahkan stiker kosakata bergambar di papan pajangan kelas dan ulangi latihan percakapan berpasangan selama 10 menit di awal pertemuan berikutnya.",
    catatanSiswa:
      "Siswa lebih mudah mengingat materi saat dikaitkan dengan cerita keluarga di rumah.",
  },
];

export function getKetercapaianMeta(id: RefleksiKetercapaian) {
  return KETERCAPAIAN_OPTIONS.find((k) => k.id === id) || KETERCAPAIAN_OPTIONS[1];
}

export function getSuasanaLabel(id: RefleksiSuasana): string {
  return SUASANA_OPTIONS.find((s) => s.id === id)?.label || "Aktif & Terlibat";
}

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatTanggalIndo(iso: string): string {
  if (!iso) return "-";
  const parts = iso.split("-");
  if (parts.length !== 3) return iso;
  const bulan = [
    "Januari",
    "Februari",
    "Maret",
    "April",
    "Mei",
    "Juni",
    "Juli",
    "Agustus",
    "September",
    "Oktober",
    "November",
    "Desember",
  ];
  const mIdx = Number(parts[1]) - 1;
  const d = Number(parts[2]);
  if (isNaN(mIdx) || isNaN(d) || !bulan[mIdx]) return iso;
  return `${d} ${bulan[mIdx]} ${parts[0]}`;
}

export function createEmptyRefleksi(
  identity: SchoolIdentity,
  overrides?: Partial<RefleksiEntry>
): RefleksiEntry {
  const semRaw = (identity.semester || "").toLowerCase();
  const semester: "Ganjil" | "Genap" = semRaw.includes("genap") ? "Genap" : "Ganjil";
  return {
    id: `ref-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    tanggal: getTodayIso(),
    pertemuanKe: "1",
    semester,
    tahunAjaran: identity.tahun || "2026/2027",
    mapel: "IPAS",
    kelas: "Kelas 4",
    rombel: "",
    role: "Wali Kelas",
    materi: "",
    metode: [],
    metodeLainnya: "",
    ketercapaian: "sebagian_besar",
    persenPaham: 75,
    suasana: "aktif",
    halBaik: "",
    kendala: "",
    tindakLanjut: "",
    catatanSiswa: "",
    paperSize: "a4",
    orientation: "portrait",
    updatedAt: new Date().toLocaleString("id-ID"),
    ...overrides,
  };
}

export function loadRefleksiEntries(): RefleksiEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(REFLEKSI_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((x): x is RefleksiEntry => Boolean(x && typeof x.id === "string"));
  } catch {
    return [];
  }
}

export function saveRefleksiEntries(entries: RefleksiEntry[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(REFLEKSI_STORAGE_KEY, JSON.stringify(entries.slice(0, 120)));
  } catch {
    // ignore storage quota errors gracefully
  }
}

export function formatKelasLabel(entry: Pick<RefleksiEntry, "kelas" | "rombel">): string {
  const rombel = entry.rombel.trim();
  return rombel ? `${entry.kelas} (${rombel})` : entry.kelas;
}

export function formatMetodeText(entry: Pick<RefleksiEntry, "metode" | "metodeLainnya">): string {
  const list = [...entry.metode];
  if (entry.metodeLainnya.trim()) list.push(entry.metodeLainnya.trim());
  return list.length ? list.join(", ") : "-";
}

function textToParagraphsHtml(text: string, fallback = "-"): string {
  const clean = text.trim();
  if (!clean) return `<p style="margin:0;color:#444;">${escapeHtml(fallback)}</p>`;
  return clean
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => `<p style="margin:0 0 4px 0;">${escapeHtml(line)}</p>`)
    .join("");
}

export function buildRefleksiSingleBodyHtml(entry: RefleksiEntry): string {
  const ketMeta = getKetercapaianMeta(entry.ketercapaian);
  const kelasLabel = formatKelasLabel(entry);
  const metodeText = formatMetodeText(entry);

  return `
<table class="info-table" style="border:none;width:100%;margin:4px 0 12px;">
  <tr><td style="border:none;width:170px;"><b>Mata Pelajaran</b></td><td style="border:none;">: ${escapeHtml(entry.mapel || "-")}</td><td style="border:none;width:150px;"><b>Hari / Tanggal</b></td><td style="border:none;">: ${escapeHtml(formatTanggalIndo(entry.tanggal))}</td></tr>
  <tr><td style="border:none;"><b>Kelas / Rombel</b></td><td style="border:none;">: ${escapeHtml(kelasLabel)}</td><td style="border:none;"><b>Pertemuan Ke-</b></td><td style="border:none;">: ${escapeHtml(entry.pertemuanKe || "-")}</td></tr>
  <tr><td style="border:none;"><b>Peran Pengisi</b></td><td style="border:none;">: ${escapeHtml(entry.role)}</td><td style="border:none;"><b>Semester / TA</b></td><td style="border:none;">: ${escapeHtml(entry.semester)} / ${escapeHtml(entry.tahunAjaran)}</td></tr>
  <tr><td style="border:none;"><b>Materi / Topik</b></td><td colspan="3" style="border:none;">: ${escapeHtml(entry.materi.trim() || "(Belum diisi)")}</td></tr>
  <tr><td style="border:none;"><b>Metode / Media</b></td><td colspan="3" style="border:none;">: ${escapeHtml(metodeText)}</td></tr>
</table>

<h3>A. Ringkasan Keterlaksanaan Pembelajaran</h3>
<table>
  <thead>
    <tr>
      <th style="width:36%;">Indikator</th>
      <th style="width:32%;">Capaian / Kondisi</th>
      <th style="width:32%;">Keterangan</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><b>Ketercapaian Tujuan Belajar</b></td>
      <td>${escapeHtml(ketMeta.label)}</td>
      <td>Estimasi ${entry.persenPaham}% peserta didik memahami materi</td>
    </tr>
    <tr>
      <td><b>Suasana &amp; Partisipasi Kelas</b></td>
      <td>${escapeHtml(getSuasanaLabel(entry.suasana))}</td>
      <td>Pelaksanaan oleh ${escapeHtml(entry.role)}</td>
    </tr>
  </tbody>
</table>

<h3>B. Uraian Refleksi &amp; Rencana Tindak Lanjut</h3>
<table>
  <thead>
    <tr>
      <th style="width:30%;">Aspek Refleksi</th>
      <th style="width:70%;">Catatan Guru &amp; Bukti Pelaksanaan</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><b>1. Hal Baik / Kekuatan Pembelajaran</b></td>
      <td>${textToParagraphsHtml(entry.halBaik, "Tuliskan hal yang berjalan baik selama pembelajaran.")}</td>
    </tr>
    <tr>
      <td><b>2. Kendala / Tantangan yang Dihadapi</b></td>
      <td>${textToParagraphsHtml(entry.kendala, "Tuliskan kendala teknis, waktu, atau kesulitan siswa.")}</td>
    </tr>
    <tr>
      <td><b>3. Rencana Tindak Lanjut</b></td>
      <td>${textToParagraphsHtml(entry.tindakLanjut, "Tuliskan langkah perbaikan, penguatan, atau remedial.")}</td>
    </tr>
    <tr>
      <td><b>4. Catatan Khusus / Refleksi Siswa</b></td>
      <td>${textToParagraphsHtml(entry.catatanSiswa, "Tidak ada catatan tambahan.")}</td>
    </tr>
  </tbody>
</table>
`.trim();
}

export function buildRefleksiRekapBodyHtml(
  entries: RefleksiEntry[],
  filterSummary: string
): string {
  const avgPct = entries.length
    ? Math.round(entries.reduce((s, e) => s + e.persenPaham, 0) / entries.length)
    : 0;
  const needFollowUp = entries.filter(
    (e) => e.ketercapaian === "perlu_penguatan" || e.ketercapaian === "belum_tercapai"
  ).length;
  const mapelSet = new Set(entries.map((e) => e.mapel));

  const sorted = [...entries].sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  const rowsHtml = sorted
    .map(
      (e, idx) => `
    <tr>
      <td style="text-align:center;">${idx + 1}</td>
      <td>${escapeHtml(formatTanggalIndo(e.tanggal))}</td>
      <td><b>${escapeHtml(e.mapel)}</b><br><span style="font-size:8pt;color:#444;">${escapeHtml(formatKelasLabel(e))} · P-${escapeHtml(e.pertemuanKe || "-")}</span></td>
      <td>${escapeHtml(e.materi || "-")}</td>
      <td style="text-align:center;">${escapeHtml(getKetercapaianMeta(e.ketercapaian).shortLabel)}<br><b>${e.persenPaham}%</b></td>
      <td>${escapeHtml(e.halBaik || "-")}</td>
      <td>${escapeHtml(e.kendala || "-")}</td>
      <td>${escapeHtml(e.tindakLanjut || "-")}</td>
    </tr>`
    )
    .join("");

  return `
<p style="margin:0 0 8px;"><b>Ringkasan Filter:</b> ${escapeHtml(filterSummary)} &nbsp;|&nbsp; <b>Total Jurnal:</b> ${entries.length} &nbsp;|&nbsp; <b>Mapel Tercatat:</b> ${mapelSet.size} &nbsp;|&nbsp; <b>Rata-rata Paham:</b> ${avgPct}% &nbsp;|&nbsp; <b>Perlu Penguatan/Remedial:</b> ${needFollowUp}</p>
<table>
  <thead>
    <tr>
      <th style="width:4%;text-align:center;">No</th>
      <th style="width:11%;">Tanggal</th>
      <th style="width:14%;">Mapel / Kelas</th>
      <th style="width:15%;">Materi / Topik</th>
      <th style="width:9%;text-align:center;">Capaian</th>
      <th style="width:16%;">Hal Baik</th>
      <th style="width:15%;">Kendala</th>
      <th style="width:16%;">Tindak Lanjut</th>
    </tr>
  </thead>
  <tbody>
    ${rowsHtml || '<tr><td colspan="8" style="text-align:center;">Belum ada catatan refleksi.</td></tr>'}
  </tbody>
</table>
`.trim();
}

export function downloadRefleksiExcel(
  entries: RefleksiEntry[],
  schoolName: string,
  semester: string,
  tahunAjaran: string
): void {
  const sorted = [...entries].sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  const header = [
    "No",
    "Tanggal",
    "Pertemuan Ke",
    "Semester",
    "Tahun Ajaran",
    "Peran Pengisi",
    "Mata Pelajaran",
    "Kelas",
    "Materi / Topik",
    "Metode / Media",
    "Ketercapaian",
    "Estimasi Paham (%)",
    "Suasana Kelas",
    "Hal Baik / Kekuatan",
    "Kendala / Tantangan",
    "Rencana Tindak Lanjut",
    "Catatan / Refleksi Siswa",
  ];

  const rows = sorted.map((e, idx) => [
    idx + 1,
    formatTanggalIndo(e.tanggal),
    e.pertemuanKe,
    e.semester,
    e.tahunAjaran,
    e.role,
    e.mapel,
    formatKelasLabel(e),
    e.materi,
    formatMetodeText(e),
    getKetercapaianMeta(e.ketercapaian).label,
    e.persenPaham,
    getSuasanaLabel(e.suasana),
    e.halBaik,
    e.kendala,
    e.tindakLanjut,
    e.catatanSiswa,
  ]);

  const sheetData = [
    [`REKAP JURNAL REFLEKSI PEMBELAJARAN - ${schoolName || "SEKOLAH"}`],
    [`Semester ${semester} · Tahun Ajaran ${tahunAjaran}`],
    [],
    header,
    ...rows,
  ];

  const ws = XLSX.utils.aoa_to_sheet(sheetData);
  ws["!cols"] = [
    { wch: 5 },
    { wch: 16 },
    { wch: 11 },
    { wch: 10 },
    { wch: 13 },
    { wch: 13 },
    { wch: 22 },
    { wch: 12 },
    { wch: 28 },
    { wch: 24 },
    { wch: 16 },
    { wch: 14 },
    { wch: 16 },
    { wch: 32 },
    { wch: 30 },
    { wch: 32 },
    { wch: 26 },
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Rekap Refleksi");
  const fileName = `${sanitizeFileName(`Rekap_Refleksi_${schoolName || "Sekolah"}_${semester}_${tahunAjaran}`)}.xlsx`;
  XLSX.writeFile(wb, fileName);
}

export function buildRefleksiAiPrompt(
  entry: RefleksiEntry,
  identity: SchoolIdentity
): { system: string; prompt: string } {
  const system = [
    "Anda adalah pendamping Kurikulum Merdeka untuk guru Sekolah Dasar di Indonesia.",
    "Tugas Anda merapikan catatan refleksi pembelajaran mentah guru menjadi bahasa resmi, singkat, konkret, dan autentik sesuai fakta yang ditulis guru.",
    "JANGAN mengarang fakta atau nama siswa baru yang tidak disebutkan guru.",
    "Keluarkan HANYA JSON valid tanpa markdown/``` dengan struktur tepat: {\"halBaik\":\"...\",\"kendala\":\"...\",\"tindakLanjut\":\"...\",\"catatanSiswa\":\"...\"}.",
  ].join("\n");

  const prompt = [
    `Satuan Pendidikan: ${identity.sekolah || "SD"}`,
    `Peran: ${entry.role} | Mapel: ${entry.mapel} | Kelas: ${formatKelasLabel(entry)} | Pertemuan ke-${entry.pertemuanKe}`,
    `Materi: ${entry.materi || "-"}`,
    `Metode/Media: ${formatMetodeText(entry)}`,
    `Ketercapaian: ${getKetercapaianMeta(entry.ketercapaian).label} (${entry.persenPaham}% siswa paham)`,
    `Suasana Kelas: ${getSuasanaLabel(entry.suasana)}`,
    "",
    "Catatan mentah guru:",
    `Hal Baik: ${entry.halBaik || "(kosong — buat saran kalimat singkat yang relevan dengan materi & metode)"}`,
    `Kendala: ${entry.kendala || "(kosong — buat 1 kemungkinan tantangan umum secara realistis tanpa melebih-lebihkan)"}`,
    `Tindak Lanjut: ${entry.tindakLanjut || "(kosong — rumuskan langkah perbaikan konkret untuk pertemuan berikutnya)"}`,
    `Catatan / Refleksi Siswa: ${entry.catatanSiswa || "(opsional — biarkan string kosong jika tidak ada catatan)"}`,
  ].join("\n");

  return { system, prompt };
}
