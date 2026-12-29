export type BasketballFormat = '5v5' | '3v3';
export type BasketballCourtSize = 'full' | 'half';
export type BasketballFormationId = '5out' | 'horns' | 'zone23' | 'half3v3';
export type BasketballTeam = 'blue' | 'orange';
export type BasketballRoleCode = 'PG' | 'SG' | 'SF' | 'PF' | 'C';

export type BasketballDrillId =
  | 'free_flow'
  | 'chest_pass'
  | 'bounce_pass'
  | 'overhead_pass'
  | 'crossover'
  | 'pick_roll'
  | 'fast_break'
  | 'jump_shot'
  | 'lay_up'
  | 'free_throw'
  | 'inbound'
  | 'zone_23';

export type BasketballViolationId =
  | 'traveling'
  | 'double_dribble'
  | 'three_seconds'
  | 'shot_clock';

export interface BasketballCourtDims {
  length: number; // X axis (m)
  width: number;  // Z axis (m)
  halfL: number;
  halfW: number;
  rimX: number;      // hoop center distance from center on X
  rimHeight: number; // 3.05 m FIBA
  rimRadius: number; // 0.225 m (visualized 0.27 m for clarity)
  backboardX: number;
  backboardWidth: number;
  backboardHeight: number;
  backboardBottomY: number;
  keyLength: number; // 5.8 m FIBA
  keyWidth: number;  // 4.9 m FIBA
  freeThrowDist: number; // 4.6 m from backboard face
  threePtRadius: number; // 6.75 m FIBA
  centerCircleR: number; // 1.8 m
  ballRadius: number;    // 0.12 m (visualized 0.165 m for TV readability)
  isHalfCourt: boolean;
}

export const BASKETBALL_SPECS: Record<
  BasketballCourtSize,
  { label: string; sizeText: string; rimText: string; note: string }
> = {
  full: {
    label: 'Penuh 5v5 (FIBA)',
    sizeText: '28,0 × 15,0 m',
    rimText: 'Ring 3,05 m · 3P 6,75 m',
    note: 'Standar resmi FIBA 5 lawan 5 dengan dua ring, garis 3 poin 6,75 m, dan area paint 5,8 × 4,9 m.',
  },
  half: {
    label: 'Half-Court 3v3',
    sizeText: '15,0 × 11,4 m',
    rimText: 'Ring 3,05 m · 3P 5,8 m',
    note: 'Lapangan setengah ukuran untuk permainan 3 lawan 3 cepat di sekolah & turnamen FIBA 3×3.',
  },
};

export function getBasketballCourtDims(size: BasketballCourtSize): BasketballCourtDims {
  if (size === 'half') {
    const length = 15;
    const width = 11.4;
    const halfL = length / 2;
    const backboardX = halfL - 1.2;
    return {
      length,
      width,
      halfL,
      halfW: width / 2,
      rimX: backboardX - 0.52,
      rimHeight: 3.05,
      rimRadius: 0.27,
      backboardX,
      backboardWidth: 1.8,
      backboardHeight: 1.05,
      backboardBottomY: 2.9,
      keyLength: 5.2,
      keyWidth: 4.5,
      freeThrowDist: 4.0,
      threePtRadius: 5.8,
      centerCircleR: 1.6,
      ballRadius: 0.165,
      isHalfCourt: true,
    };
  }
  const length = 28;
  const width = 15;
  const halfL = length / 2;
  const backboardX = halfL - 1.2;
  return {
    length,
    width,
    halfL,
    halfW: width / 2,
    rimX: backboardX - 0.55,
    rimHeight: 3.05,
    rimRadius: 0.27,
    backboardX,
    backboardWidth: 1.8,
    backboardHeight: 1.05,
    backboardBottomY: 2.9,
    keyLength: 5.8,
    keyWidth: 4.9,
    freeThrowDist: 4.6,
    threePtRadius: 6.75,
    centerCircleR: 1.8,
    ballRadius: 0.165,
    isHalfCourt: false,
  };
}

export interface BasketballRoleSpec {
  code: BasketballRoleCode;
  label: string;
  shortLabel: string;
  desc: string;
  attackTip: string;
  defendTip: string;
  duties: string[];
  ruleNote: string;
  zoneTip: string;
  color: string;
}

export const BASKETBALL_ROLES: BasketballRoleSpec[] = [
  {
    code: 'PG',
    label: 'Point Guard (Playmaker)',
    shortLabel: 'PG',
    desc: 'Pengatur ritme serangan utama dan pembawa bola dari area pertahanan ke area lawan.',
    attackTip: 'Jaga kepala tetap tegak saat dribble untuk membaca posisi rekan & celah umpan.',
    defendTip: 'Tekan pembawa bola lawan sejak garis tengah tanpa melakukan reach-in foul.',
    duties: [
      'Membawa bola melewati garis tengah (< 8 detik)',
      'Memimpin set play seperti Pick & Roll atau Fast Break',
      'Mengirim umpan akurat (chest, bounce, & overhead pass)',
    ],
    ruleNote: 'Wajib melewati garis tengah dalam 8 detik & jaga shot clock 24 detik.',
    zoneTip: 'Berdiri di top of the key (puncak busur 3 poin) untuk sudut operan terluas.',
    color: '#38bdf8',
  },
  {
    code: 'SG',
    label: 'Shooting Guard (Penembak)',
    shortLabel: 'SG',
    desc: 'Spesialis tembakan jarak menengah & 3 poin serta pemotong cepat di sisi sayap.',
    attackTip: 'Gunakan screen untuk melepaskan diri, lalu lakukan jump shot seimbang (BEEF).',
    defendTip: 'Tutup jalur tembak lawan dan lakukan close-out dengan satu tangan terangkat.',
    duties: [
      'Menyelesaikan peluang jump shot & tembakan 3 angka',
      'Bergerak tanpa bola di sepanjang sayap (wing/corner)',
      'Membantu transisi serangan cepat di sisi luar',
    ],
    ruleNote: 'Tembakan di belakang busur bernilai 3 poin, di dalam busur 2 poin.',
    zoneTip: 'Menempati sayap (wing) atau pojok (corner) guna meregangkan pertahanan zona.',
    color: '#a78bfa',
  },
  {
    code: 'SF',
    label: 'Small Forward (Sayap Serba Bisa)',
    shortLabel: 'SF',
    desc: 'Pemain paling fleksibel yang mahir menerobos (drive/lay-up) maupun menjaga perimeter.',
    attackTip: 'Kombinasikan ancaman tembakan luar dengan drive cepat ke ring untuk lay-up.',
    defendTip: 'Jaga pemain sayap lawan yang eksplosif dan bantu box-out saat rebound.',
    duties: [
      'Melakukan crossover & lay-up 2 langkah ke keranjang',
      'Membantu rebound dari sisi lemah (weak side)',
      'Menjadi penghubung umpan antara guard & pemain dalam',
    ],
    ruleNote: 'Maksimal 2 langkah tanpa dribble sebelum bola dilepas saat lay-up.',
    zoneTip: 'Bergerak dinamis di antara sayap, baseline, dan high post.',
    color: '#34d399',
  },
  {
    code: 'PF',
    label: 'Power Forward (Penyerang Kuat)',
    shortLabel: 'PF',
    desc: 'Penguasa area dekat ring dan siku paint (elbow) yang piawai memasang screen & rebound.',
    attackTip: 'Pasang screen kokoh untuk PG lalu segera berputar (roll) atau pop membuka ruang.',
    defendTip: 'Lakukan box-out sebelum melompat agar lawan tidak mendapat second-chance point.',
    duties: [
      'Memasang screen (pick) bagi pengatur serangan',
      'Merebut rebound defensif & ofensif',
      'Mencetak poin dari jarak dekat / mid-range elbow',
    ],
    ruleNote: 'Jangan berdiri di dalam area paint lawan lebih dari 3 detik saat tim menyerang.',
    zoneTip: 'Menjaga sisi siku area key (elbow) atau blok bawah berlawanan dengan Center.',
    color: '#fbbf24',
  },
  {
    code: 'C',
    label: 'Center (Pivot / Jangkar)',
    shortLabel: 'C',
    desc: 'Pemain tertinggi sebagai jangkar pertahanan bawah ring, pemblokir tembakan, dan raja rebound.',
    attackTip: 'Amankan posisi low post dengan bahu kokoh dan selesaikan lewat bank shot / lay-up.',
    defendTip: 'Berdiri vertikal dengan kedua tangan lurus ke atas untuk memblokir tanpa foul.',
    duties: [
      'Melindungi area bawah ring (rim protection)',
      'Mengamankan rebound utama & melempar outlet pass cepat',
      'Menjadi target akhir operan dalam skema Pick & Roll',
    ],
    ruleNote: 'Aturan 3 detik di area paint berlaku saat tim menguasai bola di frontcourt.',
    zoneTip: 'Berdiri di tengah bawah ring (low post) sebagai pusat pertahanan Zona 2-3.',
    color: '#f97316',
  },
];

export const BASKETBALL_ROLE_MAP: Record<BasketballRoleCode, BasketballRoleSpec> = {
  PG: BASKETBALL_ROLES[0],
  SG: BASKETBALL_ROLES[1],
  SF: BASKETBALL_ROLES[2],
  PF: BASKETBALL_ROLES[3],
  C: BASKETBALL_ROLES[4],
};

export interface BasketballDrillMeta {
  id: BasketballDrillId;
  label: string;
  shortLabel: string;
  badge: string;
  desc: string;
  defaultDuration: number;
}

export const BASKETBALL_DRILLS: BasketballDrillMeta[] = [
  {
    id: 'free_flow',
    label: 'Permainan Aktif',
    shortLabel: 'Aktif',
    badge: 'Simulasi',
    desc: 'Simulasi 5v5 dinamis: dribble, chest pass, bounce pass, pergerakan tanpa bola, tembakan 3P & rebound.',
    defaultDuration: 11.4,
  },
  {
    id: 'chest_pass',
    label: 'Chest Pass',
    shortLabel: 'Chest Pass',
    badge: 'Dasar',
    desc: 'Operan setinggi dada yang cepat dan datar antar pemain di luar busur.',
    defaultDuration: 6.4,
  },
  {
    id: 'bounce_pass',
    label: 'Bounce Pass',
    shortLabel: 'Bounce',
    badge: 'Dasar',
    desc: 'Operan pantul melewati penjagaan lawan menuju pemain yang memotong ke dalam paint.',
    defaultDuration: 6.8,
  },
  {
    id: 'overhead_pass',
    label: 'Overhead Pass',
    shortLabel: 'Overhead',
    badge: 'Dasar',
    desc: 'Operan melambung dari atas kepala melewati hadangan bek menuju pemain post/sayap.',
    defaultDuration: 6.5,
  },
  {
    id: 'crossover',
    label: 'Crossover Dribble',
    shortLabel: 'Crossover',
    badge: 'Dribble',
    desc: 'Perubahan arah dribble zig-zag cepat melewati penjagaan lawan lalu menyerang ring.',
    defaultDuration: 7.2,
  },
  {
    id: 'pick_roll',
    label: 'Pick & Roll',
    shortLabel: 'Pick & Roll',
    badge: 'Taktik',
    desc: 'Screen kokoh dari PF membuka jalur PG lalu pocket pass ke pemain yang roll menuju ring.',
    defaultDuration: 7.6,
  },
  {
    id: 'fast_break',
    label: 'Fast Break',
    shortLabel: 'Fast Break',
    badge: 'Transisi',
    desc: 'Rebound → outlet pass → transisi sprint 2v1 menuju penyelesaian lay-up kilat.',
    defaultDuration: 7.4,
  },
  {
    id: 'jump_shot',
    label: 'Jump Shot 3P',
    shortLabel: 'Jump Shot',
    badge: 'Skor +3',
    desc: 'Operan akurat ke kantong tembak SG di luar busur 6,75 m lalu parabola tinggi masuk bersih.',
    defaultDuration: 6.6,
  },
  {
    id: 'lay_up',
    label: 'Lay-Up 2 Langkah',
    shortLabel: 'Lay-Up',
    badge: 'Skor +2',
    desc: 'Drive cepat menembus sayap, langkah kanan-kiri, angkat lutut, sentuhan lembut ke papan pantul.',
    defaultDuration: 6.9,
  },
  {
    id: 'free_throw',
    label: 'Lemparan Bebas',
    shortLabel: 'Free Throw',
    badge: 'Skor +1',
    desc: 'Situasi tembakan bebas di garis 4,6 m dengan barisan rebounder lengkap di kiri-kanan lane.',
    defaultDuration: 6.2,
  },
  {
    id: 'inbound',
    label: 'Lemparan Masuk',
    shortLabel: 'Inbound',
    badge: 'Set Play',
    desc: 'Lemparan ke dalam dari baseline dalam 5 detik menuju pemain yang lepas dari screen.',
    defaultDuration: 6.6,
  },
  {
    id: 'zone_23',
    label: 'Zona 2-3',
    shortLabel: 'Zona 2-3',
    badge: 'Bertahan',
    desc: 'Pertahanan zona 2 guard di atas dan 3 big-man kompak bergeser mengikuti posisi bola.',
    defaultDuration: 8.2,
  },
];

export const BASKETBALL_VIOLATIONS: Record<
  BasketballViolationId,
  { title: string; subtitle: string; badge: string; duration: number }
> = {
  traveling: {
    title: 'PELANGGARAN: TRAVELING',
    subtitle: 'Pemain melangkah lebih dari 2 langkah tanpa mendribble bola — bola berpindah ke lawan.',
    badge: 'Whistle · Turnover',
    duration: 4.5,
  },
  double_dribble: {
    title: 'PELANGGARAN: DOUBLE DRIBBLE',
    subtitle: 'Mendribble kembali setelah bola dipegang dua tangan — lemparan masuk untuk lawan.',
    badge: 'Whistle · Turnover',
    duration: 4.5,
  },
  three_seconds: {
    title: 'PELANGGARAN: 3 DETIK PAINT',
    subtitle: 'Penyerang berdiri terlalu lama (> 3 detik) di area terlarang (paint) bawah ring.',
    badge: 'Whistle · 3s Key',
    duration: 4.5,
  },
  shot_clock: {
    title: 'PELANGGARAN: SHOT CLOCK 24s',
    subtitle: 'Waktu tembakan 24 detik habis sebelum bola menyentuh ring — penguasaan berpindah.',
    badge: 'Buzzer · 24 Detik',
    duration: 4.8,
  },
};

export interface BasketballPlayerData {
  id: string;
  team: BasketballTeam;
  number: number;
  name: string;
  role: BasketballRoleCode;
  x: number;
  z: number;
  homeX: number;
  homeZ: number;
}

export function getBasketballPlayerCaption(p: BasketballPlayerData): string {
  const shortName = p.name.trim() || p.role;
  return `${shortName} (#${p.number} ${p.role})`;
}

export const BASKETBALL_FORMATIONS: Array<{
  id: BasketballFormationId;
  label: string;
  format: BasketballFormat;
  courtSize: BasketballCourtSize;
}> = [
  { id: '5out', label: '5-Out', format: '5v5', courtSize: 'full' },
  { id: 'horns', label: 'Horns', format: '5v5', courtSize: 'full' },
  { id: 'zone23', label: 'Zona 2-3', format: '5v5', courtSize: 'full' },
  { id: 'half3v3', label: '3v3 Half', format: '3v3', courtSize: 'half' },
];

export function buildBasketballFormation(
  format: BasketballFormat,
  courtSize: BasketballCourtSize,
  formationId?: BasketballFormationId,
): BasketballPlayerData[] {
  const dims = getBasketballCourtDims(courtSize);
  const atkX = dims.rimX;
  const s = dims.isHalfCourt ? 0.85 : 1;

  if (format === '3v3' || formationId === 'half3v3') {
    const blue: Omit<BasketballPlayerData, 'homeX' | 'homeZ'>[] = [
      { id: 'b1', team: 'blue', number: 4, name: 'Raka', role: 'PG', x: atkX - 7.8 * s, z: 0 },
      { id: 'b2', team: 'blue', number: 7, name: 'Dimas', role: 'SG', x: atkX - 5.4 * s, z: -4.2 * s },
      { id: 'b3', team: 'blue', number: 11, name: 'Fajar', role: 'C', x: atkX - 4.0 * s, z: 3.4 * s },
    ];
    const orange: Omit<BasketballPlayerData, 'homeX' | 'homeZ'>[] = [
      { id: 'o1', team: 'orange', number: 5, name: 'Bima', role: 'PG', x: atkX - 5.6 * s, z: 0.1 },
      { id: 'o2', team: 'orange', number: 8, name: 'Bagas', role: 'SF', x: atkX - 3.9 * s, z: -2.9 * s },
      { id: 'o3', team: 'orange', number: 15, name: 'Hendra', role: 'C', x: atkX - 2.6 * s, z: 2.0 * s },
    ];
    return [...blue, ...orange].map((p) => ({ ...p, homeX: p.x, homeZ: p.z }));
  }

  // Blue offense variants
  let blue: Omit<BasketballPlayerData, 'homeX' | 'homeZ'>[];
  if (formationId === 'horns') {
    blue = [
      { id: 'b1', team: 'blue', number: 4, name: 'Raka', role: 'PG', x: atkX - 8.8, z: 0 },
      { id: 'b2', team: 'blue', number: 7, name: 'Dimas', role: 'SG', x: atkX - 2.1, z: -6.1 },
      { id: 'b3', team: 'blue', number: 9, name: 'Arif', role: 'SF', x: atkX - 2.1, z: 6.1 },
      { id: 'b4', team: 'blue', number: 12, name: 'Yoga', role: 'PF', x: atkX - 5.4, z: -2.3 },
      { id: 'b5', team: 'blue', number: 15, name: 'Fajar', role: 'C', x: atkX - 5.4, z: 2.3 },
    ];
  } else if (formationId === 'zone23') {
    blue = [
      { id: 'b1', team: 'blue', number: 4, name: 'Raka', role: 'PG', x: atkX - 8.6, z: 0 },
      { id: 'b2', team: 'blue', number: 7, name: 'Dimas', role: 'SG', x: atkX - 6.8, z: -5.3 },
      { id: 'b3', team: 'blue', number: 9, name: 'Arif', role: 'SF', x: atkX - 6.8, z: 5.3 },
      { id: 'b4', team: 'blue', number: 12, name: 'Yoga', role: 'PF', x: atkX - 4.4, z: -2.4 },
      { id: 'b5', team: 'blue', number: 15, name: 'Fajar', role: 'C', x: atkX - 2.5, z: 2.6 },
    ];
  } else {
    // 5-Out spread offense
    blue = [
      { id: 'b1', team: 'blue', number: 4, name: 'Raka', role: 'PG', x: atkX - 8.6, z: 0 },
      { id: 'b2', team: 'blue', number: 7, name: 'Dimas', role: 'SG', x: atkX - 6.2, z: -5.6 },
      { id: 'b3', team: 'blue', number: 9, name: 'Arif', role: 'SF', x: atkX - 6.2, z: 5.6 },
      { id: 'b4', team: 'blue', number: 12, name: 'Yoga', role: 'PF', x: atkX - 2.4, z: -6.1 },
      { id: 'b5', team: 'blue', number: 15, name: 'Fajar', role: 'C', x: atkX - 2.4, z: 6.1 },
    ];
  }

  // Orange defenders in tight 2-3 / man shell
  const orange: Omit<BasketballPlayerData, 'homeX' | 'homeZ'>[] =
    formationId === '5out'
      ? [
          { id: 'o1', team: 'orange', number: 1, name: 'Bima', role: 'PG', x: atkX - 6.7, z: -0.1 },
          { id: 'o2', team: 'orange', number: 3, name: 'Galih', role: 'SG', x: atkX - 5.1, z: -4.2 },
          { id: 'o3', team: 'orange', number: 6, name: 'Tegar', role: 'SF', x: atkX - 5.1, z: 4.2 },
          { id: 'o4', team: 'orange', number: 10, name: 'Rizky', role: 'PF', x: atkX - 2.6, z: -4.1 },
          { id: 'o5', team: 'orange', number: 14, name: 'Hendra', role: 'C', x: atkX - 2.1, z: 2.2 },
        ]
      : [
          { id: 'o1', team: 'orange', number: 1, name: 'Bima', role: 'PG', x: atkX - 6.1, z: -1.9 },
          { id: 'o2', team: 'orange', number: 3, name: 'Galih', role: 'SG', x: atkX - 6.1, z: 1.9 },
          { id: 'o3', team: 'orange', number: 6, name: 'Tegar', role: 'SF', x: atkX - 3.1, z: -3.7 },
          { id: 'o4', team: 'orange', number: 10, name: 'Rizky', role: 'PF', x: atkX - 3.1, z: 3.7 },
          { id: 'o5', team: 'orange', number: 14, name: 'Hendra', role: 'C', x: atkX - 1.8, z: 0.0 },
        ];

  return [...blue, ...orange].map((p) => ({ ...p, homeX: p.x, homeZ: p.z }));
}
