import {
  MateriAvatarStyle,
  MateriLabId,
  MateriPackage,
  MateriParams,
  MateriSceneLayout,
  MateriSlide,
  MateriSlideKind,
} from "../types";
import { safeImageDataUrl, safeHttpsUrl } from "./sanitize";
import { extractYouTubeId } from "./soalMedia";

export interface CuratedLabMeta {
  id: Exclude<MateriLabId, "none">;
  label: string;
  badge: "3D" | "Interaktif";
  mapel: string;
  kelasRange: string;
  kelasList: number[];
  description: string;
  keywords: string[];
}

export const CURATED_LABS: CuratedLabMeta[] = [
  {
    id: "tata_surya",
    label: "Tata Surya 3D",
    badge: "3D",
    mapel: "IPAS",
    kelasRange: "Kelas 5–6",
    kelasList: [5, 6],
    description:
      "Orbit 8 planet mengelilingi Matahari dalam 3D interaktif lengkap dengan Bumi-Bulan, cincin Saturnus, sabuk asteroid, dan fakta singkat tiap planet.",
    keywords: [
      "tata surya",
      "planet",
      "merkurius",
      "venus",
      "mars",
      "jupiter",
      "saturnus",
      "uranus",
      "neptunus",
      "rotasi bumi",
      "revolusi bumi",
      "orbit",
      "benda langit",
      "matahari dan planet",
    ],
  },
  {
    id: "bangun_ruang",
    label: "Lab Bangun Ruang 3D",
    badge: "3D",
    mapel: "Matematika",
    kelasRange: "Kelas 4–6",
    kelasList: [4, 5, 6],
    description:
      "Putar dan amati Kubus, Balok, Tabung, Kerucut, Limas, Prisma, dan Bola lengkap dengan rangka rusuk, titik sudut, mode tembus pandang, dan rumus volume/luas.",
    keywords: [
      "bangun ruang",
      "kubus",
      "balok",
      "tabung",
      "kerucut",
      "limas",
      "prisma",
      "bola",
      "volume",
      "titik sudut",
      "rusuk",
      "jaring-jaring",
      "geometri 3d",
    ],
  },
  {
    id: "siklus_air",
    label: "Siklus Air Interaktif",
    badge: "Interaktif",
    mapel: "IPAS",
    kelasRange: "Kelas 3–6",
    kelasList: [3, 4, 5, 6],
    description:
      "Diagram alur air yang bisa diklik per tahap: Evaporasi (Penguapan), Kondensasi (Pengembunan), Presipitasi (Hujan), dan Infiltrasi (Penyerapan).",
    keywords: [
      "siklus air",
      "daur air",
      "evaporasi",
      "kondensasi",
      "presipitasi",
      "infiltrasi",
      "terjadinya hujan",
      "proses hujan",
      "penguapan air",
    ],
  },
  {
    id: "pecahan_visual",
    label: "Pecahan Visual Interaktif",
    badge: "Interaktif",
    mapel: "Matematika",
    kelasRange: "Kelas 2–6",
    kelasList: [2, 3, 4, 5, 6],
    description:
      "Simulasi potongan pizza dan batang pecahan untuk membandingkan dua pecahan, melihat desimal, serta persen secara langsung.",
    keywords: [
      "pecahan",
      "pembilang",
      "penyebut",
      "senilai",
      "desimal",
      "persen",
      "setengah",
      "seperempat",
      "perbandingan pecahan",
    ],
  },
  {
    id: "rantai_makanan",
    label: "Rantai Makanan Interaktif",
    badge: "Interaktif",
    mapel: "IPAS",
    kelasRange: "Kelas 4–6",
    kelasList: [4, 5, 6],
    description:
      "Simulasi alur energi Ekosistem Sawah & Laut beranimasi (Produsen → Konsumen → Pengurai) lengkap dengan uji dampak jika salah satu makhluk hidup punah.",
    keywords: [
      "rantai makanan",
      "jaring-jaring makanan",
      "jaring makanan",
      "ekosistem sawah",
      "ekosistem laut",
      "produsen",
      "konsumen",
      "pengurai",
      "dekomposer",
    ],
  },
  {
    id: "ekosistem_air",
    label: "Ekosistem Air Interaktif",
    badge: "Interaktif",
    mapel: "IPAS",
    kelasRange: "Kelas 3–6",
    kelasList: [3, 4, 5, 6],
    description:
      "Penampang kolam/sungai beranimasi: ikan berenang, capung terbang, gelembung oksigen, tumbuhan air bergoyang, filter Biotik/Abiotik, dan uji pencemaran air.",
    keywords: [
      "ekosistem air",
      "ekosistem kolam",
      "ekosistem sungai",
      "ekosistem danau",
      "biotik dan abiotik",
      "biotik abiotik",
      "komponen ekosistem air",
    ],
  },
  {
    id: "pancasila_interaktif",
    label: "Simbol & Nilai Pancasila",
    badge: "Interaktif",
    mapel: "Pendidikan Pancasila",
    kelasRange: "Kelas 1–6",
    kelasList: [1, 2, 3, 4, 5, 6],
    description:
      "Klik 5 lambang sila pada perisai Pancasila untuk mempelajari bunyi sila, makna lambang, contoh penerapan di sekolah/rumah, dan kuis cocokkan simbol.",
    keywords: [
      "pancasila",
      "garuda",
      "bintang",
      "rantai emas",
      "pohon beringin",
      "kepala banteng",
      "padi dan kapas",
      "sila pertama",
      "lambang sila",
      "nilai pancasila",
    ],
  },
  {
    id: "kalimat_spok",
    label: "Susun Kalimat S–P–O–K",
    badge: "Interaktif",
    mapel: "Bahasa Indonesia",
    kelasRange: "Kelas 2–6",
    kelasList: [2, 3, 4, 5, 6],
    description:
      "Susun balok warna-warni Subjek, Predikat, Objek, dan Keterangan menjadi kalimat efektif utuh dengan umpan balik langsung.",
    keywords: [
      "spok",
      "s-p-o-k",
      "subjek",
      "predikat",
      "objek",
      "keterangan",
      "kalimat efektif",
      "menyusun kalimat",
      "unsur kalimat",
      "pola kalimat",
    ],
  },
  {
    id: "gerak_dasar",
    label: "1. Pola Gerak Dasar 3D (PJOK)",
    badge: "3D",
    mapel: "PJOK",
    kelasRange: "Kelas 1–6",
    kelasList: [1, 2, 3, 4, 5, 6],
    description:
      "Panggung 3D layar penuh: Lokomotor (Berjalan, Berlari, Melompat 1 kaki, Meloncat 2 kaki), Non-Lokomotor (Mengayun), dan Manipulatif (Lempar Bola) lengkap dengan Modul, Video, Lab Gerak 0.5×, Narasi tenang, & Kuis.",
    keywords: [
      "lokomotor",
      "non-lokomotor",
      "non lokomotor",
      "manipulatif",
      "gerak dasar",
      "pola gerak",
      "berjalan",
      "berlari",
      "melompat",
      "meloncat",
    ],
  },
  {
    id: "pjok_permainan",
    label: "2. Permainan & Olahraga (PJOK)",
    badge: "Interaktif",
    mapel: "PJOK",
    kelasRange: "Kelas 1–6",
    kelasList: [1, 2, 3, 4, 5, 6],
    description:
      "Animasi lapangan & teknik bertahap Kelas I–III dan IV–VI: Bola Besar (Sepak Bola, Voli, Basket), Bola Kecil (Kasti, Rounders, Bulu Tangkis, Tenis Meja), Atletik, Senam Lantai & Irama, serta Aktivitas Air.",
    keywords: [
      "sepak bola",
      "bola voli",
      "bola basket",
      "bola besar",
      "bola kecil",
      "kasti",
      "rounders",
      "bulu tangkis",
      "tenis meja",
      "atletik",
      "senam lantai",
      "guling depan",
      "meroda",
      "gerak berirama",
      "aktivitas air",
      "renang",
      "permainan invasi",
    ],
  },
  {
    id: "pjok_kebugaran",
    label: "3. Kebugaran & Kesehatan (PJOK)",
    badge: "Interaktif",
    mapel: "PJOK",
    kelasRange: "Kelas 1–6",
    kelasList: [1, 2, 3, 4, 5, 6],
    description:
      "Simulasi kebugaran jasmani & kalkulator denyut nadi pribadi, Isi Piringku bergizi, kebersihan diri & reproduksi usia SD, penanganan cedera ringan, pencegahan penyakit, dan bahaya NAPZA/rokok.",
    keywords: [
      "kebugaran jasmani",
      "kebugaran",
      "denyut nadi",
      "kebersihan diri",
      "makanan bergizi",
      "isi piringku",
      "penyakit menular",
      "cedera ringan",
      "alat reproduksi",
      "napza",
      "bahaya rokok",
      "kesehatan jasmani",
    ],
  },
  {
    id: "pjok_pencak_silat",
    label: "4. Pencak Silat 3D (PJOK)",
    badge: "3D",
    mapel: "PJOK",
    kelasRange: "Kelas 4–6",
    kelasList: [4, 5, 6],
    description:
      "Karakter pesilat cilik SD 3D berseragam pangsi hitam & sabuk putih di gelanggang: Sikap Salam, Kuda-Kuda Tengah, Kuda-Kuda Depan, Pukulan Lurus, Tangkisan, Tendangan Depan, mode 0.5×, Narasi tenang, & Kuis.",
    keywords: [
      "pencak silat",
      "silat",
      "kuda-kuda",
      "kuda kuda",
      "tangkisan",
      "pukulan lurus",
      "tendangan lurus",
      "bela diri",
      "pangsi",
    ],
  },
  {
    id: "urutan_wudu",
    label: "Urutan Wudu Interaktif",
    badge: "Interaktif",
    mapel: "PAI",
    kelasRange: "Kelas 1–6",
    kelasList: [1, 2, 3, 4, 5, 6],
    description:
      "Panduan langkah wudu berurutan dengan penanda Rukun & Sunnah, jumlah basuhan, indikator progres animasi, dan catatan adab.",
    keywords: [
      "wudu",
      "wudhu",
      "rukun wudu",
      "tata cara wudu",
      "bersuci",
      "taharah",
      "thaharah",
      "niat wudu",
    ],
  },
];

export function getCuratedLabMeta(id: MateriLabId | undefined): CuratedLabMeta | null {
  if (!id || id === "none") return null;
  return CURATED_LABS.find((l) => l.id === id) || null;
}

/**
 * Strictly match a topic against curated labs so we NEVER show a mismatched 3D/animation.
 */
export function detectRecommendedLab(mapel: string, topik: string): MateriLabId {
  const haystack = `${mapel} ${topik}`.toLowerCase();
  for (const lab of CURATED_LABS) {
    if (lab.keywords.some((kw) => haystack.includes(kw))) {
      return lab.id;
    }
  }
  return "none";
}

export function isPhysicalMotionTopic(mapel: string, topik: string): boolean {
  const haystack = `${mapel} ${topik}`.toLowerCase();
  return /lokomotor|non[- ]?lokomotor|manipulatif|senam|lari|lompat|loncat|guling|tari|gerak dasar|pjok|olahraga|berenang|dribble|passing|shooting/.test(
    haystack
  );
}

const ALLOWED_SLIDE_KINDS = new Set<MateriSlideKind>([
  "cover",
  "tujuan",
  "materi",
  "contoh",
  "visual",
  "rangkuman",
  "kuis",
]);

function extractJsonBlock(rawText: string): string {
  const trimmed = rawText.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced && fenced[1]) return fenced[1].trim();
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

export function buildMateriPrompts(params: MateriParams): { system: string; prompt: string } {
  const recommended = detectRecommendedLab(params.mapel, params.topik);
  const labInfo = getCuratedLabMeta(recommended);
  const faseGuide =
    params.fase === "A"
      ? "Fase A (Kelas 1–2 SD): kalimat sangat pendek, ceria, konkret, maksimal 8–10 kata per poin."
      : params.fase === "B"
        ? "Fase B (Kelas 3–4 SD): bahasa sederhana, ramah anak, contoh nyata di rumah/sekolah."
        : "Fase C (Kelas 5–6 SD): runtut, sedikit analitis, tetap komunikatif dan mudah dipresentasikan.";

  const detailMode = params.detailMode === "sederhana" ? "sederhana" : "lengkap";
  const isSimple = detailMode === "sederhana";
  const totalSlides = Math.max(4, Math.min(12, params.slideCount || (isSimple ? 5 : 8)));
  const quizTarget = isSimple ? 1 : totalSlides >= 10 ? 3 : totalSlides >= 7 ? 2 : 1;

  const system = isSimple
    ? `Anda adalah guru SD yang jago merangkum pelajaran menjadi slide presentasi RINGKAS, CERIA, dan SANGAT MUDAH DIPAHAMI anak SD.
Keluarkan HANYA objek JSON valid tanpa teks pengantar/penutup di luar JSON.`
    : `Anda adalah desainer pembelajaran SD (Kurikulum Merdeka & Deep Learning) sekaligus penulis naskah guru presenter yang ramah, hangat, dan sangat teliti secara ilmiah.
Keluarkan HANYA objek JSON valid tanpa teks pengantar/penutup di luar JSON.`;

  const prompt = isSimple
    ? `Susun materi ajar interaktif versi SEDERHANA berbentuk slide presentasi kelas SD yang RINGKAS, padat, ramah anak, dan cepat dipahami dalam 1 sesi singkat.

Identitas Materi:
- Mata Pelajaran: ${params.mapel}
- Kelas / Fase: Kelas ${params.kelas} (${params.fase})
- Topik / Materi: ${params.topik}
- Target Jumlah Slide: ${totalSlides} slide
- Mode Konten: SEDERHANA (ringkas, kalimat pendek, langsung ke inti, tidak bertele-tele)
- Gaya Bahasa: ${faseGuide}
${labInfo ? `- Lab Interaktif Tersedia yang COCOK dengan topik ini: "${labInfo.label}" (id: "${labInfo.id}"). Sertakan 1 slide kind "visual" yang mengajak siswa mencoba lab interaktif ini.` : "- Tidak ada lab 3D bawaan khusus untuk topik ini. JANGAN mengarang animasi 3D palsu; pada slide kind \"visual\", susun diagram alur ringkas berisi 3 langkah melalui properti \"flowSteps\"."}
${params.catatan.trim() ? `- Catatan Guru: ${params.catatan.trim()}` : ""}

Struktur Wajib JSON:
{
  "title": "Judul presentasi singkat, ceria, dan mudah diingat",
  "slides": [
    {
      "kind": "cover | tujuan | materi | contoh | visual | rangkuman | kuis",
      "title": "Judul slide singkat (maks 7 kata)",
      "bullets": [
        "Poin 1 singkat (8–14 kata, langsung ke inti)",
        "Poin 2 singkat beserta contoh sederhana sehari-hari",
        "Poin 3 opsional (ringkas & mudah diingat)"
      ],
      "highlight": "1 kalimat pendek yang paling penting diingat",
      "narration": "Naskah lisan santai 2–3 kalimat hangat dan jelas untuk dibacakan Bu/Pak Guru kepada siswa SD.",
      "sceneLayout": "process | cycle | timeline | compare",
      "flowSteps": [
        { "label": "Tahap singkat", "role": "Peran singkat (opsional)", "detail": "Penjelasan 1 kalimat sederhana" }
      ],
      "revealCard": { "question": "1 pertanyaan tebak-tebakan ringan (cukup 1 slide saja)", "answer": "Jawaban singkat & ceria" },
      "quiz": {
        "question": "Wajib diisi jika kind === 'kuis' (pertanyaan sederhana & jelas)",
        "options": ["Pilihan A", "Pilihan B", "Pilihan C", "Pilihan D"],
        "answerIndex": 0,
        "explanation": "Penjelasan singkat 1–2 kalimat yang ramah anak"
      }
    }
  ]
}

Aturan Penting Mode Sederhana:
1. Buat tepat ${totalSlides} slide dengan alur ringkas: cover -> tujuan (opsional jika >=6 slide) -> materi inti -> contoh/visual -> rangkuman -> ${quizTarget} slide kuis mudah di akhir (answerIndex 0-3, tepat 1 benar).
2. Setiap slide isi berisi HANYA 2–3 poin bullets pendek (bukan paragraf panjang), kalimat sederhana yang langsung bisa dibaca siswa dari bangku belakang.
3. Cukup 1 slide memiliki "revealCard" ringan agar kelas tetap aktif.
4. Untuk slide kind "visual", isi "flowSteps" berisi 3 langkah singkat (dan pilih "sceneLayout" yang pas). Untuk slide lain, hilangkan "flowSteps".
5. Untuk slide selain "kuis", hilangkan properti "quiz".
6. Pastikan fakta akurat sesuai Kurikulum Merdeka SD Indonesia.
7. Narasi guru tidak boleh mengandung simbol markdown seperti **, *, atau #.`
    : `Susun materi ajar interaktif berbentuk slide presentasi kelas SD yang SANGAT LENGKAP, MENDALAM, kaya contoh nyata Indonesia, dan siap langsung diajarkan di depan kelas tanpa guru perlu menambah bahan dasar lagi.

Identitas Materi:
- Mata Pelajaran: ${params.mapel}
- Kelas / Fase: Kelas ${params.kelas} (${params.fase})
- Topik / Materi: ${params.topik}
- Target Jumlah Slide: ${totalSlides} slide
- Mode Konten: LENGKAP (mendalam, kaya contoh nyata, tips & miskonsepsi)
- Gaya Bahasa: ${faseGuide}
${labInfo ? `- Lab Interaktif Tersedia yang COCOK dengan topik ini: "${labInfo.label}" (id: "${labInfo.id}"). Sertakan 1 slide kind "visual" yang mengajak siswa mencoba lab interaktif ini.` : "- Tidak ada lab 3D bawaan khusus untuk topik ini. JANGAN mengarang animasi 3D palsu; pada slide kind \"visual\", susun diagram alur/tahapan atau perbandingan lengkap melalui properti \"flowSteps\"."}
${params.catatan.trim() ? `- Catatan Guru: ${params.catatan.trim()}` : ""}

Struktur Wajib JSON:
{
  "title": "Judul presentasi menarik, hangat, dan menggugah rasa ingin tahu siswa SD",
  "slides": [
    {
      "kind": "cover | tujuan | materi | contoh | visual | rangkuman | kuis",
      "title": "Judul slide singkat & jelas (maks 9 kata)",
      "bullets": [
        "Poin 1: pengertian atau konsep inti yang jelas beserta alasan mengapa/bagaimana",
        "Poin 2: ciri, bagian, atau langkah penting dengan istilah kunci yang dijelaskan ramah anak",
        "Poin 3: contoh nyata dari kehidupan sehari-hari siswa Indonesia (rumah, sekolah, alam sekitar)",
        "Poin 4: tips mengingat mudah atau kesalahan umum yang sering keliru beserta pelurusannya",
        "Poin 5 (opsional): kaitan dengan pelajaran lain atau pesan karakter Pancasila"
      ],
      "highlight": "Inti materi / rumus / pesan emas 1–2 kalimat yang wajib diingat siswa",
      "narration": "Naskah lisan alami 4–7 kalimat yang tenang, hangat, runtut, dan tidak tergesa-gesa untuk dibacakan oleh guru kepada siswa di kelas. Sapa ramah atau ajak apersepsi, jelaskan konsep dengan analogi sederhana yang dekat dengan anak, selipkan 1 pertanyaan pemantik ke kelas, dan tutup dengan transisi lembut ke slide berikutnya.",
      "sceneLayout": "process | cycle | timeline | compare",
      "flowSteps": [
        { "label": "Tahap/Bagian singkat", "role": "Peran singkat (opsional)", "detail": "Penjelasan 1–2 kalimat jelas ramah anak" }
      ],
      "revealCard": { "question": "Pertanyaan pemantik/tebak-tebakan seru untuk diskusi kelas", "answer": "Jawaban lengkap beserta alasan singkat yang mudah dicerna" },
      "quiz": {
        "question": "Wajib diisi jika kind === 'kuis' (uji pemahaman & penerapan sederhana, bukan hafalan kosong)",
        "options": ["Pilihan A", "Pilihan B", "Pilihan C", "Pilihan D"],
        "answerIndex": 0,
        "explanation": "Penjelasan lengkap, ramah, dan mendidik mengapa jawaban tersebut benar serta meluruskan miskonsepsi pilihan lain"
      }
    }
  ]
}

Aturan Penting:
1. Buat tepat ${totalSlides} slide dengan alur utuh: cover (apersepsi menarik + 2-3 kalimat pengait) -> tujuan (tujuan belajar terukur & manfaat bagi kehidupan) -> 2–5 slide materi inti yang berurutan dari mudah ke kompleks -> contoh (studi kasus nyata Indonesia + langkah analisis) -> visual (lab/diagram alur interaktif) -> rangkuman (poin kunci + tantangan refleksi/praktik di rumah) -> ${quizTarget} slide kuis interaktif di akhir (answerIndex adalah angka 0-3, TEPAT 1 jawaban benar).
2. Setiap slide "materi", "contoh", dan "rangkuman" WAJIB berisi 4–5 poin bullets yang benar-benar substantif, lengkap, dan informatif (BUKAN frasa 3 kata). Pastikan ada pengertian, ciri/unsur, cara kerja/langkah, contoh nyata, dan tips penting/miskonsepsi.
3. Wajib sertakan "highlight" yang kuat pada setiap slide "cover", "tujuan", "materi", "contoh", dan "rangkuman", serta selipkan "revealCard" pada minimal ${totalSlides >= 8 ? 3 : 2} slide agar siswa aktif menebak dan berdiskusi.
4. Untuk slide kind "visual" (dan boleh juga 1 slide "materi" bertahap), WAJIB isi "flowSteps" berisi 3–5 langkah/tahap lengkap dan pilih "sceneLayout" paling cocok ("cycle" untuk daur/siklus berputar, "timeline" untuk urutan sejarah/tata cara/gerak bertahap, "compare" untuk perbedaan/jenis/klasifikasi, atau "process" untuk alur sebab-akibat). Untuk slide lain, hilangkan "flowSteps".
5. Untuk slide selain "kuis", kosongkan/hilangkan properti "quiz".
6. Semua fakta ilmiah, matematis, agama, Pancasila, dan istilah harus 100% akurat sesuai Kurikulum Merdeka SD Indonesia.
7. Narasi guru tidak boleh mengandung simbol markdown seperti **, *, atau #; gunakan tanda baca titik, koma, dan tanda tanya yang rapi agar intonasi suara terdengar tenang dan alami.`.trim();

  return { system, prompt };
}

export function parseMateriJsonResponse(
  rawText: string,
  params: MateriParams,
  model?: string
): MateriPackage {
  const jsonText = extractJsonBlock(rawText);
  let parsed: { title?: unknown; slides?: unknown };
  try {
    parsed = JSON.parse(jsonText) as { title?: unknown; slides?: unknown };
  } catch {
    throw new Error("Respons AI belum berupa format slide JSON yang rapi. Silakan coba generate ulang.");
  }

  const rawSlides = Array.isArray(parsed.slides) ? parsed.slides : [];
  if (rawSlides.length === 0) {
    throw new Error("AI tidak mengembalikan daftar slide. Silakan coba kembali.");
  }

  const recommendedLabId = detectRecommendedLab(params.mapel, params.topik);
  let labAssigned = false;

  const slides: MateriSlide[] = rawSlides.slice(0, 12).map((item, idx) => {
    const obj = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
    const rawKind = String(obj.kind || (idx === 0 ? "cover" : "materi")).toLowerCase();
    const kind: MateriSlideKind = ALLOWED_SLIDE_KINDS.has(rawKind as MateriSlideKind)
      ? (rawKind as MateriSlideKind)
      : "materi";

    const title = String(obj.title || `Slide ${idx + 1}`).trim().slice(0, 140);
    const bullets = Array.isArray(obj.bullets)
      ? obj.bullets
          .map((b) => String(b || "").trim().replace(/^\*+|\*+$/g, ""))
          .filter(Boolean)
          .slice(0, 6)
      : [];
    const narration = String(obj.narration || "").trim().slice(0, 2400);
    const highlight = typeof obj.highlight === "string" && obj.highlight.trim()
      ? obj.highlight.trim().slice(0, 420)
      : undefined;

    let revealCard: MateriSlide["revealCard"];
    if (obj.revealCard && typeof obj.revealCard === "object") {
      const rc = obj.revealCard as Record<string, unknown>;
      const q = String(rc.question || "").trim();
      const a = String(rc.answer || "").trim();
      if (q && a) revealCard = { question: q.slice(0, 320), answer: a.slice(0, 540) };
    }

    let quiz: MateriSlide["quiz"];
    if (kind === "kuis" && obj.quiz && typeof obj.quiz === "object") {
      const qz = obj.quiz as Record<string, unknown>;
      const qText = String(qz.question || "").trim();
      const opts = Array.isArray(qz.options)
        ? qz.options.map((o) => String(o || "").trim()).filter(Boolean).slice(0, 4)
        : [];
      const rawAns = Number(qz.answerIndex);
      const ansIdx =
        Number.isInteger(rawAns) && rawAns >= 0 && rawAns < opts.length ? rawAns : 0;
      const exp = String(qz.explanation || "").trim().slice(0, 720);
      if (qText && opts.length >= 2) {
        quiz = {
          question: qText.slice(0, 400),
          options: opts,
          answerIndex: ansIdx,
          explanation: exp || "Jawaban ini sesuai dengan penjelasan materi pada slide sebelumnya.",
        };
      }
    }

    let flowSteps: MateriSlide["flowSteps"];
    if (Array.isArray(obj.flowSteps) && obj.flowSteps.length >= 2) {
      const cleaned = obj.flowSteps
        .slice(0, 6)
        .map((st) => {
          const stObj = (st && typeof st === "object" ? st : {}) as Record<string, unknown>;
          const label = String(stObj.label || "").trim().slice(0, 70);
          const role = typeof stObj.role === "string" && stObj.role.trim()
            ? stObj.role.trim().slice(0, 45)
            : undefined;
          const detail = String(stObj.detail || "").trim().slice(0, 460);
          if (!label || !detail) return null;
          return role ? { label, role, detail } : { label, detail };
        })
        .filter((x): x is NonNullable<typeof x> => Boolean(x));
      if (cleaned.length >= 2) flowSteps = cleaned;
    }

    const ALLOWED_LAYOUTS = new Set<MateriSceneLayout>([
      "process",
      "cycle",
      "timeline",
      "compare",
    ]);
    const rawLayout = String(obj.sceneLayout || "").toLowerCase() as MateriSceneLayout;
    const sceneLayout = ALLOWED_LAYOUTS.has(rawLayout) ? rawLayout : undefined;

    // Attach curated lab strictly ONLY if recommendedLabId matches topic and on the visual slide
    let labId: MateriLabId | undefined;
    if (recommendedLabId !== "none" && !labAssigned && kind === "visual") {
      labId = recommendedLabId;
      labAssigned = true;
    }

    return {
      id: `sl_${Date.now()}_${idx}_${Math.floor(Math.random() * 1000)}`,
      kind,
      title,
      bullets,
      narration: narration || `${title}. ${bullets.slice(0, 2).join(". ")}`,
      ...(highlight ? { highlight } : {}),
      ...(revealCard ? { revealCard } : {}),
      ...(quiz ? { quiz } : {}),
      ...(labId ? { labId } : {}),
      ...(sceneLayout ? { sceneLayout } : {}),
      ...(flowSteps ? { flowSteps } : {}),
    };
  });

  // If topic matched a curated lab but AI didn't include a "visual" slide, attach to the middle slide
  if (recommendedLabId !== "none" && !labAssigned && slides.length > 0) {
    const visualIdx = Math.min(slides.length - 1, Math.max(1, Math.floor(slides.length / 2)));
    slides[visualIdx] = { ...slides[visualIdx], labId: recommendedLabId };
  }

  return {
    id: Date.now(),
    title: String(parsed.title || `${params.mapel}: ${params.topik}`).trim().slice(0, 140),
    createdAt: new Date().toLocaleString("id-ID"),
    params: { ...params },
    recommendedLabId,
    slides,
    model,
  };
}

export function sanitizeSlideImageUrl(raw: string | undefined): string {
  if (!raw) return "";
  return safeImageDataUrl(raw) || safeHttpsUrl(raw);
}

export function createStandaloneLabSlide(labId: Exclude<MateriLabId, "none">): MateriSlide {
  const meta = getCuratedLabMeta(labId)!;
  return {
    id: `lab_${labId}_${Date.now()}`,
    kind: "visual",
    title: meta.label,
    bullets: [
      meta.description,
      "Sentuh dan putar model atau klik bagian untuk mengamati lebih dekat.",
      "Diskusikan hasil pengamatan bersama teman sekelas.",
    ],
    narration: `Halo anak-anak hebat! Sekarang kita akan mencoba ${meta.label}. ${meta.description}`,
    highlight: `${meta.mapel} · ${meta.kelasRange}`,
    labId,
  };
}

export function createSampleStandalonePackage(
  labId: Exclude<MateriLabId, "none">,
  avatarStyle: MateriAvatarStyle = "bu_guru"
): MateriPackage {
  const meta = getCuratedLabMeta(labId)!;
  return {
    id: Date.now(),
    title: meta.label,
    createdAt: new Date().toLocaleString("id-ID"),
    params: {
      kelas: meta.kelasRange.includes("5") ? 5 : 4,
      fase: meta.kelasRange.includes("5") ? "C" : "B",
      mapel: meta.mapel,
      topik: meta.label,
      slideCount: 1,
      detailMode: "sederhana",
      avatarStyle,
      catatan: "",
      aiModel: "",
    },
    recommendedLabId: labId,
    slides: [createStandaloneLabSlide(labId)],
  };
}

export function getSlideVideoEmbedUrl(slide: MateriSlide): string {
  const id = slide.youtubeId || extractYouTubeId(slide.videoUrl);
  if (id) {
    return `https://www.youtube.com/embed/${id}?rel=0&modestbranding=1&mute=0`;
  }
  return "";
}

export function getSlideVideoWatchUrl(slide: MateriSlide): string {
  const id = slide.youtubeId || extractYouTubeId(slide.videoUrl);
  if (id) return `https://www.youtube.com/watch?v=${id}`;
  return "";
}

export function getSlideKindLabel(kind: MateriSlideKind): string {
  switch (kind) {
    case "cover":
      return "Sampul";
    case "tujuan":
      return "Tujuan Belajar";
    case "materi":
      return "Materi Inti";
    case "contoh":
      return "Contoh Nyata";
    case "visual":
      return "Visual & Lab";
    case "rangkuman":
      return "Rangkuman";
    case "kuis":
      return "Kuis Mini";
    default:
      return "Slide";
  }
}

export function buildAnimatedSvgPrompt(
  slide: MateriSlide,
  params: MateriParams
): { system: string; prompt: string } {
  const system = `Anda adalah ilustrator edukasi anak SD yang ahli membuat ilustrasi SVG vektor rapi, penuh warna cerah, dan beranimasi halus (SMIL <animate> / <animateTransform>).
Keluarkan HANYA kode <svg viewBox="0 0 640 360" xmlns="http://www.w3.org/2000/svg">...</svg> yang valid tanpa penjelasan atau blok teks lain.
Larangan keras: jangan gunakan <script>, <foreignObject>, atribut on*, atau link URL eksternal.`;

  const prompt = `Buat 1 ilustrasi edukasi SVG beranimasi yang akurat, bersih, dan mudah dipahami siswa Kelas ${params.kelas} SD.

Konteks Slide:
- Mapel: ${params.mapel}
- Topik Utama: ${params.topik}
- Judul Slide: ${slide.title}
- Poin Penting: ${slide.bullets.slice(0, 4).join(" | ")}
${slide.highlight ? `- Inti Materi: ${slide.highlight}` : ""}

Persyaratan Visual & Animasi:
1. Gunakan viewBox="0 0 640 360" dengan latar belakang cerah ramah proyektor (gradasi lembut).
2. Gambar objek nyata yang relevan dengan topik slide secara jelas (jangan hanya kotak-kotak abstrak).
3. Tambahkan 2–4 label teks singkat berbahasa Indonesia yang tidak saling bertumpuk (font-family="sans-serif", font-weight="700").
4. Sertakan 3–5 animasi SMIL halus (<animate> atau <animateTransform> dengan repeatCount="indefinite") yang membuat materi terasa hidup (misal: benda bergerak, cahaya berpendar, gelembung naik, panah mengalir, atau ayunan lembut).
5. Pastikan semua elemen rapi di dalam bingkai 640×360.`;

  return { system, prompt };
}
