import { MateriLabId } from "../types";

export const PJOK_MAPEL_LABEL = "Pendidikan Jasmani, Olahraga, dan Kesehatan (PJOK)";

export type PjokSubView = "materi" | "lab" | "slide" | "postur" | "timer" | "nilai";

export interface PjokTopicItem {
  id: string;
  kelas: number;
  fase: "A" | "B" | "C";
  elemen: string;
  title: string;
  ringkasan: string;
  durasi: string;
  peralatan: string;
  labId?: Exclude<MateriLabId, "none">;
  labLabel?: string;
  isCustom?: boolean;
}

export const PJOK_TOPICS: PjokTopicItem[] = [
  // Kelas 1 (Fase A)
  {
    id: "k1_lokomotor",
    kelas: 1,
    fase: "A",
    elemen: "Terampil Bergerak",
    title: "Gerak Dasar Lokomotor (Berjalan, Berlari, Melompat)",
    ringkasan: "Variasi berjalan lurus/zig-zag, berlari pelan, dan melompat melewati rintangan rendah dengan aman.",
    durasi: "3 × 35 menit",
    peralatan: "Peluit, kun/kerucut, tali pembatas",
    labId: "gerak_dasar",
    labLabel: "Pola Gerak Dasar 3D",
  },
  {
    id: "k1_nonlokomotor",
    kelas: 1,
    fase: "A",
    elemen: "Terampil Bergerak",
    title: "Gerak Dasar Non-Lokomotor (Mengayun, Menekuk, Memutar)",
    ringkasan: "Latihan keseimbangan dan kelenturan di tempat sambil mengikuti irama hitungan sederhana.",
    durasi: "3 × 35 menit",
    peralatan: "Matras tipis, peluit",
    labId: "gerak_dasar",
    labLabel: "Pola Gerak Dasar 3D",
  },
  {
    id: "k1_manipulatif",
    kelas: 1,
    fase: "A",
    elemen: "Terampil Bergerak",
    title: "Gerak Manipulatif Sederhana (Melempar & Menangkap Bola)",
    ringkasan: "Menggelindingkan, melempar lambung, dan menangkap bola besar/kecil berpasangan.",
    durasi: "3 × 35 menit",
    peralatan: "Bola karet lembut, keranjang sasaran",
    labId: "pjok_permainan",
    labLabel: "Permainan & Olahraga",
  },
  {
    id: "k1_tubuh",
    kelas: 1,
    fase: "A",
    elemen: "Memilih Hidup yang Menyehatkan",
    title: "Mengenal Bagian Tubuh dan Kebersihan Diri",
    ringkasan: "Menjaga kebersihan tangan, gigi, pakaian olahraga, serta bagian tubuh yang boleh dan tidak boleh disentuh.",
    durasi: "2 × 35 menit",
    peralatan: "Poster tubuh, sabun cuci tangan",
    labId: "pjok_kebugaran",
    labLabel: "Kebugaran & Kesehatan",
  },

  // Kelas 2 (Fase A)
  {
    id: "k2_keseimbangan",
    kelas: 2,
    fase: "A",
    elemen: "Terampil Bergerak",
    title: "Senam Lantai Dasar & Keseimbangan Tubuh",
    ringkasan: "Sikap kapal terbang, berdiri satu kaki, berjalan di garis lurus, dan berguling ke samping di matras.",
    durasi: "3 × 35 menit",
    peralatan: "Matras senam, lakban lantai",
    labId: "gerak_dasar",
    labLabel: "Pola Gerak Dasar 3D",
  },
  {
    id: "k2_berirama",
    kelas: 2,
    fase: "A",
    elemen: "Terampil Bergerak",
    title: "Gerak Berirama dengan Ketukan dan Lagu Anak",
    ringkasan: "Menyesuaikan langkah kaki dan ayunan lengan dengan hitungan 1–8 serta tempo lagu ceria.",
    durasi: "3 × 35 menit",
    peralatan: "Speaker portabel, area datar",
    labId: "gerak_dasar",
    labLabel: "Pola Gerak Dasar 3D",
  },
  {
    id: "k2_permainan",
    kelas: 2,
    fase: "A",
    elemen: "Belajar Melalui Gerak",
    title: "Permainan Tradisional & Kerja Sama Tim",
    ringkasan: "Permainan kucing-tikus, estafet bola, dan gobak sodor sederhana untuk melatih sportivitas.",
    durasi: "3 × 35 menit",
    peralatan: "Kun, kapur lapangan, bola lembut",
    labId: "pjok_permainan",
    labLabel: "Permainan & Olahraga",
  },
  {
    id: "k2_lingkungan",
    kelas: 2,
    fase: "A",
    elemen: "Memilih Hidup yang Menyehatkan",
    title: "Makanan Bergizi & Menjaga Kebersihan Lingkungan Sekolah",
    ringkasan: "Memilih bekal sehat, rutin minum air putih, dan merapikan kembali peralatan olahraga setelah dipakai.",
    durasi: "2 × 35 menit",
    peralatan: "Kartu gambar makanan sehat",
    labId: "pjok_kebugaran",
    labLabel: "Kebugaran & Kesehatan",
  },

  // Kelas 3 (Fase B)
  {
    id: "k3_kombinasi_lokomotor",
    kelas: 3,
    fase: "B",
    elemen: "Terampil Bergerak",
    title: "Kombinasi Gerak Dasar Lokomotor, Non-Lokomotor & Manipulatif",
    ringkasan: "Merangkai lari, melompat, lalu melempar atau menendang bola ke target secara terkontrol.",
    durasi: "3 × 35 menit",
    peralatan: "Bola sepak ringan, kun, target gawang mini",
    labId: "gerak_dasar",
    labLabel: "Pola Gerak Dasar 3D",
  },
  {
    id: "k3_kasti",
    kelas: 3,
    fase: "B",
    elemen: "Belajar Melalui Gerak",
    title: "Permainan Bola Kecil (Kasti & Rounders Mini)",
    ringkasan: "Teknik melempar menyusur tanah, menangkap bola lambung, memukul bola, dan lari ke pos.",
    durasi: "4 × 35 menit",
    peralatan: "Bola kasti/tenis, pemukul kayu, base",
    labId: "pjok_permainan",
    labLabel: "Permainan & Olahraga",
  },
  {
    id: "k3_kebugaran_awal",
    kelas: 3,
    fase: "B",
    elemen: "Bergaya Hidup Aktif",
    title: "Kebugaran Jasmani: Istirahat, Daya Tahan & Kelincahan",
    ringkasan: "Mengenal tanda kelelahan, pentingnya waktu tidur, serta lari bolak-balik jarak pendek.",
    durasi: "3 × 35 menit",
    peralatan: "Stopwatch, kun jarak 5–10 m",
    labId: "pjok_kebugaran",
    labLabel: "Kebugaran & Kesehatan",
  },
  {
    id: "k3_istirahat",
    kelas: 3,
    fase: "B",
    elemen: "Memilih Hidup yang Menyehatkan",
    title: "Waktu Istirahat, Tidur Cukup & Pengisian Waktu Luang Sehat",
    ringkasan: "Menyusun jadwal tidur dan aktivitas fisik harian yang seimbang tanpa berlebihan bermain gawai.",
    durasi: "2 × 35 menit",
    peralatan: "Lembar jurnal aktivitas harian",
    labId: "pjok_kebugaran",
    labLabel: "Kebugaran & Kesehatan",
  },

  // Kelas 4 (Fase B)
  {
    id: "k4_sepakbola",
    kelas: 4,
    fase: "B",
    elemen: "Terampil Bergerak",
    title: "Permainan Invasi: Sepak Bola Mini (Passing & Menggiring)",
    ringkasan: "Menendang dan menghentikan bola dengan kaki bagian dalam serta menggiring melewati kun.",
    durasi: "4 × 35 menit",
    peralatan: "Bola sepak ukuran 4, kun, rompi tim",
    labId: "pjok_permainan",
    labLabel: "Permainan & Olahraga",
  },
  {
    id: "k4_voli_mini",
    kelas: 4,
    fase: "B",
    elemen: "Belajar Melalui Gerak",
    title: "Permainan Net: Bola Voli Mini (Passing Bawah)",
    ringkasan: "Sikap kuda-kuda, posisi lengan lurus rapat, dan memantulkan bola voli ringan melewati net rendah.",
    durasi: "4 × 35 menit",
    peralatan: "Bola voli ringan/spons, net/tali",
    labId: "pjok_permainan",
    labLabel: "Permainan & Olahraga",
  },
  {
    id: "k4_silat_dasar",
    kelas: 4,
    fase: "B",
    elemen: "Terampil Bergerak",
    title: "Bela Diri Pencak Silat: Kuda-Kuda & Sikap Pasang",
    ringkasan: "Kuda-kuda depan, tengah, samping, serta pola langkah dasar untuk melatih keseimbangan dan fokus.",
    durasi: "3 × 35 menit",
    peralatan: "Matras atau lapangan rata",
    labId: "pjok_pencak_silat",
    labLabel: "Pencak Silat 3D",
  },
  {
    id: "k4_p3k_luka",
    kelas: 4,
    fase: "B",
    elemen: "Memilih Hidup yang Menyehatkan",
    title: "Penanganan Cidera Ringan & Keselamatan di Lapangan",
    ringkasan: "Langkah dasar saat lecet, memar, kram ringan, dan kapan harus segera melapor kepada guru/UKS.",
    durasi: "2 × 35 menit",
    peralatan: "Kotak P3K peraga, perban, es kompres",
    labId: "pjok_kebugaran",
    labLabel: "Kebugaran & Kesehatan",
  },

  // Kelas 5 (Fase C)
  {
    id: "k5_basket_mini",
    kelas: 5,
    fase: "C",
    elemen: "Terampil Bergerak",
    title: "Permainan Invasi: Bola Basket Mini (Dribble & Chest Pass)",
    ringkasan: "Memantulkan bola terkontrol, operan dada/pantul berpasangan, dan lemparan sasaran ke ring.",
    durasi: "4 × 35 menit",
    peralatan: "Bola basket ukuran 5, kun, ring",
    labId: "pjok_permainan",
    labLabel: "Permainan & Olahraga",
  },
  {
    id: "k5_atletik",
    kelas: 5,
    fase: "C",
    elemen: "Terampil Bergerak",
    title: "Atletik Dasar: Start Jongkok, Lari Jarak Pendek & Lompat Jauh",
    ringkasan: "Aba-aba bersedia-siap-ya, ayunan lengan saat sprint, tumpuan satu kaki, dan mendarat aman.",
    durasi: "4 × 35 menit",
    peralatan: "Stopwatch, peluit, meteran, bak pasir/matras",
    labId: "gerak_dasar",
    labLabel: "Pola Gerak Dasar 3D",
  },
  {
    id: "k5_silat_serang",
    kelas: 5,
    fase: "C",
    elemen: "Terampil Bergerak",
    title: "Pencak Silat: Pukulan, Tendangan & Tangkisan Dasar",
    ringkasan: "Rangkaian gerak pukulan lurus, tendangan depan/samping, dan tangkisan terkontrol tanpa kontak keras.",
    durasi: "3 × 35 menit",
    peralatan: "Area lapangan rata, peluit",
    labId: "pjok_pencak_silat",
    labLabel: "Pencak Silat 3D",
  },
  {
    id: "k5_kebugaran_jantung",
    kelas: 5,
    fase: "C",
    elemen: "Bergaya Hidup Aktif",
    title: "Pengukuran Denyut Nadi & Daya Tahan Jantung Paru",
    ringkasan: "Cara menghitung denyut nadi sebelum/sesudah aktivitas fisik serta menyusun latihan sirkuit ringan.",
    durasi: "3 × 35 menit",
    peralatan: "Stopwatch, lembar catatan nadi",
    labId: "pjok_kebugaran",
    labLabel: "Kebugaran & Kesehatan",
  },

  // Kelas 6 (Fase C)
  {
    id: "k6_voli_lanjut",
    kelas: 6,
    fase: "C",
    elemen: "Belajar Melalui Gerak",
    title: "Permainan Net Lanjut: Bola Voli & Bulu Tangkis Mini",
    ringkasan: "Servis bawah, passing atas/bawah terarah, strategi posisi lapangan, dan peran wasit sederhana.",
    durasi: "4 × 35 menit",
    peralatan: "Bola voli/raket & kok, net, peluit",
    labId: "pjok_permainan",
    labLabel: "Permainan & Olahraga",
  },
  {
    id: "k6_senam_lantai",
    kelas: 6,
    fase: "C",
    elemen: "Terampil Bergerak",
    title: "Senam Lantai: Guling Depan, Guling Belakang & Meroda Dasar",
    ringkasan: "Prosedur keselamatan leher/punggung, teknik awalan-tumpuan-akhiran di atas matras dengan pengawasan.",
    durasi: "4 × 35 menit",
    peralatan: "Matras senam tebal",
    labId: "gerak_dasar",
    labLabel: "Pola Gerak Dasar 3D",
  },
  {
    id: "k6_silat_rangkaian",
    kelas: 6,
    fase: "C",
    elemen: "Belajar Melalui Gerak",
    title: "Pencak Silat: Jurus Tunggal Dasar & Nilai Sportivitas",
    ringkasan: "Merangkai sikap awal, kuda-kuda, pukulan, tangkisan, dan elakan secara harmonis dan berirama.",
    durasi: "3 × 35 menit",
    peralatan: "Lapangan rata / aula sekolah",
    labId: "pjok_pencak_silat",
    labLabel: "Pencak Silat 3D",
  },
  {
    id: "k6_bahaya_zat",
    kelas: 6,
    fase: "C",
    elemen: "Memilih Hidup yang Menyehatkan",
    title: "Bahaya Rokok, Minuman Beralkohol & NAPZA serta Kesehatan Reproduksi",
    ringkasan: "Edukasi pencegahan risiko kesehatan usia dini, keberanian berkata tidak, dan menjaga diri sendiri.",
    durasi: "2 × 35 menit",
    peralatan: "Slide edukasi, lembar diskusi",
    labId: "pjok_kebugaran",
    labLabel: "Kebugaran & Kesehatan",
  },
];

export interface PjokChecklistStep {
  id: string;
  label: string;
  detail: string;
  durationLabel: string;
}

export const PJOK_WARMUP_STEPS: PjokChecklistStep[] = [
  { id: "w1", label: "Baris & Cek Kesiapan", detail: "Sepatu terikat, area aman, siswa dalam kondisi sehat", durationLabel: "30 dtk" },
  { id: "w2", label: "Peregangan Leher & Bahu", detail: "Tengok kanan-kiri, putar bahu depan-belakang (2×8)", durationLabel: "60 dtk" },
  { id: "w3", label: "Lengan, Pergelangan & Pinggang", detail: "Rentang tangan, putar pinggang perlahan (2×8)", durationLabel: "60 dtk" },
  { id: "w4", label: "Lutut & Pergelangan Kaki", detail: "Tekuk lutut ringan, putar engkel kanan-kiri (2×8)", durationLabel: "60 dtk" },
  { id: "w5", label: "Jogging & Pemanasan Dinamis", detail: "Lari santai keliling lapangan, skipping ringan, angkat lutut", durationLabel: "90 dtk" },
];

export const PJOK_COOLDOWN_STEPS: PjokChecklistStep[] = [
  { id: "c1", label: "Jalan Santai Penurunan Nadi", detail: "Berjalan pelan keliling area sambil mengatur napas hidung-mulut", durationLabel: "60 dtk" },
  { id: "c2", label: "Peregangan Statis Kaki & Punggung", detail: "Tahan tarikan paha, betis, dan lengan tanpa memantul", durationLabel: "90 dtk" },
  { id: "c3", label: "Refleksi & Minum Air", detail: "Ulasan singkat kegiatan hari ini dan rapikan alat olahraga", durationLabel: "30 dtk" },
];

export interface PjokRubricStudentRow {
  id: string;
  nama: string;
  sikapAwal: number; // 1-4
  pelaksanaan: number; // 1-4
  sikapAkhir: number; // 1-4
  sportivitas: number; // 1-4
  catatan: string;
}

export interface PjokRubricSheet {
  id: string;
  kelas: number;
  aktivitas: string;
  tanggal: string;
  rows: PjokRubricStudentRow[];
}

export function computePjokScore(row: PjokRubricStudentRow): number {
  const sum =
    clampScore(row.sikapAwal) +
    clampScore(row.pelaksanaan) +
    clampScore(row.sikapAkhir) +
    clampScore(row.sportivitas);
  return Math.round((sum / 16) * 100);
}

export function clampScore(val: number): number {
  if (!Number.isFinite(val)) return 1;
  return Math.min(4, Math.max(1, Math.round(val)));
}

export function getPjokPredikat(score: number): {
  label: string;
  textCls: string;
} {
  if (score >= 88) return { label: "Sangat Baik", textCls: "text-emerald-300" };
  if (score >= 75) return { label: "Baik", textCls: "text-sky-brand" };
  if (score >= 60) return { label: "Cukup", textCls: "text-amber-300" };
  return { label: "Perlu Bimbingan", textCls: "text-danger" };
}

export const PJOK_RUBRIC_STORAGE_KEY = "lentera_pjok_rubric_sheets_v1";

export function loadPjokRubricSheets(): PjokRubricSheet[] {
  try {
    const raw = localStorage.getItem(PJOK_RUBRIC_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, 40);
  } catch {
    return [];
  }
}

export function savePjokRubricSheets(sheets: PjokRubricSheet[]): void {
  try {
    localStorage.setItem(PJOK_RUBRIC_STORAGE_KEY, JSON.stringify(sheets.slice(0, 40)));
  } catch {
    // Ignore storage quota errors
  }
}

export const PJOK_CUSTOM_TOPICS_KEY = "lentera_pjok_custom_topics_v1";
export const PJOK_HIDDEN_TOPICS_KEY = "lentera_pjok_hidden_topics_v1";

export const PJOK_ELEMEN_OPTIONS = [
  "Terampil Bergerak",
  "Belajar Melalui Gerak",
  "Bergaya Hidup Aktif",
  "Memilih Hidup yang Menyehatkan",
] as const;

export function pjokFaseOf(kelas: number): "A" | "B" | "C" {
  if (kelas <= 2) return "A";
  if (kelas <= 4) return "B";
  return "C";
}

function loadCustomPjokTopics(): PjokTopicItem[] {
  try {
    const raw = localStorage.getItem(PJOK_CUSTOM_TOPICS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PjokTopicItem[]) : [];
  } catch {
    return [];
  }
}

function saveCustomPjokTopics(list: PjokTopicItem[]): void {
  try {
    localStorage.setItem(PJOK_CUSTOM_TOPICS_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadHiddenPjokTopicIds(): string[] {
  try {
    const raw = localStorage.getItem(PJOK_HIDDEN_TOPICS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

function saveHiddenPjokTopicIds(ids: string[]): void {
  try {
    localStorage.setItem(PJOK_HIDDEN_TOPICS_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadPjokTopics(): PjokTopicItem[] {
  const hiddenSet = new Set(loadHiddenPjokTopicIds());
  const custom = loadCustomPjokTopics().map((item) => ({ ...item, isCustom: true }));
  const builtIn = PJOK_TOPICS.filter((item) => !hiddenSet.has(item.id));
  return [...custom, ...builtIn];
}

export function addCustomPjokTopic(input: {
  kelas: number;
  elemen: string;
  title: string;
  ringkasan: string;
  durasi: string;
  peralatan: string;
}): { list: PjokTopicItem[]; created: PjokTopicItem } {
  const safeKelas = Math.min(6, Math.max(1, Math.round(input.kelas || 1)));
  const created: PjokTopicItem = {
    id: `pjok_custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    kelas: safeKelas,
    fase: pjokFaseOf(safeKelas),
    elemen: input.elemen.trim() || PJOK_ELEMEN_OPTIONS[0],
    title: input.title.trim(),
    ringkasan: input.ringkasan.trim() || "Materi pembelajaran PJOK.",
    durasi: input.durasi.trim() || "3 × 35 menit",
    peralatan: input.peralatan.trim() || "Peluit, lapangan/area aman",
    isCustom: true,
  };
  const custom = [created, ...loadCustomPjokTopics()];
  saveCustomPjokTopics(custom);
  return { list: loadPjokTopics(), created };
}

export function deletePjokTopic(id: string): PjokTopicItem[] {
  const custom = loadCustomPjokTopics();
  const isCustom = custom.some((item) => item.id === id);
  if (isCustom) {
    saveCustomPjokTopics(custom.filter((item) => item.id !== id));
  } else {
    const hidden = loadHiddenPjokTopicIds();
    if (!hidden.includes(id)) {
      saveHiddenPjokTopicIds([...hidden, id]);
    }
  }
  return loadPjokTopics();
}

export function restoreDefaultPjokTopics(): PjokTopicItem[] {
  saveHiddenPjokTopicIds([]);
  return loadPjokTopics();
}

