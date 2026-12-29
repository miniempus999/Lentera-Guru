import type { QuizQuestion, TechniqueId } from '../types/pjok';

const STORAGE_KEY = 'volitrack_pjok_quiz_bank_v1';

export const DEFAULT_QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'pb-1',
    techniqueId: 'passing_bawah',
    prompt: 'Bagian lengan manakah yang paling tepat untuk memantulkan bola saat passing bawah?',
    options: [
      'Telapak tangan terbuka',
      'Lengan bawah tepat di atas pergelangan tangan',
      'Siku yang ditekuk',
      'Ujung jari-jari tangan',
    ],
    correctIndex: 1,
    explanation: 'Perkenaan di bagian dalam lengan bawah (di atas pergelangan) membuat pantulan datar dan terkendali.',
  },
  {
    id: 'pb-2',
    techniqueId: 'passing_bawah',
    prompt: 'Bagaimana posisi kedua siku yang benar saat melakukan perkenaan bola passing bawah?',
    options: [
      'Lurus terkunci rapat di depan badan',
      'Ditekuk 90° agar empuk',
      'Salah satu siku ditekuk',
      'Ditarik tinggi di atas kepala',
    ],
    correctIndex: 0,
    explanation: 'Kedua siku harus lurus dan terkunci agar bidang pantul bola rata dan tidak melenceng.',
  },
  {
    id: 'pb-3',
    techniqueId: 'passing_bawah',
    prompt: 'Mengapa kedua lutut perlu ditekuk saat menerima bola passing bawah?',
    options: [
      'Agar badan terlihat lebih pendek',
      'Supaya bola memantul ke belakang',
      'Sebagai kuda-kuda stabil dan sumber dorongan ke atas',
      'Agar tangan tidak perlu digerakkan',
    ],
    correctIndex: 2,
    explanation: 'Dorongan kaki dan lutut membantu arah bola melambung halus ke depan.',
  },
  {
    id: 'pa-1',
    techniqueId: 'passing_atas',
    prompt: 'Di manakah posisi tangan yang benar saat bersiap menerima bola passing atas?',
    options: [
      'Di depan dada rapat',
      'Di atas / sedikit di depan dahi membentuk mangkuk',
      'Di samping pinggang',
      'Di bawah lutut',
    ],
    correctIndex: 1,
    explanation: 'Tangan di atas dahi memudahkan pandangan ke bola sekaligus dorongan jari yang simetris.',
  },
  {
    id: 'pa-2',
    techniqueId: 'passing_atas',
    prompt: 'Bagian tangan yang digunakan untuk mendorong bola pada passing atas adalah...',
    options: [
      'Seluruh telapak tangan',
      'Punggung tangan',
      'Ruas ujung jari-jari tangan yang lentur',
      'Pergelangan tangan',
    ],
    correctIndex: 2,
    explanation: 'Dorongan memakai jari-jari tangan menghasilkan umpan halus tanpa memukul keras.',
  },
  {
    id: 'sb-1',
    techniqueId: 'servis_bawah',
    prompt: 'Bagi pemain bertangan kanan, tangan manakah yang memegang/menyangga bola sebelum servis bawah?',
    options: [
      'Tangan kanan',
      'Tangan kiri di depan pinggang–dada',
      'Kedua tangan di atas kepala',
      'Bola diletakkan di lantai',
    ],
    correctIndex: 1,
    explanation: 'Tangan non-dominan (kiri) menyangga bola, sementara tangan kanan mengayun dari bawah untuk memukul.',
  },
  {
    id: 'sb-2',
    techniqueId: 'servis_bawah',
    prompt: 'Bagaimana arah ayunan lengan pemukul pada servis bawah agar bola melewati net?',
    options: [
      'Dari bawah belakang ke depan atas dengan lengan lurus',
      'Dari atas kepala ke bawah lantai',
      'Memutar ke samping kanan',
      'Ditahan diam di depan perut',
    ],
    correctIndex: 0,
    explanation: 'Ayunan lurus dari bawah ke depan atas menghasilkan tenaga cukup agar bola melambung melintasi net.',
  },
  {
    id: 'sa-1',
    techniqueId: 'servis_atas',
    prompt: 'Saat melakukan servis atas, ke manakah bola sebaiknya dilambungkan sebelum dipukul?',
    options: [
      'Tinggi tepat di belakang kepala',
      'Lurus ke atas agak di depan atas kepala/bahu pemukul',
      'Rendah sejajar lutut',
      'Jauh ke samping kiri badan',
    ],
    correctIndex: 1,
    explanation: 'Lambungan lurus agak di depan atas kepala memudahkan pukulan tepat saat lengan mencapai jangkauan tertinggi.',
  },
  {
    id: 'sa-2',
    techniqueId: 'servis_atas',
    prompt: 'Bagian tangan yang digunakan untuk memukul bola pada servis atas adalah...',
    options: [
      'Pergelangan tangan dalam',
      'Punggung tangan',
      'Telapak tangan terbuka dengan jari-jari rapat',
      'Ujung siku yang ditekuk',
    ],
    correctIndex: 2,
    explanation: 'Telapak tangan terbuka dengan jari rapat membuat arah dan tenaga pukulan servis atas lebih terarah dan kuat.',
  },
  // === Default Bank Soal Sepak Bola ===
  {
    id: 'sb-pd-1',
    techniqueId: 'sb_passing_dalam',
    prompt: 'Bagian kaki manakah yang paling tepat untuk melakukan umpan pendek akurat dalam sepak bola?',
    options: [
      'Ujung jari kaki',
      'Kaki bagian dalam (sisi lengkung dalam)',
      'Tumit kaki belakang',
      'Bagian luar betis',
    ],
    correctIndex: 1,
    explanation: 'Kaki bagian dalam memiliki bidang sentuh lebar sehingga arah passing datar lebih terkendali dan akurat.',
  },
  {
    id: 'sb-pd-2',
    techniqueId: 'sb_passing_dalam',
    prompt: 'Di manakah posisi kaki tumpuan yang benar saat melakukan passing kaki dalam?',
    options: [
      'Jauh di belakang bola',
      'Di samping bola dengan lutut sedikit ditekuk',
      'Di depan bola menghadap gawang sendiri',
      'Mengangkat tinggi di udara',
    ],
    correctIndex: 1,
    explanation: 'Kaki tumpuan di samping bola dengan lutut sedikit ditekuk menjaga keseimbangan dan arah tendangan.',
  },
  {
    id: 'sb-kb-1',
    techniqueId: 'sb_kontrol_bola',
    prompt: 'Apa tujuan menarik kaki sedikit ke belakang saat mengontrol bola datar yang datang?',
    options: [
      'Agar bola terpantul jauh ke lawan',
      'Untuk meredam laju bola agar berhenti dekat kaki',
      'Supaya wasit menghentikan permainan',
      'Agar bola melambung tinggi di atas kepala',
    ],
    correctIndex: 1,
    explanation: 'Gerakan menarik kaki meredam energi bola sehingga bola mudah dikuasai untuk aksi berikutnya.',
  },
  {
    id: 'sb-kb-2',
    techniqueId: 'sb_kontrol_bola',
    prompt: 'Sikap kedua lutut yang ideal ketika bersiap menerima atau menghentikan bola adalah...',
    options: [
      'Lurus kaku terkunci',
      'Ditekuk lentur dengan kaki selebar bahu',
      'Berdiri dengan satu kaki di atas lutut',
      'Rapat menempel tanpa jarak',
    ],
    correctIndex: 1,
    explanation: 'Lutut yang lentur menurunkan pusat gravitasi sehingga siswa mudah menyesuaikan arah datangnya bola.',
  },
  {
    id: 'sb-mp-1',
    techniqueId: 'sb_menendang_punggung',
    prompt: 'Agar tendangan keras ke gawang tidak melambung jauh di atas mistar, bagaimana posisi badan saat menendang?',
    options: [
      'Condong jauh ke belakang',
      'Sedikit condong ke depan menghadap bola',
      'Duduk miring ke samping',
      'Menengadah ke langit',
    ],
    correctIndex: 1,
    explanation: 'Condong sedikit ke depan membuat lintasan bola lebih datar, terarah, dan bertenaga menuju gawang.',
  },
  {
    id: 'sb-mp-2',
    techniqueId: 'sb_menendang_punggung',
    prompt: 'Bagian kaki manakah yang umum dipakai untuk menghasilkan tendangan keras jarak jauh (shooting)?',
    options: [
      'Punggung kaki (kura-kura kaki)',
      'Telapak kaki bawah',
      'Tumit bagian belakang',
      'Pergelangan kaki samping',
    ],
    correctIndex: 0,
    explanation: 'Punggung kaki menghasilkan tenaga maksimal dan lintasan lurus saat melakukan shooting ke gawang.',
  },
  {
    id: 'sb-sd-1',
    techniqueId: 'sb_sundulan',
    prompt: 'Bagian kepala manakah yang paling tepat dan aman untuk menyundul bola?',
    options: [
      'Ubun-ubun / puncak kepala',
      'Dahi (kening bagian depan)',
      'Bagian belakang kepala',
      'Telinga samping',
    ],
    correctIndex: 1,
    explanation: 'Dahi adalah bagian terkuat sehingga aman dari cedera sekaligus memudahkan mengarahkan bola.',
  },
  {
    id: 'sb-sd-2',
    techniqueId: 'sb_sundulan',
    prompt: 'Bagaimana sikap mata dan bahu yang benar saat akan menyundul bola?',
    options: [
      'Menutup mata rapat dan bahu miring',
      'Mata terbuka mengikuti bola dengan bahu sejajar stabil',
      'Menoleh ke belakang sebelum bola tiba',
      'Mengangkat kedua tangan menutup wajah',
    ],
    correctIndex: 1,
    explanation: 'Mata tetap terbuka membantu ketepatan timing kontak dahi dengan bola dan menjaga keamanan.',
  },
  {
    id: 'sb-ld-1',
    techniqueId: 'sb_lemparan_dalam',
    prompt: 'Bagaimanakah posisi kedua kaki yang sah saat melakukan lemparan ke dalam (throw-in)?',
    options: [
      'Melompat tinggi di udara',
      'Kedua kaki menapak di tanah pada atau di belakang garis samping',
      'Satu kaki diangkat ke belakang lutut',
      'Berdiri di tengah kotak penalti',
    ],
    correctIndex: 1,
    explanation: 'Saat melepas bola, kedua kaki harus tetap menyentuh tanah di garis samping atau di luar lapangan.',
  },
  {
    id: 'sb-ld-2',
    techniqueId: 'sb_lemparan_dalam',
    prompt: 'Dari manakah bola wajib diayunkan saat melakukan lemparan ke dalam sepak bola?',
    options: [
      'Dari bawah pinggang menggunakan satu tangan',
      'Dari belakang lalu melewati atas kepala menggunakan kedua tangan bersama',
      'Dari samping bahu kanan saja',
      'Dipantulkan ke tanah terlebih dahulu',
    ],
    correctIndex: 1,
    explanation: 'Throw-in yang sah wajib memakai kedua tangan bersamaan dari belakang dan melewati atas kepala.',
  },
  {
    id: 'vb-blk-1',
    techniqueId: 'blocking',
    prompt: 'Bagaimana posisi kedua lengan yang benar saat melakukan blocking di atas net?',
    options: [
      'Lurus tinggi di atas kepala dengan jari-jari dibuka rapat menutup jalur smash',
      'Ditekuk di depan dada',
      'Satu tangan di belakang punggung',
      'Mengayun rendah ke lantai',
    ],
    correctIndex: 0,
    explanation: 'Kedua lengan lurus ke atas rapat bahu menutup ruang smash lawan tanpa menyentuh net.',
  },
  {
    id: 'vb-blk-2',
    techniqueId: 'blocking',
    prompt: 'Pelanggaran apakah yang terjadi jika tangan atau badan blocker menyentuh pita atas net saat bola masih dalam permainan?',
    options: ['Ace', 'Touch net (kesalahan net)', 'Libero fault', 'Time out'],
    correctIndex: 1,
    explanation: 'Menyentuh net saat menghalangi permainan merupakan pelanggaran dan memberi poin untuk lawan.',
  },
  {
    id: 'vb-sm-1',
    techniqueId: 'smash',
    prompt: 'Pada saat melakukan smash/spike, titik perkenaan bola yang ideal berada di...',
    options: [
      'Belakang kepala',
      'Titik jangkauan tertinggi di depan atas bahu pemukul',
      'Setinggi pinggang',
      'Dekat lutut',
    ],
    correctIndex: 1,
    explanation: 'Memukul di puncak lompatan di depan bahu menghasilkan arah bola tajam menukik melewati net.',
  },
  {
    id: 'vb-sm-2',
    techniqueId: 'smash',
    prompt: 'Dari mana pemain baris belakang wajib melakukan tolakan saat melakukan back-row attack?',
    options: [
      'Tepat di bawah net',
      'Di belakang garis serang 3 meter',
      'Di luar garis samping kanan',
      'Di area servis saja',
    ],
    correctIndex: 1,
    explanation: 'Pemain belakang boleh mendarat di depan garis 3 m asalkan tolakan dimulai di belakang garis 3 m.',
  },
  {
    id: 'vb-dg-1',
    techniqueId: 'dig',
    prompt: 'Mengapa posisi tubuh harus sangat rendah saat melakukan dig (tahan smash)?',
    options: [
      'Agar bola cepat jatuh ke lantai',
      'Memperluas kestabilan & memberi ruang meredam bola keras agar tetap hidup',
      'Supaya bisa langsung melakukan servis',
      'Menghindari pandangan ke bola',
    ],
    correctIndex: 1,
    explanation: 'Kuda-kuda rendah memudahkan pergerakan cepat dan meredam kecepatan smash agar memantul terkendali.',
  },
  {
    id: 'vb-dg-2',
    techniqueId: 'dig',
    prompt: 'Pemain spesialis bertahan yang memakai jersey berbeda dalam tim bola voli disebut...',
    options: ['Tosser', 'Libero', 'Spiker', 'Blocker'],
    correctIndex: 1,
    explanation: 'Libero bertugas memperkuat pertahanan baris belakang dan tidak diperbolehkan melakukan block atau servis.',
  },
  {
    id: 'sb-kp-1',
    techniqueId: 'sb_kiper',
    prompt: 'Di area manakah penjaga gawang (kiper) diperbolehkan menangkap bola menggunakan tangan?',
    options: [
      'Di seluruh lapangan',
      'Hanya di dalam kotak penalti timnya sendiri',
      'Di lingkaran tengah',
      'Di kotak penalti lawan',
    ],
    correctIndex: 1,
    explanation: 'Di luar kotak penalti, kiper diperlakukan sama seperti pemain lapangan lainnya.',
  },
  {
    id: 'sb-kp-2',
    techniqueId: 'sb_kiper',
    prompt: 'Bagaimana sikap siap kiper sebelum menerima tembakan keras lawan?',
    options: [
      'Berdiri tegak menyilangkan kaki',
      'Lutut ditekuk rendah, badan condong ke depan, tangan siap terbuka di samping',
      'Membelakangi arah bola',
      'Melompat terus menerus',
    ],
    correctIndex: 1,
    explanation: 'Sikap siap rendah memudahkan tolakan cepat ke kiri maupun kanan untuk menepis bola.',
  },
  {
    id: 'sb-dr-1',
    techniqueId: 'sb_dribbling',
    prompt: 'Bagian kaki manakah yang umum digunakan untuk menggiring bola zig-zag rapat melewati rintangan?',
    options: [
      'Tumit belakang',
      'Kaki bagian dalam dan luar secara bergantian dengan sentuhan lembut',
      'Lutut kiri saja',
      'Ujung jari kaki dengan tendangan keras',
    ],
    correctIndex: 1,
    explanation: 'Sentuhan lembut bergantian menjaga bola selalu dekat kaki sehingga mudah berbelok.',
  },
  {
    id: 'sb-dr-2',
    techniqueId: 'sb_dribbling',
    prompt: 'Ke mana arah pandangan mata yang ideal saat melakukan dribbling cepat?',
    options: [
      'Selalu menunduk penuh menatap sepatu',
      'Menoleh bergantian ke bola dan melihat situasi lapangan di depan',
      'Menatap langit',
      'Menutup satu mata',
    ],
    correctIndex: 1,
    explanation: 'Melihat ke depan membuat pemain waspada terhadap pressing lawan dan posisi rekan setim.',
  },
  // === Default Bank Soal Bola Basket ===
  {
    id: 'bk-cp-1',
    techniqueId: 'bk_chest_pass',
    prompt: 'Dari posisi manakah bola didorong saat melakukan chest pass dalam bola basket?',
    options: ['Dari belakang punggung', 'Setinggi dada lurus ke depan', 'Dari atas kepala', 'Dari bawah lutut'],
    correctIndex: 1,
    explanation: 'Chest pass dimulai setinggi dada lalu didorong cepat lurus ke dada rekan setim.',
  },
  {
    id: 'bk-cp-2',
    techniqueId: 'bk_chest_pass',
    prompt: 'Bagaimana posisi kedua siku dan telapak tangan di akhir gerakan chest pass?',
    options: [
      'Ditekuk rapat ke dada',
      'Lengan lurus ke depan dengan ibu jari mengarah ke bawah/luar',
      'Satu tangan di belakang kepala',
      'Menggantung lemas di samping pinggang',
    ],
    correctIndex: 1,
    explanation: 'Gerak lanjut (follow-through) meluruskan siku dan memutar pergelangan agar operan cepat dan akurat.',
  },
  {
    id: 'bk-bp-1',
    techniqueId: 'bk_bounce_pass',
    prompt: 'Di titik manakah bola sebaiknya memantul saat melakukan bounce pass ke rekan setim?',
    options: [
      'Tepat di bawah kaki sendiri',
      'Kira-kira dua pertiga jarak menuju penerima',
      'Di belakang garis tengah lawan',
      'Tepat di ujung jari kaki penerima',
    ],
    correctIndex: 1,
    explanation: 'Pantulan di 2/3 jarak membuat bola naik tepat setinggi pinggang–dada penerima.',
  },
  {
    id: 'bk-bp-2',
    techniqueId: 'bk_bounce_pass',
    prompt: 'Kapan waktu terbaik menggunakan bounce pass dalam permainan bola basket?',
    options: [
      'Saat melewati hadangan tangan lawan di sekitar paint area',
      'Saat melempar bola dari ring sendiri ke ring lawan',
      'Saat melakukan tembakan bebas',
      'Saat berada sendirian di bawah ring',
    ],
    correctIndex: 0,
    explanation: 'Operan pantul rendah sangat efektif menyelinap di bawah lengan bek lawan.',
  },
  {
    id: 'bk-op-1',
    techniqueId: 'bk_overhead_pass',
    prompt: 'Di manakah posisi awal bola saat akan melakukan overhead pass?',
    options: ['Di depan lutut', 'Di atas kepala dengan kedua tangan memegang kuat', 'Di samping pinggang kiri', 'Di lantai lapangan'],
    correctIndex: 1,
    explanation: 'Posisi di atas kepala membantu mengoper melewati penjaga yang bertubuh lebih pendek atau rapat.',
  },
  {
    id: 'bk-op-2',
    techniqueId: 'bk_overhead_pass',
    prompt: 'Berapa banyak tangan yang digunakan untuk mendorong bola pada overhead pass?',
    options: ['Dua tangan bersama', 'Hanya jari kelingking', 'Satu tangan dari bawah', 'Siku kanan'],
    correctIndex: 0,
    explanation: 'Kedua tangan memberi keseimbangan dan akurasi lebih tinggi pada operan di atas kepala.',
  },
  {
    id: 'bk-dr-1',
    techniqueId: 'bk_dribble',
    prompt: 'Bagian tangan manakah yang tepat untuk memantulkan bola saat melakukan dribble?',
    options: ['Telapak tangan menempel memukul keras', 'Jari-jari tangan yang lentur (bantalan jari)', 'Punggung tangan', 'Pergelangan tangan'],
    correctIndex: 1,
    explanation: 'Kontrol dengan jari-jari tangan memberi pantulan halus dan memudahkan perubahan arah.',
  },
  {
    id: 'bk-dr-2',
    techniqueId: 'bk_dribble',
    prompt: 'Pelanggaran apakah yang terjadi jika pemain berhenti dribble lalu memantulkan bola lagi?',
    options: ['Slam dunk', 'Double dribble', 'Rebound', 'Assist'],
    correctIndex: 1,
    explanation: 'Double dribble (dribble ganda) melanggar aturan dan bola diserahkan kepada tim lawan.',
  },
  {
    id: 'bk-sh-1',
    techniqueId: 'bk_shooting',
    prompt: 'Dalam prinsip shooting BEEF, huruf E (Elbow) menekankan agar siku tangan penembak...',
    options: [
      'Melebar jauh ke samping luar',
      'Lurus sejajar di bawah bola mengarah ke ring',
      'Menempel di belakang telinga',
      'Ditekuk menghadap ke bawah lantai',
    ],
    correctIndex: 1,
    explanation: 'Siku di bawah bola memastikan lintasan tembakan lurus tepat ke arah ring.',
  },
  {
    id: 'bk-sh-2',
    techniqueId: 'bk_shooting',
    prompt: 'Berapa poin yang diperoleh dari tembakan masuk di luar garis lengkung 3 poin?',
    options: ['1 poin', '2 poin', '3 poin', '4 poin'],
    correctIndex: 2,
    explanation: 'Tembakan lapangan dari luar garis tiga poin bernilai 3 poin, sedangkan dari dalam bernilai 2 poin.',
  },
  {
    id: 'bk-lu-1',
    techniqueId: 'bk_layup',
    prompt: 'Berapa langkah maksimal yang diperbolehkan saat memegang bola menuju tolakan lay-up?',
    options: ['1 langkah saja', '2 langkah', '4 langkah', 'Bebas tidak terbatas'],
    correctIndex: 1,
    explanation: 'Lebih dari dua langkah tanpa memantulkan bola akan dianggap pelanggaran traveling.',
  },
  {
    id: 'bk-lu-2',
    techniqueId: 'bk_layup',
    prompt: 'Saat melakukan lay-up dari sisi kanan ring, bagian mana papan pantul yang menjadi sasaran utama?',
    options: [
      'Sudut kanan atas kotak kecil papan pantul',
      'Bagian paling bawah tiang ring',
      'Tepi kiri papan pantul',
      'Atas jam tembak 24 detik',
    ],
    correctIndex: 0,
    explanation: 'Memantulkan bola lembut ke kotak kecil papan pantul meningkatkan peluang bola masuk ke ring.',
  },
  // === Default Bank Soal Atletik ===
  {
    id: 'at-f1-1',
    techniqueId: 'at_lari_f1',
    prompt: 'Apa urutan rintangan umum pada nomor Lari Formula 1 (Kids’ Athletics) di SD?',
    options: [
      'Tolak peluru → Lompat tinggi → Lari maraton',
      'Guling depan matras → Lari gawang mini → Tikungan bendera → Slalom cone → Oper gelang',
      'Renang → Bersepeda → Lari sprint',
      'Servis bawah → Passing atas → Smash',
    ],
    correctIndex: 1,
    explanation: 'Lari F1 melatih koordinasi gerak lengkap: kelincahan, guling, lompat rintangan, slalom, dan kerja sama estafet.',
  },
  {
    id: 'at-sj-1',
    techniqueId: 'at_start_jongkok',
    prompt: 'Pada aba-aba "Siap" saat melakukan start jongkok, bagaimana posisi pinggul yang benar?',
    options: [
      'Menempel rata di atas lintasan',
      'Terangkat sedikit lebih tinggi dari bahu',
      'Duduk mundur di atas tumit belakang',
      'Berdiri tegak menghadap garis finis',
    ],
    correctIndex: 1,
    explanation: 'Mengangkat pinggul sedikit lebih tinggi dari bahu menumpuk tenaga pegas untuk akselerasi awal.',
  },
  {
    id: 'at-sp-1',
    techniqueId: 'at_lari_sprint',
    prompt: 'Bagaimana posisi siku lengan yang ideal saat melakukan lari cepat (sprint)?',
    options: [
      'Lurus terkunci di samping badan',
      'Ditekuk sekitar 90° dan diayun sejajar arah lari',
      'Menyilang jauh di depan dada',
      'Diangkat terus di atas kepala',
    ],
    correctIndex: 1,
    explanation: 'Ayunan siku 90° sejajar depan-belakang menjaga ritme dan dorongan kecepatan sprint.',
  },
  {
    id: 'at-es-1',
    techniqueId: 'at_estafet',
    prompt: 'Di area manakah tongkat estafet 4×100 m wajib berpindah dari pelari satu ke pelari berikutnya?',
    options: [
      'Bebas di sepanjang lintasan',
      'Di belakang garis start saja',
      'Di dalam zona pergantian (exchange zone)',
      'Setelah melewati garis finis',
    ],
    correctIndex: 2,
    explanation: 'Serah-terima tongkat di luar batas zona pergantian menyebabkan tim didiskualifikasi.',
  },
  {
    id: 'at-gw-1',
    techniqueId: 'at_lari_gawang',
    prompt: 'Tujuan menjaga ketinggian lompatan serendah mungkin saat melewati gawang adalah...',
    options: [
      'Agar kaki lebih lama melayang di udara',
      'Agar kecepatan horizontal lari tidak banyak berkurang',
      'Supaya bisa berhenti sejenak di atas gawang',
      'Agar gawang selalu terdorong jatuh',
    ],
    correctIndex: 1,
    explanation: 'Melintasi gawang tipis dan cepat membuat catatan waktu lari gawang jauh lebih baik.',
  },
  {
    id: 'at-lj-1',
    techniqueId: 'at_lompat_jauh',
    prompt: 'Dari titik manakah jarak sah lompat jauh diukur oleh juri?',
    options: [
      'Dari garis start awalan lari',
      'Dari tepi depan papan tolakan ke bekas tubuh terdekat di pasir',
      'Dari ujung terjauh bak pasir ke papan tolakan',
      'Dari tengah badan pelompat saat melayang',
    ],
    correctIndex: 1,
    explanation: 'Pengukuran dimulai tegak lurus dari tepi papan tolakan menuju jejak pendaratan terdekat ke papan.',
  },
  {
    id: 'at-tp-1',
    techniqueId: 'at_tolak_peluru',
    prompt: 'Mengapa pada tolak peluru bola besi harus didorong dari leher, bukan dilempar dari belakang bahu?',
    options: [
      'Karena aturan resmi mewajibkan gerakan mendorong (tolakan)',
      'Agar peluru meluncur ke belakang lingkaran',
      'Supaya jarak lemparan menjadi lebih pendek',
      'Karena peluru wajib dipantulkan dulu ke tanah',
    ],
    correctIndex: 0,
    explanation: 'Jika siku turun atau ditarik ke belakang seperti melempar, tolakan dinyatakan tidak sah (foul).',
  },
  // === Default Bank Soal Bulu Tangkis ===
  {
    id: 'bt-sp-1',
    techniqueId: 'bt_servis_pendek',
    prompt: 'Di bawah batas ketinggian manakah seluruh bagian kok wajib berada saat servis bulu tangkis?',
    options: ['Setinggi dahi', 'Di bawah 1,15 m (sekitar pinggang)', 'Di atas bahu', 'Setengah meter di atas net'],
    correctIndex: 1,
    explanation: 'Aturan BWF menetapkan seluruh bagian kok di bawah 1,15 m dari lantai saat tersentuh raket ketika servis.',
  },
  {
    id: 'bt-sl-1',
    techniqueId: 'bt_servis_panjang',
    prompt: 'Berapakah tinggi net bulu tangkis di bagian tengah lapangan menurut aturan BWF?',
    options: ['1,00 meter', '1,524 meter', '2,24 meter', '2,43 meter'],
    correctIndex: 1,
    explanation: 'Tinggi net bulu tangkis di bagian tengah adalah 1,524 m dan di kedua tiang samping 1,55 m.',
  },
  {
    id: 'bt-lb-1',
    techniqueId: 'bt_lob',
    prompt: 'Tujuan utama melakukan pukulan lob (clear) tinggi jauh ke garis belakang lawan adalah...',
    options: [
      'Menjatuhkan kok tepat di depan net sendiri',
      'Mendorong lawan mundur dan memberi waktu kembali ke posisi siap di tengah',
      'Menghentikan permainan sementara',
      'Melakukan servis ulang',
    ],
    correctIndex: 1,
    explanation: 'Lob yang tinggi dan dalam membuat lawan sulit menyerang sekaligus memberi waktu pemulihan posisi.',
  },
  {
    id: 'bt-sm-1',
    techniqueId: 'bt_smash',
    prompt: 'Ciri utama lintasan kok pada pukulan smash bulu tangkis adalah...',
    options: [
      'Melambung sangat lambat tinggi',
      'Cepat, keras, dan menukik tajam ke bidang permainan lawan',
      'Mendatar sejajar garis pinggang',
      'Berputar mundur ke arah sendiri',
    ],
    correctIndex: 1,
    explanation: 'Smash adalah pukulan menyerang yang dilakukan dari titik tertinggi dengan lecutan pergelangan ke bawah.',
  },
  {
    id: 'bt-ds-1',
    techniqueId: 'bt_dropshot',
    prompt: 'Mengapa gerakan awal dropshot dibuat menyerupai pukulan lob atau smash?',
    options: [
      'Agar lawan tertipu dan terlambat berlari ke dekat net',
      'Supaya wasit menghentikan reli',
      'Agar kok jatuh di luar garis belakang',
      'Untuk melatih melompat ke belakang',
    ],
    correctIndex: 0,
    explanation: 'Persiapan serupa membuat lawan sulit menebak arah pukulan hingga kok jatuh tipis di depan net.',
  },
  {
    id: 'bt-fw-1',
    techniqueId: 'bt_footwork',
    prompt: 'Apa fungsi lompatan kecil "split-step" dalam permainan bulu tangkis?',
    options: [
      'Mengulur waktu saat servis',
      'Mengaktifkan pegas otot agar cepat melangkah ke segala sudut lapangan',
      'Menghindari kontak dengan raket',
      'Menghentikan laju kok dengan kaki',
    ],
    correctIndex: 1,
    explanation: 'Split-step membantu pemain bereaksi cepat menuju arah datangnya kok dari lawan.',
  },
  // === Default Bank Soal Senam Lantai ===
  {
    id: 'sn-gd-1',
    techniqueId: 'sn_guling_depan',
    prompt: 'Bagian tubuh manakah yang tepat menjadi tumpuan pertama setelah tangan saat melakukan guling depan?',
    options: ['Ubun-ubun / puncak kepala', 'Tengkuk / bahu bagian atas', 'Dagu depan', 'Siku samping'],
    correctIndex: 1,
    explanation: 'Menempelkan dagu ke dada memastikan tumpuan jatuh pada tengkuk/bahu atas sehingga leher aman dari cedera.',
  },
  {
    id: 'sn-gb-1',
    techniqueId: 'sn_guling_belakang',
    prompt: 'Di manakah posisi kedua telapak tangan saat bersiap mendorong pada guling belakang?',
    options: [
      'Lurus di depan lutut',
      'Terbuka di samping telinga menghadap ke atas',
      'Diletakkan di belakang pinggang',
      'Menutup wajah rapat',
    ],
    correctIndex: 1,
    explanation: 'Telapak tangan di samping telinga memudahkan dorongan ke atas agar leher tidak terbebani.',
  },
  {
    id: 'sn-sl-1',
    techniqueId: 'sn_sikap_lilin',
    prompt: 'Saat melakukan sikap lilin, posisi kedua kaki yang benar adalah...',
    options: [
      'Terbuka lebar menyentuh lantai',
      'Lurus rapat vertikal ke atas ditopang bahu dan tangan di pinggul',
      'Ditekuk rapat di depan dada',
      'Disilangkan rendah di atas lutut',
    ],
    correctIndex: 1,
    explanation: 'Garis lurus vertikal bahu–pinggul–kaki menjaga keseimbangan stabil dan membentuk postur lilin yang rapi.',
  },
  {
    id: 'sn-ky-1',
    techniqueId: 'sn_kayang',
    prompt: 'Mengapa pemanasan dan pendamping (spotter) penting saat berlatih sikap kayang bagi pemula?',
    options: [
      'Agar tubuh semakin kaku',
      'Untuk melenturkan bahu–punggung serta mencegah jatuh/cedera saat melengkung',
      'Supaya kayang hanya dilakukan di lantai keras tanpa matras',
      'Agar tangan tidak perlu menapak',
    ],
    correctIndex: 1,
    explanation: 'Kayang memerlukan kelenturan tulang belakang dan bahu sehingga wajib diawali pemanasan bertahap.',
  },
  {
    id: 'sn-ks-1',
    techniqueId: 'sn_keseimbangan',
    prompt: 'Berapa lama idealnya menahan sikap pesawat terbang agar keseimbangan dinyatakan mantap?',
    options: ['Setengah detik lalu jatuh', 'Minimal 3–5 detik stabil tanpa goyang', '1 menit penuh dengan mata tertutup', 'Tidak perlu ditahan'],
    correctIndex: 1,
    explanation: 'Menahan postur 3–5 detik membuktikan kontrol otot inti dan keseimbangan satu kaki yang baik.',
  },
  {
    id: 'sn-mr-1',
    techniqueId: 'sn_meroda',
    prompt: 'Bagaimana urutan tumpuan yang benar saat melakukan gerakan meroda (cartwheel)?',
    options: [
      'Kedua tangan bersamaan lalu kedua kaki bersamaan',
      'Tangan – tangan – kaki – kaki secara berurutan menyamping dalam satu garis lurus',
      'Kepala – punggung – kaki',
      'Lutut – siku – kepala',
    ],
    correctIndex: 1,
    explanation: 'Tumpuan berurutan tangan–tangan–kaki–kaki menjaga momentum putar menyamping tetap lurus dan aman.',
  },
];

export function loadQuizQuestions(): QuizQuestion[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_QUIZ_QUESTIONS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      const list = parsed as QuizQuestion[];
      const existingTechs = new Set(list.map((q) => q.techniqueId));
      const missingDefaults = DEFAULT_QUIZ_QUESTIONS.filter((q) => !existingTechs.has(q.techniqueId));
      if (missingDefaults.length > 0) {
        return [...list, ...missingDefaults];
      }
      return list;
    }
    return DEFAULT_QUIZ_QUESTIONS;
  } catch {
    return DEFAULT_QUIZ_QUESTIONS;
  }
}

export function saveQuizQuestions(questions: QuizQuestion[]) {
  try {
    // Strip temporary blob: URLs before writing to localStorage so broken URLs aren't persisted across reloads
    const sanitized = questions.map((q) =>
      q.mediaUrl && q.mediaUrl.startsWith('blob:')
        ? { ...q, mediaUrl: '', mediaName: '', mediaHint: undefined }
        : q,
    );
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitized));
  } catch {
    // ignore storage quota errors
  }
}

export function pickQuizForTechnique(
  allQuestions: QuizQuestion[],
  techniqueId: TechniqueId,
  count = 2,
): QuizQuestion[] {
  const pool = allQuestions.filter((q) => q.techniqueId === techniqueId);
  const source = pool.length > 0 ? pool : allQuestions;
  const shuffled = [...source].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.min(count, shuffled.length));
}
