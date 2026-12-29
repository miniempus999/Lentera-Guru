import type { SportId } from '../types/pjok';

export interface SportSpecItem {
  label: string;
  value: string;
}

export interface SportRuleItem {
  title: string;
  rule: string;
  penalty?: string;
}

export interface SportPositionItem {
  code: string;
  title: string;
  description: string;
}

export interface SportMaterial {
  id: SportId;
  name: string;
  subtitle: string;
  organization: string;
  history: string;
  objective: string;
  playersSummary: string;
  durationSummary: string;
  fieldSpecs: SportSpecItem[];
  rules: SportRuleItem[];
  positionsOrEvents: SportPositionItem[];
  safetyAndTeachingTips: string[];
  keyTakeaways: string[];
}

export const SPORT_MATERIALS: Record<SportId, SportMaterial> = {
  bola_voli: {
    id: 'bola_voli',
    name: 'Bola Voli',
    subtitle: 'Permainan Bola Besar · Net & Kerja Sama Tim',
    organization: 'FIVB (Internasional) · PBVSI (Indonesia)',
    history:
      'Diciptakan tahun 1895 oleh William G. Morgan di Massachusetts, Amerika Serikat dengan nama awal Mintonette sebelum berganti menjadi Volleyball. Masuk ke Indonesia sejak masa penjajahan Belanda dan berkembang pesat lewat PBVSI.',
    objective:
      'Memukul bola melewati net agar jatuh di area lapangan lawan, serta mencegah bola jatuh di area sendiri dengan maksimal 3 sentuhan per tim.',
    playersSummary: '6 pemain inti per tim di lapangan (posisi 1–6) + libero',
    durationSummary: 'Rally point hingga 25 poin (selisih min. 2) · Set 5 hingga 15 poin',
    fieldSpecs: [
      { label: 'Ukuran Lapangan', value: '18 m × 9 m (garis serang 3 m dari net)' },
      { label: 'Zona Bebas (Free Zone)', value: 'Minimal 3 m di luar garis batas' },
      { label: 'Tinggi Net Dewasa (Pa / Pi)', value: '2,43 m (Putra) / 2,24 m (Putri)' },
      { label: 'Tinggi Net SD / Mini Voli', value: '±2,00–2,10 m (disesuaikan usia)' },
      { label: 'Berat & Keliling Bola', value: '260–280 g · keliling 65–67 cm' },
      { label: 'Lebar Antena & Net', value: 'Lebar net 1 m · antena tinggi 80 cm' },
    ],
    rules: [
      {
        title: 'Maksimal 3 Sentuhan',
        rule: 'Setiap tim boleh menyentuh bola maksimal 3 kali sebelum dikembalikan ke bidang lawan (sentuhan blok tidak dihitung).',
        penalty: 'Sentuhan ke-4 menghasilkan poin untuk lawan (Four Hits).',
      },
      {
        title: 'Tidak Boleh Double / Catch',
        rule: 'Satu pemain dilarang memukul bola dua kali berturut-turut, menahan, atau membawa bola terlalu lama.',
        penalty: 'Pelanggaran Double Contact / Held Ball → poin untuk lawan.',
      },
      {
        title: 'Rotasi Posisi Servis',
        rule: 'Setiap kali tim merebut kembali hak servis dari lawan, semua pemain wajib bergeser 1 posisi searah jarum jam.',
        penalty: 'Posisi salah saat bola diservis dianggap Out of Rotation.',
      },
      {
        title: 'Menyentuh Net & Garis Tengah',
        rule: 'Pemain dilarang menyentuh pita atas net saat bermain bola atau melangkah seluruh kaki melewati garis tengah ke area lawan.',
        penalty: 'Net Touch / Center Line Fault → poin diberikan kepada lawan.',
      },
      {
        title: 'Aturan Khusus Libero',
        rule: 'Libero mengenakan kostum berbeda, bertugas khusus bertahan di baris belakang, dan tidak boleh melakukan servis atau smash di atas tinggi net dari zona depan.',
        penalty: 'Pelanggaran serang libero dari zona depan → poin untuk lawan.',
      },
    ],
    positionsOrEvents: [
      {
        code: 'S',
        title: 'Setter (Tosser)',
        description: 'Pengatur serangan utama yang menyajikan umpan akurat (passing atas) untuk para penyerang.',
      },
      {
        code: 'OH',
        title: 'Outside Hitter (Spiker)',
        description: 'Penyerang utama di sisi kiri net yang juga ikut menerima servis lawan.',
      },
      {
        code: 'MB',
        title: 'Middle Blocker',
        description: 'Benteng pertahanan tengah untuk memblok serangan cepat lawan dan melakukan quick smash.',
      },
      {
        code: 'OP',
        title: 'Opposite Hitter',
        description: 'Penyerang sisi kanan (diagonal dengan setter) yang sering menjadi pencetak poin di situasi sulit.',
      },
      {
        code: 'L',
        title: 'Libero',
        description: 'Spesialis pertahanan dan penerima servis (receive) dengan kelincahan tinggi di baris belakang.',
      },
    ],
    safetyAndTeachingTips: [
      'Lakukan pemanasan jari tangan, pergelangan, bahu, dan pergelangan kaki sebelum latihan passing/smash.',
      'Untuk siswa SD, gunakan bola voli mini/karet ringan agar lengan tidak merah atau takut menerima bola.',
      'Ajarkan posisi siap (kaki selebar bahu, lutut ditekuk, tangan siap di depan dada) sebelum teknik lanjutan.',
      'Pastikan jarak siswa minimal 2–3 meter dari layar TV kelas saat menggunakan bola asli.',
    ],
    keyTakeaways: [
      'Lapangan standar voli berukuran 18 × 9 m dengan garis serang 3 m dari net.',
      'Maksimal 3 sentuhan per tim sebelum menyeberangkan bola (blok tidak dihitung).',
      'Rotasi servis dilakukan searah jarum jam saat merebut hak servis.',
      'Passing bawah menggunakan perkenaan lengan bawah rata, lutut ditekuk, siku dikunci lurus.',
    ],
  },

  sepak_bola: {
    id: 'sepak_bola',
    name: 'Sepak Bola',
    subtitle: 'Permainan Bola Besar · Invasi & Strategi Tim',
    organization: 'FIFA (Internasional) · PSSI (Indonesia)',
    history:
      'Sepak bola modern dirumuskan di Inggris tahun 1863 dengan berdirinya The Football Association (FA). Di Indonesia, PSSI didirikan pada 19 April 1930 di Yogyakarta oleh Ir. Soeratin Sosrosoegondo.',
    objective:
      'Memasukkan bola ke gawang lawan sebanyak-banyaknya menggunakan kaki, kepala, atau dada sambil mempertahankan gawang sendiri tanpa menyentuh bola dengan tangan (kecuali kiper di kotak penalti).',
    playersSummary: '11 pemain per tim (1 kiper + 10 pemain) · Mini soccer SD: 7 vs 7',
    durationSummary: '2 × 45 menit + istirahat 15 menit (SD/O2SN disesuaikan 2 × 15–20 menit)',
    fieldSpecs: [
      { label: 'Lapangan Standar FIFA', value: 'Panjang 100–110 m × Lebar 64–75 m' },
      { label: 'Lapangan Mini Soccer (SD)', value: 'Panjang 40–60 m × Lebar 25–40 m' },
      { label: 'Kotak Penalti Standar', value: '40,32 m × 16,5 m · Titik penalti 11 m' },
      { label: 'Gawang Standar', value: 'Lebar 7,32 m × Tinggi 2,44 m' },
      { label: 'Gawang Mini Soccer', value: 'Lebar 4–5 m × Tinggi 2 m' },
      { label: 'Ukuran Bola', value: 'No. 5 (Dewasa) · No. 4 (SD / Mini)' },
    ],
    rules: [
      {
        title: 'Handball (Sentuhan Tangan)',
        rule: 'Pemain selain penjaga gawang di dalam kotak penalti dilarang menyentuh bola secara sengaja dengan tangan atau lengan.',
        penalty: 'Tendangan bebas langsung, atau penalti jika terjadi di dalam kotak penalti.',
      },
      {
        title: 'Offside',
        rule: 'Pemain penyerang berada di posisi offside jika lebih dekat ke garis gawang lawan dibanding bola dan pemain bertahan kedua terakhir saat umpan dilepas (tidak berlaku pada lemparan ke dalam/pojok).',
        penalty: 'Tendangan bebas tidak langsung untuk tim bertahan.',
      },
      {
        title: 'Lemparan ke Dalam (Throw-In)',
        rule: 'Dilakukan dengan dua tangan dari atas belakang kepala dan kedua kaki menapak di luar atau di atas garis samping lapangan.',
        penalty: 'Lemparan tidak sah diberikan kepada tim lawan.',
      },
      {
        title: 'Kartu Kuning & Kartu Merah',
        rule: 'Pelanggaran kasar, menahan lawan, atau sportivitas buruk diganjar kartu kuning (peringatan). Dua kartu kuning atau pelanggaran berat diganjar kartu merah.',
        penalty: 'Pemain kartu merah wajib keluar lapangan dan tidak dapat digantikan.',
      },
    ],
    positionsOrEvents: [
      {
        code: 'GK',
        title: 'Goalkeeper (Kiper)',
        description: 'Satu-satunya pemain yang boleh menangkap bola dengan tangan di dalam kotak penalti sendiri.',
      },
      {
        code: 'DF',
        title: 'Defender (Bek)',
        description: 'Menjaga lini pertahanan, memotong umpan lawan, dan membantu membangun serangan dari belakang.',
      },
      {
        code: 'MF',
        title: 'Midfielder (Gelandang)',
        description: 'Penghubung pertahanan dan serangan yang mengatur tempo permainan serta distribusi bola.',
      },
      {
        code: 'FW',
        title: 'Forward (Penyerang)',
        description: 'Membuka ruang di pertahanan lawan dan menuntaskan peluang menjadi gol.',
      },
    ],
    safetyAndTeachingTips: [
      'Gunakan sepatu olahraga/bola dan pelindung tulang kering (deker) saat latihan kontak penuh.',
      'Ajarkan siswa memandang bola dan target secara bergantian saat melakukan passing kaki bagian dalam.',
      'Untuk latihan Heading (menyundul), gunakan bola spons/karet lunak dan perkenaan tepat di dahi.',
      'Batasi kekuatan tendangan di ruangan kelas atau halaman sempit agar lingkungan tetap aman.',
    ],
    keyTakeaways: [
      'Panjang lapangan standar 100–110 m, gawang 7,32 × 2,44 m, dan titik penalti berjarak 11 m.',
      'Passing pendek paling akurat menggunakan kaki bagian dalam dengan kaki tumpu sejajar bola.',
      'Throw-in wajib memakai dua tangan dari atas belakang kepala dengan dua kaki menapak tanah.',
      'Heading menggunakan bagian dahi, mata terbuka, dan leher dikencangkan.',
    ],
  },

  bola_basket: {
    id: 'bola_basket',
    name: 'Bola Basket',
    subtitle: 'Permainan Bola Besar · Cepat, Akurat & Dinamis',
    organization: 'FIBA (Internasional) · PERBASI (Indonesia)',
    history:
      'Diciptakan tahun 1891 oleh Dr. James Naismith di Springfield, Amerika Serikat sebagai olahraga dalam ruangan saat musim dingin. Di Indonesia, organisasi induk PERBASI berdiri pada 23 Oktober 1951.',
    objective:
      'Mencetak poin sebanyak-banyaknya dengan memasukkan bola ke ring lawan (1 poin lemparan bebas, 2 poin di dalam busur, 3 poin di luar busur) sekaligus mencegah lawan mencetak angka.',
    playersSummary: '5 pemain inti per tim di lapangan (PG, SG, SF, PF, C)',
    durationSummary: '4 × 10 menit (FIBA) · Jam tembak (shot clock) 24 detik',
    fieldSpecs: [
      { label: 'Ukuran Lapangan FIBA', value: '28 m × 15 m' },
      { label: 'Tinggi Ring Standar', value: '3,05 m dari lantai (SD: 2,60–2,80 m)' },
      { label: 'Jarak Garis 3 Poin', value: '6,75 m dari titik tengah ring' },
      { label: 'Jarak Lemparan Bebas', value: '4,60 m dari papan pantul (5,80 m dari baseline)' },
      { label: 'Area Bersyarat (Paint)', value: '5,8 m × 4,9 m' },
      { label: 'Ukuran Bola', value: 'No. 7 (Putra) · No. 6 (Putri) · No. 5 (Mini SD)' },
    ],
    rules: [
      {
        title: 'Travelling (Jalan dengan Bola)',
        rule: 'Pemain tidak boleh melangkah lebih dari 2 langkah tanpa memantulkan bola (dribble). Setelah pivot, kaki tumpu tidak boleh diangkat sebelum bola dilepas.',
        penalty: 'Bola berpindah penguasaan kepada tim lawan (turnover).',
      },
      {
        title: 'Double Dribble',
        rule: 'Pemain dilarang memantulkan bola dengan dua tangan bersamaan atau melakukan dribble kembali setelah sempat menangkap/memegang bola.',
        penalty: 'Turnover — lemparan ke dalam untuk lawan dari garis samping.',
      },
      {
        title: 'Aturan Waktu 3, 8 & 24 Detik',
        rule: '3 detik di paint lawan tanpa bola aktif; 8 detik wajib melewati garis tengah; 24 detik wajib menyelesaikan tembakan menyentuh ring.',
        penalty: 'Pelanggaran waktu memberikan bola kepada tim lawan.',
      },
      {
        title: 'Foul (Pelanggaran Kontak)',
        rule: 'Mendorong, menahan, atau memukul tangan lawan saat menembak atau menggiring bola dilarang.',
        penalty: 'Maksimal 5 foul pribadi per pemain (foul out); pelanggaran saat shooting memberi 2 atau 3 lemparan bebas.',
      },
    ],
    positionsOrEvents: [
      {
        code: 'PG',
        title: 'Point Guard',
        description: 'Pengatur serangan yang menguasai dribble cepat, umpan jitu, dan membaca pertahanan lawan.',
      },
      {
        code: 'SG',
        title: 'Shooting Guard',
        description: 'Spesialis tembakan jarak menengah dan tiga angka (3-point shooter).',
      },
      {
        code: 'SF',
        title: 'Small Forward',
        description: 'Pemain serba bisa yang lincah menerobos ke ring sekaligus kuat bertahan di perimeter.',
      },
      {
        code: 'PF',
        title: 'Power Forward',
        description: 'Bertarung memperebutkan rebound dan mencetak angka dekat ring (low post).',
      },
      {
        code: 'C',
        title: 'Center',
        description: 'Pemain tertinggi penjaga paint area, pencari rebound utama, dan pemblok tembakan lawan.',
      },
    ],
    safetyAndTeachingTips: [
      'Biasakan dribble menggunakan bantalan ujung jari (bukan menampar dengan telapak tangan) dan pandangan tetap ke depan.',
      'Ajarkan prinsip BEEF saat shooting: Balance (seimbang), Eyes (fokus ring), Elbow (siku lurus bawah bola), Follow-through (lecutan pergelangan).',
      'Saat mengajarkan lay-up, gunakan urutan langkah sederhana: kanan–kiri–lompat (untuk tangan kanan) dari dekat ring.',
      'Cek permukaan lantai tidak licin dan bebas dari air sebelum siswa berlatih gerakan berhenti cepat/pivot.',
    ],
    keyTakeaways: [
      'Lapangan basket standar FIBA berukuran 28 × 15 m dengan tinggi ring 3,05 m.',
      'Nilai tembakan: Free throw = 1 poin, dalam garis 3P = 2 poin, luar garis 3P = 3 poin.',
      'Tiga passing dasar utama: Chest Pass (setinggi dada), Bounce Pass (pantul), Overhead Pass (atas kepala).',
      'Hindari travelling (jalan > 2 langkah tanpa dribble) dan double dribble.',
    ],
  },

  atletik: {
    id: 'atletik',
    name: 'Atletik',
    subtitle: 'Ibu dari Semua Olahraga · Jalan, Lari, Lompat & Lempar',
    organization: 'World Athletics (Internasional) · PASI (Indonesia)',
    history:
      'Atletik adalah olahraga tertua di dunia yang sudah dipertandingkan sejak Olimpiade Kuno Yunani tahun 776 SM. Untuk tingkat Sekolah Dasar, World Athletics mengembangkan format Kids’ Athletics termasuk nomor favorit Lari Formula 1 (F1).',
    objective:
      'Mencapai hasil terbaik dalam kecepatan waktu (nomor lari & jalan), jarak jauh/tinggi lompatan (nomor lompat), maupun jarak lemparan/tolakan (nomor lempar) sesuai peraturan resmi.',
    playersSummary: 'Perorangan maupun beregu (Estafet 4×100 m & Kids’ Athletics Lari F1)',
    durationSummary: 'Ditentukan oleh waktu tercepat (detik) atau jarak terjauh (meter)',
    fieldSpecs: [
      { label: 'Sirkuit Lari F1 (SD / O2SN)', value: '±80 m (4 × 20 m) · Area 25 × 12 m' },
      { label: 'Rintangan Lari F1', value: 'Matras guling 2×1 m · 3 gawang 40–50 cm · 6–8 cone slalom' },
      { label: 'Zona Oper Gelang F1', value: 'Panjang 10 m (area kuning)' },
      { label: 'Lintasan Oval Standar', value: '400 m · 8 jalur × lebar 1,22 m' },
      { label: 'Zona Estafet 4×100 m', value: 'Panjang 30 m (garis kuning)' },
      { label: 'Lompat Jauh', value: 'Awalan 40 m · Bak pasir 9 × 2,75 m · Papan tolak 20 cm' },
      { label: 'Tolak Peluru', value: 'Lingkaran Ø 2,135 m · Sektor lemparan 34,92°' },
    ],
    rules: [
      {
        title: 'Lari Formula 1 (Kids’ Athletics)',
        rule: 'Pelari berangkat dari zona kuning, melakukan guling depan di matras biru, melompati 3 gawang mini, memutari bendera tikungan, melewati slalom 6–8 cone secara zig-zag, lalu mengoper gelang estafet ke rekan di zona kuning.',
        penalty: 'Gawang jatuh, cone terlewat, atau guling tidak sah harus diperbaiki atau dikenai penalti waktu.',
      },
      {
        title: 'Start Jongkok (3 Aba-Aba)',
        rule: '1) Bersedia: tangan di belakang garis, lutut belakang menempel lintasan. 2) Siap: pinggul naik lebih tinggi dari bahu, tangan tetap di garis. 3) Ya!: peluit/tembakan start.',
        penalty: 'Meninggalkan balok sebelum aba-aba Ya! (curi start) berakibat peringatan / diskualifikasi.',
      },
      {
        title: 'Disiplin Jalur & Estafet',
        rule: 'Pada nomor sprint/gawang, pelari wajib tetap di jalurnya. Pada estafet, tongkat/gelang wajib berpindah di dalam zona kuning.',
        penalty: 'Menginjak garis dalam yang merugikan lawan atau operan di luar zona → diskualifikasi.',
      },
      {
        title: 'Tolakan Lompat Jauh',
        rule: 'Tolakan wajib dilakukan satu kaki sebelum garis merah plastisin. Jarak diukur dari tepi depan papan tolak ke jejak tubuh terdekat di pasir.',
        penalty: 'Ujung sepatu menginjak plastisin merah → bendera merah diangkat (FOUL).',
      },
      {
        title: 'Teknik Tolak Peluru',
        rule: 'Peluru ditempelkan di leher di bawah rahang dan didorong lurus-ke atas (~40°), bukan dilempar dari belakang bahu. Setelah menolak, keluar lewat setengah bagian belakang lingkaran.',
        penalty: 'Melempar atau melangkah keluar lewat bagian depan lingkaran → FOUL.',
      },
    ],
    positionsOrEvents: [
      {
        code: 'F1',
        title: 'Lari Formula 1 (Kids)',
        description: 'Nomor estafet rintangan terpadu SD: lari cepat, guling depan, gawang mini, tikungan, dan zig-zag slalom.',
      },
      {
        code: 'SPR',
        title: 'Lari Sprint (60 / 100 m)',
        description: 'Lari jarak pendek kecepatan penuh dengan start jongkok dan condong dada saat finis.',
      },
      {
        code: 'EST',
        title: 'Estafet 4×100 m',
        description: 'Lari sambung beregu 4 orang mengutamakan ketepatan kecepatan operan tongkat di zona kuning.',
      },
      {
        code: 'GAW',
        title: 'Lari Gawang',
        description: 'Lari cepat berirama melintasi deretan gawang dengan kaki depan lurus dan kaki belakang menyamping.',
      },
      {
        code: 'LJP',
        title: 'Lompat Jauh',
        description: 'Gabungan awalan cepat, tolakan satu kaki kuat, melayang (hang/tuck), dan mendarat dua kaki di pasir.',
      },
      {
        code: 'TLP',
        title: 'Tolak Peluru',
        description: 'Mendorong bola besi dari bahu/leher ke sektor 34,92° dengan tenaga kaki, pinggul, dan bahu.',
      },
    ],
    safetyAndTeachingTips: [
      'Wajib lakukan pemanasan dinamis (jogging ringan, high knees, butt kicks, peregangan engkel/paha) untuk mencegah kram.',
      'Pada Lari F1, gunakan matras yang rata, gawang mini berbahan pipa/busa aman, dan gelang estafet lembut.',
      'Untuk Tolak Peluru tingkat SD, gunakan bola tenis/karet pemberat atau turbo/roket busa jika peluru besi belum aman.',
      'Pada Lompat Jauh, pastikan pasir digemburkan dan rata sebelum setiap giliran melompat.',
    ],
    keyTakeaways: [
      'Lari Formula 1 (F1) adalah nomor lomba Kids’ Athletics SD favorit yang melatih kecepatan, kelincahan, dan koordinasi.',
      'Pada start jongkok, saat Bersedia lutut belakang menyentuh lintasan; saat Siap pinggul lebih tinggi dari bahu.',
      'Zona oper tongkat estafet 4×100 m sepanjang 30 m dan selalu ditandai garis kuning.',
      'Peluru wajib didorong dari bawah rahang/leher, tidak boleh dilempar dari belakang bahu.',
    ],
  },

  bulu_tangkis: {
    id: 'bulu_tangkis',
    name: 'Bulu Tangkis',
    subtitle: 'Kecepatan Refleks, Footwork & Ketepatan Netting',
    organization: 'BWF (Internasional) · PBSI (Indonesia)',
    history:
      'Bulu tangkis modern berakar dari permainan Poona di India lalu dirumuskan peraturannya oleh perwira Inggris di Badminton House pada abad ke-19. Indonesia adalah salah satu negara paling berprestasi di dunia lewat ajang Thomas Cup, Uber Cup, dan Olimpiade.',
    objective:
      'Memukul kok (shuttlecock) dengan raket melewati net agar jatuh di bidang permainan lawan dan mencegah kok menyentuh lantai di bidang sendiri.',
    playersSummary: 'Tunggal (1 vs 1) dan Ganda (2 vs 2 · Putra, Putri, Campuran)',
    durationSummary: 'Rally point 21 poin per gim · sistem best of 3 gim (deuce hingga maks 30)',
    fieldSpecs: [
      { label: 'Panjang Lapangan', value: '13,40 m' },
      { label: 'Lebar Lapangan Ganda', value: '6,10 m' },
      { label: 'Lebar Lapangan Tunggal', value: '5,18 m' },
      { label: 'Tinggi Net', value: '1,55 m (tiang) · 1,524 m (tengah)' },
      { label: 'Garis Servis Pendek', value: '1,98 m dari net' },
      { label: 'Garis Servis Panjang Ganda', value: '0,76 m dari garis belakang' },
    ],
    rules: [
      {
        title: 'Sistem Rally Point 21',
        rule: 'Setiap reli menghasilkan 1 poin bagi pemenang reli. Gim dimenangkan oleh pihak yang lebih dulu mencapai 21 poin dengan selisih minimal 2 poin (deuce hingga skor 30).',
        penalty: 'Skor 29–29 → pemenang poin ke-30 otomatis memenangkan gim.',
      },
      {
        title: 'Servis Sah & Ketinggian Kok',
        rule: 'Saat servis, raket mengayun ke depan dari bawah dan seluruh bagian kok wajib berada di bawah ketinggian 1,15 m (setinggi pinggang) serta diarahkan diagonal melewati garis servis pendek.',
        penalty: 'Kok di atas batas pinggang, kaki menginjak garis, atau jatuh di area pendek → servis fault.',
      },
      {
        title: 'Larangan Menyentuh Net',
        rule: 'Raket maupun anggota tubuh pemain tidak boleh menyentuh net atau melangkah ke bidang lawan saat bola masih hidup dalam reli.',
        penalty: 'Menyentuh net atau menerobos bidang lawan → poin langsung untuk lawan.',
      },
      {
        title: 'Batas Tunggal vs Ganda',
        rule: 'Tunggal memakai lapangan sempit (5,18 m) dan panjang penuh saat servis maupun reli. Ganda memakai lebar penuh (6,10 m), namun garis belakang servis lebih pendek 0,76 m.',
        penalty: 'Kok keluar garis yang berlaku → out, poin untuk lawan.',
      },
    ],
    positionsOrEvents: [
      {
        code: 'SGL',
        title: 'Pemain Tunggal',
        description: 'Menguasai seluruh lapangan lewat split-step cepat, footwork 6 sudut, dan pengaturan tempo lob-dropshot.',
      },
      {
        code: 'NET',
        title: 'Pemain Depan (Ganda)',
        description: 'Menjaga area depan net untuk servis pendek, netting tipis, pencegatan drive, dan memancing bola tanggung.',
      },
      {
        code: 'BLP',
        title: 'Pemain Belakang (Ganda)',
        description: 'Menjaga garis belakang untuk jump smash bertenaga, lob dalam, dan pengembalian bola jauh.',
      },
      {
        code: 'UMP',
        title: 'Wasit Utama (Umpire)',
        description: 'Memimpin jalannya pertandingan dari kursi tinggi, mengesahkan skor, dan memanggil fault.',
      },
    ],
    safetyAndTeachingTips: [
      'Gunakan pegangan dasar forehand (jabat tangan) dan backhand (ibu jari di sisi lebar gagang) sebelum melatih pukulan keras.',
      'Latih jarak aman antar siswa agar ayunan raket tidak mengenai teman di samping.',
      'Gunakan sepatu karet non-marking agar tidak licin dan terhindar dari keseleo saat lunge ke depan.',
    ],
    keyTakeaways: [
      'Ukuran lapangan bulu tangkis BWF adalah 13,40 m × 6,10 m (ganda) dan 5,18 m (tunggal).',
      'Tinggi net di bagian tengah 1,524 m dan di kedua tiang 1,55 m.',
      'Servis wajib dilakukan diagonal dengan tinggi kontak kok di bawah 1,15 m.',
      'Pukulan dasar utama meliputi servis pendek/panjang, lob (clear), dropshot, smash, dan footwork.',
    ],
  },

  senam_lantai: {
    id: 'senam_lantai',
    name: 'Senam Lantai',
    subtitle: 'Kelenturan, Keseimbangan, Koordinasi & Keamanan Matras',
    organization: 'FIG (Internasional) · PERSANI (Indonesia)',
    history:
      'Senam berasal dari tradisi Yunani Kuno (gymnastics) untuk melatih kekuatan dan ketangkasan tubuh. Di Indonesia, senam lantai menjadi bagian inti PJOK SD karena membangun keseimbangan, kelenturan tulang belakang, dan keberanian terukur.',
    objective:
      'Melakukan rangkaian gerak akrobatik dasar di atas matras dengan alur halus, postur terkendali, keseimbangan mantap, dan pendaratan aman.',
    playersSummary: 'Perorangan dengan pendamping/spotter dan pengawasan guru',
    durationSummary: 'Ditentukan oleh kerapian bentuk gerak, keseimbangan (tahan 3–5 detik), dan keamanan',
    fieldSpecs: [
      { label: 'Lantai Pegas (FIG)', value: '12 × 12 m' },
      { label: 'Matras Guling PJOK SD', value: '3,6 × 1,5 m (tebal 8–10 cm)' },
      { label: 'Bantalan Keamanan', value: 'Area kuning di luar tepi matras' },
      { label: 'Waktu Tahan Keseimbangan', value: '3–5 detik stabil' },
    ],
    rules: [
      {
        title: 'Keamanan Tengkuk Saat Guling',
        rule: 'Pada guling depan maupun belakang, dagu wajib ditekuk rapat ke dada agar berat badan bertumpu pada tengkuk/bahu bagian atas — bukan ubun-ubun kepala.',
        penalty: 'Tumpuan di puncak kepala berisiko cedera leher → hentikan segera dan koreksi posisi dagu.',
      },
      {
        title: 'Tetap di Dalam Jalur Matras',
        rule: 'Seluruh gerakan guling, sikap lilin, kayang, pesawat, dan meroda harus dimulai dan berakhir rapi di atas permukaan matras.',
        penalty: 'Bagian tubuh keluar matras memicu pengurangan nilai kerapian & risiko benturan.',
      },
      {
        title: 'Sikap Akhir & Keseimbangan',
        rule: 'Pada gerakan tahan seperti sikap lilin, kayang, dan sikap pesawat, pesenam menahan postur stabil minimal 3–5 detik sebelum kembali ke sikap tegak.',
        penalty: 'Goyang atau cepat jatuh menurunkan nilai kontrol tubuh.',
      },
    ],
    positionsOrEvents: [
      {
        code: 'PSN',
        title: 'Pesenam (Peraga)',
        description: 'Melakukan rangkaian senam lantai secara tenang, halus, dan penuh kendali di atas matras.',
      },
      {
        code: 'PND',
        title: 'Pendamping (Spotter)',
        description: 'Berdiri di samping matras untuk siap menopang pinggang/bahu agar siswa aman terutama saat kayang & sikap lilin.',
      },
      {
        code: 'JRI',
        title: 'Juri / Guru PJOK',
        description: 'Mengamati kerapian garis tubuh, kelurusan kaki, penempatan dagu, dan stabilitas akhir.',
      },
    ],
    safetyAndTeachingTips: [
      'Wajib lakukan pemanasan menyeluruh terutama leher, pergelangan tangan, bahu, pinggang, dan pergelangan kaki.',
      'Gunakan matras tebal minimal 8 cm yang bersih, rata, dan tidak bergeser di lantai.',
      'Jangan pernah mendorong leher siswa saat guling depan — cukup bimbing lembut arah dagu ke dada.',
      'Selalu siapkan pendamping (spotter) untuk gerakan sikap lilin dan kayang bagi pemula.',
    ],
    keyTakeaways: [
      'Pada guling depan & belakang, dagu menempel di dada dan tumpuan di tengkuk/bahu atas, bukan ubun-ubun.',
      'Sikap lilin mengutamakan kaki lurus rapat vertikal ke atas dengan tangan menopang pinggul.',
      'Sikap pesawat melatih keseimbangan satu kaki dengan badan dan kaki belakang sejajar horizontal.',
      'Meroda (cartwheel) dilakukan menyamping berurutan: tangan – tangan – kaki – kaki.',
    ],
  },
};

