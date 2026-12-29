import type { SportSlug } from './sportAudioEngine';

export interface ComparisonItem {
  id: string;
  technique: string;
  correctTitle: string;
  correctPoints: string[];
  wrongTitle: string;
  wrongPoints: string[];
  fixTip: string;
  safetyNote: string;
  /** Optional linked violation ID in the 3D scene for instant demo. */
  violationId?: string;
}

export interface LkpdReflection {
  question: string;
}

export interface SportTeachingPack {
  sport: SportSlug;
  title: string;
  subtitle: string;
  accentHex: string;
  comparisons: ComparisonItem[];
  reflections: LkpdReflection[];
}

export const SPORT_TEACHING_PACKS: Record<SportSlug, SportTeachingPack> = {
  senam_lantai: {
    sport: 'senam_lantai',
    title: 'Senam Lantai',
    subtitle: 'Guling Depan · Guling Belakang · Sikap Lilin · Kayang · Meroda · Handstand',
    accentHex: '#F59E0B',
    comparisons: [
      {
        id: 'guling_depan',
        technique: 'Guling Depan (Forward Roll)',
        correctTitle: 'Tumpuan Tengkuk & Badan Membulat',
        correctPoints: [
          'Dagu dirapatkan rapat ke dada sejak awalan.',
          'Tengkuk/pundak belakang menyentuh matras terlebih dahulu.',
          'Lutut dipeluk erat hingga bangun jongkok seimbang.',
        ],
        wrongTitle: 'Tumpuan Ubun-Ubun (Berbahaya)',
        wrongPoints: [
          'Kepala menengadah sehingga ubun-ubun membentur matras.',
          'Punggung lurus kaku membuat gerakan terasa seperti jatuh keras.',
          'Kaki terbuka melebar sehingga sulit berdiri kembali.',
        ],
        fixTip: 'Latih siswa menjepit kertas/sapu tangan di bawah dagu saat mengguling.',
        safetyNote: 'Selalu gunakan matras tebal & pengawas (spotter) di samping.',
      },
      {
        id: 'sikap_lilin',
        technique: 'Sikap Lilin (Shoulderstand)',
        correctTitle: 'Lurus Vertikal Bertumpu Pundak',
        correctPoints: [
          'Tengkuk, pundak, dan siku menempel mantap di matras.',
          'Kedua tangan menyangga pinggang/pinggul dengan kuat.',
          'Tungkai dan ujung kaki lurus sejajar vertikal ke atas.',
        ],
        wrongTitle: 'Punggung Melengkung & Kaki Miring',
        wrongPoints: [
          'Tumpuan terlalu berat ke leher tanpa bantuan siku.',
          'Lutut ditekuk atau kaki jatuh miring ke depan/samping.',
          'Kepala menoleh ke kiri/kanan saat menahan posisi.',
        ],
        fixTip: 'Minta pasangan membantu meluruskan ujung kaki tepat di atas bahu.',
        safetyNote: 'Dilarang menolehkan kepala selama berada di posisi sikap lilin.',
      },
      {
        id: 'kayang',
        technique: 'Kayang (Bridge)',
        correctTitle: 'Lengkung Busur Seimbang',
        correctPoints: [
          'Telapak tangan dan kaki menapak penuh sejajar di matras.',
          'Pinggul didorong tinggi ke atas dengan lengan lurus kokoh.',
          'Pandangan rileks mengarah ke antara kedua telapak tangan.',
        ],
        wrongTitle: 'Bahu Kaku & Tumit Terangkat',
        wrongPoints: [
          'Siku ditekuk sehingga kepala hampir menyentuh matras.',
          'Tumit jinjit berlebihan dan jarak tangan-kaki terlalu jauh.',
          'Langsung turun tanpa menekuk dagu ke dada.',
        ],
        fixTip: 'Lakukan pemanasan punggung dan pergelangan tangan terlebih dahulu.',
        safetyNote: 'Turun perlahan dengan menurunkan bahu terlebih dahulu, bukan kepala.',
      },
      {
        id: 'meroda',
        technique: 'Meroda (Cartwheel)',
        correctTitle: 'Lintasan Lurus & Kaki Lurus Terbuka',
        correctPoints: [
          'Tumpuan tangan–tangan–kaki–kaki berurutan di satu garis lurus.',
          'Pinggul lewat tepat vertikal di atas bahu.',
          'Kedua lutut dan ujung kaki lurus runcing di udara.',
        ],
        wrongTitle: 'Gerakan Melenceng & Lutut Ditekuk',
        wrongPoints: [
          'Kedua tangan mendarat bersamaan (bukan bergantian).',
          'Pinggul rendah dan lutut menekuk ke depan.',
          'Mendarat di luar garis lurus matras.',
        ],
        fixTip: 'Tempelkan selotip garis lurus di matras sebagai panduan pendaratan.',
        safetyNote: 'Pastikan area samping matras bebas barang dan siswa lain.',
      },
    ],
    reflections: [
      { question: 'Mengapa dagu harus dirapatkan ke dada saat melakukan guling depan?' },
      { question: 'Bagian tubuh mana yang menjadi tumpuan utama pada gerakan sikap lilin?' },
      { question: 'Apa satu hal penting yang perlu kamu perbaiki pada gerakan senam pilihanmu hari ini?' },
    ],
  },
  bulu_tangkis: {
    sport: 'bulu_tangkis',
    title: 'Bulu Tangkis',
    subtitle: 'Servis Pendek · Servis Flick · Lob · Drive · Drop Shot · Smash · Netting',
    accentHex: '#14B8A6',
    comparisons: [
      {
        id: 'servis_pendek',
        technique: 'Servis Pendek Backhand',
        correctTitle: 'Perkenaan di Bawah Pinggang (< 1,15 m)',
        correctPoints: [
          'Pegang raket dengan backhand grip, siku sedikit diangkat.',
          'Kedua kaki menapak diam di dalam kotak servis.',
          'Shuttlecock didorong halus melintas tipis di atas net.',
        ],
        wrongTitle: 'Foot Fault / Servis Terlalu Tinggi',
        wrongPoints: [
          'Kaki menginjak garis atau diangkat sebelum raket mengenai kok.',
          'Perkenaan kok di atas batas 1,15 m (pelanggaran servis).',
          'Dorongan terlalu keras sehingga kok melambung mudah dismash.',
        ],
        fixTip: 'Latih sasaran kok jatuh tepat di dekat garis servis depan lawan.',
        safetyNote: 'Jaga jarak aman antar pasangan saat berlatih servis di aula.',
        violationId: 'foot_fault',
      },
      {
        id: 'smash',
        technique: 'Smash Forehand',
        correctTitle: 'Titik Kontak Tinggi & Gerakan Cambuk',
        correctPoints: [
          'Posisi badan menyamping dengan bahu tidak dominan mengarah ke net.',
          'Kontak raket dilakukan di titik tertinggi di depan kepala.',
          'Pergelangan tangan melecut tajam diikuti langkah pemulihan (recovery).',
        ],
        wrongTitle: 'Terlambat Memukul & Raket Mengayun Lebar',
        wrongPoints: [
          'Kok dipukul di belakang kepala sehingga arah melambung keluar.',
          'Hanya mengandalkan kekuatan lengan tanpa rotasi pinggang.',
          'Tidak kembali ke posisi siap di tengah lapangan.',
        ],
        fixTip: 'Gunakan pegangan forehand yang rileks lalu genggam erat saat kontak.',
        safetyNote: 'Pastikan ruang belakang bebas sebelum melompat mendarat.',
      },
      {
        id: 'double_hit',
        technique: 'Kontak Raket & Disiplin Pukulan',
        correctTitle: 'Satu Ayunan Bersih & Tenang',
        correctPoints: [
          'Raket mengenai kok hanya satu kali dalam satu ayunan.',
          'Fokuskan pandangan pada gabus kok saat mendekati net.',
          'Jaga posisi raket tidak menyentuh jaring/net.',
        ],
        wrongTitle: 'Double Hit / Menyentuh Net',
        wrongPoints: [
          'Kok terseret atau terkena raket dua kali berturut-turut.',
          'Raket/tubuh menyentuh pita atas net saat netting.',
          'Terburu-buru mengayun tanpa mengatur langkah kaki (footwork).',
        ],
        fixTip: 'Biasakan langkah split-step sebelum mengejar kok ke enam sudut.',
        safetyNote: 'Hati-hati benturan raket saat bermain ganda.',
        violationId: 'double_hit',
      },
    ],
    reflections: [
      { question: 'Apa perbedaan utama arah lintasan antara servis pendek dan servis flick?' },
      { question: 'Mengapa pemain harus segera kembali ke titik tengah setelah memukul?' },
      { question: 'Pegangan raket mana yang paling nyaman kamu gunakan saat netting?' },
    ],
  },
  atletik: {
    sport: 'atletik',
    title: 'Atletik',
    subtitle: 'Lari F1 · Start Jongkok · Sprint 100 m · Estafet 4×100 m · Gawang · Lompat Jauh · Tolak Peluru',
    accentHex: '#38BDF8',
    comparisons: [
      {
        id: 'start_jongkok',
        technique: 'Start Jongkok (Bersedia · Siap · Ya)',
        correctTitle: 'Posisi Siap Pinggul Lebih Tinggi',
        correctPoints: [
          'Saat "Bersedia", jari membentuk huruf V tepat di belakang garis start.',
          'Saat "Siap", pinggul diangkat sedikit lebih tinggi dari bahu.',
          'Pandangan turun sekitar 1–2 meter di depan garis.',
        ],
        wrongTitle: 'Curi Start / Berdiri Terlalu Cepat',
        wrongPoints: [
          'Tangan melewati garis putih start.',
          'Tolakan kaki dilakukan sebelum aba-aba "Ya!" berbunyi.',
          'Langsung tegak berdiri pada 2 langkah pertama.',
        ],
        fixTip: 'Lakukan percepatan bertahap dengan condong badan 10–15 m awal.',
        safetyNote: 'Pastikan lintasan bersih dari kerikil dan air sebelum sprint.',
        violationId: 'false_start',
      },
      {
        id: 'lompat_jauh',
        technique: 'Lompat Jauh (Tolakan Papan)',
        correctTitle: 'Tolakan Tepat & Pendaratan Dua Kaki',
        correctPoints: [
          'Kaki terkuat menolak tepat di atas papan tolak putih.',
          'Ayunan lengan dan lutut diangkat tinggi saat melayang.',
          'Mendarat dengan kedua kaki sejajar dan badan condong ke depan.',
        ],
        wrongTitle: 'Melewati Papan (Diskualifikasi)',
        wrongPoints: [
          'Ujung sepatu menginjak garis plastisin merah di depan papan.',
          'Kecepatan awalan melambat tepat sebelum menolak.',
          'Jatuh terduduk jauh ke belakang saat mendarat di bak pasir.',
        ],
        fixTip: 'Tandai jarak awalan dengan jumlah langkah genap yang konsisten.',
        safetyNote: 'Ratakan pasir bak lompat setiap selesai satu giliran melompat.',
        violationId: 'foul_jump',
      },
      {
        id: 'estafet',
        technique: 'Estafet 4×100 m & Oper Tongkat',
        correctTitle: 'Oper Cepat di Dalam Zona Kuning',
        correctPoints: [
          'Penerima mulai berlari saat pemberi mencapai tanda cek (check mark).',
          'Tongkat dioper dengan aman di dalam zona pergantian 30 m.',
          'Pelari tetap berada di jalurnya masing-masing.',
        ],
        wrongTitle: 'Tongkat Jatuh / Keluar Jalur',
        wrongPoints: [
          'Penerima menoleh terus ke belakang sehingga lari melambat.',
          'Tongkat terlepas/jatuh atau melewati batas akhir zona.',
          'Berpindah jalur dan menghalangi pelari lain.',
        ],
        fixTip: 'Gunakan aba-aba singkat "Hop!" / "Ya!" saat tongkat siap dioper.',
        safetyNote: 'Berikan ruang aman di luar lintasan setelah selesai mengoper.',
        violationId: 'baton_drop',
      },
    ],
    reflections: [
      { question: 'Tuliskan 3 aba-aba resmi pada start jongkok beserta posisi tubuhnya!' },
      { question: 'Mengapa pada lompat jauh badan harus condong ke depan saat mendarat?' },
      { question: 'Rintangan apa saja yang harus dilalui pada sirkuit Lari F1?' },
    ],
  },
  bola_voli: {
    sport: 'bola_voli',
    title: 'Bola Voli',
    subtitle: 'Servis · Passing Bawah/Atas · Umpan/Tos · Smash · Block · Rotasi 6 Pemain',
    accentHex: '#0EA5E9',
    comparisons: [
      {
        id: 'passing_bawah',
        technique: 'Passing Bawah (Forearm Pass)',
        correctTitle: 'Lengan Lurus Rapat & Lutut Tekuk',
        correctPoints: [
          'Kedua lutut ditekuk rendah, badan sedikit condong ke depan.',
          'Kedua lengan lurus rapat dan perkenaan tepat di lengan bawah.',
          'Dorongan tenaga berasal dari ayunan bahu dan pelurusan tungkai.',
        ],
        wrongTitle: 'Siku Ditekuk & Bola Kena Tangan',
        wrongPoints: [
          'Mengayunkan tangan terlalu tinggi melebihi bahu.',
          'Bola mengenai kepalan tangan sehingga arah memantul liar.',
          'Kaki berdiri kaku lurus tanpa mengejar posisi bola.',
        ],
        fixTip: 'Bayangkan menahan bola di atas "papan datar" kedua lengan bawah.',
        safetyNote: 'Jangan mengaitkan jari saling silang agar ibu jari tidak cedera.',
      },
      {
        id: 'passing_atas',
        technique: 'Passing Atas / Tos (Set)',
        correctTitle: 'Jari Membentuk Mangkuk di Atas Dahi',
        correctPoints: [
          'Bola disambut di atas dahi menggunakan bantalan ujung jari.',
          'Kedua tangan membentuk segitiga terbuka menyerupai mangkuk.',
          'Dorongan lentur diikuti pelurusan siku dan pergelangan kaki.',
        ],
        wrongTitle: 'Bola Ditangkap / Double Contact',
        wrongPoints: [
          'Bola menempel terlalu lama di telapak tangan (carry/holding).',
          'Kedua tangan mendorong tidak bersamaan (double hit).',
          'Tangan menunggu terlalu rendah di depan dada.',
        ],
        fixTip: 'Selalu posisikan tubuh tepat di bawah bola sebelum mendorong.',
        safetyNote: 'Lakukan pemanasan jari tangan sebelum latihan tos berulang.',
      },
      {
        id: 'block_net',
        technique: 'Block Net (Bendungan)',
        correctTitle: 'Lengan Lurus, Jari Terbuka & Tepat Waktu',
        correctPoints: [
          'Berdiri siap ±30–40 cm dari net menghadap arah serangan lawan.',
          'Lompat vertikal sesaat setelah spiker lawan melompat.',
          'Kedua tangan lurus rapat, jari terbuka kuat menutup jalur smash tanpa menyentuh net.',
        ],
        wrongTitle: 'Terlalu Jauh dari Net / Menyentuh Net',
        wrongPoints: [
          'Lompat terlalu cepat sehingga sudah turun saat bola dipukul.',
          'Kedua tangan terbuka lebar sehingga bola mudah lolos di tengah.',
          'Tubuh atau telapak tangan menyentuh net (pelanggaran poin lawan).',
        ],
        fixTip: 'Fokuskan pandangan pada bahu dan arah ayunan spiker, bukan hanya bola.',
        safetyNote: 'Mendaratlah dengan dua kaki di area sendiri agar tidak menginjak kaki lawan.',
      },
      {
        id: 'rotasi_net',
        technique: 'Disiplin Net & Posisi Rotasi',
        correctTitle: 'Rotasi Searah Jarum Jam & Bersih Net',
        correctPoints: [
          'Setiap tim mendapat giliran servis, seluruh pemain bergeser searah jarum jam.',
          'Pemain depan menjaga jarak tangan agar tidak menyentuh pita atas net.',
          'Libero hanya bermain bertahan di zona belakang garis 3 m.',
        ],
        wrongTitle: 'Menyentuh Net / Salah Rotasi',
        wrongPoints: [
          'Jari atau badan menyentuh net saat melakukan smash/block.',
          'Urutan posisi pemain tidak sesuai daftar rotasi saat servis dipukul.',
          'Libero melakukan smash saat bola masih di atas ketinggian net.',
        ],
        fixTip: 'Hafalkan nomor posisi 1 (server) sampai 6 (tengah belakang).',
        safetyNote: 'Mendaratlah dengan dua kaki di area sendiri agar tidak menginjak kaki lawan.',
      },
    ],
    reflections: [
      { question: 'Di bagian lengan mana bola seharusnya memantul saat passing bawah?' },
      { question: 'Ke arah mana pemain berotasi ketika tim berhasil meraih poin servis?' },
      { question: 'Jelaskan peran khusus pemain Libero di dalam lapangan voli!' },
    ],
  },
  sepak_bola: {
    sport: 'sepak_bola',
    title: 'Sepak Bola',
    subtitle: 'Passing · Kontrol · Dribbling · Shooting · Sundulan · Posisi Offside',
    accentHex: '#10B981',
    comparisons: [
      {
        id: 'passing_kaki_dalam',
        technique: 'Passing Kaki Bagian Dalam',
        correctTitle: 'Kaki Tumpu Sejajar Bola & Engkel Terkunci',
        correctPoints: [
          'Kaki tumpu diletakkan tepat di samping bola mengarah ke target.',
          'Pergelangan kaki penendang dikunci membentuk sudut 90°.',
          'Gerak lanjut (follow-through) diarahkan lurus ke sasaran.',
        ],
        wrongTitle: 'Menendang Ujung Jari / Badan Condong Belakang',
        wrongPoints: [
          'Kaki tumpu terlalu jauh atau terlalu dekat dengan bola.',
          'Menendang memakai ujung jari kaki sehingga bola tidak akurat.',
          'Badan condong ke belakang membuat bola melambung tinggi.',
        ],
        fixTip: 'Latih umpan pendek berpasangan dengan 2 sentuhan: kontrol lalu umpan.',
        safetyNote: 'Gunakan sepatu olahraga dan pelindung tulang kering saat bermain.',
      },
      {
        id: 'kontrol_bola',
        technique: 'Kontrol / Menghentikan Bola',
        correctTitle: 'Tarik Kaki Sedikit untuk Meredam Laju Bola',
        correctPoints: [
          'Sambut bola menggunakan kaki bagian dalam, punggung kaki, atau telapak kaki sesuai arah datangnya bola.',
          'Saat bola menyentuh kaki, tarik kaki perlahan ke belakang mengikuti arah bola.',
          'Bola berhenti dekat kaki sehingga langsung siap dioper atau digiring.',
        ],
        wrongTitle: 'Kaki Kaku Sehingga Bola Memantul Jauh',
        wrongPoints: [
          'Kaki penahan ditegangkan kaku saat bola datang kencang.',
          'Mata sudah menoleh ke teman sebelum bola benar-benar terkontrol.',
          'Badan tidak menghadap ke arah datangnya bola.',
        ],
        fixTip: 'Bayangkan kaki seperti bantal empuk yang menyerap tenaga bola.',
        safetyNote: 'Gunakan sepatu bertali rapat dan hindari menerima bola keras dengan ujung jari.',
      },
      {
        id: 'kiper',
        technique: 'Teknik Kiper (Menangkap & Menepis)',
        correctTitle: 'Lutut Ditekuk, Telapak Terbuka & Menutup Sudut',
        correctPoints: [
          'Berdiri di depan garis gawang dengan kaki dibuka selebar bahu dan berat badan di ujung kaki.',
          'Untuk bola datar, sejajarkan badan dan rapatkan tangan di depan dada sebagai pengaman.',
          'Untuk bola jauh/keras ke sudut, dorong kaki menyamping menepis bola menjauh dari gawang.',
        ],
        wrongTitle: 'Berdiri Tegak Lurus & Terlambat Bereaksi',
        wrongPoints: [
          'Kaki rapat atau lurus sehingga sulit melompat cepat ke kiri/kanan.',
          'Menangkap bola keras hanya memakai satu tangan atau membelakangi bola.',
          'Berdiri terlalu menempel di garis gawang sehingga sudut tembak lawan terlalu lebar.',
        ],
        fixTip: 'Fokus selalu pada bola dan latih langkah geser (side-step) sebelum melompat.',
        safetyNote: 'Gunakan sarung tangan kiper dan area mendarat yang aman (rumput/matras).',
      },
      {
        id: 'shooting',
        technique: 'Shooting (Punggung Kaki)',
        correctTitle: 'Kontak Tengah Bola & Kepala Menunduk',
        correctPoints: [
          'Kaki penendang mengenai bola memakai punggung kaki (tali sepatu).',
          'Pandangan fokus ke bola, bahu sedikit condong ke depan.',
          'Kaki mendarat kokoh mengikuti arah tendangan.',
        ],
        wrongTitle: 'Bola Melayang Tinggi Jauh di Atas Gawang',
        wrongPoints: [
          'Tendangan mengenai bagian bawah bola dengan badan rebah ke belakang.',
          'Mata sudah menoleh ke gawang sebelum kaki menyentuh bola.',
          'Lengan tidak direntangkan untuk menjaga keseimbangan.',
        ],
        fixTip: 'Arahkan lutut tepat di atas bola sesaat sebelum menendang.',
        safetyNote: 'Pastikan penjaga gawang dan teman di belakang gawang siap.',
      },
      {
        id: 'offside',
        technique: 'Aturan Posisi Offside',
        correctTitle: 'Onside — Sejajar Bek Terakhir',
        correctPoints: [
          'Penyerang berlari sejajar atau di belakang bek kedua terakhir lawan.',
          'Mulai sprint tepat setelah bola terlepas dari kaki pengumpan.',
          'Tetap aktif membaca garis pertahanan lawan.',
        ],
        wrongTitle: 'Offside — Mendahului Bek Saat Umpan',
        wrongPoints: [
          'Posisi badan sudah lebih dekat ke gawang lawan dibanding bek saat bola diumpan.',
          'Menunggu diam di dekat gawang tanpa melihat garis bek.',
          'Tidak kembali ke posisi onside saat serangan dibangun ulang.',
        ],
        fixTip: 'Berlarilah menyamping sejajar bek untuk mencuri momentum umpan terobosan.',
        safetyNote: 'Hindari tekel keras dari belakang demi mencegah cedera engkel.',
      },
    ],
    reflections: [
      { question: 'Bagian kaki mana yang paling akurat untuk umpan datar jarak pendek?' },
      { question: 'Kapan seorang penyerang dinyatakan dalam posisi offside?' },
      { question: 'Mengapa badan harus sedikit condong ke depan saat melakukan shooting?' },
    ],
  },
  bola_basket: {
    sport: 'bola_basket',
    title: 'Bola Basket',
    subtitle: 'Chest/Bounce/Overhead Pass · Dribble · Lay-Up · Jump Shot · Aturan 3 Detik & 24s',
    accentHex: '#F97316',
    comparisons: [
      {
        id: 'dribble',
        technique: 'Dribble & Disiplin Langkah',
        correctTitle: 'Pantulan Ujung Jari & Kepala Tegak',
        correctPoints: [
          'Bola ditekan memakai bantalan ujung jari, bukan ditampar telapak.',
          'Tinggi pantulan sekitar pinggang dan terlindung dari jangkauan lawan.',
          'Pandangan menghadap ke depan membaca pergerakan rekan.',
        ],
        wrongTitle: 'Traveling / Double Dribble',
        wrongPoints: [
          'Berlari membawa bola lebih dari 2 langkah tanpa mendribble.',
          'Kembali mendribble setelah bola dipegang kedua tangan.',
          'Menatap terus ke bola di lantai.',
        ],
        fixTip: 'Latih dribble zig-zag sambil menyebut angka jari yang diangkat guru.',
        safetyNote: 'Perhatikan jarak dengan pemain lain saat berlari cepat.',
        violationId: 'traveling',
      },
      {
        id: 'shooting_beef',
        technique: 'Jump Shot / Lemparan Bebas (BEEF)',
        correctTitle: 'Seimbang, Siku Lurus, Gerak Lanjut Angsa',
        correctPoints: [
          'Balance: kaki selebar bahu menghadap lurus ke ring.',
          'Eyes & Elbow: mata fokus ke ring, siku berada tepat di bawah bola.',
          'Follow-through: pergelangan tangan melengkung lentur ke bawah.',
        ],
        wrongTitle: 'Siku Melebar & Tembakan Datar',
        wrongPoints: [
          'Mendorong bola dari depan dada memakai kedua telapak tangan.',
          'Bola melesat terlalu datar sehingga membentur ring depan.',
          'Berhenti menahan gerak tangan langsung setelah bola lepas.',
        ],
        fixTip: 'Bentuk parabola tinggi dengan membayangkan bola jatuh di atas ring.',
        safetyNote: 'Lakukan pendinginan dan hati-hati saat berebut rebound.',
      },
      {
        id: 'paint_rule',
        technique: 'Disiplin Area Paint & Shot Clock',
        correctTitle: 'Aktif Bergerak di Area Paint',
        correctPoints: [
          'Penyerang keluar-masuk area paint sebelum 3 detik.',
          'Tim membangun serangan terukur sebelum shot clock 24 detik habis.',
          'Komunikasi cepat antar Point Guard dan Center.',
        ],
        wrongTitle: 'Pelanggaran 3 Detik / Shot Clock',
        wrongPoints: [
          'Berdiri diam di area terlarang lawan lebih dari 3 detik berturut-turut.',
          'Terlambat menembak hingga buzzer 24 detik berbunyi.',
          'Menunggu bola tanpa bergerak membuka ruang.',
        ],
        fixTip: 'Pasang layar (pick & roll) lalu segera bergerak menuju ring atau keluar.',
        safetyNote: 'Jaga ruang mendarat penembak agar tidak terjadi cedera pergelangan kaki.',
        violationId: 'three_seconds',
      },
    ],
    reflections: [
      { question: 'Apa kepanjangan dan arti singkatan BEEF dalam teknik menembak basket?' },
      { question: 'Jelaskan perbedaan pelanggaran traveling dan double dribble!' },
      { question: 'Berapa detik batas maksimal penyerang berdiri di dalam area paint lawan?' },
    ],
  },
};
