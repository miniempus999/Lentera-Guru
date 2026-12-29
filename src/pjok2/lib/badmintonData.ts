export type BadmintonRoleCode = 'SGL' | 'NET' | 'BLP' | 'UMP';

export type BadmintonDrillId =
  | 'servis_pendek'
  | 'servis_panjang'
  | 'flick_serve'
  | 'lob_rally'
  | 'drive_rally'
  | 'jump_smash'
  | 'dropshot_net'
  | 'footwork_6'
  | 'ganda_rotasi';

export type BadmintonViolationId =
  | 'net_fault'
  | 'out_line'
  | 'service_height'
  | 'double_hit'
  | 'foot_fault';

export interface BadmintonGripMeta {
  id: 'forehand' | 'backhand';
  name: string;
  nickname: string;
  accent: string;
  howTo: string[];
  usedFor: string;
  mistake: string;
}

export interface BadmintonRoleMeta {
  code: BadmintonRoleCode;
  name: string;
  shortName: string;
  color: string;
  description: string;
  keyTasks: string[];
}

export interface BadmintonPlayerData {
  id: string;
  name: string;
  number: number;
  team: 'blue' | 'orange' | 'official';
  role: BadmintonRoleCode;
  homeX: number;
  homeZ: number;
  facingX: number;
  facingZ: number;
}

export interface BadmintonDrillMeta {
  id: BadmintonDrillId;
  label: string;
  shortLabel: string;
  description: string;
  cue: string;
}

export interface BadmintonViolationMeta {
  id: BadmintonViolationId;
  label: string;
  rule: string;
  consequence: string;
}

export interface BadmintonRuleItem {
  category: string;
  title: string;
  rule: string;
  penalty: string;
}

export interface BadmintonCourtDims {
  length: number; // 13.4 m
  halfL: number; // 6.7 m
  doublesWidth: number; // 6.1 m
  halfDW: number; // 3.05 m
  singlesWidth: number; // 5.18 m
  halfSW: number; // 2.59 m
  shortServiceDist: number; // 1.98 m from net
  longServiceDoublesInset: number; // 0.76 m from back line
  netHeightPost: number; // 1.55 m
  netHeightCenter: number; // 1.524 m
}

export const BADMINTON_COURT_DIMS: BadmintonCourtDims = {
  length: 13.4,
  halfL: 6.7,
  doublesWidth: 6.1,
  halfDW: 3.05,
  singlesWidth: 5.18,
  halfSW: 2.59,
  shortServiceDist: 1.98,
  longServiceDoublesInset: 0.76,
  netHeightPost: 1.55,
  netHeightCenter: 1.524,
};

export const BADMINTON_SPECS = [
  { label: 'Panjang Lapangan', value: '13,40 m' },
  { label: 'Lebar Ganda', value: '6,10 m' },
  { label: 'Lebar Tunggal', value: '5,18 m' },
  { label: 'Tinggi Net (Tiang / Tengah)', value: '1,55 m / 1,524 m' },
  { label: 'Garis Servis Pendek', value: '1,98 m dari net' },
  { label: 'Garis Servis Belakang Ganda', value: '0,76 m dari baseline' },
  { label: 'Berat Kok (Shuttlecock)', value: '4,74–5,50 gram' },
  { label: 'Sistem Skor BWF', value: '3 set × 21 poin (rally point)' },
];

export const BADMINTON_GRIPS: BadmintonGripMeta[] = [
  {
    id: 'forehand',
    name: 'Forehand Grip',
    nickname: 'Pegangan Berjabat Tangan',
    accent: '#38BDF8',
    howTo: [
      'Pegang gagang raket seperti berjabat tangan dengan kepala raket miring vertikal.',
      'Bentuk huruf “V” antara ibu jari dan jari telunjuk tepat di atas bidang miring atas gagang.',
      'Tiga jari lain (tengah, manis, kelingking) menggenggam rileks agak berjarak dari telunjuk.',
    ],
    usedFor: 'Servis panjang, lob/clear, smash, dropshot, dan drive sisi kanan.',
    mistake: 'Menggenggam terlalu keras (genggam kepalan/panci) sehingga pergelangan kaku dan lecutan lemah.',
  },
  {
    id: 'backhand',
    name: 'Backhand Grip',
    nickname: 'Pegangan Ibu Jari (Thumb Grip)',
    accent: '#FACC15',
    howTo: [
      'Putar gagang sedikit ke dalam dari posisi forehand.',
      'Tempelkan bantalan ibu jari mendatar di sisi lebar belakang gagang raket.',
      'Gunakan dorongan ibu jari sebagai tumpuan tenaga cepat saat memukul.',
    ],
    usedFor: 'Servis pendek, flick serve ganda, drive backhand, dan bertahan dari smash.',
    mistake: 'Ibu jari melingkar ke depan seperti forehand sehingga bola sulit diarahkan menyilang.',
  },
];

export const BADMINTON_RULES: BadmintonRuleItem[] = [
  {
    category: 'Servis',
    title: 'Tinggi Servis Maksimal 1,15 m',
    rule: 'Saat memukul servis, seluruh bagian kok wajib berada di bawah ketinggian 1,15 m dari lantai dan dipukul menyilang ke kotak servis lawan.',
    penalty: 'Servis terlalu tinggi atau jatuh di luar kotak servis → poin & pindah servis untuk lawan.',
  },
  {
    category: 'Servis',
    title: 'Posisi Kaki (Foot Fault)',
    rule: 'Kedua kaki server dan penerima wajib berada di dalam kotak servis dan tidak boleh menginjak garis hingga kok terpukul.',
    penalty: 'Foot Fault → poin & pindah servis untuk lawan.',
  },
  {
    category: 'Net',
    title: 'Dilarang Menyentuh Net',
    rule: 'Pemain dan raket tidak boleh menyentuh net atau melewati garis net mengganggu pukulan lawan saat kok masih aktif.',
    penalty: 'Net Fault → poin langsung diberikan kepada lawan.',
  },
  {
    category: 'Batas',
    title: 'Garis Dalam & Luar (In / Out)',
    rule: 'Pada permainan tunggal dipakai garis samping dalam (5,18 m). Pada ganda dipakai garis samping luar (6,10 m), tetapi saat servis belakang ganda dipakai garis dalam 0,76 m.',
    penalty: 'Kok jatuh di luar garis batas → poin untuk lawan.',
  },
  {
    category: 'Pukulan',
    title: 'Satu Pukulan Beruntun',
    rule: 'Kok hanya boleh dipukul satu kali per sisi lapangan; dilarang membawa/menyeret kok di permukaan senar raket.',
    penalty: 'Double Hit / Carry → poin untuk lawan.',
  },
];

export const BADMINTON_ROLES: BadmintonRoleMeta[] = [
  {
    code: 'SGL',
    name: 'Pemain Utama / Tunggal',
    shortName: 'Tunggal',
    color: '#0284C7',
    description: 'Menguasai seluruh area lapangan tunggal 13,4 × 5,18 m dengan footwork efisien kembali ke titik tengah.',
    keyTasks: ['Selalu lakukan split-step saat lawan memukul', 'Kembali ke pusat lapangan setelah pukulan', 'Variasikan lob, dropshot, dan smash'],
  },
  {
    code: 'NET',
    name: 'Pemain Depan (Ganda)',
    shortName: 'Depan',
    color: '#0EA5E9',
    description: 'Menjaga area depan net untuk servis pendek, netting tipis, dan mencegat pengembalian mendatar lawan.',
    keyTasks: ['Raket selalu siap terangkat setinggi bahu', 'Lakukan netting rapat di atas pita net', 'Baca arah drive/flick lawan'],
  },
  {
    code: 'BLP',
    name: 'Pemain Belakang (Ganda)',
    shortName: 'Belakang',
    color: '#EA580C',
    description: 'Menutup area belakang lapangan dengan serangan jump smash, lob panjang, dan dropshot menukik.',
    keyTasks: ['Serangan agresif dengan smash/dropshot', 'Rotasi cepat dengan rekan depan', 'Pertahanan kok rendah menyilang'],
  },
  {
    code: 'UMP',
    name: 'Wasit (Umpire)',
    shortName: 'Wasit',
    color: '#10B981',
    description: 'Memimpin jalannya pertandingan, menghitung poin rally, serta memantau servis dan pelanggaran net.',
    keyTasks: ['Pastikan tinggi servis legal', 'Pantau kok menyentuh garis/net', 'Panggil skor jelas tiap poin'],
  },
];

export const BADMINTON_ROLE_MAP = Object.fromEntries(
  BADMINTON_ROLES.map((r) => [r.code, r]),
) as Record<BadmintonRoleCode, BadmintonRoleMeta>;

export const BADMINTON_DRILLS: BadmintonDrillMeta[] = [
  {
    id: 'servis_pendek',
    label: 'Servis Pendek',
    shortLabel: 'Srv Pendek',
    description: 'Servis backhand tipis melintasi pita net tepat jatuh di dekat garis servis pendek lawan.',
    cue: 'Pegang kok di bawah 1,15 m, dorong halus pakai pergelangan tangan tanpa ayunan bahu besar!',
  },
  {
    id: 'servis_panjang',
    label: 'Servis Panjang',
    shortLabel: 'Srv Panjang',
    description: 'Servis forehand melambung tinggi ke garis belakang tunggal untuk menekan posisi lawan.',
    cue: 'Ayunkan raket dari belakang-bawah ke depan-atas dengan lecutan mantap!',
  },
  {
    id: 'flick_serve',
    label: 'Flick Serve',
    shortLabel: 'Flick',
    description: 'Servis kejutan backhand ganda: awalan sama persis seperti servis pendek lalu disentak ke garis belakang ganda.',
    cue: 'Tahan gerakan agar lawan terkecoh maju, lalu lecut cepat ibu jari ke belakang kotak servis ganda!',
  },
  {
    id: 'lob_rally',
    label: 'Rally Lob (Clear)',
    shortLabel: 'Lob',
    description: 'Pertukaran pukulan lob tinggi dari baseline ke baseline dengan split-step ritmis.',
    cue: 'Ambil kok setinggi mungkin di depan kepala lalu kembali ke posisi tengah!',
  },
  {
    id: 'drive_rally',
    label: 'Drive Mendatar',
    shortLabel: 'Drive',
    description: 'Pukulan cepat mendatar sejajar atas net untuk mempertahankan tempo tinggi & menekan lawan.',
    cue: 'Pegang raket lebih pendek & cepat, pukul di samping-depan badan setinggi dada!',
  },
  {
    id: 'jump_smash',
    label: 'Jump Smash',
    shortLabel: 'Smash',
    description: 'Melompat eksplosif di udara dan menghujamkan kok menukik tajam ke bidang lawan.',
    cue: 'Putar pinggul & bahu cepat saat melompat, lecut pergelangan menukik ke lantai!',
  },
  {
    id: 'dropshot_net',
    label: 'Dropshot & Net',
    shortLabel: 'Dropshot',
    description: 'Tipuan dropshot pelan dari belakang disambut lunge cepat & netting di depan net.',
    cue: 'Gerakan awal mirip smash agar mengecoh lawan, lalu kurangi tenaga tepat saat perkenaan!',
  },
  {
    id: 'footwork_6',
    label: 'Footwork 6 Sudut',
    shortLabel: 'Footwork',
    description: 'Pola langkah bayangan (shadow footwork) dari titik tengah menuju 6 sudut lapangan dan kembali ke tengah.',
    cue: 'Selalu mulai split-step di pusat, jangkau sudut dengan langkah efisien, lalu segera kembali!',
  },
  {
    id: 'ganda_rotasi',
    label: 'Ganda 2 vs 2',
    shortLabel: 'Ganda',
    description: 'Simulasi permainan ganda lengkap dengan rotasi depan-belakang dan berdampingan.',
    cue: 'Saat menyerang formasi depan–belakang; saat bertahan geser sejajar kiri–kanan!',
  },
];

export const BADMINTON_VIOLATIONS: BadmintonViolationMeta[] = [
  {
    id: 'net_fault',
    label: 'Sentuh Net',
    rule: 'Pemain atau kepala raket menyentuh net saat mengejar kok di area depan.',
    consequence: 'Pelanggaran (Fault) · Poin untuk tim lawan.',
  },
  {
    id: 'out_line',
    label: 'Kok Keluar (Out)',
    rule: 'Kok jatuh melewati garis batas samping atau garis belakang lapangan.',
    consequence: 'Poin langsung diberikan kepada lawan.',
  },
  {
    id: 'service_height',
    label: 'Servis Tinggi',
    rule: 'Kok dipukul melebihi batas ketinggian servis legal 1,15 m dari lantai.',
    consequence: 'Service Fault · Pindah servis dan poin untuk lawan.',
  },
  {
    id: 'double_hit',
    label: 'Double Hit / Carry',
    rule: 'Kok menyentuh senar raket dua kali beruntun atau diseret/ditahan di atas permukaan senar.',
    consequence: 'Pelanggaran (Fault) · Poin langsung untuk lawan.',
  },
  {
    id: 'foot_fault',
    label: 'Injak Garis (Foot Fault)',
    rule: 'Kaki server menginjak atau melewati garis servis pendek/tengah sebelum kok dipukul.',
    consequence: 'Service Fault · Pindah servis dan poin untuk lawan.',
  },
];

export function buildBadmintonPlayers(dims = BADMINTON_COURT_DIMS): BadmintonPlayerData[] {
  return [
    {
      id: 'bt-b1',
      name: 'Kevin Pratama',
      number: 1,
      team: 'blue',
      role: 'SGL',
      homeX: -dims.halfL + 2.4,
      homeZ: 0.15,
      facingX: 1,
      facingZ: 0,
    },
    {
      id: 'bt-b2',
      name: 'Alya Putri',
      number: 2,
      team: 'blue',
      role: 'NET',
      homeX: -2.2,
      homeZ: -1.1,
      facingX: 1,
      facingZ: 0,
    },
    {
      id: 'bt-o1',
      name: 'Fajar Nugroho',
      number: 5,
      team: 'orange',
      role: 'BLP',
      homeX: dims.halfL - 2.4,
      homeZ: -0.15,
      facingX: -1,
      facingZ: 0,
    },
    {
      id: 'bt-o2',
      name: 'Nadia Safira',
      number: 6,
      team: 'orange',
      role: 'NET',
      homeX: 2.2,
      homeZ: 1.1,
      facingX: -1,
      facingZ: 0,
    },
    {
      id: 'bt-ump',
      name: 'Wasit',
      number: 0,
      team: 'official',
      role: 'UMP',
      homeX: 0,
      homeZ: dims.halfDW + 1.15,
      facingX: 0,
      facingZ: -1,
    },
  ];
}
