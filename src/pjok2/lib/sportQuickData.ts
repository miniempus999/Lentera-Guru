import type { SportSlug } from './sportAudioEngine';

export interface QuickQuizQuestion {
  q: string;
  options: [string, string, string, string];
  answerIdx: number;
  explain: string;
}

export interface RubricCriterion {
  id: string;
  title: string;
  levels: [string, string, string, string]; // index 0 = skor 1, index 3 = skor 4
}

export interface SportQuickPack {
  sport: SportSlug;
  title: string;
  quiz: QuickQuizQuestion[];
  rubric: RubricCriterion[];
}

export const SPORT_QUICK_PACKS: Record<SportSlug, SportQuickPack> = {
  senam_lantai: {
    sport: 'senam_lantai',
    title: 'Senam Lantai',
    quiz: [
      {
        q: 'Saat melakukan guling depan, bagian tubuh mana yang pertama kali menyentuh matras setelah telapak tangan?',
        options: ['Ubun-ubun kepala', 'Tengkuk / pundak belakang', 'Dahi depan', 'Samping telinga'],
        answerIdx: 1,
        explain: 'Merapatkan dagu ke dada membuat tengkuk/pundak menyentuh matras sehingga putaran mulus dan leher aman.',
      },
      {
        q: 'Sikap yang benar saat menahan posisi sikap lilin (shoulderstand) adalah...',
        options: ['Menoleh ke samping melihat teman', 'Lutut ditekuk rendah', 'Kaki lurus vertikal ditopang tangan di pinggang', 'Bertumpu penuh hanya pada leher'],
        answerIdx: 2,
        explain: 'Siku dan pundak menopang tubuh di matras, tangan menyangga pinggang, dan tungkai lurus vertikal ke atas.',
      },
      {
        q: 'Pada gerakan meroda (cartwheel), urutan tumpuan yang benar adalah...',
        options: ['Kedua tangan bersamaan lalu kedua kaki', 'Kaki kanan – tangan – kaki kiri', 'Tangan – tangan – kaki – kaki satu garis lurus', 'Dahi – tangan – kaki'],
        answerIdx: 2,
        explain: 'Meroda dilakukan menyamping berurutan tangan–tangan–kaki–kaki pada satu garis lurus.',
      },
      {
        q: 'Hal yang dilarang saat menurunkan badan dari posisi kayang adalah...',
        options: ['Menekuk dagu ke dada perlahan', 'Menjatuhkan kepala langsung ke matras', 'Menurunkan bahu perlahan', 'Menjaga kedua kaki tetap menapak'],
        answerIdx: 1,
        explain: 'Selalu tekuk dagu ke dada dan turunkan bahu secara terkendali agar leher dan punggung aman.',
      },
    ],
    rubric: [
      {
        id: 'awal',
        title: 'Sikap Awal & Kesiapan',
        levels: ['Belum siap / ragu-ragu', 'Cukup siap namun posisi kurang tepat', 'Siap dengan posisi tubuh baik', 'Sangat mantap, fokus, & aman'],
      },
      {
        id: 'inti',
        title: 'Pelaksanaan Gerakan Inti',
        levels: ['Gerakan kaku / belum sesuai teknik', 'Mulai sesuai namun perlu bantuan', 'Benar dan cukup lancar', 'Lancar, presisi, & sesuai teknik'],
      },
      {
        id: 'akhir',
        title: 'Sikap Akhir & Keseimbangan',
        levels: ['Jatuh / kehilangan keseimbangan', 'Berdiri kurang stabil', 'Mendarat stabil dan rapi', 'Seimbang sempurna & hormat'],
      },
      {
        id: 'sikap',
        title: 'Disiplin & Keselamatan',
        levels: ['Kurang memperhatikan keselamatan', 'Perlu diingatkan aturan matras', 'Tertib & kooperatif', 'Sangat disiplin & membantu teman'],
      },
    ],
  },
  bulu_tangkis: {
    sport: 'bulu_tangkis',
    title: 'Bulu Tangkis',
    quiz: [
      {
        q: 'Pada servis pendek backhand sesuai aturan BWF, tinggi maksimum perkenaan shuttlecock dari lantai adalah...',
        options: ['0,85 meter', '1,15 meter', '1,55 meter', '1,75 meter'],
        answerIdx: 1,
        explain: 'Batas perkenaan servis resmi BWF adalah 1,15 meter dari permukaan lapangan.',
      },
      {
        q: 'Kesalahan "foot fault" pada saat melakukan servis terjadi apabila...',
        options: ['Kok melintas tipis di atas net', 'Pemain menginjak garis atau mengangkat kaki sebelum kontak', 'Menggunakan pegangan backhand', 'Pandangan mengarah ke penerima'],
        answerIdx: 1,
        explain: 'Saat servis dipukul, kedua kaki server wajib menapak diam di dalam kotak servis tanpa menginjak garis.',
      },
      {
        q: 'Mengapa pemain dianjurkan selalu kembali ke posisi tengah (base) setelah memukul kok?',
        options: ['Agar tidak terkena cahaya lampu', 'Supaya jarak jangkauan ke 6 sudut lapangan seimbang', 'Untuk menghindari wasit', 'Supaya servis tidak diulang'],
        answerIdx: 1,
        explain: 'Posisi tengah memudahkan pemain menjangkau pukulan ke sudut depan, samping, maupun belakang dengan cepat.',
      },
      {
        q: 'Perbedaan utama antara pukulan lob dan drop shot adalah...',
        options: ['Lob jatuh tipis depan net, drop shot ke belakang', 'Lob melambung tinggi ke belakang, drop shot menukik tipis depan net', 'Keduanya harus dipukul mendatar keras', 'Drop shot hanya boleh dari belakang'],
        answerIdx: 1,
        explain: 'Lob mengirim kok tinggi ke garis belakang, sedangkan drop shot menjatuhkannya pelan tepat di dekat net lawan.',
      },
    ],
    rubric: [
      {
        id: 'pegangan',
        title: 'Teknik Pegangan Raket (Grip)',
        levels: ['Belum tepat / menggenggam kaku', 'Mulai benar namun sering berubah', 'Tepat sesuai jenis pukulan', 'Sangat luwes, rileks, & presisi'],
      },
      {
        id: 'pukulan',
        title: 'Akurasi Pukulan & Kontak Kok',
        levels: ['Sering luput / keluar lapangan', 'Masuk sesekali namun kurang terarah', 'Terarah dan konsisten', 'Tajam, tepat sasaran, & bervariasi'],
      },
      {
        id: 'footwork',
        title: 'Langkah Kaki (Footwork)',
        levels: ['Cenderung diam di tempat', 'Bergerak lambat mengejar kok', 'Aktif & kembali ke tengah', 'Ringan, cepat, & sangat seimbang'],
      },
      {
        id: 'sportif',
        title: 'Sportivitas & Pemahaman Aturan',
        levels: ['Sering salah aturan servis/garis', 'Perlu arahan skor & batas', 'Taat aturan & jujur', 'Sangat sportif & menghargai lawan'],
      },
    ],
  },
  atletik: {
    sport: 'atletik',
    title: 'Atletik',
    quiz: [
      {
        q: 'Urutan tiga aba-aba resmi pada start jongkok lari jarak pendek adalah...',
        options: ['Siap – Bersedia – Lari', 'Bersedia – Siap – Ya!', 'Mulai – Siap – Lari', 'Siap – Tahan – Ya!'],
        answerIdx: 1,
        explain: 'Aba-aba resmi adalah Bersedia, Siap, lalu Ya! (atau bunyi peluit/tembakan start).',
      },
      {
        q: 'Apa akibatnya jika kaki pelompat jauh melewati garis papan tolak (menginjak plastisin merah)?',
        options: ['Jarak ditambah 10 cm', 'Lompatan tetap sah', 'Lompatan dinyatakan diskualifikasi (foul)', 'Langsung mendapat nilai penuh'],
        answerIdx: 2,
        explain: 'Tolakan yang melewati batas depan papan tolak dianggap tidak sah (foul jump) dan tidak diukur.',
      },
      {
        q: 'Pada lomba lari estafet 4×100 m, panjang zona pergantian tongkat resmi adalah...',
        options: ['10 meter', '20 meter', '30 meter', '50 meter'],
        answerIdx: 2,
        explain: 'Zona pergantian tongkat (exchange zone) resmi atletik kini sepanjang 30 meter.',
      },
      {
        q: 'Pada saat mendarat di bak pasir lompat jauh, posisi badan yang benar adalah...',
        options: ['Condong ke depan dengan kedua kaki sejajar', 'Jatuh telentang ke belakang', 'Mendarat bertumpu satu tumit lalu duduk', 'Melompat menyamping keluar bak'],
        answerIdx: 0,
        explain: 'Condong ke depan mencegah badan jatuh ke belakang sehingga jarak lompatan tidak berkurang.',
      },
    ],
    rubric: [
      {
        id: 'awalan',
        title: 'Sikap Awal / Start / Awalan',
        levels: ['Belum sesuai aba-aba / kaku', 'Cukup baik namun kurang fokus', 'Tepat & stabil saat bersedia/siap', 'Sangat eksplosif & disiplin'],
      },
      {
        id: 'teknik',
        title: 'Teknik Gerak Utama',
        levels: ['Langkah/tolakan belum tepat', 'Mulai terkoordinasi', 'Koordinasi tangan & kaki baik', 'Sangat efektif & bertenaga'],
      },
      {
        id: 'aturan',
        title: 'Ketepatan Garis / Zona / Jalur',
        levels: ['Sering keluar jalur / foul', 'Sesekali melanggar batas', 'Patuh jalur & papan tolak', 'Presisi sempurna tanpa pelanggaran'],
      },
      {
        id: 'akhir',
        title: 'Akhiran / Finis & Sportivitas',
        levels: ['Berhenti sebelum garis / kurang tertib', 'Menyelesaikan dengan cukup baik', 'Melewati finis tuntas & tertib', 'Maksimal, aman, & suportif'],
      },
    ],
  },
  bola_voli: {
    sport: 'bola_voli',
    title: 'Bola Voli',
    quiz: [
      {
        q: 'Saat melakukan passing bawah, bola seharusnya memantul pada bagian...',
        options: ['Kepalan jari tangan', 'Lengan bawah yang lurus dan rapat', 'Siku bagian dalam', 'Punggung telapak tangan'],
        answerIdx: 1,
        explain: 'Lengan bawah membentuk permukaan datar sehingga pantulan bola mudah dikontrol menuju Tosser.',
      },
      {
        q: 'Ke arah mana para pemain berotasi ketika tim berhasil merebut hak servis?',
        options: ['Berlawanan jarum jam', 'Searah jarum jam', 'Bebas bertukar tempat', 'Tetap di posisi semula'],
        answerIdx: 1,
        explain: 'Setiap tim memperoleh poin perpindahan servis (side-out), semua 6 pemain bergeser satu posisi searah jarum jam.',
      },
      {
        q: 'Salah satu aturan utama posisi Libero dalam bola voli adalah...',
        options: ['Boleh smash di depan net', 'Wajib melakukan servis pertama', 'Khusus bertahan di zona belakang & tidak boleh blok/smash di atas net', 'Menggantikan posisi wasit'],
        answerIdx: 2,
        explain: 'Libero memakai seragam berbeda dan bertugas menjaga pertahanan zona belakang.',
      },
      {
        q: 'Kapan waktu lompat terbaik bagi Blocker saat membendung smash lawan (Block Net)?',
        options: ['Sebelum bola diumpan Tosser', 'Sesaat setelah spiker lawan melompat', 'Setelah bola menyentuh lantai', 'Saat wasit meniup peluit'],
        answerIdx: 1,
        explain: 'Melompat sesaat setelah spiker lawan membuat tangan blocker berada di puncak tepat saat bola dipukul.',
      },
    ],
    rubric: [
      {
        id: 'sikap',
        title: 'Sikap Siap & Posisi Tubuh',
        levels: ['Berdiri kaku / lutut lurus', 'Cukup siap namun lambat bergerak', 'Lutut tekuk & siap bergerak', 'Sangat aktif & posisi ideal'],
      },
      {
        id: 'kontak',
        title: 'Perkenaan Bola (Passing / Servis / Block)',
        levels: ['Pantulan liar / sering gagal', 'Mulai terkontrol sesekali', 'Kontak bersih & terarah', 'Sangat akurat & konsisten'],
      },
      {
        id: 'rotasi',
        title: 'Kerja Sama Tim & Rotasi',
        levels: ['Bingung posisi / bermain sendiri', 'Perlu diarahkan saat rotasi', 'Memahami peran & rotasi', 'Komunikatif & kompak'],
      },
      {
        id: 'aturan',
        title: 'Disiplin Net & Sportivitas',
        levels: ['Sering menyentuh net / garis', 'Sesekali melanggar', 'Taat aturan net & garis', 'Sangat sportif & fair play'],
      },
    ],
  },
  sepak_bola: {
    sport: 'sepak_bola',
    title: 'Sepak Bola',
    quiz: [
      {
        q: 'Bagian kaki yang paling akurat untuk melakukan passing datar jarak pendek adalah...',
        options: ['Ujung jari kaki', 'Kaki bagian dalam', 'Tumit belakang', 'Lutut'],
        answerIdx: 1,
        explain: 'Kaki bagian dalam memiliki bidang sentuh lebar sehingga arah operan datar lebih presisi.',
      },
      {
        q: 'Saat menendang keras (shooting) menggunakan punggung kaki, posisi badan yang benar adalah...',
        options: ['Condong ke belakang', 'Sedikit condong ke depan dengan mata fokus ke bola', 'Menghadap menyamping jauh dari bola', 'Melompat tinggi sebelum menyentuh bola'],
        answerIdx: 1,
        explain: 'Badan sedikit condong ke depan menjaga bola melesat tajam dan tidak melambung tinggi di atas mistar.',
      },
      {
        q: 'Seorang penyerang berada dalam posisi offside apabila saat bola diumpan...',
        options: ['Berada di area sendiri', 'Lebih dekat ke gawang lawan dibanding bek kedua terakhir lawan', 'Sejajar dengan bek terakhir lawan', 'Menerima bola langsung dari lemparan ke dalam'],
        answerIdx: 1,
        explain: 'Offside terjadi jika posisi penyerang mendahului bola dan bek kedua terakhir di area permainan lawan.',
      },
      {
        q: 'Tujuan utama melakukan kontrol (stopping) bola sebelum mengumpan adalah...',
        options: ['Membuang waktu pertandingan', 'Menyiapkan posisi bola agar nyaman ditendang/diumpan', 'Menghindari kiper', 'Membuat lawan terkena kartu'],
        answerIdx: 1,
        explain: 'Kontrol yang lembut menjaga bola tetap dekat dengan kaki sehingga keputusan berikutnya lebih tepat.',
      },
    ],
    rubric: [
      {
        id: 'kontrol',
        title: 'Kontrol & Dribbling Bola',
        levels: ['Bola sering lepas jauh', 'Mulai terkontrol namun lambat', 'Bola dekat kaki & terarah', 'Sangat lincah & kepala tegak'],
      },
      {
        id: 'passing',
        title: 'Akurasi Passing & Shooting',
        levels: ['Sering melenceng jauh', 'Tepat sesekali', 'Kuat & cukup akurat', 'Sangat akurat & tepat sasaran'],
      },
      {
        id: 'taktik',
        title: 'Pergerakan & Disiplin Posisi',
        levels: ['Bergerombol mengejar bola', 'Kadang lupa menjaga area', 'Posisi & ruang cukup baik', 'Pintar membuka ruang & onside'],
      },
      {
        id: 'sportif',
        title: 'Fair Play & Kerja Sama',
        levels: ['Bermain egois / tekel kasar', 'Perlu pengingat kerja tim', 'Mau mengumpan & sportif', 'Teladan fair play & kolaboratif'],
      },
    ],
  },
  bola_basket: {
    sport: 'bola_basket',
    title: 'Bola Basket',
    quiz: [
      {
        q: 'Pelanggaran "double dribble" terjadi apabila pemain...',
        options: ['Melakukan chest pass ke rekan', 'Mendribble lagi setelah bola dipegang dua tangan', 'Menembak dari luar garis 3 poin', 'Berlari sambil mendribble cepat'],
        answerIdx: 1,
        explain: 'Setelah menghentikan dribble dengan memegang bola dua tangan, pemain harus mengoper atau menembak.',
      },
      {
        q: 'Berapa detik batas maksimal penyerang berdiri diam di dalam area paint lawan?',
        options: ['2 detik', '3 detik', '5 detik', '8 detik'],
        answerIdx: 1,
        explain: 'Aturan 3 detik melarang pemain penyerang diam terlalu lama di dalam area terlarang lawan.',
      },
      {
        q: 'Dalam teknik menembak BEEF, huruf "F" berarti...',
        options: ['Fast break', 'Follow-through (gerak lanjut pergelangan tangan)', 'Foul line', 'Footwork'],
        answerIdx: 1,
        explain: 'Balance, Eyes, Elbow, dan Follow-through adalah kunci tembakan basket yang stabil dan melambung bagus.',
      },
      {
        q: 'Operan yang paling tepat digunakan untuk melewati penjagaan lawan dari jarak dekat-sedang adalah...',
        options: ['Lemparan bebas', 'Bounce pass (operan pantul)', 'Slam dunk', 'Lay-up'],
        answerIdx: 1,
        explain: 'Bounce pass memantul di lantai melewati celah tangan dan lutut lawan sehingga aman diterima rekan.',
      },
    ],
    rubric: [
      {
        id: 'dribble',
        title: 'Teknik Dribble & Kontrol',
        levels: ['Menampar bola / sering lepas', 'Cukup baik namun menatap bola', 'Ujung jari mantap & aman', 'Lincah, kepala tegak, & kreatif'],
      },
      {
        id: 'pass',
        title: 'Operan (Chest / Bounce / Overhead)',
        levels: ['Sering melenceng / terlalu pelan', 'Cukup tepat untuk jarak dekat', 'Cepat, datar, & tepat sasaran', 'Sangat akurat & membaca celah'],
      },
      {
        id: 'shoot',
        title: 'Shooting / Lay-Up (BEEF)',
        levels: ['Posisi siku melebar / datar', 'Teknik mulai sesuai', 'Parabola & langkah 2 tepat', 'Sangat seimbang & persentase tinggi'],
      },
      {
        id: 'aturan',
        title: 'Disiplin Aturan & Kerja Tim',
        levels: ['Sering traveling / double dribble', 'Sesekali melanggar waktu', 'Patuh aturan & bekerja sama', 'Sangat sportif & komunikatif'],
      },
    ],
  },
};
