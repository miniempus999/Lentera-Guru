import {
  DocDefinition,
  DocLength,
  ImageSlotKey,
  Jenjang,
  SchoolIdentity,
  SoalDifficulty,
  SoalExamType,
  StampPosition,
} from "./types";

export const STORAGE_KEYS = {
  identity: "pa_v3_identity",
  drafts: "pa_v3_drafts",
  current: "pa_v3_current",
  jadwal: "pa_v3_jadwal_rows",
  soalArchive: "lg_v1_soal_archive",
  soalCurrent: "lg_v1_soal_current",
  materiArchive: "lg_v1_materi_archive",
  materiCurrent: "lg_v1_materi_current",
} as const;

export const DEFAULT_IDENTITY: SchoolIdentity = {
  pemda: "",
  dinas: "",
  sekolah: "",
  npsn: "",
  alamat: "",
  kepsek: "",
  nip_kepsek: "",
  guru: "",
  nip_guru: "",
  tahun: "2026/2027",
  semester: "Ganjil",
  kota: "",
  tanggal: "",
};

export const DEFAULT_STAMP_POS: StampPosition = {
  sx: 35,
  sy: 0,
  ss: 84,
  tx: 0,
  ty: 0,
};

export const IMAGE_SLOTS: Array<{ key: ImageSlotKey; label: string }> = [
  { key: "logo_kiri", label: "Logo Pemda (Kiri)" },
  { key: "logo_kanan", label: "Logo Sekolah (Kanan)" },
  { key: "ttd_kepsek", label: "TTD Kepala Sekolah" },
  { key: "stempel", label: "Stempel Sekolah" },
  { key: "ttd_guru", label: "TTD Guru" },
];

export const MAPEL_LIST: string[] = [
  "Pendidikan Agama Islam dan Budi Pekerti",
  "Pendidikan Agama Kristen dan Budi Pekerti",
  "Pendidikan Agama Katolik dan Budi Pekerti",
  "Pendidikan Agama Hindu dan Budi Pekerti",
  "Pendidikan Agama Buddha dan Budi Pekerti",
  "Pendidikan Pancasila",
  "Bahasa Indonesia",
  "Matematika",
  "IPAS (Ilmu Pengetahuan Alam dan Sosial)",
  "IPA",
  "IPS",
  "Pendidikan Jasmani, Olahraga, dan Kesehatan (PJOK)",
  "Seni Rupa",
  "Seni Musik",
  "Seni Tari",
  "Seni Teater",
  "Bahasa Inggris",
  "Bahasa Daerah",
  "Informatika",
  "Koding dan Kecerdasan Artifisial",
  "Prakarya",
  "Fisika",
  "Kimia",
  "Biologi",
  "Ekonomi",
  "Geografi",
  "Sosiologi",
  "Sejarah",
  "Antropologi",
  "Bahasa Arab",
  "Bahasa Jepang",
  "Bahasa Mandarin",
  "Muatan Lokal",
  "Dasar-dasar Kejuruan (SMK)",
  "Projek Kreatif dan Kewirausahaan (SMK)",
  "Lainnya",
];

export const KELAS_BY_JENJANG: Record<Jenjang, number[]> = {
  SD: [1, 2, 3, 4, 5, 6],
  SMP: [7, 8, 9],
  SMA: [10, 11, 12],
  SMK: [10, 11, 12],
};

export const LEARNING_MODELS: string[] = [
  "Deep Learning (Mindful, Meaningful, Joyful)",
  "Deep Learning + Problem Based Learning (PBL)",
  "Deep Learning + Project Based Learning (PjBL)",
  "Problem Based Learning (PBL)",
  "Project Based Learning (PjBL)",
  "Discovery Learning",
  "Inquiry Learning",
  "Pembelajaran Berdiferensiasi (Konten, Proses, Produk)",
  "Cooperative Learning (STAD / Jigsaw / TPS)",
  "Teaching at the Right Level (TaRL)",
];

export const AI_MODEL_OPTIONS: Array<{ value: string; label: string; group: string }> = [
  {
    value: "",
    label: "Otomatis Estafet Anti-Limit (Ikuti Prioritas Server)",
    group: "Otomatis",
  },
  {
    value: "gemini:gemini-helium",
    label: "Gemini Helium — Cepat & Lengkap (Disarankan)",
    group: "Google Gemini — Seri Terbaru",
  },
  {
    value: "gemini:gemini-4-hydrogen",
    label: "Gemini 4 Hydrogen — Seimbang & Tangguh untuk Dokumen Panjang",
    group: "Google Gemini — Seri Terbaru",
  },
  {
    value: "gemini:gemini-3.5-flash-lite",
    label: "Gemini 3.5 Flash-Lite — Super Ringan & Kuota Besar",
    group: "Google Gemini — Seri Terbaru",
  },
  {
    value: "gemini:gemini-3-flash-preview",
    label: "Gemini 3 Flash Preview — Cepat & Akurat",
    group: "Google Gemini — Seri Preview & Stabil",
  },
  {
    value: "gemini:gemini-3.1-pro-preview",
    label: "Gemini 3.1 Pro Preview [Uji Coba] — Penalaran Tinggi",
    group: "Google Gemini — Seri Preview & Stabil",
  },
  {
    value: "gemini:gemini-2.5-flash",
    label: "Gemini 2.5 Flash — Standar Kurikulum Merdeka",
    group: "Google Gemini — Seri Preview & Stabil",
  },
  {
    value: "gemini:gemini-2.5-flash-lite",
    label: "Gemini 2.5 Flash-Lite — Cadangan Ringan",
    group: "Google Gemini — Seri Preview & Stabil",
  },
  {
    value: "gemini:gemini-2.5-pro",
    label: "Gemini 2.5 Pro [Uji Coba] — Kualitas Maksimal (Limit Ketat)",
    group: "Google Gemini — Seri Preview & Stabil",
  },
  {
    value: "groq:llama-3.3-70b-versatile",
    label: "Groq Llama 3.3 70B — Sangat Cepat & Kapasitas Banyak Guru",
    group: "Groq Cloud — Cadangan Massal (Opsional)",
  },
  {
    value: "groq:llama-3.1-8b-instant",
    label: "Groq Llama 3.1 8B Instant — Kilat Instan",
    group: "Groq Cloud — Cadangan Massal (Opsional)",
  },
];

export const HARI_OPTIONS = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

export function faseOf(kelas: number): string {
  if (kelas <= 2) return "A";
  if (kelas <= 4) return "B";
  if (kelas <= 6) return "C";
  if (kelas <= 9) return "D";
  if (kelas === 10) return "E";
  return "F";
}

export const LENGTH_LABELS: Record<DocLength, string> = {
  singkat: "SINGKAT dan padat (inti saja)",
  sedang: "SEDANG, cukup lengkap untuk dipakai di kelas",
  lengkap: "LENGKAP dan rinci dengan contoh nyata",
};

export const DOC_DEFINITIONS: DocDefinition[] = [
  {
    id: "cp",
    name: "Capaian Pembelajaran (CP)",
    shortName: "CP",
    guide: "Rasional mata pelajaran singkat, CP umum fase, lalu tabel CP per elemen (kolom: Elemen, Capaian Pembelajaran).",
  },
  {
    id: "tp",
    name: "Tujuan Pembelajaran (TP)",
    shortName: "TP",
    guide: "Tabel TP (kolom: No, Tujuan Pembelajaran ABCD, Kriteria Ketercapaian, 8 Dimensi Profil Lulusan yang relevan: Keimanan & Ketakwaan, Kewargaan, Penalaran Kritis, Kreativitas, Kolaborasi, Kemandirian, Kesehatan, atau Komunikasi).",
  },
  {
    id: "atp",
    name: "Alur Tujuan Pembelajaran (ATP)",
    shortName: "ATP",
    guide: "Tabel ATP berurutan (kolom: No, Elemen, Tujuan Pembelajaran, Materi Pokok, Alokasi JP, Semester) dari sederhana ke kompleks.",
  },
  {
    id: "prota",
    name: "Program Tahunan (PROTA)",
    shortName: "PROTA",
    guide: "Tabel PROTA satu tahun (kolom: Semester, No, Lingkup Materi/Bab, Tujuan Pembelajaran, Alokasi JP) dengan total JP per semester dan total setahun.",
  },
  {
    id: "promes",
    name: "Program Semester (PROMES)",
    shortName: "PROMES",
    guide: "Tabel PROMES semester berjalan: baris materi dengan alokasi JP, kolom bulan (Ganjil: Juli-Desember, Genap: Januari-Juni) masing-masing minggu 1-4 berisi tanda centang atau jumlah JP; sertakan minggu efektif.",
  },
  {
    id: "modul",
    name: "Modul Ajar",
    shortName: "Modul Ajar",
    guide: "Modul ajar lengkap mengacu Permendikdasmen No. 13 Tahun 2025 (Pembelajaran Mendalam / Deep Learning): A. Identifikasi & Informasi Umum (identitas, kesiapan/kompetensi awal murid, pilihan relevan dari 8 Dimensi Profil Lulusan: Keimanan & Ketakwaan kepada Tuhan YME, Kewargaan, Penalaran Kritis, Kreativitas, Kolaborasi, Kemandirian, Kesehatan, Komunikasi; sarana prasarana, kemitraan & lingkungan belajar, target peserta didik, model/pendekatan pembelajaran), B. Komponen Inti (TP, pemahaman bermakna, pertanyaan pemantik, kegiatan pembelajaran per pertemuan dalam tabel Pendahuluan/Inti/Penutup lengkap alokasi menit yang mengintegrasikan prinsip Berkesadaran/Mindful, Bermakna/Meaningful, Menggembirakan/Joyful serta pengalaman belajar Memahami → Mengaplikasi → Merefleksi; asesmen awal/formatif/sumatif, pengayaan dan remedial, refleksi guru dan murid), C. Lampiran (glosarium, daftar pustaka).",
  },
  {
    id: "bahan",
    name: "Bahan Ajar",
    shortName: "Bahan Ajar",
    guide: "Uraian materi lengkap yang mudah dipahami siswa, contoh kontekstual, kotak 'Tahukah Kamu?', rangkuman, glosarium, dan latihan singkat.",
  },
  {
    id: "lkpd",
    name: "LKPD",
    shortName: "LKPD",
    guide: "Lembar Kerja Peserta Didik: kolom identitas (nama, kelas, kelompok), tujuan, petunjuk, alat dan bahan, 2-3 kegiatan bertahap dengan langkah kerja, tabel pengamatan, pertanyaan diskusi, kesimpulan, refleksi.",
  },
  {
    id: "asesmen",
    name: "Asesmen & Kisi-kisi",
    shortName: "Asesmen",
    guide: "Asesmen diagnostik (kognitif & non-kognitif), formatif (observasi dengan rubrik tabel), sumatif: tabel kisi-kisi (No, Materi, Indikator Soal, Level Kognitif C1-C6, Bentuk, No Soal), 10 soal pilihan ganda (a-d), 3 soal uraian, kunci jawaban, rubrik penskoran dan rumus nilai.",
  },
  {
    id: "kktp",
    name: "Kriteria Ketuntasan (KKTP)",
    shortName: "KKTP",
    guide: "Kriteria Ketercapaian Tujuan Pembelajaran (KKTP) lengkap menggunakan 3 pendekatan Kurikulum Merdeka: 1) Tabel Deskripsi Kriteria, 2) Tabel Rubrik 4 Tingkat (Baru Berkembang, Layak, Cakap, Mahir), dan 3) Tabel Interval Nilai (0-40, 41-65, 66-85, 86-100) beserta tindak lanjut remedial/pengayaan.",
  },
  {
    id: "jadwal",
    name: "Jadwal Pelajaran",
    shortName: "Jadwal",
    nonAi: true,
    guide: "Jadwal Pelajaran Mingguan",
  },
  {
    id: "jurnal",
    name: "Jurnal Mengajar Harian",
    shortName: "Jurnal",
    guide: "Tabel Jurnal Mengajar Harian guru (kolom: No, Hari/Tanggal, Jam Ke, Kelas, Tujuan Pembelajaran / Materi Pokok, Ringkasan Kegiatan Pembelajaran, Absensi Siswa, Catatan Hambatan & Tindak Lanjut) berisi contoh isian terstruktur untuk setiap pertemuan.",
  },
  {
    id: "panduan_guru",
    name: "Buku Panduan Guru",
    shortName: "Panduan Guru",
    guide: "Buku Panduan Guru praktis untuk topik ini: Strategi penyampaian konsep kunci, skenario fasilitasi diskusi/praktik kelas, antisipasi miskonsepsi siswa, strategi pembelajaran berdiferensiasi (konten, proses, produk), serta tips pengelolaan kelas.",
  },
  {
    id: "bimbingan",
    name: "Buku Bimbingan Siswa",
    shortName: "Bimbingan",
    guide: "Buku Bimbingan & Pendampingan Siswa: 1) Tabel Catatan Bimbingan Individu/Kelompok (No, Nama Siswa, Kelas, Permasalahan Belajar/Sikap, Bentuk Bimbingan, Hasil & Tindak Lanjut), 2) Program Remedial terstruktur, dan 3) Program Pengayaan bagi siswa cepat.",
  },
];

export const DEFAULT_SELECTED_DOCS = [
  "cp",
  "tp",
  "atp",
  "prota",
  "promes",
  "modul",
  "bahan",
  "lkpd",
  "asesmen",
];

export const SD_MAPEL_LIST: string[] = [
  "Pendidikan Pancasila",
  "Bahasa Indonesia",
  "Matematika",
  "IPAS (Ilmu Pengetahuan Alam dan Sosial)",
  "Pendidikan Agama Islam dan Budi Pekerti (PAI)",
  "Pendidikan Jasmani, Olahraga, dan Kesehatan (PJOK)",
  "Bahasa Inggris",
  "Seni Rupa",
  "Seni Musik",
  "Seni Tari",
  "Seni Teater",
  "Bahasa Daerah",
  "Muatan Lokal / Lainnya",
];

export function sdFaseOf(kelas: number): "A" | "B" | "C" {
  if (kelas <= 2) return "A";
  if (kelas <= 4) return "B";
  return "C";
}

export const SOAL_EXAM_TYPES: Array<{
  id: SoalExamType;
  label: string;
  shortLabel: string;
  description: string;
  defaultDuration: number;
  defaults: { pg: number; pgKompleks: number; bs: number; isian: number; uraian: number };
}> = [
  {
    id: "harian",
    label: "Ulangan Harian",
    shortLabel: "Harian",
    description: "Cakupan 1 bab atau materi yang baru selesai diajarkan.",
    defaultDuration: 35,
    defaults: { pg: 5, pgKompleks: 0, bs: 0, isian: 3, uraian: 2 },
  },
  {
    id: "sts",
    label: "Sumatif Tengah Semester (STS)",
    shortLabel: "STS",
    description: "Cakupan materi awal hingga tengah semester.",
    defaultDuration: 60,
    defaults: { pg: 10, pgKompleks: 0, bs: 2, isian: 3, uraian: 2 },
  },
  {
    id: "sas",
    label: "Sumatif Akhir Semester (SAS)",
    shortLabel: "SAS",
    description: "Evaluasi menyeluruh untuk satu semester penuh.",
    defaultDuration: 90,
    defaults: { pg: 15, pgKompleks: 0, bs: 2, isian: 3, uraian: 3 },
  },
  {
    id: "tka",
    label: "Tes Kemampuan Akademik (TKA)",
    shortLabel: "TKA",
    description:
      "Berbasis stimulus literasi, numerasi, dan penalaran (PG tunggal, PG kompleks, Benar/Salah).",
    defaultDuration: 60,
    defaults: { pg: 5, pgKompleks: 4, bs: 3, isian: 2, uraian: 1 },
  },
];

export const SOAL_DIFFICULTY_LABELS: Record<SoalDifficulty, string> = {
  mudah: "Mudah (C1–C2)",
  sedang: "Sedang (C2–C3)",
  sulit: "Penalaran / HOTS (C4–C6)",
  campuran: "Campuran Proporsional (C1–C6)",
};

