export type AtletikRoleCode = 'SPR' | 'EST' | 'GAW' | 'LJP' | 'TLP' | 'STR';

export type AtletikTeam = 'blue' | 'orange' | 'official';

export type AtletikDrillId =
  | 'lari_f1'
  | 'start_jongkok'
  | 'sprint_100m'
  | 'estafet_4x100'
  | 'lari_gawang'
  | 'lompat_jauh'
  | 'tolak_peluru'
  | 'free_flow';

export type AtletikViolationId =
  | 'false_start'
  | 'lane_violation'
  | 'foul_jump'
  | 'baton_drop';

export interface AtletikRoleMeta {
  code: AtletikRoleCode;
  name: string;
  shortName: string;
  color: string;
  description: string;
  keyTasks: string[];
}

export interface AtletikPlayerData {
  id: string;
  number: number;
  name: string;
  team: AtletikTeam;
  role: AtletikRoleCode;
  lane?: number; // 1..8 on main straightaway
  homeX: number;
  homeZ: number;
  facingX: number;
  facingZ: number;
}

export interface AtletikDrillMeta {
  id: AtletikDrillId;
  label: string;
  shortLabel: string;
  description: string;
  cue: string;
}

export interface AtletikViolationMeta {
  id: AtletikViolationId;
  label: string;
  rule: string;
  consequence: string;
  cameraHint: string;
}

export interface AtletikRuleItem {
  category: string;
  title: string;
  rule: string;
  penalty: string;
}

export interface AtletikStadiumDims {
  straightHalf: number; // 28 m half-straight
  innerRadius: number; // 7.2 m inner grass curve
  laneWidth: number; // 1.2 m per lane
  laneCount: number; // 8 lanes
  outerRadius: number; // innerRadius + laneWidth * laneCount = 16.8 m
  startX: number; // -23
  finishX: number; // +23
  relayZoneStart: number; // -5
  relayZoneEnd: number; // +5
  ljRunwayStart: number; // -17
  ljBoardX: number; // +3.5
  ljPitStartX: number; // +4.5
  ljPitEndX: number; // +13.5
  ljZ: number; // +2.3
  spCircleX: number; // -14.0
  spCircleZ: number; // -2.5
  spCircleRadius: number; // 1.07 m (official 2.135 m dia)
  spSectorAngleRad: number; // 34.92 deg
  // Formula 1 (Kids' Athletics) Circuit geometry on the foreground straightaway
  f1ZoneStartX: number; // -18
  f1ZoneEndX: number; // -12
  f1LowerZ: number; // 14.8 (outgoing: start -> roll mat -> 3 mini hurdles)
  f1UpperZ: number; // 9.2 (return: 6 slalom cones -> corner -> exchange)
  f1RightX: number; // +17.5 (corner bend)
  f1LeftX: number; // -18.5 (corner bend)
  f1MatX: number; // -10.0
  f1HurdleXs: number[]; // [-3.0, +4.0, +11.0]
  f1SlalomXs: number[]; // [+10.5, +6.5, +2.5, -1.5, -5.5, -9.5]
}

export const ATHLETICS_STADIUM_DIMS: AtletikStadiumDims = {
  straightHalf: 28,
  innerRadius: 7.2,
  laneWidth: 1.2,
  laneCount: 8,
  outerRadius: 16.8,
  startX: -23,
  finishX: 23,
  relayZoneStart: -5,
  relayZoneEnd: 5,
  ljRunwayStart: -17,
  ljBoardX: 3.5,
  ljPitStartX: 4.5,
  ljPitEndX: 13.5,
  ljZ: 2.3,
  spCircleX: -14,
  spCircleZ: -2.5,
  spCircleRadius: 1.07,
  spSectorAngleRad: (34.92 * Math.PI) / 180,
  f1ZoneStartX: -17.5,
  f1ZoneEndX: -12.5,
  f1LowerZ: 14.8,
  f1UpperZ: 9.2,
  f1RightX: 17.5,
  f1LeftX: -17.5,
  f1MatX: -9.8,
  f1HurdleXs: [-2.5, 4.2, 10.9],
  f1SlalomXs: [10.5, 6.6, 2.7, -1.2, -5.1, -9.0],
};

export function getLaneCenterZ(lane: number, dims = ATHLETICS_STADIUM_DIMS): number {
  const clamped = Math.max(1, Math.min(dims.laneCount, lane));
  return dims.innerRadius + (clamped - 0.5) * dims.laneWidth;
}

export const ATHLETICS_SPECS = [
  { label: 'Sirkuit Lari F1 (SD)', value: '±80 m (4 × 20 m)' },
  { label: 'Area F1 / Matras', value: '25 × 12 m · Matras 2 × 1 m' },
  { label: 'Gawang Mini F1', value: '3 buah · Tinggi 40–50 cm' },
  { label: 'Slalom F1', value: '6–8 cone · Jarak 2–3 m' },
  { label: 'Zona Oper Gelang F1', value: 'Panjang 10 m' },
  { label: 'Lintasan Oval Standar', value: '400 m · 8 jalur × 1,22 m' },
  { label: 'Zona Estafet 4×100 m', value: '30 m (garis kuning)' },
  { label: 'Gawang Dewasa / Junior', value: 'Tinggi 0,84–1,067 m' },
  { label: 'Lompat Jauh', value: 'Awalan 40 m · Bak 9 × 2,75 m' },
  { label: 'Papan Tolak', value: 'Lebar 20 cm · Plastisin 10 cm' },
  { label: 'Tolak Peluru', value: 'Lingkaran Ø 2,135 m · 34,92°' },
];

export const ATHLETICS_RULES: AtletikRuleItem[] = [
  {
    category: 'Lari F1',
    title: 'Urutan Rintangan Formula 1',
    rule: 'Pelari wajib melakukan start/guling depan di matras, melompati 3 gawang mini, memutari bendera tikungan, melewati seluruh cone slalom zig-zag, lalu mengoper gelang estafet di zona kuning.',
    penalty: 'Jika gawang jatuh, cone terlewat, atau guling tidak sah → wajib mengulang atau penalti waktu.',
  },
  {
    category: 'Start & Sprint',
    title: 'Aba-aba Start Jongkok',
    rule: 'Resmi 3 aba-aba: Bersedia (tangan di belakang garis, lutut belakang menyentuh tanah), Siap (pinggul naik lebih tinggi dari bahu), Ya! (peluit/tembakan).',
    penalty: 'Curi start sebelum aba-aba Ya! berakibat peringatan atau diskualifikasi (DQ).',
  },
  {
    category: 'Estafet',
    title: 'Zona Pergantian Tongkat/Gelang',
    rule: 'Tongkat/gelang wajib berpindah tangan di dalam zona pergantian yang ditandai garis kuning.',
    penalty: 'Pergantian di luar batas zona kuning dinyatakan diskualifikasi.',
  },
  {
    category: 'Lintasan',
    title: 'Disiplin Jalur Lari',
    rule: 'Nomor sprint (100 m) & lari gawang wajib tetap di jalur masing-masing dari start hingga finis.',
    penalty: 'Menginjak garis dalam dan mengganggu pelari lain berakibat diskualifikasi.',
  },
  {
    category: 'Lompat Jauh',
    title: 'Papan Tolakan & Pengukuran',
    rule: 'Tolakan dilakukan dengan satu kaki di belakang atau tepat di papan putih. Jarak diukur dari tepi papan ke bekas tubuh terdekat di pasir.',
    penalty: 'Menyentuh batas plastisin merah → bendera merah diangkat (FOUL / tidak sah).',
  },
  {
    category: 'Tolak Peluru',
    title: 'Gerakan Mendorong & Lingkaran',
    rule: 'Peluru harus ditempelkan di leher di bawah rahang dan didorong (bukan dilempar) ke dalam sektor 34,92°. Keluar melalui setengah bagian belakang lingkaran.',
    penalty: 'Melempar dari belakang bahu atau keluar lewat bagian depan lingkaran → FOUL.',
  },
];

export const ATHLETICS_ROLES: AtletikRoleMeta[] = [
  {
    code: 'SPR',
    name: 'Sprinter (Lari Cepat)',
    shortName: 'Sprinter',
    color: '#2563EB',
    description: 'Berlari dengan kecepatan maksimal dari start jongkok hingga melewati garis finis dengan condong dada.',
    keyTasks: [
      'Respon cepat aba-aba Bersedia–Siap–Ya!',
      'Ayunan lengan kuat 90° sejajar arah lari',
      'Angkat lutut tinggi & dorongan ujung kaki (ball of foot)',
    ],
  },
  {
    code: 'EST',
    name: 'Pelari Estafet / F1',
    shortName: 'Estafet / F1',
    color: '#0EA5E9',
    description: 'Mengoper gelang/tongkat estafet secara mulus di zona pergantian dan lincah melewati rintangan slalom & gawang mini.',
    keyTasks: [
      'Siap berlari lebih awal di zona pergantian kuning',
      'Gunakan teknik guling, lompat gawang mini, dan zig-zag cone rapi',
      'Oper gelang/tongkat tetap di dalam batas zona',
    ],
  },
  {
    code: 'GAW',
    name: 'Pelari Gawang',
    shortName: 'Gawang',
    color: '#0284C7',
    description: 'Menjaga ritme langkah cepat sambil melompati rintangan gawang serendah dan sehalus mungkin.',
    keyTasks: [
      'Kaki depan (lead leg) lurus aktif melewati puncak gawang',
      'Kaki belakang (trail leg) ditarik menyamping mendatar',
      'Jaga condong badan ke depan & langsung mendarat aktif',
    ],
  },
  {
    code: 'LJP',
    name: 'Pelompat Jauh',
    shortName: 'Lompat Jauh',
    color: '#EA580C',
    description: 'Menggabungkan kecepatan awalan, tolakan kuat di papan kayu, melayang di udara, dan mendarat aman di bak pasir.',
    keyTasks: [
      'Kecepatan maksimal terkendali tepat sebelum papan tolakan',
      'Tolakan satu kaki kuat tanpa melewati garis merah plastisin',
      'Dorong kedua kaki ke depan saat mendarat & jatuh ke depan',
    ],
  },
  {
    code: 'TLP',
    name: 'Penolak Peluru',
    shortName: 'Tolak Peluru',
    color: '#D97706',
    description: 'Mendorong bola besi dari leher (bukan melempar!) dengan sudut lepas optimal sekitar 38°–42° ke sektor lemparan.',
    keyTasks: [
      'Tempelkan peluru di bawah rahang/tulang leher sebelum menolak',
      'Gerak luncur/putar dari kaki belakang menuju pinggul dan bahu',
      'Jaga kaki tetap di dalam lingkaran setelah tolakan',
    ],
  },
  {
    code: 'STR',
    name: 'Starter & Juri Lintasan',
    shortName: 'Starter',
    color: '#10B981',
    description: 'Memberi aba-aba resmi Bersedia–Siap–Ya!, mengawasi curi start, gawang/cone F1, serta mengukur jarak lompatan dan tolakan.',
    keyTasks: [
      'Pastikan seluruh pelari tenang sebelum aba-aba tembakan/peluit',
      'Awasi rintangan F1, garis lintasan & zona pergantian tongkat/gelang',
      'Ukur jarak sah dari tepi papan tolakan / bibir lingkaran',
    ],
  },
];

export const ATHLETICS_ROLE_MAP: Record<AtletikRoleCode, AtletikRoleMeta> = Object.fromEntries(
  ATHLETICS_ROLES.map((r) => [r.code, r]),
) as Record<AtletikRoleCode, AtletikRoleMeta>;

export const ATHLETICS_DRILLS: AtletikDrillMeta[] = [
  {
    id: 'lari_f1',
    label: 'Lari F1 (Kids)',
    shortLabel: 'Lari F1',
    description: 'Nomor lomba favorit PJOK SD/O2SN: Start → Guling Depan Matras → 3 Gawang Mini → Tikungan Bendera → Slalom 6 Cone → Oper Gelang!',
    cue: 'Lompati gawang mini tanpa menjatuhkannya, zig-zag rapi di semua cone, dan oper gelang tepat di zona kuning!',
  },
  {
    id: 'start_jongkok',
    label: 'Start Jongkok',
    shortLabel: 'Start',
    description: 'Simulasi aba-aba resmi Bersedia → Siap → Ya! di atas balok start dengan posisi tangan & kaki menapak presisi.',
    cue: 'Perhatikan: saat Bersedia lutut belakang menyentuh lintasan & tangan rata di garis; saat Siap pinggul naik lebih tinggi dari bahu!',
  },
  {
    id: 'sprint_100m',
    label: 'Sprint 100 m',
    shortLabel: 'Sprint',
    description: 'Perlombaan lari cepat antar lintasan hingga menembus pita garis finis.',
    cue: 'Bandingkan frekuensi langkah, ayunan lengan, dan condong dada saat menyentuh pita finis!',
  },
  {
    id: 'estafet_4x100',
    label: 'Estafet 4×100 m',
    shortLabel: 'Estafet',
    description: 'Operan tongkat estafet berkecepatan tinggi di dalam zona pergantian kuning.',
    cue: 'Penerima mulai melaju sebelum pelari pertama masuk zona, lalu tongkat berpindah di dalam batas zona!',
  },
  {
    id: 'lari_gawang',
    label: 'Lari Gawang',
    shortLabel: 'Gawang',
    description: 'Ritme lari cepat melompati deretan gawang lintasan dengan kaki depan & belakang terkontrol.',
    cue: 'Minimalkan waktu melayang di atas gawang agar kecepatan horizontal tetap tinggi.',
  },
  {
    id: 'lompat_jauh',
    label: 'Lompat Jauh',
    shortLabel: 'Lompat',
    description: 'Awalan di lintasan, tolakan di papan kayu, melayang di udara (hang/gaya menggantung), dan mendarat di bak pasir.',
    cue: 'Pastikan ujung sepatu tumpu tidak menginjak bidang plastisin merah di depan papan tolakan.',
  },
  {
    id: 'tolak_peluru',
    label: 'Tolak Peluru',
    shortLabel: 'Peluru',
    description: 'Gerak meluncur di lingkaran beton, tolakan lengan eksplosif sudut ~40°, hingga jatuh di sektor 34,92°.',
    cue: 'Peluru wajib didorong dari leher—bukan dilempar seperti bola kasti!',
  },
  {
    id: 'free_flow',
    label: 'Simulasi Stadion',
    shortLabel: 'Semua',
    description: 'Tampilkan seluruh nomor lintasan & lapangan aktif bersamaan (sprint, gawang, lompat jauh, tolak peluru).',
    cue: 'Putar & cubit layar untuk mengamati seluruh zona Stadion Atletik dari berbagai sudut!',
  },
];

export const ATHLETICS_VIOLATIONS: AtletikViolationMeta[] = [
  {
    id: 'false_start',
    label: 'Curi Start',
    rule: 'Pelari meninggalkan balok start sebelum aba-aba tembakan/peluit dibunyikan.',
    consequence: 'Diskualifikasi (peringatan merah / dikeluarkan dari perlombaan).',
    cameraHint: 'Fokus ke pelari lintasan 4 di balok start.',
  },
  {
    id: 'lane_violation',
    label: 'Injak Garis',
    rule: 'Pelari sprint berpindah lintasan atau menginjak garis dalam yang merugikan pelari lain.',
    consequence: 'Catatan pelanggaran & potensi diskualifikasi lintasan.',
    cameraHint: 'Amati pelari lintasan 3 yang menyimpang keluar garis putih.',
  },
  {
    id: 'foul_jump',
    label: 'Tolakan Gagal',
    rule: 'Pelompat jauh melewati papan tolakan dan menyentuh batas merah (plastisin).',
    consequence: 'Bendera merah diangkat · Lompatan tidak sah (FOUL).',
    cameraHint: 'Lihat papan tolakan merah di tepi bak pasir lompat jauh.',
  },
  {
    id: 'baton_drop',
    label: 'Tongkat Gagal',
    rule: 'Operan tongkat estafet dilakukan di luar zona pergantian kuning atau terjatuh mengganggu jalur.',
    consequence: 'Tim estafet dinyatakan diskualifikasi apabila operan di luar zona.',
    cameraHint: 'Perhatikan zona pergantian kuning pada lintasan estafet.',
  },
];

export function buildAthleticsAthletes(dims = ATHLETICS_STADIUM_DIMS): AtletikPlayerData[] {
  return [
    // Sprinters / Relay / Hurdles (lanes 2, 3, 4, 5)
    {
      id: 'spr-2',
      number: 12,
      name: 'Bima Pratama',
      team: 'orange',
      role: 'SPR',
      lane: 2,
      homeX: dims.startX,
      homeZ: getLaneCenterZ(2, dims),
      facingX: 1,
      facingZ: 0,
    },
    {
      id: 'spr-3',
      number: 4,
      name: 'Raka Wijaya',
      team: 'blue',
      role: 'SPR',
      lane: 3,
      homeX: dims.startX,
      homeZ: getLaneCenterZ(3, dims),
      facingX: 1,
      facingZ: 0,
    },
    {
      id: 'spr-4',
      number: 7,
      name: 'Citra Lestari',
      team: 'blue',
      role: 'SPR',
      lane: 4,
      homeX: dims.startX,
      homeZ: getLaneCenterZ(4, dims),
      facingX: 1,
      facingZ: 0,
    },
    {
      id: 'spr-5',
      number: 15,
      name: 'Dafa Santoso',
      team: 'orange',
      role: 'SPR',
      lane: 5,
      homeX: dims.startX,
      homeZ: getLaneCenterZ(5, dims),
      facingX: 1,
      facingZ: 0,
    },
    // Relay receivers waiting near relay exchange zone (lanes 3 & 4)
    {
      id: 'est-3',
      number: 8,
      name: 'Nadia Putri',
      team: 'blue',
      role: 'EST',
      lane: 3,
      homeX: dims.relayZoneStart - 1.5,
      homeZ: getLaneCenterZ(3, dims),
      facingX: 1,
      facingZ: 0,
    },
    {
      id: 'est-5',
      number: 19,
      name: 'Farhan Hadi',
      team: 'orange',
      role: 'EST',
      lane: 5,
      homeX: dims.relayZoneStart - 1.5,
      homeZ: getLaneCenterZ(5, dims),
      facingX: 1,
      facingZ: 0,
    },
    // Hurdler (lane 6)
    {
      id: 'gaw-6',
      number: 9,
      name: 'Salsa Kirana',
      team: 'blue',
      role: 'GAW',
      lane: 6,
      homeX: dims.startX,
      homeZ: getLaneCenterZ(6, dims),
      facingX: 1,
      facingZ: 0,
    },
    // Long Jumper (infield runway)
    {
      id: 'ljp-1',
      number: 21,
      name: 'Rendi Kurnia',
      team: 'blue',
      role: 'LJP',
      homeX: dims.ljRunwayStart + 1.5,
      homeZ: dims.ljZ,
      facingX: 1,
      facingZ: 0,
    },
    // Shot Putter (infield circle)
    {
      id: 'tlp-1',
      number: 33,
      name: 'Bagus Saputra',
      team: 'orange',
      role: 'TLP',
      homeX: dims.spCircleX - 0.35,
      homeZ: dims.spCircleZ,
      facingX: 1,
      facingZ: 0,
    },
    // Starter / Official near start line outside lane 8
    {
      id: 'str-1',
      number: 0,
      name: 'Wasit / Starter',
      team: 'official',
      role: 'STR',
      homeX: dims.startX + 1.8,
      homeZ: dims.outerRadius + 1.5,
      facingX: 0,
      facingZ: -1,
    },
  ];
}

export function getAthleticsCaption(p: AtletikPlayerData): string {
  if (p.role === 'STR') return p.name;
  return `${p.name} (#${p.number})`;
}
