import * as XLSX from "xlsx";
import { DocLength, SchoolIdentity, StaffProfileRecord } from "../types";
import { formatStaffRosterForPrompt } from "./staffSync";

export type KepsekUnitMode = "sekolah" | "madrasah";
export type KepsekDocCategory =
  | "Perencanaan"
  | "Kurikulum & Kinerja"
  | "SK & Regulasi"
  | "Persuratan & Kegiatan";

export interface KepsekDocTemplate {
  id: string;
  code: string;
  title: string;
  category: KepsekDocCategory;
  unitHint: "umum" | "sekolah" | "madrasah";
  summary: string;
  guide: string;
}

export const KEPSEK_DOC_CATEGORIES: KepsekDocCategory[] = [
  "Perencanaan",
  "Kurikulum & Kinerja",
  "SK & Regulasi",
  "Persuratan & Kegiatan",
];

export const KEPSEK_DOC_TEMPLATES: KepsekDocTemplate[] = [
  // Perencanaan
  {
    id: "rkt",
    code: "RKT",
    title: "Rencana Kerja Tahunan (RKT)",
    category: "Perencanaan",
    unitHint: "umum",
    summary: "Program kerja satu tahun anggaran lengkap dengan sasaran mutu, jadwal, dan penanggung jawab.",
    guide: "Susun dokumen RKT lengkap meliputi: Kata Pengantar, BAB I Pendahuluan (latar belakang, dasar hukum, tujuan), BAB II Profil & Kondisi Sekolah, BAB III Rencana Program Kerja Tahunan dalam tabel (No, Bidang/SNP, Program, Sasaran/Indikator, Waktu Pelaksanaan, Sumber Dana, Penanggung Jawab), BAB IV Rencana Pembiayaan/RKAS Ringkas, dan BAB V Penutup.",
  },
  {
    id: "rkjm",
    code: "RKJM",
    title: "Rencana Kerja Jangka Menengah (RKJM)",
    category: "Perencanaan",
    unitHint: "umum",
    summary: "Peta jalan strategis 4 tahun satuan pendidikan berbasis 8 Standar Nasional Pendidikan.",
    guide: "Susun dokumen RKJM 4 tahun meliputi: Visi, Misi & Tujuan, Analisis SWOT / Kondisi Nyata vs Harapan pada 8 SNP, Tabel Program Strategis 4 Tahun (No, Standar/Program, Tahun 1–4, Target Capaian, Sumber Dana), Strategi Monitoring, dan Penutup.",
  },
  {
    id: "rkjp",
    code: "RKJP",
    title: "Rencana Kerja Jangka Panjang (RKJP)",
    category: "Perencanaan",
    unitHint: "umum",
    summary: "Arah pengembangan satuan pendidikan jangka panjang 8 tahun ke depan.",
    guide: "Susun dokumen RKJP 8 tahun meliputi: Visi Masa Depan, Tujuan Jangka Panjang, Peta Jalan Pengembangan Akademik, Karakter, GTK, Sarpras & Digitalisasi dalam tabel per periode 2 tahunan, Indikator Keberhasilan, dan Penutup.",
  },
  {
    id: "proker",
    code: "PROKER",
    title: "Program Kerja Kepala Sekolah / Madrasah",
    category: "Perencanaan",
    unitHint: "umum",
    summary: "Rencana kerja manajerial, supervisi akademik, kewirausahaan, dan kepemimpinan semester/tahunan.",
    guide: "Susun Program Kerja Kepala Sekolah/Madrasah lengkap: Dasar Hukum, Tujuan, Sasaran, Tabel Jadwal Kegiatan Manajerial, Supervisi Guru, Pengembangan GTK, Kesiswaan & Humas (No, Kegiatan, Bulan Pelaksanaan, Target, Penanggung Jawab), serta Evaluasi & Tindak Lanjut.",
  },
  {
    id: "eds",
    code: "EDS",
    title: "Evaluasi Diri Sekolah (EDS)",
    category: "Perencanaan",
    unitHint: "sekolah",
    summary: "Pemetaan kekuatan, kelemahan, dan rekomendasi perbaikan mutu sekolah pada 8 SNP.",
    guide: "Susun Laporan Evaluasi Diri Sekolah (EDS) meliputi: Deskripsi Umum, Ringkasan Capaian 8 Standar Nasional Pendidikan dalam tabel (Standar, Kekuatan, Kelemahan/Area Perbaikan, Bukti Fisik, Rekomendasi Tindak Lanjut), Skala Prioritas Perbaikan, dan Penutup.",
  },
  {
    id: "edm",
    code: "EDM",
    title: "Evaluasi Diri Madrasah (EDM)",
    category: "Perencanaan",
    unitHint: "madrasah",
    summary: "Analisis capaian 5 aspek budaya mutu madrasah sebagai dasar penyusunan e-RKAM.",
    guide: "Susun Evaluasi Diri Madrasah (EDM) berbasis 5 aspek budaya mutu (Kedisiplinan, Pengembangan Diri GTK, Proses Pembelajaran, Sarpras Pembelajaran, Pembiayaan) dalam tabel indikator, skor/level ketercapaian, bukti dukung, serta rekomendasi prioritas untuk e-RKAM.",
  },

  // Kurikulum & Kinerja
  {
    id: "ksp",
    code: "KSP",
    title: "Kurikulum Satuan Pendidikan (KSP)",
    category: "Kurikulum & Kinerja",
    unitHint: "sekolah",
    summary: "Kerangka kurikulum operasional sekolah sesuai Permendikdasmen No. 13 Tahun 2025 mencakup karakteristik, pengorganisasian pembelajaran, dan asesmen.",
    guide: "Susun draf Kurikulum Satuan Pendidikan (KSP) terbaru sesuai Permendikdasmen No. 13 Tahun 2025 meliputi: Analisis Karakteristik Satuan Pendidikan, Visi-Misi-Tujuan selaras 8 Dimensi Profil Lulusan (Keimanan & Ketakwaan kepada Tuhan YME, Kewargaan, Penalaran Kritis, Kreativitas, Kolaborasi, Kemandirian, Kesehatan, Komunikasi), Pengorganisasian Pembelajaran (Intrakurikuler, Kokurikuler fleksibel lintas disiplin ilmu penguatan 8 Dimensi Profil Lulusan, Ekstrakurikuler dalam tabel alokasi JP), Perencanaan Pembelajaran & Asesmen berbasis Pembelajaran Mendalam (Berkesadaran, Bermakna, Menggembirakan dengan tahapan Memahami → Mengaplikasi → Merefleksi), serta Pendampingan, Evaluasi & Pengembangan Profesional.",
  },
  {
    id: "kom",
    code: "KOM",
    title: "Kurikulum Operasional Madrasah (KOM)",
    category: "Kurikulum & Kinerja",
    unitHint: "madrasah",
    summary: "Dokumen kurikulum madrasah terintegrasi nilai keislaman, moderasi beragama, kokurikuler lintas disiplin, dan 8 Dimensi Profil Lulusan.",
    guide: "Susun draf Kurikulum Operasional Madrasah (KOM) terbaru meliputi: Karakteristik Madrasah, Visi-Misi-Tujuan Madrasah, Pengorganisasian Pembelajaran (PAI, Bahasa Arab, Umum, Kokurikuler fleksibel lintas disiplin terintegrasi nilai keislaman/moderasi beragama dan 8 Dimensi Profil Lulusan, Ekstrakurikuler), Pengaturan Beban Belajar tabel, Perencanaan Pembelajaran Mendalam & Asesmen, serta Kalender Pendidikan Ringkas.",
  },
  {
    id: "pkks",
    code: "PKKS",
    title: "Penilaian Kinerja Kepala Sekolah (PKKS)",
    category: "Kurikulum & Kinerja",
    unitHint: "sekolah",
    summary: "Instrumen kesiapan bukti fisik dan evaluasi diri PKKS tahunan.",
    guide: "Susun dokumen Persiapan & Bukti Dukung PKKS dalam bentuk tabel terstruktur berdasarkan tugas manajerial, pengembangan kewirausahaan, dan supervisi kepada guru serta tendik (No, Komponen/Kriteria, Indikator, Bukti Fisik yang Disiapkan, Status Kesiapan, Catatan).",
  },
  {
    id: "pkkm",
    code: "PKKM",
    title: "Penilaian Kinerja Kepala Madrasah (PKKM)",
    category: "Kurikulum & Kinerja",
    unitHint: "madrasah",
    summary: "Panduan portofolio bukti fisik PKKM (Usaha Pengembangan, Manajerial, Kewirausahaan, Supervisi).",
    guide: "Susun dokumen Persiapan & Rekap Bukti Fisik PKKM meliputi 4 tugas utama kepala madrasah dalam tabel (No, Unsur Tugas, Sub-Unsur, Bukti Fisik Utama, Penanggung Jawab Dokumen, Catatan Kesiapan), plus ringkasan capaian prestasi madrasah.",
  },
  {
    id: "spmb",
    code: "SPMB",
    title: "Juknis & Rencana SPMB (Penerimaan Murid Baru)",
    category: "Kurikulum & Kinerja",
    unitHint: "sekolah",
    summary: "Pedoman teknis Sistem Penerimaan Murid Baru lengkap dengan jalur, kuota, jadwal, dan formulir.",
    guide: "Susun Petunjuk Teknis SPMB lengkap: Dasar Hukum, Tujuan, Jalur & Persyaratan Pendaftaran, Daya Tampung, Tabel Jadwal Tahapan (Sosialisasi, Pendaftaran, Verifikasi, Pengumuman, Daftar Ulang), Susunan Panitia, Alur Seleksi transparan, dan Catatan Layanan Informasi.",
  },
  {
    id: "pmbm",
    code: "PMBM",
    title: "Juknis PMBM (Penerimaan Murid Baru Madrasah)",
    category: "Kurikulum & Kinerja",
    unitHint: "madrasah",
    summary: "Pedoman penerimaan peserta didik baru madrasah lengkap dengan jadwal dan syarat administrasi.",
    guide: "Susun Petunjuk Teknis PMBM Madrasah meliputi: Latar Belakang, Dasar Hukum, Persyaratan & Berkas, Daya Tampung & Rombel, Tabel Jadwal Kegiatan, Susunan Panitia, Kriteria Seleksi, serta Tata Cara Daftar Ulang.",
  },

  // SK & Regulasi
  {
    id: "sk_tugas",
    code: "SK",
    title: "SK Pembagian Tugas Guru & Tendik",
    category: "SK & Regulasi",
    unitHint: "umum",
    summary: "Surat Keputusan resmi pembagian beban mengajar, wali kelas, piket, dan tugas tambahan.",
    guide: "Susun naskah resmi Surat Keputusan Kepala Sekolah/Madrasah tentang Pembagian Tugas Mengajar & Tugas Tambahan: Konsideran (Menimbang, Mengingat, Memperhatikan), Diktum MEMUTUSKAN (Kesatu–Keempat), dan Lampiran Tabel Pembagian Tugas (No, Nama/NIP, Jabatan, Kelas/Mapel, Beban JP, Tugas Tambahan).",
  },
  {
    id: "sop",
    code: "SOP",
    title: "SOP (Standar Operasional Prosedur)",
    category: "SK & Regulasi",
    unitHint: "umum",
    summary: "Prosedur kerja baku sekolah (kehadiran, UKS, surat, peminjaman aset, atau penanganan siswa).",
    guide: "Susun dokumen SOP resmi dengan tabel header identitas SOP (Nomor, Tanggal Pembuatan, Revisi, Disahkan oleh), Dasar Hukum, Kualifikasi Pelaksana, Peralatan, Peringatan, serta Tabel Alur Prosedur (No, Uraian Kegiatan, Pelaksana, Mutu Baku/Kelengkapan, Waktu, Output).",
  },
  {
    id: "tatib",
    code: "TATA TERTIB",
    title: "Peraturan & Tata Tertib Sekolah",
    category: "SK & Regulasi",
    unitHint: "umum",
    summary: "Tata tertib guru, siswa, dan standar budaya positif ramah anak.",
    guide: "Susun dokumen Tata Tertib Satuan Pendidikan yang humanis dan ramah anak meliputi: Ketentuan Umum, Kehadiran & Waktu Belajar, Pakaian & Penampilan, Budaya Positif & Keamanan, Kewajiban Bersama, Bentuk Pembinaan Edukatif (bukan kekerasan), serta Lembar Persetujuan Orang Tua.",
  },

  // Persuratan & Kegiatan
  {
    id: "notulen",
    code: "NOTULEN",
    title: "Notulen Rapat Dewan Guru / Komite",
    category: "Persuratan & Kegiatan",
    unitHint: "umum",
    summary: "Catatan resmi jalannya rapat, poin diskusi, keputusan, dan rencana tindak lanjut.",
    guide: "Susun Notulen Rapat resmi lengkap dengan: Identitas Rapat (Hari/Tanggal, Waktu, Tempat, Pimpinan Rapat, Notulis, Jumlah Hadir), Susunan Acara, Uraian Pembahasan per Agenda, Tabel Keputusan & Tindak Lanjut (No, Keputusan, Pelaksana, Batas Waktu), dan Penutup.",
  },
  {
    id: "berita_acara",
    code: "BA",
    title: "Berita Acara Resmi Sekolah",
    category: "Persuratan & Kegiatan",
    unitHint: "umum",
    summary: "Dokumen legal pelaksanaan kegiatan, serah terima aset, ujian, atau rapat penetapan.",
    guide: "Susun naskah Berita Acara resmi (pembukaan standar 'Pada hari ini... tanggal... bulan... tahun...'), identitas para pihak/pelaksana, kronologi singkat kegiatan atau serah terima dalam poin/tabel terstruktur, pernyataan keabsahan, serta ruang tanda tangan saksi dan pimpinan.",
  },
  {
    id: "surat",
    code: "SURAT",
    title: "Surat Dinas / Undangan / Pemberitahuan",
    category: "Persuratan & Kegiatan",
    unitHint: "umum",
    summary: "Surat resmi ke dinas, pengawas, orang tua/wali murid, atau mitra sekolah.",
    guide: "Susun naskah Surat Dinas Indonesia yang baku sesuai tata naskah dinas: Nomor/Lampiran/Hal, Tanggal, Alamat Tujuan, Salam Pembuka, Paragraf Isi yang jelas & santun (cantumkan tabel Hari/Tanggal/Waktu/Tempat bila undangan), Paragraf Penutup, Salam Penutup, serta Tembusan bila relevan.",
  },
  {
    id: "proposal",
    code: "PROPOSAL",
    title: "Proposal Kegiatan / Pengajuan Anggaran",
    category: "Persuratan & Kegiatan",
    unitHint: "umum",
    summary: "Usulan kegiatan sekolah atau pengajuan bantuan sarana lengkap dengan RAB.",
    guide: "Susun Proposal Kegiatan profesional meliputi: Latar Belakang, Nama & Tema Kegiatan, Dasar Pemikiran, Tujuan, Sasaran Peserta, Waktu & Tempat, Susunan Panitia, Jadwal Acara, Tabel Rencana Anggaran Biaya (No, Uraian, Volume, Harga Satuan, Jumlah), dan Penutup.",
  },
  {
    id: "laporan",
    code: "LAPORAN",
    title: "Laporan Kegiatan / Pertanggungjawaban",
    category: "Persuratan & Kegiatan",
    unitHint: "umum",
    summary: "Laporan hasil pelaksanaan kegiatan, supervisi, atau realisasi anggaran.",
    guide: "Susun Laporan Kegiatan lengkap meliputi: Pendahuluan, Tujuan, Pelaksanaan Kegiatan (waktu, tempat, peserta), Ringkasan Hasil & Capaian, Kendala & Solusi, Tabel Realisasi Anggaran ringkas, Rekomendasi Tindak Lanjut, dan Penutup.",
  },
  {
    id: "formulir",
    code: "FORM",
    title: "Formulir Administrasi Sekolah",
    category: "Persuratan & Kegiatan",
    unitHint: "umum",
    summary: "Formulir siap cetak (pendaftaran, izin siswa, peminjaman alat, supervisi, atau biodata GTK).",
    guide: "Susun Formulir Administrasi siap cetak yang rapi dan fungsional menggunakan tabel isian kosong bergaris jelas (kolom titik-titik atau kotak cek), petunjuk pengisian singkat, pernyataan kebenaran data, serta bagian tanda tangan pengisi dan pemeriksa.",
  },
];

export interface KepsekPrintLayout {
  paperSize: "a4" | "f4";
  orientation: "portrait" | "landscape";
}

const LANDSCAPE_TEMPLATE_IDS = new Set([
  "rkt",
  "rkjm",
  "rkjp",
  "proker",
  "eds",
  "edm",
  "pkks",
  "pkkm",
  "sop",
]);

export function getKepsekDefaultOrientation(templateId: string): "portrait" | "landscape" {
  return LANDSCAPE_TEMPLATE_IDS.has(templateId) ? "landscape" : "portrait";
}

export interface KepsekSavedDoc {
  id: number;
  templateId: string;
  code: string;
  title: string;
  nomorSurat: string;
  tahunAjaran: string;
  unitMode: KepsekUnitMode;
  html: string;
  createdAt: string;
  model?: string;
  paperSize?: "a4" | "f4";
  orientation?: "portrait" | "landscape";
}

export const KEPSEK_DOCS_STORAGE_KEY = "lentera_kepsek_docs_v1";

export function loadKepsekDocs(): KepsekSavedDoc[] {
  try {
    const raw = localStorage.getItem(KEPSEK_DOCS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 40) : [];
  } catch {
    return [];
  }
}

export function saveKepsekDocs(items: KepsekSavedDoc[]): void {
  try {
    localStorage.setItem(KEPSEK_DOCS_STORAGE_KEY, JSON.stringify(items.slice(0, 40)));
  } catch {
    // Ignore storage quota errors
  }
}

export function buildKepsekDocPrompt(params: {
  template: KepsekDocTemplate;
  identity: SchoolIdentity;
  unitMode: KepsekUnitMode;
  tahunAjaran: string;
  nomorSurat: string;
  fokusJudul: string;
  catatan: string;
  length: DocLength;
  staffRoster?: StaffProfileRecord[];
  paperSize?: "a4" | "f4";
  orientation?: "portrait" | "landscape";
}): { system: string; prompt: string } {
  const {
    template,
    identity,
    unitMode,
    tahunAjaran,
    nomorSurat,
    fokusJudul,
    catatan,
    length,
    staffRoster = [],
    paperSize = "a4",
    orientation = getKepsekDefaultOrientation(template.id),
  } = params;
  const unitLabel = unitMode === "madrasah" ? "Madrasah (MI/MTs/MA)" : "Sekolah (SD/SMP/SMA)";
  const leaderLabel = unitMode === "madrasah" ? "Kepala Madrasah" : "Kepala Sekolah";
  const paperLabel = paperSize === "f4" ? "F4 (215×330 mm)" : "A4 (210×297 mm)";
  const orientLabel = orientation === "landscape" ? "Landscape (mendatar)" : "Portrait (tegak)";
  const lengthHint =
    length === "singkat"
      ? `Ringkas, padat, langsung ke poin utama (sekitar 1–2 halaman ${paperSize.toUpperCase()}).`
      : length === "lengkap"
        ? `Sangat lengkap, mendalam, menyeluruh tanpa memotong bagian/tabel (sekitar 4–6 halaman ${paperSize.toUpperCase()}).`
        : `Lengkap proporsional dan siap pakai (sekitar 2–4 halaman ${paperSize.toUpperCase()}).`;

  const rosterBlock =
    staffRoster.length > 0 &&
    (template.id === "sk_tugas" ||
      template.id === "proker" ||
      template.id === "notulen" ||
      template.id === "spmb" ||
      template.id === "pmbm" ||
      template.id === "pkks" ||
      template.id === "pkkm")
      ? `\nData GTK Resmi dari Akun Sekolah (WAJIB gunakan nama, NIP/NIY, status, dan tugas asli berikut di dalam dokumen/lampiran tabel):\n${formatStaffRosterForPrompt(staffRoster)}\n`
      : "";

  const system = `Anda adalah staf ahli tata usaha dan manajemen pendidikan Indonesia yang membantu ${leaderLabel} menyusun dokumen resmi ${unitLabel} yang rapi, lengkap, dan siap cetak.
ATURAN FORMAT WAJIB:
- Keluarkan HANYA fragmen HTML bersih (tanpa <!DOCTYPE>, <html>, <head>, <body>, tanpa blok markdown \`\`\`html).
- Gunakan tag semantik sederhana: <h3>, <h4>, <p>, <ol>, <ul>, <li>, <strong>, <table>, <thead>, <tbody>, <tr>, <th>, <td>.
- Setiap tabel WAJIB memiliki <thead><tr><th>...</th></tr></thead> dan <tbody> dengan isi lengkap dan seimbang (jangan terpotong, jangan menyisakan baris kosong atau ellipsis "...").
- Jangan membuat KOP surat atau blok tanda tangan di akhir karena aplikasi menambahkannya secara otomatis dari data sekolah.
- Gunakan Bahasa Indonesia formal sesuai tata naskah dinas pendidikan Indonesia (EYD V).
- Untuk dokumen kurikulum, perencanaan, dan supervisi, mengaculah pada regulasi terbaru Permendikdasmen No. 13 Tahun 2025 (gunakan istilah 'KSP', 'SPMB', '8 Dimensi Profil Lulusan', 'Pembelajaran Mendalam / Deep Learning', dan 'Kokurikuler lintas disiplin'; hindari istilah lama seperti 'PPDB', 'KOSP', atau 'P5').
- Jangan gunakan placeholder kosong yang malas; isi contoh realistis yang mudah disesuaikan oleh sekolah.`;

  const prompt = `Susun dokumen berikut:
- Jenis Dokumen: ${template.title} (${template.code})
- Bentuk Satuan Pendidikan: ${unitLabel}
- Nama Sekolah/Madrasah: ${identity.sekolah || "[Nama Sekolah]"}
- NPSN/NSM: ${identity.npsn || "-"}
- Dinas/Instansi Pembina: ${identity.dinas || "-"}
- ${leaderLabel}: ${identity.kepsek || identity.guru || "-"}
- Tahun Ajaran / Periode: ${tahunAjaran || identity.tahun || "2026/2027"}
- Nomor Surat/Dokumen (bila ada): ${nomorSurat || "421.2/   /" + new Date().getFullYear()}
- Judul / Perihal Spesifik: ${fokusJudul || template.title}
- Format Cetak Sasaran: Kertas ${paperLabel}, orientasi ${orientLabel}. ${
    orientation === "landscape"
      ? "Manfaatkan lebar halaman mendatar untuk menyajikan tabel program/matriks lengkap berkolom jelas."
      : "Susun paragraf dan tabel dengan kolom proporsional agar nyaman dibaca pada halaman tegak."
  }
- Tingkat Kedalaman: ${lengthHint}
${catatan ? `- Catatan & Fokus Khusus dari ${leaderLabel}: ${catatan}` : ""}${rosterBlock}

Panduan isi:
${template.guide}

Pastikan seluruh bab/bagian dari awal hingga Penutup tertulis tuntas dan tertata rapi siap dicetak.`;

  return { system, prompt };
}

// ======================= 18 EXCEL SIAP PAKAI =======================

export interface KepsekExcelTemplate {
  id: string;
  title: string;
  category: "GTK & Piket" | "Program & Supervisi" | "Surat & Aset" | "Keuangan & Siswa";
  summary: string;
  columns: string[];
  sampleRows: string[][];
}

export const KEPSEK_EXCEL_TEMPLATES: KepsekExcelTemplate[] = [
  {
    id: "kehadiran_guru",
    title: "Rekap Kehadiran Guru",
    category: "GTK & Piket",
    summary: "Rekap hadir, sakit, izin, alpa, dan persentase kehadiran bulanan GTK.",
    columns: ["No", "Nama Guru / Tendik", "NIP / NUPTK", "Jabatan", "Hadir", "Sakit", "Izin", "Alpa", "Persentase (%)", "Keterangan"],
    sampleRows: [
      ["1", "Budi Santoso, S.Pd.", "198501012010011001", "Guru Kelas IV", "22", "0", "0", "0", "100", "Tepat waktu"],
      ["2", "Siti Rahmawati, S.Pd.", "199002142015022002", "Guru Kelas II", "21", "1", "0", "0", "95", "Surat dokter"],
    ],
  },
  {
    id: "database_gtk",
    title: "Database Guru & Tendik",
    category: "GTK & Piket",
    summary: "Data induk kepegawaian, pendidikan, sertifikasi, dan nomor kontak GTK.",
    columns: ["No", "Nama Lengkap & Gelar", "L/P", "NIP / NIY", "NUPTK", "Status Kepegawaian", "Pangkat / Golongan", "Tugas Utama", "Pendidikan", "Sertifikasi", "No. HP"],
    sampleRows: [
      ["1", "Drs. Ahmad Hidayat", "L", "196805121993031004", "4844746648200012", "PNS", "IV/a", "Kepala Sekolah", "S1", "Sudah", "0812xxxxxxxx"],
      ["2", "Dewi Anggraini, S.Pd.", "P", "199207082019032008", "2040770671230042", "PPPK", "Golongan IX", "Guru Kelas I", "S1", "Proses", "0813xxxxxxxx"],
    ],
  },
  {
    id: "jadwal_piket",
    title: "Jadwal & Monitoring Piket",
    category: "GTK & Piket",
    summary: "Pembagian tugas piket harian guru serta catatan ketertiban pagi/pulang.",
    columns: ["No", "Hari", "Petugas Piket 1", "Petugas Piket 2", "Jam Hadir", "Kejadian Penting", "Tindak Lanjut", "Paraf Kepsek"],
    sampleRows: [
      ["1", "Senin", "Guru Kelas I", "Guru PJOK", "06.45", "Semua kelas kondusif", "Lanjutkan", ""],
      ["2", "Selasa", "Guru Kelas II", "Guru PAI", "06.45", "2 siswa terlambat", "Pembinaan ringan", ""],
    ],
  },
  {
    id: "pembagian_jp",
    title: "Daftar Pembagian Jam Mengajar",
    category: "GTK & Piket",
    summary: "Rekap beban jam tatap muka (JTM) dan tugas tambahan tiap guru per minggu.",
    columns: ["No", "Nama Guru", "Mata Pelajaran", "Kelas", "Jumlah Jam/Minggu", "Tugas Tambahan", "Ekuivalensi JP", "Total JP"],
    sampleRows: [
      ["1", "Budi Santoso, S.Pd.", "Guru Kelas", "IV-A", "24", "Wali Kelas IV-A", "2", "26"],
      ["2", "Rizal Mahendra, S.Pd.", "PJOK", "I–VI", "24", "Pembina Olahraga", "2", "26"],
    ],
  },
  {
    id: "program_tindak_lanjut",
    title: "Program Kerja & Tindak Lanjut",
    category: "Program & Supervisi",
    summary: "Pemantauan progres program kerja tahunan, kendala, dan rencana tindak lanjut.",
    columns: ["No", "Nama Program", "Bidang/SNP", "Jadwal", "Penanggung Jawab", "Target", "Status", "Kendala", "Tindak Lanjut"],
    sampleRows: [
      ["1", "Workshop Perangkat Ajar", "Tendik", "Juli 2026", "Waka Kurikulum", "100% guru ikut", "Selesai", "-", "Arsipkan daftar hadir"],
      ["2", "Revitalisasi Pojok Baca", "Sarpras", "Agustus 2026", "Pustakawan", "6 kelas aktif", "Berjalan", "Rak kurang 2", "Ajukan di RKAS"],
    ],
  },
  {
    id: "rekap_supervisi",
    title: "Rekap Supervisi Guru",
    category: "Program & Supervisi",
    summary: "Catatan hasil supervisi perencanaan, pelaksanaan, dan umpan balik guru.",
    columns: ["No", "Nama Guru", "Kelas / Mapel", "Tanggal", "Nilai Perencanaan", "Nilai Pelaksanaan", "Rata-rata", "Kategori", "Tindak Lanjut"],
    sampleRows: [
      ["1", "Siti Rahmawati, S.Pd.", "II / Tematik", "15/09/2026", "88", "86", "87", "Baik", "Pertahankan media konkret"],
      ["2", "Dewi Anggraini, S.Pd.", "I / B. Indonesia", "18/09/2026", "90", "92", "91", "Sangat Baik", "Berbagi praktik baik di KKG"],
    ],
  },
  {
    id: "rekap_pkks",
    title: "Rekap Penilaian Kinerja (PKKS/PKKM)",
    category: "Program & Supervisi",
    summary: "Daftar cek kelengkapan bukti fisik dan skor sementara tiap komponen kinerja.",
    columns: ["No", "Komponen Kinerja", "Indikator", "Bukti Fisik", "Penanggung Jawab", "Status Berkas", "Skor (1-4)", "Catatan"],
    sampleRows: [
      ["1", "Manajerial", "Dokumen RKT & RKJM", "Buku RKT disahkan", "Kepala Sekolah", "Lengkap", "4", "Siap verifikasi"],
      ["2", "Supervisi GTK", "Jadwal & hasil supervisi", "Rekap & instrumen", "Tim Kurikulum", "Proses", "3", "Lengkapi foto kegiatan"],
    ],
  },
  {
    id: "buku_tamu_pengawas",
    title: "Buku Tamu & Kunjungan Pengawas",
    category: "Program & Supervisi",
    summary: "Catatan kunjungan dinas, pengawas pembina, komite, atau orang tua.",
    columns: ["No", "Tanggal", "Nama Tamu", "Instansi / Alamat", "Keperluan", "Diterima Oleh", "Pesan / Saran", "Paraf"],
    sampleRows: [
      ["1", "10/09/2026", "Drs. H. Sudirman", "Pengawas SD", "Monitoring KSP", "Kepala Sekolah", "Lengkapi jadwal kokurikuler & KSP", ""],
    ],
  },
  {
    id: "surat_masuk_keluar",
    title: "Register Surat Masuk / Keluar",
    category: "Surat & Aset",
    summary: "Buku agenda pengendalian surat masuk dan surat keluar resmi sekolah.",
    columns: ["No", "Jenis", "Tanggal Surat", "Nomor Surat", "Asal / Tujuan", "Perihal", "Disposisi / File", "Keterangan"],
    sampleRows: [
      ["1", "Masuk", "05/09/2026", "005/120/Dindik", "Dinas Pendidikan", "Undangan Rapat Kepala Sekolah", "Arsip Map A", "Dihadiri"],
      ["2", "Keluar", "07/09/2026", "421.2/045/SDN/2026", "Wali Murid", "Pemberitahuan STS", "Arsip Map B", "Sudah dibagikan"],
    ],
  },
  {
    id: "agenda_rapat",
    title: "Agenda & Daftar Rapat Sekolah",
    category: "Surat & Aset",
    summary: "Arsip jadwal rapat dewan guru/komite, peserta, dan ringkasan keputusan.",
    columns: ["No", "Tanggal", "Nama Rapat", "Tempat", "Pimpinan Rapat", "Jumlah Hadir", "Keputusan Utama", "Status Tindak Lanjut"],
    sampleRows: [
      ["1", "12/09/2026", "Rapat Persiapan STS", "Ruang Guru", "Kepala Sekolah", "14", "Jadwal & pengawas disepakati", "Berjalan"],
    ],
  },
  {
    id: "inventaris_aset",
    title: "Inventaris & Aset Sekolah",
    category: "Surat & Aset",
    summary: "Daftar barang modal, ruang penyimpanan, kondisi baik/rusak, dan tahun perolehan.",
    columns: ["No", "Kode Barang", "Nama Barang", "Merk / Spesifikasi", "Jumlah", "Tahun", "Sumber Dana", "Lokasi Ruang", "Kondisi"],
    sampleRows: [
      ["1", "INV-001", "Proyektor LCD", "Epson EB-E500", "2", "2024", "BOS", "Ruang Guru", "Baik"],
      ["2", "INV-002", "Meja Siswa", "Kayu Jati Lokal", "120", "2022", "DAK", "Kelas 1–6", "Baik (3 perlu baut)"],
    ],
  },
  {
    id: "pemeliharaan_sarpras",
    title: "Jadwal Pemeliharaan Sarpras",
    category: "Surat & Aset",
    summary: "Monitoring perbaikan ringan gedung, sanitasi, listrik, dan peralatan belajar.",
    columns: ["No", "Tanggal Lapor", "Objek / Ruang", "Kerusakan", "Prioritas", "Estimasi Biaya", "Pelaksana", "Status"],
    sampleRows: [
      ["1", "08/09/2026", "Toilet Siswa Barat", "Kran air bocor", "Tinggi", "150000", "Penjaga Sekolah", "Selesai"],
    ],
  },
  {
    id: "monitoring_anggaran",
    title: "Monitoring Anggaran (BOS / RKAS)",
    category: "Keuangan & Siswa",
    summary: "Pemantauan pagu anggaran, realisasi belanja, sisa saldo, dan status SPJ.",
    columns: ["No", "Kode Kegiatan", "Uraian Belanja", "Pagu (Rp)", "Realisasi (Rp)", "Sisa (Rp)", "Triwulan", "Status SPJ", "Catatan"],
    sampleRows: [
      ["1", "03.03.01", "Belanja ATK & Kertas", "4500000", "3200000", "1300000", "TW 3", "Lengkap", "Nota tersimpan"],
      ["2", "05.05.02", "Pengembangan Perpustakaan", "8000000", "5500000", "2500000", "TW 3", "Proses", "Tunggu buku tahap 2"],
    ],
  },
  {
    id: "rekap_kegiatan_siswa",
    title: "Rekap Kegiatan & Kesiswaan",
    category: "Keuangan & Siswa",
    summary: "Catatan pelaksanaan lomba, upacara, peringatan hari besar, dan prestasi siswa.",
    columns: ["No", "Tanggal", "Nama Kegiatan", "Tingkat", "Jumlah Peserta", "Pendamping", "Hasil / Prestasi", "Dokumentasi"],
    sampleRows: [
      ["1", "17/08/2026", "Upacara & Lomba HUT RI", "Sekolah", "180", "Semua Guru", "Berjalan meriah", "Foto di Drive"],
    ],
  },
  {
    id: "spmb_data",
    title: "Data Penerimaan Murid Baru (SPMB/PMBM)",
    category: "Keuangan & Siswa",
    summary: "Rekap pendaftar baru lengkap dengan jalur, verifikasi berkas, dan status diterima.",
    columns: ["No", "No. Daftar", "Nama Calon Murid", "L/P", "Tgl Lahir", "Nama Orang Tua", "Jalur", "Berkas", "Status", "No. HP"],
    sampleRows: [
      ["1", "SPMB-001", "Aisyah Putri", "P", "12/04/2020", "Hendra Wijaya", "Domisili", "Lengkap", "Diterima", "0812xxxxxxxx"],
    ],
  },
  {
    id: "absensi_siswa",
    title: "Rekap Absensi Siswa per Kelas",
    category: "Keuangan & Siswa",
    summary: "Rangkuman bulanan jumlah siswa, sakit, izin, alpa, dan persentase per rombel.",
    columns: ["No", "Kelas / Rombel", "Wali Kelas", "Jml L", "Jml P", "Total Siswa", "Sakit", "Izin", "Alpa", "Kehadiran (%)"],
    sampleRows: [
      ["1", "Kelas I-A", "Dewi Anggraini, S.Pd.", "14", "14", "28", "4", "2", "0", "99"],
      ["2", "Kelas II-A", "Siti Rahmawati, S.Pd.", "15", "13", "28", "3", "1", "1", "98"],
    ],
  },
  {
    id: "monitoring_ekskul",
    title: "Monitoring Ekstrakurikuler",
    category: "Keuangan & Siswa",
    summary: "Daftar kegiatan ekstrakurikuler, jadwal latihan, pembina, dan jumlah peserta.",
    columns: ["No", "Nama Ekskul", "Pembina", "Hari & Jam", "Jumlah Peserta", "Kehadiran Rata-rata", "Catatan / Prestasi"],
    sampleRows: [
      ["1", "Pramuka", "Kak Hendra", "Jumat 14.00", "45", "92%", "Persiapan lomba jambore"],
      ["2", "Dokter Kecil / UKS", "Bu Rina", "Sabtu 08.00", "16", "95%", "Aktif tiap upacara"],
    ],
  },
  {
    id: "catatan_uks",
    title: "Catatan UKS & Layanan Siswa",
    category: "Keuangan & Siswa",
    summary: "Buku kunjungan UKS, keluhan ringan, tindakan pertolongan, dan pemberitahuan orang tua.",
    columns: ["No", "Tanggal", "Nama Siswa", "Kelas", "Keluhan", "Tindakan Awal", "Hubungi Ortu", "Petugas"],
    sampleRows: [
      ["1", "14/09/2026", "Dimas Pratama", "IV-A", "Lutut lecet saat lari", "Cuci air & plester", "Sudah diinfo", "Bu Rina"],
    ],
  },
];

export interface KepsekExcelStore {
  [templateId: string]: {
    rows: string[][];
    updatedAt: string;
  };
}

export const KEPSEK_EXCEL_STORAGE_KEY = "lentera_kepsek_excel_v1";

export function loadKepsekExcelStore(): KepsekExcelStore {
  try {
    const raw = localStorage.getItem(KEPSEK_EXCEL_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? (parsed as KepsekExcelStore) : {};
  } catch {
    return {};
  }
}

export function saveKepsekExcelStore(store: KepsekExcelStore): void {
  try {
    localStorage.setItem(KEPSEK_EXCEL_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors
  }
}

function buildKepsekWorkbook(
  template: KepsekExcelTemplate,
  rows: string[][],
  schoolName?: string,
  leaderName?: string
): { wb: XLSX.WorkBook; fileName: string } {
  const safeSchool = (schoolName || "SATUAN PENDIDIKAN").toUpperCase();
  const sheetData: string[][] = [
    [template.title.toUpperCase()],
    [safeSchool, "", `Tanggal: ${new Date().toLocaleDateString("id-ID")}`],
    ...(leaderName ? [[`Kepala: ${leaderName}`]] : []),
    [],
    template.columns,
    ...rows,
  ];
  const ws = XLSX.utils.aoa_to_sheet(sheetData);
  ws["!cols"] = template.columns.map((col) => ({
    wch: Math.max(12, Math.min(34, col.length + 8)),
  }));
  const wb = XLSX.utils.book_new();
  const sheetName = template.title.replace(/[:\\/?*\[\]]/g, " ").slice(0, 30) || "Data";
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  const fileName = `${template.id}_${new Date().toISOString().slice(0, 10)}.xlsx`;
  return { wb, fileName };
}

export function buildKepsekXlsxArrayBuffer(
  template: KepsekExcelTemplate,
  rows: string[][],
  schoolName?: string,
  leaderName?: string
): { buffer: ArrayBuffer; fileName: string } {
  const { wb, fileName } = buildKepsekWorkbook(template, rows, schoolName, leaderName);
  const buffer = XLSX.write(wb, { bookType: "xlsx", type: "array" }) as ArrayBuffer;
  return { buffer, fileName };
}

export function downloadKepsekXlsx(
  template: KepsekExcelTemplate,
  rows: string[][],
  schoolName?: string,
  leaderName?: string
): void {
  const { wb, fileName } = buildKepsekWorkbook(template, rows, schoolName, leaderName);
  XLSX.writeFile(wb, fileName);
}
