import type { ModelPartInfo } from "./glbGlossary.ts";
import { CURATED_MODEL_CATALOG } from "./customModelCatalog.ts";

export interface CustomModelRecord {
  id: string;
  title: string;
  fileName: string;
  url: string;
  source: "upload" | "folder" | "link";
  mapel: string;
  topic?: string;
  kelasList: number[];
  description: string;
  funFact?: string;
  parts?: ModelPartInfo[];
  sizeBytes?: number;
  createdAt: string;
  createdBy?: string;
  userEdited?: boolean;
}

export interface SuggestedModelMeta {
  title: string;
  topic?: string;
  mapel: string;
  kelasList: number[];
  description: string;
  funFact: string;
  parts?: ModelPartInfo[];
}

interface KeywordRule {
  pattern: RegExp;
  meta: SuggestedModelMeta;
}

const KEYWORD_RULES: KeywordRule[] = [
  {
    pattern: /\blungs?\b|paru|respir|breath|bronch|trachea/,
    meta: {
      title: "Paru-Paru (Sistem Pernapasan Manusia)",
      mapel: "IPAS",
      kelasList: [5, 6],
      description:
        "Model 3D organ paru-paru untuk mengamati bentuk bronkus, bronkiolus, serta cara kerja pernapasan manusia saat menghirup oksigen dan mengembuskan karbon dioksida.",
      funFact:
        "Di dalam paru-paru terdapat jutaan kantung udara kecil bernama alveolus tempat bertukarnya oksigen ke dalam darah.",
    },
  },
  {
    pattern: /heart|jantung|cardio|circulat|peredaran/,
    meta: {
      title: "Jantung (Sistem Peredaran Darah)",
      mapel: "IPAS",
      kelasList: [5, 6],
      description:
        "Model 3D jantung manusia untuk mengenali empat ruang utama (serambi kanan, serambi kiri, bilik kanan, bilik kiri) dan perannya memompa darah ke seluruh tubuh.",
      funFact:
        "Jantung anak SD berdetak sekitar 70–100 kali setiap menit tanpa pernah berhenti beristirahat.",
    },
  },
  {
    pattern: /digest|stomach|lambung|usus|pencernaan|intestin|liver|hati/,
    meta: {
      title: "Sistem Pencernaan Manusia",
      mapel: "IPAS",
      kelasList: [5, 6],
      description:
        "Model 3D organ pencernaan untuk mempelajari perjalanan makanan mulai dari mulut, kerongkongan, lambung, usus halus, hingga usus besar.",
      funFact:
        "Usus halus orang dewasa panjangnya sekitar 6 meter, tetapi terlipat rapi di dalam rongga perut.",
    },
  },
  {
    pattern: /skeleton|rangka|tulang|skull|tengkorak|bone|spine/,
    meta: {
      title: "Rangka & Tulang Manusia",
      mapel: "IPAS",
      kelasList: [5, 6],
      description:
        "Model 3D kerangka manusia untuk mengenali bagian tengkorak, rangka badan, dan anggota gerak serta fungsinya menopang tubuh dan melindungi organ dalam.",
      funFact:
        "Bayi lahir dengan sekitar 270 tulang, lalu sebagian menyatu hingga orang dewasa memiliki 206 tulang.",
    },
  },
  {
    pattern: /brain|otak|nerv|saraf|neuron/,
    meta: {
      title: "Otak & Sistem Saraf Manusia",
      mapel: "IPAS",
      kelasList: [5, 6],
      description:
        "Model 3D otak manusia sebagai pusat kendali tubuh untuk berpikir, mengingat, merasakan, dan mengatur seluruh gerakan.",
      funFact:
        "Meski berat otak hanya sekitar 2% dari berat badan, organ ini menggunakan hampir 20% energi tubuh.",
    },
  },
  {
    pattern: /\beye\b|mata|retina|pupil|lensa/,
    meta: {
      title: "Anatomi Mata (Indra Penglihatan)",
      mapel: "IPAS",
      kelasList: [4, 5, 6],
      description:
        "Model 3D bagian-bagian mata seperti kornea, pupil, iris, lensa, dan retina yang bekerja sama membantu kita melihat benda di sekitar.",
      funFact:
        "Bagian iris mata memiliki pola yang unik di setiap orang, sama uniknya seperti sidik jari.",
    },
  },
  {
    pattern: /\bear\b|telinga|cochlea|koklea|gendang/,
    meta: {
      title: "Anatomi Telinga (Indra Pendengaran)",
      mapel: "IPAS",
      kelasList: [4, 5, 6],
      description:
        "Model 3D telinga luar, telinga tengah, dan telinga dalam untuk memahami proses bunyi merambat sampai diterjemahkan oleh otak.",
      funFact:
        "Selain untuk mendengar, telinga bagian dalam juga berfungsi menjaga keseimbangan tubuh saat kita berjalan atau berlari.",
    },
  },
  {
    pattern: /tooth|teeth|gigi|molar/,
    meta: {
      title: "Struktur Gigi Manusia",
      mapel: "IPAS",
      kelasList: [4, 5],
      description:
        "Model 3D bagian dan jenis gigi (seri, taring, geraham) untuk memahami fungsi pengunyahan serta pentingnya menjaga kesehatan gigi.",
      funFact:
        "Lapisan luar gigi bernama email adalah jaringan paling keras di dalam tubuh manusia.",
    },
  },
  {
    pattern: /kidney|ginjal|urinary|ekskresi/,
    meta: {
      title: "Ginjal (Sistem Ekskresi)",
      mapel: "IPAS",
      kelasList: [5, 6],
      description:
        "Model 3D organ ginjal berbentuk seperti kacang merah yang menyaring sisa zat dari darah untuk dikeluarkan sebagai urine.",
      funFact:
        "Setiap hari ginjal menyaring sekitar 150–180 liter darah di dalam tubuh manusia.",
    },
  },
  {
    pattern: /plant.?cell|sel.?tumbuhan|chloroplast|animal.?cell|sel.?hewan/,
    meta: {
      title: "Struktur Sel Tumbuhan / Hewan",
      mapel: "IPAS",
      kelasList: [5, 6],
      description:
        "Model 3D bagian-bagian sel seperti dinding sel, inti sel, dan sitoplasma untuk mengenali satuan terkecil penyusun makhluk hidup.",
      funFact:
        "Sel tumbuhan memiliki dinding sel yang kaku dan kloroplas untuk berfotosintesis, sedangkan sel hewan tidak.",
    },
  },
  {
    pattern: /flower|bunga|plant|tumbuhan|leaf|daun|root|akar|fotosintesis|photosynth/,
    meta: {
      title: "Bagian Tumbuhan & Bunga",
      mapel: "IPAS",
      kelasList: [3, 4, 5],
      description:
        "Model 3D tumbuhan/bunga untuk mengenali kelopak, mahkota, benang sari, putik, daun, dan perannya dalam perkembangbiakan serta fotosintesis.",
      funFact:
        "Warna cerah dan bau harum mahkota bunga berguna untuk menarik serangga agar membantu penyerbukan.",
    },
  },
  {
    pattern: /butterfly|kupu|metamorf|caterpillar|ulat|pupa|cocoon/,
    meta: {
      title: "Daur Hidup Kupu-Kupu",
      mapel: "IPAS",
      kelasList: [3, 4],
      description:
        "Model 3D metamorfosis sempurna kupu-kupu melalui tahap telur, ulat (larva), kepompong (pupa), hingga kupu-kupu dewasa.",
      funFact:
        "Saat menjadi kupu-kupu dewasa, serangga ini mengecap rasa nektar bunga menggunakan kakinya.",
    },
  },
  {
    pattern: /frog|katak|tadpole|berudu/,
    meta: {
      title: "Daur Hidup Katak",
      mapel: "IPAS",
      kelasList: [3, 4],
      description:
        "Model 3D perubahan bentuk katak mulai dari telur, berudu (kecebong), berudu berkaki, katak muda, hingga katak dewasa.",
      funFact:
        "Berudu bernapas menggunakan insang di dalam air, sedangkan katak dewasa bernapas dengan paru-paru dan kulit.",
    },
  },
  {
    pattern: /volcano|gunung.?berapi|lava|magma|eruption/,
    meta: {
      title: "Penampang Gunung Berapi",
      mapel: "IPAS",
      kelasList: [4, 5, 6],
      description:
        "Model 3D lapisan dalam gunung berapi yang memperlihatkan dapur magma, pipa kepundan, kawah, serta aliran lava saat erupsi.",
      funFact:
        "Indonesia terletak di jalur Cincin Api Pasifik sehingga memiliki lebih dari 120 gunung api aktif.",
    },
  },
  {
    pattern: /earth.*layer|layer.*earth|lapisan.?bumi|crust|mantle|core|tectonic/,
    meta: {
      title: "Struktur Lapisan Bumi",
      mapel: "IPAS",
      kelasList: [5, 6],
      description:
        "Model 3D penampang Bumi yang memperlihatkan kerak bumi, mantel, inti luar, dan inti dalam planet kita.",
      funFact:
        "Suhu di pusat inti dalam Bumi sangat panas, diperkirakan mencapai sekitar 5.000°C—hampir sepanas permukaan Matahari.",
    },
  },
  {
    pattern: /solar|tata.?surya/,
    meta: {
      title: "Tata Surya 3D Beranimasi",
      mapel: "IPAS",
      kelasList: [5, 6],
      description:
        "Model 3D Tata Surya lengkap dengan animasi orbit. Klik langsung Matahari, Merkurius, Venus, Bumi, Bulan, Mars, Jupiter, Saturnus, Uranus, Neptunus, atau Pluto pada model 3D maupun tombol bagian di bawah untuk membaca penjelasan Bahasa Indonesia.",
      funFact:
        "Semua planet berputar mengelilingi Matahari (revolusi) sekaligus berputar pada porosnya sendiri (rotasi).",
    },
  },
  {
    pattern: /planet|earth|bumi|mars|jupiter|saturn|mercury|venus|uranus|neptune|moon|bulan|sun|matahari/,
    meta: {
      title: "Model 3D Benda Langit / Planet",
      mapel: "IPAS",
      kelasList: [5, 6],
      description:
        "Model 3D planet atau komponen Tata Surya untuk diamati lebih dekat bersama materi rotasi, revolusi, dan ciri tiap planet dalam Bahasa Indonesia.",
      funFact:
        "Setiap planet di Tata Surya memiliki ukuran, warna, suhu, serta lama waktu putaran yang berbeda-beda.",
    },
  },
  {
    pattern: /circuit|listrik|battery|baterai|bulb|lampu|switch|sakelar|motor/,
    meta: {
      title: "Rangkaian Listrik Sederhana",
      mapel: "IPAS",
      kelasList: [5, 6],
      description:
        "Model 3D rangkaian listrik untuk memahami alur arus listrik dari sumber daya (baterai) melalui kabel dan sakelar menuju lampu.",
      funFact:
        "Arus listrik hanya mengalir apabila rangkaian dalam keadaan tertutup tanpa ada kabel yang terputus.",
    },
  },
  {
    pattern: /wind.?turbine|kincir|solar.?panel|panel.?surya|energi|energy|generator/,
    meta: {
      title: "Energi Terbarukan (Kincir / Panel Surya)",
      mapel: "IPAS",
      kelasList: [4, 5, 6],
      description:
        "Model 3D pembangkit energi ramah lingkungan untuk mempelajari perubahan energi angin atau cahaya matahari menjadi energi listrik.",
      funFact:
        "Energi angin dan matahari disebut energi terbarukan karena tidak akan habis meski dipakai setiap hari.",
    },
  },
  {
    pattern: /magnet|compass|kompas/,
    meta: {
      title: "Magnet & Arah Mata Angin",
      mapel: "IPAS",
      kelasList: [4, 5, 6],
      description:
        "Model 3D magnet atau kompas untuk mengamati kutub utara-selatan, gaya tarik-menolak, dan pemanfaatannya sebagai penunjuk arah.",
      funFact:
        "Jarum kompas selalu mengarah ke utara–selatan karena tertarik oleh medan magnet raksasa milik Bumi.",
    },
  },
  {
    pattern: /cube|kubus|prism|prisma|pyramid|limas|cone|kerucut|cylinder|tabung|sphere|balok|geometry|bangun/,
    meta: {
      title: "Model 3D Bangun Ruang",
      mapel: "Matematika",
      kelasList: [4, 5, 6],
      description:
        "Model 3D bangun ruang untuk mengamati jumlah sisi, rusuk, titik sudut, serta konsep luas permukaan dan volume.",
      funFact:
        "Memutar bangun ruang dari berbagai arah membantu kita memahami perbedaan sisi datar dan sisi lengkung.",
    },
  },
  {
    pattern: /soccer|football|futsal|sepak|basket|drib(?:el|ble)|volley|voli|badminton|kasti|silat|sport|olahraga|ball|bola|chest.?pass|bounce.?pass|overhead.?pass|lay.?up/,
    meta: {
      title: "Model 3D Olahraga & Permainan PJOK",
      mapel: "PJOK",
      kelasList: [3, 4, 5, 6],
      description:
        "Model 3D perlengkapan atau gerakan olahraga untuk mendukung penjelasan teknik dasar dan aturan permainan PJOK.",
      funFact:
        "Olahraga teratur setiap hari membantu menguatkan otot, jantung, dan daya tahan tubuh anak.",
    },
  },
  {
    pattern: /mosque|masjid|kaaba|kabah|wudu|sholat|quran/,
    meta: {
      title: "Model 3D Materi PAI",
      mapel: "PAI",
      kelasList: [1, 2, 3, 4, 5, 6],
      description:
        "Model 3D pendukung pembelajaran Pendidikan Agama Islam untuk diamati bersama siswa di kelas.",
      funFact:
        "Mengamati bentuk secara langsung membantu siswa lebih mudah memahami dan mengingat materi pembelajaran.",
    },
  },
  {
    pattern: /garuda|pancasila|indonesia|flag|bendera|map|peta|monas|rumah.?gadang/,
    meta: {
      title: "Model 3D Kebangsaan & Pancasila",
      mapel: "Pendidikan Pancasila",
      kelasList: [1, 2, 3, 4, 5, 6],
      description:
        "Model 3D pendukung materi Pendidikan Pancasila, persatuan, dan pengenalan wilayah Indonesia.",
      funFact:
        "Indonesia memiliki lebih dari 17.000 pulau yang dipersatukan dalam semangat Bhinneka Tunggal Ika.",
    },
  },
  {
    pattern: /angklung|anklung|gamelan|sasando|kendang|kolintang|musik/,
    meta: {
      title: "Alat Musik Tradisional Nusantara",
      mapel: "Seni Budaya",
      kelasList: [3, 4, 5, 6],
      description:
        "Model 3D alat musik tradisional Indonesia untuk mengenali bentuk, bahan pembuat, cara memainkan, dan asal daerahnya.",
      funFact:
        "Angklung telah diakui UNESCO sebagai Warisan Budaya Takbenda Kemanusiaan sejak tahun 2010.",
    },
  },
  {
    pattern: /abacus|sempoa|soroban|pizza|scales|timbangan|matematika|pecahan/,
    meta: {
      title: "Alat Peraga Matematika 3D",
      mapel: "Matematika",
      kelasList: [1, 2, 3, 4, 5, 6],
      description:
        "Model 3D alat peraga matematika untuk mempermudah pemahaman berhitung, pecahan, dan pengukuran berat secara visual.",
      funFact:
        "Belajar konsep matematika menggunakan benda nyata 3D membantu siswa memahami hubungan angka dengan lebih cepat.",
    },
  },
];

export function formatFileNameToTitle(fileName: string): string {
  const base = fileName
    .replace(/\.glb$/i, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!base) return "Model 3D Interaktif";
  return base
    .split(" ")
    .map((w) => (w.length > 0 ? w[0].toUpperCase() + w.slice(1) : ""))
    .join(" ")
    .slice(0, 90);
}

export function suggestModelMeta(fileName: string): SuggestedModelMeta {
  const curated = CURATED_MODEL_CATALOG[fileName];
  if (curated) {
    return {
      title: curated.title,
      topic: curated.topic,
      mapel: curated.mapel,
      kelasList: curated.kelasList,
      description: curated.description,
      funFact: curated.funFact,
      parts: curated.parts,
    };
  }
  const lower = fileName.toLowerCase();
  for (const rule of KEYWORD_RULES) {
    if (rule.pattern.test(lower)) {
      if (rule.meta.mapel === "PJOK" && rule.meta.title === "Model 3D Olahraga & Permainan PJOK") {
        return {
          ...rule.meta,
          title: formatFileNameToTitle(fileName),
        };
      }
      return rule.meta;
    }
  }
  return {
    title: formatFileNameToTitle(fileName),
    mapel: "IPAS",
    kelasList: [5, 6],
    description:
      "Model 3D interaktif yang dapat diputar, diperbesar, dan diamati bersama siswa di kelas. Kamu bisa mengubah judul, kelas, mapel, dan penjelasan lengkapnya kapan saja.",
    funFact:
      "Gunakan mouse atau sentuhan layar untuk memutar model 360° dan mengamati detail setiap bagiannya.",
  };
}

export function formatBytes(bytes?: number): string {
  if (!bytes || !Number.isFinite(bytes) || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
