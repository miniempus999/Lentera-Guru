import { PERAGA_LESSONS, type PeragaTechniqueLesson } from "../pjok2/lib/peragaData";
import type { PjokCaborId } from "./pjokMediaStore";
import { resolvePjokVideoSlug } from "./pjokStaticAudio";

export interface VideoNarrationSegment {
  id: string;
  label: string;
  text: string;
  startPct: number;
  endPct: number;
}

export interface VideoQuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface VideoNarrationScript {
  title: string;
  source: "builtin" | "ai" | "fallback";
  segments: VideoNarrationSegment[];
  quiz?: VideoQuizQuestion[];
  updatedAt?: string;
}

const AI_CACHE_KEY = "lentera_pjok_video_narrations_v1";

function normalizeText(raw: string): string {
  return (raw || "")
    .toLowerCase()
    .replace(/\.mp4$|\.webm$|\.mov$/i, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function joinBullets(bullets: string[], maxItems = 3): string {
  const cleaned = bullets
    .map((b) =>
      b
        .replace(/\(tanda kuning\)/gi, "")
        .replace(/\s+/g, " ")
        .trim()
        .replace(/[.]+$/, "")
    )
    .filter(Boolean)
    .slice(0, maxItems);
  if (cleaned.length === 0) return "";
  return `${cleaned.join(". ")}.`;
}

/**
 * Maps a video title/filename + cabor to the matching built-in PJOK 3D lesson
 * inside PERAGA_LESSONS so all 13 curated videos have instant accurate narration.
 */
export function matchPeragaLessonForVideo(
  title: string,
  fileName: string,
  cabor: PjokCaborId
): PeragaTechniqueLesson | null {
  const hay = normalizeText(`${fileName} ${title}`);

  const findById = (id: string) =>
    PERAGA_LESSONS.find((lesson) => lesson.id === id) || null;

  // Bola Basket
  if (cabor === "bola_basket" || /\bbasket\b/.test(hay)) {
    if (/\bchest\s*pass\b|\boper\s*dada\b/.test(hay)) return findById("bk_chest_pass");
    if (/\bbounce\s*pass\b|\boper\s*pantul\b/.test(hay)) return findById("bk_bounce_pass");
    if (/\boverhead\s*pass\b|\boper\s*atas\b/.test(hay)) return findById("bk_overhead_pass");
    if (/\blay\s*up\b|\blayup\b/.test(hay)) return findById("bk_layup");
    if (/\bdrib(el|le|bling)\b|\bmenggiring\b/.test(hay)) return findById("bk_dribble");
    if (/\bshoot(ing)?\b|\btembak\b|\bmenembak\b/.test(hay)) return findById("bk_shooting");
  }

  // Sepak Bola
  if (cabor === "sepak_bola" || /\bsepak\s*bola\b|\bbola\s*sepak\b|\bsoccer\b/.test(hay)) {
    if (/\bheading\b|\bsundul\b|\bmenyundul\b/.test(hay)) return findById("sb_sundulan");
    if (/\bmenghentikan\b|\bkontrol\b|\bcontrol\b|\bstop\b|\btrap\b/.test(hay)) {
      return findById("sb_kontrol_bola");
    }
    if (/\bmengoper\b|\bpassing\b|\boper\b/.test(hay)) return findById("sb_passing_dalam");
    if (/\bdrib(el|le|bling)\b|\bmenggiring\b/.test(hay)) return findById("sb_dribbling");
    if (/\bshoot(ing)?\b|\bmenendang\b|\btendang\b|\bkick\b/.test(hay)) {
      return findById("sb_menendang_punggung");
    }
  }

  // Bola Voli
  if (cabor === "bola_voli" || /\bvoli\b|\bvolley\b/.test(hay)) {
    if (/\bpassing\s*atas\b|\bset\s*up\b/.test(hay)) return findById("passing_atas");
    if (/\bpassing\s*bawah\b|\bbump\b/.test(hay)) return findById("passing_bawah");
    if (/\bservis\s*atas\b|\bservice\s*atas\b/.test(hay)) return findById("servis_atas");
    if (/\bservis\s*bawah\b|\bservice\s*bawah\b/.test(hay)) return findById("servis_bawah");
    if (/\bblock(ing)?\b|\btutup\s*net\b/.test(hay)) return findById("blocking");
    if (/\bsmash\b|\bspike\b/.test(hay)) return findById("smash");
    if (/\bdig\b|\bpenyelamatan\b/.test(hay)) return findById("dig");
  }

  // Bulu Tangkis
  if (cabor === "bulu_tangkis" || /\bbulu\s*tangkis\b|\bbadminton\b/.test(hay)) {
    if (/\bservis\s*pendek\b/.test(hay)) return findById("bt_servis_pendek");
    if (/\bservis\s*panjang\b/.test(hay)) return findById("bt_servis_panjang");
    if (/\blob\b|\bclear\b/.test(hay)) return findById("bt_lob");
    if (/\bsmash\b/.test(hay)) return findById("bt_smash");
    if (/\bdrop\s*shot\b|\bdropshot\b/.test(hay)) return findById("bt_dropshot");
  }

  // Loose fallback across all sports by exact technique keyword
  if (/\bchest\s*pass\b/.test(hay)) return findById("bk_chest_pass");
  if (/\bbounce\s*pass\b/.test(hay)) return findById("bk_bounce_pass");
  if (/\boverhead\s*pass\b/.test(hay)) return findById("bk_overhead_pass");
  if (/\bpassing\s*atas\b/.test(hay)) return findById("passing_atas");
  if (/\bpassing\s*bawah\b/.test(hay)) return findById("passing_bawah");
  if (/\bservis\s*atas\b/.test(hay)) return findById("servis_atas");
  if (/\bservis\s*bawah\b/.test(hay)) return findById("servis_bawah");
  if (/\bheading\b|\bsundul\b/.test(hay)) return findById("sb_sundulan");
  if (/\bmenghentikan\b/.test(hay)) return findById("sb_kontrol_bola");
  if (/\bmengoper\b/.test(hay)) return findById("sb_passing_dalam");

  return null;
}

const CURATED_QUIZ_BY_LESSON_ID: Record<string, VideoQuizQuestion[]> = {
  bk_chest_pass: [
    {
      id: "bk_cp_1",
      question: "Di mana posisi bola saat memulai operan dada (chest pass)?",
      options: ["Di depan dada", "Di belakang lutut", "Di atas bahu kiri"],
      correctIndex: 0,
      explanation: "Betul! Pada chest pass, bola dipegang di depan dada lalu didorong lurus ke arah teman.",
    },
    {
      id: "bk_cp_2",
      question: "Bagaimana arah bola saat melakukan chest pass?",
      options: ["Memantul tinggi ke ring", "Lurus sejajar dada teman", "Menggelinding di lantai"],
      correctIndex: 1,
      explanation: "Hebat! Bola didorong lurus sejajar dada agar cepat dan mudah ditangkap teman.",
    },
  ],
  bk_bounce_pass: [
    {
      id: "bk_bp_1",
      question: "Bagaimana cara bola sampai ke teman saat bounce pass?",
      options: ["Dilambungkan sangat tinggi", "Dipantulkan satu kali ke lantai", "Ditendang pelan menyusur lantai"],
      correctIndex: 1,
      explanation: "Benar sekali! Bounce pass memantulkan bola ke lantai agar mudah melewati penjagaan lawan.",
    },
    {
      id: "bk_bp_2",
      question: "Mengapa kita perlu melangkahkan satu kaki ke depan saat mengoper?",
      options: ["Agar keseimbangan dan dorongan lebih kuat", "Agar bola berhenti sendiri", "Supaya bisa langsung duduk"],
      correctIndex: 0,
      explanation: "Mantap! Melangkahkan kaki membantu dorongan bola lebih mantap dan tubuh tetap seimbang.",
    },
  ],
  bk_overhead_pass: [
    {
      id: "bk_op_1",
      question: "Di mana posisi awal bola saat melakukan overhead pass?",
      options: ["Di depan perut", "Di atas kepala dengan dua tangan", "Di samping betis"],
      correctIndex: 1,
      explanation: "Tepat! Overhead pass dimulai dengan memegang bola di atas kepala menggunakan kedua tangan.",
    },
    {
      id: "bk_op_2",
      question: "Kapan operan atas (overhead pass) paling cocok digunakan?",
      options: ["Saat melewati lawan yang menjaga di depan", "Saat menghentikan bola dengan kaki", "Saat melakukan guling depan"],
      correctIndex: 0,
      explanation: "Bagus! Operan melambung di atas kepala membantu bola melewati penjagaan lawan.",
    },
  ],
  bk_dribble: [
    {
      id: "bk_dr_1",
      question: "Bagian tangan mana yang dipakai untuk memantulkan bola saat menggiring (dribble)?",
      options: ["Punggung tangan", "Jari-jari tangan dengan rileks", "Kepalan tangan yang keras"],
      correctIndex: 1,
      explanation: "Pintar! Gunakan jari-jari tangan secara rileks agar bola mudah dikendalikan dan tidak dipukul.",
    },
    {
      id: "bk_dr_2",
      question: "Ke mana arah pandangan yang baik saat menggiring bola basket?",
      options: ["Menunduk terus ke sepatu", "Menutup mata", "Ke depan mengamati teman dan lapangan"],
      correctIndex: 2,
      explanation: "Hebat! Pandangan ke depan membantu kita melihat teman, lawan, dan arah ring dengan aman.",
    },
  ],
  bk_shooting: [
    {
      id: "bk_sh_1",
      question: "Bagaimana bentuk lintasan bola yang baik saat menembak ke ring?",
      options: ["Melengkung rapi (parabola)", "Menggelinding di lantai", "Lurus ke samping lapangan"],
      correctIndex: 0,
      explanation: "Benar! Lintasan melengkung membantu bola lebih mudah masuk ke dalam ring basket.",
    },
    {
      id: "bk_sh_2",
      question: "Bagaimana posisi lutut sebelum mendorong bola ke arah ring?",
      options: ["Ditekuk sedikit lalu diluruskan saat menembak", "Kaku dan disilangkan", "Berdiri dengan satu kaki diangkat tinggi"],
      correctIndex: 0,
      explanation: "Keren! Menekuk lalu meluruskan lutut memberi tenaga yang lembut dan seimbang saat shooting.",
    },
  ],
  sb_sundulan: [
    {
      id: "sb_hd_1",
      question: "Bagian kepala mana yang tepat untuk menyundul bola agar aman?",
      options: ["Dahi", "Telinga", "Belakang kepala"],
      correctIndex: 0,
      explanation: "Tepat sekali! Dahi lebih kuat dan aman untuk menyundul serta mengarahkan bola.",
    },
    {
      id: "sb_hd_2",
      question: "Bagaimana kondisi mata saat bola datang untuk disundul?",
      options: ["Dipejamkan rapat", "Tetap terbuka melihat arah bola", "Melihat ke tanah"],
      correctIndex: 1,
      explanation: "Bagus! Mata harus tetap terbuka agar kita tepat mengenai bola dan aman dari benturan.",
    },
  ],
  sb_kontrol_bola: [
    {
      id: "sb_ct_1",
      question: "Apa tujuan utama menghentikan (mengontrol) bola sepak?",
      options: ["Menjauhkan bola ke luar lapangan", "Menguasai bola agar dekat dengan kaki", "Menjatuhkan badan ke tanah"],
      correctIndex: 1,
      explanation: "Betul! Mengontrol bola membuat laju bola melambat dan dekat dengan kaki sehingga siap dioper.",
    },
    {
      id: "sb_ct_2",
      question: "Apa yang dilakukan kaki saat menerima bola yang datang cepat?",
      options: ["Ditarik sedikit ke belakang agar bola lembut", "Ditendang sekuat tenaga ke atas", "Melompat menjauhi bola"],
      correctIndex: 0,
      explanation: "Pintar! Menarik kaki sedikit ke belakang meredam pantulan supaya bola tidak lepas jauh.",
    },
  ],
  sb_passing_dalam: [
    {
      id: "sb_ps_1",
      question: "Bagian kaki mana yang dipakai untuk mengoper pendek yang akurat?",
      options: ["Kaki bagian dalam", "Tumit belakang", "Ujung jari kaki saja"],
      correctIndex: 0,
      explanation: "Benar! Kaki bagian dalam memiliki bidang luas sehingga arah operan lebih akurat ke teman.",
    },
    {
      id: "sb_ps_2",
      question: "Di mana posisi kaki tumpu saat mengoper bola?",
      options: ["Di samping bola menghadap sasaran", "Jauh di belakang bola", "Diletakkan di atas bola"],
      correctIndex: 0,
      explanation: "Mantap! Kaki tumpu di samping bola menjaga keseimbangan dan membantu mengarahkan operan.",
    },
  ],
  sb_menendang_punggung: [
    {
      id: "sb_kk_1",
      question: "Bagian kaki mana yang digunakan untuk menendang bola dengan keras ke gawang?",
      options: ["Punggung kaki (bagian tali sepatu)", "Telapak kaki samping", "Lutut"],
      correctIndex: 0,
      explanation: "Tepat! Punggung kaki menghasilkan tendangan yang kuat dan terarah menuju gawang.",
    },
    {
      id: "sb_kk_2",
      question: "Ke mana arah pandangan sesaat sebelum dan saat menendang bola?",
      options: ["Ke atas langit", "Ke arah bola", "Ke belakang gawang sendiri"],
      correctIndex: 1,
      explanation: "Hebat! Fokus melihat bola membuat perkenaan kaki tepat dan tendangan lebih akurat.",
    },
  ],
  passing_atas: [
    {
      id: "vl_pa_1",
      question: "Bagian tangan mana yang menyentuh bola saat passing atas bola voli?",
      options: ["Telapak tangan penuh yang keras", "Ujung jari-jari tangan yang lentur", "Siku bagian luar"],
      correctIndex: 1,
      explanation: "Benar! Passing atas memakai jari-jari tangan di atas dahi agar pantulan bola terkendali.",
    },
    {
      id: "vl_pa_2",
      question: "Bagaimana posisi kedua kaki saat bersiap melakukan passing atas?",
      options: ["Rapat kaku tanpa menekuk lutut", "Terbuka selebar bahu dan lutut sedikit ditekuk", "Menyilang ke belakang"],
      correctIndex: 1,
      explanation: "Pintar! Lutut sedikit ditekuk membantu memberi dorongan yang nyaman saat mendorong bola ke atas.",
    },
  ],
  passing_bawah: [
    {
      id: "vl_pb_1",
      question: "Di mana titik perkenaan bola yang benar saat passing bawah bola voli?",
      options: ["Bagian dalam lengan bawah yang datar", "Ujung jari mengepal terpisah", "Dahi atau kepala"],
      correctIndex: 0,
      explanation: "Betul sekali! Bola mengenai bagian dalam lengan bawah di atas pergelangan agar arah bola stabil.",
    },
    {
      id: "vl_pb_2",
      question: "Bagaimana posisi kedua siku saat mengayun lengan pada passing bawah?",
      options: ["Ditekuk tinggi ke belakang", "Lurus dan rapat seperti papan", "Satu di atas dan satu di bawah"],
      correctIndex: 1,
      explanation: "Bagus! Kedua lengan lurus dan rapat membuat pantulan bola mudah diarahkan ke depan atas.",
    },
  ],
  servis_atas: [
    {
      id: "vl_sa_1",
      question: "Apa langkah penting sebelum memukul bola saat servis atas?",
      options: ["Melempar bola lurus ke atas di depan bahu pukul", "Menaruh bola di tanah", "Memegang bola sambil duduk"],
      correctIndex: 0,
      explanation: "Tepat! Lambungan bola yang tenang dan lurus memudahkan tangan memukul bola melewati net.",
    },
    {
      id: "vl_sa_2",
      question: "Di mana posisi tangan yang memukul bola saat melakukan servis atas?",
      options: ["Di bawah lutut", "Di atas kepala dengan lengan terayun ke depan", "Di belakang pinggang"],
      correctIndex: 1,
      explanation: "Hebat! Tangan pemukul diayunkan dari atas ke depan agar bola meluncur melewati net dengan terarah.",
    },
  ],
  servis_bawah: [
    {
      id: "vl_sb_1",
      question: "Ke mana arah ayunan tangan pemukul saat servis bawah bola voli?",
      options: ["Dari belakang bawah ke depan atas", "Dari atas kepala ke lantai", "Ke samping kiri saja"],
      correctIndex: 0,
      explanation: "Benar! Ayunan dari bawah ke depan atas mengangkat bola melewati net secara aman dan rapi.",
    },
    {
      id: "vl_sb_2",
      question: "Bagaimana cara melepas bola dengan tangan kiri sebelum dipukul (untuk tangan kanan)?",
      options: ["Dilambungkan rendah dan tenang", "Dilempar sangat jauh ke belakang", "Ditekan ke lantai"],
      correctIndex: 0,
      explanation: "Bagus sekali! Lambungan rendah yang tenang membuat pukulan servis bawah lebih tepat sasaran.",
    },
  ],
};

function buildQuizFromLesson(lesson: PeragaTechniqueLesson): VideoQuizQuestion[] {
  const curated = CURATED_QUIZ_BY_LESSON_ID[lesson.id];
  if (curated && curated.length > 0) return curated;

  const awal = lesson.slides.find((s) => s.stepNumber === 1);
  const kontak = lesson.slides.find((s) => s.stepNumber === 2);
  const correctCue = (kontak?.bullets[0] || awal?.bullets[0] || "Menjaga keseimbangan tubuh")
    .replace(/\(tanda kuning\)/gi, "")
    .trim();

  return [
    {
      id: `${lesson.id}_q1`,
      question: `Apa hal penting yang perlu diperhatikan saat melakukan ${lesson.shortLabel}?`,
      options: [
        correctCue,
        "Melakukan gerakan terburu-buru tanpa melihat arah",
        "Menutup mata selama gerakan berlangsung",
      ],
      correctIndex: 0,
      explanation: `Benar! Saat melakukan ${lesson.shortLabel}, ingat: ${correctCue}.`,
    },
    {
      id: `${lesson.id}_q2`,
      question: `Mengapa kita perlu menjaga sikap akhir setelah melakukan ${lesson.shortLabel}?`,
      options: [
        "Agar tetap seimbang dan siap ke gerakan berikutnya",
        "Supaya gerakan cepat selesai tanpa kontrol",
        "Agar tidak perlu memperhatikan keselamatan",
      ],
      correctIndex: 0,
      explanation: "Pintar! Sikap akhir yang seimbang membuat tubuh aman dan siap melanjutkan permainan.",
    },
  ];
}

function buildScriptFromLesson(
  title: string,
  lesson: PeragaTechniqueLesson
): VideoNarrationScript {
  const awalSlide = lesson.slides.find((s) => s.stepNumber === 1);
  const keySlide = lesson.slides.find(
    (s) => !s.stepNumber && !s.isTempo && s.camera.startsWith("closeup")
  );
  const kontakSlide = lesson.slides.find((s) => s.stepNumber === 2);
  const akhirSlide = lesson.slides.find((s) => s.stepNumber === 3);

  const introText = `Halo anak-anak hebat! Sekarang kita belajar teknik ${lesson.title}. ${
    lesson.tujuan || "Perhatikan urutan gerakannya dengan cermat ya."
  }`;

  const awalText = [
    "Tahap satu, sikap awal.",
    awalSlide ? joinBullets(awalSlide.bullets, 3) : "",
    keySlide ? `${keySlide.title}: ${joinBullets(keySlide.bullets, 2)}` : "",
  ]
    .filter(Boolean)
    .join(" ");

  const kontakText = [
    "Tahap dua, gerak inti dan perkenaan bola.",
    kontakSlide ? joinBullets(kontakSlide.bullets, 3) : "",
  ]
    .filter(Boolean)
    .join(" ");

  const akhirText = [
    "Tahap tiga, sikap akhir.",
    akhirSlide ? joinBullets(akhirSlide.bullets, 3) : "",
    "Bagus sekali! Ayo ulangi perlahan dan tetap jaga keselamatan saat berlatih.",
  ]
    .filter(Boolean)
    .join(" ");

  return {
    title: title || lesson.title,
    source: "builtin",
    segments: [
      { id: "intro", label: "Pembuka", text: introText, startPct: 0, endPct: 22 },
      { id: "awal", label: "Sikap Awal", text: awalText, startPct: 22, endPct: 50 },
      { id: "inti", label: "Gerak Inti", text: kontakText, startPct: 50, endPct: 78 },
      { id: "akhir", label: "Sikap Akhir", text: akhirText, startPct: 78, endPct: 100 },
    ],
    quiz: buildQuizFromLesson(lesson),
  };
}

/**
 * Exact narration segments transcribed verbatim from the on-screen cards
 * inside each of the 13 curated 3D MP4 videos in /public/video/.
 */
const EXACT_VIDEO_SEGMENTS_BY_SLUG: Record<string, VideoNarrationSegment[]> = {
  "bounce-pass-basket": [
    {
      id: "sikap_awal",
      label: "Sikap Awal",
      text: "Bounce Pass (operan pantul). 1. Sikap Awal: kaki dibuka selebar bahu, lutut ditekuk, bola dipegang di depan dada dengan dua tangan, mata melihat teman. Tampak Depan: kedua tangan sama kuat, siku di samping badan.",
      startPct: 0,
      endPct: 30,
    },
    {
      id: "persiapan",
      label: "Persiapan",
      text: "2. Persiapan: jari-jari terbuka di sisi bola. Pandang titik pantul di lantai.",
      startPct: 30,
      endPct: 46,
    },
    {
      id: "dorongan",
      label: "Dorongan",
      text: "3. Dorongan: dorong bola ke depan bawah. Pantulan kira-kira 2/3 jarak ke teman. Bola diterima setinggi pinggang.",
      startPct: 46,
      endPct: 60,
    },
    {
      id: "lanjutan",
      label: "Gerak Lanjutan",
      text: "Gerak Lanjutan: lengan lurus ke arah titik pantul, melangkah ke depan, lutut tetap ditekuk. Bagus sekali!",
      startPct: 60,
      endPct: 100,
    },
  ],
  "chest-pass-basket": [
    {
      id: "sikap_awal",
      label: "Sikap Awal",
      text: "Chest Pass (operan dada). 1. Sikap Awal: kaki dibuka selebar bahu, lutut ditekuk, bola dipegang di depan dada dengan dua tangan, siku di samping badan, mata ke teman. Tampak Depan: kedua tangan memegang sisi belakang bola, siku tidak terlalu lebar.",
      startPct: 0,
      endPct: 30,
    },
    {
      id: "persiapan",
      label: "Persiapan",
      text: "2. Persiapan: jari-jari terbuka di sisi bola, ibu jari di belakang bola, tarik bola dekat dada.",
      startPct: 30,
      endPct: 46,
    },
    {
      id: "dorongan",
      label: "Dorongan",
      text: "3. Dorongan: dorong bola lurus ke dada teman, luruskan lengan, langkahkan satu kaki ke depan.",
      startPct: 46,
      endPct: 60,
    },
    {
      id: "lanjutan",
      label: "Gerak Lanjutan",
      text: "Gerak Lanjutan: lengan lurus ke depan, ibu jari mengarah ke bawah, telapak ke luar, badan ikut ke depan.",
      startPct: 60,
      endPct: 100,
    },
  ],
  "dribel-basket": [
    {
      id: "sikap_awal",
      label: "Sikap Awal",
      text: "Dribbling (menggiring bola). 1. Sikap Awal: lutut ditekuk, badan agak condong, kaki kiri di depan, pandangan ke depan jangan lihat bola terus. Tampak Depan: kaki selebar bahu, tangan kiri melindungi bola.",
      startPct: 0,
      endPct: 31,
    },
    {
      id: "dorong",
      label: "Dorong Bola",
      text: "2. Dorong Bola: dorong dengan jari dan telapak bagian atas, gerakan dari siku dan pergelangan, jangan dipukul. 3. Tinggi Pantulan: setinggi pinggang atau lebih rendah, bola di samping depan badan.",
      startPct: 31,
      endPct: 54,
    },
    {
      id: "sambut",
      label: "Sambut Bola",
      text: "Sambut Bola saat naik, ikuti naik sebentar lalu dorong lagi.",
      startPct: 54,
      endPct: 79,
    },
    {
      id: "tempo",
      label: "Tempo Normal",
      text: "Tempo Normal: hitung pantulan 1, 2, 3, 4, lalu ulangi.",
      startPct: 79,
      endPct: 100,
    },
  ],
  "overhead-pass-basket": [
    {
      id: "sikap_awal",
      label: "Sikap Awal",
      text: "Overhead Pass (operan atas kepala). 1. Sikap Awal: kaki dibuka selebar bahu, bola di atas dahi dengan dua tangan, mata melihat teman. Tampak Depan: kedua tangan di sisi bola, bola di atas kepala tidak menutupi mata.",
      startPct: 0,
      endPct: 30,
    },
    {
      id: "persiapan",
      label: "Persiapan",
      text: "2. Persiapan: bola sedikit ke belakang jangan terlalu jauh, siku agak ditekuk, badan tetap seimbang.",
      startPct: 30,
      endPct: 46,
    },
    {
      id: "lemparan",
      label: "Lemparan",
      text: "3. Lemparan: ayunkan bola ke depan, lecutkan pergelangan tangan, langkahkan satu kaki.",
      startPct: 46,
      endPct: 60,
    },
    {
      id: "lanjutan",
      label: "Gerak Lanjutan",
      text: "Gerak Lanjutan: lengan mengikuti arah bola, jari mengarah ke depan bawah.",
      startPct: 60,
      endPct: 100,
    },
  ],
  "shooting-basket": [
    {
      id: "sikap_awal",
      label: "Sikap Awal",
      text: "Shooting (menembak bola). 1. Sikap Awal: kaki selebar bahu, kaki kanan sedikit di depan, lutut ditekuk, bola di depan dada, lihat ring. Tampak Depan: siku kanan lurus di bawah bola tidak melebar, mata tetap ke ring.",
      startPct: 0,
      endPct: 28,
    },
    {
      id: "angkat",
      label: "Angkat Bola",
      text: "2. Angkat Bola: naik ke depan atas dahi, tangan kanan di bawah bola, tangan kiri menahan di samping.",
      startPct: 28,
      endPct: 43,
    },
    {
      id: "lepaskan",
      label: "Lepaskan Bola",
      text: "3. Lepaskan Bola: luruskan lutut dan siku bersamaan, dorong dengan tangan kanan, tangan kiri hanya penyeimbang.",
      startPct: 43,
      endPct: 56,
    },
    {
      id: "lanjutan",
      label: "Gerak Lanjutan",
      text: "4. Gerak Lanjutan: pergelangan dilecutkan, jari menunjuk ke bawah, tahan sampai bola sampai ke ring.",
      startPct: 56,
      endPct: 100,
    },
  ],
  "heading-bola-sepak": [
    {
      id: "sikap_awal",
      label: "Sikap Awal",
      text: "Menyundul bola (Heading). Perhatikan 4 tahap. 1. Sikap Awal: satu kaki di depan, lutut sedikit ditekuk, tangan di samping depan, mata melihat bola. Tampak Depan: badan menghadap arah datangnya bola, kaki kokoh.",
      startPct: 0,
      endPct: 23,
    },
    {
      id: "ancang",
      label: "Ancang-ancang",
      text: "2. Ancang-ancang: tarik badan sedikit ke belakang, leher dikuatkan, dagu agak ditarik.",
      startPct: 23,
      endPct: 38,
    },
    {
      id: "perkenaan",
      label: "Perkenaan & Dahi",
      text: "3. Perkenaan: kena dahi bukan ubun-ubun, mata tetap terbuka, mulut tertutup, dorong dengan badan bukan hanya leher. Bagian Dahi di bawah garis rambut; latihan pakai bola ringan dan empuk.",
      startPct: 38,
      endPct: 58,
    },
    {
      id: "lanjutan",
      label: "Gerak Lanjutan",
      text: "4. Gerak Lanjutan: badan mengikuti ke depan, jaga keseimbangan, ulangan sedikit saja.",
      startPct: 58,
      endPct: 71,
    },
    {
      id: "tempo",
      label: "Tempo Normal",
      text: "Tempo Normal: hitung bersama — 1 lihat, 2 tarik, 3 sundul.",
      startPct: 71,
      endPct: 100,
    },
  ],
  "menghentikan-bola-sepak": [
    {
      id: "sikap_awal",
      label: "Sikap Awal",
      text: "Menghentikan bola dengan kaki bagian dalam. Perhatikan 4 tahap. 1. Sikap Awal: badan menghadap arah datangnya bola, lutut sedikit ditekuk, mata mengikuti bola. Tampak Depan: berdiri di jalur bola, tangan menjaga keseimbangan.",
      startPct: 0,
      endPct: 23,
    },
    {
      id: "menyambut",
      label: "Menyambut Bola",
      text: "2. Menyambut Bola: berdiri dengan satu kaki tumpu, kaki penahan diangkat sedikit, ujung kaki diputar ke arah luar.",
      startPct: 23,
      endPct: 36,
    },
    {
      id: "perkenaan",
      label: "Perkenaan",
      text: "3. Perkenaan: terima bola dengan kaki bagian dalam, tarik kaki sedikit ke belakang untuk meredam. Sisi dalam sepatu di bawah mata kaki, kaki rileks jangan disentakkan.",
      startPct: 36,
      endPct: 56,
    },
    {
      id: "akhir",
      label: "Sikap Akhir",
      text: "4. Sikap Akhir: bola berhenti dekat kaki, siap mengoper atau menggiring.",
      startPct: 56,
      endPct: 72,
    },
    {
      id: "tempo",
      label: "Tempo Normal",
      text: "Tempo Normal: hitung bersama — 1 sambut, 2 tarik, 3 siap.",
      startPct: 72,
      endPct: 100,
    },
  ],
  "mengoper-bola-sepak": [
    {
      id: "sikap_awal",
      label: "Sikap Awal",
      text: "Mengoper bola dengan kaki bagian dalam. Perhatikan 4 tahap. 1. Sikap Awal: badan menghadap arah operan, kaki tumpu di samping bola, lutut sedikit ditekuk. Tampak Depan: kaki tumpu di samping bola jangan di belakang, badan sedikit condong ke depan.",
      startPct: 0,
      endPct: 23,
    },
    {
      id: "ayunan",
      label: "Ayunan",
      text: "2. Ayunan: kaki pemukul ditarik ke belakang, ujung kaki diputar ke arah luar, pergelangan kaki dikunci.",
      startPct: 23,
      endPct: 36,
    },
    {
      id: "perkenaan",
      label: "Perkenaan",
      text: "3. Perkenaan: kena kaki bagian dalam, kenai bagian tengah bola, tangan menjaga keseimbangan. Sisi dalam sepatu di bawah mata kaki, bukan ujung kaki.",
      startPct: 36,
      endPct: 56,
    },
    {
      id: "lanjutan",
      label: "Gerak Lanjutan",
      text: "4. Gerak Lanjutan: kaki terus mengayun ke arah operan, berat badan pindah ke depan.",
      startPct: 56,
      endPct: 72,
    },
    {
      id: "tempo",
      label: "Tempo Normal",
      text: "Tempo Normal: hitung bersama — 1 tumpu, 2 ayun, 3 oper.",
      startPct: 72,
      endPct: 100,
    },
  ],
  "shooting-bola-sepak": [
    {
      id: "sikap_awal",
      label: "Sikap Awal",
      text: "Menembak bola (Shooting). Perhatikan 4 tahap. 1. Sikap Awal: berdiri sedikit di belakang bola, badan menghadap gawang, mata melihat bola. Tampak Depan: tangan direntangkan untuk keseimbangan, kepala tetap tenang di atas bola.",
      startPct: 0,
      endPct: 21,
    },
    {
      id: "tumpuan",
      label: "Tumpuan & Ayunan",
      text: "2. Tumpuan dan Ayunan: kaki tumpu di samping bola, kaki tendang ditarik jauh ke belakang, ujung kaki menunjuk ke bawah.",
      startPct: 21,
      endPct: 34,
    },
    {
      id: "perkenaan",
      label: "Perkenaan",
      text: "3. Perkenaan: kena punggung kaki, kenai bagian tengah bola, badan condong ke depan, pergelangan kaki dikunci. Bagian tali sepatu, bukan ujung jari kaki.",
      startPct: 34,
      endPct: 53,
    },
    {
      id: "lanjutan",
      label: "Gerak Lanjutan",
      text: "4. Gerak Lanjutan: kaki terus mengayun ke arah gawang, melangkah ke depan.",
      startPct: 53,
      endPct: 74,
    },
    {
      id: "tempo",
      label: "Tempo Normal",
      text: "Tempo Normal: hitung bersama — 1 tumpu, 2 ayun, 3 tembak.",
      startPct: 74,
      endPct: 100,
    },
  ],
  "passing-atas-voli": [
    {
      id: "sikap_awal",
      label: "Sikap Awal",
      text: "Passing atas bola voli. Perhatikan 3 tahap. 1. Sikap Awal: kaki dibuka selebar bahu, satu kaki agak di depan, lutut ditekuk, badan sedikit condong ke depan, tangan di atas depan dahi, siku ditekuk. Tampak Depan: siku terbuka ke samping, kedua tangan sejajar di depan atas dahi.",
      startPct: 0,
      endPct: 32,
    },
    {
      id: "posisi_jari",
      label: "Posisi Jari",
      text: "Posisi Jari: jari-jari dibuka membentuk seperti mangkuk, ibu jari dan telunjuk hampir membentuk segitiga, jari lemas tidak kaku.",
      startPct: 32,
      endPct: 41,
    },
    {
      id: "perkenaan",
      label: "Perkenaan Bola",
      text: "2. Perkenaan Bola: bola disentuh di atas depan dahi, kena ujung dan ruas atas jari bukan telapak, dorong bersamaan dengan lengan dan lutut.",
      startPct: 41,
      endPct: 62,
    },
    {
      id: "akhir",
      label: "Sikap Akhir",
      text: "3. Sikap Akhir: kedua lengan lurus ke depan atas, lutut lurus, tumit kaki belakang terangkat, pandangan mengikuti bola.",
      startPct: 62,
      endPct: 75,
    },
    {
      id: "tempo",
      label: "Tempo Normal",
      text: "Tempo Normal: hitung bersama — 1 siap, 2 sentuh, 3 dorong.",
      startPct: 75,
      endPct: 100,
    },
  ],
  "passing-bawah-voli": [
    {
      id: "sikap_awal",
      label: "Sikap Awal",
      text: "Passing bawah bola voli. Perhatikan 3 tahap. 1. Sikap Awal: kaki dibuka selebar bahu, satu kaki agak di depan, lutut ditekuk, badan sedikit condong ke depan, kedua tangan dirapatkan ibu jari sejajar, lengan lurus mata melihat bola. Tampak Depan: kedua lengan rapat dan lurus di depan badan, berat badan seimbang.",
      startPct: 0,
      endPct: 31,
    },
    {
      id: "genggaman",
      label: "Genggaman Tangan",
      text: "Genggaman Tangan: satu tangan membungkus tangan lainnya, ibu jari sejajar rapat, jari tidak disilangkan.",
      startPct: 31,
      endPct: 40,
    },
    {
      id: "perkenaan",
      label: "Perkenaan Bola",
      text: "2. Perkenaan Bola: ayunkan lengan dari bawah ke depan atas, dorong dengan meluruskan lutut, bola kena lengan bawah di atas pergelangan, siku tetap lurus.",
      startPct: 40,
      endPct: 60,
    },
    {
      id: "akhir",
      label: "Sikap Akhir",
      text: "3. Sikap Akhir: tumit kaki belakang terangkat, badan ikut naik ke arah gerakan bola, ayunan tangan tidak melewati bahu, kembali ke sikap siap.",
      startPct: 60,
      endPct: 74,
    },
    {
      id: "tempo",
      label: "Tempo Normal",
      text: "Tempo Normal: hitung bersama — 1 siap, 2 ayun, 3 ikuti.",
      startPct: 74,
      endPct: 100,
    },
  ],
  "servis-atas-voli": [
    {
      id: "sikap_awal",
      label: "Sikap Awal",
      text: "Servis atas bola voli. Perhatikan 4 tahap. 1. Sikap Awal: kaki kiri di depan, kaki kanan di belakang, bola dipegang tangan kiri di depan badan, tangan kanan siap, mata melihat bola. Tampak Depan: bola sejajar bahu kanan, badan menghadap net, berat badan seimbang.",
      startPct: 0,
      endPct: 28,
    },
    {
      id: "lambungan",
      label: "Lambungan",
      text: "2. Lambungan: lambungkan bola ke atas di depan bahu kanan, tidak terlalu tinggi, tangan kanan ditarik ke belakang, siku ditekuk.",
      startPct: 28,
      endPct: 43,
    },
    {
      id: "pukulan",
      label: "Pukulan",
      text: "3. Pukulan: pukul saat bola di atas depan kepala, lengan lurus, kena telapak tangan.",
      startPct: 43,
      endPct: 58,
    },
    {
      id: "lanjutan",
      label: "Gerak Lanjutan",
      text: "4. Gerak Lanjutan: tangan terus mengayun ke depan bawah, kaki kanan melangkah ke depan, segera siap bermain.",
      startPct: 58,
      endPct: 72,
    },
    {
      id: "tempo",
      label: "Tempo Normal",
      text: "Tempo Normal: hitung bersama — 1 lambung, 2 pukul, 3 melangkah.",
      startPct: 72,
      endPct: 100,
    },
  ],
  "servis-bawah-voli": [
    {
      id: "sikap_awal",
      label: "Sikap Awal",
      text: "Servis bawah bola voli. Perhatikan 4 tahap. 1. Sikap Awal: kaki kiri di depan, lutut sedikit ditekuk, badan condong ke depan, bola dipegang tangan kiri di depan bawah. Tampak Depan: bola di depan sisi tangan pemukul, badan menghadap net, berat badan seimbang.",
      startPct: 0,
      endPct: 28,
    },
    {
      id: "ayunan",
      label: "Ayunan",
      text: "2. Ayunan: tangan kanan diayun lurus ke belakang, bola dilambungkan sedikit saja, mata tetap melihat bola.",
      startPct: 28,
      endPct: 43,
    },
    {
      id: "pukulan",
      label: "Pukulan",
      text: "3. Pukulan: ayunkan tangan kanan dari belakang ke depan, pukul bagian bawah bola setinggi pinggang, kena telapak atau pangkal tangan.",
      startPct: 43,
      endPct: 58,
    },
    {
      id: "lanjutan",
      label: "Gerak Lanjutan",
      text: "4. Gerak Lanjutan: tangan mengikuti arah bola ke depan atas, kaki kanan melangkah ke depan, segera siap bermain.",
      startPct: 58,
      endPct: 72,
    },
    {
      id: "tempo",
      label: "Tempo Normal",
      text: "Tempo Normal: hitung bersama — 1 ayun, 2 pukul, 3 melangkah.",
      startPct: 72,
      endPct: 100,
    },
  ],
};

export function buildBuiltinVideoNarration(
  title: string,
  fileName: string,
  cabor: PjokCaborId,
  caborLabel: string
): VideoNarrationScript {
  const matched = matchPeragaLessonForVideo(title, fileName, cabor);
  const slug = resolvePjokVideoSlug(fileName, title);
  const exactSegments = slug ? EXACT_VIDEO_SEGMENTS_BY_SLUG[slug] : undefined;

  if (exactSegments && exactSegments.length > 0) {
    return {
      title: title || matched?.title || "",
      source: "builtin",
      segments: exactSegments,
      quiz: matched ? buildQuizFromLesson(matched) : undefined,
    };
  }

  if (matched) {
    return buildScriptFromLesson(title, matched);
  }

  return {
    title,
    source: "fallback",
    segments: [
      {
        id: "intro",
        label: "Pembuka",
        text: `Halo anak-anak! Mari kita amati video praktik ${title} pada cabang ${caborLabel}. Perhatikan posisi tubuh dari awal sampai akhir gerakan.`,
        startPct: 0,
        endPct: 34,
      },
      {
        id: "inti",
        label: "Gerak Inti",
        text: `Fokuskan pandangan pada koordinasi kaki, badan, dan tangan saat melakukan ${title}. Lakukan gerakan dengan tenang dan terkontrol.`,
        startPct: 34,
        endPct: 70,
      },
      {
        id: "akhir",
        label: "Penutup",
        text: `Jaga keseimbangan di akhir gerakan lalu kembali ke posisi siap. Klik tombol Baca Video AI jika ingin narasi otomatis yang membaca gambar video ini lebih detail.`,
        startPct: 70,
        endPct: 100,
      },
    ],
    quiz: [
      {
        id: "fb_q1",
        question: `Apa yang harus dijaga saat mempraktikkan ${title}?`,
        options: [
          "Keseimbangan dan koordinasi tubuh",
          "Melakukan secepat mungkin tanpa melihat sekitar",
          "Berlari bebas tanpa mengikuti arahan guru",
        ],
        correctIndex: 0,
        explanation: `Benar! Saat berlatih ${title}, jaga keseimbangan dan koordinasi tubuh agar aman dan rapi.`,
      },
      {
        id: "fb_q2",
        question: "Apa yang sebaiknya dilakukan di akhir setiap gerakan?",
        options: [
          "Langsung meninggalkan lapangan",
          "Kembali ke sikap siap dengan tubuh seimbang",
          "Menutup mata sambil bergerak",
        ],
        correctIndex: 1,
        explanation: "Hebat! Kembali ke sikap siap membantu kita menjaga keseimbangan dan keselamatan.",
      },
    ],
  };
}

function readAiCache(): Record<string, VideoNarrationScript> {
  try {
    const raw = localStorage.getItem(AI_CACHE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, VideoNarrationScript>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function getCachedAiVideoNarration(cacheKey: string): VideoNarrationScript | null {
  if (!cacheKey) return null;
  const cache = readAiCache();
  const hit = cache[cacheKey];
  if (!hit || !Array.isArray(hit.segments) || hit.segments.length === 0) return null;
  return hit;
}

export function saveCachedAiVideoNarration(
  cacheKey: string,
  script: VideoNarrationScript
): void {
  if (!cacheKey || !Array.isArray(script.segments) || script.segments.length === 0) return;
  try {
    const cache = readAiCache();
    cache[cacheKey] = {
      ...script,
      source: "ai",
      updatedAt: new Date().toISOString(),
    };
    const keys = Object.keys(cache);
    if (keys.length > 40) {
      for (const oldKey of keys.slice(0, keys.length - 40)) {
        delete cache[oldKey];
      }
    }
    localStorage.setItem(AI_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // Ignore storage quota issues cleanly
  }
}

export function canCaptureVideoFrames(url: string): boolean {
  if (!url) return false;
  if (url.startsWith("blob:") || url.startsWith("/")) return true;
  try {
    const parsed = new URL(url, window.location.origin);
    if (parsed.origin === window.location.origin) return true;
    return parsed.hostname === "raw.githubusercontent.com";
  } catch {
    return false;
  }
}

/**
 * Captures up to 3 lightweight JPEG keyframes from an active <video> element
 * using an offscreen canvas so Gemini can visually read silent MP4 demonstrations.
 */
export async function captureKeyframesFromVideoUrl(
  videoUrl: string,
  maxFrames = 3
): Promise<{
  durationSec: number;
  frames: Array<{ pct: number; mimeType: "image/jpeg"; data: string }>;
}> {
  if (!canCaptureVideoFrames(videoUrl)) {
    return { durationSec: 0, frames: [] };
  }

  return await new Promise((resolve) => {
    const probe = document.createElement("video");
    probe.muted = true;
    probe.playsInline = true;
    probe.preload = "auto";
    if (!videoUrl.startsWith("blob:") && !videoUrl.startsWith("/")) {
      probe.crossOrigin = "anonymous";
    }

    let settled = false;
    const finish = (result: {
      durationSec: number;
      frames: Array<{ pct: number; mimeType: "image/jpeg"; data: string }>;
    }) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      try {
        probe.pause();
        probe.removeAttribute("src");
        probe.load();
      } catch {
        // ignore cleanup error
      }
      resolve(result);
    };

    const timeoutId = window.setTimeout(() => {
      finish({ durationSec: Number.isFinite(probe.duration) ? probe.duration : 0, frames: [] });
    }, 12000);

    probe.onerror = () => finish({ durationSec: 0, frames: [] });

    probe.onloadedmetadata = async () => {
      const duration = Number.isFinite(probe.duration) && probe.duration > 0 ? probe.duration : 0;
      if (duration <= 0 || probe.videoWidth <= 0 || probe.videoHeight <= 0) {
        finish({ durationSec: duration, frames: [] });
        return;
      }

      const pcts = maxFrames <= 1 ? [50] : maxFrames === 2 ? [25, 75] : [15, 50, 82];
      const maxWidth = 448;
      const scale = Math.min(1, maxWidth / probe.videoWidth);
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(160, Math.round(probe.videoWidth * scale));
      canvas.height = Math.max(90, Math.round(probe.videoHeight * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        finish({ durationSec: duration, frames: [] });
        return;
      }

      const captured: Array<{ pct: number; mimeType: "image/jpeg"; data: string }> = [];
      for (const pct of pcts) {
        const targetSec = Math.max(0.05, Math.min(duration - 0.05, (duration * pct) / 100));
        const seekOk = await new Promise<boolean>((resSeek) => {
          const timer = window.setTimeout(() => resSeek(false), 3200);
          probe.onseeked = () => {
            window.clearTimeout(timer);
            resSeek(true);
          };
          try {
            probe.currentTime = targetSec;
          } catch {
            window.clearTimeout(timer);
            resSeek(false);
          }
        });
        if (!seekOk) continue;

        try {
          ctx.drawImage(probe, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL("image/jpeg", 0.62);
          const commaIdx = dataUrl.indexOf(",");
          const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : "";
          if (base64 && base64.length < 340000) {
            captured.push({ pct, mimeType: "image/jpeg", data: base64 });
          }
        } catch {
          // Canvas tainted or blocked by CORS -> stop gracefully without crashing
          break;
        }
      }

      finish({ durationSec: duration, frames: captured });
    };

    probe.src = videoUrl;
  });
}

export function findActiveSegmentIndex(
  segments: VideoNarrationSegment[],
  progressPct: number
): number {
  if (segments.length === 0) return -1;
  const clamped = Math.max(0, Math.min(100, progressPct));
  for (let i = 0; i < segments.length; i += 1) {
    const seg = segments[i];
    const isLast = i === segments.length - 1;
    if (clamped >= seg.startPct && (isLast ? clamped <= 100 : clamped < seg.endPct)) {
      return i;
    }
  }
  return 0;
}
