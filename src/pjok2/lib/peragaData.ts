import type { SportId } from '../types/pjok';

export type PeragaCameraAngle =
  | 'side_34'
  | 'front'
  | 'closeup_hands'
  | 'closeup_feet'
  | 'side'
  | 'overhead_34'
  | 'follow';

export type PeragaPoseKey =
  | 'idle'
  | 'voli_pa_awal'
  | 'voli_pa_kontak'
  | 'voli_pa_akhir'
  | 'voli_pb_awal'
  | 'voli_pb_kontak'
  | 'voli_pb_akhir'
  | 'voli_sb_awal'
  | 'voli_sb_kontak'
  | 'voli_sb_akhir'
  | 'voli_sa_awal'
  | 'voli_sa_kontak'
  | 'voli_sa_akhir'
  | 'voli_blk_awal'
  | 'voli_blk_kontak'
  | 'voli_blk_akhir'
  | 'voli_sm_awal'
  | 'voli_sm_kontak'
  | 'voli_sm_akhir'
  | 'voli_dig_awal'
  | 'voli_dig_kontak'
  | 'voli_dig_akhir'
  | 'sb_pass_awal'
  | 'sb_pass_kontak'
  | 'sb_pass_akhir'
  | 'sb_ctrl_awal'
  | 'sb_ctrl_kontak'
  | 'sb_ctrl_akhir'
  | 'sb_shoot_awal'
  | 'sb_shoot_kontak'
  | 'sb_shoot_akhir'
  | 'sb_drib_awal'
  | 'sb_drib_kontak'
  | 'sb_drib_akhir'
  | 'sb_head_awal'
  | 'sb_head_kontak'
  | 'sb_head_akhir'
  | 'sb_throw_awal'
  | 'sb_throw_kontak'
  | 'sb_throw_akhir'
  | 'sb_gk_awal'
  | 'sb_gk_kontak'
  | 'sb_gk_akhir'
  | 'bk_chest_awal'
  | 'bk_chest_kontak'
  | 'bk_chest_akhir'
  | 'bk_bounce_awal'
  | 'bk_bounce_kontak'
  | 'bk_bounce_akhir'
  | 'bk_over_awal'
  | 'bk_over_kontak'
  | 'bk_over_akhir'
  | 'bk_drib_awal'
  | 'bk_drib_kontak'
  | 'bk_drib_akhir'
  | 'bk_shoot_awal'
  | 'bk_shoot_kontak'
  | 'bk_shoot_akhir'
  | 'bk_lay_awal'
  | 'bk_lay_kontak'
  | 'bk_lay_akhir'
  | 'bt_sp_awal'
  | 'bt_sp_kontak'
  | 'bt_sp_akhir'
  | 'bt_sl_awal'
  | 'bt_sl_kontak'
  | 'bt_sl_akhir'
  | 'bt_lob_awal'
  | 'bt_lob_kontak'
  | 'bt_lob_akhir'
  | 'bt_sm_awal'
  | 'bt_sm_kontak'
  | 'bt_sm_akhir'
  | 'bt_dr_awal'
  | 'bt_dr_kontak'
  | 'bt_dr_akhir'
  | 'sn_gd_awal'
  | 'sn_gd_kontak'
  | 'sn_gd_akhir'
  | 'sn_gb_awal'
  | 'sn_gb_kontak'
  | 'sn_gb_akhir'
  | 'sn_sl_awal'
  | 'sn_sl_kontak'
  | 'sn_sl_akhir'
  | 'sn_ky_awal'
  | 'sn_ky_kontak'
  | 'sn_ky_akhir'
  | 'sn_pw_awal'
  | 'sn_pw_kontak'
  | 'sn_pw_akhir'
  | 'sn_mr_awal'
  | 'sn_mr_kontak'
  | 'sn_mr_akhir';

export type PeragaPropKind =
  | 'volleyball'
  | 'soccerball'
  | 'basketball'
  | 'badminton'
  | 'mat'
  | 'none';

export type PeragaHighlightZone = 'fingers' | 'forearms' | 'foot_inside' | 'foot_top' | 'head' | 'hands' | 'none';

export interface PeragaSlide {
  stepNumber?: 1 | 2 | 3;
  title: string;
  bullets: string[];
  camera: PeragaCameraAngle;
  pose: PeragaPoseKey;
  /** Used when isTempo === true to cycle awal -> kontak -> akhir cleanly 3 times */
  tempoPoses?: [PeragaPoseKey, PeragaPoseKey, PeragaPoseKey];
  showBall?: boolean;
  ballPhase?: 'incoming' | 'contact' | 'outgoing' | 'hold' | 'none';
  highlight?: PeragaHighlightZone;
  durationSec: number;
  isTempo?: boolean;
  /** Optional concise spoken narration override (defaults to title + bullets) */
  narration?: string;
}

export interface PeragaTechniqueLesson {
  id: string;
  sport: SportId;
  shortLabel: string;
  title: string;
  jerseyColor: number;
  accentHex: string;
  prop: PeragaPropKind;
  showKneePads: boolean;
  tujuan?: string;
  slides: PeragaSlide[];
}

export function buildStandardLesson(cfg: {
  id: string;
  sport: SportId;
  shortLabel: string;
  title: string;
  jerseyColor: number;
  accentHex: string;
  prop: PeragaPropKind;
  showKneePads: boolean;
  poseAwal: PeragaPoseKey;
  poseKontak: PeragaPoseKey;
  poseAkhir: PeragaPoseKey;
  introBullets?: string[];
  awalBullets: string[];
  depanBullets: string[];
  keyTitle: string;
  keyBullets: string[];
  keyCamera?: PeragaCameraAngle;
  highlight?: PeragaHighlightZone;
  kontakBullets: string[];
  akhirBullets: string[];
  countCue: string;
  showBallOnKontak?: boolean;
  showBallOnAwal?: boolean;
  tujuan?: string;
}): PeragaTechniqueLesson {
  const showBall = cfg.showBallOnKontak ?? (cfg.prop === 'volleyball' || cfg.prop === 'soccerball' || cfg.prop === 'basketball' || cfg.prop === 'badminton');
  return {
    id: cfg.id,
    sport: cfg.sport,
    shortLabel: cfg.shortLabel,
    title: cfg.title,
    jerseyColor: cfg.jerseyColor,
    accentHex: cfg.accentHex,
    prop: cfg.prop,
    showKneePads: cfg.showKneePads,
    tujuan: cfg.tujuan,
    slides: [
      {
        title: 'Ayo belajar!',
        bullets: cfg.introBullets ?? [
          'Perhatikan 3 tahap:',
          'Sikap awal',
          'Gerak inti / perkenaan',
          'Sikap akhir',
        ],
        camera: 'side_34',
        pose: 'idle',
        showBall: false,
        ballPhase: 'none',
        durationSec: 3.4,
      },
      {
        stepNumber: 1,
        title: 'Sikap Awal',
        bullets: cfg.awalBullets,
        camera: 'side_34',
        pose: cfg.poseAwal,
        showBall: Boolean(cfg.showBallOnAwal),
        ballPhase: cfg.showBallOnAwal ? 'hold' : 'none',
        durationSec: 4.5,
      },
      {
        title: 'Tampak Depan',
        bullets: cfg.depanBullets,
        camera: 'front',
        pose: cfg.poseAwal,
        showBall: Boolean(cfg.showBallOnAwal),
        ballPhase: cfg.showBallOnAwal ? 'hold' : 'none',
        durationSec: 3.8,
      },
      {
        title: cfg.keyTitle,
        bullets: cfg.keyBullets,
        camera: cfg.keyCamera ?? 'closeup_hands',
        pose: cfg.poseAwal,
        showBall: false,
        ballPhase: 'none',
        highlight: cfg.highlight ?? 'none',
        durationSec: 4.2,
      },
      {
        stepNumber: 2,
        title: 'Perkenaan / Gerak Inti',
        bullets: cfg.kontakBullets,
        camera: 'side_34',
        pose: cfg.poseKontak,
        showBall,
        ballPhase: showBall ? 'contact' : 'none',
        highlight: cfg.highlight ?? 'none',
        durationSec: 4.6,
      },
      {
        stepNumber: 3,
        title: 'Sikap Akhir',
        bullets: cfg.akhirBullets,
        camera: 'side_34',
        pose: cfg.poseAkhir,
        showBall,
        ballPhase: showBall ? 'outgoing' : 'none',
        durationSec: 4.4,
      },
      {
        title: 'Tempo Normal',
        bullets: [
          'Diulang 3 kali',
          'Hitung bersama:',
          cfg.countCue,
        ],
        camera: 'side_34',
        pose: cfg.poseAwal,
        tempoPoses: [cfg.poseAwal, cfg.poseKontak, cfg.poseAkhir],
        showBall,
        ballPhase: showBall ? 'contact' : 'none',
        isTempo: true,
        durationSec: 8.5,
        narration: `Tempo normal. Diulang tiga kali. Hitung bersama: ${cfg.countCue}`,
      },
    ],
  };
}

export const PERAGA_SPORT_COLORS: Record<SportId, { jersey: number; accent: string; label: string }> = {
  bola_voli: { jersey: 0x1d56d8, accent: '#2563EB', label: 'Bola Voli' },
  sepak_bola: { jersey: 0x059669, accent: '#059669', label: 'Sepak Bola' },
  bola_basket: { jersey: 0xea580c, accent: '#EA580C', label: 'Bola Basket' },
  atletik: { jersey: 0x0284c7, accent: '#0284C7', label: 'Atletik' },
  bulu_tangkis: { jersey: 0x0d9488, accent: '#0D9488', label: 'Bulu Tangkis' },
  senam_lantai: { jersey: 0x7c3aed, accent: '#7C3AED', label: 'Senam Lantai' },
};

export const PERAGA_LESSONS: PeragaTechniqueLesson[] = [
  // ==================== BOLA VOLI (7) ====================
  buildStandardLesson({
    id: 'passing_atas',
    sport: 'bola_voli',
    shortLabel: 'Passing Atas',
    title: 'Passing Atas Bola Voli',
    jerseyColor: 0x1d56d8,
    accentHex: '#1D56D8',
    prop: 'volleyball',
    showKneePads: true,
    tujuan: 'Mengumpan bola tinggi di atas kepala dengan akurat kepada teman untuk mengatur serangan.',
    poseAwal: 'voli_pa_awal',
    poseKontak: 'voli_pa_kontak',
    poseAkhir: 'voli_pa_akhir',
    introBullets: ['Perhatikan 3 tahap:', 'Sikap awal', 'Perkenaan bola', 'Sikap akhir'],
    awalBullets: [
      'Kaki dibuka selebar bahu, satu kaki agak di depan',
      'Lutut ditekuk, badan sedikit condong ke depan',
      'Tangan di atas depan dahi, siku ditekuk',
      'Pandangan ke arah bola',
    ],
    depanBullets: [
      'Kaki selebar bahu',
      'Siku terbuka ke samping',
      'Kedua tangan sejajar di depan atas dahi',
    ],
    keyTitle: 'Posisi Jari',
    keyBullets: [
      'Jari-jari dibuka, membentuk seperti mangkuk',
      'Ibu jari dan telunjuk hampir membentuk segitiga',
      'Jari lemas, tidak kaku',
    ],
    keyCamera: 'closeup_hands',
    highlight: 'fingers',
    kontakBullets: [
      'Bola disentuh di atas depan dahi',
      'Kena ujung dan ruas atas jari (tanda kuning), bukan telapak',
      'Dorong bersamaan dengan lengan dan lutut',
    ],
    akhirBullets: [
      'Kedua lengan lurus ke depan atas',
      'Lutut lurus, tumit kaki belakang terangkat',
      'Pandangan mengikuti bola',
      'Kembali ke sikap siap',
    ],
    countCue: '1 siap, 2 sentuh, 3 dorong',
  }),
  buildStandardLesson({
    id: 'passing_bawah',
    sport: 'bola_voli',
    shortLabel: 'Passing Bawah',
    title: 'Passing Bawah Bola Voli',
    jerseyColor: 0x1d56d8,
    accentHex: '#1D56D8',
    prop: 'volleyball',
    showKneePads: true,
    tujuan: 'Menerima dan mengoper bola rendah dengan stabil agar bola tetap terkendali ke arah pengumpan.',
    poseAwal: 'voli_pb_awal',
    poseKontak: 'voli_pb_kontak',
    poseAkhir: 'voli_pb_akhir',
    awalBullets: [
      'Kaki dibuka lebih lebar dari bahu',
      'Lutut ditekuk membentuk kuda-kuda stabil',
      'Kedua lengan lurus di depan badan',
      'Pandangan lurus ke arah bola datang',
    ],
    depanBullets: [
      'Bahu sejajar dan rileks',
      'Kedua siku lurus terkunci',
      'Pergelangan tangan dirapatkan',
    ],
    keyTitle: 'Rapatkan Tangan',
    keyBullets: [
      'Punggung tangan menumpuk di telapak lain',
      'Kedua ibu jari sejajar ke depan',
      'Lengan bawah datar seperti papan',
    ],
    keyCamera: 'closeup_hands',
    highlight: 'forearms',
    kontakBullets: [
      'Bola mengenai bagian dalam lengan bawah (tanda kuning)',
      'Ayun lengan dari bahu, bukan menekuk siku',
      'Bantu dorongan dengan meluruskan lutut',
    ],
    akhirBullets: [
      'Lengan berhenti setinggi bahu',
      'Tumit terangkat dan badan ikut naik',
      'Arahkan bola lurus ke depan atas',
      'Kembali ke sikap siap',
    ],
    countCue: '1 kuda-kuda, 2 rapat, 3 ayun',
  }),
  buildStandardLesson({
    id: 'servis_bawah',
    sport: 'bola_voli',
    shortLabel: 'Servis Bawah',
    title: 'Servis Bawah Bola Voli',
    jerseyColor: 0x1d56d8,
    accentHex: '#1D56D8',
    prop: 'volleyball',
    showKneePads: true,
    tujuan: 'Memulai permainan dengan melambungkan bola melewati net ke area lawan secara aman dan terarah.',
    poseAwal: 'voli_sb_awal',
    poseKontak: 'voli_sb_kontak',
    poseAkhir: 'voli_sb_akhir',
    showBallOnAwal: true,
    awalBullets: [
      'Berdiri menghadap net, kaki kiri di depan',
      'Tangan kiri memegang bola di depan pinggang',
      'Tangan kanan siap mengayun dari belakang',
      'Badan sedikit condong ke depan',
    ],
    depanBullets: [
      'Kaki dibuka selebar bahu',
      'Bahu lurus ke arah sasaran',
      'Bola berada tepat di depan tangan pemukul',
    ],
    keyTitle: 'Bentuk Tangan Pemukul',
    keyBullets: [
      'Tangan kanan mengepal rapat atau telapak terbuka',
      'Siku tetap lurus saat mengayun',
      'Fokus mata ke tengah bagian bawah bola',
    ],
    keyCamera: 'closeup_hands',
    highlight: 'hands',
    kontakBullets: [
      'Lambungkan bola tipis sekitar 20 cm',
      'Ayunkan lengan kanan lurus dari belakang ke depan',
      'Pukul bagian belakang bawah bola',
    ],
    akhirBullets: [
      'Lengan pemukul terus naik setinggi bahu',
      'Pindahkan berat badan ke kaki depan',
      'Segera masuk ke lapangan bersiap bermain',
    ],
    countCue: '1 pegang, 2 ayun, 3 pukul',
  }),
  buildStandardLesson({
    id: 'servis_atas',
    sport: 'bola_voli',
    shortLabel: 'Servis Atas',
    title: 'Servis Atas Bola Voli',
    jerseyColor: 0x1d56d8,
    accentHex: '#1D56D8',
    prop: 'volleyball',
    showKneePads: true,
    tujuan: 'Memulai serangan dari garis belakang dengan pukulan cepat dan terarah ke area sulit lawan.',
    poseAwal: 'voli_sa_awal',
    poseKontak: 'voli_sa_kontak',
    poseAkhir: 'voli_sa_akhir',
    showBallOnAwal: true,
    awalBullets: [
      'Kaki kiri di depan, kaki kanan di belakang',
      'Tangan kiri memegang bola di depan dada',
      'Siku kanan ditarik ke belakang atas bahu',
      'Pandangan mengarah ke seberang net',
    ],
    depanBullets: [
      'Tangan kiri lurus ke atas melambung bola',
      'Telapak tangan kanan terbuka menghadap bola',
      'Pinggang siap memutar untuk tenaga',
    ],
    keyTitle: 'Posisi Telapak',
    keyBullets: [
      'Telapak tangan terbuka dan kencang',
      'Pukul bagian tengah belakang bola',
      'Pergelangan tangan aktif melecut',
    ],
    keyCamera: 'closeup_hands',
    highlight: 'hands',
    kontakBullets: [
      'Lambungkan bola lurus di atas bahu kanan',
      'Ayun lengan kanan lurus ke titik tertinggi',
      'Perkenaan tepat di depan dahi atas',
    ],
    akhirBullets: [
      'Gerak lanjut tangan mengarah ke bawah depan',
      'Berat badan berpindah ke kaki depan',
      'Segera ambil posisi bertahan di lapangan',
    ],
    countCue: '1 lambung, 2 tarik, 3 pukul',
  }),
  buildStandardLesson({
    id: 'blocking',
    sport: 'bola_voli',
    shortLabel: 'Block Net',
    title: 'Blocking (Tutup Net) Bola Voli',
    jerseyColor: 0x1d56d8,
    accentHex: '#1D56D8',
    prop: 'volleyball',
    showKneePads: true,
    tujuan: 'Membendung serangan smash lawan di dekat net agar bola tidak masuk ke area pertahanan sendiri.',
    poseAwal: 'voli_blk_awal',
    poseKontak: 'voli_blk_kontak',
    poseAkhir: 'voli_blk_akhir',
    awalBullets: [
      'Berdiri menghadap net jarak sekitar 1 lengan',
      'Kaki selebar bahu, lutut sedikit ditekuk',
      'Kedua tangan siap di depan dada',
      'Mata mengikuti arah umpan dan spiker lawan',
    ],
    depanBullets: [
      'Kedua tangan sejajar tidak melebar',
      'Siku mengarah ke depan',
      'Badan tegak agar tidak menyentuh net',
    ],
    keyTitle: 'Rapatkan Jari Blok',
    keyBullets: [
      'Jari dibuka lebar namun jarak kedua tangan rapat',
      'Pergelangan tangan kuat menahan benturan bola',
      'Arahkan telapak sedikit menukik ke sisi lawan',
    ],
    keyCamera: 'closeup_hands',
    highlight: 'fingers',
    kontakBullets: [
      'Tolak kedua kaki melompat lurus vertikal',
      'Julurkan kedua lengan lurus tinggi di atas net',
      'Tutup celah tengah agar bola tidak lolos',
    ],
    akhirBullets: [
      'Mendarat memakai kedua ujung kaki bersama',
      'Lutut mengeper meredam benturan',
      'Hindari menyentuh net atau melewati garis tengah',
    ],
    countCue: '1 tekuk, 2 lompat, 3 tutup',
  }),
  buildStandardLesson({
    id: 'smash',
    sport: 'bola_voli',
    shortLabel: 'Smash',
    title: 'Smash / Spike Bola Voli',
    jerseyColor: 0x1d56d8,
    accentHex: '#1D56D8',
    prop: 'volleyball',
    showKneePads: true,
    tujuan: 'Melakukan serangan pukulan keras dan menukik ke ruang kosong lawan untuk mencetak poin.',
    poseAwal: 'voli_sm_awal',
    poseKontak: 'voli_sm_kontak',
    poseAkhir: 'voli_sm_akhir',
    awalBullets: [
      'Ambil awalan 2–3 langkah menuju umpan',
      'Ayunkan kedua lengan ke belakang untuk tolakan',
      'Rendahkan lutut sebelum meloncat',
    ],
    depanBullets: [
      'Tangan kiri membidik posisi bola',
      'Siku kanan ditarik tinggi ke belakang kepala',
      'Dada menghadap sedikit menyamping',
    ],
    keyTitle: 'Lecutan Tangan Smash',
    keyBullets: [
      'Telapak tangan terbuka dan lemas di awal',
      'Saat kontak, lecutkan pergelangan ke bawah',
      'Pukul bagian atas belakang bola agar menukik',
    ],
    keyCamera: 'closeup_hands',
    highlight: 'hands',
    kontakBullets: [
      'Pukul bola di titik jangkauan tertinggi',
      'Lengan kanan lurus penuh ke atas depan',
      'Bola diarahkan tajam ke ruang kosong lawan',
    ],
    akhirBullets: [
      'Mendarat mengeper dengan kedua kaki',
      'Jaga jarak aman agar tidak menyentuh net',
      'Segera siap untuk bola balikan',
    ],
    countCue: '1 langkah, 2 lompat, 3 smash',
  }),
  buildStandardLesson({
    id: 'dig',
    sport: 'bola_voli',
    shortLabel: 'Dig',
    title: 'Dig (Pertahanan) Bola Voli',
    jerseyColor: 0x1d56d8,
    accentHex: '#1D56D8',
    prop: 'volleyball',
    showKneePads: true,
    tujuan: 'Menahan dan menyelamatkan bola serangan keras lawan agar permainan tetap berlanjut.',
    poseAwal: 'voli_dig_awal',
    poseKontak: 'voli_dig_kontak',
    poseAkhir: 'voli_dig_akhir',
    awalBullets: [
      'Posisi badan rendah, kaki dibuka lebar',
      'Berat badan sedikit di ujung kaki agar lincah',
      'Kedua lengan siap di depan pinggang',
    ],
    depanBullets: [
      'Pinggul rendah dan punggung lurus',
      'Mata selalu menatap spiker lawan',
      'Jarak lengan simetris siap merapat',
    ],
    keyTitle: 'Bidang Pantul Lengan',
    keyBullets: [
      'Rapatkan pergelangan seperti passing bawah',
      'Jangan mengayun terlalu tinggi saat bola keras',
      'Tahan sudut lengan agar bola naik ke Tosser',
    ],
    keyCamera: 'closeup_hands',
    highlight: 'forearms',
    kontakBullets: [
      'Redam kerasnya spike dengan lengan bawah stabil',
      'Gunakan sudut kemiringan lengan mengarah ke atas',
      'Jaga siku tetap lurus saat bola datang',
    ],
    akhirBullets: [
      'Bola melambung tinggi ke area Tosser',
      'Segera bangkit ke sikap siap bertahan',
      'Siap membantu rekan di reli berikutnya',
    ],
    countCue: '1 rendah, 2 tahan, 3 naikkan',
  }),

  // ==================== SEPAK BOLA (5) ====================
  buildStandardLesson({
    id: 'sb_passing_dalam',
    sport: 'sepak_bola',
    shortLabel: 'Passing Dalam',
    title: 'Passing Kaki Bagian Dalam',
    jerseyColor: 0x059669,
    accentHex: '#059669',
    prop: 'soccerball',
    showKneePads: false,
    tujuan: 'Mengoper bola jarak pendek hingga menengah menyusur tanah dengan akurat kepada rekan satu tim.',
    poseAwal: 'sb_pass_awal',
    poseKontak: 'sb_pass_kontak',
    poseAkhir: 'sb_pass_akhir',
    showBallOnAwal: true,
    awalBullets: [
      'Kaki tumpu diletakkan di samping bola',
      'Ujung kaki tumpu mengarah ke sasaran',
      'Lutut kaki tumpu sedikit ditekuk',
      'Kedua lengan terbuka menjaga keseimbangan',
    ],
    depanBullets: [
      'Badan tegak menghadap sasaran',
      'Mata fokus melihat bagian tengah bola',
      'Kaki ayun diputar keluar 90°',
    ],
    keyTitle: 'Posisi Kaki Dalam',
    keyBullets: [
      'Kunci pergelangan kaki agar kuat',
      'Area kontak di sisi dalam kaki (tanda kuning)',
      'Jangan menendang memakai ujung jari kaki',
    ],
    keyCamera: 'closeup_feet',
    highlight: 'foot_inside',
    kontakBullets: [
      'Ayunkan kaki kanan dari pangkal paha',
      'Sentuh bagian tengah bola dengan datar',
      'Jaga bola tetap bergulir menyusur tanah',
    ],
    akhirBullets: [
      'Gerak lanjut kaki mengarah ke target umpan',
      'Turunkan kaki penendang dengan seimbang',
      'Segera bergerak membuka ruang',
    ],
    countCue: '1 tumpu, 2 putar, 3 oper',
  }),
  buildStandardLesson({
    id: 'sb_kontrol_bola',
    sport: 'sepak_bola',
    shortLabel: 'Kontrol Bola',
    title: 'Kontrol / Menghentikan Bola',
    jerseyColor: 0x059669,
    accentHex: '#059669',
    prop: 'soccerball',
    showKneePads: false,
    tujuan: 'Menghentikan dan menguasai laju bola agar dekat dengan kaki sehingga siap dioper atau digiring.',
    poseAwal: 'sb_ctrl_awal',
    poseKontak: 'sb_ctrl_kontak',
    poseAkhir: 'sb_ctrl_akhir',
    awalBullets: [
      'Hadapkan tubuh ke arah datangnya bola',
      'Lutut kaki tumpu sedikit ditekuk',
      'Kedua lengan direntangkan untuk seimbang',
    ],
    depanBullets: [
      'Kaki penerima diangkat sedikit dari tanah',
      'Pergelangan kaki rileks tidak kaku',
      'Mata fokus mengikuti bola hingga menyentuh kaki',
    ],
    keyTitle: 'Redam Laju Bola',
    keyBullets: [
      'Gunakan kaki dalam atau telapak kaki (tanda kuning)',
      'Tarik kaki perlahan ke belakang saat kontak',
      'Bayangkan kaki seperti bantal empuk',
    ],
    keyCamera: 'closeup_feet',
    highlight: 'foot_inside',
    kontakBullets: [
      'Sambut bola datar lembut di depan tubuh',
      'Tarik kaki sedikit untuk menyerap tenaga bola',
      'Hindari kaki kaku agar bola tak memantul jauh',
    ],
    akhirBullets: [
      'Bola berhenti dekat dan mudah dijangkau',
      'Segera angkat kepala melihat posisi teman',
      'Siap mengoper atau menggiring',
    ],
    countCue: '1 siap, 2 redam, 3 kuasai',
  }),
  buildStandardLesson({
    id: 'sb_menendang_punggung',
    sport: 'sepak_bola',
    shortLabel: 'Shooting',
    title: 'Shooting (Punggung Kaki)',
    jerseyColor: 0x059669,
    accentHex: '#059669',
    prop: 'soccerball',
    showKneePads: false,
    tujuan: 'Menendang bola dengan keras dan mendatar ke arah gawang lawan untuk mencetak gol.',
    poseAwal: 'sb_shoot_awal',
    poseKontak: 'sb_shoot_kontak',
    poseAkhir: 'sb_shoot_akhir',
    showBallOnAwal: true,
    awalBullets: [
      'Ambil awalan 2–3 langkah di belakang bola',
      'Kaki tumpu kokoh tepat di samping bola',
      'Bahu sedikit condong ke depan atas bola',
    ],
    depanBullets: [
      'Ujung sepatu kaki penendang mengarah ke bawah',
      'Tangan terbuka menyeimbangkan putaran badan',
      'Pandangan tertuju ke tengah bola',
    ],
    keyTitle: 'Kontak Punggung Kaki',
    keyBullets: [
      'Tendang memakai area tali sepatu (tanda kuning)',
      'Kunci engkel agar tenaga tidak bocor',
      'Jaga lutut berada tepat di atas bola',
    ],
    keyCamera: 'closeup_feet',
    highlight: 'foot_top',
    kontakBullets: [
      'Ayun tungkai cepat dari paha ke depan',
      'Pukul bagian tengah belakang bola dengan mantap',
      'Hindari condong ke belakang agar bola tak melambung',
    ],
    akhirBullets: [
      'Ayunan kaki mengikuti arah tembakan',
      'Mendarat stabil di atas kaki depan',
      'Arahkan pandangan ke target gawang',
    ],
    countCue: '1 tumpu, 2 tarik, 3 tembak',
  }),
  buildStandardLesson({
    id: 'sb_dribbling',
    sport: 'sepak_bola',
    shortLabel: 'Dribbling',
    title: 'Menggiring Bola (Dribbling)',
    jerseyColor: 0x059669,
    accentHex: '#059669',
    prop: 'soccerball',
    showKneePads: false,
    tujuan: 'Membawa bola melewati lawan sambil menjaga penguasaan dan membuka ruang serangan.',
    poseAwal: 'sb_drib_awal',
    poseKontak: 'sb_drib_kontak',
    poseAkhir: 'sb_drib_akhir',
    showBallOnAwal: true,
    awalBullets: [
      'Berdiri rileks dengan lutut sedikit ditekuk',
      'Bola berada dekat di depan kaki',
      'Pandangan sesekali ke depan membaca ruang',
    ],
    depanBullets: [
      'Kedua lengan aktif menjaga keseimbangan',
      'Langkah pendek dan lincah',
      'Badan sedikit condong ke arah lari',
    ],
    keyTitle: 'Sentuhan Halus',
    keyBullets: [
      'Dorong pelan memakai kaki dalam atau punggung kaki',
      'Jaga jarak bola selalu sekitar 1 langkah',
      'Ganti arah cepat dengan menekuk lutut',
    ],
    keyCamera: 'closeup_feet',
    highlight: 'foot_top',
    kontakBullets: [
      'Sentuh bola ringan di tiap langkah lari',
      'Lindungi bola dari jangkauan lawan',
      'Tetap seimbang saat berbelok',
    ],
    akhirBullets: [
      'Angkat kepala melihat rekan atau gawang',
      'Kontrol bola rapat saat berhenti',
      'Siap mengoper atau menembak',
    ],
    countCue: '1 sentuh, 2 langkah, 3 belok',
  }),
  buildStandardLesson({
    id: 'sb_sundulan',
    sport: 'sepak_bola',
    shortLabel: 'Sundulan',
    title: 'Menyundul Bola (Heading)',
    jerseyColor: 0x059669,
    accentHex: '#059669',
    prop: 'soccerball',
    showKneePads: false,
    tujuan: 'Mengoper, menghalau, atau mengarahkan bola udara ke gawang lawan dengan dahi secara aman.',
    poseAwal: 'sb_head_awal',
    poseKontak: 'sb_head_kontak',
    poseAkhir: 'sb_head_akhir',
    awalBullets: [
      'Buka kaki selebar bahu, satu kaki di depan',
      'Condongkan badan sedikit ke belakang',
      'Pandangan tetap terbuka mengikuti bola',
    ],
    depanBullets: [
      'Kedua lengan siap menyeimbangkan badan',
      'Otot leher dikencangkan agar aman',
      'Dagu ditarik sedikit mendekat ke leher',
    ],
    keyTitle: 'Titik Dahi Aman',
    keyBullets: [
      'Gunakan dahi depan dekat batas rambut (tanda kuning)',
      'Jangan menyundul dengan ubun-ubun atau wajah',
      'Mata tetap terbuka saat bola mendekat',
    ],
    keyCamera: 'front',
    highlight: 'head',
    kontakBullets: [
      'Sentakkan badan dari pinggang ke depan',
      'Hentakkan dahi kuat ke tengah bola',
      'Arahkan bola sesuai tujuan umpan/gawang',
    ],
    akhirBullets: [
      'Badan mengikuti gerak lanjut ke depan',
      'Mendarat kokoh dengan lutut mengeper',
      'Kembali ke sikap siap bermain',
    ],
    countCue: '1 tarik, 2 bidik, 3 sundul',
  }),

  // ==================== BOLA BASKET (6) ====================
  buildStandardLesson({
    id: 'bk_chest_pass',
    sport: 'bola_basket',
    shortLabel: 'Chest Pass',
    title: 'Operan Dada (Chest Pass)',
    jerseyColor: 0xea580c,
    accentHex: '#EA580C',
    prop: 'basketball',
    showKneePads: false,
    tujuan: 'Mengoper bola lurus dan cepat sejajar dada kepada teman pada jarak dekat hingga menengah.',
    poseAwal: 'bk_chest_awal',
    poseKontak: 'bk_chest_kontak',
    poseAkhir: 'bk_chest_akhir',
    showBallOnAwal: true,
    awalBullets: [
      'Pegang bola setinggi dada dengan dua tangan',
      'Kaki selebar bahu, lutut sedikit ditekuk',
      'Siku rapat rileks di samping badan',
    ],
    depanBullets: [
      'Bola tepat di tengah depan dada',
      'Pandangan tertuju ke dada rekan penerima',
      'Tubuh seimbang siap melangkah',
    ],
    keyTitle: 'Posisi Jari Operan',
    keyBullets: [
      'Ibu jari berada di belakang bola',
      'Jari lain terbuka memegang sisi bola',
      'Dorong dengan lecutan pergelangan ke luar',
    ],
    keyCamera: 'closeup_hands',
    highlight: 'hands',
    kontakBullets: [
      'Langkahkan satu kaki ke depan menuju target',
      'Tolak kedua lengan lurus setinggi dada',
      'Lepas bola cepat dan lurus datar',
    ],
    akhirBullets: [
      'Kedua lengan lurus ke depan',
      'Ibu jari mengarah ke bawah (telapak menghadap luar)',
      'Segera kembali ke sikap siap',
    ],
    countCue: '1 dada, 2 langkah, 3 tolak',
  }),
  buildStandardLesson({
    id: 'bk_bounce_pass',
    sport: 'bola_basket',
    shortLabel: 'Bounce Pass',
    title: 'Operan Pantul (Bounce Pass)',
    jerseyColor: 0xea580c,
    accentHex: '#EA580C',
    prop: 'basketball',
    showKneePads: false,
    tujuan: 'Mengoper bola dengan memantulkannya ke lantai untuk melewati penjagaan lawan di depan.',
    poseAwal: 'bk_bounce_awal',
    poseKontak: 'bk_bounce_kontak',
    poseAkhir: 'bk_bounce_akhir',
    showBallOnAwal: true,
    awalBullets: [
      'Pegang bola di depan dada sedikit lebih rendah',
      'Lutut ditekuk agar posisi badan stabil',
      'Tentukan titik pantul sekitar 2/3 jarak ke rekan',
    ],
    depanBullets: [
      'Siku mengarah ke samping bawah',
      'Ibu jari siap mendorong bola ke lantai',
      'Gunakan saat dijaga lawan tinggi di depan',
    ],
    keyTitle: 'Titik Pantul Ideal',
    keyBullets: [
      'Arahkan pantulan pada 2/3 jarak menuju penerima',
      'Bola memantul naik tepat setinggi pinggang teman',
      'Gunakan dorongan jari agar pantulan mantap',
    ],
    keyCamera: 'closeup_hands',
    highlight: 'hands',
    kontakBullets: [
      'Melangkah ke depan sambil mendorong bola miring ke bawah',
      'Luruskan siku cepat mengarah titik pantul',
      'Lecutkan pergelangan agar bola melaju lurus',
    ],
    akhirBullets: [
      'Kedua tangan menunjuk ke titik pantul lantai',
      'Berat badan berada di kaki depan',
      'Segera bergerak membuka ruang',
    ],
    countCue: '1 tekuk, 2 langkah, 3 pantul',
  }),
  buildStandardLesson({
    id: 'bk_overhead_pass',
    sport: 'bola_basket',
    shortLabel: 'Overhead Pass',
    title: 'Operan Atas Kepala (Overhead)',
    jerseyColor: 0xea580c,
    accentHex: '#EA580C',
    prop: 'basketball',
    showKneePads: false,
    tujuan: 'Mengoper bola melambung tinggi di atas kepala untuk melewati lawan atau memulai serangan balik.',
    poseAwal: 'bk_over_awal',
    poseKontak: 'bk_over_kontak',
    poseAkhir: 'bk_over_akhir',
    showBallOnAwal: true,
    awalBullets: [
      'Angkat bola tinggi di atas dahi dengan dua tangan',
      'Siku sedikit ditekuk dan tidak terlalu lebar',
      'Satu kaki agak maju untuk menjaga tumpuan',
    ],
    depanBullets: [
      'Bola berada tepat di atas kepala, bukan belakang leher',
      'Pandangan mengarah melewati bahu lawan',
      'Bahu tetap sejajar dan stabil',
    ],
    keyTitle: 'Pegangan Kuat',
    keyBullets: [
      'Pegang sisi bola dengan bantalan jari terbuka',
      'Hindari menarik bola terlalu jauh ke belakang',
      'Gunakan lecutan pergelangan untuk tenaga',
    ],
    keyCamera: 'closeup_hands',
    highlight: 'hands',
    kontakBullets: [
      'Langkahkan kaki depan ke arah teman',
      'Ayun lengan lurus cepat ke depan atas',
      'Lepaskan bola tepat di depan dahi',
    ],
    akhirBullets: [
      'Kedua tangan lurus mengikuti arah umpan',
      'Telapak menghadap ke bawah atau luar',
      'Kembali siap menerima umpan balikan',
    ],
    countCue: '1 angkat, 2 langkah, 3 lempar',
  }),
  buildStandardLesson({
    id: 'bk_dribble',
    sport: 'bola_basket',
    shortLabel: 'Dribble',
    title: 'Menggiring Bola (Dribble)',
    jerseyColor: 0xea580c,
    accentHex: '#EA580C',
    prop: 'basketball',
    showKneePads: false,
    tujuan: 'Memantulkan dan membawa bola menuju area lawan sambil menjaga pandangan ke lapangan.',
    poseAwal: 'bk_drib_awal',
    poseKontak: 'bk_drib_kontak',
    poseAkhir: 'bk_drib_akhir',
    showBallOnAwal: true,
    awalBullets: [
      'Tekuk lutut membentuk kuda-kuda rendah',
      'Tangan pelindung diangkat di sisi berlawanan',
      'Kepala tegak menghadap lapangan depan',
    ],
    depanBullets: [
      'Tinggi pantulan sekitar pinggang',
      'Bola berada di samping luar kaki',
      'Jangan melihat terus ke arah bola',
    ],
    keyTitle: 'Dorong Ujung Jari',
    keyBullets: [
      'Tekan bola memakai bantalan jari (tanda kuning)',
      'Jangan menampar bola dengan telapak rata',
      'Pergelangan tangan lentur seperti pegas',
    ],
    keyCamera: 'closeup_hands',
    highlight: 'fingers',
    kontakBullets: [
      'Ikuti naiknya bola lalu tekan lembut ke lantai',
      'Kontrol bola seirama dengan langkah kaki',
      'Gunakan satu tangan secara bergantian jika pindah arah',
    ],
    akhirBullets: [
      'Hindari double dribble (memegang lalu mendribble lagi)',
      'Berhenti stabil sebelum mengoper atau menembak',
      'Pandangan selalu terbuka membaca rekan',
    ],
    countCue: '1 tekan, 2 pantul, 3 kepala tegak',
  }),
  buildStandardLesson({
    id: 'bk_shooting',
    sport: 'bola_basket',
    shortLabel: 'Shooting',
    title: 'Menembak Ring (BEEF Shooting)',
    jerseyColor: 0xea580c,
    accentHex: '#EA580C',
    prop: 'basketball',
    showKneePads: false,
    tujuan: 'Memasukkan bola ke dalam ring dari jarak menengah atau jauh dengan lintasan parabola untuk mencetak poin.',
    poseAwal: 'bk_shoot_awal',
    poseKontak: 'bk_shoot_kontak',
    poseAkhir: 'bk_shoot_akhir',
    showBallOnAwal: true,
    awalBullets: [
      'Kaki selebar bahu, kaki kanan sedikit di depan',
      'Tekuk lutut menyimpan tenaga pegas',
      'Pandangan fokus ke bibir ring basket',
    ],
    depanBullets: [
      'Siku penembak lurus sejajar di bawah bola',
      'Tangan kiri hanya menyeimbangkan di samping',
      'Bola duduk nyaman di atas ujung jari',
    ],
    keyTitle: 'Posisi Tangan Tembak',
    keyBullets: [
      'Ada celah tipis antara telapak dan bola',
      'Siku membentuk sudut sekitar 90°',
      'Pergelangan rileks siap melecut (follow-through)',
    ],
    keyCamera: 'closeup_hands',
    highlight: 'fingers',
    kontakBullets: [
      'Luruskan lutut bersamaan mendorong bola ke atas',
      'Lepaskan bola dengan parabola tinggi melengkung',
      'Lecutkan pergelangan memberi putaran balik (backspin)',
    ],
    akhirBullets: [
      'Tahan tangan lurus seperti leher angsa di atas',
      'Jari menunjuk lembut ke dalam ring',
      'Mendarat seimbang di tempat awal',
    ],
    countCue: '1 tekuk, 2 angkat, 3 lecut',
  }),
  buildStandardLesson({
    id: 'bk_layup',
    sport: 'bola_basket',
    shortLabel: 'Lay-Up',
    title: 'Lay-Up 2 Langkah Bola Basket',
    jerseyColor: 0xea580c,
    accentHex: '#EA580C',
    prop: 'basketball',
    showKneePads: false,
    tujuan: 'Memasukkan bola ke dalam ring dari jarak dekat melalui dua langkah dan pantulan papan untuk mencetak 2 poin.',
    poseAwal: 'bk_lay_awal',
    poseKontak: 'bk_lay_kontak',
    poseAkhir: 'bk_lay_akhir',
    showBallOnAwal: true,
    awalBullets: [
      'Giring bola menuju sisi samping ring',
      'Pegang bola rapat di langkah pertama kanan',
      'Siap melangkah panjang menuju papan pantul',
    ],
    depanBullets: [
      'Langkah 1 kanan, langkah 2 kiri lebih pendek',
      'Angkat lutut kanan tinggi saat menolak',
      'Arahkan pandangan ke kotak kecil papan pantul',
    ],
    keyTitle: 'Sentuhan Lembut Papan',
    keyBullets: [
      'Gunakan ujung jari mendorong bola lembut',
      'Pantulkan tepat di sudut atas kotak putih',
      'Lompat tinggi ke atas, bukan terlalu jauh ke depan',
    ],
    keyCamera: 'side_34',
    highlight: 'fingers',
    kontakBullets: [
      'Tolak kuat kaki kiri melayang ke dekat ring',
      'Luruskan tangan kanan meletakkan bola di papan',
      'Bola meluncur pelan jatuh ke dalam keranjang',
    ],
    akhirBullets: [
      'Mendarat mengeper dengan kedua kaki',
      'Jaga keseimbangan agar tidak menabrak tiang',
      'Segera kembali bertahan',
    ],
    countCue: '1 kanan, 2 kiri, 3 lompat',
  }),

  // ==================== BULU TANGKIS (5) ====================
  buildStandardLesson({
    id: 'bt_servis_pendek',
    sport: 'bulu_tangkis',
    shortLabel: 'Servis Pendek',
    title: 'Servis Pendek Backhand',
    jerseyColor: 0x0d9488,
    accentHex: '#0D9488',
    prop: 'badminton',
    showKneePads: false,
    tujuan: 'Mengarahkan kok tipis melewati net agar jatuh dekat garis servis lawan dan menyulitkan serangan.',
    poseAwal: 'bt_sp_awal',
    poseKontak: 'bt_sp_kontak',
    poseAkhir: 'bt_sp_akhir',
    showBallOnAwal: true,
    awalBullets: [
      'Berdiri dekat garis servis pendek, kaki kanan di depan',
      'Pegang kok dengan ujung jari di depan pinggang',
      'Kepala raket menghadap kok di bawah dada',
    ],
    depanBullets: [
      'Gunakan pegangan backhand (ibu jari di sisi lebar)',
      'Tinggi kok wajib di bawah 1,15 m saat dipukul',
      'Siku kanan sedikit ditekuk di depan tubuh',
    ],
    keyTitle: 'Dorongan Tipis Di Atas Net',
    keyBullets: [
      'Ibu jari mendorong raket pelan ke depan',
      'Jangan mengayun terlalu besar agar kok tidak tinggi',
      'Arahkan kok tipis melewati pita net',
    ],
    keyCamera: 'closeup_hands',
    highlight: 'fingers',
    kontakBullets: [
      'Lepas kok halus lalu dorong dengan ibu jari',
      'Kontak tepat pada gabus kok',
      'Jatuhkan kok dekat garis servis lawan',
    ],
    akhirBullets: [
      'Gerak lanjut raket pendek ke depan atas',
      'Langsung naikkan raket siap menjaga net',
      'Kedua kaki tetap menapak sampai kok dipukul',
    ],
    countCue: '1 bidik, 2 lepas, 3 dorong',
  }),
  buildStandardLesson({
    id: 'bt_servis_panjang',
    sport: 'bulu_tangkis',
    shortLabel: 'Servis Panjang',
    title: 'Servis Panjang Forehand',
    jerseyColor: 0x0d9488,
    accentHex: '#0D9488',
    prop: 'badminton',
    showKneePads: false,
    tujuan: 'Melambungkan kok tinggi ke garis belakang lawan agar lawan terpaksa mundur ke belakang lapangan.',
    poseAwal: 'bt_sl_awal',
    poseKontak: 'bt_sl_kontak',
    poseAkhir: 'bt_sl_akhir',
    showBallOnAwal: true,
    awalBullets: [
      'Kaki kiri di depan, berat badan di kaki kanan',
      'Tangan kiri menjatuhkan kok di depan badan',
      'Tarik raket jauh ke belakang bawah',
    ],
    depanBullets: [
      'Gunakan pegangan forehand (seperti berjabat tangan)',
      'Raket menghadap ke sasaran belakang lawan',
      'Kok dipukul di bawah garis pinggang / 1,15 m',
    ],
    keyTitle: 'Ayunan Melambung Jauh',
    keyBullets: [
      'Ayunkan lengan dari bawah belakang ke depan atas',
      'Lecutkan pergelangan agar kok naik tinggi curam',
      'Arahkan jatuh dekat garis belakang lawan',
    ],
    keyCamera: 'side_34',
    highlight: 'hands',
    kontakBullets: [
      'Jatuhkan kok lalu pukul lurus saat di bawah dada',
      'Gunakan tenaga putaran bahu dan pergelangan',
      'Kok melambung tinggi melewati kepala lawan',
    ],
    akhirBullets: [
      'Raket terus bergerak naik di atas bahu kiri',
      'Segera bergerak ke titik tengah lapangan',
      'Siap menerima serangan balik lawan',
    ],
    countCue: '1 tarik, 2 jatuh, 3 ayun',
  }),
  buildStandardLesson({
    id: 'bt_lob',
    sport: 'bulu_tangkis',
    shortLabel: 'Lob / Clear',
    title: 'Pukulan Lob (Clear)',
    jerseyColor: 0x0d9488,
    accentHex: '#0D9488',
    prop: 'badminton',
    showKneePads: false,
    tujuan: 'Mengirim kok tinggi jauh ke belakang area lawan untuk mengatur ritme dan memulihkan posisi tengah.',
    poseAwal: 'bt_lob_awal',
    poseKontak: 'bt_lob_kontak',
    poseAkhir: 'bt_lob_akhir',
    awalBullets: [
      'Posisi badan menyamping ke arah net',
      'Tangan kiri menunjuk ke arah kok datang',
      'Raket ditarik ke belakang atas bahu',
    ],
    depanBullets: [
      'Kaki kanan berada di belakang sebagai tumpuan',
      'Lutut sedikit ditekuk untuk tenaga dorong',
      'Pegangan forehand rileks sampai mendekati kontak',
    ],
    keyTitle: 'Titik Kontak Tinggi',
    keyBullets: [
      'Pukul kok di titik tertinggi di atas depan kepala',
      'Wajah senar raket terbuka mengarah ke atas depan',
      'Putar bahu dan pergelangan bersamaan',
    ],
    keyCamera: 'side_34',
    highlight: 'hands',
    kontakBullets: [
      'Ayun lengan lurus cepat menyentuh gabus kok',
      'Gunakan tenaga penuh agar kok mencapai garis belakang',
      'Jangan menunggu kok jatuh rendah sejajar dada',
    ],
    akhirBullets: [
      'Raket turun menyilang melewati pinggang kiri',
      'Langsung melangkah kembali ke tengah lapangan',
      'Ambil sikap siap menghadapi smash lawan',
    ],
    countCue: '1 miring, 2 bidik, 3 lambung',
  }),
  buildStandardLesson({
    id: 'bt_smash',
    sport: 'bulu_tangkis',
    shortLabel: 'Smash',
    title: 'Pukulan Smash Bulu Tangkis',
    jerseyColor: 0x0d9488,
    accentHex: '#0D9488',
    prop: 'badminton',
    showKneePads: false,
    tujuan: 'Memukul kok secara keras dan menukik cepat ke bidang lawan untuk mematikan permainan dan meraih poin.',
    poseAwal: 'bt_sm_awal',
    poseKontak: 'bt_sm_kontak',
    poseAkhir: 'bt_sm_akhir',
    awalBullets: [
      'Mundur ke belakang kok dengan posisi menyamping',
      'Lengan kiri menunjuk arah jatuhnya kok',
      'Tarik siku kanan tinggi ke belakang kepala',
    ],
    depanBullets: [
      'Bahu membentuk garis miring menyimpan tenaga',
      'Raket rileks di belakang punggung',
      'Kedua kaki siap menolak ke atas',
    ],
    keyTitle: 'Lecutan Menukik Tajam',
    keyBullets: [
      'Pukul kok agak di depan garis kepala',
      'Senar raket menghadap miring ke bawah',
      'Genggam erat raket tepat saat bola tersentuh',
    ],
    keyCamera: 'side_34',
    highlight: 'hands',
    kontakBullets: [
      'Putar pinggang dan bahu cepat ke depan',
      'Ayun lengan lurus lalu lecutkan pergelangan tajam',
      'Arahkan kok menukik keras ke ruang kosong',
    ],
    akhirBullets: [
      'Gerak lanjut raket mengarah ke samping lutut kiri',
      'Mendarat stabil dan segera kembali ke tengah',
      'Siap jika lawan berhasil mengembalikan bola',
    ],
    countCue: '1 tarik, 2 lompat, 3 smash',
  }),
  buildStandardLesson({
    id: 'bt_dropshot',
    sport: 'bulu_tangkis',
    shortLabel: 'Dropshot',
    title: 'Pukulan Dropshot / Netting',
    jerseyColor: 0x0d9488,
    accentHex: '#0D9488',
    prop: 'badminton',
    showKneePads: false,
    tujuan: 'Menipu lawan dengan ayunan halus agar kok jatuh tipis di dekat net dan memaksa lawan maju.',
    poseAwal: 'bt_dr_awal',
    poseKontak: 'bt_dr_kontak',
    poseAkhir: 'bt_dr_akhir',
    awalBullets: [
      'Ambil awalan mirip pukulan smash untuk menipu lawan',
      'Tangan kiri membidik tinggi di depan',
      'Posisi badan menyamping seimbang',
    ],
    depanBullets: [
      'Pegangan forehand lembut tidak tegang',
      'Siku tetap berada tinggi di atas bahu',
      'Jangan memperlambat gerak awal terlalu cepat',
    ],
    keyTitle: 'Sentuhan Potong Halus',
    keyBullets: [
      'Kurangi tenaga ayunan tepat sebelum kontak',
      'Iris bagian belakang kok tipis ke bawah',
      'Buat kok meluncur dekat pita net',
    ],
    keyCamera: 'closeup_hands',
    highlight: 'hands',
    kontakBullets: [
      'Sentuh lembut gabus kok dari atas depan',
      'Biarkan kok menukik tipis jatuh di area depan lawan',
      'Fokus pada akurasi, bukan kekerasan',
    ],
    akhirBullets: [
      'Raket berhenti stabil di depan badan',
      'Langsung melangkah maju menjaga net',
      'Siap mencegat pengembalian tipis lawan',
    ],
    countCue: '1 tipu, 2 iris, 3 jatuh tipis',
  }),

  // ==================== SENAM LANTAI (6) ====================
  buildStandardLesson({
    id: 'sn_guling_depan',
    sport: 'senam_lantai',
    shortLabel: 'Guling Depan',
    title: 'Guling Depan (Forward Roll)',
    jerseyColor: 0x7c3aed,
    accentHex: '#7C3AED',
    prop: 'mat',
    showKneePads: true,
    poseAwal: 'sn_gd_awal',
    poseKontak: 'sn_gd_kontak',
    poseAkhir: 'sn_gd_akhir',
    showBallOnKontak: false,
    awalBullets: [
      'Berdiri menghadap matras, angkat tangan ke atas',
      'Letakkan kedua telapak tangan rata di atas matras',
      'Masukkan dagu menempel ke dada (wajib aman)',
    ],
    depanBullets: [
      'Kedua tangan dibuka selebar bahu',
      'Pandangan mengarah ke pusar / perut',
      'Kaki lurus sedikit menempel untuk tolakan',
    ],
    keyTitle: 'Tumpuan Tengkuk, Bukan Kepala!',
    keyBullets: [
      'Tekuk siku perlahan menurunkan tengkuk ke matras',
      'Bulatkan punggung seperti roda agar guling mulus',
      'Jangan menumpu berat badan di atas kepala',
    ],
    keyCamera: 'side',
    highlight: 'hands',
    kontakBullets: [
      'Tolak kedua kaki pelan ke depan',
      'Gulirkan badan berurutan: tengkuk, punggung, pinggul',
      'Tarik kedua lutut rapat ke dada saat berguling',
    ],
    akhirBullets: [
      'Mendarat jongkok dengan tangan lurus ke depan',
      'Bangun berdiri tegak seimbang',
      'Beri sikap hormat dengan lengan ke atas',
    ],
    countCue: '1 tangan, 2 dagu dada, 3 guling',
  }),
  buildStandardLesson({
    id: 'sn_guling_belakang',
    sport: 'senam_lantai',
    shortLabel: 'Guling Belakang',
    title: 'Guling Belakang (Backward Roll)',
    jerseyColor: 0x7c3aed,
    accentHex: '#7C3AED',
    prop: 'mat',
    showKneePads: true,
    poseAwal: 'sn_gb_awal',
    poseKontak: 'sn_gb_kontak',
    poseAkhir: 'sn_gb_akhir',
    showBallOnKontak: false,
    awalBullets: [
      'Berdiri membelakangi matras dengan sikap jongkok',
      'Tarik dagu rapat menempel ke dada',
      'Letakkan telapak tangan di samping telinga menghadap atas',
    ],
    depanBullets: [
      'Jari-jari tangan mengarah ke belakang',
      'Siku menghadap ke atas agar siap menolak',
      'Kedua lutut dirapatkan dekat dada',
    ],
    keyTitle: 'Dorong Tangan Di Samping Telinga',
    keyBullets: [
      'Begitu pinggul & punggung menyentuh matras, siapkan tangan',
      'Dorong kuat kedua telapak tangan ke matras',
      'Lindungi leher agar tidak tertekuk miring',
    ],
    keyCamera: 'side',
    highlight: 'hands',
    kontakBullets: [
      'Jatuhkan panggul perlahan ke belakang',
      'Berguling bulat dari pinggul ke punggung atas',
      'Dorong tangan mengangkat kepala melewati kaki',
    ],
    akhirBullets: [
      'Letakkan ujung kaki lalu jongkok stabil',
      'Luruskan badan berdiri tegak di atas matras',
      'Tutup dengan sikap keseimbangan',
    ],
    countCue: '1 jongkok, 2 guling, 3 dorong',
  }),
  buildStandardLesson({
    id: 'sn_sikap_lilin',
    sport: 'senam_lantai',
    shortLabel: 'Sikap Lilin',
    title: 'Sikap Lilin (Shoulder Stand)',
    jerseyColor: 0x7c3aed,
    accentHex: '#7C3AED',
    prop: 'mat',
    showKneePads: true,
    poseAwal: 'sn_sl_awal',
    poseKontak: 'sn_sl_kontak',
    poseAkhir: 'sn_sl_akhir',
    showBallOnKontak: false,
    awalBullets: [
      'Tidur terlentang rata di atas matras',
      'Kedua tangan lurus di samping tubuh',
      'Rapatkan kedua kaki lurus ke depan',
    ],
    depanBullets: [
      'Pandangan lurus menghadap ke atas langit-langit',
      'Bahu dan leher rileks menempel matras',
      'Tarik napas teratur sebelum mengangkat kaki',
    ],
    keyTitle: 'Tangan Menopang Pinggang',
    keyBullets: [
      'Kedua siku menempel kokoh di matras',
      'Telapak tangan menopang erat sisi belakang pinggang',
      'Pastikan beban ada di bahu, bukan leher semata',
    ],
    keyCamera: 'side',
    highlight: 'hands',
    kontakBullets: [
      'Angkat kedua kaki rapat lurus ke atas',
      'Topang pinggang agar pinggul, badan, dan kaki 1 garis lurus',
      'Tahan stabil minimal 2–3 detik sambil bernapas',
    ],
    akhirBullets: [
      'Turunkan kaki perlahan ke atas matras',
      'Duduk tenang sejenak lalu berdiri tegak',
      'Hindari menjatuhkan pinggang terlalu keras',
    ],
    countCue: '1 baring, 2 angkat, 3 tahan 1-2-3',
  }),
  buildStandardLesson({
    id: 'sn_kayang',
    sport: 'senam_lantai',
    shortLabel: 'Kayang',
    title: 'Sikap Kayang (Bridge)',
    jerseyColor: 0x7c3aed,
    accentHex: '#7C3AED',
    prop: 'mat',
    showKneePads: true,
    poseAwal: 'sn_ky_awal',
    poseKontak: 'sn_ky_kontak',
    poseAkhir: 'sn_ky_akhir',
    showBallOnKontak: false,
    awalBullets: [
      'Tidur terlentang di atas matras',
      'Tekuk kedua lutut dengan telapak menapak dekat pinggul',
      'Letakkan telapak tangan di samping telinga',
    ],
    depanBullets: [
      'Kedua siku menghadap lurus ke atas',
      'Kaki dibuka selebar bahu agar kuat',
      'Pastikan punggung sudah dipanaskan terlebih dahulu',
    ],
    keyTitle: 'Lengkung Busur Stabil',
    keyBullets: [
      'Dorong tangan dan kaki secara bersamaan',
      'Angkat pinggul tinggi hingga tubuh melengkung seperti busur',
      'Kepala berada rileks di antara kedua lengan',
    ],
    keyCamera: 'side',
    highlight: 'hands',
    kontakBullets: [
      'Luruskan perlahan kedua siku dan lutut',
      'Tahan posisi kayang 2–3 detik dengan napas tenang',
      'Jaga telapak tangan dan kaki menapak penuh',
    ],
    akhirBullets: [
      'Tekuk siku perlahan menurunkan bahu dan punggung',
      'Taruh pinggul terakhir di matras',
      'Peluk kedua lutut ke dada untuk pendinginan punggung',
    ],
    countCue: '1 siap, 2 dorong naik, 3 tahan',
  }),
  buildStandardLesson({
    id: 'sn_keseimbangan',
    sport: 'senam_lantai',
    shortLabel: 'Sikap Pesawat',
    title: 'Sikap Kapal Terbang (Pesawat)',
    jerseyColor: 0x7c3aed,
    accentHex: '#7C3AED',
    prop: 'mat',
    showKneePads: true,
    poseAwal: 'sn_pw_awal',
    poseKontak: 'sn_pw_kontak',
    poseAkhir: 'sn_pw_akhir',
    showBallOnKontak: false,
    awalBullets: [
      'Berdiri tegak di atas matras dengan kaki rapat',
      'Rentangkan kedua lengan lurus ke samping bahu',
      'Pandangan fokus ke satu titik di depan',
    ],
    depanBullets: [
      'Kedua lengan terbentang rata seperti sayap pesawat',
      'Dada terbuka dan bahu rileks',
      'Tentukan satu kaki tumpuan terkuat',
    ],
    keyTitle: 'Garis Lurus Seimbang',
    keyBullets: [
      'Kaki belakang, punggung, dan kepala sejajar mendatar',
      'Lutut kaki tumpu lurus kokoh (tidak goyang)',
      'Pandangan tetap fokus pada satu titik tenang',
    ],
    keyCamera: 'side',
    highlight: 'none',
    kontakBullets: [
      'Bungkukkan badan perlahan ke depan',
      'Angkat kaki kanan lurus ke belakang setinggi pinggul',
      'Tahan sikap pesawat stabil 3–5 detik',
    ],
    akhirBullets: [
      'Turunkan kaki belakang perlahan kembali ke matras',
      'Tegakkan badan dan rapatkan lengan',
      'Ulangi menggunakan kaki tumpuan sebaliknya',
    ],
    countCue: '1 sayap, 2 angkat kaki, 3 tahan',
  }),
  buildStandardLesson({
    id: 'sn_meroda',
    sport: 'senam_lantai',
    shortLabel: 'Meroda',
    title: 'Gerakan Meroda (Cartwheel)',
    jerseyColor: 0x7c3aed,
    accentHex: '#7C3AED',
    prop: 'mat',
    showKneePads: true,
    poseAwal: 'sn_mr_awal',
    poseKontak: 'sn_mr_kontak',
    poseAkhir: 'sn_mr_akhir',
    showBallOnKontak: false,
    awalBullets: [
      'Berdiri menyamping dengan kedua kaki dibuka lebar',
      'Kedua lengan lurus ke atas membentuk huruf V',
      'Pastikan jalur matras lurus dan bebas hambatan',
    ],
    depanBullets: [
      'Arah gerakan segaris menyamping seperti roda',
      'Tatap titik tempat tangan akan bertumpu',
      'Jaga siku lurus terkunci kuat',
    ],
    keyTitle: 'Irama Tangan - Tangan - Kaki - Kaki',
    keyBullets: [
      'Letakkan tangan kiri, lalu tangan kanan berurutan',
      'Tendang kedua kaki lurus tinggi melewati atas kepala',
      'Tahan lengan lurus agar bahu tidak ambruk',
    ],
    keyCamera: 'front',
    highlight: 'hands',
    kontakBullets: [
      'Putar tubuh 180° di bidang datar samping',
      'Kedua kaki terbuka lebar membentuk huruf V di udara',
      'Jangan membengkokkan pinggang ke belakang',
    ],
    akhirBullets: [
      'Turunkan kaki kanan lalu kaki kiri berurutan',
      'Bangun berdiri tegak menyamping seperti posisi awal',
      'Tutup dengan kedua tangan terangkat seimbang',
    ],
    countCue: '1 tangan, 2 tangan, 3 kaki, 4 kaki',
  }),
];

export function getPeragaLessonsBySport(sport: SportId): PeragaTechniqueLesson[] {
  return PERAGA_LESSONS.filter((l) => l.sport === sport);
}
