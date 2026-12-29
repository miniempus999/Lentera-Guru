export interface ModelPartInfo {
  /** Normalized lookup key matching node/material names (lowercase) */
  key: string;
  /** Student-friendly Indonesian display name */
  label: string;
  /** Short category or role label */
  role?: string;
  /** Clear Indonesian explanation for elementary students */
  summary: string;
  /** Optional memorable fact */
  funFact?: string;
  /** Optional 3D anchor position in normalized model root local space */
  anchor?: [number, number, number];
}

interface GlossaryEntry {
  key: string;
  pattern: RegExp;
  label: string;
  role: string;
  summary: string;
  funFact?: string;
}

// Technical Sketchfab / Blender / Cinema4D boilerplate names we never show as educational parts
const NOISE_NAME_RE =
  /^(sketchfab|root|gltf|sceneroot|object|mesh|node|default|group|empty|armature|material|lambert|phong|bezier|circle|path|camera|light|sunlamp|plane|grid|wireframe|motext|cap_\d|text_\d|null_\d|cube_\d|pcube\d|cylinder_\d|sphere_\d|torus_\d|unnamed)/i;

// Check whether a raw GLB node/material name is just boilerplate, 3D text letter caps, or orbit curve
export function isNoisePartName(raw: string): boolean {
  const cleaned = raw.trim();
  if (!cleaned || cleaned.length < 2) return true;
  const lower = cleaned.toLowerCase();
  if (lower.includes("beziercircle") || lower.includes("orbit")) return true;
  // Ignore pure numeric / Object_XX / single-letter Cinema4D MoText geometry (e.g. "e_12_8", "T_4_35")
  if (/^object[_\s-]*\d+$/i.test(cleaned)) return true;
  if (/^material(\.\d+)?$/i.test(cleaned)) return true;
  if (/^[a-z]_\d+(_\d+)?$/i.test(cleaned)) return true;
  if (/^\d+_\d+(_\d+)?$/.test(cleaned)) return true;
  if (NOISE_NAME_RE.test(cleaned) && !/saturn_ring|sun|moon|earth|erath|lung|heart|brain/i.test(lower)) {
    return true;
  }
  return false;
}

const INDONESIAN_GLB_GLOSSARY: GlossaryEntry[] = [
  // === TATA SURYA (includes common Sketchfab typo "erath") ===
  {
    key: "sun",
    pattern: /\bsun\b|matahari/i,
    label: "Matahari",
    role: "Pusat Tata Surya",
    summary:
      "Bintang raksasa di tengah Tata Surya yang memancarkan cahaya dan panas. Gravitasi Matahari menjaga semua planet tetap bergerak rapi di orbitnya.",
    funFact: "Cahaya Matahari menempuh jarak sekitar 150 juta km dan sampai ke Bumi dalam 8 menit 20 detik.",
  },
  {
    key: "mercury",
    pattern: /mercury|merkurius/i,
    label: "Merkurius",
    role: "Planet ke-1",
    summary:
      "Planet terkecil dan paling dekat dengan Matahari. Permukaannya berbatu dan dipenuhi kawah seperti Bulan, dengan suhu siang sangat panas dan malam membeku.",
    funFact: "Satu tahun di Merkurius hanya berlangsung 88 hari Bumi.",
  },
  {
    key: "venus",
    pattern: /\bvenus\b/i,
    label: "Venus",
    role: "Planet ke-2",
    summary:
      "Planet paling panas di Tata Surya karena atmosfernya sangat tebal memerangkap panas. Sering terlihat terang sebagai Bintang Fajar atau Bintang Senja.",
    funFact: "Venus berputar berlawanan arah dengan Bumi sehingga Matahari terbit dari arah barat.",
  },
  {
    key: "earth",
    pattern: /\bearth\b|\berath\b|\bbumi\b/i,
    label: "Bumi",
    role: "Planet ke-3",
    summary:
      "Rumah bagi seluruh makhluk hidup! Jaraknya yang pas dengan Matahari membuat air tetap cair, sementara atmosfernya menyediakan oksigen dan melindungi kita.",
    funFact: "Sekitar 71% permukaan Bumi ditutupi lautan sehingga tampak biru dari luar angkasa.",
  },
  {
    key: "moon",
    pattern: /\bmoon\b|\bbulan\b/i,
    label: "Bulan",
    role: "Satelit Alami Bumi",
    summary:
      "Satelit alami yang mengelilingi Bumi sekitar setiap 29,5 hari. Bulan tidak menghasilkan cahaya sendiri melainkan memantulkan cahaya Matahari.",
    funFact: "Gaya tarik gravitasi Bulan memengaruhi terjadinya pasang dan surut air laut di Bumi.",
  },
  {
    key: "mars",
    pattern: /\bmars\b/i,
    label: "Mars",
    role: "Planet ke-4",
    summary:
      "Dijuluki Planet Merah karena tanah berbatunya mengandung banyak besi oksida (karat). Memiliki dua satelit alami kecil bernama Phobos dan Deimos.",
    funFact: "Di Mars terdapat gunung berapi tertinggi di Tata Surya, yaitu Olympus Mons.",
  },
  {
    key: "jupiter",
    pattern: /jupiter|yupiter/i,
    label: "Jupiter",
    role: "Planet ke-5",
    summary:
      "Planet terbesar di Tata Surya yang tersusun dari gas. Terkenal dengan garis-garis awan serta badai raksasa bernama Bintik Merah Besar.",
    funFact: "Rotasi Jupiter sangat cepat: satu hari di sana hanya sekitar 10 jam.",
  },
  {
    key: "saturn_ring",
    pattern: /saturn.?ring|cincin.?saturn/i,
    label: "Cincin Saturnus",
    role: "Cincin Es & Batuan",
    summary:
      "Lingkaran lebar yang mengelilingi Saturnus. Cincin ini bukan benda padat utuh, melainkan miliaran kepingan es, debu, dan batuan yang terus mengorbit.",
    funFact: "Lebar cincin Saturnus sangat luas, tetapi ketebalannya sebagian besar hanya puluhan meter.",
  },
  {
    key: "saturn",
    pattern: /saturn|saturnus/i,
    label: "Saturnus",
    role: "Planet ke-6",
    summary:
      "Planet gas terbesar kedua yang paling terkenal karena cincin es dan batuannya yang lebar serta indah. Satelit terbesarnya adalah Titan.",
    funFact: "Massa jenis Saturnus lebih ringan dari air sehingga secara teori dapat mengapung.",
  },
  {
    key: "uranus",
    pattern: /uranus/i,
    label: "Uranus",
    role: "Planet ke-7",
    summary:
      "Planet raksasa es berwarna biru kehijauan karena gas metana di atmosfernya. Uniknya, sumbu putarnya miring hampir rebah saat mengelilingi Matahari.",
    funFact: "Satu tahun di Uranus sama dengan 84 tahun di Bumi.",
  },
  {
    key: "neptune",
    pattern: /neptune|neptunus/i,
    label: "Neptunus",
    role: "Planet ke-8",
    summary:
      "Planet terjauh dari Matahari yang berwarna biru tua, sangat dingin, dan memiliki badai dengan kecepatan angin paling kencang di Tata Surya.",
    funFact: "Satu kali putaran Neptunus mengelilingi Matahari memakan waktu sekitar 165 tahun Bumi.",
  },
  {
    key: "pluto",
    pattern: /pluto/i,
    label: "Pluto",
    role: "Planet Kerdil",
    summary:
      "Benda langit ber-es di luar orbit Neptunus. Sejak tahun 2006, para astronom menggolongkan Pluto sebagai planet kerdil (dwarf planet), bukan planet utama ke-9.",
    funFact: "Ukuran Pluto lebih kecil daripada Bulan milik Bumi!",
  },

  // === SISTEM PERNAPASAN ===
  {
    key: "trachea",
    pattern: /trachea|trakea|windpipe/i,
    label: "Trakea (Batang Tenggorokan)",
    role: "Saluran Napas",
    summary:
      "Saluran berbentuk pipa bercincin tulang rawan yang mengalirkan udara dari hidung dan laring menuju paru-paru.",
  },
  {
    key: "bronchi",
    pattern: /bronch|bronkus|bronkiolus/i,
    label: "Bronkus & Bronkiolus",
    role: "Percabangan Napas",
    summary:
      "Cabang saluran udara dari trakea menuju paru-paru kanan dan kiri, lalu bercabang makin kecil menjadi bronkiolus.",
  },
  {
    key: "alveoli",
    pattern: /alveol/i,
    label: "Alveolus",
    role: "Pertukaran Gas",
    summary:
      "Kantung udara sangat kecil di ujung bronkiolus tempat oksigen diserap ke dalam darah dan karbon dioksida dilepas keluar.",
  },
  {
    key: "diaphragm",
    pattern: /diaphragm|diafragma/i,
    label: "Diafragma",
    role: "Otot Pernapasan",
    summary:
      "Otot berbentuk kubah di bawah paru-paru yang membantu kita menarik dan mengembuskan napas secara teratur.",
  },
  {
    key: "left_lung",
    pattern: /left.?lung|lung.?left|paru.?kiri/i,
    label: "Paru-Paru Kiri",
    role: "Organ Pernapasan",
    summary:
      "Paru-paru kiri terdiri dari 2 gelambir dan berukuran sedikit lebih kecil dari kanan untuk memberi ruang bagi jantung.",
  },
  {
    key: "right_lung",
    pattern: /right.?lung|lung.?right|paru.?kanan/i,
    label: "Paru-Paru Kanan",
    role: "Organ Pernapasan",
    summary:
      "Paru-paru kanan terdiri dari 3 gelambir dan bertugas menampung udara kaya oksigen saat kita bernapas.",
  },
  {
    key: "lung",
    pattern: /lung|paru/i,
    label: "Paru-Paru",
    role: "Organ Pernapasan",
    summary:
      "Organ utama sistem pernapasan yang menyerap oksigen dari udara dan mengeluarkan karbon dioksida dari darah.",
  },

  // === JANTUNG & PEREDARAN DARAH ===
  {
    key: "aorta",
    pattern: /aorta/i,
    label: "Aorta (Arteri Utama)",
    role: "Pembuluh Darah Besar",
    summary:
      "Pembuluh darah arteri terbesar yang membawa darah kaya oksigen dari bilik kiri jantung ke seluruh tubuh.",
  },
  {
    key: "ventricle",
    pattern: /ventricle|bilik/i,
    label: "Bilik Jantung (Ventrikel)",
    role: "Ruang Pemompa",
    summary:
      "Dua ruang bagian bawah jantung yang berdinding tebal untuk memompa darah menuju paru-paru dan seluruh tubuh.",
  },
  {
    key: "atrium",
    pattern: /atrium|serambi/i,
    label: "Serambi Jantung (Atrium)",
    role: "Ruang Penerima",
    summary:
      "Dua ruang bagian atas jantung yang menerima darah yang kembali dari seluruh tubuh dan dari paru-paru.",
  },
  {
    key: "heart",
    pattern: /heart|jantung/i,
    label: "Jantung",
    role: "Organ Peredaran Darah",
    summary:
      "Organ otot sebesar kepalan tangan yang terus berdetak memompa darah membawa oksigen dan sari makanan ke seluruh tubuh.",
  },

  // === PENCERNAAN, RANGKA, OTAK & INDRAS ===
  {
    key: "stomach",
    pattern: /stomach|lambung/i,
    label: "Lambung",
    role: "Organ Pencernaan",
    summary:
      "Organ berbentuk kantung tempat makanan diaduk dan dipecah oleh asam lambung serta enzim menjadi bubur makanan.",
  },
  {
    key: "liver",
    pattern: /\bliver\b|\bhati\b/i,
    label: "Hati",
    role: "Organ Pencernaan",
    summary:
      "Organ besar di perut kanan atas yang menghasilkan cairan empedu untuk membantu mencerna lemak serta menyaring zat racun.",
  },
  {
    key: "small_intestine",
    pattern: /small.?intestin|usus.?halus/i,
    label: "Usus Halus",
    role: "Penyerapan Sari Makanan",
    summary:
      "Saluran panjang berlipat-lipat tempat sebagian besar sari makanan diserap ke dalam aliran darah.",
  },
  {
    key: "large_intestine",
    pattern: /large.?intestin|colon|usus.?besar/i,
    label: "Usus Besar",
    role: "Penyerapan Air",
    summary:
      "Bagian akhir saluran pencernaan yang menyerap air dari sisa makanan sebelum dikeluarkan dari tubuh.",
  },
  {
    key: "esophagus",
    pattern: /esophag|oesophag|kerongkongan/i,
    label: "Kerongkongan",
    role: "Saluran Makanan",
    summary:
      "Saluran berotot yang mendorong makanan dari mulut menuju lambung dengan gerakan meremas (peristaltik).",
  },
  {
    key: "brain",
    pattern: /brain|otak|cerebr|cerebell/i,
    label: "Otak",
    role: "Pusat Saraf",
    summary:
      "Pusat kendali tubuh untuk berpikir, belajar, mengingat, merasakan emosi, serta mengatur gerakan otot.",
  },
  {
    key: "skull",
    pattern: /skull|cranium|tengkorak/i,
    label: "Tengkorak",
    role: "Rangka Kepala",
    summary:
      "Kumpulan tulang kuat yang melindungi otak, mata, telinga, dan organ penting di kepala.",
  },
  {
    key: "spine",
    pattern: /spine|vertebra|tulang.?belakang/i,
    label: "Tulang Belakang",
    role: "Penopang Tubuh",
    summary:
      "Susunan ruas tulang yang menopang tubuh agar tegak dan melindungi sumsum tulang belakang.",
  },
  {
    key: "rib",
    pattern: /\brib\b|ribs|rusuk|sternum/i,
    label: "Tulang Rusuk & Dada",
    role: "Pelindung Organ",
    summary:
      "Rangka berbentuk sangkar yang melindungi jantung dan paru-paru di dalam rongga dada.",
  },
  {
    key: "cornea",
    pattern: /cornea|kornea/i,
    label: "Kornea",
    role: "Bagian Mata",
    summary: "Lapisan bening di bagian depan mata yang melindungi mata dan membantu memfokuskan cahaya.",
  },
  {
    key: "iris",
    pattern: /\biris\b/i,
    label: "Iris",
    role: "Bagian Mata",
    summary: "Bagian berwarna pada mata yang mengatur besar kecilnya pupil sesuai terang atau gelapnya cahaya.",
  },
  {
    key: "pupil",
    pattern: /\bpupil\b/i,
    label: "Pupil",
    role: "Bagian Mata",
    summary: "Lubang hitam di tengah iris yang menjadi jalan masuk cahaya menuju lensa mata.",
  },
  {
    key: "retina",
    pattern: /retina/i,
    label: "Retina",
    role: "Bagian Mata",
    summary: "Lapisan peka cahaya di belakang mata yang menangkap bayangan benda lalu mengirimkannya ke otak.",
  },
  {
    key: "kidney",
    pattern: /kidney|ginjal/i,
    label: "Ginjal",
    role: "Sistem Ekskresi",
    summary: "Sepasang organ penyaring darah yang membuang zat sisa dan kelebihan air dalam bentuk urine.",
  },

  // === TUMBUHAN, BUMI & ENERGI ===
  {
    key: "petal",
    pattern: /petal|mahkota/i,
    label: "Mahkota Bunga",
    role: "Bagian Bunga",
    summary: "Bagian bunga yang berwarna cerah untuk menarik serangga agar membantu proses penyerbukan.",
  },
  {
    key: "sepal",
    pattern: /sepal|kelopak/i,
    label: "Kelopak Bunga",
    role: "Bagian Bunga",
    summary: "Bagian hijau di bawah mahkota yang melindungi bunga ketika masih kuncup.",
  },
  {
    key: "leaf",
    pattern: /leaf|leaves|daun/i,
    label: "Daun",
    role: "Tempat Fotosintesis",
    summary: "Bagian tumbuhan hijau yang mengandung klorofil untuk membuat makanan melalui fotosintesis.",
  },
  {
    key: "root",
    pattern: /\broot\b|\bakara?\b/i,
    label: "Akar",
    role: "Penyerap Air",
    summary: "Bagian tumbuhan di dalam tanah yang menyerap air dan mineral serta menopang batang agar kokoh.",
  },
  {
    key: "stem",
    pattern: /\bstem\b|batang/i,
    label: "Batang",
    role: "Penopang & Pengangkut",
    summary: "Bagian tumbuhan yang mengalirkan air dari akar ke daun serta menyalurkan hasil fotosintesis ke seluruh bagian.",
  },
  {
    key: "magma",
    pattern: /magma|lava|crater|kawah/i,
    label: "Dapur Magma / Kawah",
    role: "Gunung Berapi",
    summary: "Bagian gunung berapi yang menampung batuan cair sangat panas (magma) yang keluar sebagai lava saat erupsi.",
  },
  {
    key: "core",
    pattern: /\bcore\b|inti/i,
    label: "Inti Bumi",
    role: "Lapisan Dalam",
    summary: "Lapisan paling dalam dan paling panas pada Bumi yang sebagian besar tersusun dari besi dan nikel.",
  },
  {
    key: "mantle",
    pattern: /mantle|mantel/i,
    label: "Mantel Bumi",
    role: "Lapisan Tengah",
    summary: "Lapisan batuan tebal dan sangat panas di antara kerak Bumi dan inti Bumi.",
  },
  {
    key: "crust",
    pattern: /crust|kerak/i,
    label: "Kerak Bumi",
    role: "Lapisan Luar",
    summary: "Lapisan batuan terluar tempat kita berdiri, termasuk daratan, gunung, dan dasar samudra.",
  },
  // === TELINGA DALAM (Ear_cross-section.glb) ===
  {
    key: "vestibulocochlear_nerve",
    pattern: /vestibulocochlear|auditory.?nerve|saraf.?pendengaran/i,
    label: "Saraf Pendengaran",
    role: "Penghantar Sinyal",
    summary: "Menghantarkan sinyal bunyi dan keseimbangan dari telinga dalam menuju otak.",
  },
  {
    key: "tympanic_membrane",
    pattern: /tympanic|eardrum|gendang.?telinga/i,
    label: "Gendang Telinga",
    role: "Telinga Tengah",
    summary: "Selaput tipis lentur yang bergetar saat menerima gelombang bunyi dari liang telinga.",
  },
  {
    key: "ossicles",
    pattern: /ossicles|osikula/i,
    label: "Tulang Pendengaran (Osikula)",
    role: "Penguat Getaran",
    summary: "Tiga tulang terkecil di tubuh manusia (martil, landasan, sanggurdi) yang memperkuat getaran bunyi.",
  },
  {
    key: "labirynth",
    pattern: /labirynth|labyrinth|cochlea|koklea/i,
    label: "Koklea & Labirin",
    role: "Telinga Dalam",
    summary: "Rumah siput pengubah getaran menjadi sinyal bunyi sekaligus pengatur keseimbangan tubuh.",
  },
  // === BUNGA, PERKECAMBAHAN & DAUR HIDUP ===
  {
    key: "ovary",
    pattern: /\bovary\b|bakal.?buah|ovarium/i,
    label: "Bakal Buah (Ovarium)",
    role: "Bagian Putik",
    summary: "Bagian dasar putik yang melindungi bakal biji dan nantinya berkembang menjadi buah.",
  },
  {
    key: "tubes",
    pattern: /\btubes?\b|pollen.?tube|tangkai.?putik/i,
    label: "Tangkai Putik & Saluran Serbuk",
    role: "Jalur Penyerbukan",
    summary: "Saluran penghubung serbuk sari dari kepala putik menuju bakal biji di dalam ovarium.",
  },
  {
    key: "seed",
    pattern: /\bseed\b|biji/i,
    label: "Biji / Bakal Biji",
    role: "Calon Tumbuhan Baru",
    summary: "Menyimpan calon tumbuhan baru dan cadangan makanan untuk mulai tumbuh.",
  },
  {
    key: "bean",
    pattern: /\bbean\b|kacang|kotiledon/i,
    label: "Biji & Keping Biji",
    role: "Cadangan Makanan",
    summary: "Bagian biji yang menyimpan cadangan makanan saat kecambah belum memiliki daun hijau.",
  },
  {
    key: "shell",
    pattern: /\bshell\b|kulit.?biji/i,
    label: "Kulit Biji",
    role: "Pelindung Biji",
    summary: "Lapisan pelindung luar biji yang terbuka ketika biji menyerap air untuk berkecambah.",
  },
  {
    key: "pupa",
    pattern: /pupa|chrysalis|kepompong/i,
    label: "Kepompong (Pupa)",
    role: "Tahap ke-3",
    summary: "Tahap istirahat terbungkus selubung di mana ulat bermetamorfosis menjadi kupu-kupu dewasa.",
  },
  {
    key: "butterfly",
    pattern: /butterfly|kupu/i,
    label: "Kupu-Kupu Dewasa (Imago)",
    role: "Tahap ke-4",
    summary: "Kupu-kupu bersayap yang menghisap nektar dan membantu penyerbukan bunga.",
  },
  // === GUNUNG BERAPI, MAGNET & PANEL SURYA ===
  {
    key: "g1lava",
    pattern: /g1lava|lava/i,
    label: "Aliran Lava & Kawah",
    role: "Gunung Berapi",
    summary: "Batuan cair panas yang keluar dari kawah dan mengalir menuruni lereng gunung.",
  },
  {
    key: "g1dataran",
    pattern: /g1dataran|dataran/i,
    label: "Lereng & Dataran Gunung",
    role: "Lapisan Luar",
    summary: "Terbentuk dari tumpukan lava dingin dan abu vulkanik yang menyuburkan tanah.",
  },
  {
    key: "g1bawah",
    pattern: /g1bawah/i,
    label: "Lapisan Bawah & Dapur Magma",
    role: "Bagian Dalam",
    summary: "Tempat terkumpulnya magma di bawah permukaan gunung berapi sebelum erupsi.",
  },
  {
    key: "magnet",
    pattern: /material_magnet|\bmagnet\b/i,
    label: "Batang Magnet",
    role: "Kutub Utara & Selatan",
    summary: "Memiliki dua kutub magnet (utara dan selatan) tempat gaya tarik-menarik paling kuat.",
  },
  {
    key: "field",
    pattern: /material_field|magnetic.?field|medan/i,
    label: "Garis Medan Magnet",
    role: "Wilayah Gaya Magnet",
    summary: "Garis lengkung tak terlihat dari kutub utara ke selatan tempat gaya magnet bekerja.",
  },
  {
    key: "glass",
    pattern: /\bglass\b|kaca/i,
    label: "Kaca Pelindung",
    role: "Lapisan Pelindung",
    summary: "Melindungi komponen di dalamnya dari debu, hujan, dan sentuhan.",
  },
  // === KOLEKSI IKAN & SERANGGA ===
  { key: "sailfish", pattern: /sailfish/i, label: "Ikan Layar", role: "Ikan Laut Cepat", summary: "Ikan laut bersirip punggung lebar seperti layar dan bermoncong runcing." },
  { key: "salmon", pattern: /salmon/i, label: "Ikan Salmon", role: "Ikan Perenang", summary: "Mampu berenang jauh dari laut menuju sungai air tawar untuk bertelur." },
  { key: "tuna", pattern: /\btuna\b/i, label: "Ikan Tuna", role: "Ikan Laut", summary: "Ikan perenang kuat bertubuh ramping yang hidup berkelompok di samudra." },
  { key: "barracuda", pattern: /barracuda/i, label: "Ikan Barakuda", role: "Predator Laut", summary: "Ikan laut bertubuh panjang dan cepat dengan deretan gigi tajam." },
  { key: "regalbluetang", pattern: /regalbluetang/i, label: "Ikan Dori (Blue Tang)", role: "Ikan Karang", summary: "Ikan karang berwarna biru cerah berekor kuning yang hidup di laut tropis." },
  { key: "koifish", pattern: /koifish/i, label: "Ikan Koi", role: "Ikan Air Tawar", summary: "Ikan hias kolam dengan corak warna oranye, putih, dan hitam." },
  { key: "pufferfish", pattern: /pufferfish/i, label: "Ikan Buntal", role: "Pertahanan Unik", summary: "Mampu menggembungkan tubuhnya seperti bola saat merasa terancam." },
  { key: "piranhafish", pattern: /piranhafish/i, label: "Ikan Piranha", role: "Ikan Sungai", summary: "Ikan air tawar berkelompok asal Sungai Amazon dengan gigi tajam." },
  { key: "flounderfish", pattern: /flounderfish/i, label: "Ikan Sebelah (Flounder)", role: "Ikan Dasar Laut", summary: "Ikan pipih yang pandai menyamar menyerupai warna pasir dasar laut." },
  { key: "redseabream", pattern: /redseabream/i, label: "Ikan Kakap Merah", role: "Ikan Laut", summary: "Ikan laut kemerahan yang hidup di perairan pesisir hangat." },
  { key: "ant", pattern: /\bant\b|semut/i, label: "Semut", role: "Serangga (6 Kaki)", summary: "Hidup bergotong-royong dalam koloni dan berkomunikasi dengan antena." },
  { key: "ladybug", pattern: /ladybug|kepik/i, label: "Kumbang Kepik", role: "Sahabat Petani", summary: "Memakan kutu daun perusak tanaman sehingga membantu petani." },
  { key: "bee", pattern: /\bbee\b|lebah/i, label: "Lebah", role: "Penyerbuk Utama", summary: "Menghasilkan madu sekaligus membantu penyerbukan berbagai bunga." },
  { key: "grasshopper", pattern: /grasshopper|belalang/i, label: "Belalang", role: "Serangga Pelompat", summary: "Berkaki belakang panjang dan kuat untuk melompat jauh." },
  { key: "snail", pattern: /snail|siput/i, label: "Siput", role: "Moluska Bercangkang", summary: "Bertubuh lunak dengan cangkang keras pelindung di punggungnya." },
  { key: "spider", pattern: /spider|laba/i, label: "Laba-Laba", role: "Araknida (8 Kaki)", summary: "Bukan serangga karena berkaki 8; membuat jaring sutra untuk berburu." },
  { key: "tarantula", pattern: /tarantula/i, label: "Tarantula", role: "Araknida (8 Kaki)", summary: "Laba-laba besar berbulu yang biasa membuat sarang di tanah atau celah kayu." },
  { key: "mantis", pattern: /mantis/i, label: "Belalang Sembah", role: "Predator Penyamaran", summary: "Menyamar seperti daun dan memiliki kaki depan bergerigi untuk berburu." },
  { key: "beetle", pattern: /beetle|kumbang/i, label: "Kumbang", role: "Serangga Bersayap Keras", summary: "Memiliki sepasang sayap depan keras yang melindungi tubuhnya." },
  { key: "stick_insect", pattern: /stick.?insect/i, label: "Serangga Ranting", role: "Ahli Kamuflase", summary: "Tubuhnya menyerupai ranting kayu kering agar aman dari pemangsa." },
  { key: "scorpion", pattern: /scorpion|kalajengking/i, label: "Kalajengking", role: "Araknida (8 Kaki)", summary: "Memiliki capit besar dan ekor bersengat yang aktif pada malam hari." },
  { key: "centopede", pattern: /centopede|centipede|kelabang/i, label: "Kelabang (Lipan)", role: "Banyak Kaki", summary: "Hewan bersegmen dengan banyak pasang kaki yang hidup di tempat lembap." },
  { key: "cockroach", pattern: /cockroach|kecoa/i, label: "Kecoa", role: "Serangga (6 Kaki)", summary: "Serangga nokturnal yang sangat tahan hidup di tempat gelap dan lembap." },
];

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeWithDigits(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/\.glb$/i, "")
    .replace(/[_\-\.\/]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function containsWholeWords(haystack: string, needle: string): boolean {
  if (!needle) return false;
  return new RegExp(`(?:^|\\s)${escapeRegExp(needle)}s?(?:\\s|$)`).test(haystack);
}

export function normalizeGlbName(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/\.glb$/i, "")
    .replace(/[_\-\.\/]+/g, " ")
    .replace(/\b\d+\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function matchIndonesianPart(
  rawName: string,
  customParts?: ModelPartInfo[]
): ModelPartInfo | null {
  const cleanedRaw = normalizeGlbName(rawName);
  const withDigitsRaw = normalizeWithDigits(rawName);
  if (!cleanedRaw || cleanedRaw.length < 2 || isNoisePartName(rawName)) return null;

  // Known Sketchfab typos so planetary pins still land accurately
  const cleaned = cleanedRaw.replace(/\berath\b/g, "earth");
  const withDigits = withDigitsRaw.replace(/\berath\b/g, "earth");

  // 1. Prioritize AI-generated or teacher-edited Indonesian parts using longest/most-specific word-boundary match
  if (customParts && customParts.length > 0) {
    const sorted = [...customParts].sort((a, b) => b.key.length - a.key.length);

    // Pass A: Exact normalized match (preserving digits so seed_1 != seed_2)
    for (const p of sorted) {
      const kDigits = normalizeWithDigits(p.key);
      const lbl = normalizeGlbName(p.label);
      if (kDigits && (withDigits === kDigits || cleaned === kDigits)) return p;
      if (lbl && cleaned === lbl) return p;
    }

    // Pass B: Whole-word boundary match (prevents "ant" matching "tarantula" or "ear" matching "vestibulocochlear")
    for (const p of sorted) {
      const kDigits = normalizeWithDigits(p.key);
      const k = normalizeGlbName(p.key);
      const lbl = normalizeGlbName(p.label);
      if (kDigits && kDigits.length >= 3 && containsWholeWords(withDigits, kDigits)) {
        return p;
      }
      if (k && k.length >= 3 && !/\d/.test(p.key) && containsWholeWords(cleaned, k)) {
        return p;
      }
      if (lbl && lbl.length >= 4 && containsWholeWords(cleaned, lbl)) {
        return p;
      }
    }

    // Pass C: Joined compact match for camel/snake pack names (e.g. "redseabream" vs "RedSeaBream_Texture...")
    const compactRaw = withDigits.replace(/\s+/g, "");
    for (const p of sorted) {
      const kCompact = normalizeWithDigits(p.key).replace(/\s+/g, "");
      if (
        kCompact.length >= 5 &&
        compactRaw.length >= kCompact.length &&
        (compactRaw.startsWith(kCompact) ||
          (kCompact.length >= 7 && compactRaw.includes(kCompact)))
      ) {
        return p;
      }
    }
  }

  // 2. Fall back to built-in curated Indonesian SD science/anatomy/space glossary
  for (const entry of INDONESIAN_GLB_GLOSSARY) {
    if (entry.pattern.test(rawName) || entry.pattern.test(cleaned)) {
      return {
        key: entry.key,
        label: entry.label,
        role: entry.role,
        summary: entry.summary,
        ...(entry.funFact ? { funFact: entry.funFact } : {}),
      };
    }
  }

  return null;
}

export function translateFallbackPartLabel(rawName: string): string {
  const matched = matchIndonesianPart(rawName);
  if (matched) return matched.label;
  return rawName
    .replace(/[_\-\.]+/g, " ")
    .replace(/\b\d+\b/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .map((w) => (w.length > 0 ? w[0].toUpperCase() + w.slice(1) : ""))
    .join(" ")
    .slice(0, 48);
}

/** Build a prompt asking Gemini to write complete Indonesian explanations + part glossary for any GLB model */
export function buildModelExplainPrompt(input: {
  title: string;
  fileName: string;
  mapel: string;
  kelasList: number[];
  rawPartNames: string[];
}): { system: string; prompt: string } {
  const system = `Anda adalah guru SD Indonesia (Kurikulum Merdeka) sekaligus ahli literasi sains.
Keluarkan HANYA objek JSON valid tanpa teks pengantar/penutup di luar JSON.
Semua judul, deskripsi, fakta unik, dan penjelasan setiap bagian WAJIB ditulis dalam Bahasa Indonesia yang ramah anak, akurat, dan mudah dibacakan di kelas.`;

  const prompt = `Buat penjelasan lengkap berbahasa Indonesia untuk model 3D edukasi berikut.

Info Model 3D:
- Nama File Asli: ${input.fileName}
- Judul Saat Ini: ${input.title}
- Perkiraan Mapel: ${input.mapel}
- Perkiraan Kelas: ${input.kelasList.join(", ")} SD
- Nama Bagian/Node Internal di dalam File 3D (mungkin berbahasa Inggris atau ada salah ketik seperti "erath" = Bumi):
${input.rawPartNames.length > 0 ? input.rawPartNames.map((n) => `- ${n}`).join("\n") : "- (tidak ada nama bagian khusus di dalam file)"}

Format Wajib JSON:
{
  "title": "Judul model 3D yang jelas dalam Bahasa Indonesia (maks 8 kata)",
  "mapel": "Salah satu: IPAS | Matematika | Pendidikan Pancasila | Bahasa Indonesia | PJOK | PAI | Bahasa Inggris | Seni Budaya",
  "kelasList": [5, 6],
  "description": "Penjelasan lengkap 3–4 kalimat Bahasa Indonesia yang ramah siswa SD tentang apa yang ditampilkan model ini dan fungsinya.",
  "funFact": "1–2 kalimat fakta unik menarik ('Tahukah Kamu?') dalam Bahasa Indonesia.",
  "parts": [
    {
      "key": "Salin kata kunci asli dari daftar bagian internal (mis. earth atau mercury atau trachea)",
      "label": "Nama bagian dalam Bahasa Indonesia (terjemahkan dengan benar!)",
      "role": "Peran singkat 2–3 kata (mis. Planet ke-3 / Organ Pernapasan)",
      "summary": "Penjelasan jelas 2 kalimat dalam Bahasa Indonesia ramah anak SD.",
      "funFact": "1 fakta unik singkat (opsional)"
    }
  ]
}

Aturan:
1. Terjemahkan SEMUA bagian penting yang ada di daftar nama bagian internal ke Bahasa Indonesia (jangan sertakan nama teknis seperti Sketchfab_model, Object_5, BezierCircle).
2. Jika nama bagian salah ketik (contoh "erath"), terjemahkan dengan benar menjadi "Bumi".
3. Jika daftar bagian kosong, buat 4–6 bagian utama yang memang dimiliki objek tersebut dalam Bahasa Indonesia.
4. Pastikan seluruh fakta ilmiah 100% akurat untuk siswa SD Indonesia.`;

  return { system, prompt };
}
