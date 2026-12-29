import {
  type MetricResult,
  type MetricStatus,
  type PosePoint,
  type ReferencePoseRecord,
  type TechniqueEvaluation,
  type TechniqueId,
  type TechniqueSpec,
  type ViewAngle,
} from '../types/pjok';
import { compute3DJointAngle, computeJointAngle, POSE_IDX } from './poseMapping';

export const TECHNIQUE_SPECS: TechniqueSpec[] = [
  {
    id: 'passing_bawah',
    title: 'Passing Bawah',
    shortTitle: 'Passing Bawah',
    cameraAngle: 'Menghadap depan laptop/PID (opsi samping tersedia)',
    summary:
      'Menghadap langsung ke arah datangnya bola: uji kerapatan pergelangan tangan, kelurusan siku 3D, kuda-kuda lutut, dan keseimbangan bahu.',
    idealSteps: [
      'Berdiri menghadap layar (jarak 1,8–3 m) sehingga bahu sampai lutut/kaki terlihat.',
      'Rapatkan kedua pergelangan tangan lurus di tengah depan badan.',
      'Tekuk kedua lutut dan buka kaki selebar bahu untuk kuda-kuda stabil.',
      'Tahan sikap ideal 1,5 detik atau sambut bola virtual saat mencapai lingkaran target.',
    ],
    commonMistakes: [
      'Kedua tangan renggang atau tidak sejajar di depan badan.',
      'Siku masih menekuk saat menyambut bola.',
      'Bahu miring sebelah sehingga pantulan bola melenceng.',
    ],
  },
  {
    id: 'passing_atas',
    title: 'Passing Atas',
    shortTitle: 'Passing Atas',
    cameraAngle: 'Menghadap depan laptop/PID (jarak 1,8–3 m)',
    summary:
      'Uji posisi kedua tangan di atas dahi, sudut siku 3D membentuk mangkuk, pegas lutut, dan keseimbangan bahu.',
    idealSteps: [
      'Berdiri menghadap layar dan tatap ke arah datangnya bola di atas dahi.',
      'Angkat kedua tangan di atas atau sedikit di depan dahi.',
      'Tekuk kedua siku membentuk sudut siap dorong (75°–128°).',
      'Buka kaki selebar bahu dengan lutut sedikit menekuk.',
    ],
    commonMistakes: [
      'Tangan terlalu rendah di depan dada, bukan di atas dahi.',
      'Siku terlalu lurus atau terlalu rapat sebelum bola datang.',
      'Bahu miring sehingga arah dorongan bola tidak simetris.',
    ],
  },
  {
    id: 'servis_bawah',
    title: 'Servis Bawah',
    shortTitle: 'Servis Bawah',
    cameraAngle: 'Menghadap depan laptop/PID (opsi samping tersedia)',
    summary:
      'Uji kesiapan tangan pemukul lurus, tangan penyangga bola di depan badan, kuda-kuda kaki, dan keseimbangan bahu.',
    idealSteps: [
      'Berdiri menghadap layar dengan posisi kaki dibuka untuk keseimbangan.',
      'Satu tangan memegang/menyangga bola di depan pinggang–dada.',
      'Lengan pemukul lurus mengayun dari bawah ke depan.',
      'Gunakan mode Samping bila guru ingin menyoroti sudut ayunan ke belakang.',
    ],
    commonMistakes: [
      'Tangan pemukul menekuk saat mengayun.',
      'Posisi kaki terlalu rapat sehingga badan mudah goyah.',
      'Tangan penyangga bola terlalu tinggi atau jauh dari tengah badan.',
    ],
  },
  {
    id: 'servis_atas',
    title: 'Servis Atas',
    shortTitle: 'Servis Atas',
    cameraAngle: 'Menghadap depan laptop/PID (opsi samping tersedia)',
    summary:
      'Uji tinggi tangan pemukul di atas bahu/kepala, kesiapan siku kanan, posisi tangan pelambung, dan keseimbangan bahu.',
    idealSteps: [
      'Berdiri menghadap layar dengan kuda-kuda kaki stabil selebar bahu.',
      'Lambungkan bola lurus ke atas agak di depan bahu kanan dengan tangan kiri.',
      'Angkat tangan kanan tinggi di atas kepala dengan siku terbuka siap memukul.',
      'Pukul bola menggunakan telapak tangan terbuka mengarah ke depan atas.',
    ],
    commonMistakes: [
      'Lambungan bola terlalu rendah atau terlalu jauh ke belakang.',
      'Tangan pemukul masih rendah sejajar dada saat perkenaan.',
      'Keseimbangan bahu miring berlebihan saat mengayun.',
    ],
  },
  {
    id: 'blocking',
    title: 'Blocking (Tutup Net)',
    shortTitle: 'Blocking',
    cameraAngle: 'Menghadap depan laptop/PID (jarak 1,8–3 m)',
    summary:
      'Latih jangkauan kedua lengan lurus ke atas di depan net untuk membendung spike lawan dengan bahu stabil dan tangan terbuka.',
    idealSteps: [
      'Berdiri menghadap net virtual dengan kaki terbuka selebar bahu.',
      'Tekuk sedikit lutut lalu bersiap meloncat/menjangkau ke atas.',
      'Angkat kedua lengan lurus tinggi di atas kepala melewati garis pita net.',
      'Rapatkan jarak kedua telapak tangan agar bola tidak menembus celah tengah.',
    ],
    commonMistakes: [
      'Kedua tangan terlalu lebar sehingga bola lewat di tengah.',
      'Siku masih menekuk saat menyambut bola di atas net.',
      'Satu tangan lebih rendah dari tangan lainnya.',
    ],
  },
  {
    id: 'smash',
    title: 'Smash / Spike',
    shortTitle: 'Smash',
    cameraAngle: 'Menghadap depan laptop/PID (opsi samping tersedia)',
    summary:
      'Sambut bola tinggi di atas bahu kanan lalu ayunkan lengan pemukul cepat ke bawah depan untuk menghasilkan serangan tajam.',
    idealSteps: [
      'Berdiri stabil dengan kuda-kuda siap dan pandangan mengarah ke bola tinggi.',
      'Tarik siku kanan tinggi ke belakang atas kepala sambil tangan kiri membidik bola.',
      'Ayunkan lengan kanan lurus dan cepat ke depan bawah saat bola tiba.',
      'Ikuti gerak lanjut (follow-through) tanpa merusak keseimbangan bahu.',
    ],
    commonMistakes: [
      'Memukul bola terlalu rendah di depan dada.',
      'Ayunan tangan kanan ragu atau kurang cepat.',
      'Tangan kiri tidak membantu menjaga keseimbangan badan.',
    ],
  },
  {
    id: 'dig',
    title: 'Dig (Bertahan Rendah)',
    shortTitle: 'Dig',
    cameraAngle: 'Menghadap depan laptop/PID (jarak 1,8–3 m)',
    summary:
      'Sikap bertahan rendah untuk meredam bola cepat lawan setinggi lutut–pinggang dengan lengan rapat dan lutut ditekuk dalam.',
    idealSteps: [
      'Buka kaki lebih lebar dari bahu dan rendahkan pusat gravitasi badan.',
      'Rapatkan kedua pergelangan tangan dengan siku lurus di depan bawah.',
      'Tahan badan tetap tenang menghadap arah bola datang.',
      'Angkat bola ke atas depan memakai pantulan lengan bawah yang stabil.',
    ],
    commonMistakes: [
      'Lutut terlalu lurus sehingga sulit menjangkau bola rendah.',
      'Tangan masih terpisah saat menerima bola keras.',
      'Mengayun lengan terlalu liar hingga pantulan melenceng.',
    ],
  },
];

export const SOCCER_TECHNIQUE_SPECS: TechniqueSpec[] = [
  {
    id: 'sb_passing_dalam',
    sport: 'sepak_bola',
    title: 'Passing Kaki Dalam',
    shortTitle: 'Passing Dalam',
    cameraAngle: 'Seluruh badan sampai kaki terlihat (jarak 2,2–3,5 m)',
    summary:
      'Bola bergulir lurus dari arah depan menuju kakimu. Uji bukaan kaki dalam, tekukan lutut tumpuan, dan ayunan umpan kembali ke depan.',
    idealSteps: [
      'Berdiri 2,2–3,5 m menghadap layar agar badan sampai kaki terlihat penuh.',
      'Tunggu bola bergulir lurus dari arah depan menuju lingkaran target.',
      'Tekuk lutut tumpuan (kiri) lalu putar ujung kaki kanan sedikit ke luar.',
      'Ayunkan kaki dalam ke depan untuk mengembalikan bola lurus ke depan.',
    ],
    commonMistakes: [
      'Kaki tumpuan terlalu kaku atau jarak badan terlalu dekat ke kamera.',
      'Ujung kaki menendang tidak diputar ke luar sehingga bola melenceng.',
      'Badan miring berlebihan ke samping saat mengayun.',
    ],
  },
  {
    id: 'sb_kontrol_bola',
    sport: 'sepak_bola',
    title: 'Kontrol / Stop Bola',
    shortTitle: 'Kontrol Bola',
    cameraAngle: 'Seluruh badan sampai kaki terlihat (jarak 2,2–3,5 m)',
    summary:
      'Bola datang dari arah depan. Redam lajunya dengan kaki bagian dalam lalu tahan tenang hingga bola benar-benar BERHENTI untuk dianggap sukses.',
    idealSteps: [
      'Berdiri rileks menghadap arah datang bola (depan layar) jarak 2,2–3,5 m.',
      'Tekuk kedua lutut agar pusat gravitasi rendah dan siap meredam.',
      'Sambut bola dengan sisi dalam kaki tanpa menendang keras.',
      'Tahan kaki tetap stabil hingga indikator lingkar penuh dan bola berhenti sempurna.',
    ],
    commonMistakes: [
      'Menendang atau mendorong bola terlalu keras sehingga memantul menjauh.',
      'Melepas kaki terlalu cepat sebelum bola benar-benar berhenti.',
      'Lutut terlalu lurus sehingga badan mudah goyah.',
    ],
  },
  {
    id: 'sb_menendang_punggung',
    sport: 'sepak_bola',
    title: 'Menendang / Shooting',
    shortTitle: 'Shooting',
    cameraAngle: 'Seluruh badan sampai kaki terlihat (opsi samping sangat jelas)',
    summary:
      'Bola diletakkan DIAM sempurna di atas titik putih di depan kakimu. Lakukan ancang-ancang lalu ayun kaki kuat mengenai bola untuk menembak ke gawang!',
    idealSteps: [
      'Perhatikan bola diam di atas titik tembak putih di depan posisimu.',
      'Posisikan kaki tumpuan di samping bola dengan lutut sedikit ditekuk.',
      'Condongkan badan sedikit ke depan lalu ayunkan tungkai kanan cepat ke bola.',
      'Lakukan gerak lanjut (follow-through) agar tembakan melesat ke gawang atas.',
    ],
    commonMistakes: [
      'Badan terlalu condong ke belakang sehingga bola melambung jauh.',
      'Ayunan kaki pelan atau tidak mengenai titik bola diam.',
      'Kaki tumpuan terlalu jauh dari bola.',
    ],
  },
  {
    id: 'sb_sundulan',
    sport: 'sepak_bola',
    title: 'Menyundul (Heading)',
    shortTitle: 'Menyundul',
    cameraAngle: 'Ramah webcam laptop (cukup pinggang–kepala terlihat!)',
    summary:
      'Cocok dipakai di kelas sempit tanpa harus mundur jauh: bola melambung menuju dahi, sensor menilai postur bahu & dorongan badan.',
    idealSteps: [
      'Berdiri stabil menghadap layar (cukup pinggang ke atas terlihat jelas).',
      'Buka kedua lengan sedikit di samping untuk keseimbangan badan.',
      'Dorong dahi ke depan atas saat bola mencapai titik kontak di atas kepala.',
      'Jaga kedua bahu sejajar dan mata tetap terbuka mengikuti arah bola.',
    ],
    commonMistakes: [
      'Menutup mata atau memiringkan kepala saat bola mendekat.',
      'Bola mengenai puncak kepala, bukan bagian dahi.',
      'Bahu miring sebelah sehingga arah sundulan tidak lurus.',
    ],
  },
  {
    id: 'sb_lemparan_dalam',
    sport: 'sepak_bola',
    title: 'Lemparan Ke Dalam (Throw-In)',
    shortTitle: 'Lemparan',
    cameraAngle: 'Ramah webcam laptop (cukup pinggang–kepala terlihat!)',
    summary:
      'Pegang bola dengan kedua tangan di atas/belakang kepala lalu ayunkan bersamaan ke depan. Pastikan kedua kaki tetap menapak tanah saat melempar!',
    idealSteps: [
      'Berdiri menghadap lapangan di belakang garis samping, kaki terbuka stabil dan menapak.',
      'Pegang bola dengan kedua tangan di atas/belakang kepala dengan siku ditekuk.',
      'Lentingkan badan sedikit lalu ayunkan kedua lengan bersamaan melewati atas kepala.',
      'Lepas bola lurus ke depan tanpa mengangkat atau melompatkan kedua kaki.',
    ],
    commonMistakes: [
      'Melempar hanya memakai satu tangan atau dari depan dada.',
      'Salah satu atau kedua kaki terangkat/melompat saat melempar bola.',
      'Kedua bahu miring atau siku tidak sejajar saat mengayun.',
    ],
  },
  {
    id: 'sb_kiper',
    sport: 'sepak_bola',
    title: 'Reaksi Kiper (Goalkeeping)',
    shortTitle: 'Kiper',
    cameraAngle: 'Ramah webcam laptop (cukup pinggang–kepala terlihat!)',
    summary:
      'Siaga di mulut gawang dengan tangan terbuka! Tepis atau tangkap bola tembakan yang mengarah ke sudut kiri, kanan, maupun atas gawang.',
    idealSteps: [
      'Berdiri seimbang di tengah gawang dengan lutut lentur dan badan agak condong ke depan.',
      'Buka kedua tangan siap di depan samping dada setinggi pinggang–bahu.',
      'Amati arah datang bola tembakan lalu geser dan jangkau cepat dengan satu atau dua tangan.',
      'Kembalikan tangan ke sikap siap setelah menepis atau menangkap bola.',
    ],
    commonMistakes: [
      'Tangan terlalu rapat atau menggantung lurus di bawah.',
      'Reaksi tangan terlambat saat bola menuju sudut gawang.',
      'Posisi bahu terlalu kaku miring sebelum bola datang.',
    ],
  },
  {
    id: 'sb_dribbling',
    sport: 'sepak_bola',
    title: 'Dribbling & Kontrol Cepat',
    shortTitle: 'Dribbling',
    cameraAngle: 'Seluruh badan sampai kaki terlihat (jarak 2,2–3,5 m)',
    summary:
      'Giring bola zig-zag melewati deretan cone oranye di depanmu dengan sentuhan ritmis kiri–kanan, lutut lentur, dan pandangan tetap ke depan.',
    idealSteps: [
      'Berdiri 2,2–3,5 m menghadap layar agar kedua kaki dan jalur cone terlihat.',
      'Tekuk kedua lutut agar pusat gravitasi rendah dan mudah bermanuver.',
      'Sentuh bola ringan bergantian kaki kanan–kiri mengikuti posisi cone.',
      'Usahakan kepala tetap tegak melihat ruang lapangan, bukan menunduk terus.',
    ],
    commonMistakes: [
      'Sentuhan terlalu keras sehingga bola menjauh dari jangkauan.',
      'Badan kaku berdiri lurus tanpa ayunan pinggul yang luwes.',
      'Irama geser kaki lambat saat bola berpindah sisi.',
    ],
  },
];

export const BASKETBALL_TECHNIQUE_SPECS: TechniqueSpec[] = [
  {
    id: 'bk_chest_pass',
    sport: 'bola_basket',
    title: 'Chest Pass (Operan Dada)',
    shortTitle: 'Chest Pass',
    cameraAngle: 'Ramah webcam laptop (cukup pinggang–kepala terlihat!)',
    summary:
      'Dorong bola lurus dari depan dada menggunakan kedua tangan bersamaan dengan siku terangkat seimbang dan follow-through ibu jari mengarah ke bawah.',
    idealSteps: [
      'Berdiri menghadap layar dengan kaki dibuka selebar bahu dan lutut sedikit ditekuk.',
      'Pegang bola di depan dada dengan kedua tangan terbuka di sisi samping bola.',
      'Dorong kedua lengan lurus cepat ke depan menuju lingkaran target.',
      'Akhiri dengan pergelangan tangan terlepas (ibu jari mengarah ke bawah/luar).',
    ],
    commonMistakes: [
      'Bola dipegang terlalu rendah di bawah perut atau terlalu tinggi di atas kepala.',
      'Kedua siku melebar ke atas seperti sayap atau tidak mendorong bersamaan.',
      'Bahu miring sehingga arah operan melenceng.',
    ],
  },
  {
    id: 'bk_bounce_pass',
    sport: 'bola_basket',
    title: 'Bounce Pass (Operan Pantul)',
    shortTitle: 'Bounce Pass',
    cameraAngle: 'Menghadap depan laptop/PID (jarak 1,8–3 m)',
    summary:
      'Dorong bola dengan kedua tangan dari dada ke bawah menuju titik pantul 2/3 jarak agar bola memantul naik tepat setinggi pinggang–dada rekan.',
    idealSteps: [
      'Posisikan kaki selebar bahu dengan kuda-kuda rendah yang stabil.',
      'Pegang bola di depan dada dengan siku siap mendorong ke depan bawah.',
      'Dorong bola mengarah ke lantai pada 2/3 jarak menuju target.',
      'Pertahankan keseimbangan bahu selama gerak lanjut.',
    ],
    commonMistakes: [
      'Memantulkan bola terlalu dekat dengan kaki sendiri sehingga bola melambung terlalu tinggi.',
      'Memakai satu tangan sehingga pantulan sulit dikontrol.',
      'Lutut kaku lurus tanpa langkah dorongan.',
    ],
  },
  {
    id: 'bk_overhead_pass',
    sport: 'bola_basket',
    title: 'Overhead Pass (Operan Atas)',
    shortTitle: 'Overhead Pass',
    cameraAngle: 'Ramah webcam laptop (cukup pinggang–kepala terlihat!)',
    summary:
      'Pegang bola dengan kedua tangan di atas kepala lalu dorong kuat lurus ke depan melewati hadangan pemain bertahan.',
    idealSteps: [
      'Berdiri seimbang menghadap arah operan dengan kaki dibuka selebar bahu.',
      'Angkat kedua tangan memegang bola kokoh di atas kepala (sedikit di depan dahi).',
      'Jaga siku tetap rapat menghadap depan dan bahu sejajar.',
      'Dorong bola cepat ke depan menggunakan lecutan kedua lengan & pergelangan tangan.',
    ],
    commonMistakes: [
      'Menarik bola terlalu jauh ke belakang leher sehingga lambat dan rawan direbut.',
      'Melempar dengan satu tangan sehingga arah tidak stabil.',
      'Bahu miring berlebihan saat melepas bola.',
    ],
  },
  {
    id: 'bk_dribble',
    sport: 'bola_basket',
    title: 'Dribble (Memantulkan Bola)',
    shortTitle: 'Dribble',
    cameraAngle: 'Menghadap depan laptop/PID (jarak 2–3,2 m)',
    summary:
      'Pantulkan bola ritmis setinggi pinggang dengan bantalan jari lentur, kuda-kuda rendah, tangan bebas melindungi bola, dan pandangan tetap ke depan.',
    idealSteps: [
      'Tekuk kedua lutut dan buka kaki selebar bahu dalam sikap siap atletis.',
      'Pantulkan bola memakai jari-jari tangan kanan di samping depan badan.',
      'Angkat tangan kiri setinggi dada–bahu untuk melindungi ruang bola.',
      'Pertahankan kepala tegak menghadap lapangan depan, bukan menunduk terus.',
    ],
    commonMistakes: [
      'Memukul bola dengan telapak tangan terbuka (slapping).',
      'Berdiri tegak lurus tanpa menekuk lutut.',
      'Memantulkan bola terlalu tinggi di atas bahu sehingga mudah direbut.',
    ],
  },
  {
    id: 'bk_shooting',
    sport: 'bola_basket',
    title: 'Shooting / Jump Shot',
    shortTitle: 'Shooting',
    cameraAngle: 'Menghadap depan laptop/PID (opsi samping sangat jelas)',
    summary:
      'Latih prinsip BEEF (Balance, Eyes, Elbow, Follow-through) agar bola melengkung mulus dan masuk bersih (SWISH!) ke ring basket virtual.',
    idealSteps: [
      'Kaki selebar bahu menghadap ring dengan lutut ditekuk siap menolak.',
      'Sejajarkan siku tangan penembak tepat di bawah bola mengarah lurus ke ring.',
      'Tangan kiri berperan sebagai penyeimbang lembut di samping bola.',
      'Dorong bola ke atas depan membentuk parabola tinggi dan tahan posisi pergelangan tangan.',
    ],
    commonMistakes: [
      'Siku tangan penembak melebar jauh ke samping.',
      'Mendorong bola datar seperti operan dada, bukan melengkung ke atas.',
      'Tangan kiri ikut mendorong terlalu keras sehingga arah bola melenceng.',
    ],
  },
  {
    id: 'bk_layup',
    sport: 'bola_basket',
    title: 'Lay-Up (Tembakan Dekat Ring)',
    shortTitle: 'Lay-Up',
    cameraAngle: 'Menghadap depan laptop/PID (opsi samping tersedia)',
    summary:
      'Angkat lutut dan lengan penembak tinggi ke atas menuju kotak papan pantul untuk memasukkan bola lembut dengan aman di bawah ring.',
    idealSteps: [
      'Siapkan tolakan kaki stabil dan arahkan pandangan ke kotak kecil papan pantul.',
      'Bawa bola naik dengan kedua tangan di depan badan sebelum melepas.',
      'Angkat lengan penembak lurus tinggi ke atas mendekati ring.',
      'Lepaskan bola lembut memakai jari tangan agar memantul halus masuk ring.',
    ],
    commonMistakes: [
      'Melempar bola terlalu keras ke papan pantul.',
      'Melompat terlalu jauh di bawah papan tanpa jarak aman.',
      'Lengan penembak kurang tinggi saat melepas bola.',
    ],
  },
];

export const ATHLETICS_TECHNIQUE_SPECS: TechniqueSpec[] = [
  {
    id: 'at_lari_f1',
    sport: 'atletik',
    title: 'Lari Formula 1 (F1 Kids’ Athletics)',
    shortTitle: 'Lari F1',
    cameraAngle: 'Depan/serong agar lari, lompat rintangan & slalom terlihat',
    summary:
      'Nomor estafet rintangan khas PJOK SD/O2SN yang memadukan guling depan di matras, lompat gawang mini, lari slalom zig-zag, tikungan bendera, dan oper gelang estafet.',
    idealSteps: [
      'Mulai dari zona start setelah menerima gelang estafet dengan cepat.',
      'Lakukan guling depan rapi di atas matras lalu langsung bangkit berlari.',
      'Lompati 3 gawang mini tanpa menjatuhkan palang dan putari bendera tikungan.',
      'Bermanuver zig-zag melewati setiap tiang slalom sebelum mengoper gelang di zona kuning.',
    ],
    commonMistakes: [
      'Melewati/tidak memutari salah satu tiang slalom atau bendera tikungan.',
      'Menjatuhkan gawang mini sehingga dikenakan penalti waktu.',
      'Melepas atau menjatuhkan gelang estafet di luar zona pergantian.',
    ],
  },
  {
    id: 'at_start_jongkok',
    sport: 'atletik',
    title: 'Start Jongkok (Crouch Start)',
    shortTitle: 'Start Jongkok',
    cameraAngle: 'Menyamping atau depan serong agar lutut & bahu terlihat jelas',
    summary:
      'Latih urutan aba-aba resmi Bersedia, Siap, dan Ya! dengan pinggul naik terkontrol sebelum mendorong ledakan dari balok start.',
    idealSteps: [
      'Aba-aba Bersedia: lutut belakang menyentuh lintasan, jari tangan membentuk huruf V di belakang garis.',
      'Aba-aba Siap: angkat pinggul sedikit lebih tinggi dari bahu sambil menahan keseimbangan.',
      'Aba-aba Ya!: tolak kuat kedua kaki ke depan dengan badan condong rendah saat akselerasi awal.',
    ],
    commonMistakes: [
      'Pinggul terlalu tinggi atau tidak terangkat saat aba-aba Siap.',
      'Pandangan langsung mendongak jauh ke atas terlalu cepat.',
      'Bergerak mendahului peluit (curi start).',
    ],
  },
  {
    id: 'at_lari_sprint',
    sport: 'atletik',
    title: 'Lari Sprint 100 m',
    shortTitle: 'Sprint',
    cameraAngle: 'Menghadap depan atau samping jarak 2–3,5 m',
    summary:
      'Pertahankan ayunan lengan 90° kuat sejajar arah lari, angkat lutut aktif, dan jaga bahu tetap rileks tanpa goyang ke samping.',
    idealSteps: [
      'Tekuk siku sekitar 90° dan ayunkan lengan dari pipi hingga belakang pinggul.',
      'Angkat lutut depan tinggi dan mendarat menggunakan ujung kaki.',
      'Condongkan dada ke depan saat mendekati garis finis.',
    ],
    commonMistakes: [
      'Ayunan tangan menyilang di depan dada sehingga menghambat kecepatan.',
      'Bahu tegang terangkat dan badan terlalu condong ke belakang.',
      'Melambat sebelum melewati garis finis.',
    ],
  },
  {
    id: 'at_estafet',
    sport: 'atletik',
    title: 'Lari Estafet 4×100 m',
    shortTitle: 'Estafet',
    cameraAngle: 'Depan/serong agar rentang lengan penerima & pemberi terlihat',
    summary:
      'Koordinasi serah-terima tongkat estafet yang mulus di dalam zona pergantian kuning tanpa menurunkan kecepatan tim.',
    idealSteps: [
      'Penerima mulai berlari lebih awal saat pemberi mencapai tanda cek.',
      'Julurkan lengan penerima lurus ke belakang dengan telapak tangan terbuka siap terima.',
      'Serahkan tongkat mantap di dalam batas zona pergantian.',
    ],
    commonMistakes: [
      'Berhenti diam menunggu tongkat di dalam zona pergantian.',
      'Menoleh terlalu lama ke belakang sehingga lari melambat.',
      'Mengoper tongkat di luar batas zona kuning.',
    ],
  },
  {
    id: 'at_lari_gawang',
    sport: 'atletik',
    title: 'Lari Gawang (Hurdles)',
    shortTitle: 'Lari Gawang',
    cameraAngle: 'Samping atau depan serong jarak 2,5–3,5 m',
    summary:
      'Melintasi rintangan gawang sehalus mungkin dengan kaki depan lurus aktif dan tarikan lengan penyeimbang ke depan.',
    idealSteps: [
      'Tolak satu kaki kuat dengan jarak aman di depan gawang.',
      'Luruskan kaki depan (lead leg) cepat melewati puncak palang gawang.',
      'Condongkan dada ke depan dan segera tarik kaki belakang menyamping.',
    ],
    commonMistakes: [
      'Melompat terlalu tinggi seperti lompat jauh sehingga membuang waktu.',
      'Kaki depan masih tertekuk terlalu rapat sehingga menyentuh palang.',
      'Badan miring kehilangan keseimbangan saat mendarat.',
    ],
  },
  {
    id: 'at_lompat_jauh',
    sport: 'atletik',
    title: 'Lompat Jauh (Long Jump)',
    shortTitle: 'Lompat Jauh',
    cameraAngle: 'Samping agar sudut tolakan & angkat lutut tampak jelas',
    summary:
      'Gabungan awalan cepat terkendali, tolakan eksplosif di papan putih, melayang seimbang, dan mendarat lentur di bak pasir.',
    idealSteps: [
      'Lari awalan cepat menuju papan tolakan tanpa mengurangi langkah terakhir.',
      'Tolak kuat satu kaki ke atas depan dengan lutut bebas diangkat tinggi.',
      'Dorong kedua kaki ke depan sebelum menyentuh pasir dan condongkan badan ke depan.',
    ],
    commonMistakes: [
      'Menginjak batas plastisin merah (tolakan gagal / FOUL).',
      'Jatuh duduk terlalu jauh ke belakang saat mendarat di pasir.',
      'Pandangan terus menunduk melihat papan tolakan.',
    ],
  },
  {
    id: 'at_tolak_peluru',
    sport: 'atletik',
    title: 'Tolak Peluru (Shot Put)',
    shortTitle: 'Tolak Peluru',
    cameraAngle: 'Depan/serong agar posisi tangan di leher & dorongan 40° terbaca',
    summary:
      'Dorong peluru dari bawah rahang dengan dorongan pinggul dan ekstensi penuh lengan pada sudut lepas ideal 38°–42°.',
    idealSteps: [
      'Tempelkan peluru pada pangkal jari di samping leher di bawah rahang.',
      'Putar/luncurkan badan rendah lalu dorong kuat melalui kaki dan pinggul.',
      'Luruskan lengan dorong ke atas depan sekitar 40° sambil tetap di dalam lingkaran.',
    ],
    commonMistakes: [
      'Melempar peluru dari belakang bahu seperti melempar bola kasti.',
      'Keluar dari bagian depan lingkaran setelah menolak (FOUL).',
      'Sudut tolakan terlalu datar sehingga jarak kurang optimal.',
    ],
  },
];

export const BADMINTON_TECHNIQUE_SPECS: TechniqueSpec[] = [
  {
    id: 'bt_servis_pendek',
    sport: 'bulu_tangkis',
    title: 'Servis Pendek Backhand',
    shortTitle: 'Servis Pendek',
    cameraAngle: 'Samping atau depan serong agar tinggi kok & ayunan pendek terlihat',
    summary:
      'Dorong kok tipis melewati net jatuh tepat di belakang garis servis pendek menggunakan pegangan backhand dan ayunan pergelangan lembut.',
    idealSteps: [
      'Pegang raket dengan grip backhand (ibu jari di sisi lebar gagang).',
      'Kaki dominan berada di depan dengan berat badan condong ringan ke depan.',
      'Tahan kok di bawah ketinggian pinggang (≤ 1,15 m) lalu dorong lembut ke depan.',
    ],
    commonMistakes: [
      'Kok dipukul terlalu tinggi melewati batas pinggang (service fault).',
      'Ayunan terlalu keras sehingga kok melambung mudah dismash lawan.',
      'Kaki menginjak garis servis atau melangkah saat servis.',
    ],
  },
  {
    id: 'bt_servis_panjang',
    sport: 'bulu_tangkis',
    title: 'Servis Panjang Forehand',
    shortTitle: 'Servis Panjang',
    cameraAngle: 'Samping agar ayunan bawah ke atas terlihat jelas',
    summary:
      'Ayun raket dari belakang bawah ke depan atas untuk melambungkan kok tinggi jauh menuju garis belakang lapangan lawan.',
    idealSteps: [
      'Gunakan pegangan forehand (jabat tangan) dengan bahu menyamping arah net.',
      'Jatuhkan kok lurus di depan badan lalu pukul di bawah pinggang.',
      'Lanjutkan ayunan raket hingga ke atas bahu kiri (follow-through).',
    ],
    commonMistakes: [
      'Tanggung dan pendek sehingga jatuh di tengah lapangan lawan.',
      'Ayunan terhenti mendadak sehingga tenaga tidak maksimal.',
      'Kok melenceng keluar garis samping atau belakang.',
    ],
  },
  {
    id: 'bt_lob',
    sport: 'bulu_tangkis',
    title: 'Pukulan Lob (Clear)',
    shortTitle: 'Lob / Clear',
    cameraAngle: 'Depan atau serong agar jangkauan atas kepala terbaca',
    summary:
      'Pukul kok tinggi dan dalam ke area belakang lawan untuk mengatur tempo, memulihkan posisi tengah, dan mendorong lawan mundur.',
    idealSteps: [
      'Berdiri menyamping dengan kaki dominan di belakang dan lutut siap menolak.',
      'Tangan kiri menunjuk kok untuk menjaga timing dan keseimbangan.',
      'Pukul kok di titik tertinggi dengan lecutan pergelangan tangan.',
    ],
    commonMistakes: [
      'Menunggu kok jatuh terlalu rendah di belakang badan.',
      'Tidak memutar pinggul dan bahu sehingga pukulan kurang jauh.',
      'Lupa kembali ke posisi siap di tengah lapangan.',
    ],
  },
  {
    id: 'bt_smash',
    sport: 'bulu_tangkis',
    title: 'Smash / Jump Smash',
    shortTitle: 'Smash',
    cameraAngle: 'Depan/serong agar siku pemukul & ekstensi lengan atas terlihat',
    summary:
      'Pukulan menyerang tajam menukik ke lapangan lawan dari titik jangkauan tertinggi di depan atas bahu pemukul.',
    idealSteps: [
      'Kejar posisi di belakang kok dan ambil tolakan ke atas seimbang.',
      'Pukul kok dengan lengan lurus tinggi di depan bahu.',
      'Lecutkan pergelangan tangan cepat ke bawah untuk arah menukik.',
    ],
    commonMistakes: [
      'Memukul kok tepat di atas/belakang kepala sehingga bola malah melambung datar.',
      'Siku masih tertekuk rapat saat perkenaan kok.',
      'Kehilangan keseimbangan saat mendarat sehingga telat siap bola balik.',
    ],
  },
  {
    id: 'bt_dropshot',
    sport: 'bulu_tangkis',
    title: 'Dropshot Halus',
    shortTitle: 'Dropshot',
    cameraAngle: 'Depan atau serong agar gerak tipuan atas kepala terbaca',
    summary:
      'Gunakan ancang-ancang mirip lob/smash namun kurangi tenaga dorongan di saat akhir agar kok jatuh tipis tepat di dekat net lawan.',
    idealSteps: [
      'Tunjukkan sikap persiapan atas kepala serupa lob/smash.',
      'Perlambat laju raket sesaat sebelum menyentuh kok.',
      'Arahkan kok tipis melewati pita atas net ke area depan lawan.',
    ],
    commonMistakes: [
      'Pukulan terlalu kencang sehingga kok jauh dari net.',
      'Kok terlalu rendah menyangkut pita net.',
      'Gerakan berbeda terlalu awal sehingga mudah terbaca lawan.',
    ],
  },
  {
    id: 'bt_footwork',
    sport: 'bulu_tangkis',
    title: 'Footwork & Split-Step',
    shortTitle: 'Footwork',
    cameraAngle: 'Depan agar kuda-kuda rendah & langkah lunge terlihat jelas',
    summary:
      'Melangkah lincah dari tengah lapangan ke sudut depan/samping/belakang dengan lutut lentur dan selalu kembali ke posisi siap.',
    idealSteps: [
      'Lakukan lompatan kecil split-step sesaat sebelum lawan memukul.',
      'Geser langkah lebar (shuffle) dan mendarat tumit dulu saat lunge ke depan.',
      'Segera dorong kaki kembali ke titik tengah lapangan.',
    ],
    commonMistakes: [
      'Kaki lurus kaku tanpa tekukan lutut.',
      'Menyilangkan kaki secara tidak terkendali di dekat net.',
      'Diam terpaku di sudut setelah memukul kok.',
    ],
  },
];

export const SENAM_TECHNIQUE_SPECS: TechniqueSpec[] = [
  {
    id: 'sn_guling_depan',
    sport: 'senam_lantai',
    title: 'Guling Depan (Forward Roll)',
    shortTitle: 'Guling Depan',
    cameraAngle: 'Samping agar dagu di dada & tumpuan tengkuk terlihat jelas',
    summary:
      'Berguling mulus ke depan di atas matras dengan menempelkan dagu ke dada dan menumpu pada tengkuk/bahu atas, lalu berdiri seimbang.',
    idealSteps: [
      'Jongkok menghadap matras, kedua telapak tangan menapak selebar bahu.',
      'Masukkan kepala, tempelkan dagu rapat ke dada.',
      'Tolak kedua kaki lembut, gulingkan tubuh dari tengkuk ke punggung bulat.',
      'Peluk lutut untuk membantu berdiri kembali tanpa goyang.',
    ],
    commonMistakes: [
      'Meletakkan ubun-ubun/puncak kepala di matras (berisiko cedera leher).',
      'Tangan terlalu rapat atau terlalu jauh dari kaki.',
      'Badan terlalu lurus/datar saat mengguling sehingga berhenti di tengah.',
    ],
  },
  {
    id: 'sn_guling_belakang',
    sport: 'senam_lantai',
    title: 'Guling Belakang (Backward Roll)',
    shortTitle: 'Guling Belakang',
    cameraAngle: 'Samping agar ayunan tangan di samping telinga terbaca',
    summary:
      'Berguling ke belakang dari sikap jongkok dengan telapak tangan terbuka siap mendorong di samping telinga hingga mendarat di kedua kaki.',
    idealSteps: [
      'Jongkok membelakangi arah guling dengan dagu menempel di dada.',
      'Siapkan telapak tangan di samping telinga menghadap ke atas.',
      'Gulirkan pinggul dan punggung bulat ke belakang.',
      'Tolak kuat kedua tangan agar kepala aman terangkat dan kaki mendarat rapi.',
    ],
    commonMistakes: [
      'Kepala mendongak ke belakang sehingga leher tertekan.',
      'Tangan tidak berada di samping telinga saat mendorong.',
      'Miring ke samping dan keluar jalur matras.',
    ],
  },
  {
    id: 'sn_sikap_lilin',
    sport: 'senam_lantai',
    title: 'Sikap Lilin (Shoulder Stand)',
    shortTitle: 'Sikap Lilin',
    cameraAngle: 'Samping agar kelurusan pinggul–kaki vertikal terlihat jelas',
    summary:
      'Luruskan kedua kaki rapat vertikal ke atas ditopang oleh bahu atas serta kedua tangan di pinggul selama 3–5 detik stabil.',
    idealSteps: [
      'Tidur terlentang di matras, rapatkan kedua kaki.',
      'Angkat tungkai dan pinggul lurus ke atas.',
      'Topang pinggul kuat menggunakan kedua tangan dengan siku menapak matras.',
      'Tahan garis lurus bahu–pinggul–kaki selama 3–5 detik.',
    ],
    commonMistakes: [
      'Pinggul menekuk jauh sehingga kaki miring ke belakang kepala.',
      'Kaki terbuka lebar tidak rapat.',
      'Tidak menopang pinggul dengan tangan.',
    ],
  },
  {
    id: 'sn_kayang',
    sport: 'senam_lantai',
    title: 'Sikap Kayang (Bridge)',
    shortTitle: 'Kayang',
    cameraAngle: 'Samping agar lengkungan punggung & posisi tangan/kaki jelas',
    summary:
      'Lengkungkan tubuh membentuk jembatan bertumpu pada kedua tangan dan kaki dengan peregangan bertahap dan pengawasan pendamping.',
    idealSteps: [
      'Mulai dari posisi terlentang, tekuk lutut dan telapak kaki rata di matras.',
      'Letakkan telapak tangan di samping telinga mengarah ke bahu.',
      'Dorong pinggul dan dada naik perlahan hingga membentuk lengkungan stabil.',
      'Tahan 3–5 detik lalu turunkan kepala dan bahu perlahan.',
    ],
    commonMistakes: [
      'Memaksakan tanpa pemanasan bahu & punggung.',
      'Menahan napas atau mendorong pinggul terlalu cepat.',
      'Siku terbuka lebar sehingga tumpuan tidak stabil.',
    ],
  },
  {
    id: 'sn_keseimbangan',
    sport: 'senam_lantai',
    title: 'Sikap Pesawat Terbang',
    shortTitle: 'Sikap Pesawat',
    cameraAngle: 'Samping atau depan agar rentangan lengan & satu kaki terlihat',
    summary:
      'Berdiri stabil bertumpu satu kaki sambil mencondongkan badan ke depan sejajar dengan kaki belakang dan merentangkan kedua lengan.',
    idealSteps: [
      'Berdiri tegak pandangan lurus ke depan.',
      'Rentangkan kedua lengan lurus ke samping.',
      'Condongkan badan ke depan bersamaan mengangkat satu kaki lurus ke belakang.',
      'Tahan keseimbangan tenang minimal 5 detik.',
    ],
    commonMistakes: [
      'Lutut tumpuan terlalu goyang atau ditekuk dalam.',
      'Badan miring ke satu sisi dan pandangan menunduk.',
      'Kaki belakang terlalu rendah jatuh sebelum 5 detik.',
    ],
  },
  {
    id: 'sn_meroda',
    sport: 'senam_lantai',
    title: 'Meroda (Cartwheel)',
    shortTitle: 'Meroda',
    cameraAngle: 'Depan agar putaran menyamping tangan–tangan–kaki–kaki terbaca',
    summary:
      'Gerakan memutar tubuh menyamping berurutan bertumpu pada kedua tangan dan kaki dalam satu garis lurus di atas matras.',
    idealSteps: [
      'Berdiri tegak kedua lengan lurus di atas samping telinga.',
      'Langkah menyamping, letakkan tangan satu per satu di garis lurus matras.',
      'Ayunkan kaki melintasi atas kepala hingga lurus vertikal.',
      'Mendarat berurutan kaki demi kaki kembali ke sikap tegak.',
    ],
    commonMistakes: [
      'Meletakkan kedua tangan bersamaan seperti melompat.',
      'Kaki tidak terangkat tinggi lurus saat melintasi atas.',
      'Pendaratan keluar jalur lurus matras.',
    ],
  },
];

export const ALL_TECHNIQUE_SPECS: TechniqueSpec[] = [
  ...TECHNIQUE_SPECS,
  ...SOCCER_TECHNIQUE_SPECS,
  ...BASKETBALL_TECHNIQUE_SPECS,
  ...ATHLETICS_TECHNIQUE_SPECS,
  ...BADMINTON_TECHNIQUE_SPECS,
  ...SENAM_TECHNIQUE_SPECS,
];

export function isSoccerTechnique(id: TechniqueId): boolean {
  return id.startsWith('sb_');
}

export function isBasketballTechnique(id: TechniqueId): boolean {
  return id.startsWith('bk_');
}

export function isAthleticsTechnique(id: TechniqueId): boolean {
  return id.startsWith('at_');
}

export function isBadmintonTechnique(id: TechniqueId): boolean {
  return id.startsWith('bt_');
}

export function isSenamTechnique(id: TechniqueId): boolean {
  return id.startsWith('sn_');
}

export function getTechniquesForSport(sport: string): TechniqueSpec[] {
  if (sport === 'sepak_bola') return SOCCER_TECHNIQUE_SPECS;
  if (sport === 'bola_basket') return BASKETBALL_TECHNIQUE_SPECS;
  if (sport === 'atletik') return ATHLETICS_TECHNIQUE_SPECS;
  if (sport === 'bulu_tangkis') return BADMINTON_TECHNIQUE_SPECS;
  if (sport === 'senam_lantai') return SENAM_TECHNIQUE_SPECS;
  return TECHNIQUE_SPECS;
}

const POSTURE_CHECK_TECHNIQUES: ReadonlySet<TechniqueId> = new Set([
  'passing_bawah',
  'passing_atas',
  'servis_bawah',
  'servis_atas',
  'sb_passing_dalam',
  'sb_kontrol_bola',
  'sb_menendang_punggung',
  'sb_sundulan',
]);

export function isPostureCheckTechnique(id: TechniqueId): boolean {
  return POSTURE_CHECK_TECHNIQUES.has(id);
}

export function getPostureCheckTechniquesForSport(sport: string): TechniqueSpec[] {
  const source = sport === 'sepak_bola' ? SOCCER_TECHNIQUE_SPECS : TECHNIQUE_SPECS;
  return source.filter((t) => POSTURE_CHECK_TECHNIQUES.has(t.id));
}

export function getDefaultTechniqueForSport(sport: string): TechniqueId {
  if (sport === 'sepak_bola') return 'sb_passing_dalam';
  if (sport === 'bola_basket') return 'bk_chest_pass';
  if (sport === 'atletik') return 'at_lari_f1';
  if (sport === 'bulu_tangkis') return 'bt_servis_pendek';
  if (sport === 'senam_lantai') return 'sn_guling_depan';
  return 'passing_bawah';
}

export function getTechniqueSpec(id: TechniqueId): TechniqueSpec {
  return ALL_TECHNIQUE_SPECS.find((t) => t.id === id) ?? TECHNIQUE_SPECS[0];
}

function isVisible(p: PosePoint | undefined, minVis = 0.42): boolean {
  return !!p && (p.visibility === undefined || p.visibility >= minVis);
}

/**
 * Stricter check used for lower-body joints (knees/ankles) so MediaPipe guesses
 * near/below the bottom frame edge never trigger hallucinated knee angles.
 */
function isInFrame(p: PosePoint | undefined, minVis = 0.68): boolean {
  if (!p) return false;
  if (p.visibility !== undefined && p.visibility < minVis) return false;
  return p.x >= 0.02 && p.x <= 0.98 && p.y >= 0.02 && p.y <= 0.935;
}

function pickBestSide(pose: PosePoint[]): 'kiri' | 'kanan' {
  const leftKeys = [
    POSE_IDX.LEFT_SHOULDER,
    POSE_IDX.LEFT_ELBOW,
    POSE_IDX.LEFT_WRIST,
    POSE_IDX.LEFT_HIP,
    POSE_IDX.LEFT_KNEE,
    POSE_IDX.LEFT_ANKLE,
  ];
  const rightKeys = [
    POSE_IDX.RIGHT_SHOULDER,
    POSE_IDX.RIGHT_ELBOW,
    POSE_IDX.RIGHT_WRIST,
    POSE_IDX.RIGHT_HIP,
    POSE_IDX.RIGHT_KNEE,
    POSE_IDX.RIGHT_ANKLE,
  ];
  const leftVis = leftKeys.reduce((s, i) => s + (pose[i]?.visibility ?? 0.5), 0);
  const rightVis = rightKeys.reduce((s, i) => s + (pose[i]?.visibility ?? 0.5), 0);
  // Most students are right-hand dominant: prefer kanan unless kiri is noticeably clearer
  return rightVis >= leftVis - 0.35 ? 'kanan' : 'kiri';
}

function jointAngleWith3DFallback(
  pose: PosePoint[],
  worldPose: PosePoint[] | null | undefined,
  aIdx: number,
  bIdx: number,
  cIdx: number,
  aspectRatio: number,
  prefer3D: boolean,
): number | null {
  if (!isVisible(pose[aIdx]) || !isVisible(pose[bIdx]) || !isVisible(pose[cIdx])) {
    return null;
  }
  if (prefer3D && worldPose && worldPose[aIdx] && worldPose[bIdx] && worldPose[cIdx]) {
    const angle3D = compute3DJointAngle(worldPose[aIdx], worldPose[bIdx], worldPose[cIdx]);
    if (angle3D !== null) return angle3D;
  }
  return computeJointAngle(pose[aIdx], pose[bIdx], pose[cIdx], aspectRatio);
}

function scoreRange(
  value: number | null,
  idealMin: number,
  idealMax: number,
  nearMin: number,
  nearMax: number,
  lowMsg: string,
  highMsg: string,
  okMsg: string,
): { status: MetricStatus; score: number; feedback: string } {
  if (value === null) {
    return { status: 'tidak_terlihat', score: 0, feedback: 'Pastikan sendi terlihat kamera' };
  }
  if (value >= idealMin && value <= idealMax) {
    const mid = (idealMin + idealMax) / 2;
    const half = Math.max(1, (idealMax - idealMin) / 2);
    const closeness = 1 - Math.abs(value - mid) / half;
    return { status: 'ideal', score: Math.round(90 + closeness * 10), feedback: okMsg };
  }
  if (value >= nearMin && value < idealMin) {
    const ratio = (value - nearMin) / Math.max(1, idealMin - nearMin);
    return { status: 'hampir', score: Math.round(62 + ratio * 25), feedback: lowMsg };
  }
  if (value > idealMax && value <= nearMax) {
    const ratio = (nearMax - value) / Math.max(1, nearMax - idealMax);
    return { status: 'hampir', score: Math.round(62 + ratio * 25), feedback: highMsg };
  }
  if (value < nearMin) {
    const diff = nearMin - value;
    return { status: 'koreksi', score: Math.max(15, Math.round(55 - diff * 1.1)), feedback: lowMsg };
  }
  const diff = value - nearMax;
  return { status: 'koreksi', score: Math.max(15, Math.round(55 - diff * 1.1)), feedback: highMsg };
}

function overallStatusFromScore(score: number, allMissing: boolean): MetricStatus {
  if (allMissing) return 'tidak_terlihat';
  if (score >= 85) return 'ideal';
  if (score >= 62) return 'hampir';
  return 'koreksi';
}

export function evaluateTechnique(
  techniqueId: TechniqueId,
  pose: PosePoint[],
  aspectRatio: number,
  viewAngle: ViewAngle = 'depan',
  worldPose?: PosePoint[] | null,
  referencePose?: ReferencePoseRecord | null,
): TechniqueEvaluation {
  const isFront = viewAngle === 'depan';
  const side = pickBestSide(pose);
  const sIdx = side === 'kiri' ? POSE_IDX.LEFT_SHOULDER : POSE_IDX.RIGHT_SHOULDER;
  const eIdx = side === 'kiri' ? POSE_IDX.LEFT_ELBOW : POSE_IDX.RIGHT_ELBOW;
  const wIdx = side === 'kiri' ? POSE_IDX.LEFT_WRIST : POSE_IDX.RIGHT_WRIST;
  const hIdx = side === 'kiri' ? POSE_IDX.LEFT_HIP : POSE_IDX.RIGHT_HIP;
  const kIdx = side === 'kiri' ? POSE_IDX.LEFT_KNEE : POSE_IDX.RIGHT_KNEE;
  const aIdx = side === 'kiri' ? POSE_IDX.LEFT_ANKLE : POSE_IDX.RIGHT_ANKLE;

  const shL = pose[POSE_IDX.LEFT_SHOULDER];
  const shR = pose[POSE_IDX.RIGHT_SHOULDER];
  const wrL = pose[POSE_IDX.LEFT_WRIST];
  const wrR = pose[POSE_IDX.RIGHT_WRIST];
  const hipL = pose[POSE_IDX.LEFT_HIP];
  const hipR = pose[POSE_IDX.RIGHT_HIP];
  const ankL = pose[POSE_IDX.LEFT_ANKLE];
  const ankR = pose[POSE_IDX.RIGHT_ANKLE];
  const shoulder = pose[sIdx];
  const hip = pose[hIdx];
  const wrist = pose[wIdx];

  const metrics: MetricResult[] = [];

  if (techniqueId.startsWith('bt_')) {
    // 1. Keseimbangan bahu
    let shTilt: number | null = null;
    if (isVisible(shL) && isVisible(shR)) {
      const dy = Math.abs(shL.y - shR.y);
      const dx = Math.max(0.05, Math.abs(shL.x - shR.x) * aspectRatio);
      shTilt = Math.round((Math.atan2(dy, dx) * 180) / Math.PI);
    }
    const maxTilt = techniqueId === 'bt_smash' || techniqueId === 'bt_lob' ? 18 : 13;
    metrics.push({
      id: 'shoulder_level',
      label: 'Keseimbangan bahu',
      value: shTilt,
      unit: '°',
      targetText: `≤ ${maxTilt}°`,
      ...scoreRange(
        shTilt,
        0,
        maxTilt,
        0,
        maxTilt + 12,
        'Jaga kestabilan kedua bahu',
        'Kurangi kemiringan bahu berlebihan',
        'Bahu stabil & siap memukul!',
      ),
    });

    // 2. Sudut siku raket
    const elbowAngle = jointAngleWith3DFallback(
      pose,
      worldPose,
      POSE_IDX.RIGHT_SHOULDER,
      POSE_IDX.RIGHT_ELBOW,
      POSE_IDX.RIGHT_WRIST,
      aspectRatio,
      isFront,
    );
    const isOverhead = techniqueId === 'bt_smash' || techniqueId === 'bt_lob' || techniqueId === 'bt_dropshot';
    const isServe = techniqueId === 'bt_servis_pendek' || techniqueId === 'bt_servis_panjang';
    metrics.push({
      id: 'elbow',
      label: isOverhead ? 'Siku lengan raket' : isServe ? 'Ayunan servis' : 'Kesiapan lengan',
      value: elbowAngle !== null ? Math.round(elbowAngle) : null,
      unit: '°',
      targetText: isOverhead ? '105°–178°' : isServe ? '88°–160°' : '78°–150°',
      ...scoreRange(
        elbowAngle,
        isOverhead ? 105 : isServe ? 88 : 78,
        isOverhead ? 178 : isServe ? 160 : 150,
        isOverhead ? 78 : 60,
        180,
        isOverhead ? 'Angkat dan buka siku pemukul lebih tinggi' : 'Buka siku sedikit agar ayunan halus',
        'Kendalikan ayunan lengan raket',
        'Sudut lengan bulu tangkis ideal!',
      ),
      angleTriplet: [POSE_IDX.RIGHT_SHOULDER, POSE_IDX.RIGHT_ELBOW, POSE_IDX.RIGHT_WRIST],
    });

    // 3. Tekukan lutut footwork / siap
    const kneeAngle = isInFrame(pose[hIdx], 0.45) && isInFrame(pose[kIdx], 0.45) && isInFrame(pose[aIdx], 0.42)
      ? jointAngleWith3DFallback(pose, worldPose, hIdx, kIdx, aIdx, aspectRatio, isFront)
      : null;
    metrics.push({
      id: 'knee',
      label: techniqueId === 'bt_footwork' ? 'Tekukan lunge/siap' : 'Kuda-kuda lutut',
      value: kneeAngle !== null ? Math.round(kneeAngle) : null,
      unit: '°',
      targetText: '105°–162°',
      ...scoreRange(
        kneeAngle,
        105,
        162,
        82,
        178,
        'Jangan terlalu jongkok dalam',
        'Tekuk kedua lutut agar gerak lebih lincah',
        'Kuda-kuda lutut siap bergerak!',
      ),
      angleTriplet: [hIdx, kIdx, aIdx],
    });
  } else if (techniqueId.startsWith('sn_')) {
    // 1. Keseimbangan / simetri bahu
    let shTilt: number | null = null;
    if (isVisible(shL) && isVisible(shR)) {
      const dy = Math.abs(shL.y - shR.y);
      const dx = Math.max(0.05, Math.abs(shL.x - shR.x) * aspectRatio);
      shTilt = Math.round((Math.atan2(dy, dx) * 180) / Math.PI);
    }
    const maxTilt = techniqueId === 'sn_meroda' ? 88 : techniqueId === 'sn_keseimbangan' ? 14 : 16;
    metrics.push({
      id: 'shoulder_level',
      label: techniqueId === 'sn_keseimbangan' ? 'Keseimbangan bahu' : 'Simetri bahu',
      value: shTilt,
      unit: '°',
      targetText: techniqueId === 'sn_meroda' ? 'Bebas putar' : `≤ ${maxTilt}°`,
      ...scoreRange(
        shTilt,
        0,
        maxTilt,
        0,
        maxTilt + 14,
        'Sejajarkan bahu agar gerak rapi',
        'Kurangi miring ke satu sisi',
        'Keseimbangan bahu terkendali!',
      ),
    });

    // 2. Sudut siku / rentang lengan
    const elbowAngle = jointAngleWith3DFallback(
      pose,
      worldPose,
      sIdx,
      eIdx,
      wIdx,
      aspectRatio,
      isFront,
    );
    const isStraightArm = techniqueId === 'sn_keseimbangan' || techniqueId === 'sn_meroda' || techniqueId === 'sn_kayang';
    metrics.push({
      id: 'elbow',
      label: isStraightArm ? 'Kelurusan lengan' : 'Posisi lengan',
      value: elbowAngle !== null ? Math.round(elbowAngle) : null,
      unit: '°',
      targetText: isStraightArm ? '138°–180°' : '70°–168°',
      ...scoreRange(
        elbowAngle,
        isStraightArm ? 138 : 70,
        isStraightArm ? 180 : 168,
        isStraightArm ? 105 : 48,
        180,
        isStraightArm ? 'Luruskan kedua lengan lebih mantap' : 'Siapkan tangan rapat selebar bahu',
        'Pertahankan kendali lengan',
        'Posisi lengan senam sangat rapi!',
      ),
      angleTriplet: [sIdx, eIdx, wIdx],
    });

    // 3. Sudut lutut / kelurusan kaki
    const kneeAngle = isInFrame(pose[hIdx], 0.45) && isInFrame(pose[kIdx], 0.45) && isInFrame(pose[aIdx], 0.42)
      ? jointAngleWith3DFallback(pose, worldPose, hIdx, kIdx, aIdx, aspectRatio, isFront)
      : null;
    const isStraightLeg = techniqueId === 'sn_sikap_lilin' || techniqueId === 'sn_keseimbangan' || techniqueId === 'sn_meroda';
    metrics.push({
      id: 'knee',
      label: isStraightLeg ? 'Kelurusan tungkai' : 'Tekukan lutut',
      value: kneeAngle !== null ? Math.round(kneeAngle) : null,
      unit: '°',
      targetText: isStraightLeg ? '145°–180°' : '75°–145°',
      ...scoreRange(
        kneeAngle,
        isStraightLeg ? 145 : 75,
        isStraightLeg ? 180 : 145,
        isStraightLeg ? 118 : 50,
        180,
        isStraightLeg ? 'Luruskan kaki lebih rapat' : 'Tekuk lutut cukup untuk mulai guling/kayang',
        'Jaga kerapian bentuk tungkai',
        'Bentuk tungkai senam ideal!',
      ),
      angleTriplet: [hIdx, kIdx, aIdx],
    });
  } else if (techniqueId.startsWith('at_')) {
    // 1. Keseimbangan bahu (penting untuk seluruh nomor atletik)
    let shTilt: number | null = null;
    if (isVisible(shL) && isVisible(shR)) {
      const dy = Math.abs(shL.y - shR.y);
      const dx = Math.max(0.05, Math.abs(shL.x - shR.x) * aspectRatio);
      shTilt = Math.round((Math.atan2(dy, dx) * 180) / Math.PI);
    }
    const maxTilt = techniqueId === 'at_tolak_peluru' ? 22 : 14;
    metrics.push({
      id: 'shoulder_level',
      label: 'Keseimbangan bahu',
      value: shTilt,
      unit: '°',
      targetText: `≤ ${maxTilt}°`,
      ...scoreRange(
        shTilt,
        0,
        maxTilt,
        0,
        maxTilt + 12,
        'Jaga kestabilan kedua bahu',
        'Ratakan bahu agar laju tetap lurus',
        'Bahu stabil & seimbang!',
      ),
    });

    // 2. Sudut siku aktif (ayunan sprint 90° / dorongan peluru / tolakan)
    const elbowAngle = jointAngleWith3DFallback(
      pose,
      worldPose,
      sIdx,
      eIdx,
      wIdx,
      aspectRatio,
      isFront,
    );
    const isShotPut = techniqueId === 'at_tolak_peluru';
    const isStart = techniqueId === 'at_start_jongkok';
    metrics.push({
      id: 'elbow',
      label: isShotPut ? 'Sudut dorong siku' : isStart ? 'Penyangga lengan' : 'Ayunan siku',
      value: elbowAngle !== null ? Math.round(elbowAngle) : null,
      unit: '°',
      targetText: isShotPut ? '115°–178°' : isStart ? '140°–180°' : '70°–135°',
      ...scoreRange(
        elbowAngle,
        isShotPut ? 115 : isStart ? 140 : 70,
        isShotPut ? 178 : isStart ? 180 : 135,
        isShotPut ? 85 : isStart ? 115 : 48,
        180,
        isShotPut ? 'Buka siku untuk mendorong peluru penuh' : 'Tekuk siku mendekati sudut 90°',
        isShotPut ? 'Luruskan lengan dorong saat lepas' : 'Ayun siku lebih rapat sejajar badan',
        'Sudut lengan atletik sangat baik!',
      ),
      angleTriplet: [sIdx, eIdx, wIdx],
    });

    // 3. Sudut lutut bila tungkai terlihat
    const kneeAngle = isInFrame(pose[hIdx], 0.45) && isInFrame(pose[kIdx], 0.45) && isInFrame(pose[aIdx], 0.42)
      ? jointAngleWith3DFallback(pose, worldPose, hIdx, kIdx, aIdx, aspectRatio, isFront)
      : null;
    metrics.push({
      id: 'knee',
      label: techniqueId === 'at_lompat_jauh' ? 'Tekukan tolakan' : 'Tekukan lutut',
      value: kneeAngle !== null ? Math.round(kneeAngle) : null,
      unit: '°',
      targetText: isStart ? '80°–135°' : '115°–168°',
      ...scoreRange(
        kneeAngle,
        isStart ? 80 : 115,
        isStart ? 135 : 168,
        isStart ? 62 : 90,
        180,
        'Jaga kelenturan sudut lutut',
        'Tekuk lutut sedikit lebih aktif',
        'Sudut lutut siap mendorong kuat!',
      ),
      angleTriplet: [hIdx, kIdx, aIdx],
    });
  } else if (
    techniqueId === 'bk_chest_pass' ||
    techniqueId === 'bk_bounce_pass' ||
    techniqueId === 'bk_overhead_pass' ||
    techniqueId === 'bk_dribble' ||
    techniqueId === 'bk_shooting' ||
    techniqueId === 'bk_layup'
  ) {
    // 1. Keseimbangan bahu (semua teknik basket)
    let shTilt: number | null = null;
    if (isVisible(shL) && isVisible(shR)) {
      const dy = Math.abs(shL.y - shR.y);
      const dx = Math.max(0.05, Math.abs(shL.x - shR.x) * aspectRatio);
      shTilt = Math.round((Math.atan2(dy, dx) * 180) / Math.PI);
    }
    const maxTilt = techniqueId === 'bk_shooting' || techniqueId === 'bk_layup' ? 14 : 11;
    metrics.push({
      id: 'shoulder_level',
      label: 'Keseimbangan bahu',
      value: shTilt,
      unit: '°',
      targetText: `≤ ${maxTilt}°`,
      ...scoreRange(
        shTilt,
        0,
        maxTilt,
        0,
        maxTilt + 10,
        'Ratakan kedua bahu agar seimbang',
        'Ratakan kedua bahu agar seimbang',
        'Bahu sejajar seimbang!',
      ),
    });

    if (techniqueId === 'bk_chest_pass' || techniqueId === 'bk_bounce_pass') {
      const isBounce = techniqueId === 'bk_bounce_pass';
      let handHeightVal: number | null = null;
      let handHeightEval: { status: MetricStatus; score: number; feedback: string } = {
        status: 'tidak_terlihat',
        score: 0,
        feedback: 'Tampilkan kedua tangan di depan dada',
      };
      if (isVisible(shL) && isVisible(shR) && isVisible(hipL) && isVisible(hipR) && isVisible(wrL) && isVisible(wrR)) {
        const shY = (shL.y + shR.y) / 2;
        const hipY = (hipL.y + hipR.y) / 2;
        const wrY = (wrL.y + wrR.y) / 2;
        const span = Math.max(0.08, hipY - shY);
        handHeightVal = Math.round(((wrY - shY) / span) * 100);
        handHeightEval = isBounce
          ? scoreRange(
              handHeightVal,
              25,
              115,
              5,
              140,
              'Turunkan sedikit tangan setinggi dada–pinggang',
              'Angkat sedikit posisi bola dari lutut',
              'Tinggi tangan pas untuk bounce pass!',
            )
          : scoreRange(
              handHeightVal,
              12,
              85,
              -10,
              115,
              'Turunkan tangan agar sejajar dada',
              'Angkat kedua tangan ke depan dada',
              'Tinggi tangan pas di depan dada!',
            );
      }
      metrics.push({
        id: 'hand_height',
        label: 'Tinggi bola (dada)',
        value: handHeightVal,
        unit: '%',
        targetText: isBounce ? '25%–115%' : '12%–85%',
        ...handHeightEval,
      });

      const elbowAngle = jointAngleWith3DFallback(
        pose,
        worldPose,
        sIdx,
        eIdx,
        wIdx,
        aspectRatio,
        isFront,
      );
      metrics.push({
        id: 'elbow',
        label: 'Sudut dorong siku',
        value: elbowAngle !== null ? Math.round(elbowAngle) : null,
        unit: '°',
        targetText: '65°–172°',
        ...scoreRange(
          elbowAngle,
          65,
          172,
          45,
          180,
          'Buka siku sedikit sebelum mendorong',
          'Dorong siku lurus saat operan',
          'Posisi siku ideal!',
        ),
        angleTriplet: [sIdx, eIdx, wIdx],
      });
    } else if (techniqueId === 'bk_overhead_pass') {
      const nose = pose[POSE_IDX.NOSE];
      let overheadVal: number | null = null;
      let overheadEval: { status: MetricStatus; score: number; feedback: string } = {
        status: 'tidak_terlihat',
        score: 0,
        feedback: 'Angkat kedua tangan di atas kepala',
      };
      if (isVisible(wrL) && isVisible(wrR) && isVisible(shL) && isVisible(shR) && isVisible(nose)) {
        const shY = (shL.y + shR.y) / 2;
        const wrY = (wrL.y + wrR.y) / 2;
        const headSpan = Math.max(0.06, shY - nose.y);
        overheadVal = Math.round(((shY - wrY) / headSpan) * 100);
        overheadEval = scoreRange(
          overheadVal,
          95,
          240,
          55,
          280,
          'Angkat bola lebih tinggi di atas kepala',
          'Tahan tangan di atas dahi/kepala',
          'Posisi overhead pass mantap!',
        );
      }
      metrics.push({
        id: 'overhead_height',
        label: 'Tinggi tangan atas',
        value: overheadVal,
        unit: '%',
        targetText: '≥ 95%',
        ...overheadEval,
      });

      const elbowAngle = jointAngleWith3DFallback(
        pose,
        worldPose,
        sIdx,
        eIdx,
        wIdx,
        aspectRatio,
        isFront,
      );
      metrics.push({
        id: 'elbow',
        label: 'Sudut siku',
        value: elbowAngle !== null ? Math.round(elbowAngle) : null,
        unit: '°',
        targetText: '85°–175°',
        ...scoreRange(
          elbowAngle,
          85,
          175,
          60,
          180,
          'Buka siku sedikit di atas kepala',
          'Luruskan siku saat melepas bola',
          'Sudut siku overhead bagus!',
        ),
        angleTriplet: [sIdx, eIdx, wIdx],
      });
    } else if (techniqueId === 'bk_dribble') {
      const legsClearlyInFrame =
        isInFrame(pose[hIdx], 0.48) &&
        isInFrame(pose[kIdx], 0.52) &&
        isInFrame(pose[aIdx], 0.48);
      const kneeAngle = legsClearlyInFrame
        ? jointAngleWith3DFallback(pose, worldPose, hIdx, kIdx, aIdx, aspectRatio, isFront)
        : null;
      metrics.push({
        id: 'knee',
        label: 'Tekukan lutut',
        value: kneeAngle !== null ? Math.round(kneeAngle) : null,
        unit: '°',
        targetText: '108°–158°',
        ...scoreRange(
          kneeAngle,
          108,
          158,
          90,
          174,
          'Jangan terlalu jongkok',
          'Tekuk lutut lebih rendah untuk sikap dribble',
          'Kuda-kuda dribble mantap!',
        ),
        angleTriplet: [hIdx, kIdx, aIdx],
      });

      let dribbleHandVal: number | null = null;
      let dribbleHandEval: { status: MetricStatus; score: number; feedback: string } = {
        status: 'tidak_terlihat',
        score: 0,
        feedback: 'Tampilkan tangan dribble di samping pinggang',
      };
      if (isVisible(shR) && isVisible(hipR) && isVisible(wrR)) {
        const span = Math.max(0.08, hipR.y - shR.y);
        dribbleHandVal = Math.round(((wrR.y - shR.y) / span) * 100);
        dribbleHandEval = scoreRange(
          dribbleHandVal,
          45,
          145,
          20,
          170,
          'Pantulkan bola lebih rendah setinggi pinggang',
          'Angkat sedikit tangan kanan setinggi pinggang',
          'Tinggi pantulan dribble ideal!',
        );
      }
      metrics.push({
        id: 'dribble_height',
        label: 'Tinggi pantul tangan',
        value: dribbleHandVal,
        unit: '%',
        targetText: '45%–145%',
        ...dribbleHandEval,
      });
    } else {
      // bk_shooting & bk_layup
      const isLayup = techniqueId === 'bk_layup';
      const nose = pose[POSE_IDX.NOSE];
      let liftVal: number | null = null;
      let liftEval: { status: MetricStatus; score: number; feedback: string } = {
        status: 'tidak_terlihat',
        score: 0,
        feedback: 'Angkat tangan kanan ke atas bahu/kepala',
      };
      if (isVisible(wrR) && isVisible(shR) && isVisible(nose)) {
        const headSpan = Math.max(0.06, shR.y - nose.y);
        liftVal = Math.round(((shR.y - wrR.y) / headSpan) * 100);
        liftEval = isLayup
          ? scoreRange(
              liftVal,
              100,
              280,
              55,
              320,
              'Angkat lengan penembak lebih tinggi menuju ring!',
              'Jangkau tinggi lembut ke papan pantul',
              'Jangkauan lay-up sangat baik!',
            )
          : scoreRange(
              liftVal,
              70,
              255,
              35,
              300,
              'Angkat tangan tembak lebih tinggi di atas bahu',
              'Tinggi tangan tembak sudah bagus',
              'Titik rilis tembakan ideal!',
            );
      }
      metrics.push({
        id: 'release_height',
        label: isLayup ? 'Tinggi angkat lay-up' : 'Tinggi rilis tembak',
        value: liftVal,
        unit: '%',
        targetText: isLayup ? '≥ 100%' : '≥ 70%',
        ...liftEval,
      });

      const shootElbow = jointAngleWith3DFallback(
        pose,
        worldPose,
        POSE_IDX.RIGHT_SHOULDER,
        POSE_IDX.RIGHT_ELBOW,
        POSE_IDX.RIGHT_WRIST,
        aspectRatio,
        isFront,
      );
      metrics.push({
        id: 'elbow',
        label: 'Siku penembak',
        value: shootElbow !== null ? Math.round(shootElbow) : null,
        unit: '°',
        targetText: isLayup ? '125°–180°' : '78°–175°',
        ...scoreRange(
          shootElbow,
          isLayup ? 125 : 78,
          isLayup ? 180 : 175,
          isLayup ? 95 : 58,
          180,
          'Buka siku penembak ke arah ring',
          'Luruskan siku saat melepas bola',
          isLayup ? 'Ekstensi lay-up mulus!' : 'Posisi siku BEEF pas!',
        ),
        angleTriplet: [POSE_IDX.RIGHT_SHOULDER, POSE_IDX.RIGHT_ELBOW, POSE_IDX.RIGHT_WRIST],
      });
    }
  } else if (techniqueId === 'sb_passing_dalam' || techniqueId === 'sb_kontrol_bola' || techniqueId === 'sb_menendang_punggung') {
    const isShoot = techniqueId === 'sb_menendang_punggung';
    const isControl = techniqueId === 'sb_kontrol_bola';

    // 1. Tekukan lutut kaki tumpuan / kuda-kuda
    const legsClearlyInFrame =
      isInFrame(pose[hIdx], 0.5) &&
      isInFrame(pose[kIdx], 0.55) &&
      isInFrame(pose[aIdx], 0.52);

    const kneeAngle = legsClearlyInFrame
      ? jointAngleWith3DFallback(pose, worldPose, hIdx, kIdx, aIdx, aspectRatio, isFront)
      : null;

    const supportKneeEval = isControl
      ? scoreRange(
          kneeAngle,
          112,
          155,
          95,
          172,
          'Angkat lutut sedikit',
          'Tekuk kedua lutut agar empuk meredam bola',
          'Kuda-kuda lutut lentur ideal',
        )
      : isShoot
        ? scoreRange(
            kneeAngle,
            118,
            165,
            100,
            178,
            'Jangan terlalu jongkok saat menendang',
            'Tekuk lutut tumpuan sedikit agar kuat',
            'Lutut tumpuan mantap',
          )
        : scoreRange(
            kneeAngle,
            115,
            162,
            96,
            176,
            'Sedikit tegakkan lutut tumpuan',
            'Tekuk lutut tumpuan agar stabil',
            'Lutut tumpuan seimbang',
          );

    metrics.push({
      id: 'knee',
      label: isControl ? 'Tekukan lutut' : 'Lutut tumpuan',
      value: kneeAngle !== null ? Math.round(kneeAngle) : null,
      unit: '°',
      targetText: isControl ? '112°–155°' : isShoot ? '118°–165°' : '115°–162°',
      ...supportKneeEval,
      angleTriplet: [hIdx, kIdx, aIdx],
    });

    // 2. Kaki penendang (sisi kanan/lawan) bila terlihat
    const kickHipIdx = side === 'kanan' ? POSE_IDX.LEFT_HIP : POSE_IDX.RIGHT_HIP;
    const kickKneeIdx = side === 'kanan' ? POSE_IDX.LEFT_KNEE : POSE_IDX.RIGHT_KNEE;
    const kickAnkIdx = side === 'kanan' ? POSE_IDX.LEFT_ANKLE : POSE_IDX.RIGHT_ANKLE;
    const kickClearlyInFrame =
      isInFrame(pose[kickHipIdx], 0.48) &&
      isInFrame(pose[kickKneeIdx], 0.5) &&
      isInFrame(pose[kickAnkIdx], 0.45);
    const kickAngle = kickClearlyInFrame
      ? jointAngleWith3DFallback(pose, worldPose, kickHipIdx, kickKneeIdx, kickAnkIdx, aspectRatio, isFront)
      : null;

    if (kickClearlyInFrame && kickAngle !== null) {
      const kickEval = scoreRange(
        kickAngle,
        isShoot ? 115 : 132,
        180,
        92,
        185,
        'Siapkan ayunan kaki lebih terbuka',
        'Ayun kaki dengan lancar',
        isShoot ? 'Tungkai siap menendang kuat' : 'Kaki siap kontak bola',
      );
      metrics.push({
        id: 'kick_leg',
        label: isControl ? 'Lutut peredam' : 'Ayunan kaki',
        value: Math.round(kickAngle),
        unit: '°',
        targetText: isShoot ? '115°–180°' : '132°–180°',
        ...kickEval,
        angleTriplet: [kickHipIdx, kickKneeIdx, kickAnkIdx],
      });
    } else {
      // Friendly hint metric when feet are cropped close to webcam
      metrics.push({
        id: 'kick_leg',
        label: 'Visibilitas kaki',
        value: null,
        unit: '',
        targetText: '2,2–3,5 m',
        status: 'tidak_terlihat',
        score: 0,
        feedback: 'Mundur 2,2–3,5 m agar kaki terlihat utuh',
      });
    }

    // 3. Lebar bukaan kaki (stabilitas kuda-kuda)
    let stanceVal: number | null = null;
    let stanceEval: { status: MetricStatus; score: number; feedback: string } = {
      status: 'tidak_terlihat',
      score: 0,
      feedback: 'Tampilkan kedua mata kaki ke kamera',
    };
    if (isInFrame(ankL, 0.45) && isInFrame(ankR, 0.45) && isVisible(shL) && isVisible(shR)) {
      const shW = Math.max(0.06, Math.abs(shR.x - shL.x) * aspectRatio);
      const ankW = Math.abs(ankR.x - ankL.x) * aspectRatio;
      stanceVal = Math.round((ankW / shW) * 100);
      stanceEval = scoreRange(
        stanceVal,
        62,
        165,
        38,
        205,
        'Buka kaki selebar bahu agar stabil',
        'Rapatkan sedikit jarak kedua kaki',
        'Kuda-kuda kaki mantap',
      );
    }
    metrics.push({
      id: 'stance',
      label: 'Lebar kaki',
      value: stanceVal,
      unit: '%',
      targetText: '62%–165%',
      ...stanceEval,
    });

    // 4. Keseimbangan bahu (selalu terbaca meski jarak dekat!)
    let tiltVal: number | null = null;
    let tiltEval: { status: MetricStatus; score: number; feedback: string } = {
      status: 'tidak_terlihat',
      score: 0,
      feedback: 'Tampilkan kedua bahu ke kamera',
    };
    if (isVisible(shL) && isVisible(shR)) {
      const dx = Math.abs(shR.x - shL.x) * aspectRatio;
      const dy = Math.abs(shR.y - shL.y);
      tiltVal = Math.round((Math.atan2(dy, Math.max(0.01, dx)) * 180) / Math.PI);
      tiltEval = scoreRange(
        tiltVal,
        0,
        isShoot ? 16 : 12,
        0,
        26,
        'Jaga keseimbangan kedua bahu',
        'Kurangi kemiringan badan berlebihan',
        'Keseimbangan bahu ideal',
      );
    }
    metrics.push({
      id: 'shoulder_level',
      label: 'Kesejajaran bahu',
      value: tiltVal,
      unit: '°',
      targetText: isShoot ? '0°–16°' : '0°–12°',
      ...tiltEval,
    });
  } else if (techniqueId === 'sb_sundulan') {
    const nose = pose[POSE_IDX.NOSE];

    // 1. Kesejajaran bahu (utama untuk sundulan lurus)
    let tiltVal: number | null = null;
    let tiltEval: { status: MetricStatus; score: number; feedback: string } = {
      status: 'tidak_terlihat',
      score: 0,
      feedback: 'Tampilkan kedua bahu ke kamera',
    };
    if (isVisible(shL) && isVisible(shR)) {
      const dx = Math.abs(shR.x - shL.x) * aspectRatio;
      const dy = Math.abs(shR.y - shL.y);
      tiltVal = Math.round((Math.atan2(dy, Math.max(0.01, dx)) * 180) / Math.PI);
      tiltEval = scoreRange(
        tiltVal,
        0,
        11,
        0,
        20,
        'Sejajarkan kedua bahu saat menyundul',
        'Jangan memiringkan bahu',
        'Bahu sejajar lurus ideal',
      );
    }
    metrics.push({
      id: 'shoulder_level',
      label: 'Kesejajaran bahu',
      value: tiltVal,
      unit: '°',
      targetText: '0°–11°',
      ...tiltEval,
    });

    // 2. Posisi kepala / leher tegak terhadap titik tengah bahu
    let headCenterVal: number | null = null;
    let headEval: { status: MetricStatus; score: number; feedback: string } = {
      status: 'tidak_terlihat',
      score: 0,
      feedback: 'Hadapkan wajah ke arah datang bola',
    };
    if (isVisible(nose, 0.4) && isVisible(shL) && isVisible(shR)) {
      const midShX = (shL.x + shR.x) / 2;
      const shW = Math.max(0.06, Math.abs(shR.x - shL.x));
      headCenterVal = Math.round((Math.abs(nose.x - midShX) / shW) * 100);
      headEval = scoreRange(
        headCenterVal,
        0,
        24,
        0,
        42,
        'Posisikan dahi lurus di tengah bahu',
        'Luruskan kepala menghadap bola',
        'Posisi dahi tepat di tengah',
      );
    }
    metrics.push({
      id: 'head_align',
      label: 'Posisi dahi',
      value: headCenterVal,
      unit: '%',
      targetText: '≤ 24%',
      ...headEval,
    });

    // 3. Bukaan lengan penyeimbang (tidak terlalu rapat/tinggi menutup wajah)
    let armSpanVal: number | null = null;
    let armSpanEval: { status: MetricStatus; score: number; feedback: string } = {
      status: 'tidak_terlihat',
      score: 0,
      feedback: 'Tampilkan kedua lengan penyeimbang',
    };
    if (isVisible(wrL, 0.3) && isVisible(wrR, 0.3) && isVisible(shL) && isVisible(shR)) {
      const shW = Math.max(0.06, Math.abs(shR.x - shL.x) * aspectRatio);
      const wrW = Math.abs(wrR.x - wrL.x) * aspectRatio;
      armSpanVal = Math.round((wrW / shW) * 100);
      armSpanEval = scoreRange(
        armSpanVal,
        105,
        215,
        75,
        255,
        'Buka sedikit lengan di samping untuk keseimbangan',
        'Turunkan sedikit rentangan tangan',
        'Lengan penyeimbang ideal',
      );
    }
    metrics.push({
      id: 'arm_balance',
      label: 'Keseimbangan tangan',
      value: armSpanVal,
      unit: '%',
      targetText: '105%–215%',
      ...armSpanEval,
    });

    // 4. Tekukan badan/torso bila pinggul terlihat
    if (isVisible(shoulder) && isVisible(hip)) {
      const dx = Math.abs(shoulder.x - hip.x) * aspectRatio;
      const dy = Math.max(0.05, Math.abs(hip.y - shoulder.y));
      const leanDeg = Math.round((Math.atan2(dx, dy) * 180) / Math.PI);
      const leanEval = scoreRange(
        leanDeg,
        0,
        18,
        0,
        28,
        'Jaga badan tetap tegak stabil',
        'Jangan terlalu membungkuk ke samping',
        'Postur torso kuat & siap sundul',
      );
      metrics.push({
        id: 'torso_upright',
        label: 'Ketegakan badan',
        value: leanDeg,
        unit: '°',
        targetText: '0°–18°',
        ...leanEval,
      });
    }
  } else if (techniqueId === 'sb_lemparan_dalam') {
    const nose = pose[POSE_IDX.NOSE];

    // 1. Posisi kedua tangan di atas/setinggi kepala
    let handHeightVal: number | null = null;
    let handHeightEval: { status: MetricStatus; score: number; feedback: string } = {
      status: 'tidak_terlihat',
      score: 0,
      feedback: 'Tampilkan kedua tangan memegang bola di atas kepala',
    };
    if (isVisible(wrL, 0.3) && isVisible(wrR, 0.3) && isVisible(shL) && isVisible(shR)) {
      const shMidY = (shL.y + shR.y) / 2;
      const shW = Math.max(0.08, Math.abs(shR.x - shL.x) * aspectRatio);
      const wrMidY = (wrL.y + wrR.y) / 2;
      const headRefY = isVisible(nose, 0.35) ? nose.y : shMidY - shW * 0.6;
      // Positive % means wrists are comfortably above head/shoulder line
      handHeightVal = Math.round(((shMidY - wrMidY) / Math.max(0.08, shMidY - headRefY + 0.08)) * 100);
      handHeightEval = scoreRange(
        handHeightVal,
        75,
        165,
        45,
        205,
        'Angkat kedua tangan lebih tinggi di atas kepala',
        'Turunkan sedikit agar kontrol lemparan tetap stabil',
        'Posisi kedua tangan di atas kepala ideal',
      );
    }
    metrics.push({
      id: 'throw_height',
      label: 'Tinggi tangan',
      value: handHeightVal,
      unit: '%',
      targetText: '75%–165%',
      ...handHeightEval,
    });

    // 2. Kerapatan/simetri kedua tangan memegang bola (wajib 2 tangan!)
    let holdSymVal: number | null = null;
    let holdSymEval: { status: MetricStatus; score: number; feedback: string } = {
      status: 'tidak_terlihat',
      score: 0,
      feedback: 'Pegang bola dengan kedua tangan sejajar',
    };
    if (isVisible(wrL, 0.3) && isVisible(wrR, 0.3) && isVisible(shL) && isVisible(shR)) {
      const shW = Math.max(0.06, Math.abs(shR.x - shL.x) * aspectRatio);
      const wrDist = Math.abs(wrL.x - wrR.x) * aspectRatio;
      const wrDiffY = Math.abs(wrL.y - wrR.y);
      const distPct = (wrDist / shW) * 100;
      const tiltPenalty = Math.max(0, (wrDiffY / Math.max(0.05, shW)) * 100 - 16);
      holdSymVal = Math.round(distPct + tiltPenalty);
      holdSymEval = scoreRange(
        holdSymVal,
        12,
        78,
        4,
        118,
        'Buka sedikit pegangan tangan selebar bola',
        'Rapatkan dan sejajarkan kedua tangan memegang bola',
        'Pegangan bola 2 tangan simetris',
      );
    }
    metrics.push({
      id: 'hand_hold',
      label: 'Pegangan 2 tangan',
      value: holdSymVal,
      unit: '%',
      targetText: '12%–78%',
      ...holdSymEval,
    });

    // 3. Sudut siku siap mengayun lempar ke depan
    const elbowAngle = jointAngleWith3DFallback(
      pose,
      worldPose,
      sIdx,
      eIdx,
      wIdx,
      aspectRatio,
      isFront,
    );
    const elbowEval = scoreRange(
      elbowAngle,
      58,
      148,
      38,
      172,
      'Buka siku sedikit ke belakang kepala',
      'Tekuk siku agar ada daya lecutan lemparan',
      'Sudut siku siap lempar ideal',
    );
    metrics.push({
      id: 'elbow',
      label: 'Sudut siku',
      value: elbowAngle !== null ? Math.round(elbowAngle) : null,
      unit: '°',
      targetText: '58°–148°',
      ...elbowEval,
      angleTriplet: [sIdx, eIdx, wIdx],
    });

    // 4. Keseimbangan bahu & kaki menapak (kaki bila terlihat penuh)
    if (isInFrame(ankL, 0.45) && isInFrame(ankR, 0.45) && isVisible(shL) && isVisible(shR)) {
      const shW = Math.max(0.06, Math.abs(shR.x - shL.x) * aspectRatio);
      const ankDiffY = Math.abs(ankL.y - ankR.y);
      const ankW = Math.abs(ankR.x - ankL.x) * aspectRatio;
      const stancePct = Math.round((ankW / shW) * 100);
      const footLift = ankDiffY > 0.055;
      const stanceEval = footLift
        ? {
            status: 'koreksi' as MetricStatus,
            score: 40,
            feedback: 'Jaga kedua kaki tetap menapak rata di tanah!',
          }
        : scoreRange(
            stancePct,
            58,
            165,
            35,
            200,
            'Buka kaki sedikit selebar bahu agar stabil',
            'Rapatkan sedikit jarak kedua kaki',
            'Kedua kaki menapak stabil ideal',
          );
      metrics.push({
        id: 'feet_planted',
        label: 'Posisi kaki',
        value: stancePct,
        unit: '%',
        targetText: 'Menapak',
        ...stanceEval,
      });
    } else if (isVisible(shL) && isVisible(shR)) {
      const dx = Math.abs(shR.x - shL.x) * aspectRatio;
      const dy = Math.abs(shR.y - shL.y);
      const tiltVal = Math.round((Math.atan2(dy, Math.max(0.01, dx)) * 180) / Math.PI);
      const tiltEval = scoreRange(
        tiltVal,
        0,
        12,
        0,
        22,
        'Jaga bahu sejajar saat melempar',
        'Kurangi kemiringan bahu ke samping',
        'Keseimbangan bahu ideal',
      );
      metrics.push({
        id: 'shoulder_level',
        label: 'Kesejajaran bahu',
        value: tiltVal,
        unit: '°',
        targetText: '0°–12°',
        ...tiltEval,
      });
    }
  } else if (techniqueId === 'blocking') {
    const nose = pose[POSE_IDX.NOSE];
    let reachVal: number | null = null;
    let reachEval: { status: MetricStatus; score: number; feedback: string } = {
      status: 'tidak_terlihat',
      score: 0,
      feedback: 'Angkat kedua tangan tinggi melewati kepala',
    };
    if (isVisible(wrL, 0.25) && isVisible(wrR, 0.25) && isVisible(shL) && isVisible(shR)) {
      const shMidY = (shL.y + shR.y) / 2;
      const shW = Math.max(0.08, Math.abs(shR.x - shL.x) * aspectRatio);
      const refSpan = isVisible(nose, 0.35) ? Math.max(0.06, shMidY - nose.y) : shW * 0.65;
      const wrMidY = (wrL.y + wrR.y) / 2;
      reachVal = Math.round(((shMidY - wrMidY) / refSpan) * 100);
      reachEval = scoreRange(
        reachVal,
        108,
        240,
        75,
        280,
        'Angkat kedua tangan lebih tinggi di atas net',
        'Pertahankan jangkauan tangan lurus ke atas',
        'Tinggi jangkauan blok ideal',
      );
    }
    metrics.push({
      id: 'block_height',
      label: 'Tinggi jangkauan',
      value: reachVal,
      unit: '%',
      targetText: '≥ 108%',
      ...reachEval,
    });

    const elbowAngle = jointAngleWith3DFallback(
      pose,
      worldPose,
      sIdx,
      eIdx,
      wIdx,
      aspectRatio,
      isFront,
    );
    metrics.push({
      id: 'elbow',
      label: 'Kelurusan siku',
      value: elbowAngle !== null ? Math.round(elbowAngle) : null,
      unit: '°',
      targetText: '148°–180°',
      ...scoreRange(
        elbowAngle,
        148,
        180,
        125,
        185,
        'Luruskan kedua siku saat menutup net',
        'Siku sudah lurus mantap',
        'Lengan blok lurus kokoh',
      ),
      angleTriplet: [sIdx, eIdx, wIdx],
    });

    let gapVal: number | null = null;
    let gapEval: { status: MetricStatus; score: number; feedback: string } = {
      status: 'tidak_terlihat',
      score: 0,
      feedback: 'Tampilkan kedua pergelangan tangan di atas',
    };
    if (isVisible(wrL, 0.25) && isVisible(wrR, 0.25) && isVisible(shL) && isVisible(shR)) {
      const shW = Math.max(0.06, Math.abs(shR.x - shL.x) * aspectRatio);
      const wrDist = Math.abs(wrL.x - wrR.x) * aspectRatio;
      gapVal = Math.round((wrDist / shW) * 100);
      gapEval = scoreRange(
        gapVal,
        24,
        92,
        10,
        128,
        'Buka sedikit selebar bola agar bidang tutup luas',
        'Rapatkan kedua tangan agar bola tak lolos tengah',
        'Celah blok rapat ideal',
      );
    }
    metrics.push({
      id: 'block_gap',
      label: 'Kerapatan blok',
      value: gapVal,
      unit: '%',
      targetText: '24%–92%',
      ...gapEval,
    });

    let levelVal: number | null = null;
    let levelEval: { status: MetricStatus; score: number; feedback: string } = {
      status: 'tidak_terlihat',
      score: 0,
      feedback: 'Sejajarkan kedua tangan di atas net',
    };
    if (isVisible(wrL, 0.25) && isVisible(wrR, 0.25) && isVisible(shL) && isVisible(shR)) {
      const shW = Math.max(0.06, Math.abs(shR.x - shL.x) * aspectRatio);
      levelVal = Math.round((Math.abs(wrL.y - wrR.y) / shW) * 100);
      levelEval = scoreRange(
        levelVal,
        0,
        20,
        0,
        36,
        'Sejajarkan tinggi tangan kiri dan kanan',
        'Sejajarkan tinggi tangan kiri dan kanan',
        'Kedua tangan sejajar rata',
      );
    }
    metrics.push({
      id: 'hand_level',
      label: 'Simetri tangan',
      value: levelVal,
      unit: '%',
      targetText: '≤ 20%',
      ...levelEval,
    });
  } else if (techniqueId === 'smash') {
    const wrROk = isVisible(wrR, 0.25);
    const wrLOk = isVisible(wrL, 0.25);
    const useRight = wrROk || !wrLOk;
    const hitS = useRight ? POSE_IDX.RIGHT_SHOULDER : POSE_IDX.LEFT_SHOULDER;
    const hitE = useRight ? POSE_IDX.RIGHT_ELBOW : POSE_IDX.LEFT_ELBOW;
    const hitWIdx = useRight ? POSE_IDX.RIGHT_WRIST : POSE_IDX.LEFT_WRIST;
    const hitW = pose[hitWIdx];

    const armAngle = jointAngleWith3DFallback(
      pose,
      worldPose,
      hitS,
      hitE,
      hitWIdx,
      aspectRatio,
      isFront,
    );
    metrics.push({
      id: 'arm_smash',
      label: 'Siku pemukul',
      value: armAngle !== null ? Math.round(armAngle) : null,
      unit: '°',
      targetText: '115°–180°',
      ...scoreRange(
        armAngle,
        115,
        180,
        85,
        185,
        'Angkat dan buka siku pemukul ke atas',
        'Lengan pemukul siap menggebrak',
        'Sudut lengan smash ideal',
      ),
      angleTriplet: [hitS, hitE, hitWIdx],
    });

    let hitHVal: number | null = null;
    let hitHEval: { status: MetricStatus; score: number; feedback: string } = {
      status: 'tidak_terlihat',
      score: 0,
      feedback: 'Angkat tangan pemukul tinggi di atas bahu',
    };
    if (isVisible(hitW, 0.25) && isVisible(shL) && isVisible(hipL)) {
      const midShY = (shL.y + (shR?.y ?? shL.y)) / 2;
      const midHipY = (hipL.y + (hipR?.y ?? hipL.y)) / 2;
      const torsoLen = Math.max(0.08, Math.abs(midHipY - midShY));
      hitHVal = Math.round(((midShY - hitW.y) / torsoLen) * 100);
      hitHEval = scoreRange(
        hitHVal,
        30,
        140,
        -5,
        175,
        'Angkat tangan pemukul lebih tinggi saat smash',
        'Titik kontak terlalu tinggi',
        'Titik pukul smash ideal',
      );
    }
    metrics.push({
      id: 'smash_height',
      label: 'Tinggi pukulan',
      value: hitHVal,
      unit: '%',
      targetText: '30%–140%',
      ...hitHEval,
    });

    const supW = useRight ? wrL : wrR;
    let guideVal: number | null = null;
    let guideEval: { status: MetricStatus; score: number; feedback: string } = {
      status: 'tidak_terlihat',
      score: 0,
      feedback: 'Tampilkan tangan kiri penyeimbang',
    };
    if (isVisible(supW, 0.25) && isVisible(shL) && isVisible(hipL)) {
      const midShY = (shL.y + (shR?.y ?? shL.y)) / 2;
      const midHipY = (hipL.y + (hipR?.y ?? hipL.y)) / 2;
      const torsoLen = Math.max(0.08, Math.abs(midHipY - midShY));
      guideVal = Math.round(((midShY - supW!.y) / torsoLen) * 100);
      guideEval = scoreRange(
        guideVal,
        -35,
        90,
        -80,
        125,
        'Angkat tangan kiri untuk membidik bola',
        'Tarik tangan kiri turun saat ayunan smash',
        'Tangan penyeimbang baik',
      );
    }
    metrics.push({
      id: 'guide_hand',
      label: 'Tangan bidik',
      value: guideVal,
      unit: '%',
      targetText: '-35%–90%',
      ...guideEval,
    });

    let tiltVal: number | null = null;
    let tiltEval: { status: MetricStatus; score: number; feedback: string } = {
      status: 'tidak_terlihat',
      score: 0,
      feedback: 'Tampilkan kedua bahu ke kamera',
    };
    if (isVisible(shL) && isVisible(shR)) {
      const dx = Math.abs(shR.x - shL.x) * aspectRatio;
      const dy = Math.abs(shR.y - shL.y);
      tiltVal = Math.round((Math.atan2(dy, Math.max(0.01, dx)) * 180) / Math.PI);
      tiltEval = scoreRange(
        tiltVal,
        0,
        22,
        0,
        35,
        'Jaga bahu stabil saat mengayun smash',
        'Kurangi kemiringan bahu berlebihan',
        'Keseimbangan bahu bagus',
      );
    }
    metrics.push({
      id: 'shoulder_level',
      label: 'Kemiringan bahu',
      value: tiltVal,
      unit: '°',
      targetText: '0°–22°',
      ...tiltEval,
    });
  } else if (techniqueId === 'dig') {
    // Low defensive stance + tight straight platform low in front of knees/hips
    let gapVal: number | null = null;
    let gapEval: { status: MetricStatus; score: number; feedback: string } = {
      status: 'tidak_terlihat',
      score: 0,
      feedback: 'Rapatkan kedua pergelangan tangan di depan bawah',
    };
    if (isVisible(wrL, 0.3) && isVisible(wrR, 0.3) && isVisible(shL) && isVisible(shR)) {
      const shW = Math.max(0.06, Math.abs(shR.x - shL.x) * aspectRatio);
      const wrDist = Math.hypot((wrL.x - wrR.x) * aspectRatio, wrL.y - wrR.y);
      gapVal = Math.round((wrDist / shW) * 100);
      gapEval = scoreRange(
        gapVal,
        0,
        28,
        0,
        48,
        'Rapatkan pergelangan tangan untuk menahan spike',
        'Rapatkan kedua tangan di depan badan',
        'Lengan dig rapat kokoh',
      );
    }
    metrics.push({
      id: 'wrist_gap',
      label: 'Kerapatan tangan',
      value: gapVal,
      unit: '%',
      targetText: '≤ 28%',
      ...gapEval,
    });

    const elbowAngle = jointAngleWith3DFallback(
      pose,
      worldPose,
      sIdx,
      eIdx,
      wIdx,
      aspectRatio,
      true,
    );
    metrics.push({
      id: 'elbow',
      label: 'Kelurusan siku',
      value: elbowAngle !== null ? Math.round(elbowAngle) : null,
      unit: '°',
      targetText: '155°–180°',
      ...scoreRange(
        elbowAngle,
        155,
        180,
        138,
        185,
        'Kunci lurus kedua siku saat dig',
        'Siku sudah lurus mantap',
        'Bidang pantul siku lurus',
      ),
      angleTriplet: [sIdx, eIdx, wIdx],
    });

    const legsClearlyInFrame =
      isInFrame(pose[hIdx], 0.5) &&
      isInFrame(pose[kIdx], 0.55) &&
      isInFrame(pose[aIdx], 0.55);
    if (legsClearlyInFrame) {
      const kneeAngle = jointAngleWith3DFallback(
        pose,
        worldPose,
        hIdx,
        kIdx,
        aIdx,
        aspectRatio,
        isFront,
      );
      metrics.push({
        id: 'knee',
        label: 'Kuda-kuda rendah',
        value: kneeAngle !== null ? Math.round(kneeAngle) : null,
        unit: '°',
        targetText: '88°–136°',
        ...scoreRange(
          kneeAngle,
          88,
          136,
          72,
          158,
          'Jangan terlalu jongkok menempel lantai',
          'Rendahkan lutut agar siap dig bola cepat',
          'Kuda-kuda bertahan rendah ideal',
        ),
        angleTriplet: [hIdx, kIdx, aIdx],
      });
    } else {
      let lowWristVal: number | null = null;
      let lowWristEval: { status: MetricStatus; score: number; feedback: string } = {
        status: 'tidak_terlihat',
        score: 0,
        feedback: 'Turunkan tangan sejajar pinggang bawah',
      };
      if (isVisible(wrL, 0.3) && isVisible(wrR, 0.3) && isVisible(shL) && isVisible(hipL)) {
        const midShY = (shL.y + (shR?.y ?? shL.y)) / 2;
        const midHipY = (hipL.y + (hipR?.y ?? hipL.y)) / 2;
        const torsoLen = Math.max(0.08, Math.abs(midHipY - midShY));
        lowWristVal = Math.round((((wrL.y + wrR.y) / 2) - midShY) / torsoLen * 100);
        lowWristEval = scoreRange(
          lowWristVal,
          75,
          135,
          50,
          165,
          'Turunkan kedua tangan lebih rendah siap dig',
          'Angkat sedikit tangan ke depan pinggang',
          'Posisi tangan bertahan rendah pas',
        );
      }
      metrics.push({
        id: 'dig_height',
        label: 'Tinggi tangan',
        value: lowWristVal,
        unit: '%',
        targetText: '75%–135%',
        ...lowWristEval,
      });
    }

    let tiltVal: number | null = null;
    let tiltEval: { status: MetricStatus; score: number; feedback: string } = {
      status: 'tidak_terlihat',
      score: 0,
      feedback: 'Tampilkan kedua bahu ke kamera',
    };
    if (isVisible(shL) && isVisible(shR)) {
      const dx = Math.abs(shR.x - shL.x) * aspectRatio;
      const dy = Math.abs(shR.y - shL.y);
      tiltVal = Math.round((Math.atan2(dy, Math.max(0.01, dx)) * 180) / Math.PI);
      tiltEval = scoreRange(
        tiltVal,
        0,
        12,
        0,
        22,
        'Jaga kedua bahu sejajar menghadap bola',
        'Jaga kedua bahu sejajar',
        'Bahu stabil menghadap bola',
      );
    }
    metrics.push({
      id: 'shoulder_level',
      label: 'Kesejajaran bahu',
      value: tiltVal,
      unit: '°',
      targetText: '0°–12°',
      ...tiltEval,
    });
  } else if (techniqueId === 'sb_kiper') {
    // Goalkeeper ready stance: open hands, balanced shoulders, nimble elbows
    let spanVal: number | null = null;
    let spanEval: { status: MetricStatus; score: number; feedback: string } = {
      status: 'tidak_terlihat',
      score: 0,
      feedback: 'Tampilkan kedua tangan terbuka di depan dada',
    };
    if (isVisible(wrL, 0.25) && isVisible(wrR, 0.25) && isVisible(shL) && isVisible(shR)) {
      const shW = Math.max(0.06, Math.abs(shR.x - shL.x) * aspectRatio);
      const wrW = Math.abs(wrR.x - wrL.x) * aspectRatio;
      spanVal = Math.round((wrW / shW) * 100);
      spanEval = scoreRange(
        spanVal,
        115,
        245,
        75,
        290,
        'Buka rentangan tangan kiper lebih lebar siap menepis',
        'Jaga rentangan tangan tetap terkendali',
        'Rentangan tangan kiper siap sigap',
      );
    }
    metrics.push({
      id: 'gk_span',
      label: 'Rentangan tangan',
      value: spanVal,
      unit: '%',
      targetText: '115%–245%',
      ...spanEval,
    });

    let readyHVal: number | null = null;
    let readyHEval: { status: MetricStatus; score: number; feedback: string } = {
      status: 'tidak_terlihat',
      score: 0,
      feedback: 'Angkat kedua tangan setinggi pinggang–dada',
    };
    if (isVisible(wrL, 0.25) && isVisible(wrR, 0.25) && isVisible(shL) && isVisible(hipL)) {
      const midShY = (shL.y + (shR?.y ?? shL.y)) / 2;
      const midHipY = (hipL.y + (hipR?.y ?? hipL.y)) / 2;
      const torsoLen = Math.max(0.08, Math.abs(midHipY - midShY));
      readyHVal = Math.round((((wrL.y + wrR.y) / 2) - midShY) / torsoLen * 100);
      readyHEval = scoreRange(
        readyHVal,
        -25,
        92,
        -65,
        125,
        'Turunkan sedikit tangan ke posisi siap tangkap',
        'Angkat kedua tangan setinggi pinggang–bahu',
        'Tinggi tangan kiper siaga ideal',
      );
    }
    metrics.push({
      id: 'gk_height',
      label: 'Siaga tangan',
      value: readyHVal,
      unit: '%',
      targetText: '-25%–92%',
      ...readyHEval,
    });

    const elbowAngle = jointAngleWith3DFallback(
      pose,
      worldPose,
      sIdx,
      eIdx,
      wIdx,
      aspectRatio,
      isFront,
    );
    metrics.push({
      id: 'elbow',
      label: 'Kelenturan siku',
      value: elbowAngle !== null ? Math.round(elbowAngle) : null,
      unit: '°',
      targetText: '85°–168°',
      ...scoreRange(
        elbowAngle,
        85,
        168,
        62,
        185,
        'Buka sedikit siku agar mudah menjangkau sudut',
        'Tekuk sedikit siku agar siap memegas',
        'Siku kiper lentur siap reaksi',
      ),
      angleTriplet: [sIdx, eIdx, wIdx],
    });

    let tiltVal: number | null = null;
    let tiltEval: { status: MetricStatus; score: number; feedback: string } = {
      status: 'tidak_terlihat',
      score: 0,
      feedback: 'Tampilkan kedua bahu ke kamera',
    };
    if (isVisible(shL) && isVisible(shR)) {
      const dx = Math.abs(shR.x - shL.x) * aspectRatio;
      const dy = Math.abs(shR.y - shL.y);
      tiltVal = Math.round((Math.atan2(dy, Math.max(0.01, dx)) * 180) / Math.PI);
      tiltEval = scoreRange(
        tiltVal,
        0,
        15,
        0,
        28,
        'Sejajarkan bahu di tengah gawang',
        'Sejajarkan bahu di tengah gawang',
        'Keseimbangan kiper mantap',
      );
    }
    metrics.push({
      id: 'shoulder_level',
      label: 'Kesejajaran bahu',
      value: tiltVal,
      unit: '°',
      targetText: '0°–15°',
      ...tiltEval,
    });
  } else if (techniqueId === 'sb_dribbling') {
    const legsClearlyInFrame =
      isInFrame(pose[hIdx], 0.48) &&
      isInFrame(pose[kIdx], 0.5) &&
      isInFrame(pose[aIdx], 0.48);
    const kneeAngle = legsClearlyInFrame
      ? jointAngleWith3DFallback(pose, worldPose, hIdx, kIdx, aIdx, aspectRatio, isFront)
      : null;
    metrics.push({
      id: 'knee',
      label: 'Lutut lincah',
      value: kneeAngle !== null ? Math.round(kneeAngle) : null,
      unit: '°',
      targetText: '110°–158°',
      ...scoreRange(
        kneeAngle,
        110,
        158,
        92,
        175,
        'Sedikit tegakkan lutut agar langkah cepat',
        'Tekuk kedua lutut agar lincah menggiring bola',
        'Lutut lentur siap zig-zag',
      ),
      angleTriplet: [hIdx, kIdx, aIdx],
    });

    let stanceVal: number | null = null;
    let stanceEval: { status: MetricStatus; score: number; feedback: string } = {
      status: 'tidak_terlihat',
      score: 0,
      feedback: 'Tampilkan kedua mata kaki ke kamera',
    };
    if (isInFrame(ankL, 0.4) && isInFrame(ankR, 0.4) && isVisible(shL) && isVisible(shR)) {
      const shW = Math.max(0.06, Math.abs(shR.x - shL.x) * aspectRatio);
      const ankW = Math.abs(ankR.x - ankL.x) * aspectRatio;
      stanceVal = Math.round((ankW / shW) * 100);
      stanceEval = scoreRange(
        stanceVal,
        45,
        165,
        24,
        210,
        'Buka langkah kaki sedikit agar bola terkontrol',
        'Rapatkan sedikit kaki saat bermanuver melewati cone',
        'Jarak langkah dribbling mantap',
      );
    }
    metrics.push({
      id: 'stance',
      label: 'Lebar langkah',
      value: stanceVal,
      unit: '%',
      targetText: '45%–165%',
      ...stanceEval,
    });

    let armSpanVal: number | null = null;
    let armSpanEval: { status: MetricStatus; score: number; feedback: string } = {
      status: 'tidak_terlihat',
      score: 0,
      feedback: 'Tampilkan kedua lengan penyeimbang',
    };
    if (isVisible(wrL, 0.25) && isVisible(wrR, 0.25) && isVisible(shL) && isVisible(shR)) {
      const shW = Math.max(0.06, Math.abs(shR.x - shL.x) * aspectRatio);
      const wrW = Math.abs(wrR.x - wrL.x) * aspectRatio;
      armSpanVal = Math.round((wrW / shW) * 100);
      armSpanEval = scoreRange(
        armSpanVal,
        95,
        215,
        65,
        260,
        'Gunakan lengan sedikit terbuka untuk keseimbangan',
        'Rapatkan sedikit lengan agar lincah',
        'Lengan penyeimbang ideal',
      );
    }
    metrics.push({
      id: 'arm_balance',
      label: 'Keseimbangan tangan',
      value: armSpanVal,
      unit: '%',
      targetText: '95%–215%',
      ...armSpanEval,
    });

    let tiltVal: number | null = null;
    let tiltEval: { status: MetricStatus; score: number; feedback: string } = {
      status: 'tidak_terlihat',
      score: 0,
      feedback: 'Tampilkan kedua bahu ke kamera',
    };
    if (isVisible(shL) && isVisible(shR)) {
      const dx = Math.abs(shR.x - shL.x) * aspectRatio;
      const dy = Math.abs(shR.y - shL.y);
      tiltVal = Math.round((Math.atan2(dy, Math.max(0.01, dx)) * 180) / Math.PI);
      tiltEval = scoreRange(
        tiltVal,
        0,
        16,
        0,
        28,
        'Jaga bahu stabil saat menggiring zig-zag',
        'Kurangi kemiringan badan berlebihan',
        'Postur kepala & bahu tegak',
      );
    }
    metrics.push({
      id: 'shoulder_level',
      label: 'Kesejajaran bahu',
      value: tiltVal,
      unit: '°',
      targetText: '0°–16°',
      ...tiltEval,
    });
  } else if (techniqueId === 'passing_bawah') {
    if (isFront) {
      // 1. Kerapatan kedua pergelangan tangan (key front-view passing bawah cue!)
      let gapVal: number | null = null;
      let gapEval: { status: MetricStatus; score: number; feedback: string } = {
        status: 'tidak_terlihat',
        score: 0,
        feedback: 'Tampilkan kedua tangan ke kamera',
      };
      if (isVisible(wrL, 0.35) && isVisible(wrR, 0.35) && isVisible(shL) && isVisible(shR)) {
        const shWidth = Math.max(0.06, Math.abs(shR.x - shL.x) * aspectRatio);
        const wrDist = Math.hypot((wrL.x - wrR.x) * aspectRatio, wrL.y - wrR.y);
        gapVal = Math.round((wrDist / shWidth) * 100);
        gapEval = scoreRange(
          gapVal,
          0,
          22,
          0,
          38,
          'Rapatkan kedua pergelangan tangan',
          'Rapatkan kedua pergelangan tangan di tengah',
          'Kedua tangan rapat ideal',
        );
      }
      metrics.push({
        id: 'wrist_gap',
        label: 'Kerapatan tangan',
        value: gapVal,
        unit: '%',
        targetText: '≤ 22%',
        ...gapEval,
      });

      // 2. Sudut siku 3D (true bend from front view via worldLandmarks!)
      const elbowAngle = jointAngleWith3DFallback(
        pose,
        worldPose,
        sIdx,
        eIdx,
        wIdx,
        aspectRatio,
        true,
      );
      const elbowEval = scoreRange(
        elbowAngle,
        164,
        180,
        148,
        185,
        'Kunci dan luruskan siku',
        'Siku sudah lurus',
        'Siku lurus terkunci baik',
      );
      metrics.push({
        id: 'elbow',
        label: 'Kelurusan siku',
        value: elbowAngle !== null ? Math.round(elbowAngle) : null,
        unit: '°',
        targetText: '164°–180°',
        ...elbowEval,
        angleTriplet: [sIdx, eIdx, wIdx],
      });

      // 3. Tinggi pergelangan tangan di depan badan
      let wristHeightVal: number | null = null;
      let wristHeightEval: { status: MetricStatus; score: number; feedback: string } = {
        status: 'tidak_terlihat',
        score: 0,
        feedback: 'Tampilkan tangan dan pinggang',
      };
      if (isVisible(wrL, 0.35) && isVisible(wrR, 0.35) && isVisible(shL) && isVisible(hipL)) {
        const midShY = (shL.y + (shR?.y ?? shL.y)) / 2;
        const midHipY = (hipL.y + (hipR?.y ?? hipL.y)) / 2;
        const midWrY = (wrL.y + wrR.y) / 2;
        const torsoLen = Math.max(0.08, Math.abs(midHipY - midShY));
        wristHeightVal = Math.round(((midWrY - midShY) / torsoLen) * 100);
        wristHeightEval = scoreRange(
          wristHeightVal,
          55,
          112,
          32,
          136,
          'Turunkan tangan di depan dada–pinggang',
          'Angkat tangan sejajar pinggang–dada',
          'Tinggi tangan pas',
        );
      }
      metrics.push({
        id: 'wrist_height',
        label: 'Tinggi tangan',
        value: wristHeightVal,
        unit: '%',
        targetText: '55%–112%',
        ...wristHeightEval,
      });

      // 4. Tekukan lutut 3D (hanya dihitung bila lutut & mata kaki benar-benar terlihat utuh di dalam frame)
      const legsClearlyInFrame =
        isInFrame(pose[hIdx], 0.55) &&
        isInFrame(pose[kIdx], 0.62) &&
        isInFrame(pose[aIdx], 0.68);
      const kneeAngle = legsClearlyInFrame
        ? jointAngleWith3DFallback(
            pose,
            worldPose,
            hIdx,
            kIdx,
            aIdx,
            aspectRatio,
            true,
          )
        : null;
      if (legsClearlyInFrame && kneeAngle !== null) {
        const kneeEval = scoreRange(
          kneeAngle,
          104,
          152,
          88,
          168,
          'Angkat lutut sedikit',
          'Tekuk lutut lebih rendah',
          'Kuda-kuda lutut mantap',
        );
        metrics.push({
          id: 'knee',
          label: 'Tekukan lutut',
          value: Math.round(kneeAngle),
          unit: '°',
          targetText: '104°–152°',
          ...kneeEval,
          angleTriplet: [hIdx, kIdx, aIdx],
        });
      } else {
        // Fallback when user sits/stands close to laptop webcam and ankles aren't visible
        let tiltVal: number | null = null;
        let tiltEval: { status: MetricStatus; score: number; feedback: string } = {
          status: 'tidak_terlihat',
          score: 0,
          feedback: 'Tampilkan kedua bahu ke kamera',
        };
        if (isVisible(shL) && isVisible(shR)) {
          const dx = Math.abs(shR.x - shL.x) * aspectRatio;
          const dy = Math.abs(shR.y - shL.y);
          tiltVal = Math.round((Math.atan2(dy, Math.max(0.01, dx)) * 180) / Math.PI);
          tiltEval = scoreRange(
            tiltVal,
            0,
            9,
            0,
            16,
            'Sejajarkan kedua bahu',
            'Sejajarkan kedua bahu',
            'Bahu sejajar seimbang',
          );
        }
        metrics.push({
          id: 'shoulder_level',
          label: 'Kesejajaran bahu',
          value: tiltVal,
          unit: '°',
          targetText: '0°–9°',
          ...tiltEval,
        });
      }
    } else {
      // Side view (classic biomechanics check)
      const elbowAngle = jointAngleWith3DFallback(
        pose,
        worldPose,
        sIdx,
        eIdx,
        wIdx,
        aspectRatio,
        false,
      );
      const elbowEval = scoreRange(
        elbowAngle,
        160,
        180,
        144,
        185,
        'Luruskan siku kedua lengan',
        'Lengan sudah lurus',
        'Siku lurus dengan baik',
      );
      metrics.push({
        id: 'elbow',
        label: 'Sudut siku',
        value: elbowAngle !== null ? Math.round(elbowAngle) : null,
        unit: '°',
        targetText: '160°–180°',
        ...elbowEval,
        angleTriplet: [sIdx, eIdx, wIdx],
      });

      const kneeAngle = jointAngleWith3DFallback(
        pose,
        worldPose,
        hIdx,
        kIdx,
        aIdx,
        aspectRatio,
        false,
      );
      const kneeEval = scoreRange(
        kneeAngle,
        102,
        142,
        86,
        158,
        'Sedikit angkat lutut agar stabil',
        'Tekuk lutut lebih rendah',
        'Kuda-kuda lutut pas',
      );
      metrics.push({
        id: 'knee',
        label: 'Tekukan lutut',
        value: kneeAngle !== null ? Math.round(kneeAngle) : null,
        unit: '°',
        targetText: '102°–142°',
        ...kneeEval,
        angleTriplet: [hIdx, kIdx, aIdx],
      });

      const torsoAngle = jointAngleWith3DFallback(
        pose,
        worldPose,
        sIdx,
        hIdx,
        kIdx,
        aspectRatio,
        false,
      );
      const torsoEval = scoreRange(
        torsoAngle,
        88,
        138,
        72,
        156,
        'Badan terlalu membungkuk',
        'Condongkan badan ke depan',
        'Sudut badan ideal',
      );
      metrics.push({
        id: 'torso',
        label: 'Sudut badan',
        value: torsoAngle !== null ? Math.round(torsoAngle) : null,
        unit: '°',
        targetText: '88°–138°',
        ...torsoEval,
        angleTriplet: [sIdx, hIdx, kIdx],
      });

      let wristScoreVal: number | null = null;
      let wristEval: { status: MetricStatus; score: number; feedback: string } = {
        status: 'tidak_terlihat',
        score: 0,
        feedback: 'Tampilkan kedua tangan ke kamera',
      };
      if (isVisible(wrist) && isVisible(shoulder) && isVisible(hip)) {
        const torsoLen = Math.max(0.08, Math.abs(hip.y - shoulder.y));
        const relPos = ((wrist.y - shoulder.y) / torsoLen) * 100;
        wristScoreVal = Math.round(relPos);
        wristEval = scoreRange(
          relPos,
          45,
          118,
          22,
          142,
          'Turunkan lengan sedikit di depan dada',
          'Angkat lengan sejajar pinggul–dada',
          'Tinggi pergelangan pas',
        );
      }
      metrics.push({
        id: 'wrist_height',
        label: 'Tinggi tangan',
        value: wristScoreVal,
        unit: '%',
        targetText: '45%–118%',
        ...wristEval,
      });
    }
  } else if (techniqueId === 'passing_atas') {
    const elbowAngle = jointAngleWith3DFallback(
      pose,
      worldPose,
      sIdx,
      eIdx,
      wIdx,
      aspectRatio,
      isFront,
    );
    const elbowEval = scoreRange(
      elbowAngle,
      72,
      130,
      54,
      150,
      'Buka sudut siku sedikit lebih lebar',
      'Tekuk siku membentuk mangkuk',
      'Sudut siku siap dorong',
    );
    metrics.push({
      id: 'elbow',
      label: 'Sudut siku',
      value: elbowAngle !== null ? Math.round(elbowAngle) : null,
      unit: '°',
      targetText: '72°–130°',
      ...elbowEval,
      angleTriplet: [sIdx, eIdx, wIdx],
    });

    const nose = pose[POSE_IDX.NOSE];
    let handHeightVal: number | null = null;
    let handEval: { status: MetricStatus; score: number; feedback: string } = {
      status: 'tidak_terlihat',
      score: 0,
      feedback: 'Pastikan wajah dan tangan terlihat',
    };
    if (isVisible(wrist) && isVisible(nose) && isVisible(shoulder)) {
      const refUnit = Math.max(0.06, Math.abs(shoulder.y - nose.y));
      const relAbove = ((nose.y - wrist.y) / refUnit) * 100;
      handHeightVal = Math.round(relAbove);
      handEval = scoreRange(
        relAbove,
        -10,
        115,
        -45,
        155,
        'Angkat kedua tangan ke atas dahi',
        'Turunkan tangan sedikit di depan dahi',
        'Posisi tangan di atas dahi',
      );
    }
    metrics.push({
      id: 'hand_above',
      label: 'Tangan vs dahi',
      value: handHeightVal,
      unit: '%',
      targetText: '≥ -10%',
      ...handEval,
    });

    const legsInFrameAtas =
      isInFrame(pose[hIdx], 0.55) &&
      isInFrame(pose[kIdx], 0.62) &&
      isInFrame(pose[aIdx], 0.68);
    if (legsInFrameAtas) {
      const kneeAngle = jointAngleWith3DFallback(
        pose,
        worldPose,
        hIdx,
        kIdx,
        aIdx,
        aspectRatio,
        isFront,
      );
      const kneeEval = scoreRange(
        kneeAngle,
        115,
        158,
        98,
        172,
        'Naikkan lutut sedikit',
        'Tekuk lutut sebagai pegas dorong',
        'Lutut siap mendorong bola',
      );
      metrics.push({
        id: 'knee',
        label: 'Tekukan lutut',
        value: kneeAngle !== null ? Math.round(kneeAngle) : null,
        unit: '°',
        targetText: '115°–158°',
        ...kneeEval,
        angleTriplet: [hIdx, kIdx, aIdx],
      });
    } else if (isFront && isVisible(wrL, 0.35) && isVisible(wrR, 0.35) && isVisible(shL) && isVisible(shR)) {
      const shW = Math.max(0.06, Math.abs(shR.x - shL.x) * aspectRatio);
      const diffPct = Math.round((Math.abs(wrL.y - wrR.y) / shW) * 100);
      const symEval = scoreRange(
        diffPct,
        0,
        18,
        0,
        32,
        'Sejajarkan tinggi kedua tangan',
        'Sejajarkan tinggi kedua tangan',
        'Kedua tangan seimbang',
      );
      metrics.push({
        id: 'hand_level',
        label: 'Sejajar tangan',
        value: diffPct,
        unit: '%',
        targetText: '≤ 18%',
        ...symEval,
      });
    }

    let tiltVal: number | null = null;
    let tiltEval: { status: MetricStatus; score: number; feedback: string } = {
      status: 'tidak_terlihat',
      score: 0,
      feedback: 'Tampilkan kedua bahu ke kamera',
    };
    if (isVisible(shL) && isVisible(shR)) {
      const dx = Math.abs(shR.x - shL.x) * aspectRatio;
      const dy = Math.abs(shR.y - shL.y);
      const deg = (Math.atan2(dy, Math.max(0.01, dx)) * 180) / Math.PI;
      tiltVal = Math.round(deg);
      tiltEval = scoreRange(
        deg,
        0,
        14,
        0,
        24,
        'Sejajarkan kedua bahu',
        'Sejajarkan kedua bahu',
        'Bahu sejajar seimbang',
      );
    }
    metrics.push({
      id: 'shoulder_level',
      label: 'Kemiringan bahu',
      value: tiltVal,
      unit: '°',
      targetText: '0°–14°',
      ...tiltEval,
    });
  } else if (techniqueId === 'servis_atas') {
    // Dominant overhead hitter arm = RIGHT (left hand tosses upward)
    const wrROk = isVisible(wrR, 0.3);
    const wrLOk = isVisible(wrL, 0.3);
    const useRightAsHit = wrROk || !wrLOk;
    const hitS = useRightAsHit ? POSE_IDX.RIGHT_SHOULDER : POSE_IDX.LEFT_SHOULDER;
    const hitE = useRightAsHit ? POSE_IDX.RIGHT_ELBOW : POSE_IDX.LEFT_ELBOW;
    const hitWIdx = useRightAsHit ? POSE_IDX.RIGHT_WRIST : POSE_IDX.LEFT_WRIST;
    const hitW = pose[hitWIdx];
    const supW = useRightAsHit ? wrL : wrR;

    const armAngle = jointAngleWith3DFallback(
      pose,
      worldPose,
      hitS,
      hitE,
      hitWIdx,
      aspectRatio,
      isFront,
    );
    const armEval = scoreRange(
      armAngle,
      118,
      180,
      90,
      185,
      'Angkat dan buka siku pemukul ke atas',
      'Luruskan sedikit lengan pemukul di atas',
      'Lengan pemukul siap pukul ideal',
    );
    metrics.push({
      id: 'arm_overhead',
      label: 'Siku pemukul',
      value: armAngle !== null ? Math.round(armAngle) : null,
      unit: '°',
      targetText: '118°–180°',
      ...armEval,
      angleTriplet: [hitS, hitE, hitWIdx],
    });

    // Overhead height of hitting wrist relative to shoulder (positive % = above shoulder)
    let hitHVal: number | null = null;
    let hitHEval: { status: MetricStatus; score: number; feedback: string } = {
      status: 'tidak_terlihat',
      score: 0,
      feedback: 'Angkat tangan pemukul di atas bahu',
    };
    if (isVisible(hitW, 0.3) && isVisible(shL) && isVisible(hipL)) {
      const midShY = (shL.y + (shR?.y ?? shL.y)) / 2;
      const midHipY = (hipL.y + (hipR?.y ?? hipL.y)) / 2;
      const torsoLen = Math.max(0.08, Math.abs(midHipY - midShY));
      hitHVal = Math.round(((midShY - hitW.y) / torsoLen) * 100);
      hitHEval = scoreRange(
        hitHVal,
        25,
        125,
        -5,
        150,
        'Angkat tangan kanan lebih tinggi di atas bahu',
        'Sedikit lebih tinggi di atas kepala',
        'Tinggi tangan pukul ideal',
      );
    }
    metrics.push({
      id: 'hit_height',
      label: 'Tinggi pukulan',
      value: hitHVal,
      unit: '%',
      targetText: '25%–125%',
      ...hitHEval,
    });

    // Toss hand height relative to shoulder
    let tossVal: number | null = null;
    let tossEval: { status: MetricStatus; score: number; feedback: string } = {
      status: 'tidak_terlihat',
      score: 0,
      feedback: 'Tampilkan tangan pelambung bola',
    };
    if (isVisible(supW, 0.32) && isVisible(shL) && isVisible(hipL)) {
      const midShY = (shL.y + (shR?.y ?? shL.y)) / 2;
      const midHipY = (hipL.y + (hipR?.y ?? hipL.y)) / 2;
      const torsoLen = Math.max(0.08, Math.abs(midHipY - midShY));
      tossVal = Math.round(((midShY - supW!.y) / torsoLen) * 100);
      tossEval = scoreRange(
        tossVal,
        -25,
        110,
        -60,
        135,
        'Angkat tangan kiri untuk melambungkan bola',
        'Lambungkan bola agak ke atas depan kepala',
        'Tangan pelambung siap baik',
      );
    }
    metrics.push({
      id: 'toss_hand',
      label: 'Tangan pelambung',
      value: tossVal,
      unit: '%',
      targetText: '-25%–110%',
      ...tossEval,
    });

    // Shoulder level balance (safe fallback for cropped webcam frames)
    let tiltVal: number | null = null;
    let tiltEval: { status: MetricStatus; score: number; feedback: string } = {
      status: 'tidak_terlihat',
      score: 0,
      feedback: 'Tampilkan kedua bahu ke kamera',
    };
    if (isVisible(shL) && isVisible(shR)) {
      const dx = Math.abs(shR.x - shL.x) * aspectRatio;
      const dy = Math.abs(shR.y - shL.y);
      tiltVal = Math.round((Math.atan2(dy, Math.max(0.01, dx)) * 180) / Math.PI);
      tiltEval = scoreRange(
        tiltVal,
        0,
        20,
        0,
        32,
        'Jaga bahu tetap seimbang saat servis',
        'Seimbangkan kedua bahu sedikit',
        'Keseimbangan bahu baik',
      );
    }
    metrics.push({
      id: 'shoulder_level',
      label: 'Kemiringan bahu',
      value: tiltVal,
      unit: '°',
      targetText: '0°–20°',
      ...tiltEval,
    });
  } else {
    // servis_bawah
    if (isFront) {
      // Default dominant hitting arm = RIGHT (left hand holds/supports the ball)
      const wrROk = isVisible(wrR, 0.32);
      const wrLOk = isVisible(wrL, 0.32);
      const useRightAsHit = wrROk || !wrLOk;
      const hitS = useRightAsHit ? POSE_IDX.RIGHT_SHOULDER : POSE_IDX.LEFT_SHOULDER;
      const hitE = useRightAsHit ? POSE_IDX.RIGHT_ELBOW : POSE_IDX.LEFT_ELBOW;
      const hitW = useRightAsHit ? POSE_IDX.RIGHT_WRIST : POSE_IDX.LEFT_WRIST;

      const armAngle = jointAngleWith3DFallback(
        pose,
        worldPose,
        hitS,
        hitE,
        hitW,
        aspectRatio,
        true,
      );
      const armEval = scoreRange(
        armAngle,
        142,
        180,
        122,
        185,
        'Luruskan lengan pemukul saat mengayun',
        'Lengan ayun lurus baik',
        'Lengan pemukul lurus ideal',
      );
      metrics.push({
        id: 'arm_swing',
        label: 'Lengan pemukul',
        value: armAngle !== null ? Math.round(armAngle) : null,
        unit: '°',
        targetText: '142°–180°',
        ...armEval,
        angleTriplet: [hitS, hitE, hitW],
      });

      // Support hand height relative to shoulder–hip
      const supW = useRightAsHit ? wrL : wrR;
      let supVal: number | null = null;
      let supEval: { status: MetricStatus; score: number; feedback: string } = {
        status: 'tidak_terlihat',
        score: 0,
        feedback: 'Tampilkan tangan penyangga bola',
      };
      if (isVisible(supW, 0.35) && isVisible(shL) && isVisible(hipL)) {
        const midShY = (shL.y + (shR?.y ?? shL.y)) / 2;
        const midHipY = (hipL.y + (hipR?.y ?? hipL.y)) / 2;
        const torsoLen = Math.max(0.08, Math.abs(midHipY - midShY));
        supVal = Math.round(((supW!.y - midShY) / torsoLen) * 100);
        supEval = scoreRange(
          supVal,
          35,
          105,
          15,
          132,
          'Turunkan tangan penyangga bola ke depan pinggang',
          'Angkat bola sejajar pinggang–dada',
          'Posisi tangan penyangga pas',
        );
      }
      metrics.push({
        id: 'support_hand',
        label: 'Tangan penyangga',
        value: supVal,
        unit: '%',
        targetText: '35%–105%',
        ...supEval,
      });

      // Gate lower-leg checks cleanly so cropped laptop frames never hallucinate knee/ankle angles
      const legsClearlyInFrame =
        isInFrame(pose[hIdx], 0.55) &&
        isInFrame(pose[kIdx], 0.62) &&
        isInFrame(pose[aIdx], 0.68);
      const kneeAngle = legsClearlyInFrame
        ? jointAngleWith3DFallback(
            pose,
            worldPose,
            hIdx,
            kIdx,
            aIdx,
            aspectRatio,
            true,
          )
        : null;
      if (legsClearlyInFrame && kneeAngle !== null) {
        const kneeEval = scoreRange(
          kneeAngle,
          118,
          162,
          100,
          175,
          'Angkat lutut tumpuan sedikit',
          'Tekuk lutut tumpuan agar stabil',
          'Lutut tumpuan stabil',
        );
        metrics.push({
          id: 'knee',
          label: 'Lutut tumpuan',
          value: Math.round(kneeAngle),
          unit: '°',
          targetText: '118°–162°',
          ...kneeEval,
          angleTriplet: [hIdx, kIdx, aIdx],
        });
      } else {
        let tiltVal: number | null = null;
        let tiltEval: { status: MetricStatus; score: number; feedback: string } = {
          status: 'tidak_terlihat',
          score: 0,
          feedback: 'Tampilkan kedua bahu ke kamera',
        };
        if (isVisible(shL) && isVisible(shR)) {
          const dx = Math.abs(shR.x - shL.x) * aspectRatio;
          const dy = Math.abs(shR.y - shL.y);
          tiltVal = Math.round((Math.atan2(dy, Math.max(0.01, dx)) * 180) / Math.PI);
          tiltEval = scoreRange(
            tiltVal,
            0,
            12,
            0,
            22,
            'Sejajarkan kedua bahu',
            'Sejajarkan kedua bahu',
            'Bahu sejajar seimbang',
          );
        }
        metrics.push({
          id: 'shoulder_level',
          label: 'Kesejajaran bahu',
          value: tiltVal,
          unit: '°',
          targetText: '0°–12°',
          ...tiltEval,
        });
      }

      if (isInFrame(ankL, 0.68) && isInFrame(ankR, 0.68) && isVisible(shL) && isVisible(shR)) {
        const shW = Math.max(0.06, Math.abs(shR.x - shL.x) * aspectRatio);
        const ankW = Math.abs(ankR.x - ankL.x) * aspectRatio;
        const stanceVal = Math.round((ankW / shW) * 100);
        const stanceEval = scoreRange(
          stanceVal,
          65,
          145,
          42,
          175,
          'Buka kuda-kuda kaki selebar bahu',
          'Rapatkan sedikit kuda-kuda kaki',
          'Kuda-kuda kaki seimbang',
        );
        metrics.push({
          id: 'stance',
          label: 'Lebar kaki',
          value: stanceVal,
          unit: '%',
          targetText: '65%–145%',
          ...stanceEval,
        });
      }
    } else {
      // Side view
      const kneeAngle = jointAngleWith3DFallback(
        pose,
        worldPose,
        hIdx,
        kIdx,
        aIdx,
        aspectRatio,
        false,
      );
      const kneeEval = scoreRange(
        kneeAngle,
        115,
        158,
        98,
        170,
        'Angkat lutut tumpuan sedikit',
        'Tekuk lutut tumpuan lebih stabil',
        'Lutut tumpuan stabil',
      );
      metrics.push({
        id: 'knee',
        label: 'Lutut tumpuan',
        value: kneeAngle !== null ? Math.round(kneeAngle) : null,
        unit: '°',
        targetText: '115°–158°',
        ...kneeEval,
        angleTriplet: [hIdx, kIdx, aIdx],
      });

      const armAngle = jointAngleWith3DFallback(
        pose,
        worldPose,
        sIdx,
        eIdx,
        wIdx,
        aspectRatio,
        false,
      );
      const armEval = scoreRange(
        armAngle,
        148,
        180,
        130,
        185,
        'Luruskan lengan pemukul saat mengayun',
        'Lengan ayun lurus baik',
        'Lengan ayun ideal',
      );
      metrics.push({
        id: 'arm_swing',
        label: 'Lengan ayun',
        value: armAngle !== null ? Math.round(armAngle) : null,
        unit: '°',
        targetText: '148°–180°',
        ...armEval,
        angleTriplet: [sIdx, eIdx, wIdx],
      });

      const torsoAngle = jointAngleWith3DFallback(
        pose,
        worldPose,
        sIdx,
        hIdx,
        kIdx,
        aspectRatio,
        false,
      );
      const torsoEval = scoreRange(
        torsoAngle,
        105,
        156,
        86,
        172,
        'Badan terlalu membungkuk',
        'Condongkan badan sedikit ke depan',
        'Kecondongan badan pas',
      );
      metrics.push({
        id: 'torso',
        label: 'Sudut badan',
        value: torsoAngle !== null ? Math.round(torsoAngle) : null,
        unit: '°',
        targetText: '105°–156°',
        ...torsoEval,
        angleTriplet: [sIdx, hIdx, kIdx],
      });

      let stanceVal: number | null = null;
      let stanceEval: { status: MetricStatus; score: number; feedback: string } = {
        status: 'tidak_terlihat',
        score: 0,
        feedback: 'Tampilkan kedua kaki sampai mata kaki',
      };
      if (isVisible(ankL) && isVisible(ankR) && isVisible(shoulder) && isVisible(hip)) {
        const torsoLen = Math.max(0.08, Math.abs(hip.y - shoulder.y));
        const stanceRatio = (Math.abs(ankL.x - ankR.x) * aspectRatio) / torsoLen;
        stanceVal = Math.round(stanceRatio * 100);
        stanceEval = scoreRange(
          stanceVal,
          40,
          130,
          22,
          160,
          'Buka langkah kaki depan-belakang',
          'Rapatkan sedikit langkah kaki',
          'Kuda-kuda kaki mantap',
        );
      }
      metrics.push({
        id: 'stance',
        label: 'Bukaan kaki',
        value: stanceVal,
        unit: '%',
        targetText: '40%–130%',
        ...stanceEval,
      });
    }
  }

  // Override metric targets dynamically when the teacher saved a custom photo/video reference pose
  if (referencePose && referencePose.metricTargets) {
    for (let i = 0; i < metrics.length; i++) {
      const m = metrics[i];
      const refVal = referencePose.metricTargets[m.id];
      if (refVal === undefined || m.value === null) continue;

      let idealMin: number;
      let idealMax: number;
      let nearMin: number;
      let nearMax: number;
      let targetText: string;

      if (m.id === 'shoulder_level') {
        idealMin = 0;
        idealMax = Math.max(8, refVal + 8);
        nearMin = 0;
        nearMax = Math.max(16, refVal + 16);
        targetText = `Acuan ≤ ${Math.round(idealMax)}°`;
      } else if (m.unit === '°') {
        idealMin = Math.max(0, refVal - 12);
        idealMax = Math.min(180, refVal + 12);
        nearMin = Math.max(0, refVal - 25);
        nearMax = Math.min(180, refVal + 25);
        targetText = `Acuan ${Math.round(refVal)}°`;
      } else {
        idealMin = refVal - 18;
        idealMax = refVal + 18;
        nearMin = refVal - 34;
        nearMax = refVal + 34;
        targetText = `Acuan ${Math.round(refVal)}%`;
      }

      const rescored = scoreRange(
        m.value,
        idealMin,
        idealMax,
        nearMin,
        nearMax,
        `Sesuaikan ${m.label.toLowerCase()} ke acuan (${Math.round(refVal)}${m.unit})`,
        `Sesuaikan ${m.label.toLowerCase()} ke acuan (${Math.round(refVal)}${m.unit})`,
        `${m.label} sesuai acuan`,
      );
      metrics[i] = { ...m, targetText, ...rescored };
    }
  }

  const visibleMetrics = metrics.filter((m) => m.status !== 'tidak_terlihat');
  const allMissing = visibleMetrics.length === 0;
  const overallScore = allMissing
    ? 0
    : Math.round(visibleMetrics.reduce((sum, m) => sum + m.score, 0) / visibleMetrics.length);
  const status = overallStatusFromScore(overallScore, allMissing);

  const priorityIssue =
    visibleMetrics
      .filter((m) => m.status === 'koreksi')
      .sort((a, b) => a.score - b.score)[0] ??
    visibleMetrics
      .filter((m) => m.status === 'hampir')
      .sort((a, b) => a.score - b.score)[0];

  let primaryFeedback = 'Posisikan tubuh di dalam bingkai kamera';
  if (!allMissing) {
    if (status === 'ideal') {
      primaryFeedback = 'Postur ideal, pertahankan!';
    } else if (priorityIssue) {
      primaryFeedback = priorityIssue.feedback;
    }
  }

  return {
    techniqueId,
    activeSide: side,
    overallScore,
    status,
    metrics,
    primaryFeedback,
    allVisible: visibleMetrics.length === metrics.length,
  };
}

/**
 * Generates synthetic volleyball poses (both FRONT view default and SIDE view optional)
 * for Demo / Simulasi mode.
 */
export function buildDemoPose(
  techniqueId: TechniqueId,
  quality: number,
  phaseSec: number,
  viewAngle: ViewAngle = 'depan',
): PosePoint[] {
  const breathe = Math.sin(phaseSec * 2.1) * 0.006;
  const q = Math.max(0, Math.min(1, quality));
  const lerp = (a: number, b: number) => a + (b - a) * q;

  const pts: PosePoint[] = Array.from({ length: 33 }, () => ({
    x: 0.5,
    y: 0.5,
    visibility: 0.1,
  }));
  const set = (idx: number, x: number, y: number, visibility = 0.98) => {
    pts[idx] = { x, y, visibility };
  };

  if (viewAngle === 'depan') {
    if (
      techniqueId === 'bk_chest_pass' ||
      techniqueId === 'bk_bounce_pass' ||
      techniqueId === 'bk_overhead_pass'
    ) {
      const isOver = techniqueId === 'bk_overhead_pass';
      const isBounce = techniqueId === 'bk_bounce_pass';
      const push = (Math.sin(phaseSec * 2.5) + 1) / 2;
      const shY = lerp(0.31, 0.34) + breathe;
      const hipY = lerp(0.51, 0.55) + breathe;
      const tilt = lerp(0.05, 0);
      const wristY = isOver
        ? lerp(0.34, 0.14 + push * 0.06) + breathe
        : isBounce
          ? lerp(0.46, 0.44 + push * 0.16) + breathe
          : lerp(0.56, 0.42 - push * 0.04) + breathe;
      const elbowY = isOver
        ? lerp(0.40, 0.24 + push * 0.04) + breathe
        : lerp(0.46, 0.44 + (isBounce ? push * 0.06 : 0)) + breathe;
      const wristSpread = lerp(0.14, 0.045 + push * 0.02);
      const elbowSpread = lerp(0.17, isOver ? 0.11 : 0.14 - push * 0.03);

      set(POSE_IDX.NOSE, 0.5, lerp(0.22, 0.24) + breathe);
      set(POSE_IDX.LEFT_SHOULDER, 0.425, shY - tilt);
      set(POSE_IDX.RIGHT_SHOULDER, 0.575, shY + tilt);
      set(POSE_IDX.LEFT_ELBOW, 0.5 - elbowSpread, elbowY - tilt);
      set(POSE_IDX.RIGHT_ELBOW, 0.5 + elbowSpread, elbowY + tilt);
      set(POSE_IDX.LEFT_WRIST, 0.5 - wristSpread, wristY);
      set(POSE_IDX.RIGHT_WRIST, 0.5 + wristSpread, wristY);
      set(POSE_IDX.LEFT_HIP, 0.445, hipY);
      set(POSE_IDX.RIGHT_HIP, 0.555, hipY);
      set(POSE_IDX.LEFT_KNEE, 0.42, 0.72);
      set(POSE_IDX.RIGHT_KNEE, 0.58, 0.72);
      set(POSE_IDX.LEFT_ANKLE, 0.41, 0.89);
      set(POSE_IDX.RIGHT_ANKLE, 0.59, 0.89);
      set(POSE_IDX.LEFT_FOOT_INDEX, 0.39, 0.915);
      set(POSE_IDX.RIGHT_FOOT_INDEX, 0.61, 0.915);
      return pts;
    }

    if (techniqueId === 'bk_dribble') {
      const bounce = Math.sin(phaseSec * 4.4);
      const shY = lerp(0.32, 0.37) + breathe + bounce * 0.006;
      const hipY = lerp(0.52, 0.58) + breathe;
      set(POSE_IDX.NOSE, 0.5, lerp(0.23, 0.27) + breathe);
      set(POSE_IDX.LEFT_SHOULDER, 0.42, shY);
      set(POSE_IDX.RIGHT_SHOULDER, 0.58, shY);
      // Left guard arm protective posture
      set(POSE_IDX.LEFT_ELBOW, 0.35, 0.45 + breathe);
      set(POSE_IDX.LEFT_WRIST, 0.38, 0.41 + breathe);
      // Right dribbling hand bouncing smoothly at waist height
      set(POSE_IDX.RIGHT_ELBOW, 0.63, 0.48 + bounce * 0.025);
      set(POSE_IDX.RIGHT_WRIST, 0.65, 0.58 + bounce * 0.065);
      set(POSE_IDX.LEFT_HIP, 0.44, hipY);
      set(POSE_IDX.RIGHT_HIP, 0.56, hipY);
      set(POSE_IDX.LEFT_KNEE, lerp(0.44, 0.39), lerp(0.71, 0.73));
      set(POSE_IDX.RIGHT_KNEE, lerp(0.56, 0.61), lerp(0.71, 0.73));
      set(POSE_IDX.LEFT_ANKLE, 0.38, 0.89);
      set(POSE_IDX.RIGHT_ANKLE, 0.62, 0.89);
      set(POSE_IDX.LEFT_FOOT_INDEX, 0.36, 0.915);
      set(POSE_IDX.RIGHT_FOOT_INDEX, 0.64, 0.915);
      return pts;
    }

    if (techniqueId === 'bk_shooting' || techniqueId === 'bk_layup') {
      const isLayup = techniqueId === 'bk_layup';
      const lift = (Math.sin(phaseSec * 2.2) + 1) / 2;
      const hop = isLayup ? lift * 0.05 : lift * 0.02;
      const shY = lerp(0.32, 0.34) - hop + breathe;
      const hipY = lerp(0.52, 0.55) - hop + breathe;

      set(POSE_IDX.NOSE, 0.5, lerp(0.22, 0.24) - hop + breathe);
      set(POSE_IDX.LEFT_SHOULDER, 0.425, shY);
      set(POSE_IDX.RIGHT_SHOULDER, 0.575, shY - 0.01);
      // Left guide hand near head
      set(POSE_IDX.LEFT_ELBOW, 0.40, 0.36 - hop + breathe);
      set(POSE_IDX.LEFT_WRIST, 0.49, 0.24 - hop + breathe);
      // Right shooting arm (BEEF aligned under ball -> extend upward)
      set(POSE_IDX.RIGHT_ELBOW, 0.585, lerp(0.43, 0.28 - lift * 0.06) - hop);
      set(POSE_IDX.RIGHT_WRIST, 0.575, lerp(0.40, (isLayup ? 0.11 : 0.16) - lift * 0.06) - hop);
      set(POSE_IDX.LEFT_HIP, 0.445, hipY);
      set(POSE_IDX.RIGHT_HIP, 0.555, hipY);
      set(POSE_IDX.LEFT_KNEE, 0.42, 0.72 - hop * 0.6);
      set(POSE_IDX.RIGHT_KNEE, 0.58, 0.72 - (isLayup ? lift * 0.12 : hop * 0.6));
      set(POSE_IDX.LEFT_ANKLE, 0.41, 0.89 - hop * 0.5);
      set(POSE_IDX.RIGHT_ANKLE, 0.59, 0.89 - (isLayup ? lift * 0.14 : hop * 0.5));
      set(POSE_IDX.LEFT_FOOT_INDEX, 0.39, 0.915 - hop * 0.5);
      set(POSE_IDX.RIGHT_FOOT_INDEX, 0.61, 0.915 - (isLayup ? lift * 0.14 : hop * 0.5));
      return pts;
    }

    if (techniqueId === 'sb_passing_dalam' || techniqueId === 'sb_kontrol_bola' || techniqueId === 'sb_menendang_punggung') {
      const isShoot = techniqueId === 'sb_menendang_punggung';
      const isControl = techniqueId === 'sb_kontrol_bola';
      const kickPulse = Math.max(0, Math.sin(phaseSec * (isShoot ? 2.4 : 2.0)));
      const shY = lerp(0.30, 0.33) + breathe;
      const hipY = lerp(0.51, 0.54) + breathe;
      const tilt = lerp(0.05, 0);
      const stanceSpread = lerp(0.04, isControl ? 0.11 : 0.095);

      set(POSE_IDX.NOSE, 0.5, lerp(0.21, 0.24) + breathe);
      set(POSE_IDX.LEFT_SHOULDER, 0.425, shY - tilt);
      set(POSE_IDX.RIGHT_SHOULDER, 0.575, shY + tilt);
      // Arms opened naturally for balance
      set(POSE_IDX.LEFT_ELBOW, 0.36, 0.44 + breathe);
      set(POSE_IDX.RIGHT_ELBOW, 0.64, 0.44 + breathe);
      set(POSE_IDX.LEFT_WRIST, 0.31, 0.54 + breathe);
      set(POSE_IDX.RIGHT_WRIST, 0.69, 0.54 + breathe);
      set(POSE_IDX.LEFT_HIP, 0.445, hipY);
      set(POSE_IDX.RIGHT_HIP, 0.555, hipY);
      // Support leg (left) bent slightly
      set(POSE_IDX.LEFT_KNEE, lerp(0.45, 0.41), lerp(0.71, 0.72));
      set(POSE_IDX.LEFT_ANKLE, 0.5 - stanceSpread, 0.89);
      set(POSE_IDX.LEFT_FOOT_INDEX, 0.5 - stanceSpread - 0.015, 0.915);
      // Kicking / control leg (right) animates a clean swing
      const kickLift = isControl ? kickPulse * 0.03 : kickPulse * (isShoot ? 0.11 : 0.065);
      const kickOut = isControl ? 0.01 : kickPulse * (isShoot ? 0.03 : 0.04);
      set(POSE_IDX.RIGHT_KNEE, 0.5 + stanceSpread * 0.88, 0.71 - kickLift * 0.45);
      set(POSE_IDX.RIGHT_ANKLE, 0.5 + stanceSpread + kickOut, 0.89 - kickLift);
      set(POSE_IDX.RIGHT_FOOT_INDEX, 0.5 + stanceSpread + kickOut + 0.035, 0.915 - kickLift);
      return pts;
    }

    if (techniqueId === 'sb_sundulan') {
      const nod = Math.sin(phaseSec * 2.5) * 0.018;
      const tilt = lerp(0.05, 0);
      const shY = lerp(0.32, 0.35) + breathe;
      const hipY = lerp(0.53, 0.56) + breathe;
      const wristSpread = lerp(0.08, 0.16);

      set(POSE_IDX.NOSE, lerp(0.56, 0.5) + nod * 0.4, lerp(0.24, 0.25) + nod);
      set(POSE_IDX.LEFT_SHOULDER, 0.425, shY - tilt);
      set(POSE_IDX.RIGHT_SHOULDER, 0.575, shY + tilt);
      set(POSE_IDX.LEFT_ELBOW, 0.37, 0.42 + breathe);
      set(POSE_IDX.RIGHT_ELBOW, 0.63, 0.42 + breathe);
      set(POSE_IDX.LEFT_WRIST, 0.5 - wristSpread, 0.47 + breathe);
      set(POSE_IDX.RIGHT_WRIST, 0.5 + wristSpread, 0.47 + breathe);
      set(POSE_IDX.LEFT_HIP, 0.445, hipY);
      set(POSE_IDX.RIGHT_HIP, 0.555, hipY);
      set(POSE_IDX.LEFT_KNEE, 0.42, 0.73);
      set(POSE_IDX.RIGHT_KNEE, 0.58, 0.73);
      set(POSE_IDX.LEFT_ANKLE, 0.41, 0.89);
      set(POSE_IDX.RIGHT_ANKLE, 0.59, 0.89);
      set(POSE_IDX.LEFT_FOOT_INDEX, 0.39, 0.915);
      set(POSE_IDX.RIGHT_FOOT_INDEX, 0.61, 0.915);
      return pts;
    }

    if (techniqueId === 'sb_lemparan_dalam') {
      const wave = (Math.sin(phaseSec * 2.1) + 1) / 2; // 0 = windup behind head, 1 = forward release
      const shY = lerp(0.34, 0.36) + breathe;
      const hipY = lerp(0.54, 0.56) + breathe;
      const tilt = lerp(0.055, 0);
      const wristY = lerp(0.34, 0.14 + wave * 0.08) + breathe;
      const elbowY = lerp(0.41, 0.24 + wave * 0.03) + breathe;
      const wristSpread = lerp(0.14, 0.048);
      const elbowSpread = lerp(0.15, 0.12);

      set(POSE_IDX.NOSE, 0.5, lerp(0.24, 0.25) + breathe);
      set(POSE_IDX.LEFT_SHOULDER, 0.425, shY - tilt);
      set(POSE_IDX.RIGHT_SHOULDER, 0.575, shY + tilt);
      set(POSE_IDX.LEFT_ELBOW, 0.5 - elbowSpread, elbowY - tilt);
      set(POSE_IDX.RIGHT_ELBOW, 0.5 + elbowSpread, elbowY + tilt);
      set(POSE_IDX.LEFT_WRIST, 0.5 - wristSpread, wristY);
      set(POSE_IDX.RIGHT_WRIST, 0.5 + wristSpread, wristY);
      set(POSE_IDX.LEFT_HIP, 0.445, hipY);
      set(POSE_IDX.RIGHT_HIP, 0.555, hipY);
      set(POSE_IDX.LEFT_KNEE, 0.42, 0.72);
      set(POSE_IDX.RIGHT_KNEE, 0.58, 0.72);
      set(POSE_IDX.LEFT_ANKLE, 0.41, 0.89);
      set(POSE_IDX.RIGHT_ANKLE, 0.59, 0.89 - lerp(0.07, 0));
      set(POSE_IDX.LEFT_FOOT_INDEX, 0.39, 0.915);
      set(POSE_IDX.RIGHT_FOOT_INDEX, 0.61, 0.915 - lerp(0.07, 0));
      return pts;
    }

    if (techniqueId === 'blocking') {
      const hop = Math.max(0, Math.sin(phaseSec * 2.4)) * 0.03;
      const shY = lerp(0.35, 0.34) - hop + breathe;
      const hipY = lerp(0.55, 0.54) - hop + breathe;
      const wristY = lerp(0.38, 0.11) - hop + breathe;
      const elbowY = lerp(0.41, 0.22) - hop + breathe;
      const wristSpread = lerp(0.16, 0.048);
      const elbowSpread = lerp(0.17, 0.088);

      set(POSE_IDX.NOSE, 0.5, lerp(0.24, 0.25) - hop + breathe);
      set(POSE_IDX.LEFT_SHOULDER, 0.425, shY);
      set(POSE_IDX.RIGHT_SHOULDER, 0.575, shY);
      set(POSE_IDX.LEFT_ELBOW, 0.5 - elbowSpread, elbowY);
      set(POSE_IDX.RIGHT_ELBOW, 0.5 + elbowSpread, elbowY);
      set(POSE_IDX.LEFT_WRIST, 0.5 - wristSpread, wristY);
      set(POSE_IDX.RIGHT_WRIST, 0.5 + wristSpread, wristY);
      set(POSE_IDX.LEFT_HIP, 0.445, hipY);
      set(POSE_IDX.RIGHT_HIP, 0.555, hipY);
      set(POSE_IDX.LEFT_KNEE, 0.42, 0.72 - hop * 0.6);
      set(POSE_IDX.RIGHT_KNEE, 0.58, 0.72 - hop * 0.6);
      set(POSE_IDX.LEFT_ANKLE, 0.41, 0.89 - hop * 0.6);
      set(POSE_IDX.RIGHT_ANKLE, 0.59, 0.89 - hop * 0.6);
      set(POSE_IDX.LEFT_FOOT_INDEX, 0.39, 0.915 - hop * 0.6);
      set(POSE_IDX.RIGHT_FOOT_INDEX, 0.61, 0.915 - hop * 0.6);
      return pts;
    }

    if (techniqueId === 'smash') {
      const swing = Math.sin(phaseSec * 2.8);
      const shY = lerp(0.32, 0.35) + breathe;
      const hipY = lerp(0.52, 0.56) + breathe;
      const hitWristY = lerp(0.42, 0.11 + Math.max(0, swing) * 0.11) + breathe;

      set(POSE_IDX.NOSE, 0.5, lerp(0.22, 0.25) + breathe);
      set(POSE_IDX.LEFT_SHOULDER, 0.425, shY + 0.01);
      set(POSE_IDX.RIGHT_SHOULDER, 0.575, shY - 0.015);
      set(POSE_IDX.LEFT_ELBOW, 0.39, lerp(0.40, 0.30) + breathe);
      set(POSE_IDX.LEFT_WRIST, 0.41, lerp(0.42, 0.24) + breathe);
      set(POSE_IDX.RIGHT_ELBOW, 0.615, lerp(0.42, 0.21) + breathe);
      set(POSE_IDX.RIGHT_WRIST, 0.59 + swing * 0.02, hitWristY);
      set(POSE_IDX.LEFT_HIP, 0.445, hipY);
      set(POSE_IDX.RIGHT_HIP, 0.555, hipY);
      set(POSE_IDX.LEFT_KNEE, 0.42, 0.72);
      set(POSE_IDX.RIGHT_KNEE, 0.58, 0.72);
      set(POSE_IDX.LEFT_ANKLE, 0.41, 0.89);
      set(POSE_IDX.RIGHT_ANKLE, 0.59, 0.89);
      set(POSE_IDX.LEFT_FOOT_INDEX, 0.39, 0.915);
      set(POSE_IDX.RIGHT_FOOT_INDEX, 0.61, 0.915);
      return pts;
    }

    if (techniqueId === 'dig') {
      const shY = lerp(0.32, 0.41) + breathe;
      const hipY = lerp(0.51, 0.61) + breathe;
      const wristSpread = lerp(0.14, 0.018);

      set(POSE_IDX.NOSE, 0.5, lerp(0.22, 0.32) + breathe);
      set(POSE_IDX.LEFT_SHOULDER, 0.41, shY);
      set(POSE_IDX.RIGHT_SHOULDER, 0.59, shY);
      set(POSE_IDX.LEFT_ELBOW, lerp(0.36, 0.44), lerp(0.44, 0.52) + breathe);
      set(POSE_IDX.RIGHT_ELBOW, lerp(0.64, 0.56), lerp(0.44, 0.52) + breathe);
      set(POSE_IDX.LEFT_WRIST, 0.5 - wristSpread, lerp(0.43, 0.61) + breathe);
      set(POSE_IDX.RIGHT_WRIST, 0.5 + wristSpread, lerp(0.43, 0.61) + breathe);
      set(POSE_IDX.LEFT_HIP, 0.43, hipY);
      set(POSE_IDX.RIGHT_HIP, 0.57, hipY);
      set(POSE_IDX.LEFT_KNEE, lerp(0.44, 0.37), lerp(0.71, 0.74));
      set(POSE_IDX.RIGHT_KNEE, lerp(0.56, 0.63), lerp(0.71, 0.74));
      set(POSE_IDX.LEFT_ANKLE, lerp(0.43, 0.35), 0.89);
      set(POSE_IDX.RIGHT_ANKLE, lerp(0.57, 0.65), 0.89);
      set(POSE_IDX.LEFT_FOOT_INDEX, 0.33, 0.915);
      set(POSE_IDX.RIGHT_FOOT_INDEX, 0.67, 0.915);
      return pts;
    }

    if (techniqueId === 'sb_kiper') {
      const dive = Math.sin(phaseSec * 1.9);
      const reachX = dive * 0.095;
      const shY = lerp(0.32, 0.38) + breathe;
      const hipY = lerp(0.52, 0.57) + breathe;

      set(POSE_IDX.NOSE, 0.5 + reachX * 0.25, lerp(0.22, 0.29) + breathe);
      set(POSE_IDX.LEFT_SHOULDER, 0.42 + reachX * 0.25, shY);
      set(POSE_IDX.RIGHT_SHOULDER, 0.58 + reachX * 0.25, shY);
      set(POSE_IDX.LEFT_ELBOW, 0.33 + reachX * 0.5, shY + 0.07 - Math.max(0, -dive) * 0.08);
      set(POSE_IDX.RIGHT_ELBOW, 0.67 + reachX * 0.5, shY + 0.07 - Math.max(0, dive) * 0.08);
      set(POSE_IDX.LEFT_WRIST, lerp(0.42, 0.25) + reachX * 0.8, shY + 0.04 - Math.max(0, -dive) * 0.14);
      set(POSE_IDX.RIGHT_WRIST, lerp(0.58, 0.75) + reachX * 0.8, shY + 0.04 - Math.max(0, dive) * 0.14);
      set(POSE_IDX.LEFT_HIP, 0.435, hipY);
      set(POSE_IDX.RIGHT_HIP, 0.565, hipY);
      set(POSE_IDX.LEFT_KNEE, 0.39, 0.73);
      set(POSE_IDX.RIGHT_KNEE, 0.61, 0.73);
      set(POSE_IDX.LEFT_ANKLE, 0.37, 0.89);
      set(POSE_IDX.RIGHT_ANKLE, 0.63, 0.89);
      set(POSE_IDX.LEFT_FOOT_INDEX, 0.35, 0.915);
      set(POSE_IDX.RIGHT_FOOT_INDEX, 0.65, 0.915);
      return pts;
    }

    if (techniqueId === 'sb_dribbling') {
      const zig = Math.sin(phaseSec * 2.8);
      const sway = zig * 0.048;
      const shY = lerp(0.30, 0.35) + breathe;
      const hipY = lerp(0.50, 0.55) + breathe;

      set(POSE_IDX.NOSE, 0.5 + sway, lerp(0.21, 0.26) + breathe);
      set(POSE_IDX.LEFT_SHOULDER, 0.425 + sway, shY);
      set(POSE_IDX.RIGHT_SHOULDER, 0.575 + sway, shY);
      set(POSE_IDX.LEFT_ELBOW, 0.35 + sway, 0.45 + breathe);
      set(POSE_IDX.RIGHT_ELBOW, 0.65 + sway, 0.45 + breathe);
      set(POSE_IDX.LEFT_WRIST, 0.31 + sway, 0.54 + breathe);
      set(POSE_IDX.RIGHT_WRIST, 0.69 + sway, 0.54 + breathe);
      set(POSE_IDX.LEFT_HIP, 0.445 + sway * 0.8, hipY);
      set(POSE_IDX.RIGHT_HIP, 0.555 + sway * 0.8, hipY);
      const leftLift = Math.max(0, -zig) * 0.04;
      const rightLift = Math.max(0, zig) * 0.04;
      set(POSE_IDX.LEFT_KNEE, 0.42 + sway * 0.5, 0.72 - leftLift * 0.5);
      set(POSE_IDX.RIGHT_KNEE, 0.58 + sway * 0.5, 0.72 - rightLift * 0.5);
      set(POSE_IDX.LEFT_ANKLE, 0.42 + sway * 0.6, 0.89 - leftLift);
      set(POSE_IDX.RIGHT_ANKLE, 0.58 + sway * 0.6, 0.89 - rightLift);
      set(POSE_IDX.LEFT_FOOT_INDEX, 0.40 + sway * 0.6, 0.915 - leftLift);
      set(POSE_IDX.RIGHT_FOOT_INDEX, 0.60 + sway * 0.6, 0.915 - rightLift);
      return pts;
    }

    if (techniqueId === 'passing_bawah') {
      const shY = lerp(0.30, 0.34) + breathe;
      const hipY = lerp(0.51, 0.56) + breathe;
      const elbowSpread = lerp(0.145, 0.068);
      const wristSpread = lerp(0.135, 0.015);
      const wristY = lerp(0.38, 0.52) + breathe;
      const elbowY = lerp(0.42, 0.44) + breathe;
      const kneeSpread = lerp(0.055, 0.095);
      const kneeY = lerp(0.71, 0.72);
      const tilt = lerp(0.025, 0);

      set(POSE_IDX.NOSE, 0.5, lerp(0.21, 0.25) + breathe);
      set(POSE_IDX.LEFT_SHOULDER, 0.42, shY - tilt);
      set(POSE_IDX.RIGHT_SHOULDER, 0.58, shY + tilt);
      set(POSE_IDX.LEFT_ELBOW, 0.5 - elbowSpread, elbowY - tilt);
      set(POSE_IDX.RIGHT_ELBOW, 0.5 + elbowSpread, elbowY + tilt);
      set(POSE_IDX.LEFT_WRIST, 0.5 - wristSpread, wristY);
      set(POSE_IDX.RIGHT_WRIST, 0.5 + wristSpread, wristY);
      set(POSE_IDX.LEFT_HIP, 0.44, hipY);
      set(POSE_IDX.RIGHT_HIP, 0.56, hipY);
      set(POSE_IDX.LEFT_KNEE, 0.5 - kneeSpread, kneeY);
      set(POSE_IDX.RIGHT_KNEE, 0.5 + kneeSpread, kneeY);
      set(POSE_IDX.LEFT_ANKLE, 0.405, 0.89);
      set(POSE_IDX.RIGHT_ANKLE, 0.595, 0.89);
      set(POSE_IDX.LEFT_FOOT_INDEX, 0.385, 0.915);
      set(POSE_IDX.RIGHT_FOOT_INDEX, 0.615, 0.915);
      return pts;
    }

    if (techniqueId === 'passing_atas') {
      const tilt = lerp(0.055, 0.0);
      const hipY = lerp(0.51, 0.56) + breathe;
      const kneeSpread = lerp(0.055, 0.085);
      const wristY = lerp(0.36, 0.16) + breathe;
      const elbowY = lerp(0.41, 0.27) + breathe;
      const elbowSpread = lerp(0.11, 0.145);

      set(POSE_IDX.NOSE, 0.5, lerp(0.24, 0.26) + breathe);
      set(POSE_IDX.LEFT_SHOULDER, 0.43, lerp(0.33, 0.36) - tilt + breathe);
      set(POSE_IDX.RIGHT_SHOULDER, 0.57, lerp(0.33, 0.36) + tilt + breathe);
      set(POSE_IDX.LEFT_ELBOW, 0.5 - elbowSpread, elbowY - tilt * 0.5);
      set(POSE_IDX.RIGHT_ELBOW, 0.5 + elbowSpread, elbowY + tilt * 0.5);
      set(POSE_IDX.LEFT_WRIST, 0.46, wristY);
      set(POSE_IDX.RIGHT_WRIST, 0.54, wristY);
      set(POSE_IDX.LEFT_HIP, 0.45, hipY);
      set(POSE_IDX.RIGHT_HIP, 0.55, hipY);
      set(POSE_IDX.LEFT_KNEE, 0.5 - kneeSpread, lerp(0.71, 0.72));
      set(POSE_IDX.RIGHT_KNEE, 0.5 + kneeSpread, lerp(0.71, 0.72));
      set(POSE_IDX.LEFT_ANKLE, 0.43, 0.89);
      set(POSE_IDX.RIGHT_ANKLE, 0.57, 0.89);
      set(POSE_IDX.LEFT_FOOT_INDEX, 0.41, 0.91);
      set(POSE_IDX.RIGHT_FOOT_INDEX, 0.59, 0.91);
      return pts;
    }

    if (techniqueId === 'servis_atas') {
      const swing = Math.sin(phaseSec * 2.0) * 0.025;
      const shY = lerp(0.32, 0.36) + breathe;
      const hipY = lerp(0.52, 0.57) + breathe;
      const ankSpread = lerp(0.04, 0.09);

      set(POSE_IDX.NOSE, 0.5, lerp(0.23, 0.26) + breathe);
      set(POSE_IDX.LEFT_SHOULDER, 0.425, shY);
      set(POSE_IDX.RIGHT_SHOULDER, 0.575, shY - 0.01);
      // Left toss hand reaching upward
      set(POSE_IDX.LEFT_ELBOW, 0.40, lerp(0.36, 0.28) + breathe);
      set(POSE_IDX.LEFT_WRIST, 0.43, lerp(0.35, 0.16) + breathe);
      // Right hitting hand high overhead ready to strike
      set(POSE_IDX.RIGHT_ELBOW, 0.60, lerp(0.39, 0.23) + breathe);
      set(POSE_IDX.RIGHT_WRIST, 0.58 + swing, lerp(0.38, 0.12) + breathe);
      set(POSE_IDX.LEFT_HIP, 0.445, hipY);
      set(POSE_IDX.RIGHT_HIP, 0.555, hipY);
      set(POSE_IDX.LEFT_KNEE, 0.42, 0.72);
      set(POSE_IDX.RIGHT_KNEE, 0.58, 0.72);
      set(POSE_IDX.LEFT_ANKLE, 0.5 - ankSpread, 0.89);
      set(POSE_IDX.RIGHT_ANKLE, 0.5 + ankSpread, 0.89);
      set(POSE_IDX.LEFT_FOOT_INDEX, 0.5 - ankSpread - 0.02, 0.915);
      set(POSE_IDX.RIGHT_FOOT_INDEX, 0.5 + ankSpread + 0.02, 0.915);
      return pts;
    }

    // servis_bawah front view
    const swing = Math.sin(phaseSec * 1.8) * 0.015;
    const shY = lerp(0.31, 0.35) + breathe;
    const hipY = lerp(0.51, 0.55) + breathe;
    const ankSpread = lerp(0.035, 0.088);

    set(POSE_IDX.NOSE, 0.5, lerp(0.22, 0.25) + breathe);
    set(POSE_IDX.LEFT_SHOULDER, 0.425, shY);
    set(POSE_IDX.RIGHT_SHOULDER, 0.575, shY);
    // Support arm (left) holding ball forward-center
    set(POSE_IDX.LEFT_ELBOW, 0.41, lerp(0.38, 0.44) + breathe);
    set(POSE_IDX.LEFT_WRIST, 0.46, lerp(0.34, 0.49) + breathe);
    // Hitting arm (right) swinging low-straight
    set(POSE_IDX.RIGHT_ELBOW, lerp(0.66, 0.605), 0.47 + breathe);
    set(POSE_IDX.RIGHT_WRIST, lerp(0.58, 0.635) + swing, lerp(0.45, 0.60) + breathe);
    set(POSE_IDX.LEFT_HIP, 0.445, hipY);
    set(POSE_IDX.RIGHT_HIP, 0.555, hipY);
    set(POSE_IDX.LEFT_KNEE, 0.42, 0.72);
    set(POSE_IDX.RIGHT_KNEE, 0.58, 0.72);
    set(POSE_IDX.LEFT_ANKLE, 0.5 - ankSpread, 0.89);
    set(POSE_IDX.RIGHT_ANKLE, 0.5 + ankSpread, 0.89);
    set(POSE_IDX.LEFT_FOOT_INDEX, 0.5 - ankSpread - 0.02, 0.915);
    set(POSE_IDX.RIGHT_FOOT_INDEX, 0.5 + ankSpread + 0.02, 0.915);
    return pts;
  }

  // Optional SIDE view demo poses
  if (
    techniqueId === 'bk_chest_pass' ||
    techniqueId === 'bk_bounce_pass' ||
    techniqueId === 'bk_overhead_pass' ||
    techniqueId === 'bk_dribble' ||
    techniqueId === 'bk_shooting' ||
    techniqueId === 'bk_layup'
  ) {
    const push = (Math.sin(phaseSec * 2.4) + 1) / 2;
    const isOver = techniqueId === 'bk_overhead_pass';
    const isShoot = techniqueId === 'bk_shooting' || techniqueId === 'bk_layup';
    const isDrib = techniqueId === 'bk_dribble';
    const hipX = 0.46;
    const hipY = lerp(0.52, isDrib ? 0.58 : 0.55) + breathe;
    const shoulderX = 0.47;
    const shoulderY = lerp(0.32, isDrib ? 0.38 : 0.35) + breathe;
    const handX = shoulderX + (isDrib ? 0.14 : isShoot ? 0.08 + push * 0.05 : isOver ? 0.02 + push * 0.16 : 0.11 + push * 0.14);
    const handY = isOver
      ? shoulderY - 0.19 + push * 0.05
      : isShoot
        ? shoulderY - 0.14 - push * 0.1
        : isDrib
          ? shoulderY + 0.2 + Math.sin(phaseSec * 4.4) * 0.06
          : shoulderY + 0.09 + (techniqueId === 'bk_bounce_pass' ? push * 0.12 : 0);

    set(POSE_IDX.NOSE, shoulderX + 0.03, shoulderY - 0.10);
    set(POSE_IDX.LEFT_SHOULDER, shoulderX - 0.015, shoulderY);
    set(POSE_IDX.RIGHT_SHOULDER, shoulderX + 0.015, shoulderY);
    set(POSE_IDX.LEFT_ELBOW, shoulderX + 0.06, isOver ? shoulderY - 0.1 : shoulderY + 0.08);
    set(POSE_IDX.RIGHT_ELBOW, shoulderX + 0.07, isOver ? shoulderY - 0.1 : shoulderY + 0.08);
    set(POSE_IDX.LEFT_WRIST, handX - 0.01, handY);
    set(POSE_IDX.RIGHT_WRIST, handX + 0.01, handY);
    set(POSE_IDX.LEFT_HIP, hipX - 0.01, hipY);
    set(POSE_IDX.RIGHT_HIP, hipX + 0.01, hipY);
    set(POSE_IDX.LEFT_KNEE, 0.50, 0.72);
    set(POSE_IDX.RIGHT_KNEE, 0.44, 0.72);
    set(POSE_IDX.LEFT_ANKLE, 0.51, 0.89);
    set(POSE_IDX.RIGHT_ANKLE, 0.43, 0.89);
    set(POSE_IDX.LEFT_FOOT_INDEX, 0.55, 0.91);
    set(POSE_IDX.RIGHT_FOOT_INDEX, 0.47, 0.91);
  } else if (techniqueId === 'sb_passing_dalam' || techniqueId === 'sb_kontrol_bola' || techniqueId === 'sb_menendang_punggung') {
    const isShoot = techniqueId === 'sb_menendang_punggung';
    const swing = Math.sin(phaseSec * (isShoot ? 2.5 : 2.0));
    const hipX = 0.46;
    const hipY = lerp(0.51, 0.55) + breathe;
    const shoulderX = lerp(0.42, 0.49);
    const shoulderY = lerp(0.32, 0.36) + breathe;

    set(POSE_IDX.NOSE, shoulderX + 0.03, shoulderY - 0.10);
    set(POSE_IDX.LEFT_SHOULDER, shoulderX - 0.015, shoulderY);
    set(POSE_IDX.RIGHT_SHOULDER, shoulderX + 0.015, shoulderY);
    set(POSE_IDX.LEFT_ELBOW, shoulderX - 0.07, shoulderY + 0.09);
    set(POSE_IDX.LEFT_WRIST, shoulderX - 0.11, shoulderY + 0.18);
    set(POSE_IDX.RIGHT_ELBOW, shoulderX + 0.06, shoulderY + 0.09);
    set(POSE_IDX.RIGHT_WRIST, shoulderX + 0.11, shoulderY + 0.16);
    set(POSE_IDX.LEFT_HIP, hipX - 0.01, hipY);
    set(POSE_IDX.RIGHT_HIP, hipX + 0.01, hipY);
    // Support leg left
    set(POSE_IDX.LEFT_KNEE, lerp(0.46, 0.51), 0.72);
    set(POSE_IDX.LEFT_ANKLE, 0.47, 0.89);
    set(POSE_IDX.LEFT_FOOT_INDEX, 0.52, 0.91);
    // Kicking leg right swings front-back
    const footX = 0.46 + swing * (isShoot ? 0.16 : 0.1);
    const footY = 0.88 - Math.abs(swing) * (isShoot ? 0.09 : 0.04);
    set(POSE_IDX.RIGHT_KNEE, 0.46 + swing * 0.08, 0.72 - Math.max(0, swing) * 0.04);
    set(POSE_IDX.RIGHT_ANKLE, footX, footY);
    set(POSE_IDX.RIGHT_FOOT_INDEX, footX + 0.045, footY + 0.02);
  } else if (techniqueId === 'sb_sundulan') {
    const nod = Math.sin(phaseSec * 2.5) * 0.028;
    const hipX = 0.47;
    const hipY = lerp(0.52, 0.56) + breathe;
    const shoulderX = 0.47 + nod * 0.5;
    const shoulderY = lerp(0.32, 0.36) + breathe;
    set(POSE_IDX.NOSE, shoulderX + 0.04 + nod, shoulderY - 0.10);
    set(POSE_IDX.LEFT_SHOULDER, shoulderX - 0.015, shoulderY);
    set(POSE_IDX.RIGHT_SHOULDER, shoulderX + 0.015, shoulderY);
    set(POSE_IDX.LEFT_ELBOW, shoulderX - 0.07, shoulderY + 0.09);
    set(POSE_IDX.LEFT_WRIST, shoulderX - 0.1, shoulderY + 0.17);
    set(POSE_IDX.RIGHT_ELBOW, shoulderX + 0.06, shoulderY + 0.09);
    set(POSE_IDX.RIGHT_WRIST, shoulderX + 0.1, shoulderY + 0.17);
    set(POSE_IDX.LEFT_HIP, hipX - 0.01, hipY);
    set(POSE_IDX.RIGHT_HIP, hipX + 0.01, hipY);
    set(POSE_IDX.LEFT_KNEE, 0.50, 0.73);
    set(POSE_IDX.RIGHT_KNEE, 0.44, 0.73);
    set(POSE_IDX.LEFT_ANKLE, 0.52, 0.89);
    set(POSE_IDX.RIGHT_ANKLE, 0.42, 0.89);
    set(POSE_IDX.LEFT_FOOT_INDEX, 0.56, 0.91);
    set(POSE_IDX.RIGHT_FOOT_INDEX, 0.46, 0.91);
  } else if (techniqueId === 'sb_lemparan_dalam') {
    const wave = (Math.sin(phaseSec * 2.1) + 1) / 2;
    const hipX = 0.47;
    const hipY = lerp(0.53, 0.56) + breathe;
    const lean = -0.055 + wave * 0.105;
    const shoulderX = hipX + lean;
    const shoulderY = lerp(0.33, 0.36) + breathe;
    const handX = shoulderX + lerp(-0.04, -0.07 + wave * 0.19);
    const handY = shoulderY - lerp(0.02, 0.21 - wave * 0.09);

    set(POSE_IDX.NOSE, shoulderX + 0.03, shoulderY - 0.10);
    set(POSE_IDX.LEFT_SHOULDER, shoulderX - 0.015, shoulderY);
    set(POSE_IDX.RIGHT_SHOULDER, shoulderX + 0.015, shoulderY);
    set(POSE_IDX.LEFT_ELBOW, shoulderX - 0.02 + wave * 0.08, shoulderY - 0.11 + wave * 0.04);
    set(POSE_IDX.RIGHT_ELBOW, shoulderX + 0.01 + wave * 0.08, shoulderY - 0.11 + wave * 0.04);
    set(POSE_IDX.LEFT_WRIST, handX - 0.01, handY);
    set(POSE_IDX.RIGHT_WRIST, handX + 0.01, handY);
    set(POSE_IDX.LEFT_HIP, hipX - 0.01, hipY);
    set(POSE_IDX.RIGHT_HIP, hipX + 0.01, hipY);
    set(POSE_IDX.LEFT_KNEE, 0.51, 0.72);
    set(POSE_IDX.RIGHT_KNEE, 0.43, 0.72);
    set(POSE_IDX.LEFT_ANKLE, 0.53, 0.89);
    set(POSE_IDX.RIGHT_ANKLE, 0.40, 0.89 - lerp(0.06, 0));
    set(POSE_IDX.LEFT_FOOT_INDEX, 0.57, 0.91);
    set(POSE_IDX.RIGHT_FOOT_INDEX, 0.44, 0.91 - lerp(0.06, 0));
  } else if (techniqueId === 'blocking' || techniqueId === 'smash') {
    const isSmash = techniqueId === 'smash';
    const hipX = 0.47;
    const hipY = lerp(0.51, 0.55) + breathe;
    const shoulderX = 0.47;
    const shoulderY = lerp(0.32, 0.35) + breathe;
    const swing = isSmash ? Math.sin(phaseSec * 2.8) * 0.05 : 0;
    set(POSE_IDX.NOSE, shoulderX + 0.03, shoulderY - 0.10);
    set(POSE_IDX.LEFT_SHOULDER, shoulderX - 0.015, shoulderY);
    set(POSE_IDX.RIGHT_SHOULDER, shoulderX + 0.015, shoulderY);
    set(POSE_IDX.LEFT_ELBOW, shoulderX + (isSmash ? 0.07 : 0.03), shoulderY - (isSmash ? 0.08 : 0.12));
    set(POSE_IDX.LEFT_WRIST, shoulderX + (isSmash ? 0.11 : 0.05), shoulderY - (isSmash ? 0.14 : 0.24));
    set(POSE_IDX.RIGHT_ELBOW, shoulderX + 0.02, shoulderY - 0.12);
    set(POSE_IDX.RIGHT_WRIST, shoulderX + 0.06 + swing, shoulderY - 0.24 + Math.max(0, swing));
    set(POSE_IDX.LEFT_HIP, hipX - 0.01, hipY);
    set(POSE_IDX.RIGHT_HIP, hipX + 0.01, hipY);
    set(POSE_IDX.LEFT_KNEE, 0.49, 0.72);
    set(POSE_IDX.RIGHT_KNEE, 0.45, 0.72);
    set(POSE_IDX.LEFT_ANKLE, 0.49, 0.89);
    set(POSE_IDX.RIGHT_ANKLE, 0.44, 0.89);
    set(POSE_IDX.LEFT_FOOT_INDEX, 0.53, 0.91);
    set(POSE_IDX.RIGHT_FOOT_INDEX, 0.48, 0.91);
  } else if (techniqueId === 'dig' || techniqueId === 'sb_kiper' || techniqueId === 'sb_dribbling') {
    const hipX = 0.45;
    const hipY = lerp(0.52, 0.60) + breathe;
    const shoulderX = lerp(0.46, 0.52);
    const shoulderY = lerp(0.32, 0.41) + breathe;
    const isDribble = techniqueId === 'sb_dribbling';
    const step = isDribble ? Math.sin(phaseSec * 2.8) * 0.06 : 0;
    set(POSE_IDX.NOSE, shoulderX + 0.03, shoulderY - 0.10);
    set(POSE_IDX.LEFT_SHOULDER, shoulderX - 0.015, shoulderY);
    set(POSE_IDX.RIGHT_SHOULDER, shoulderX + 0.015, shoulderY);
    set(POSE_IDX.LEFT_ELBOW, shoulderX + 0.07, shoulderY + 0.10);
    set(POSE_IDX.RIGHT_ELBOW, shoulderX + 0.08, shoulderY + 0.10);
    set(POSE_IDX.LEFT_WRIST, shoulderX + 0.16, shoulderY + 0.18);
    set(POSE_IDX.RIGHT_WRIST, shoulderX + 0.17, shoulderY + 0.18);
    set(POSE_IDX.LEFT_HIP, hipX - 0.01, hipY);
    set(POSE_IDX.RIGHT_HIP, hipX + 0.01, hipY);
    set(POSE_IDX.LEFT_KNEE, 0.50, 0.74);
    set(POSE_IDX.RIGHT_KNEE, 0.44, 0.74);
    set(POSE_IDX.LEFT_ANKLE, 0.48 + step, 0.89);
    set(POSE_IDX.RIGHT_ANKLE, 0.43 - step, 0.89);
    set(POSE_IDX.LEFT_FOOT_INDEX, 0.52 + step, 0.91);
    set(POSE_IDX.RIGHT_FOOT_INDEX, 0.47 - step, 0.91);
  } else if (techniqueId === 'passing_bawah') {
    const hipX = 0.44;
    const hipY = lerp(0.51, 0.56) + breathe;
    const shoulderX = lerp(0.45, 0.51);
    const shoulderY = lerp(0.31, 0.37) + breathe;
    const elbowX = lerp(0.55, 0.61);
    const elbowY = lerp(0.42, 0.46) + breathe;
    const wristX = lerp(0.60, 0.71);
    const wristY = lerp(0.35, 0.55) + breathe;
    const kneeX = lerp(0.45, 0.51);
    const kneeY = lerp(0.71, 0.72);
    const ankleX = 0.45;
    const ankleY = 0.89;

    set(POSE_IDX.NOSE, shoulderX + 0.03, shoulderY - 0.11);
    set(POSE_IDX.LEFT_SHOULDER, shoulderX - 0.015, shoulderY - 0.005);
    set(POSE_IDX.RIGHT_SHOULDER, shoulderX + 0.015, shoulderY + 0.005);
    set(POSE_IDX.LEFT_ELBOW, elbowX - 0.015, elbowY - 0.005);
    set(POSE_IDX.RIGHT_ELBOW, elbowX + 0.015, elbowY + 0.005);
    set(POSE_IDX.LEFT_WRIST, wristX - 0.01, wristY - 0.004);
    set(POSE_IDX.RIGHT_WRIST, wristX + 0.01, wristY + 0.004);
    set(POSE_IDX.LEFT_HIP, hipX - 0.01, hipY);
    set(POSE_IDX.RIGHT_HIP, hipX + 0.01, hipY + 0.006);
    set(POSE_IDX.LEFT_KNEE, kneeX - 0.01, kneeY);
    set(POSE_IDX.RIGHT_KNEE, kneeX + 0.01, kneeY + 0.006);
    set(POSE_IDX.LEFT_ANKLE, ankleX - 0.015, ankleY);
    set(POSE_IDX.RIGHT_ANKLE, ankleX + 0.015, ankleY);
    set(POSE_IDX.LEFT_FOOT_INDEX, ankleX + 0.035, ankleY + 0.015);
    set(POSE_IDX.RIGHT_FOOT_INDEX, ankleX + 0.055, ankleY + 0.015);
  } else if (techniqueId === 'passing_atas') {
    const hipX = 0.47;
    const hipY = lerp(0.51, 0.56) + breathe;
    const shoulderX = lerp(0.46, 0.50);
    const shoulderY = lerp(0.32, 0.36) + breathe;
    set(POSE_IDX.NOSE, shoulderX + 0.025, shoulderY - 0.1);
    set(POSE_IDX.LEFT_SHOULDER, shoulderX - 0.01, shoulderY);
    set(POSE_IDX.RIGHT_SHOULDER, shoulderX + 0.01, shoulderY);
    set(POSE_IDX.LEFT_ELBOW, shoulderX + 0.06, lerp(0.37, 0.27) + breathe);
    set(POSE_IDX.RIGHT_ELBOW, shoulderX + 0.07, lerp(0.37, 0.27) + breathe);
    set(POSE_IDX.LEFT_WRIST, shoulderX + 0.04, lerp(0.36, 0.17) + breathe);
    set(POSE_IDX.RIGHT_WRIST, shoulderX + 0.05, lerp(0.36, 0.17) + breathe);
    set(POSE_IDX.LEFT_HIP, hipX - 0.01, hipY);
    set(POSE_IDX.RIGHT_HIP, hipX + 0.01, hipY);
    set(POSE_IDX.LEFT_KNEE, lerp(0.48, 0.52), 0.72);
    set(POSE_IDX.RIGHT_KNEE, lerp(0.49, 0.53), 0.72);
    set(POSE_IDX.LEFT_ANKLE, 0.46, 0.89);
    set(POSE_IDX.RIGHT_ANKLE, 0.48, 0.89);
    set(POSE_IDX.LEFT_FOOT_INDEX, 0.51, 0.91);
    set(POSE_IDX.RIGHT_FOOT_INDEX, 0.53, 0.91);
  } else if (techniqueId === 'servis_atas') {
    const hipX = 0.46;
    const hipY = lerp(0.52, 0.56) + breathe;
    const shoulderX = lerp(0.45, 0.49);
    const shoulderY = lerp(0.33, 0.36) + breathe;
    const swing = Math.sin(phaseSec * 1.9) * 0.035;

    set(POSE_IDX.NOSE, shoulderX + 0.025, shoulderY - 0.10);
    set(POSE_IDX.LEFT_SHOULDER, shoulderX - 0.015, shoulderY);
    set(POSE_IDX.RIGHT_SHOULDER, shoulderX + 0.015, shoulderY - 0.01);
    set(POSE_IDX.LEFT_ELBOW, shoulderX + 0.08, lerp(0.36, 0.25) + breathe);
    set(POSE_IDX.LEFT_WRIST, shoulderX + 0.12, lerp(0.34, 0.14) + breathe);
    set(POSE_IDX.RIGHT_ELBOW, shoulderX - 0.01, lerp(0.38, 0.22) + breathe);
    set(POSE_IDX.RIGHT_WRIST, shoulderX + 0.03 + swing, lerp(0.36, 0.11) + breathe);
    set(POSE_IDX.LEFT_HIP, hipX - 0.01, hipY);
    set(POSE_IDX.RIGHT_HIP, hipX + 0.01, hipY);
    set(POSE_IDX.LEFT_KNEE, lerp(0.48, 0.54), 0.72);
    set(POSE_IDX.RIGHT_KNEE, lerp(0.45, 0.41), 0.73);
    set(POSE_IDX.LEFT_ANKLE, lerp(0.48, 0.56), 0.89);
    set(POSE_IDX.RIGHT_ANKLE, lerp(0.43, 0.36), 0.89);
    set(POSE_IDX.LEFT_FOOT_INDEX, lerp(0.52, 0.61), 0.91);
    set(POSE_IDX.RIGHT_FOOT_INDEX, lerp(0.47, 0.41), 0.91);
  } else {
    const hipX = 0.46;
    const hipY = lerp(0.51, 0.55) + breathe;
    const shoulderX = lerp(0.44, 0.51);
    const shoulderY = lerp(0.32, 0.36) + breathe;
    const swing = Math.sin(phaseSec * 1.6) * 0.04;
    const elbowX = lerp(0.41, 0.44) + swing * 0.5;
    const elbowY = lerp(0.45, 0.49) + breathe;
    const wristX = lerp(0.48, 0.41) + swing;
    const wristY = lerp(0.41, 0.62) + breathe;

    set(POSE_IDX.NOSE, shoulderX + 0.03, shoulderY - 0.11);
    set(POSE_IDX.LEFT_SHOULDER, shoulderX - 0.015, shoulderY - 0.005);
    set(POSE_IDX.RIGHT_SHOULDER, shoulderX + 0.015, shoulderY + 0.005);
    set(POSE_IDX.RIGHT_ELBOW, elbowX, elbowY);
    set(POSE_IDX.RIGHT_WRIST, wristX, wristY);
    set(POSE_IDX.LEFT_ELBOW, shoulderX + 0.07, shoulderY + 0.1);
    set(POSE_IDX.LEFT_WRIST, shoulderX + 0.15, shoulderY + 0.12);
    set(POSE_IDX.LEFT_HIP, hipX - 0.01, hipY);
    set(POSE_IDX.RIGHT_HIP, hipX + 0.01, hipY);
    set(POSE_IDX.LEFT_KNEE, lerp(0.48, 0.55), 0.72);
    set(POSE_IDX.RIGHT_KNEE, lerp(0.45, 0.40), 0.73);
    set(POSE_IDX.LEFT_ANKLE, lerp(0.48, 0.56), 0.89);
    set(POSE_IDX.RIGHT_ANKLE, lerp(0.43, 0.34), 0.89);
    set(POSE_IDX.LEFT_FOOT_INDEX, lerp(0.52, 0.61), 0.91);
    set(POSE_IDX.RIGHT_FOOT_INDEX, lerp(0.47, 0.39), 0.91);
  }

  return pts;
}
