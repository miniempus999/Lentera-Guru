export type SoccerFormat = '5v5' | '7v7' | '11v11';
export type SoccerPitchSize = 'mini' | 'standar';
export type SoccerFormationId = '4-4-2' | '4-3-3' | '3-5-2';
export type SoccerDrillId =
  | 'umpan_dalam'
  | 'kontrol_bola'
  | 'segitiga'
  | 'dribble_shoot'
  | 'crossing_sundul'
  | 'kiper'
  | 'lemparan_dalam'
  | 'tendangan_sudut'
  | 'tendangan_penalti'
  | 'tendangan_bebas'
  | 'jebakan_offside'
  | 'tiki_taka';
export type SoccerRoleGroup = 'kiper' | 'belakang' | 'tengah' | 'depan';
export type SoccerRoleCode =
  | 'GK'
  | 'CB'
  | 'LB'
  | 'RB'
  | 'WB'
  | 'CDM'
  | 'CM'
  | 'CAM'
  | 'LM'
  | 'RM'
  | 'LW'
  | 'RW'
  | 'ST';
export type SoccerTeamSide = 'biru' | 'oranye';

export interface SoccerRoleMeta {
  code: SoccerRoleCode;
  label: string;
  group: SoccerRoleGroup;
  desc: string;
  duties: string[];
  attackTip: string;
  defendTip: string;
  ruleNote: string;
  zoneTip: string;
}

export const SOCCER_ROLE_GROUPS: Array<{ id: SoccerRoleGroup | 'semua'; label: string }> = [
  { id: 'semua', label: 'Semua' },
  { id: 'kiper', label: 'Kiper' },
  { id: 'belakang', label: 'Belakang' },
  { id: 'tengah', label: 'Tengah' },
  { id: 'depan', label: 'Depan' },
];

export const SOCCER_ROLES: SoccerRoleMeta[] = [
  {
    code: 'GK',
    label: 'Kiper',
    group: 'kiper',
    desc: 'Penjaga gawang terakhir sekaligus pengatur garis pertahanan.',
    duties: [
      'Menjaga gawang dari tembakan, penalti, maupun umpan silang.',
      'Menangkap atau menepis bola dengan tangan di dalam kotak penalti.',
      'Mengarahkan posisi bek dan memulai serangan balik cepat.',
    ],
    attackTip: 'Buka opsi oper pendek ke bek atau tendang jauh terarah ke sayap.',
    defendTip: 'Jaga sudut gawang tetap sempit mengikuti pergerakan bola.',
    ruleNote: 'Hanya boleh memegang bola di dalam kotak penalti tim sendiri (tidak boleh back-pass kaki).',
    zoneTip: 'Berdiri di depan garis gawang dan siap maju memotong bola udara.',
  },
  {
    code: 'CB',
    label: 'Bek Tengah',
    group: 'belakang',
    desc: 'Benteng pertahanan utama yang mengawal area tengah di depan kiper.',
    duties: [
      'Memotong umpan terobosan dan memenangi duel udara.',
      'Menjaga penyerang lawan tetap terkawal di kotak penalti.',
      'Mengatur kelurusan garis pertahanan untuk jebakan offside.',
    ],
    attackTip: 'Distribusikan umpan datar kaki dalam ke gelandang bertahan atau bek sayap.',
    defendTip: 'Jaga jarak rapat namun sejajar dengan bek lain; jangan terpancing keluar terlalu jauh.',
    ruleNote: 'Hindari menjegal dari belakang atau menarik kaus lawan di kotak penalti.',
    zoneTip: 'Poros tengah antara kotak penalti dan garis tengah lapangan.',
  },
  {
    code: 'LB',
    label: 'Bek Kiri',
    group: 'belakang',
    desc: 'Pengawal sisi kiri pertahanan yang rajin membantu serangan tepi.',
    duties: [
      'Menutup pergerakan penyerang sayap kanan lawan.',
      'Melakukan lemparan ke dalam (throw-in) dari garis tepi kiri.',
      'Melakukan overlap saat sayap kiri memotong ke tengah.',
    ],
    attackTip: 'Maju membuka lebar koridor kiri untuk mengirim crossing.',
    defendTip: 'Tutup jalur dalam (cut-inside) lawan dan kembali cepat saat serangan balik.',
    ruleNote: 'Throw-in wajib dua tangan dari belakang atas kepala dengan kedua kaki menapak.',
    zoneTip: 'Koridor luar sebelah kiri pertahanan sampai garis tengah.',
  },
  {
    code: 'RB',
    label: 'Bek Kanan',
    group: 'belakang',
    desc: 'Pengawal sisi kanan pertahanan yang aktif naik-turun menyisir tepi.',
    duties: [
      'Menjaga sayap kiri lawan agar tak bebas melepas umpan silang.',
      'Melakukan throw-in di garis tepi kanan lapangan.',
      'Menyokong serangan sisi kanan untuk menciptakan keunggulan 2 lawan 1.',
    ],
    attackTip: 'Beri opsi operan melebar lalu kirim umpan datar atau silang ke depan gawang.',
    defendTip: 'Tetap sejajar dengan bek tengah agar tidak merusak garis offside.',
    ruleNote: 'Dilarang menghadang bola memakai tangan di luar area kiper.',
    zoneTip: 'Koridor luar sebelah kanan pertahanan sampai sepertiga tengah.',
  },
  {
    code: 'WB',
    label: 'Wing-Back',
    group: 'belakang',
    desc: 'Bek sayap modern di formasi 3 bek yang menjelajahi sepanjang garis tepi.',
    duties: [
      'Menguasai penuh sisi lebar lapangan saat menyerang maupun bertahan.',
      'Memberi umpan silang melengkung dari sepertiga akhir lawan.',
      'Turun membentuk garis 5 bek saat tim ditekan.',
    ],
    attackTip: 'Dorong tinggi sejajar gelandang serang untuk melebarkan pertahanan lawan.',
    defendTip: 'Segera turun sprint menutupi ruang belakang sisi luar begitu bola hilang.',
    ruleNote: 'Stamina & disiplin posisi sangat penting agar tidak membiarkan 3 bek tengah sendirian.',
    zoneTip: 'Sepanjang koridor luar dari sudut pertahanan hingga garis akhir lawan.',
  },
  {
    code: 'CDM',
    label: 'Gelandang Bertahan',
    group: 'tengah',
    desc: 'Jangkar lini tengah pemutus serangan lawan sebelum mencapai bek.',
    duties: [
      'Menutup jalur umpan tengah dan mengintersep serangan balik.',
      'Menjadi jembatan distribusi pertama dari bek menuju lini depan.',
      'Mengisi ruang kosong saat bek tengah atau bek sayap maju.',
    ],
    attackTip: 'Sediakan diri sebagai opsi umpan aman (pivot) di belakang garis tekanan lawan.',
    defendTip: 'Jaga ruang di depan kotak penalti (zone 14) agar lawan tak bebas shooting jarak jauh.',
    ruleNote: 'Utamakan antisipasi & penempatan posisi dibanding tekel berisiko.',
    zoneTip: 'Lingkaran tengah sisi pertahanan sendiri hingga depan kotak penalti.',
  },
  {
    code: 'CM',
    label: 'Gelandang Tengah',
    group: 'tengah',
    desc: 'Motor permainan yang mengatur tempo, jarak umpan, dan transisi tim.',
    duties: [
      'Mengalirkan passing segitiga kaki dalam dengan akurat.',
      'Menjaga koneksi antara lini pertahanan dan lini serang.',
      'Membantu pressing kolektif di area tengah lapangan.',
    ],
    attackTip: 'Bergerak tanpa bola membuka sudut umpan serta siap menyusul ke tepi kotak penalti.',
    defendTip: 'Tutup ruang tengah bersama CDM agar lawan terpaksa bermain melebar.',
    ruleNote: 'Hindari menahan bola terlalu lama saat dikepung dua pemain lawan.',
    zoneTip: 'Menjelajah area lingkaran tengah di kedua sisi kotak penalti (box-to-box).',
  },
  {
    code: 'CAM',
    label: 'Gelandang Serang',
    group: 'tengah',
    desc: 'Playmaker kreatif di belakang striker pencipta umpan terobosan.',
    duties: [
      'Mencari celah di antara lini tengah dan bek lawan.',
      'Mengirim umpan terobosan akurat atau tembakan jarak menengah.',
      'Menekan gelandang bertahan lawan saat bola dikuasai musuh.',
    ],
    attackTip: 'Berdiri di saku ruang (half-space) dan putar badan menghadap gawang secepatnya.',
    defendTip: 'Bayangi gelandang jangkar lawan agar distribusi awal mereka terganggu.',
    ruleNote: 'Jaga ketepatan waktu umpan terobosan agar striker tidak terjebak offside.',
    zoneTip: 'Area tepat di depan kotak penalti lawan (di belakang penyerang utama).',
  },
  {
    code: 'LM',
    label: 'Gelandang Kiri',
    group: 'tengah',
    desc: 'Penyeimbang sisi kiri formasi 4-4-2 yang rajin menyerang dan bertahan.',
    duties: [
      'Membantu bek kiri menutup serangan sisi tepi.',
      'Membawa bola maju melalui dribble cepat atau kombinasi satu-dua.',
      'Mengirim umpan silang akurat ke kotak penalti lawan.',
    ],
    attackTip: 'Maju mengisi sisi luar maupun menusuk ke kotak penalti saat bola di sisi kanan.',
    defendTip: 'Selalu turun sejajar gelandang tengah membentuk dua blok pertahanan rapat.',
    ruleNote: 'Bekerja sama dengan bek kiri saat menghadapi overlapping lawan.',
    zoneTip: 'Koridor tengah sisi kiri antara dua kotak penalti.',
  },
  {
    code: 'RM',
    label: 'Gelandang Kanan',
    group: 'tengah',
    desc: 'Penyeimbang sisi kanan formasi 4-4-2 untuk serangan lebar & pressing.',
    duties: [
      'Membendung tusukan gelandang/bek kiri lawan.',
      'Mengalirkan umpan silang maupun umpan tarik (cut-back).',
      'Mengisi ruang tengah bila striker melebar.',
    ],
    attackTip: 'Pancing bek kiri lawan keluar lalu kirim umpan ke tiang jauh.',
    defendTip: 'Rapikan jarak ke CM agar tidak terbuka celah umpan diagonal.',
    ruleNote: 'Jaga posisi onside saat berlari menyambut umpan panjang dari belakang.',
    zoneTip: 'Koridor tengah sisi kanan sepanjang area tengah lapangan.',
  },
  {
    code: 'LW',
    label: 'Sayap Kiri',
    group: 'depan',
    desc: 'Penyerang tepi kiri cepat yang tajam menusuk atau melepas crossing.',
    duties: [
      'Melewati bek kanan lawan dalam duel satu lawan satu.',
      'Mengambil tendangan sudut (corner kick) dari sisi kiri/kanan.',
      'Memotong ke dalam untuk menembak ke sudut jauh gawang.',
    ],
    attackTip: 'Jaga lebar lapangan untuk meregangkan barisan bek lawan sebelum menusuk.',
    defendTip: 'Tekan bek kanan lawan agar tidak bebas mengalirkan umpan ke tengah.',
    ruleNote: 'Saat corner kick, pemain lawan harus berjarak minimal 9,15 m (Standar) atau 5 m (Mini).',
    zoneTip: 'Sepertiga akhir sisi kiri dekat garis tepi dan sudut lapangan.',
  },
  {
    code: 'RW',
    label: 'Sayap Kanan',
    group: 'depan',
    desc: 'Penyerang tepi kanan lincah penghasil crossing & ancaman serangan balik.',
    duties: [
      'Menggiring bola menembus sisi luar pertahanan lawan.',
      'Melepas crossing pisang ke kepala striker atau tendangan sudut.',
      'Menyambut umpan jauh di tiang jauh saat serangan berasal dari kiri.',
    ],
    attackTip: 'Kombinasikan kecepatan dribble dengan umpan tarik mendatar ke titik penalti.',
    defendTip: 'Halangi bek kiri lawan maju melakukan overlap bebas.',
    ruleNote: 'Pastikan berada sejajar atau di belakang bola saat menerima umpan silang.',
    zoneTip: 'Sepertiga akhir sisi kanan lapangan hingga garis sudut.',
  },
  {
    code: 'ST',
    label: 'Penyerang',
    group: 'depan',
    desc: 'Ujung tombak tim yang bertugas mencetak gol melalui tendangan dan sundulan.',
    duties: [
      'Mencari ruang tembak bersih di dalam kotak penalti.',
      'Menyambut umpan silang, corner kick, dan mengeksekusi penalti.',
      'Menekan bek tengah lawan agar panik saat membangun serangan.',
    ],
    attackTip: 'Lakukan lari menyilang (diagonal run) di bahu bek sambil menjaga garis onside.',
    defendTip: 'Arahkan pressing agar lawan terpaksa mengoper ke sisi tepi lapangan.',
    ruleNote: 'Offside terjadi jika berada lebih dekat ke garis gawang dibanding bek kedua terakhir saat bola dioper.',
    zoneTip: 'Di depan gawang lawan sekitar titik penalti dan tepi kotak 16 m.',
  },
];

export const ROLE_MAP = Object.fromEntries(SOCCER_ROLES.map((r) => [r.code, r])) as Record<
  SoccerRoleCode,
  SoccerRoleMeta
>;

/** Scaled 3D world geometry dimensions (proportioned smoothly for classroom TV & laptop viewports) */
export interface SoccerWorldDims {
  length: number;
  halfLength: number;
  width: number;
  halfWidth: number;
  penaltyDepth: number;
  penaltyWidth: number;
  goalBoxDepth: number;
  goalBoxWidth: number;
  penaltySpotDist: number;
  centerRadius: number;
  goalWidth: number;
  goalHeight: number;
  goalDepth: number;
  cornerRadius: number;
  ballRadius: number;
}

export interface SoccerPitchSpec {
  id: SoccerPitchSize;
  label: string;
  shortLabel: string;
  summary: string;
  lengthLabel: string;
  widthLabel: string;
  penaltyBoxLabel: string;
  goalBoxLabel: string;
  penaltySpotLabel: string;
  goalWidthLabel: string;
  goalHeightLabel: string;
  goalSummaryLabel: string;
  centerCircleLabel: string;
  cornerLabel: string;
  world: SoccerWorldDims;
}

export const PITCH_SPECS: Record<SoccerPitchSize, SoccerPitchSpec> = {
  mini: {
    id: 'mini',
    label: 'Sepak Bola Mini',
    shortLabel: 'Mini',
    summary: '40 × 24 m · Gawang 4 × 2 m · Penalti 7 m',
    lengthLabel: 'Panjang: 40 m',
    widthLabel: 'Lebar: 24 m',
    penaltyBoxLabel: 'Kotak Penalti: 8 × 14 m',
    goalBoxLabel: 'Area Kiper: 4 × 8 m',
    penaltySpotLabel: 'Titik Penalti: 7 m',
    goalWidthLabel: 'Lebar Gawang: 4 m',
    goalHeightLabel: 'Tinggi: 2 m',
    goalSummaryLabel: 'Gawang: 4 × 2 m',
    centerCircleLabel: 'Lingk. Tengah: R 4 m (Ø 8 m)',
    cornerLabel: 'Busur Sudut: R 0,75 m',
    world: {
      length: 28,
      halfLength: 14,
      width: 17.5,
      halfWidth: 8.75,
      penaltyDepth: 4.9,
      penaltyWidth: 10.2,
      goalBoxDepth: 2.3,
      goalBoxWidth: 5.8,
      penaltySpotDist: 3.6,
      centerRadius: 2.8,
      goalWidth: 4.2,
      goalHeight: 1.92,
      goalDepth: 1.55,
      cornerRadius: 0.72,
      ballRadius: 0.28,
    },
  },
  standar: {
    id: 'standar',
    label: 'Lapangan Standar FIFA',
    shortLabel: 'Standar',
    summary: '105 × 68 m · Gawang 7,32 × 2,44 m · Penalti 11 m',
    lengthLabel: 'Panjang: 105 m',
    widthLabel: 'Lebar: 68 m',
    penaltyBoxLabel: 'Kotak Penalti: 16,5 × 40,3 m',
    goalBoxLabel: 'Area Gawang: 5,5 × 18,3 m',
    penaltySpotLabel: 'Titik Penalti: 11 m',
    goalWidthLabel: 'Lebar Gawang: 7,32 m',
    goalHeightLabel: 'Tinggi: 2,44 m',
    goalSummaryLabel: 'Gawang: 7,32 × 2,44 m',
    centerCircleLabel: 'Lingk. Tengah: R 9,15 m (Ø 18,3 m)',
    cornerLabel: 'Busur Sudut: R 1 m',
    world: {
      length: 34,
      halfLength: 17,
      width: 22,
      halfWidth: 11,
      penaltyDepth: 5.4,
      penaltyWidth: 12.6,
      goalBoxDepth: 2.0,
      goalBoxWidth: 6.2,
      penaltySpotDist: 3.85,
      centerRadius: 3.3,
      goalWidth: 5.4,
      goalHeight: 2.22,
      goalDepth: 1.85,
      cornerRadius: 0.9,
      ballRadius: 0.29,
    },
  },
};

// Backwards-compatible default reference (Standar)
export const PITCH_DIMENSIONS = PITCH_SPECS.standar.world;

export interface SoccerFormatMeta {
  label: string;
  defaultPitch: SoccerPitchSize;
  total: string;
}

export const FORMAT_META: Record<SoccerFormat, SoccerFormatMeta> = {
  '5v5': {
    label: '5v5 Mini/SD',
    defaultPitch: 'mini',
    total: '10 pemain',
  },
  '7v7': {
    label: '7v7 Sekolah',
    defaultPitch: 'mini',
    total: '14 pemain',
  },
  '11v11': {
    label: '11v11 Standar',
    defaultPitch: 'standar',
    total: '22 pemain',
  },
};

export interface SoccerDrillMeta {
  id: SoccerDrillId;
  label: string;
  shortLabel: string;
  tempo: string;
  desc: string;
}

export const SOCCER_DRILLS: SoccerDrillMeta[] = [
  {
    id: 'umpan_dalam',
    label: 'Passing Kaki Dalam',
    shortLabel: 'Umpan Dalam',
    tempo: 'Dasar · Akurasi',
    desc: 'Bola digulirkan datar menggunakan sisi dalam kaki sambil lawan aktif menekan jalur umpan.',
  },
  {
    id: 'kontrol_bola',
    label: 'Kontrol / Menghentikan Bola',
    shortLabel: 'Kontrol',
    tempo: 'Dasar · Redam Bola',
    desc: 'Redam umpan datar memakai kaki dalam dan telapak kaki serta umpan lambung agar bola langsung mati siap dioper.',
  },
  {
    id: 'segitiga',
    label: 'Passing Segitiga',
    shortLabel: 'Segitiga',
    tempo: 'Menengah · Gerak',
    desc: 'Oper lalu segera berlari membuka sudut segitiga sementara bek lawan membayangi.',
  },
  {
    id: 'dribble_shoot',
    label: 'Dribble & Shoot',
    shortLabel: 'Shoot',
    tempo: 'Menyerang · Gol',
    desc: 'Penyerang menggiring melewati tekanan bek lalu menembak keras sementara kiper terbang menepis.',
  },
  {
    id: 'crossing_sundul',
    label: 'Crossing & Sundulan',
    shortLabel: 'Crossing',
    tempo: 'Umpan Udara',
    desc: 'Sayap menyisir sisi tepi dan melepas umpan silang melengkung untuk duel sundulan di depan gawang.',
  },
  {
    id: 'kiper',
    label: 'Teknik Kiper (Penyelamatan)',
    shortLabel: 'Kiper',
    tempo: 'Penjaga Gawang',
    desc: 'Sikap siap kiper, tangkap bola datar, tepis terbang ke sudut gawang, dan lempar balik cepat ke bek.',
  },
  {
    id: 'lemparan_dalam',
    label: 'Lemparan Ke Dalam (Throw-In)',
    shortLabel: 'Throw-In',
    tempo: 'Bola Mati · Sisi Tepi',
    desc: 'Lemparan dua tangan dari belakang kepala dengan kedua kaki menapak di luar garis tepi.',
  },
  {
    id: 'tendangan_sudut',
    label: 'Tendangan Sudut (Corner Kick)',
    shortLabel: 'Corner',
    tempo: 'Bola Mati · Garis Pojok',
    desc: 'Crossing melengkung dari garis pojok lapangan ke kotak penalti lalu duel sundulan ke gawang.',
  },
  {
    id: 'tendangan_penalti',
    label: 'Tendangan Penalti',
    shortLabel: 'Penalti',
    tempo: 'Bola Mati · 11 m / 7 m',
    desc: 'Eksekusi dari titik putih berhadapan satu lawan satu dengan kiper yang menebak sudut gawang.',
  },
  {
    id: 'tendangan_bebas',
    label: 'Tendangan Bebas (Free Kick)',
    shortLabel: 'Free Kick',
    tempo: 'Pagar Betis · Lengkung',
    desc: 'Tendangan melengkung pisang melewati atas pagar betis 4 pemain Oranye yang melompat!',
  },
  {
    id: 'jebakan_offside',
    label: 'Jebakan Offside',
    shortLabel: 'Offside',
    tempo: 'Taktik · Garis Bek',
    desc: 'Garis putus-putus real-time mengikuti bek kedua terakhir untuk membedakan ONSIDE vs OFFSIDE.',
  },
  {
    id: 'tiki_taka',
    label: 'Tiki-Taka',
    shortLabel: 'Tiki-Taka',
    tempo: 'Cepat · 5 Sentuhan',
    desc: 'Kombinasi satu sentuhan cepat membelah pergerakan pertahanan lawan hingga gol.',
  },
];

export const SOCCER_FORMATIONS: Array<{ id: SoccerFormationId; label: string; desc: string }> = [
  { id: '4-3-3', label: '4-3-3', desc: 'Menyerang lewat sayap cepat (LW/RW)' },
  { id: '4-4-2', label: '4-4-2', desc: 'Klasik seimbang dengan dua penyerang' },
  { id: '3-5-2', label: '3-5-2', desc: 'Dominasi lini tengah + Wing-Back (WB)' },
];

export interface SoccerPlayerData {
  id: string;
  team: SoccerTeamSide;
  number: number;
  roleCode: SoccerRoleCode;
  customName: string;
  x: number;
  z: number;
}

export function getSoccerPlayerCaption(player: SoccerPlayerData): string {
  const name = player.customName.trim();
  const roleLabel = ROLE_MAP[player.roleCode]?.label ?? player.roleCode;
  if (name) return `${name} (#${player.number} ${roleLabel})`;
  return `#${player.number} ${roleLabel}`;
}

export function buildSoccerFormation(
  format: SoccerFormat,
  pitchSize: SoccerPitchSize = FORMAT_META[format].defaultPitch,
  tactic: SoccerFormationId = '4-3-3',
): SoccerPlayerData[] {
  const dims = PITCH_SPECS[pitchSize].world;
  const sxScale = dims.halfLength / 17;
  const szScale = dims.halfWidth / 11;

  const mk = (
    team: SoccerTeamSide,
    number: number,
    roleCode: SoccerRoleCode,
    normX: number,
    normZ: number,
  ): SoccerPlayerData => {
    const x = Number(((team === 'biru' ? normX : -normX) * sxScale).toFixed(2));
    const z = Number(((team === 'biru' ? normZ : -normZ) * szScale).toFixed(2));
    return {
      id: `${team}-${number}`,
      team,
      number,
      roleCode,
      customName: '',
      x,
      z,
    };
  };

  const biruSpecs: Array<[number, SoccerRoleCode, number, number]> =
    format === '5v5'
      ? [
          [1, 'GK', -15.6, 0],
          [2, 'CB', -10.4, -4.0],
          [3, 'CB', -10.4, 4.0],
          [7, 'CM', -4.8, 0],
          [9, 'ST', -1.8, -1.6],
        ]
      : format === '7v7'
        ? [
            [1, 'GK', -15.8, 0],
            [2, 'RB', -11.0, -6.0],
            [4, 'CB', -11.8, 0],
            [3, 'LB', -11.0, 6.0],
            [8, 'CM', -6.0, -2.4],
            [7, 'RW', -3.6, 6.2],
            [9, 'ST', -2.0, -0.8],
          ]
        : tactic === '4-4-2'
          ? [
              [1, 'GK', -16.0, 0],
              [2, 'RB', -11.8, -8.2],
              [4, 'CB', -12.4, -2.8],
              [5, 'CB', -12.4, 2.8],
              [3, 'LB', -11.8, 8.2],
              [7, 'RM', -7.2, -7.8],
              [6, 'CDM', -7.8, -2.6],
              [8, 'CM', -7.2, 2.6],
              [11, 'LM', -7.2, 7.8],
              [9, 'ST', -2.2, -2.4],
              [10, 'ST', -2.2, 2.4],
            ]
          : tactic === '3-5-2'
            ? [
                [1, 'GK', -16.0, 0],
                [4, 'CB', -12.6, -4.6],
                [5, 'CB', -12.9, 0],
                [2, 'CB', -12.6, 4.6],
                [7, 'WB', -7.0, -8.8],
                [6, 'CDM', -8.8, 0],
                [8, 'CM', -6.4, -3.5],
                [14, 'CM', -6.4, 3.5],
                [3, 'WB', -7.0, 8.8],
                [10, 'CAM', -4.2, 0],
                [9, 'ST', -1.8, 0],
              ]
            : [
                [1, 'GK', -16.0, 0],
                [2, 'RB', -11.8, -8.0],
                [4, 'CB', -12.4, -2.8],
                [5, 'CB', -12.4, 2.8],
                [3, 'LB', -11.8, 8.0],
                [6, 'CDM', -8.4, 0],
                [8, 'CM', -6.2, -4.2],
                [10, 'CAM', -4.2, 1.8],
                [7, 'RW', -2.4, -7.8],
                [11, 'LW', -2.4, 7.8],
                [9, 'ST', -1.7, 0],
              ];

  const out: SoccerPlayerData[] = [];
  for (const [num, role, x, z] of biruSpecs) out.push(mk('biru', num, role, x, z));
  for (const [num, role, x, z] of biruSpecs) out.push(mk('oranye', num, role, x, z));
  return out;
}
