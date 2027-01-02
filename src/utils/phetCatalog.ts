export interface PhetSimMeta {
  id: string;
  title: string;
  mapel: string;
  kelasRange: string;
  kelasList: number[];
  description: string;
  embedUrl: string;
  keywords: string[];
}

/**
 * Verified official PhET Interactive Simulations (University of Colorado Boulder, Indonesian UI where available).
 */
export const PHET_SIM_CATALOG: PhetSimMeta[] = [
  {
    id: "states_of_matter",
    title: "Wujud Zat & Perubahannya",
    mapel: "IPAS",
    kelasRange: "Kelas 4–6",
    kelasList: [4, 5, 6],
    description: "Amati gerak partikel zat padat, cair, dan gas saat dipanaskan atau didinginkan.",
    embedUrl: "https://phet.colorado.edu/sims/html/states-of-matter-basics/latest/states-of-matter-basics_in.html",
    keywords: ["wujud zat", "padat", "cair", "gas", "mencair", "membeku", "menguap", "perubahan wujud"],
  },
  {
    id: "forces_motion",
    title: "Gaya & Gerak Dasar",
    mapel: "IPAS",
    kelasRange: "Kelas 4–6",
    kelasList: [4, 5, 6],
    description: "Simulasi tarik tambang, dorongan, dan gaya gesek untuk memahami gerak benda.",
    embedUrl: "https://phet.colorado.edu/sims/html/forces-and-motion-basics/latest/forces-and-motion-basics_in.html",
    keywords: ["gaya", "gesek", "dorong", "tarik", "gerak benda", "newton", "kecepatan"],
  },
  {
    id: "circuit_dc",
    title: "Rangkaian Listrik Sederhana",
    mapel: "IPAS",
    kelasRange: "Kelas 5–6",
    kelasList: [5, 6],
    description: "Rakit baterai, kabel, sakelar, dan lampu seri atau paralel langsung secara interaktif.",
    embedUrl: "https://phet.colorado.edu/sims/html/circuit-construction-kit-dc/latest/circuit-construction-kit-dc_in.html",
    keywords: ["listrik", "rangkaian", "seri", "paralel", "sakelar", "lampu", "baterai", "arus listrik"],
  },
  {
    id: "energy_forms",
    title: "Bentuk & Perubahan Energi",
    mapel: "IPAS",
    kelasRange: "Kelas 4–6",
    kelasList: [4, 5, 6],
    description: "Ubah energi matahari, air, panas, dan gerak menjadi listrik atau cahaya.",
    embedUrl: "https://phet.colorado.edu/sims/html/energy-forms-and-changes/latest/energy-forms-and-changes_in.html",
    keywords: ["energi", "panas", "kalor", "surya", "energi alternatif", "perubahan energi", "listrik"],
  },
  {
    id: "fraction_matcher",
    title: "Cocokkan Pecahan",
    mapel: "Matematika",
    kelasRange: "Kelas 3–6",
    kelasList: [3, 4, 5, 6],
    description: "Latihan mencocokkan nilai pecahan senilai dengan gambar dan angka.",
    embedUrl: "https://phet.colorado.edu/sims/html/fraction-matcher/latest/fraction-matcher_in.html",
    keywords: ["pecahan", "senilai", "pembilang", "penyebut"],
  },
  {
    id: "area_builder",
    title: "Membangun Luas & Keliling",
    mapel: "Matematika",
    kelasRange: "Kelas 3–5",
    kelasList: [3, 4, 5],
    description: "Susun petak satuan warna-warni untuk memahami luas dan keliling bangun datar.",
    embedUrl: "https://phet.colorado.edu/sims/html/area-builder/latest/area-builder_in.html",
    keywords: ["luas", "keliling", "persegi", "persegi panjang", "bangun datar"],
  },
  {
    id: "balancing_act",
    title: "Keseimbangan & Pengukuran Berat",
    mapel: "Matematika",
    kelasRange: "Kelas 3–6",
    kelasList: [3, 4, 5, 6],
    description: "Letakkan beban pada papan jungkat-jungkit untuk memahami keseimbangan & perbandingan.",
    embedUrl: "https://phet.colorado.edu/sims/html/balancing-act/latest/balancing-act_in.html",
    keywords: ["berat", "massa", "keseimbangan", "timbangan", "tuas", "pengungkit", "jungkat"],
  },
  {
    id: "natural_selection",
    title: "Adaptasi & Lingkungan Hidup",
    mapel: "IPAS",
    kelasRange: "Kelas 5–6",
    kelasList: [5, 6],
    description: "Simulasi bagaimana hewan bertahan hidup dan beradaptasi dengan lingkungannya.",
    embedUrl: "https://phet.colorado.edu/sims/html/natural-selection/latest/natural-selection_in.html",
    keywords: ["adaptasi", "lingkungan", "bertahan hidup", "habitat", "populasi"],
  },
  {
    id: "gravity_orbits",
    title: "Gravitasi & Orbit Tata Surya",
    mapel: "IPAS",
    kelasRange: "Kelas 5–6",
    kelasList: [5, 6],
    description: "Simulasi orbit Bumi, Bulan, dan Matahari untuk memahami gerak planet dan tata surya.",
    embedUrl: "https://phet.colorado.edu/sims/html/gravity-and-orbits/latest/gravity-and-orbits_in.html",
    keywords: ["tata surya", "planet", "bumi", "matahari", "bulan", "orbit", "gravitasi", "rotasi", "revolusi"],
  },
];

export function isAllowedSimEmbedUrl(raw: string | undefined): string {
  if (!raw) return "";
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== "https:") return "";
    const host = parsed.hostname.toLowerCase();
    if (
      host === "phet.colorado.edu" ||
      host === "www.geogebra.org" ||
      host === "geogebra.org" ||
      host === "wordwall.net"
    ) {
      return parsed.toString();
    }
    return "";
  } catch {
    return "";
  }
}

export function findMatchingPhetSims(mapel: string, topik: string): PhetSimMeta[] {
  const haystack = `${mapel} ${topik}`.toLowerCase();
  return PHET_SIM_CATALOG.filter((sim) =>
    sim.keywords.some((kw) => haystack.includes(kw))
  );
}
