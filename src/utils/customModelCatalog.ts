import type { ModelPartInfo } from "./glbGlossary.ts";

export interface CuratedModelEntry {
  title: string;
  topic: string;
  mapel: string;
  kelasList: number[];
  description: string;
  funFact: string;
  parts: ModelPartInfo[];
}

/**
 * Katalog terkurasi Bahasa Indonesia (Kurikulum Merdeka SD) untuk file .glb
 * di folder public/models/. Key harus sama persis dengan nama file (case-sensitive).
 */
export const CURATED_MODEL_CATALOG: Record<string, CuratedModelEntry> = {
  // =========================================================================
  // MODEL 3D PJOK — BOLA BASKET (LAPANGAN)
  // =========================================================================
  "bounce pass basket lapangan.glb": {
    title: "Bounce Pass Basket di Lapangan",
    topic: "Bola Basket",
    mapel: "PJOK",
    kelasList: [4, 5, 6],
    description:
      "Model 3D teknik operan pantul (bounce pass) bola basket di lapangan. Bola dipantulkan sekitar dua pertiga jarak menuju rekan satu tim setinggi pinggang atau dada agar sulit dihadang lawan.",
    funFact:
      "Bounce pass sangat efektif digunakan saat lawan memiliki postur tubuh tinggi dan menjaga ketat di depan dada kita.",
    parts: [
      {
        key: "bp_posisi_awal",
        label: "Posisi Awal & Pegangan Bola",
        role: "Tahap 1",
        summary:
          "Berdiri dengan kaki dibuka selebar bahu, lutut sedikit ditekuk, badan condong ke depan, dan pegang bola di depan dada menggunakan dua tangan dengan jari-jari terbuka.",
      },
      {
        key: "bp_langkah_dorong",
        label: "Langkah Kaki & Dorongan Bola",
        role: "Tahap 2",
        summary:
          "Langkahkan satu kaki ke arah rekan tim untuk menjaga keseimbangan, lalu dorong bola menyerong ke bawah dengan kedua tangan lurus.",
      },
      {
        key: "bp_titik_pantul",
        label: "Titik Pantul ke Lantai",
        role: "Tahap 3",
        summary:
          "Arahkan pantulan bola sekitar dua pertiga jarak menuju penerima agar bola memantul naik tepat di depan pinggang atau dada rekan satu tim.",
      },
      {
        key: "bp_gerak_lanjut",
        label: "Sikap Akhir (Follow Through)",
        role: "Tahap 4",
        summary:
          "Setelah bola lepas, biarkan kedua lengan lurus ke bawah-depan dengan telapak tangan menghadap ke luar, lalu segera bersiap menerima umpan kembali.",
      },
    ],
  },
  "chest pass basket lapangan.glb": {
    title: "Chest Pass Basket di Lapangan",
    topic: "Bola Basket",
    mapel: "PJOK",
    kelasList: [4, 5, 6],
    description:
      "Model 3D teknik operan setinggi dada (chest pass) bola basket di lapangan. Dua tangan mendorong bola lurus ke arah dada rekan tim sambil melangkahkan satu kaki ke depan untuk menambah tenaga.",
    funFact:
      "Chest pass adalah jenis operan paling cepat dan paling sering digunakan untuk jarak dekat hingga menengah dalam permainan basket.",
    parts: [
      {
        key: "cp_posisi_awal",
        label: "Posisi Siap di Depan Dada",
        role: "Tahap 1",
        summary:
          "Pegang bola di depan dada dengan kedua tangan, siku rileks di dekat badan, kaki dibuka selebar bahu, dan pandangan fokus ke rekan penerima.",
      },
      {
        key: "cp_langkah_tenaga",
        label: "Langkahkan Satu Kaki",
        role: "Tahap 2",
        summary:
          "Langkahkan salah satu kaki ke depan menuju arah operan sambil memindahkan berat badan agar dorongan bola lebih kuat dan akurat.",
      },
      {
        key: "cp_dorong_lurus",
        label: "Dorong Lurus Setinggi Dada",
        role: "Tahap 3",
        summary:
          "Luruskan kedua lengan ke depan sejajar dada dan lepaskan bola dengan lecutan ibu jari serta pergelangan tangan agar bola meluncur lurus dan cepat.",
      },
      {
        key: "cp_sikap_akhir",
        label: "Sikap Akhir (Follow Through)",
        role: "Tahap 4",
        summary:
          "Kedua lengan lurus mengarah ke sasaran dengan telapak tangan sedikit menghadap keluar dan ibu jari menunjuk ke bawah.",
      },
    ],
  },
  "dribel basket lapangan.glb": {
    title: "Dribel Basket di Lapangan",
    topic: "Bola Basket",
    mapel: "PJOK",
    kelasList: [4, 5, 6],
    description:
      "Model 3D teknik menggiring bola (dribbling) basket di lapangan. Bola dipantulkan ke lantai menggunakan bantalan jari tangan—bukan telapak tangan—dengan posisi lutut sedikit ditekuk agar tetap seimbang.",
    funFact:
      "Saat menggiring bola, pandangan mata diusahakan tetap ke depan mengamati rekan dan lawan, bukan menunduk terus ke arah bola.",
    parts: [
      {
        key: "dr_sikap_rendah",
        label: "Sikap Tubuh Rendah & Seimbang",
        role: "Tahap 1",
        summary:
          "Tekuk kedua lutut dan condongkan badan sedikit ke depan agar pusat keseimbangan tubuh rendah sehingga bola lebih mudah dikendalikan dan dilindungi.",
      },
      {
        key: "dr_bantalan_jari",
        label: "Pantulkan dengan Bantalan Jari",
        role: "Tahap 2",
        summary:
          "Dorong bola ke lantai menggunakan bantalan ujung jari tangan (bukan dipukul dengan telapak tangan) dengan gerakan pergelangan tangan yang luwes.",
      },
      {
        key: "dr_tinggi_pantulan",
        label: "Tinggi Pantulan Setinggi Pinggang",
        role: "Tahap 3",
        summary:
          "Jaga tinggi pantulan bola sekitar pinggang (atau lebih rendah saat dijaga lawan) di sisi samping depan tubuh agar tidak mudah direbut.",
      },
      {
        key: "dr_pandangan_depan",
        label: "Pandangan ke Depan & Tangan Pelindung",
        role: "Tahap 4",
        summary:
          "Arahkan pandangan ke lapangan untuk melihat rekan dan ring basket. Gunakan lengan yang bebas untuk menjaga jarak aman dari lawan tanpa mendorong.",
      },
    ],
  },
  "overhead pass basket lapangan.glb": {
    title: "Overhead Pass Basket di Lapangan",
    topic: "Bola Basket",
    mapel: "PJOK",
    kelasList: [4, 5, 6],
    description:
      "Model 3D teknik operan dari atas kepala (overhead pass) bola basket di lapangan. Kedua tangan memegang bola di atas kepala lalu mengayunkannya ke depan melewati penjagaan lawan.",
    funFact:
      "Overhead pass sangat berguna untuk mengoper bola jarak jauh, misalnya saat memulai serangan balik cepat (fast break).",
    parts: [
      {
        key: "op_posisi_bola",
        label: "Pegang Bola di Atas Kepala",
        role: "Tahap 1",
        summary:
          "Angkat bola menggunakan kedua tangan di atas dahi/kepala (jangan terlalu jauh ke belakang), siku sedikit ditekuk, dan kaki dalam posisi kuda-kuda seimbang.",
      },
      {
        key: "op_langkah_depan",
        label: "Langkah Kaki ke Depan",
        role: "Tahap 2",
        summary:
          "Langkahkan satu kaki ke arah rekan penerima untuk memberi momentum tambahan dan menjaga tubuh tidak jatuh ke belakang saat melempar.",
      },
      {
        key: "op_ayun_lecut",
        label: "Ayunkan & Lepaskan Bola",
        role: "Tahap 3",
        summary:
          "Ayunkan kedua lengan ke depan sambil melecutkan pergelangan tangan agar bola melambung mendatar di atas jangkauan tangan lawan menuju dada rekan.",
      },
      {
        key: "op_sikap_akhir",
        label: "Sikap Akhir & Kesiapan",
        role: "Tahap 4",
        summary:
          "Lengan lurus mengarah ke sasaran dengan telapak tangan menghadap ke depan-bawah, lalu segera bergerak membuka ruang untuk menerima bola kembali.",
      },
    ],
  },
  "shooting basket lapangan.glb": {
    title: "Shooting Basket di Lapangan",
    topic: "Bola Basket",
    mapel: "PJOK",
    kelasList: [4, 5, 6],
    description:
      "Model 3D teknik menembak bola (shooting) ke ring basket di lapangan. Perhatikan posisi kaki selebar bahu, tekukan lutut, arah siku ke ring, serta gerakan lecutan pergelangan tangan saat melepaskan bola.",
    funFact:
      "Putaran bola ke belakang (backspin) saat shooting membuat bola lebih mudah memantul lembut masuk ke dalam ring.",
    parts: [
      {
        key: "sh_keseimbangan",
        label: "Kaki Seimbang & Arah Ring (Balance)",
        role: "Tahap 1",
        summary:
          "Buka kaki selebar bahu dengan kaki tangan penembak sedikit di depan, lutut ditekuk, dan arahkan tubuh serta pandangan tepat ke arah ring basket.",
      },
      {
        key: "sh_siku_posisi",
        label: "Posisi Siku & Tangan Penopang (Elbow)",
        role: "Tahap 2",
        summary:
          "Letakkan bola di atas bantalan jari tangan penembak membentuk huruf L di siku (lurus menghadap ring), sedangkan tangan satunya menopang lembut di samping bola.",
      },
      {
        key: "sh_dorong_naik",
        label: "Tolakan Lutut & Lengan ke Atas",
        role: "Tahap 3",
        summary:
          "Luruskan lutut dan pinggul bersamaan dengan mengangkat lengan penembak lurus ke atas membentuk lintasan lengkung (parabola) menuju ring.",
      },
      {
        key: "sh_follow_through",
        label: "Lecutan Pergelangan (Follow Through)",
        role: "Tahap 4",
        summary:
          "Lepaskan bola dengan lecutan pergelangan tangan hingga telapak menekuk ke bawah seperti 'memasukkan tangan ke toples' agar bola berputar ke belakang.",
      },
    ],
  },

  // =========================================================================
  // MODEL 3D PJOK — SEPAK BOLA (LAPANGAN)
  // =========================================================================
  "heading bola sepak lapangan.glb": {
    title: "Heading (Menyundul) Sepak Bola di Lapangan",
    topic: "Sepak Bola",
    mapel: "PJOK",
    kelasList: [4, 5, 6],
    description:
      "Model 3D teknik menyundul bola (heading) sepak bola di lapangan. Gunakan dahi depan dengan otot leher dikencangkan serta mata tetap terbuka saat mengarahkan bola udara secara aman.",
    funFact:
      "Dahi adalah bagian kepala paling kuat dan aman untuk menyundul bola—bukan ubun-ubun ataupun wajah.",
    parts: [
      {
        key: "hd_sikap_awal",
        label: "Sikap Awal & Keseimbangan",
        role: "Tahap 1",
        summary:
          "Buka kaki selebar bahu dengan satu kaki di depan, condongkan badan sedikit ke belakang, dan kedua lengan terbuka menjaga keseimbangan.",
      },
      {
        key: "hd_fokus_dahi",
        label: "Leher Kuat & Titik Dahi Aman",
        role: "Tahap 2",
        summary:
          "Kencangkan otot leher, tarik dagu sedikit mendekat ke leher, dan biarkan mata tetap terbuka mengikuti arah datangnya bola.",
      },
      {
        key: "hd_sentakan_sundul",
        label: "Sentakan Badan & Sundulan",
        role: "Tahap 3",
        summary:
          "Sentakkan badan dari pinggang ke depan lalu hentakkan dahi depan tepat ke tengah bola sesuai arah umpan atau gawang.",
      },
      {
        key: "hd_sikap_akhir",
        label: "Sikap Akhir & Pendaratan",
        role: "Tahap 4",
        summary:
          "Ikuti gerak lanjut badan ke depan, mendarat kokoh dengan lutut mengeper, lalu segera kembali ke sikap siap bermain.",
      },
    ],
  },
  "menghentikan bola sepak lapangan.glb": {
    title: "Menghentikan Bola Sepak di Lapangan",
    topic: "Sepak Bola",
    mapel: "PJOK",
    kelasList: [4, 5, 6],
    description:
      "Model 3D teknik menghentikan atau mengontrol bola sepak di lapangan. Kaki penerima ditarik perlahan ke belakang saat kontak untuk meredam laju bola agar tetap dekat dengan kaki.",
    funFact:
      "Bayangkan kaki penerima seperti bantal empuk agar bola yang datang kencang langsung tenang di dekat kita.",
    parts: [
      {
        key: "ct_sikap_awal",
        label: "Hadap Arah Bola & Kuda-Kuda",
        role: "Tahap 1",
        summary:
          "Hadapkan tubuh ke arah datangnya bola, tekuk sedikit lutut kaki tumpu, dan rentangkan kedua lengan untuk menjaga keseimbangan.",
      },
      {
        key: "ct_siap_terima",
        label: "Angkat Kaki & Pergelangan Rileks",
        role: "Tahap 2",
        summary:
          "Angkat sedikit kaki penerima dari tanah dengan pergelangan rileks, lalu arahkan pandangan fokus mengikuti bola hingga menyentuh kaki.",
      },
      {
        key: "ct_redam_laju",
        label: "Redam Laju Bola",
        role: "Tahap 3",
        summary:
          "Sambut bola menggunakan kaki bagian dalam atau telapak kaki sambil menarik kaki perlahan ke belakang untuk menyerap tenaga bola.",
      },
      {
        key: "ct_kuasai_bola",
        label: "Kuasai & Baca Ruang",
        role: "Tahap 4",
        summary:
          "Pastikan bola berhenti dekat dan mudah dijangkau, lalu segera angkat kepala melihat posisi teman untuk mengoper atau menggiring.",
      },
    ],
  },
  "mengoper bola sepak lapangan.glb": {
    title: "Mengoper Bola Sepak di Lapangan",
    topic: "Sepak Bola",
    mapel: "PJOK",
    kelasList: [4, 5, 6],
    description:
      "Model 3D teknik mengoper bola (passing) sepak bola menggunakan kaki bagian dalam di lapangan. Operan menyusur tanah ini sangat akurat untuk jarak pendek hingga menengah.",
    funFact:
      "Kaki bagian dalam memiliki bidang sentuh paling luas sehingga arah umpan ke rekan satu tim jauh lebih akurat.",
    parts: [
      {
        key: "ps_kaki_tumpu",
        label: "Posisi Kaki Tumpu",
        role: "Tahap 1",
        summary:
          "Letakkan kaki tumpu di samping bola dengan ujung kaki mengarah ke sasaran, lutut sedikit ditekuk, dan kedua lengan terbuka seimbang.",
      },
      {
        key: "ps_kunci_kaki",
        label: "Putar & Kunci Kaki Dalam",
        role: "Tahap 2",
        summary:
          "Putar kaki ayun keluar sekitar 90 derajat, kunci pergelangan kaki agar kuat, dan fokuskan pandangan ke bagian tengah bola.",
      },
      {
        key: "ps_ayun_oper",
        label: "Ayunan & Kontak Bola",
        role: "Tahap 3",
        summary:
          "Ayunkan kaki dari pangkal paha dan sentuh bagian tengah bola secara datar dengan kaki dalam agar bola bergulir menyusur tanah.",
      },
      {
        key: "ps_gerak_lanjut",
        label: "Gerak Lanjut & Buka Ruang",
        role: "Tahap 4",
        summary:
          "Biarkan ayunan kaki mengikuti arah umpan, turunkan kaki penendang dengan seimbang, lalu segera bergerak membuka ruang.",
      },
    ],
  },
  "shooting bola sepak lapangan.glb": {
    title: "Shooting Sepak Bola di Lapangan",
    topic: "Sepak Bola",
    mapel: "PJOK",
    kelasList: [4, 5, 6],
    description:
      "Model 3D teknik menendang bola keras (shooting) menggunakan punggung kaki di lapangan. Perhatikan letak kaki tumpu di samping bola, engkel yang terkunci, serta lutut tepat di atas bola.",
    funFact:
      "Menjaga lutut dan bahu sedikit condong di atas bola membantu tembakan meluncur deras mendatar, bukan melambung tinggi di atas mistar.",
    parts: [
      {
        key: "sbs_awalan",
        label: "Awalan & Kaki Tumpu",
        role: "Tahap 1",
        summary:
          "Ambil awalan 2–3 langkah di belakang bola, letakkan kaki tumpu kokoh tepat di samping bola, dan condongkan bahu sedikit ke depan.",
      },
      {
        key: "sbs_kontak_punggung",
        label: "Kunci Engkel & Punggung Kaki",
        role: "Tahap 2",
        summary:
          "Arahkan ujung sepatu kaki penendang ke bawah, kunci pergelangan kaki, dan jaga lutut berada tepat di atas bola.",
      },
      {
        key: "sbs_tendang_mantap",
        label: "Ayunan Tungkai & Tembakan",
        role: "Tahap 3",
        summary:
          "Ayunkan tungkai cepat dari paha ke depan lalu pukul bagian tengah belakang bola menggunakan area tali sepatu (punggung kaki).",
      },
      {
        key: "sbs_sikap_akhir",
        label: "Sikap Akhir & Pendaratan",
        role: "Tahap 4",
        summary:
          "Biarkan ayunan kaki mengikuti arah tembakan menuju gawang dan mendarat stabil di atas kaki depan.",
      },
    ],
  },

  // =========================================================================
  // MODEL 3D PJOK — BOLA VOLI (LAPANGAN)
  // =========================================================================
  "passing atas voli lapangan.glb": {
    title: "Passing Atas Voli di Lapangan",
    topic: "Bola Voli",
    mapel: "PJOK",
    kelasList: [4, 5, 6],
    description:
      "Model 3D teknik passing atas bola voli di lapangan. Bola disentuh di atas depan dahi memakai ujung dan ruas atas jari yang membentuk seperti mangkuk lentur untuk mengumpan tinggi secara akurat.",
    funFact:
      "Ibu jari dan telunjuk kedua tangan hampir membentuk segitiga tepat di atas dahi agar pantulan bola mudah diarahkan.",
    parts: [
      {
        key: "vpa_sikap_awal",
        label: "Sikap Awal & Kuda-Kuda",
        role: "Tahap 1",
        summary:
          "Buka kaki selebar bahu dengan satu kaki agak di depan, tekuk lutut, condongkan badan sedikit ke depan, dan angkat tangan di depan atas dahi.",
      },
      {
        key: "vpa_posisi_jari",
        label: "Posisi Jari Seperti Mangkuk",
        role: "Tahap 2",
        summary:
          "Buka jari-jari tangan lemas membentuk mangkuk dengan ibu jari dan telunjuk hampir membentuk segitiga serta siku terbuka ke samping.",
      },
      {
        key: "vpa_dorong_bola",
        label: "Sentuhan & Dorongan Bersama",
        role: "Tahap 3",
        summary:
          "Sentuh bola di atas depan dahi menggunakan ujung dan ruas atas jari (bukan telapak), lalu dorong bersamaan dengan lengan dan lutut.",
      },
      {
        key: "vpa_sikap_akhir",
        label: "Sikap Akhir & Kesiapan",
        role: "Tahap 4",
        summary:
          "Luruskan kedua lengan ke depan atas, luruskan lutut dengan tumit kaki belakang terangkat, lalu kembali ke sikap siap.",
      },
    ],
  },
  "passing bawah voli lapangan.glb": {
    title: "Passing Bawah Voli di Lapangan",
    topic: "Bola Voli",
    mapel: "PJOK",
    kelasList: [4, 5, 6],
    description:
      "Model 3D teknik passing bawah bola voli di lapangan. Kedua siku lurus terkunci dengan pergelangan tangan dirapatkan sehingga bola memantul stabil dari bagian dalam lengan bawah.",
    funFact:
      "Ayunan lengan pada passing bawah digerakkan dari bahu sambil meluruskan lutut—bukan menekuk siku—agar arah bola tetap terkendali.",
    parts: [
      {
        key: "vpb_kuda_kuda",
        label: "Kuda-Kuda Stabil",
        role: "Tahap 1",
        summary:
          "Buka kaki lebih lebar dari bahu, tekuk kedua lutut membentuk kuda-kuda rendah yang stabil, dan arahkan pandangan ke bola yang datang.",
      },
      {
        key: "vpb_rapat_tangan",
        label: "Rapatkan Tangan & Kunci Siku",
        role: "Tahap 2",
        summary:
          "Tumpuk punggung satu tangan di telapak tangan lainnya dengan kedua ibu jari sejajar ke depan, serta kunci kedua siku lurus seperti papan datar.",
      },
      {
        key: "vpb_ayun_kontak",
        label: "Perkenaan Lengan Bawah",
        role: "Tahap 3",
        summary:
          "Kenakan bola pada bagian dalam lengan bawah di atas pergelangan tangan, lalu ayunkan lengan dari bahu dibantu dorongan lutut.",
      },
      {
        key: "vpb_sikap_akhir",
        label: "Sikap Akhir Setinggi Bahu",
        role: "Tahap 4",
        summary:
          "Hentikan ayunan lengan setinggi bahu dengan tumit terangkat saat badan ikut naik, lalu kembali ke posisi siap menerima bola.",
      },
    ],
  },
  "servis atas voli lapangan.glb": {
    title: "Servis Atas Voli di Lapangan",
    topic: "Bola Voli",
    mapel: "PJOK",
    kelasList: [4, 5, 6],
    description:
      "Model 3D teknik servis atas bola voli dari garis belakang lapangan. Bola dilambungkan lurus di atas bahu lalu dipukul dengan telapak tangan terbuka dan lecutan pergelangan ke seberang net.",
    funFact:
      "Lambungan bola yang tenang dan lurus di atas bahu pukul adalah kunci utama agar servis atas tepat sasaran melewati net.",
    parts: [
      {
        key: "vsa_sikap_awal",
        label: "Posisi Kaki & Pegangan Bola",
        role: "Tahap 1",
        summary:
          "Berdiri dengan kaki kiri di depan dan kaki kanan di belakang, pegang bola di depan dada, dan tarik siku kanan ke belakang atas bahu.",
      },
      {
        key: "vsa_lambung_bola",
        label: "Lambungan Lurus & Tarik Lengan",
        role: "Tahap 2",
        summary:
          "Lambungkan bola lurus ke atas bahu kanan sambil membuka telapak tangan pemukul dan menyiapkan putaran pinggang.",
      },
      {
        key: "vsa_pukul_atas",
        label: "Ayunan & Pukulan Tengah Bola",
        role: "Tahap 3",
        summary:
          "Ayunkan lengan kanan lurus ke titik tertinggi di depan dahi atas, pukul bagian tengah belakang bola dengan telapak terbuka dan kencang.",
      },
      {
        key: "vsa_sikap_akhir",
        label: "Gerak Lanjut & Masuk Lapangan",
        role: "Tahap 4",
        summary:
          "Ikuti gerak lanjut tangan ke depan bawah, pindahkan berat badan ke kaki depan, lalu segera ambil posisi bertahan di lapangan.",
      },
    ],
  },
  "servis bawah voli lapangan.glb": {
    title: "Servis Bawah Voli di Lapangan",
    topic: "Bola Voli",
    mapel: "PJOK",
    kelasList: [4, 5, 6],
    description:
      "Model 3D teknik servis bawah bola voli dari garis belakang lapangan. Bola dilambungkan tipis di depan pinggang lalu dipukul menggunakan ayunan lurus dari belakang bawah ke depan atas.",
    funFact:
      "Servis bawah adalah cara paling mudah dan stabil untuk memulai permainan bola voli bagi siswa sekolah dasar.",
    parts: [
      {
        key: "vsb_sikap_awal",
        label: "Menghadap Net & Kaki Kiri Depan",
        role: "Tahap 1",
        summary:
          "Berdiri menghadap net dengan kaki kiri di depan, pegang bola di depan pinggang dengan tangan kiri, dan badan sedikit condong ke depan.",
      },
      {
        key: "vsb_bentuk_tangan",
        label: "Bentuk Tangan Pemukul",
        role: "Tahap 2",
        summary:
          "Kepalkan tangan kanan rapat atau gunakan telapak terbuka, jaga siku tetap lurus, dan fokuskan mata ke bagian bawah tengah bola.",
      },
      {
        key: "vsb_lambung_ayun",
        label: "Lambungan Tipis & Pukulan",
        role: "Tahap 3",
        summary:
          "Lambungkan bola tipis sekitar 20 cm, lalu ayunkan lengan kanan lurus dari belakang bawah ke depan untuk memukul belakang bawah bola.",
      },
      {
        key: "vsb_sikap_akhir",
        label: "Gerak Lanjut & Siap Bermain",
        role: "Tahap 4",
        summary:
          "Teruskan ayunan lengan pemukul naik setinggi bahu, pindahkan berat badan ke kaki depan, dan segera masuk ke lapangan bersiap bermain.",
      },
    ],
  },

  // =========================================================================
  // KOLEKSI TERBARU (BERWARNA & TERKURASI)
  // =========================================================================
  "turbin_angin.glb": {
    title: "Turbin Angin (PLTB)",
    topic: "Energi, Listrik & Magnet",
    mapel: "IPAS",
    kelasList: [4, 5, 6],
    description:
      "Model 3D beranimasi pembangkit listrik tenaga bayu (angin) lengkap dengan nomor dan papan penjelasan berbahasa Indonesia di dalam objek 3D. Memperlihatkan bagaimana angin memutar bilah untuk menghasilkan listrik bersih.",
    funFact:
      "Satu turbin angin besar modern mampu menghasilkan listrik yang cukup untuk menerangi ratusan hingga ribuan rumah setiap hari!",
    parts: [
      { key: "fondasi", label: "Fondasi", role: "Penyangga Dasar", summary: "Beton kuat yang ditanam di tanah agar menara turbin tetap kokoh meski diterpa angin kencang." },
      { key: "menara", label: "Menara", role: "Tiang Utama", summary: "Menyangga turbin setinggi puluhan meter agar bilah bisa menangkap angin yang lebih kuat dan stabil." },
      { key: "nasel", label: "Nasel (Rumah Generator)", role: "Pembangkit Listrik", summary: "Kotak di belakang bilah yang berisi poros, kotak roda gigi, dan generator pengubah gerak menjadi listrik." },
      { key: "hub", label: "Hub (Poros Rotor)", role: "Pengikat Bilah", summary: "Bagian tengah tempat ketiga bilah menempel dan berputar bersama untuk menggerakkan generator." },
      { key: "bilah_1", label: "Bilah Turbin (Kincir)", role: "Penangkap Angin", summary: "Tiga sayap ringan yang berputar saat tertiup angin sehingga menghasilkan energi gerak." },
    ],
  },
  "wind_turbine.glb": {
    title: "Kincir Turbin Angin (Detail)",
    topic: "Energi, Listrik & Magnet",
    mapel: "IPAS",
    kelasList: [4, 5, 6],
    description:
      "Model 3D berwarna turbin angin sederhana yang menyoroti bagian menara penyangga dan kepala turbin pemutar sebagai sumber energi terbarukan ramah lingkungan.",
    funFact:
      "Energi angin termasuk energi terbarukan karena tidak akan habis dan tidak menghasilkan asap polusi udara.",
    parts: [
      { key: "tower", label: "Menara Penyangga", role: "Struktur Utama", summary: "Tiang tinggi yang mengangkat baling-baling agar menangkap hembusan angin yang lebih kencang." },
      { key: "turbine", label: "Kepala Turbin & Bilah", role: "Penghasil Listrik", summary: "Berputar ketika tertiup angin dan menggerakkan generator di dalamnya untuk menghasilkan energi listrik." },
    ],
  },
  "fase_bulan.glb": {
    title: "Fase Bulan (8 Tahap)",
    topic: "Bumi & Antariksa",
    mapel: "IPAS",
    kelasList: [6],
    description:
      "Model 3D beranimasi 8 fase Bulan mengelilingi Bumi lengkap dengan nomor dan papan penjelasan di dalam model. Menjelaskan mengapa bentuk Bulan tampak berubah-ubah dari malam ke malam.",
    funFact:
      "Satu siklus lengkap fase Bulan dari Bulan Baru ke Bulan Baru berikutnya berlangsung sekitar 29,5 hari (satu bulan kalender Hijriah/Kamariah).",
    parts: [
      { key: "fase_1", label: "Fase 1 — Bulan Baru", role: "Gelap", summary: "Sisi Bulan yang menghadap Bumi tidak terkena sinar Matahari sehingga tampak gelap atau tidak terlihat." },
      { key: "fase_2", label: "Fase 2 — Sabit Awal", role: "Awal Bulan", summary: "Bagian kecil permukaan Bulan mulai memantulkan cahaya Matahari membentuk lengkungan sabit tipis." },
      { key: "fase_3", label: "Fase 3 — Kuartal Pertama", role: "Setengah Terang", summary: "Separuh kanan bagian Bulan yang menghadap Bumi tampak terang dari permukaan Bumi." },
      { key: "fase_4", label: "Fase 4 — Cembung Awal", role: "Menuju Purnama", summary: "Lebih dari separuh permukaan Bulan tampak terang menyinari langit malam." },
      { key: "fase_5", label: "Fase 5 — Bulan Purnama", role: "Bulat Penuh", summary: "Seluruh sisi Bulan yang menghadap Bumi terkena sinar Matahari sehingga tampak bulat sempurna dan terang." },
      { key: "fase_6", label: "Fase 6 — Cembung Akhir", role: "Menurun", summary: "Cahaya pada permukaan Bulan perlahan mulai mengecil setelah malam purnama." },
      { key: "fase_7", label: "Fase 7 — Kuartal Akhir", role: "Setengah Terang", summary: "Separuh kiri permukaan Bulan yang menghadap Bumi tampak terang." },
      { key: "fase_8", label: "Fase 8 — Sabit Akhir", role: "Akhir Siklus", summary: "Hanya tersisa lengkungan sabit tipis sebelum kembali ke fase Bulan Baru." },
    ],
  },
  "magnets_attracting_field.glb": {
    title: "Magnet & Medan Magnet",
    topic: "Energi, Listrik & Magnet",
    mapel: "IPAS",
    kelasList: [4, 5],
    description:
      "Model 3D berwarna yang memvisualisasikan gaya tarik-menarik antar kutub magnet yang berbeda serta bentuk garis-garis medan magnet di sekitarnya.",
    funFact:
      "Kutub magnet yang tidak senama (Utara dan Selatan) saling tarik-menarik, sedangkan kutub yang senama saling tolak-menolak.",
    parts: [
      { key: "kutub_utara", label: "Kutub Utara (U / N)", role: "Arah Keluar", summary: "Ujung magnet tempat garis gaya medan magnet keluar dan menunjuk ke arah utara geografis." },
      { key: "kutub_selatan", label: "Kutub Selatan (S)", role: "Arah Masuk", summary: "Ujung magnet tempat garis gaya medan magnet masuk dan tertarik kuat oleh kutub utara." },
      { key: "medan_magnet", label: "Garis Medan Magnet", role: "Area Gaya", summary: "Wilayah di sekitar magnet yang masih memiliki pengaruh gaya tarik atau tolak terhadap benda logam tertentu." },
    ],
  },
  "ww1_vintage_compass.glb": {
    title: "Kompas & Arah Mata Angin",
    topic: "Energi, Listrik & Magnet",
    mapel: "IPAS",
    kelasList: [4, 5],
    description:
      "Model 3D berwarna kompas penunjuk arah untuk menjelaskan bagaimana jarum magnet di dalam kompas selalu menunjuk arah Utara dan Selatan mengikuti medan magnet Bumi.",
    funFact:
      "Bumi kita sebenarnya bertindak seperti magnet raksasa, itulah sebabnya jarum kompas selalu mengarah ke utara!",
    parts: [
      { key: "jarum", label: "Jarum Magnet", role: "Penunjuk Utara", summary: "Jarum ringan bermagnet yang bebas berputar dan selalu mengarah ke kutub utara magnet Bumi." },
      { key: "piringan", label: "Piringan Mata Angin", role: "Penunjuk Arah", summary: "Menampilkan arah utama Utara, Timur, Selatan, dan Barat untuk membaca peta dan navigasi." },
      { key: "kaca", label: "Kaca & Rumah Kompas", role: "Pelindung", summary: "Melindungi jarum magnet dari angin dan benturan agar penunjukan arah tetap stabil." },
    ],
  },
  "anatomi_telinga_ear_anatomy.glb": {
    title: "Anatomi Telinga Manusia",
    topic: "Tubuh Manusia",
    mapel: "IPAS",
    kelasList: [4, 5],
    description:
      "Model 3D berwarna penampang telinga manusia dari daun telinga, liang telinga, gendang telinga, tulang pendengaran, hingga rumah siput (koklea) dan saraf pendengaran.",
    funFact:
      "Tiga tulang kecil di telinga tengah (martil, landasan, dan sanggurdi) adalah tulang terkecil di seluruh tubuh manusia.",
    parts: [
      { key: "daun_telinga", label: "Daun Telinga", role: "Telinga Luar", summary: "Menangkap dan mengumpulkan gelombang suara dari lingkungan sekitar agar masuk ke liang telinga." },
      { key: "liang_telinga", label: "Liang Telinga", role: "Saluran Suara", summary: "Menyalurkan gelombang suara menuju gendang telinga sekaligus melindungi telinga dengan kotoran telinga." },
      { key: "gendang_telinga", label: "Gendang Telinga", role: "Penerima Getaran", summary: "Selaput tipis yang bergetar saat terkena gelombang suara." },
      { key: "osikula", label: "Tulang Pendengaran", role: "Telinga Tengah", summary: "Martil, landasan, dan sanggurdi meneruskan serta memperkuat getaran suara ke telinga dalam." },
      { key: "koklea", label: "Koklea (Rumah Siput)", role: "Telinga Dalam", summary: "Mengubah getaran suara menjadi sinyal saraf untuk dikirim ke otak." },
    ],
  },
  "anatomy_of_a_flower.glb": {
    title: "Anatomi Bunga",
    topic: "Hewan & Tumbuhan",
    mapel: "IPAS",
    kelasList: [3, 4],
    description:
      "Model 3D bunga berwarna untuk mengenal bagian-bagian utama bunga seperti kelopak, mahkota, benang sari, putik, dan bakal biji yang berperan dalam perkembangbiakan tumbuhan.",
    funFact:
      "Warna cerah dan aroma harum mahkota bunga berfungsi menarik perhatian lebah serta kupu-kupu untuk membantu penyerbukan.",
    parts: [
      { key: "kelopak", label: "Kelopak Bunga", role: "Pelindung", summary: "Melindungi bunga saat masih kuncup sebelum mekar." },
      { key: "mahkota", label: "Mahkota Bunga", role: "Penarik Penyerbuk", summary: "Berwarna menarik untuk mengundang serangga membantu penyerbukan." },
      { key: "benang_sari", label: "Benang Sari", role: "Alat Kelamin Jantan", summary: "Menghasilkan serbuk sari yang diperlukan dalam proses penyerbukan." },
      { key: "putik", label: "Putik", role: "Alat Kelamin Betina", summary: "Menerima serbuk sari di kepala putik dan menyalurkannya ke bakal biji." },
      { key: "bakal_biji", label: "Bakal Biji & Bakal Buah", role: "Calon Buah", summary: "Setelah pembuahan, bakal biji tumbuh menjadi biji dan bakal buah menjadi buah." },
    ],
  },
  "brain_project.glb": {
    title: "Anatomi Otak Manusia",
    topic: "Tubuh Manusia",
    mapel: "IPAS",
    kelasList: [5, 6],
    description:
      "Model 3D otak manusia berwarna yang tiap pin nomornya menempel tepat di bagian warna otak masing-masing: biru (depan), kuning (atas), hijau (samping), merah (belakang), serta cokelat untuk otak kecil dan batang otak.",
    funFact:
      "Meski beratnya hanya sekitar 2% dari berat tubuh, otak menggunakan sekitar 20% energi dan oksigen tubuh kita!",
    parts: [
      { key: "brain_frontal", label: "Lobus Frontal (Biru)", role: "Bagian Depan", summary: "Mengatur cara berpikir, mengambil keputusan, memecahkan masalah, emosi, dan gerakan sadar." },
      { key: "brain_parietal", label: "Lobus Parietal (Kuning)", role: "Bagian Atas", summary: "Mengolah rasa sentuhan, suhu, tekanan, rasa nyeri, serta orientasi arah tubuh." },
      { key: "brain_temporal", label: "Lobus Temporal (Hijau)", role: "Bagian Samping", summary: "Mengolah suara, pendengaran, bahasa, serta membantu menyimpan ingatan." },
      { key: "brain_occipital", label: "Lobus Oksipital (Merah)", role: "Bagian Belakang", summary: "Pusat penglihatan yang mengolah gambar, bentuk, cahaya, dan warna dari mata." },
      { key: "brain_part_02", label: "Otak Kecil (Cokelat)", role: "Belakang Bawah", summary: "Menjaga keseimbangan tubuh dan mengoordinasikan gerakan halus seperti menulis atau bersepeda." },
      { key: "brain_part_05", label: "Batang Otak (Cokelat)", role: "Tengah Bawah", summary: "Mengatur fungsi vital otomatis seperti bernapas, detak jantung, dan pencernaan." },
    ],
  },
  "gigi_manusia_zick.glb": {
    title: "Struktur Gigi Manusia",
    topic: "Tubuh Manusia",
    mapel: "IPAS",
    kelasList: [3, 5],
    description:
      "Model 3D gigi manusia berwarna untuk membantu siswa mengenal fungsi gigi seri, gigi taring, gigi geraham, serta bagian pelindung gigi seperti email dan gusi.",
    funFact:
      "Email (lapisan terluar gigi) adalah zat paling keras di seluruh tubuh manusia—bahkan lebih keras daripada tulang!",
    parts: [
      { key: "gigi_seri", label: "Gigi Seri", role: "Pemotong", summary: "Terletak di bagian depan dengan tepi tajam untuk memotong makanan." },
      { key: "gigi_taring", label: "Gigi Taring", role: "Perobek", summary: "Berbentuk runcing untuk merobek makanan yang agak liat." },
      { key: "gigi_geraham", label: "Gigi Geraham", role: "Pengunyah & Penggiling", summary: "Permukaannya lebar dan bergelombang untuk melumat makanan hingga halus." },
      { key: "email", label: "Email Gigi", role: "Pelindung Terluar", summary: "Lapisan keras berwarna putih yang melindungi bagian dalam gigi dari kerusakan." },
      { key: "gusi", label: "Gusi & Akar Gigi", role: "Penyangga", summary: "Menahan dan melindungi akar gigi agar tertanam kuat di dalam rahang." },
    ],
  },
  "Gerhana_Matahari_Total.glb": {
    title: "Gerhana Matahari Total",
    topic: "Bumi & Antariksa",
    mapel: "IPAS",
    kelasList: [6],
    description:
      "Model 3D posisi sejajar Matahari, Bulan, dan Bumi saat terjadi gerhana matahari total. Bulan berada tepat di tengah sehingga bayangannya menutupi cahaya Matahari yang menuju Bumi.",
    funFact:
      "Jangan pernah melihat gerhana matahari secara langsung dengan mata telanjang karena sinar Matahari dapat merusak retina mata.",
    parts: [
      { key: "sun", label: "Matahari", role: "Sumber Cahaya", summary: "Bintang pusat tata surya yang cahayanya terhalang sementara oleh Bulan saat gerhana." },
      { key: "bulan", label: "Bulan (Penghalang)", role: "Posisi Tengah", summary: "Berada tepat di antara Matahari dan Bumi sehingga bayangannya jatuh ke permukaan Bumi." },
      { key: "bumi", label: "Bumi", role: "Penerima Bayangan", summary: "Wilayah Bumi yang terkena bayangan inti (umbra) Bulan mengalami gerhana matahari total." },
    ],
  },
  "gerhana_bulan_total_by_agung_surya.glb": {
    title: "Gerhana Bulan Total",
    topic: "Bumi & Antariksa",
    mapel: "IPAS",
    kelasList: [6],
    description:
      "Model 3D berwarna fenomena gerhana bulan total ketika Bumi berada tepat di antara Matahari dan Bulan sehingga Bulan masuk ke dalam bayangan inti (umbra) Bumi.",
    funFact:
      "Saat gerhana bulan total, Bulan tampak merah tembaga (Blood Moon) karena cahaya Matahari dibiaskan oleh atmosfer Bumi.",
    parts: [
      { key: "matahari", label: "Matahari", role: "Sumber Cahaya", summary: "Memancarkan cahaya lurus ke arah Bumi dan Bulan." },
      { key: "bumi", label: "Bumi (Penghalang)", role: "Posisi Tengah", summary: "Menghalangi cahaya Matahari menuju Bulan sehingga terbentuk kerucut bayangan." },
      { key: "umbra", label: "Bayangan Umbra", role: "Bayangan Inti", summary: "Bagian bayangan paling gelap; saat Bulan masuk seluruhnya ke sini terjadi gerhana bulan total." },
      { key: "bulan", label: "Bulan", role: "Objek Gerhana", summary: "Tampak gelap kemerahan ketika seluruh permukaannya tertutup bayangan Bumi." },
    ],
  },
  "layers_of_the_earth.glb": {
    title: "Lapisan Bumi (Penampang Dalam)",
    topic: "Bumi & Antariksa",
    mapel: "IPAS",
    kelasList: [5, 6],
    description:
      "Model 3D penampang bola Bumi berwarna yang memperlihatkan susunan lapisan dari kerak luar yang kita pijak hingga mantel, inti luar cair, dan inti dalam yang sangat panas.",
    funFact:
      "Suhu di inti dalam Bumi mencapai lebih dari 5.000 °C—hampir sepanas permukaan Matahari!",
    parts: [
      { key: "kerak", label: "Kerak Bumi", role: "Lapisan Terluar", summary: "Lapisan batuan padat paling tipis tempat manusia, hewan, tumbuhan, dan samudra berada." },
      { key: "mantel", label: "Mantel Bumi", role: "Lapisan Tengah", summary: "Lapisan batuan sangat panas yang tebal dan terus bergerak lambat." },
      { key: "inti_luar", label: "Inti Luar", role: "Logam Cair", summary: "Tersusun dari besi dan nikel cair panas yang menghasilkan medan magnet Bumi." },
      { key: "inti_dalam", label: "Inti Dalam", role: "Logam Padat", summary: "Pusat Bumi berbentuk bola besi-nikel padat akibat tekanan yang sangat besar." },
    ],
  },
  "struktur_lapisan_bumi.glb": {
    title: "Struktur Lapisan Bumi (Detail)",
    topic: "Bumi & Antariksa",
    mapel: "IPAS",
    kelasList: [5, 6],
    description:
      "Model 3D berwarna struktur lapisan Bumi untuk membandingkan ketebalan dan urutan kerak bumi, mantel, inti luar, serta inti dalam secara lebih detail.",
    funFact:
      "Medan magnet dari pergerakan logam cair di inti luar melindungi Bumi dari radiasi berbahaya Matahari.",
    parts: [
      { key: "kerak", label: "Kerak Bumi", role: "Lapisan Paling Luar", summary: "Tempat daratan, pegunungan, dan dasar samudra terbentuk." },
      { key: "mantel", label: "Mantel Bumi", role: "Lapisan Tertebal", summary: "Batuan panas yang pergerakannya memicu pergeseran lempeng, gempa, dan gunung berapi." },
      { key: "inti_luar", label: "Inti Luar", role: "Lapisan Cair", summary: "Berupa logam besi dan nikel cair bersuhu sangat tinggi." },
      { key: "inti_dalam", label: "Inti Dalam", role: "Pusat Bumi", summary: "Lapisan paling tengah dan paling panas berupa logam padat." },
    ],
  },
  "beating-heart (1).glb": {
    title: "Jantung Manusia Berdetak",
    topic: "Tubuh Manusia",
    mapel: "IPAS",
    kelasList: [5, 6],
    description:
      "Model 3D jantung manusia berwarna lengkap dengan animasi detak jantung asli. Setiap penomoran menempel tepat pada posisi ruang jantung dan katup aslinya serta ikut bergerak saat jantung berdetak.",
    funFact:
      "Jantung anak SD berdetak sekitar 70–100 kali setiap menit dan memompa darah tanpa pernah berhenti beristirahat.",
    parts: [
      { key: "right_atrium", label: "Serambi Kanan", role: "Ruang Jantung", summary: "Menerima darah kotor (kaya karbon dioksida) dari seluruh tubuh sebelum diteruskan ke bilik kanan." },
      { key: "left_atrium", label: "Serambi Kiri", role: "Ruang Jantung", summary: "Menerima darah bersih (kaya oksigen) dari paru-paru sebelum diteruskan ke bilik kiri." },
      { key: "cardiac_muscle", label: "Otot Jantung (Bilik)", role: "Pemompa Utama", summary: "Otot tebal dan kuat pada dinding jantung yang berkontraksi untuk memompa darah ke paru-paru dan seluruh tubuh." },
      { key: "tricuspid_valve", label: "Katup Trikuspid", role: "Katup Jantung", summary: "Pintu satu arah antara serambi kanan dan bilik kanan agar darah tidak mengalir balik." },
      { key: "mitral_valve", label: "Katup Mitral", role: "Katup Jantung", summary: "Pintu satu arah antara serambi kiri dan bilik kiri agar aliran darah tetap searah." },
      { key: "pulmonary_valve", label: "Katup Pulmonal", role: "Katup Jantung", summary: "Membuka jalur darah dari bilik kanan menuju paru-paru untuk mengambil oksigen." },
      { key: "aortic_valve", label: "Katup Aorta", role: "Katup Jantung", summary: "Membuka jalur darah bersih dari bilik kiri menuju aorta agar beredar ke seluruh tubuh." },
    ],
  },
  "organ_tubuh-sistem_pencernaan.glb": {
    title: "Sistem Pencernaan Manusia",
    topic: "Tubuh Manusia",
    mapel: "IPAS",
    kelasList: [5, 6],
    description:
      "Model 3D organ sistem pencernaan manusia berwarna yang membantu siswa mengenal urutan perjalanan makanan dari kerongkongan, lambung, hati, hingga usus halus dan usus besar.",
    funFact:
      "Jika direntangkan, panjang usus halus orang dewasa bisa mencapai sekitar 6–7 meter di dalam rongga perut!",
    parts: [
      { key: "kerongkongan", label: "Kerongkongan (Esofagus)", role: "Saluran Makanan", summary: "Mendorong makanan yang sudah dikunyah dari mulut menuju lambung lewat gerakan meremas (peristaltik)." },
      { key: "lambung", label: "Lambung", role: "Pencernaan Kimiawi", summary: "Mengaduk dan melumat makanan menggunakan asam lambung serta enzim agar menjadi bubur halus." },
      { key: "hati", label: "Hati", role: "Penghasil Empedu", summary: "Menghasilkan cairan empedu untuk membantu mencerna lemak serta menyaring zat berbahaya." },
      { key: "pankreas", label: "Pankreas", role: "Penghasil Enzim", summary: "Menghasilkan enzim pencernaan yang membantu menguraikan karbohidrat, protein, dan lemak di usus halus." },
      { key: "usus_halus", label: "Usus Halus", role: "Penyerapan Sari Makanan", summary: "Menyerap sari-sari makanan (nutrisi) agar masuk ke aliran darah dan memberi energi bagi tubuh." },
      { key: "usus_besar", label: "Usus Besar", role: "Penyerapan Air", summary: "Menyerap sisa air dan mineral lalu membentuk ampas makanan menjadi feses untuk dikeluarkan." },
    ],
  },
  "Sisterm pernafasan manusia.glb": {
    title: "Sistem Pernapasan Manusia",
    topic: "Tubuh Manusia",
    mapel: "IPAS",
    kelasList: [5, 6],
    description:
      "Model 3D sistem pernapasan manusia berwarna lengkap dengan animasi bernapas yang memperlihatkan naik-turunnya paru-paru dan diafragma. Sangat jelas untuk menjelaskan alur udara masuk dan keluar saat bernapas.",
    funFact:
      "Saat kita menarik napas, otot diafragma bergerak turun sehingga rongga dada membesar dan udara mengalir masuk ke paru-paru.",
    parts: [
      { key: "trachealis", label: "Trakea (Batang Tenggorokan)", role: "Saluran Udara", summary: "Saluran berotot dan bercincin tulang rawan yang mengalirkan udara dari tenggorokan menuju bronkus." },
      { key: "right_inferior_lobar_bronchus", label: "Bronkus & Cabang Paru-Paru", role: "Percabangan Udara", summary: "Cabang-cabang saluran udara yang membagi aliran oksigen ke seluruh bagian paru-paru kanan dan kiri." },
      { key: "respiratorysystem", label: "Paru-Paru (Organ Pernapasan)", role: "Pertukaran Gas", summary: "Sepasang organ utama tempat oksigen diserap ke dalam darah dan karbon dioksida dikeluarkan." },
      { key: "diaphragm", label: "Diafragma", role: "Otot Pernapasan", summary: "Sekat otot di bawah paru-paru yang berkontraksi dan mengendur untuk membantu proses menghirup dan mengembuskan napas." },
    ],
  },
  "paru-paru.glb": {
    title: "Paru-Paru Manusia",
    topic: "Tubuh Manusia",
    mapel: "IPAS",
    kelasList: [5, 6],
    description:
      "Model 3D organ paru-paru manusia berwarna untuk mengamati bentuk trakea, percabangan bronkus, serta paru-paru kanan dan kiri dalam proses pernapasan manusia.",
    funFact:
      "Paru-paru kanan sedikit lebih besar daripada paru-paru kiri karena sisi kiri tubuh juga memberi ruang bagi jantung.",
    parts: [
      { key: "trakea", label: "Trakea", role: "Saluran Udara", summary: "Menghubungkan tenggorokan menuju percabangan bronkus ke dalam paru-paru." },
      { key: "bronkus", label: "Bronkus", role: "Percabangan", summary: "Membagi aliran udara menuju paru-paru kanan dan paru-paru kiri." },
      { key: "paru_kanan", label: "Paru-Paru Kanan", role: "Organ Utama", summary: "Memiliki tiga belahan (lobus) dan menyerap oksigen dari udara yang dihirup." },
      { key: "paru_kiri", label: "Paru-Paru Kiri", role: "Organ Utama", summary: "Memiliki dua belahan (lobus) karena memberi ruang bagi jantung di dada sebelah kiri." },
      { key: "alveolus", label: "Alveolus", role: "Pertukaran Gas", summary: "Kantung udara mikroskopis tempat oksigen berpindah ke darah dan karbon dioksida dikeluarkan." },
    ],
  },
  "skeleton.glb": {
    title: "Rangka Manusia Lengkap",
    topic: "Tubuh Manusia",
    mapel: "IPAS",
    kelasList: [5, 6],
    description:
      "Model 3D rangka tubuh manusia lengkap berwarna yang bagian-bagiannya terpisah rapi sehingga siswa bisa langsung mengklik tengkorak, gigi, tulang belakang, bantalan tulang belakang, dan tulang anggota gerak.",
    funFact:
      "Bayi lahir dengan sekitar 300 tulang, lalu sebagian menyatu saat tumbuh hingga berjumlah 206 tulang pada orang dewasa.",
    parts: [
      { key: "skull", label: "Tengkorak", role: "Pelindung Otak", summary: "Rangkaian tulang kuat yang melindungi otak, mata, telinga dalam, serta membentuk wajah." },
      { key: "teeth", label: "Gigi & Rahang", role: "Pengunyah Makanan", summary: "Membantu memotong, merobek, dan menghaluskan makanan saat dikunyah di dalam mulut." },
      { key: "spine", label: "Tulang Belakang", role: "Penopang Tubuh", summary: "Susunan ruas tulang yang menopang tubuh agar tegak sekaligus melindungi sumsum tulang belakang." },
      { key: "disc", label: "Bantalan Tulang Belakang (Diskus)", role: "Peredam Guncangan", summary: "Lapisan lunak di antara ruas tulang belakang agar punggung lentur dan meredam guncangan saat bergerak." },
      { key: "limbs", label: "Tulang Anggota Gerak", role: "Alat Gerak", summary: "Tulang lengan dan kaki yang bekerja bersama otot untuk berjalan, berlari, menulis, dan memegang benda." },
    ],
  },
  "tata_surya.glb": {
    title: "Tata Surya 3D Beranimasi",
    topic: "Bumi & Antariksa",
    mapel: "IPAS",
    kelasList: [6],
    description:
      "Model 3D animasi tata surya berwarna yang memperlihatkan Matahari sebagai pusat serta delapan planet yang beredar pada garis orbitnya masing-masing.",
    funFact:
      "Planet yang paling dekat dengan Matahari bukan yang paling panas—Venus justru paling panas karena atmosfernya sangat tebal memerangkap panas.",
    parts: [
      { key: "matahari", label: "Matahari", role: "Pusat Tata Surya", summary: "Bintang besar yang memancarkan cahaya dan panas sekaligus menarik planet-planet agar tetap pada orbitnya." },
      { key: "merkurius", label: "Merkurius", role: "Planet ke-1", summary: "Planet terkecil dan terdekat dengan Matahari, hampir tanpa atmosfer." },
      { key: "venus", label: "Venus", role: "Planet ke-2", summary: "Planet terpanas di tata surya dengan awan tebal yang sering tampak terang sebagai bintang fajar atau senja." },
      { key: "bumi", label: "Bumi", role: "Planet ke-3", summary: "Satu-satunya planet yang diketahui memiliki kehidupan, air cair, dan oksigen untuk bernapas." },
      { key: "mars", label: "Mars", role: "Planet ke-4", summary: "Dijuluki Planet Merah karena tanahnya banyak mengandung debu besi oksida." },
      { key: "jupiter", label: "Jupiter", role: "Planet ke-5", summary: "Planet terbesar di tata surya yang tersusun dari gas raksasa dan memiliki badai besar berwarna kemerahan." },
      { key: "saturnus", label: "Saturnus", role: "Planet ke-6", summary: "Planet gas raksasa yang terkenal dengan cincin indah dari bongkahan es dan batuan." },
      { key: "uranus", label: "Uranus", role: "Planet ke-7", summary: "Raksasa es berwarna biru pucat yang berotasi miring hampir rebah." },
      { key: "neptunus", label: "Neptunus", role: "Planet ke-8", summary: "Planet terjauh dari Matahari yang berwarna biru tua dan memiliki angin sangat kencang." },
    ],
  },

  // =========================================================================
  // 1. TUBUH MANUSIA (ORGAN, INDRA & RANGKA)
  // =========================================================================
  "anatomi_ikan_serta_fungsinya.glb": {
    title: "Anatomi Ikan & Fungsi Organnya",
    topic: "Hewan & Tumbuhan",
    mapel: "IPAS",
    kelasList: [3, 4, 5],
    description:
      "Model 3D penampang tubuh ikan yang memperlihatkan organ luar dan dalam seperti insang, sirip, jantung, gelembung renang, dan saluran pencernaan. Sangat jelas untuk menjelaskan adaptasi hewan yang hidup di air.",
    funFact:
      "Ikan memiliki gelembung renang berisi gas yang membuatnya mudah naik, turun, atau melayang tenang di dalam air tanpa cepat lelah.",
    parts: [
      { key: "gills", label: "Insang", role: "Alat Pernapasan", summary: "Menyaring oksigen yang terlarut di dalam air agar ikan dapat bernapas." },
      { key: "fins", label: "Sirip & Ekor", role: "Alat Gerak", summary: "Membantu ikan berenang maju, berbelok, dan menjaga keseimbangan tubuh di dalam air." },
      { key: "swim_bladder", label: "Gelembung Renang", role: "Pengatur Kedalaman", summary: "Kantung berisi udara yang membantu ikan mengapung pada kedalaman tertentu." },
      { key: "heart", label: "Jantung", role: "Peredaran Darah", summary: "Memompa darah menuju insang untuk mengambil oksigen lalu diedarkan ke seluruh tubuh ikan." },
      { key: "scales", label: "Sisik & Lendir", role: "Pelindung Tubuh", summary: "Melindungi kulit ikan dari gesekan dan membantu mengurangi hambatan saat berenang." },
    ],
  },
  "Anatomy_of_A_Flower.glb": {
    title: "Anatomi Lengkap Bunga",
    topic: "Hewan & Tumbuhan",
    mapel: "IPAS",
    kelasList: [3, 4, 5],
    description:
      "Model 3D bunga lengkap yang memperlihatkan kelopak, mahkota, benang sari (alat jantan), putik (alat betina), hingga bakal biji. Cocok untuk menjelaskan proses penyerbukan dan perkembangbiakan generatif tumbuhan.",
    funFact:
      "Warna cerah dan aroma harum mahkota bunga berfungsi seperti papan petunjuk untuk mengundang lebah dan kupu-kupu membantu penyerbukan.",
    parts: [
      { key: "petal", label: "Mahkota Bunga", role: "Penarik Serangga", summary: "Bagian bunga paling mencolok dan berwarna indah untuk menarik serangga penyerbuk." },
      { key: "sepal", label: "Kelopak Bunga", role: "Pelindung Kuncup", summary: "Daun hijau pelindung di bagian bawah yang membungkus bunga saat masih kuncup." },
      { key: "stamen", label: "Benang Sari", role: "Alat Jantan", summary: "Menghasilkan serbuk sari yang mudah terbawa angin atau menempel pada tubuh serangga." },
      { key: "pistil", label: "Putik", role: "Alat Betina", summary: "Terdiri dari kepala putik, tangkai putik, dan bakal buah tempat terjadinya pembuahan." },
      { key: "ovary", label: "Bakal Buah & Bakal Biji", role: "Calon Buah & Biji", summary: "Berkembang menjadi buah dan biji setelah serbuk sari berhasil membuahi bakal biji." },
    ],
  },
  "Ekosistem_Sawah.glb": {
    title: "Ekosistem Sawah & Rantai Makanan",
    topic: "Hewan & Tumbuhan",
    mapel: "IPAS",
    kelasList: [4, 5, 6],
    description:
      "Diorama 3D ekosistem sawah yang menggambarkan hubungan antara komponen abiotik (air, tanah, cahaya matahari) dan biotik (padi, belalang, katak, ular, burung). Membantu siswa memahami rantai makanan dan keseimbangan alam.",
    funFact:
      "Jika populasi ular atau burung hantu di sawah habis diburu, jumlah tikus akan meningkat pesat dan merusak panen padi petani.",
    parts: [
      { key: "rice", label: "Tanaman Padi (Produsen)", role: "Penghasil Makanan", summary: "Membuat makanan sendiri lewat fotosintesis dan menjadi sumber energi utama di sawah." },
      { key: "consumer1", label: "Belalang & Tikus", role: "Konsumen Tingkat 1", summary: "Hewan pemakan tumbuhan (herbivora) yang memakan daun atau bulir padi." },
      { key: "consumer2", label: "Katak & Burung", role: "Konsumen Tingkat 2", summary: "Memakan serangga seperti belalang sehingga membantu menjaga jumlah hama tetap terkendali." },
      { key: "consumer3", label: "Ular / Elang", role: "Konsumen Puncak", summary: "Memangsa tikus atau katak agar keseimbangan rantai makanan sawah tetap terjaga." },
      { key: "decomposer", label: "Air, Tanah & Pengurai", role: "Penjaga Kesuburan", summary: "Cacing, jamur, dan bakteri menguraikan sisa makhluk hidup menjadi pupuk alami bagi padi." },
    ],
  },
  "water_cycle.glb": {
    title: "Siklus Air (Hidrologi) 3D",
    topic: "Bumi & Antariksa",
    mapel: "IPAS",
    kelasList: [4, 5, 6],
    description:
      "Model 3D proses perputaran air di Bumi mulai dari penguapan air laut oleh panas Matahari, pembentukan awan, turunnya hujan, hingga air kembali mengalir ke sungai dan laut.",
    funFact:
      "Air yang kita minum hari ini sebenarnya adalah air yang sama yang sudah berputar di Bumi selama jutaan tahun!",
    parts: [
      { key: "evaporation", label: "Evaporasi (Penguapan)", role: "Tahap ke-1", summary: "Panas Matahari menguapkan air dari laut, sungai, dan danau menjadi uap air yang naik ke langit." },
      { key: "condensation", label: "Kondensasi (Pengembunan)", role: "Tahap ke-2", summary: "Uap air di udara dingin berubah menjadi titik-titik air halus yang berkumpul membentuk awan." },
      { key: "precipitation", label: "Presipitasi (Hujan)", role: "Tahap ke-3", summary: "Saat titik air di awan semakin berat dan tidak tertahan, air jatuh kembali ke Bumi sebagai hujan." },
      { key: "infiltration", label: "Infiltrasi & Aliran Sungai", role: "Tahap ke-4", summary: "Sebagian air hujan meresap ke tanah menjadi air tanah, sisanya mengalir di sungai kembali ke laut." },
    ],
  },
  "Solar_cell_system_home_diagram.glb": {
    title: "Sistem Panel Surya Rumah Tangga",
    topic: "Energi, Listrik & Magnet",
    mapel: "IPAS",
    kelasList: [5, 6],
    description:
      "Diagram 3D penerapan panel surya di atap rumah mulai dari penyerapan sinar Matahari, pengubahan arus di inverter, penyimpanan di baterai, hingga menyalakan peralatan listrik rumah.",
    funFact:
      "Listrik dari atap rumah tenaga surya tidak menghasilkan asap polusi sehingga ramah lingkungan dan menghemat tagihan listrik.",
    parts: [
      { key: "solar_panel", label: "Panel Surya di Atap", role: "Penangkap Cahaya", summary: "Menyerap energi cahaya Matahari sepanjang siang dan mengubahnya menjadi arus listrik searah (DC)." },
      { key: "inverter", label: "Inverter", role: "Pengubah Arus", summary: "Mengubah listrik dari panel surya/baterai (DC) menjadi arus bolak-balik (AC) agar aman untuk lampu dan TV rumah." },
      { key: "battery", label: "Baterai Penyimpan", role: "Cadangan Malam", summary: "Menyimpan kelebihan energi listrik di siang hari agar tetap bisa dipakai saat malam atau mendung." },
      { key: "home_load", label: "Peralatan Listrik Rumah", role: "Pemanfaat Energi", summary: "Lampu, kipas angin, kulkas, dan televisi yang memanfaatkan listrik bersih dari tenaga surya." },
    ],
  },
  "Solar_off_Grid_power_system.glb": {
    title: "Pembangkit Listrik Surya Mandiri (Off-Grid)",
    topic: "Energi, Listrik & Magnet",
    mapel: "IPAS",
    kelasList: [5, 6],
    description:
      "Model 3D sistem pembangkit listrik tenaga surya mandiri (off-grid) yang bekerja tanpa terhubung ke jaringan listrik PLN—cocok untuk menjelaskan penyediaan listrik ramah lingkungan di daerah terpencil atau kepulauan.",
    funFact:
      "Banyak sekolah dan desa di pulau-pulau kecil Indonesia memanfaatkan PLTS mandiri agar lampu dan internet tetap menyala.",
    parts: [
      { key: "panel", label: "Rangkaian Panel Surya", role: "Sumber Energi", summary: "Mengumpulkan cahaya Matahari dan mengubahnya menjadi energi listrik bersih setiap hari." },
      { key: "controller", label: "Pengatur Pengisian (SCC)", role: "Pengaman Baterai", summary: "Mengatur arus listrik masuk ke baterai agar baterai tidak kelebihan muatan dan lebih awet." },
      { key: "battery", label: "Bank Baterai", role: "Penyimpan Energi", summary: "Menyimpan listrik cadangan sehingga peralatan tetap beroperasi pada malam hari." },
      { key: "inverter", label: "Inverter Mandiri", role: "Penyalur Arus AC", summary: "Mengubah daya baterai menjadi listrik standar yang siap menyalakan alat rumah tangga." },
    ],
  },
  "Wind_turbine_power_system.glb": {
    title: "Pembangkit Listrik Tenaga Angin (PLTB)",
    topic: "Energi, Listrik & Magnet",
    mapel: "IPAS",
    kelasList: [4, 5, 6],
    description:
      "Model 3D sistem turbin angin (kincir angin modern) yang memperlihatkan bagaimana energi gerak angin memutar bilah baling-baling untuk menggerakkan generator dan menghasilkan listrik.",
    funFact:
      "Di Indonesia terdapat Pembangkit Listrik Tenaga Bayu (PLTB) skala besar di Sidrap dan Jeneponto, Sulawesi Selatan!",
    parts: [
      { key: "blade", label: "Bilah Baling-Baling", role: "Penangkap Angin", summary: "Berbentuk aerodinamis agar mudah berputar kencang saat terkena hembusan angin." },
      { key: "rotor", label: "Rotor & Poros", role: "Pengubah Energi Gerak", summary: "Meneruskan putaran baling-baling ke dalam kotak mesin (nacelle) di puncak menara." },
      { key: "generator", label: "Generator Listrik", role: "Penghasil Listrik", summary: "Mengubah energi gerak putaran poros menjadi energi listrik menggunakan magnet dan kumparan kawat." },
      { key: "tower", label: "Menara & Kabel Penyalur", role: "Penopang & Distribusi", summary: "Menempatkan baling-baling di ketinggian tempat angin lebih kencang dan menyalurkan listrik ke bawah." },
    ],
  },
  "sistem_pernapasan_manusia.glb": {
    title: "Sistem Pernapasan Manusia",
    topic: "Tubuh Manusia",
    mapel: "IPAS",
    kelasList: [5, 6],
    description:
      "Model 3D bertekstur saluran pernapasan manusia mulai dari hidung, tenggorokan (trakea), bronkus, hingga paru-paru kiri dan kanan. Sangat jelas untuk menjelaskan alur udara masuk membawa oksigen dan keluar membawa karbon dioksida.",
    funFact:
      "Dalam sehari, manusia menarik dan mengembuskan napas rata-rata sekitar 20.000 kali tanpa harus kita sadari.",
    parts: [
      { key: "nose", label: "Rongga Hidung", role: "Pintu Masuk Udara", summary: "Menyaring debu dengan rambut halus serta menghangatkan dan melembapkan udara sebelum masuk ke paru-paru." },
      { key: "trachea", label: "Trakea (Batang Tenggorokan)", role: "Saluran Napas", summary: "Saluran pipa bercincin tulang rawan yang mengalirkan udara menuju cabang paru-paru." },
      { key: "bronchi", label: "Bronkus & Bronkiolus", role: "Percabangan Udara", summary: "Dua cabang dari trakea menuju paru-paru kanan dan kiri lalu bercabang makin kecil." },
      { key: "lung", label: "Paru-Paru", role: "Organ Utama", summary: "Tempat terjadinya pertukaran gas oksigen dan karbon dioksida di dalam kantung udara alveolus." },
      { key: "diaphragm", label: "Diafragma", role: "Otot Pernapasan", summary: "Otot berbentuk kubah di bawah paru-paru yang bergerak turun saat menarik napas dan naik saat mengembuskan napas." },
    ],
  },
  "peredaran_darah_manusia.glb": {
    title: "Sistem Peredaran Darah Manusia",
    topic: "Tubuh Manusia",
    mapel: "IPAS",
    kelasList: [5, 6],
    description:
      "Model 3D bertekstur sistem peredaran darah manusia yang menampilkan jantung serta jaringan pembuluh darah merah (arteri) dan biru (vena) ke seluruh tubuh. Ideal untuk menjelaskan peredaran darah besar dan kecil.",
    funFact:
      "Jika seluruh pembuluh darah manusia disambung lurus, panjangnya diperkirakan hampir 100.000 kilometer!",
    parts: [
      { key: "heart", label: "Jantung", role: "Pusat Pemompa", summary: "Memompa darah secara terus-menerus agar oksigen dan sari makanan sampai ke seluruh sel tubuh." },
      { key: "artery", label: "Pembuluh Nadi (Arteri)", role: "Darah Kaya Oksigen", summary: "Membawa darah kaya oksigen keluar dari jantung menuju seluruh bagian tubuh." },
      { key: "vein", label: "Pembuluh Balik (Vena)", role: "Darah Kembali ke Jantung", summary: "Membawa darah miskin oksigen dari seluruh tubuh kembali menuju jantung." },
      { key: "capillary", label: "Pembuluh Kapiler", role: "Pertukaran Zat", summary: "Pembuluh darah halus tempat pertukaran oksigen, sari makanan, dan zat sisa dengan jaringan tubuh." },
    ],
  },
  "Sistem_Pernapasan_Manusia.glb": {
    title: "Sistem Pernapasan Manusia (Polos)",
    topic: "Tubuh Manusia",
    mapel: "IPAS",
    kelasList: [5, 6],
    description:
      "Model 3D saluran pernapasan manusia secara utuh mulai dari hidung, tenggorokan (trakea), bronkus, hingga paru-paru kiri dan kanan. Cocok digunakan saat menjelaskan jalur udara masuk membawa oksigen dan keluar membawa karbon dioksida.",
    funFact:
      "Dalam sehari, manusia menarik dan mengembuskan napas rata-rata sekitar 20.000 kali tanpa harus kita sadari.",
    parts: [
      {
        key: "nose",
        label: "Rongga Hidung",
        role: "Pintu Masuk Udara",
        summary:
          "Tempat udara pertama kali masuk. Rambut halus dan lendir di dalamnya menyaring debu serta menghangatkan udara.",
      },
      {
        key: "trachea",
        label: "Trakea (Batang Tenggorokan)",
        role: "Saluran Napas",
        summary:
          "Pipa bercincin tulang rawan yang menyalurkan udara dari tenggorokan menuju cabang paru-paru.",
      },
      {
        key: "bronchi",
        label: "Bronkus & Bronkiolus",
        role: "Percabangan Udara",
        summary:
          "Dua cabang utama dari trakea menuju paru-paru kiri dan kanan, lalu bercabang makin halus ke seluruh paru-paru.",
      },
      {
        key: "lung",
        label: "Paru-Paru",
        role: "Organ Utama",
        summary:
          "Sepasang organ lunak yang menampung oksigen dan menukarnya dengan karbon dioksida di kantung udara alveolus.",
      },
      {
        key: "diaphragm",
        label: "Diafragma",
        role: "Otot Pernapasan",
        summary:
          "Otot berbentuk kubah di bawah paru-paru yang bergerak turun saat menarik napas dan naik saat mengembuskan napas.",
      },
    ],
  },
  "Lungs_anatomy_and_functions.glb": {
    title: "Anatomi & Fungsi Paru-Paru",
    topic: "Tubuh Manusia",
    mapel: "IPAS",
    kelasList: [5, 6],
    description:
      "Model 3D beranimasi paru-paru manusia yang memperlihatkan trakea, percabangan bronkus kiri dan kanan, serta gelambir paru-paru secara jelas. Membantu siswa memahami proses bernapas dada dan perut.",
    funFact:
      "Paru-paru kiri berukuran sedikit lebih kecil daripada paru-paru kanan karena memberi ruang bagi jantung.",
    parts: [
      {
        key: "trachea",
        label: "Trakea (Batang Tenggorokan)",
        role: "Saluran Napas",
        summary:
          "Saluran pipa utama bercincin tulang rawan tempat udara mengalir masuk dan keluar paru-paru.",
      },
      {
        key: "bronchi",
        label: "Bronkus Utama",
        role: "Cabang Napas",
        summary:
          "Cabang trakea yang mengarahkan aliran udara ke paru-paru kiri dan kanan.",
      },
      {
        key: "left_lung",
        label: "Paru-Paru Kiri",
        role: "2 Gelambir (Lobus)",
        summary:
          "Terdiri dari 2 gelambir dan berlekuk sedikit untuk tempat bersandarnya jantung.",
      },
      {
        key: "right_lung",
        label: "Paru-Paru Kanan",
        role: "3 Gelambir (Lobus)",
        summary:
          "Terdiri dari 3 gelambir sehingga ukurannya sedikit lebih besar daripada paru-paru kiri.",
      },
      {
        key: "alveoli",
        label: "Alveolus",
        role: "Pertukaran Gas",
        summary:
          "Jutaan kantung udara kecil di ujung bronkiolus tempat oksigen masuk ke pembuluh darah.",
      },
    ],
  },
  "Heart_anatomy_and_functions.glb": {
    title: "Anatomi & Fungsi Jantung",
    topic: "Tubuh Manusia",
    mapel: "IPAS",
    kelasList: [5, 6],
    description:
      "Model 3D jantung manusia untuk mengamati bentuk otot jantung, pembuluh darah besar, dan pembagian empat ruang jantung. Membantu siswa memahami cara jantung memompa darah bersih dan darah kotor.",
    funFact:
      "Jantung anak SD berukuran kurang lebih sebesar kepalan tangannya sendiri dan berdetak 70–100 kali setiap menit.",
    parts: [
      {
        key: "atrium",
        label: "Serambi Jantung (Atrium)",
        role: "Ruang Penerima",
        summary:
          "Dua ruang bagian atas (kanan dan kiri) yang menerima darah kembali dari seluruh tubuh dan paru-paru.",
      },
      {
        key: "ventricle",
        label: "Bilik Jantung (Ventrikel)",
        role: "Ruang Pemompa",
        summary:
          "Dua ruang bawah berdinding tebal yang memompa darah ke paru-paru (kanan) dan seluruh tubuh (kiri).",
      },
      {
        key: "aorta",
        label: "Aorta (Arteri Utama)",
        role: "Pembuluh Keluar",
        summary:
          "Pembuluh darah arteri terbesar yang menyalurkan darah kaya oksigen dari bilik kiri ke seluruh tubuh.",
      },
      {
        key: "vena_cava",
        label: "Vena Kava",
        role: "Pembuluh Balik",
        summary:
          "Pembuluh darah besar yang mengembalikan darah miskin oksigen dari seluruh tubuh ke serambi kanan.",
      },
    ],
  },
  "Human_Heart_Anatomy_Labeled.glb": {
    title: "Diagram Jantung Manusia Berlabel",
    topic: "Tubuh Manusia",
    mapel: "IPAS",
    kelasList: [5, 6],
    description:
      "Model 3D jantung manusia lengkap dengan panah aliran darah dan penanda bagiannya. Sangat membantu untuk menjelaskan arah peredaran darah kecil (jantung–paru-paru) dan peredaran darah besar (jantung–seluruh tubuh).",
    funFact:
      "Di dalam jantung terdapat katup-katup tipis yang memastikan darah selalu mengalir satu arah dan tidak berbalik.",
    parts: [
      {
        key: "heart_mesh",
        label: "Otot Jantung",
        role: "Organ Pemompa",
        summary:
          "Otot istimewa yang terus bekerja menguncup dan mengembang memompa darah tanpa kenal lelah seumur hidup.",
      },
      {
        key: "arrows",
        label: "Arah Aliran Darah",
        role: "Jalur Peredaran",
        summary:
          "Panah penunjuk arah masuk dan keluarnya darah melalui serambi, bilik, pembuluh nadi, dan pembuluh balik.",
      },
      {
        key: "atrium",
        label: "Serambi Kanan & Kiri",
        role: "Ruang Atas",
        summary:
          "Menerima darah masuk sebelum diteruskan ke ruang bilik di bawahnya.",
      },
      {
        key: "ventricle",
        label: "Bilik Kanan & Kiri",
        role: "Ruang Bawah",
        summary:
          "Memompa darah keluar menuju paru-paru dan ke seluruh organ tubuh.",
      },
    ],
  },
  "Cuerpo_Humano_Sistema_Circulatorio_Femenino.glb": {
    title: "Sistem Peredaran Darah Tubuh Manusia",
    topic: "Tubuh Manusia",
    mapel: "IPAS",
    kelasList: [5, 6],
    description:
      "Model 3D jaringan pembuluh darah arteri dan vena di seluruh tubuh manusia, dari kepala hingga ujung kaki. Membantu siswa melihat betapa rapatnya pembuluh darah mengantarkan oksigen dan sari makanan.",
    funFact:
      "Jika seluruh pembuluh darah manusia disambung menjadi satu garis lurus, panjangnya diperkirakan hampir 100.000 kilometer!",
    parts: [
      {
        key: "heart",
        label: "Jantung",
        role: "Pusat Pemompa",
        summary:
          "Organ utama di rongga dada kiri yang memompa darah agar beredar ke seluruh bagian tubuh.",
      },
      {
        key: "artery",
        label: "Pembuluh Nadi (Arteri)",
        role: "Darah Kaya Oksigen",
        summary:
          "Pembuluh berwarna merah yang membawa darah kaya oksigen keluar dari jantung menuju organ dan otot tubuh.",
      },
      {
        key: "vein",
        label: "Pembuluh Balik (Vena)",
        role: "Darah Kembali ke Jantung",
        summary:
          "Pembuluh berwarna biru yang membawa darah miskin oksigen dari seluruh tubuh kembali ke jantung.",
      },
      {
        key: "capillary",
        label: "Pembuluh Kapiler",
        role: "Pertukaran Zat",
        summary:
          "Pembuluh darah super halus di ujung jaringan tubuh tempat oksigen dan nutrisi diserap oleh sel.",
      },
    ],
  },
  "SISTEM_PENCERNAAN_MANUSIA.glb": {
    title: "Sistem Pencernaan Manusia",
    topic: "Tubuh Manusia",
    mapel: "IPAS",
    kelasList: [5, 6],
    description:
      "Model 3D organ pencernaan manusia secara berurutan mulai dari kerongkongan, lambung, hati, usus halus, hingga usus besar. Memudahkan siswa memahami proses pengolahan makanan menjadi energi.",
    funFact:
      "Usus halus orang dewasa panjangnya sekitar 6 meter, tetapi terlipat rapi di dalam rongga perut.",
    parts: [
      {
        key: "esophagus",
        label: "Kerongkongan",
        role: "Saluran Makanan",
        summary:
          "Tabung berotot yang mendorong makanan dari mulut ke lambung dengan gerakan meremas (peristaltik).",
      },
      {
        key: "stomach",
        label: "Lambung",
        role: "Pencernaan Kimiawi",
        summary:
          "Kantung berotot tempat makanan diaduk dan dipecah oleh asam lambung serta enzim menjadi bubur makanan.",
      },
      {
        key: "liver",
        label: "Hati",
        role: "Penghasil Empedu",
        summary:
          "Organ besar yang menghasilkan cairan empedu untuk membantu mencerna lemak serta menyaring racun.",
      },
      {
        key: "small_intestine",
        label: "Usus Halus",
        role: "Penyerap Sari Makanan",
        summary:
          "Saluran panjang berlipat tempat sebagian besar sari makanan diserap ke dalam aliran darah.",
      },
      {
        key: "large_intestine",
        label: "Usus Besar",
        role: "Penyerap Air",
        summary:
          "Bagian akhir pencernaan yang menyerap air dan garam mineral dari sisa makanan sebelum dibuang.",
      },
    ],
  },
  "Eye_anatomy_and_functions.glb": {
    title: "Anatomi & Fungsi Mata",
    topic: "Tubuh Manusia",
    mapel: "IPAS",
    kelasList: [4, 5, 6],
    description:
      "Model 3D beranimasi bola mata manusia untuk mengenali bagian luar dan dalam indra penglihatan beserta fungsinya dalam menangkap cahaya hingga membentuk bayangan benda.",
    funFact:
      "Pola warna pada bagian iris mata setiap manusia berbeda-beda dan sama uniknya dengan sidik jari.",
    parts: [
      {
        key: "cornea",
        label: "Kornea",
        role: "Pelindung Depan",
        summary:
          "Lapisan bening paling depan pada mata yang melindungi bagian dalam dan meneruskan cahaya masuk.",
      },
      {
        key: "iris",
        label: "Iris",
        role: "Pengatur Cahaya",
        summary:
          "Bagian berwarna pada mata yang mengatur besar kecilnya lubang pupil sesuai terang atau gelap.",
      },
      {
        key: "pupil",
        label: "Pupil",
        role: "Jalan Masuk Cahaya",
        summary:
          "Lubang hitam di tengah iris yang mengecil saat cahaya silau dan membesar di tempat redup.",
      },
      {
        key: "lens",
        label: "Lensa Mata",
        role: "Pemfokus Cahaya",
        summary:
          "Bagian bening cembung yang memfokuskan cahaya agar bayangan benda jatuh tepat di retina.",
      },
      {
        key: "retina",
        label: "Retina",
        role: "Layar Penangkap Bayangan",
        summary:
          "Lapisan peka cahaya di dinding belakang mata yang meneruskan sinyal gambar ke saraf penglihatan dan otak.",
      },
    ],
  },
  "Ear_cross-section.glb": {
    title: "Penampang Dalam Telinga",
    topic: "Tubuh Manusia",
    mapel: "IPAS",
    kelasList: [4, 5, 6],
    description:
      "Model 3D irisan melintang telinga yang menampilkan daun telinga, gendang telinga, tulang-tulang pendengaran, rumah siput (koklea), hingga saraf pendengaran. Klik langsung tiap bagian pada model 3D untuk membaca fungsinya.",
    funFact:
      "Tiga tulang pendengaran di telinga tengah adalah tulang paling kecil di seluruh tubuh manusia.",
    parts: [
      {
        key: "ear",
        label: "Daun & Liang Telinga",
        role: "Telinga Luar",
        summary:
          "Berfungsi menangkap gelombang bunyi dari udara di sekitar dan mengarahkannya masuk ke gendang telinga.",
      },
      {
        key: "tympanic_membrane",
        label: "Gendang Telinga",
        role: "Telinga Tengah",
        summary:
          "Selaput tipis lentur yang ikut bergetar setiap kali menerima gelombang bunyi dari liang telinga.",
      },
      {
        key: "ossicles",
        label: "Tulang Pendengaran (Osikula)",
        role: "Penguat Getaran",
        summary:
          "Tiga tulang kecil (martil, landasan, sanggurdi) yang meneruskan dan memperkuat getaran bunyi ke telinga dalam.",
      },
      {
        key: "labirynth",
        label: "Koklea & Labirin",
        role: "Telinga Dalam",
        summary:
          "Rumah siput berisi cairan yang mengubah getaran menjadi sinyal bunyi, serta saluran keseimbangan tubuh.",
      },
      {
        key: "vestibulocochlear_nerve",
        label: "Saraf Pendengaran",
        role: "Penghantar Sinyal",
        summary:
          "Menghantarkan sinyal bunyi dan informasi keseimbangan dari telinga dalam menuju otak.",
      },
    ],
  },
  "Human_Ear_Anatomy.glb": {
    title: "Anatomi Telinga Manusia",
    topic: "Tubuh Manusia",
    mapel: "IPAS",
    kelasList: [4, 5, 6],
    description:
      "Model 3D struktur lengkap telinga luar dan telinga dalam untuk memahami proses mendengar serta menjaga keseimbangan tubuh. Dapat dibandingkan langsung dengan model Penampang Dalam Telinga.",
    funFact:
      "Telinga tidak hanya untuk mendengar, tetapi juga membantu tubuh tetap seimbang saat berjalan, berlari, atau berputar.",
    parts: [
      {
        key: "ear_part",
        label: "Saluran & Bagian Dalam",
        role: "Penghantar Getaran",
        summary:
          "Meneruskan getaran bunyi dari telinga luar melewati telinga tengah menuju koklea.",
      },
      {
        key: "ear",
        label: "Daun Telinga",
        role: "Penangkap Bunyi",
        summary:
          "Bentuknya yang melengkung membantu mengumpulkan gelombang suara dari berbagai arah ke lubang telinga.",
      },
      {
        key: "tympanic_membrane",
        label: "Gendang Telinga",
        role: "Selaput Getar",
        summary:
          "Bergetar mengikuti kuat-lemahnya bunyi sebelum diteruskan ke tulang pendengaran.",
      },
      {
        key: "labirynth",
        label: "Koklea (Rumah Siput)",
        role: "Telinga Dalam",
        summary:
          "Mengubah getaran suara menjadi rangsang listrik yang dikenali otak sebagai suara.",
      },
    ],
  },
  "Ribcage_Anatomy_Labeled_Diagram_Names_of_Ribcage.glb": {
    title: "Tulang Rusuk & Rangka Dada",
    topic: "Tubuh Manusia",
    mapel: "IPAS",
    kelasList: [5, 6],
    description:
      "Model 3D sangkar tulang rusuk, tulang dada (sternum), dan ruas tulang belakang lengkap dengan penanda bagiannya. Memperlihatkan bagaimana rangka dada melindungi jantung dan paru-paru.",
    funFact:
      "Manusia umumnya memiliki 12 pasang tulang rusuk: 7 pasang sejati, 3 pasang palsu, dan 2 pasang melayang.",
    parts: [
      {
        key: "sternum",
        label: "Tulang Dada (Sternum)",
        role: "Penghubung Depan",
        summary:
          "Tulang pipih di tengah dada tempat ujung depan tulang rusuk sejati menempel untuk melindungi jantung.",
      },
      {
        key: "ribcage",
        label: "Tulang Rusuk",
        role: "Pelindung Rongga Dada",
        summary:
          "Lengkungan tulang berbentuk sangkar yang melindungi paru-paru dan jantung serta ikut mengembang saat bernapas.",
      },
      {
        key: "spine",
        label: "Ruas Tulang Belakang",
        role: "Penyangga Belakang",
        summary:
          "Bagian punggung tempat pangkal belakang setiap pasang tulang rusuk melekat dengan kuat.",
      },
      {
        key: "floating_rib",
        label: "Rusuk Melayang",
        role: "2 Pasang Bawah",
        summary:
          "Dua pasang tulang rusuk terbawah yang ujung depannya tidak menempel pada tulang dada.",
      },
    ],
  },
  "male_human_skeleton_-_zbrush_-_anatomy_study.glb": {
    title: "Rangka Tubuh Manusia Lengkap",
    topic: "Tubuh Manusia",
    mapel: "IPAS",
    kelasList: [5, 6],
    description:
      "Model 3D kerangka manusia utuh dari kepala hingga kaki untuk mengenali pembagian rangka kepala (tengkorak), rangka badan, dan rangka anggota gerak (tangan dan kaki).",
    funFact:
      "Saat lahir bayi memiliki sekitar 270 tulang, kemudian sebagian tulang menyatu sehingga orang dewasa memiliki 206 tulang.",
    parts: [
      {
        key: "skull",
        label: "Tengkorak (Rangka Kepala)",
        role: "Pelindung Otak",
        summary:
          "Tulang-tulang keras yang membentuk wajah dan melindungi organ lunak seperti otak, mata, dan telinga dalam.",
      },
      {
        key: "spine",
        label: "Tulang Belakang",
        role: "Penopang Utama",
        summary:
          "Susunan ruas tulang yang membuat tubuh dapat berdiri tegak, membungkuk, serta melindungi sumsum tulang belakang.",
      },
      {
        key: "rib",
        label: "Tulang Rusuk & Panggul",
        role: "Rangka Badan",
        summary:
          "Rangka dada melindungi jantung dan paru-paru, sedangkan tulang panggul melindungi organ perut bawah.",
      },
      {
        key: "limbs",
        label: "Anggota Gerak (Tangan & Kaki)",
        role: "Alat Gerak Pasif",
        summary:
          "Tulang lengan dan tungkai yang bekerja sama dengan otot dan sendi untuk menulis, berjalan, dan berlari.",
      },
    ],
  },

  // =========================================================================
  // 2. HEWAN & TUMBUHAN
  // =========================================================================
  "Parts_of_A_Flower_-_Ovary_Stages.glb": {
    title: "Bagian Bunga & Tahap Bakal Buah",
    topic: "Hewan & Tumbuhan",
    mapel: "IPAS",
    kelasList: [3, 4, 5],
    description:
      "Model 3D penampang bunga yang menunjukkan bagian bunga serta tahapan perkembangan bakal buah (ovarium) menjadi biji dan buah setelah terjadi penyerbukan. Klik langsung tiap bagian pada model 3D untuk penjelasannya.",
    funFact:
      "Buah yang sering kita makan seperti mangga atau apel sebenarnya berkembang dari bakal buah bunga yang membesar.",
    parts: [
      {
        key: "flower",
        label: "Mahkota & Kelopak Bunga",
        role: "Bagian Luar Bunga",
        summary:
          "Kelopak melindungi bunga saat kuncup, sedangkan mahkota berwarna cerah menarik perhatian serangga penyerbuk.",
      },
      {
        key: "ovary",
        label: "Bakal Buah (Ovarium)",
        role: "Tempat Pembuahan",
        summary:
          "Bagian dasar putik yang melindungi bakal biji dan nantinya berkembang membesar menjadi buah.",
      },
      {
        key: "tubes",
        label: "Tangkai Putik & Saluran Serbuk",
        role: "Jalur Penyerbukan",
        summary:
          "Saluran tempat serbuk sari tumbuh menuju bakal biji agar pembuahan dapat berlangsung.",
      },
      {
        key: "seed_1",
        label: "Bakal Biji (Tahap Awal)",
        role: "Calon Biji",
        summary:
          "Bakal biji sebelum dan saat baru dibuahi oleh serbuk sari di dalam bakal buah.",
      },
      {
        key: "seed_2",
        label: "Biji Matang",
        role: "Calon Tumbuhan Baru",
        summary:
          "Hasil pembuahan yang menyimpan cadangan makanan dan siap tumbuh menjadi tumbuhan baru.",
      },
      {
        key: "stages",
        label: "Tahapan Perkembangan",
        role: "Urutan Proses",
        summary:
          "Rangkaian perubahan bentuk dari bunga mekar, penyerbukan, hingga terbentuk buah dan biji.",
      },
    ],
  },
  "Process_Of_Seed_Germination.glb": {
    title: "Proses Perkecambahan Biji",
    topic: "Hewan & Tumbuhan",
    mapel: "IPAS",
    kelasList: [3, 4],
    description:
      "Model 3D tahapan pertumbuhan biji kacang dari biji utuh, pecahnya kulit biji, munculnya akar pertama, hingga tumbuhnya batang dan daun muda. Klik tiap tahap biji, akar, atau daun pada model 3D.",
    funFact:
      "Pada awal berkecambah, tunas belum bisa berfotosintesis sehingga makanannya diambil dari keping biji (kotiledon).",
    parts: [
      {
        key: "bean",
        label: "Biji & Keping Biji",
        role: "Cadangan Makanan",
        summary:
          "Bagian dalam biji (kotiledon) yang menyimpan makanan untuk pertumbuhan awal kecambah sebelum daun tumbuh.",
      },
      {
        key: "shell",
        label: "Kulit Biji",
        role: "Pelindung Biji",
        summary:
          "Lapisan luar yang melindungi calon tumbuhan di dalam biji lalu terkelupas saat biji menyerap air.",
      },
      {
        key: "root",
        label: "Akar Pertama (Radikula)",
        role: "Penyerap Air",
        summary:
          "Bagian pertama yang muncul dari biji, tumbuh ke bawah menembus tanah untuk menyerap air dan mineral.",
      },
      {
        key: "leaf",
        label: "Daun Muda",
        role: "Mulai Fotosintesis",
        summary:
          "Setelah muncul ke permukaan dan terkena cahaya matahari, daun hijau mulai membuat makanan sendiri.",
      },
    ],
  },
  "life_cycle_of_a_butterfly.glb": {
    title: "Daur Hidup Kupu-Kupu (Metamorfosis)",
    topic: "Hewan & Tumbuhan",
    mapel: "IPAS",
    kelasList: [3, 4],
    description:
      "Model 3D metamorfosis sempurna kupu-kupu yang memperlihatkan perubahan bentuk dari telur, ulat (larva), kepompong (pupa), hingga menjadi kupu-kupu dewasa bersayap indah.",
    funFact:
      "Kupu-kupu dewasa merasakan manisnya nektar bunga dengan sensor perasa yang berada di kakinya!",
    parts: [
      {
        key: "egg",
        label: "Telur",
        role: "Tahap ke-1",
        summary:
          "Telur kecil yang diletakkan induk kupu-kupu di bawah permukaan daun sebagai tempat makan ulat saat menetas.",
      },
      {
        key: "larva",
        label: "Ulat (Larva)",
        role: "Tahap ke-2",
        summary:
          "Aktif memakan daun dan berganti kulit beberapa kali untuk tumbuh besar sebelum berubah menjadi kepompong.",
      },
      {
        key: "pupa",
        label: "Kepompong (Pupa)",
        role: "Tahap ke-3",
        summary:
          "Tahap istirahat terbungkus selubung pelindung; di dalamnya tubuh ulat berubah total menjadi kupu-kupu.",
      },
      {
        key: "butterfly",
        label: "Kupu-Kupu Dewasa (Imago)",
        role: "Tahap ke-4",
        summary:
          "Keluar dari kepompong dengan sayap indah, menghisap nektar, dan membantu penyerbukan bunga.",
      },
    ],
  },
  "life_cycle_of_a_frog.glb": {
    title: "Daur Hidup Katak (Metamorfosis)",
    topic: "Hewan & Tumbuhan",
    mapel: "IPAS",
    kelasList: [3, 4],
    description:
      "Model 3D beranimasi metamorfosis katak dari kelompok telur di air, berudu (kecebong), berudu berkaki, katak berekor, hingga katak dewasa yang dapat hidup di air dan darat.",
    funFact:
      "Saat masih menjadi berudu, katak bernapas menggunakan insang; setelah dewasa, katak bernapas dengan paru-paru dan kulit.",
    parts: [
      {
        key: "egg",
        label: "Telur Katak",
        role: "Tahap ke-1 (Air)",
        summary:
          "Diletakkan berkelompok di air yang tenang dan dilapisi selaput lendir seperti agar-agar.",
      },
      {
        key: "tadpole",
        label: "Berudu / Kecebong",
        role: "Tahap ke-2",
        summary:
          "Hidup sepenuhnya di air, bergerak dengan ekor panjang, dan bernapas menggunakan insang seperti ikan.",
      },
      {
        key: "froglet",
        label: "Katak Muda Berekor",
        role: "Tahap ke-3",
        summary:
          "Mulai tumbuh kaki belakang dan depan sementara ekornya perlahan memendek dan paru-paru berkembang.",
      },
      {
        key: "frog",
        label: "Katak Dewasa",
        role: "Tahap ke-4 (Amfibi)",
        summary:
          "Sudah tidak berekor, mahir melompat di darat maupun berenang di air, dan bernapas dengan paru-paru serta kulit.",
      },
    ],
  },
  "Animals_Pack_-_Fish.glb": {
    title: "Ragam Jenis Ikan 3D",
    topic: "Hewan & Tumbuhan",
    mapel: "IPAS",
    kelasList: [3, 4, 5],
    description:
      "Koleksi model 3D berbagai jenis ikan air tawar dan laut seperti salmon, tuna, ikan layar, koi, buntal, hingga piranha. Klik langsung setiap ikan di layar 3D untuk mengenal namanya dan habitatnya.",
    funFact:
      "Ikan bernapas di dalam air menggunakan insang yang menyaring oksigen terlarut dari air.",
    parts: [
      { key: "sailfish", label: "Ikan Layar", role: "Ikan Laut Cepat", summary: "Memiliki sirip punggung lebar seperti layar dan moncong runcing untuk berenang sangat cepat di laut." },
      { key: "salmon", label: "Ikan Salmon", role: "Ikan Perenang", summary: "Terkenal mampu bermigrasi jauh dari laut kembali ke sungai air tawar untuk bertelur." },
      { key: "tuna", label: "Ikan Tuna", role: "Ikan Laut Dalam", summary: "Ikan perenang kuat bertubuh ramping yang hidup berkelompok di samudra luas." },
      { key: "barracuda", label: "Ikan Barakuda", role: "Predator Laut", summary: "Ikan bertubuh panjang dan cepat dengan deretan gigi tajam di perairan tropis." },
      { key: "regalbluetang", label: "Ikan Dori (Blue Tang)", role: "Ikan Karang", summary: "Ikan hias laut berwarna biru cerah dengan ekor kuning yang hidup di sekitar terumbu karang." },
      { key: "koifish", label: "Ikan Koi", role: "Ikan Air Tawar", summary: "Ikan hias kolam populer dengan corak warna oranye, putih, dan hitam yang indah." },
      { key: "pufferfish", label: "Ikan Buntal", role: "Pertahanan Unik", summary: "Dapat menggembungkan tubuhnya seperti bola saat merasa terancam oleh pemangsa." },
      { key: "piranhafish", label: "Ikan Piranha", role: "Ikan Sungai", summary: "Ikan air tawar asal Sungai Amazon yang hidup berkelompok dan memiliki gigi segitiga tajam." },
      { key: "flounderfish", label: "Ikan Sebelah (Flounder)", role: "Ikan Dasar Laut", summary: "Bertubuh pipih dan pandai berkamuflase menyamai warna pasir di dasar laut." },
      { key: "redseabream", label: "Ikan Kakap Merah", role: "Ikan Laut", summary: "Ikan laut berwarna kemerahan yang banyak ditemukan di perairan hangat dan pesisir." },
    ],
  },
  "Animals_Pack_-_Insect.glb": {
    title: "Ragam Serangga & Hewan Kecil 3D",
    topic: "Hewan & Tumbuhan",
    mapel: "IPAS",
    kelasList: [3, 4, 5],
    description:
      "Koleksi model 3D berbagai serangga dan hewan tidak bertulang belakang (invertebrata) seperti semut, lebah, kepik, belalang, laba-laba, hingga siput. Klik tiap hewan untuk membaca ciri dan perannya di ekosistem.",
    funFact:
      "Serangga sejati memiliki 3 pasang kaki (6 kaki), sedangkan laba-laba dan kalajengking memiliki 4 pasang kaki (8 kaki)!",
    parts: [
      { key: "ant", label: "Semut", role: "Serangga Sosial (6 Kaki)", summary: "Hidup bergotong-royong dalam koloni besar dan berkomunikasi dengan antena serta zat bau." },
      { key: "ladybug", label: "Kumbang Kepik", role: "Sahabat Petani", summary: "Kumbang kecil bertotol yang membantu memakan kutu daun perusak tanaman." },
      { key: "bee", label: "Lebah", role: "Penyerbuk Utama", summary: "Menghasilkan madu sekaligus sangat berjasa membantu penyerbukan bunga di alam." },
      { key: "grasshopper", label: "Belalang", role: "Serangga Pelompat", summary: "Memiliki kaki belakang panjang dan kuat untuk melompat jauh di padang rumput." },
      { key: "snail", label: "Siput", role: "Moluska Bercangkang", summary: "Hewan bertubuh lunak yang membawa cangkang keras di punggungnya sebagai rumah pelindung." },
      { key: "spider", label: "Laba-Laba", role: "Araknida (8 Kaki)", summary: "Bukan serangga karena berkaki 8; membuat jaring sutra untuk menangkap serangga kecil." },
      { key: "mantis", label: "Belalang Sembah", role: "Predator Penyamaran", summary: "Pandai berkamuflase seperti daun dan memakai kaki depan bergerigi untuk menangkap mangsa." },
      { key: "beetle", label: "Kumbang", role: "Sayap Keras", summary: "Serangga dengan pasangan sayap depan keras untuk melindungi tubuh dan sayap terbang di bawahnya." },
      { key: "stick_insect", label: "Serangga Ranting", role: "Ahli Kamuflase", summary: "Tubuhnya menyerupai ranting kayu kering agar aman dari penglihatan pemangsa." },
      { key: "scorpion", label: "Kalajengking", role: "Araknida (8 Kaki)", summary: "Memiliki capit besar di depan dan sengat di ujung ekor yang biasa aktif pada malam hari." },
    ],
  },

  // =========================================================================
  // 3. BUMI & ANTARIKSA
  // =========================================================================
  "solar_system_animation.glb": {
    title: "Tata Surya 3D Beranimasi",
    topic: "Bumi & Antariksa",
    mapel: "IPAS",
    kelasList: [5, 6],
    description:
      "Model 3D Tata Surya lengkap dengan animasi orbit planet mengelilingi Matahari. Klik langsung Matahari, Merkurius, Venus, Bumi, Bulan, Mars, Jupiter, Saturnus, Uranus, Neptunus, atau Pluto pada model 3D maupun tombol bagian di bawah.",
    funFact:
      "Semua planet berputar mengelilingi Matahari (revolusi) sekaligus berputar pada porosnya sendiri (rotasi).",
    parts: [
      { key: "sun", label: "Matahari", role: "Pusat Tata Surya", summary: "Bintang raksasa di tengah Tata Surya yang memancarkan cahaya dan panas. Gravitasinya menjaga planet tetap di orbitnya.", funFact: "Cahaya Matahari sampai ke Bumi dalam waktu sekitar 8 menit 20 detik." },
      { key: "mercury", label: "Merkurius", role: "Planet ke-1", summary: "Planet terkecil dan terdekat dari Matahari dengan permukaan berbatu penuh kawah.", funFact: "Satu tahun di Merkurius hanya 88 hari Bumi." },
      { key: "venus", label: "Venus", role: "Planet ke-2", summary: "Planet terpanas di Tata Surya karena atmosfer tebal memerangkap panas Matahari.", funFact: "Venus berputar berlawanan arah dengan Bumi sehingga Matahari terbit di barat." },
      { key: "earth", label: "Bumi", role: "Planet ke-3", summary: "Satu-satunya planet yang diketahui memiliki kehidupan, air cair, dan atmosfer beroksigen.", funFact: "Sekitar 71% permukaan Bumi ditutupi air laut." },
      { key: "moon", label: "Bulan", role: "Satelit Alami Bumi", summary: "Mengelilingi Bumi setiap sekitar 29,5 hari dan bersinar karena memantulkan cahaya Matahari.", funFact: "Gravitasi Bulan memengaruhi pasang surut air laut." },
      { key: "mars", label: "Mars", role: "Planet ke-4", summary: "Dijuluki Planet Merah karena tanahnya kaya besi oksida (karat). Memiliki 2 satelit kecil.", funFact: "Gunung tertinggi di Tata Surya (Olympus Mons) berada di Mars." },
      { key: "jupiter", label: "Jupiter", role: "Planet ke-5", summary: "Planet gas terbesar di Tata Surya yang terkenal dengan badai Bintik Merah Besar.", funFact: "Satu hari di Jupiter hanya berlangsung sekitar 10 jam!" },
      { key: "saturn", label: "Saturnus", role: "Planet ke-6", summary: "Planet gas raksasa yang sangat terkenal karena cincin es dan batuannya yang lebar.", funFact: "Massa jenis Saturnus lebih kecil dari air." },
      { key: "saturn_ring", label: "Cincin Saturnus", role: "Es & Batuan", summary: "Miliaran kepingan es, debu, dan batuan yang berputar mengelilingi Saturnus membentuk lingkaran lebar." },
      { key: "uranus", label: "Uranus", role: "Planet ke-7", summary: "Planet raksasa es berwarna biru kehijauan dengan sumbu rotasi yang miring hampir rebah." },
      { key: "neptune", label: "Neptunus", role: "Planet ke-8", summary: "Planet terjauh berwarna biru tua dengan angin badai terkencang di Tata Surya." },
      { key: "pluto", label: "Pluto", role: "Planet Kerdil", summary: "Benda langit ber-es di luar Neptunus yang sejak 2006 digolongkan sebagai planet kerdil (dwarf planet)." },
    ],
  },
  "fad1f8a62d3848d0be664339e6f3b1a2.glb": {
    title: "Tata Surya & Jalur Orbit (Versi 2)",
    topic: "Bumi & Antariksa",
    mapel: "IPAS",
    kelasList: [5, 6],
    description:
      "Model 3D alternatif Tata Surya beranimasi yang menonjolkan cincin lintasan orbit setiap planet di sekitar Matahari. Cocok untuk menjelaskan perbedaan planet dalam (berbatu) dan planet luar (gas raksasa).",
    funFact:
      "Semakin jauh posisi sebuah planet dari Matahari, semakin panjang lintasan orbit dan semakin lama waktu satu tahunnya.",
    parts: [
      { key: "sun", label: "Matahari", role: "Pusat Gravitasi", summary: "Bintang bercahaya di pusat Tata Surya yang menjadi titik edar seluruh planet." },
      { key: "inner_planets", label: "Planet Dalam (Berbatu)", role: "Merkurius–Mars", summary: "Empat planet terdekat Matahari yang tersusun dari batuan padat: Merkurius, Venus, Bumi, dan Mars." },
      { key: "outer_planets", label: "Planet Luar (Raksasa Gas)", role: "Jupiter–Neptunus", summary: "Empat planet besar yang tersusun terutama dari gas dan es: Jupiter, Saturnus, Uranus, dan Neptunus." },
      { key: "orbit", label: "Jalur Orbit Elips", role: "Lintasan Planet", summary: "Lintasan imajiner berbentuk lonjong yang dilalui planet saat berevolusi mengelilingi Matahari." },
    ],
  },
  "Gerhana_Bulan.glb": {
    title: "Gerhana Bulan (Model Ringan)",
    topic: "Bumi & Antariksa",
    mapel: "IPAS",
    kelasList: [5, 6],
    description:
      "Model 3D ringkas posisi lurus Matahari, Bumi, dan Bulan saat terjadi gerhana bulan. Ringan dan cepat dimuat di laptop maupun ponsel siswa untuk demonstrasi cepat.",
    funFact:
      "Gerhana bulan hanya dapat terjadi pada saat fase bulan purnama ketika Bumi berada tepat di antara Matahari dan Bulan.",
    parts: [
      { key: "sun", label: "Matahari", role: "Sumber Cahaya", summary: "Memancarkan cahaya lurus ke arah Bumi sehingga di belakang Bumi terbentuk kerucut bayangan." },
      { key: "earth", label: "Bumi", role: "Penghalang Cahaya", summary: "Berada di tengah-tengah antara Matahari dan Bulan sehingga bayangannya menutupi permukaan Bulan." },
      { key: "moon", label: "Bulan", role: "Masuk Bayangan Bumi", summary: "Tampak gelap atau kemerahan saat melintasi bayangan inti (umbra) Bumi." },
    ],
  },
  "gerhana_bulan.glb": {
    title: "Gerhana Bulan",
    topic: "Bumi & Antariksa",
    mapel: "IPAS",
    kelasList: [5, 6],
    description:
      "Model 3D bertekstur detail peristiwa gerhana bulan yang menunjukkan Matahari, Bumi, Bulan, dan wilayah bayangan. Cocok untuk menjelaskan perbedaan bayangan umbra (gelap inti) dan penumbra (bayangan samar).",
    funFact:
      "Saat gerhana bulan total, Bulan sering tampak berwarna merah kecokelatan (blood moon) karena cahaya merah dibiaskan atmosfer Bumi.",
    parts: [
      { key: "sun", label: "Matahari", role: "Sumber Cahaya", summary: "Sinar Matahari mengenai Bumi dan membentuk dua daerah bayangan di belakangnya: umbra dan penumbra." },
      { key: "earth", label: "Bumi", role: "Di Antara Keduanya", summary: "Menghalangi cahaya Matahari langsung yang seharusnya memantul di permukaan Bulan." },
      { key: "umbra", label: "Umbra (Bayangan Inti)", role: "Gerhana Total", summary: "Daerah bayangan paling gelap; jika seluruh Bulan berada di sini, terjadilah gerhana bulan total." },
      { key: "penumbra", label: "Penumbra (Bayangan Samar)", role: "Gerhana Penumbra", summary: "Daerah bayangan bagian luar yang membuat cahaya Bulan hanya tampak sedikit meredup." },
    ],
  },
  "Struktur_Lapisan_Bumi.glb": {
    title: "Struktur Lapisan Bumi",
    topic: "Bumi & Antariksa",
    mapel: "IPAS",
    kelasList: [5, 6],
    description:
      "Model 3D penampang dalam Bumi seperti buah yang dibelah, memperlihatkan lapisan kerak bumi tempat kita tinggal, mantel bumi yang panas, inti luar cair, serta inti dalam yang sangat panas.",
    funFact:
      "Suhu di pusat inti dalam Bumi diperkirakan mencapai sekitar 5.000°C—hampir sepanas permukaan Matahari!",
    parts: [
      { key: "crust", label: "Kerak Bumi", role: "Lapisan Terluar", summary: "Lapisan batuan tipis dan keras tempat manusia, hewan, tumbuhan, gunung, serta samudra berada." },
      { key: "mantle", label: "Mantel Bumi", role: "Lapisan Tengah", summary: "Lapisan batuan sangat tebal dan panas yang berada di bawah kerak bumi; pergerakannya memicu gempa dan gunung api." },
      { key: "outer_core", label: "Inti Luar", role: "Logam Cair", summary: "Lapisan besi dan nikel cair panas yang berputar menghasilkan medan magnet pelindung Bumi." },
      { key: "core", label: "Inti Dalam", role: "Pusat Padat", summary: "Bola besi-nikel padat terpanas di pusat Bumi akibat tekanan luar biasa dari seluruh lapisan di atasnya." },
    ],
  },
  "Stratovolcano_Model.glb": {
    title: "Penampang Gunung Berapi (Stratovulkan)",
    topic: "Bumi & Antariksa",
    mapel: "IPAS",
    kelasList: [4, 5, 6],
    description:
      "Model 3D potongan gunung berapi kerucut (stratovulkan) yang memperlihatkan lapisan batuan bawah tanah, dataran lereng, dan aliran lava panas. Klik bagian gunung untuk melihat penjelasannya.",
    funFact:
      "Indonesia berada di jalur Cincin Api Pasifik sehingga memiliki lebih dari 120 gunung api aktif, sebagian besar berbentuk stratovulkan.",
    parts: [
      { key: "g1lava", label: "Aliran Lava & Kawah", role: "Batuan Cair Panas", summary: "Magma panas yang keluar ke permukaan lewat kawah gunung lalu mengalir menuruni lereng sebagai lava." },
      { key: "g1dataran", label: "Lereng & Dataran Gunung", role: "Lapisan Luar", summary: "Terbentuk dari tumpukan lava dingin dan abu vulkanik selama ribuan tahun yang membuat tanah sekitarnya subur." },
      { key: "g1bawah", label: "Lapisan Bawah & Dapur Magma", role: "Sumber Tekanan", summary: "Bagian dalam gunung tempat batuan cair panas (magma) terkumpul sebelum terdorong naik saat erupsi." },
    ],
  },
  "erupsi_gunung_berapi.glb": {
    title: "Erupsi Gunung Berapi",
    topic: "Bumi & Antariksa",
    mapel: "IPAS",
    kelasList: [4, 5, 6],
    description:
      "Model 3D adegan gunung berapi yang sedang meletus dengan semburan abu dan aliran lava. Membantu menjelaskan dampak letusan gunung api serta pentingnya kewaspadaan bencana bagi siswa di Indonesia.",
    funFact:
      "Meski berbahaya saat meletus, abu vulkanik yang sudah lama mendingin justru membuat tanah pertanian di lereng gunung sangat subur.",
    parts: [
      { key: "magma", label: "Magma & Kawah Puncak", role: "Sumber Letusan", summary: "Tekanan gas dari dalam perut bumi mendorong magma keluar melalui lubang kawah di puncak gunung." },
      { key: "lava", label: "Aliran Lava", role: "Cairan Panas", summary: "Batuan cair berpijar yang mengalir menuruni lereng lalu mengeras menjadi batu beku saat mendingin." },
      { key: "ash", label: "Awan Abu Vulkanik", role: "Material Udara", summary: "Semburan debu dan pecahan batuan halus ke udara yang dapat terbawa angin hingga jarak jauh." },
    ],
  },

  // =========================================================================
  // 4. ENERGI, LISTRIK & MAGNET
  // =========================================================================
  "electric_circuit.glb": {
    title: "Rangkaian Listrik Sederhana",
    topic: "Energi, Listrik & Magnet",
    mapel: "IPAS",
    kelasList: [5, 6],
    description:
      "Model 3D rangkaian listrik tertutup sederhana yang memperlihatkan baterai sebagai sumber listrik, kabel penghantar, sakelar, dan lampu yang menyala. Ideal untuk mengenalkan energi listrik dan perubahan bentuk energi.",
    funFact:
      "Arus listrik hanya dapat mengalir dan menyalakan lampu apabila rangkaian tertutup rapat tanpa ada kabel yang terputus.",
    parts: [
      { key: "battery", label: "Baterai", role: "Sumber Energi", summary: "Mengubah energi kimia menjadi energi listrik untuk mendorong arus mengalir ke seluruh rangkaian." },
      { key: "wire", label: "Kabel Penghantar", role: "Jalur Arus (Konduktor)", summary: "Biasanya berbahan tembaga di dalam lapisan plastik isolator agar aman dan mengalirkan listrik lancar." },
      { key: "switch", label: "Sakelar", role: "Pemutus & Penyambung", summary: "Menghubungkan rangkaian (lampu menyala) atau memutusnya (lampu padam) dengan aman." },
      { key: "bulb", label: "Lampu", role: "Pengubah Energi", summary: "Mengubah energi listrik yang melewatinya menjadi energi cahaya dan sedikit energi panas." },
    ],
  },
  "Solar_panel_diagram.glb": {
    title: "Diagram Cara Kerja Panel Surya",
    topic: "Energi, Listrik & Magnet",
    mapel: "IPAS",
    kelasList: [4, 5, 6],
    description:
      "Model 3D beranimasi penampang panel surya untuk menjelaskan bagaimana energi cahaya Matahari diubah menjadi energi listrik yang bersih dan ramah lingkungan.",
    funFact:
      "Cahaya matahari disebut energi terbarukan karena tersedia melimpah setiap hari dan tidak menimbulkan polusi asap.",
    parts: [
      { key: "glass", label: "Kaca Pelindung", role: "Lapisan Atas", summary: "Lapisan kaca bening kuat yang melindungi sel surya dari hujan, debu, dan benturan sambil meneruskan cahaya." },
      { key: "solar_cell", label: "Sel Surya (Silikon)", role: "Pengubah Cahaya", summary: "Menyerap energi cahaya matahari dan mengubahnya langsung menjadi arus listrik." },
      { key: "frame", label: "Rangka & Pelindung Bawah", role: "Penyangga Panel", summary: "Menjaga panel tetap kokoh dipasang di atap rumah, lampu jalan, atau pembangkit listrik." },
      { key: "cable", label: "Kabel Keluaran", role: "Penyalur Listrik", summary: "Mengalirkan listrik yang dihasilkan menuju baterai penyimpanan (aki) atau peralatan listrik." },
    ],
  },
  "Magnetic_fields.glb": {
    title: "Garis Medan Magnet",
    topic: "Energi, Listrik & Magnet",
    mapel: "IPAS",
    kelasList: [4, 5, 6],
    description:
      "Model 3D magnet batang lengkap dengan lengkungan garis medan magnet di sekelilingnya. Membantu siswa membayangkan gaya tarik magnet yang tidak terlihat mata antara kutub utara dan kutub selatan.",
    funFact:
      "Dua kutub magnet yang sama (U–U atau S–S) akan tolak-menolak, sedangkan kutub yang berbeda (U–S) saling tarik-menarik.",
    parts: [
      { key: "magnet", label: "Batang Magnet", role: "Kutub Utara & Selatan", summary: "Gaya tarik magnet paling kuat berada di kedua ujung kutubnya, yaitu kutub utara (N) dan kutub selatan (S)." },
      { key: "field", label: "Garis Medan Magnet", role: "Wilayah Gaya Magnet", summary: "Garis lengkung yang keluar dari kutub utara menuju kutub selatan tempat benda logam seperti besi dapat tertarik." },
    ],
  },
  "feld-hufeisenmagnet.glb": {
    title: "Magnet Tapal Kuda & Medan Magnet",
    topic: "Energi, Listrik & Magnet",
    mapel: "IPAS",
    kelasList: [4, 5, 6],
    description:
      "Model 3D magnet berbentuk huruf U (tapal kuda) beserta visualisasi arah garis gaya magnet di antara kedua kutubnya. Karena kedua ujungnya berdekatan, daya tarik di celah magnet ini menjadi lebih kuat.",
    funFact:
      "Magnet tapal kuda sering dipakai di percobaan sekolah karena lebih kuat mengangkat paku atau klip kertas dibanding magnet batang biasa.",
    parts: [
      { key: "north_pole", label: "Kutub Utara (N)", role: "Arah Keluar Medan", summary: "Ujung magnet tempat garis-garis medan magnet dimulai dan memancar keluar." },
      { key: "south_pole", label: "Kutub Selatan (S)", role: "Arah Masuk Medan", summary: "Ujung magnet tempat garis-garis medan magnet kembali masuk." },
      { key: "field", label: "Medan Magnet di Celah U", role: "Area Terkuat", summary: "Garis gaya magnet tampak lebih rapat di antara kedua ujung yang saling berhadapan." },
    ],
  },
  "Compas.glb": {
    title: "Kompas (Penunjuk Arah Mata Angin)",
    topic: "Energi, Listrik & Magnet",
    mapel: "IPAS",
    kelasList: [3, 4, 5, 6],
    description:
      "Model 3D kompas klasik lengkap dengan jarum penunjuk, angka derajat, dan kaca pelindung. Cocok untuk menjelaskan pemanfaatan magnet dalam kehidupan sehari-hari sebagai penunjuk arah utara, selatan, timur, dan barat.",
    funFact:
      "Jarum kompas selalu mengarah ke utara–selatan karena tertarik oleh medan magnet raksasa milik Bumi!",
    parts: [
      { key: "needle", label: "Jarum Magnet", role: "Penunjuk Utara–Selatan", summary: "Magnet ringan yang bebas berputar dan selalu menyejajarkan diri dengan kutub magnet Bumi." },
      { key: "diff", label: "Piringan Mata Angin", role: "U, T, S, B", summary: "Menampilkan petunjuk arah mata angin (Utara, Timur, Selatan, Barat) serta sudut derajat." },
      { key: "glass", label: "Kaca Pelindung", role: "Penutup Atas", summary: "Melindungi jarum kompas dari angin dan sentuhan agar penunjukannya tetap stabil dan akurat." },
      { key: "gold", label: "Rumah Kompas", role: "Casing Pelindung", summary: "Badan luar kompas tempat seluruh komponen penunjuk arah tersimpan rapi." },
    ],
  },
  "angklung.glb": {
    title: "Angklung (Alat Musik Bambu Jawa Barat)",
    topic: "Alat Musik Nusantara",
    mapel: "Seni Budaya",
    kelasList: [1, 2, 3, 4, 5, 6],
    description:
      "Model 3D alat musik tradisional angklung khas Jawa Barat yang terbuat dari tabung bambu dan dimainkan dengan cara digoyangkan.",
    funFact:
      "Angklung diakui UNESCO sebagai Warisan Budaya Takbenda Kemanusiaan sejak tahun 2010.",
    parts: [
      { key: "tabung", label: "Tabung Bambu", role: "Penghasil Nada", summary: "Tabung berlubang dengan panjang berbeda yang bergetar menghasilkan bunyi khas saat digoyangkan." },
      { key: "rangka", label: "Rangka (Ancak)", role: "Penyangga Tabung", summary: "Bingkai bambu pengikat agar tabung tetap tegak dan mudah digenggam tangan." },
      { key: "dasar", label: "Tabung Dasar", role: "Pengunci Getaran", summary: "Bagian bawah tempat ujung tabung bambu berayun dan membentur untuk menghasilkan bunyi." },
    ],
  },
  "anklung_java.glb": {
    title: "Set Angklung Tradisional Jawa",
    topic: "Alat Musik Nusantara",
    mapel: "Seni Budaya",
    kelasList: [3, 4, 5, 6],
    description:
      "Model 3D susunan angklung bernada lengkap untuk mengenali perbedaan panjang tabung bambu terhadap tinggi-rendah nada.",
    funFact:
      "Semakin pendek tabung bambu pada angklung, semakin tinggi nada yang dihasilkan saat digoyangkan.",
    parts: [
      { key: "besar", label: "Angklung Besar", role: "Nada Rendah", summary: "Memiliki tabung bambu panjang dan lebar yang menghasilkan suara rendah dan berat." },
      { key: "kecil", label: "Angklung Kecil", role: "Nada Tinggi", summary: "Memiliki tabung bambu pendek dan ramping yang menghasilkan suara nyaring dan tinggi." },
      { key: "stand", label: "Penyangga Set", role: "Rangka Pajang", summary: "Menata deretan angklung berurutan dari nada rendah ke tinggi agar mudah dimainkan." },
    ],
  },
  "gamelan_jawa.glb": {
    title: "Gamelan Jawa (Ensemble Tradisional)",
    topic: "Alat Musik Nusantara",
    mapel: "Seni Budaya",
    kelasList: [3, 4, 5, 6],
    description:
      "Model 3D seperangkat gamelan Jawa lengkap untuk mengenali alat musik pukul berbahan logam dan kayu seperti saron, bonang, dan gong.",
    funFact:
      "Permainan gamelan mengajarkan kebersamaan karena setiap pemain saling menyelaraskan irama.",
    parts: [
      { key: "gong", label: "Gong", role: "Penutup Irama", summary: "Instrumen logam besar gantung yang berbunyi paling dalam sebagai penanda akhir kalimat lagu." },
      { key: "saron", label: "Saron & Bilah", role: "Melodi Pokok", summary: "Deretan bilah logam di atas rancakan kayu yang dipukul untuk memainkan melodi utama." },
      { key: "bonang", label: "Bonang / Kenong", role: "Pengiring Ritme", summary: "Deretan periuk logam kecil yang memperkaya harmoni dan memberi aba-aba tempo." },
    ],
  },
  "sasando.glb": {
    title: "Sasando (Alat Musik Petik NTT)",
    topic: "Alat Musik Nusantara",
    mapel: "Seni Budaya",
    kelasList: [4, 5, 6],
    description:
      "Model 3D alat musik petik tradisional asal Pulau Rote, Nusa Tenggara Timur, dengan wadah resonansi unik dari anyaman daun lontar.",
    funFact:
      "Kata sasando berasal dari bahasa Rote 'sasandu' yang berarti alat yang bergetar atau berbunyi.",
    parts: [
      { key: "lontar", label: "Haik (Daun Lontar)", role: "Resonator Alami", summary: "Wadah setengah lingkaran dari anyaman daun lontar yang memperkeras gema suara petikan senar." },
      { key: "bambu", label: "Tabung Bambu", role: "Badan Tengah", summary: "Silinder bambu di pusat sasando tempat kawat senar dipasang melingkar." },
      { key: "senar", label: "Dawai / Senar", role: "Sumber Bunyi", summary: "Kawat halus yang dipetik jari untuk menghasilkan alunan nada lembut khas Nusa Tenggara Timur." },
    ],
  },
  "low-poly_3d_abacussempoa.glb": {
    title: "Sempoa (Alat Hitung Klasik)",
    topic: "Bilangan & Pengukuran",
    mapel: "Matematika",
    kelasList: [1, 2, 3],
    description:
      "Model 3D sempoa dengan manik-manik geser untuk memvisualisasikan nilai tempat satuan, puluhan, ratusan, serta operasi tambah-kurang.",
    funFact:
      "Sempoa merupakan salah satu alat hitung tertua di dunia yang masih dipakai untuk melatih ketangkasan berhitung.",
    parts: [
      { key: "bingkai", label: "Bingkai Luar", role: "Penyangga", summary: "Rangka kotak yang memegang deretan batang tempat manik-manik digeser." },
      { key: "tiang", label: "Batang Nilai Tempat", role: "Satuan–Ratusan", summary: "Tiap batang mewakili satu nilai tempat mulai dari satuan, puluhan, hingga ratusan." },
      { key: "manik", label: "Manik Hitung", role: "Penanda Angka", summary: "Biji hitung yang digeser ke kiri atau kanan untuk menjumlahkan dan mengurangkan bilangan." },
    ],
  },
  "retro_soroban_-_japanese_abacus.glb": {
    title: "Soroban (Sempoa Jepang)",
    topic: "Bilangan & Pengukuran",
    mapel: "Matematika",
    kelasList: [2, 3, 4],
    description:
      "Model 3D soroban dengan pembagian 1 manik atas (nilai 5) dan 4 manik bawah (nilai 1) untuk latihan aritmetika cepat.",
    funFact:
      "Setiap tiang pada soroban mampu mewakili satu digit angka dari 0 hingga 9 secara sangat ringkas.",
    parts: [
      { key: "atas", label: "Manik Atas (Lima)", role: "Nilai 5", summary: "Satu manik di atas garis tengah yang bernilai 5 saat digeser menempel ke pembatas." },
      { key: "bawah", label: "Manik Bawah (Satu)", role: "Nilai 1", summary: "Empat manik di bawah pembatas yang masing-masing bernilai 1." },
      { key: "pembatas", label: "Palang Pembatas", role: "Garis Baca", summary: "Balok tengah tempat manik bernilai aktif menempel untuk dibaca sebagai angka." },
    ],
  },
  "matematika.glb": {
    title: "Blok & Simbol Matematika 3D",
    topic: "Bilangan & Pengukuran",
    mapel: "Matematika",
    kelasList: [3, 4, 5, 6],
    description:
      "Model 3D alat peraga simbol dan bentuk matematika untuk membantu pemahaman operasi hitung dan konsep ruang.",
    funFact:
      "Mengamati bentuk matematika dalam ruang 3D membantu otak memahami pola dan simetri lebih mudah.",
    parts: [
      { key: "simbol", label: "Simbol Operasi", role: "+, −, ×, ÷", summary: "Mengenalkan tanda dasar penjumlahan, pengurangan, perkalian, dan pembagian." },
      { key: "bangun", label: "Bentuk Geometri", role: "Visual Ruang", summary: "Memperlihatkan sisi, rusuk, dan simetri benda secara langsung dari segala arah." },
    ],
  },
  "pizza.glb": {
    title: "Pizza Pecahan Visual 3D",
    topic: "Bilangan & Pengukuran",
    mapel: "Matematika",
    kelasList: [2, 3, 4, 5],
    description:
      "Model 3D potongan pizza untuk mempermudah pemahaman konsep pecahan sederhana seperti 1/2, 1/4, dan 1/8 secara menyenangkan.",
    funFact:
      "Membagi satu benda utuh menjadi beberapa potongan sama besar adalah cara paling mudah memahami pembilang dan penyebut.",
    parts: [
      { key: "utuh", label: "Lingkaran Utuh", role: "Nilai 1", summary: "Satu loyang pizza penuh mewakili bilangan utuh (1/1) sebelum dibagi." },
      { key: "potongan", label: "Potongan Juring", role: "Bagian Pecahan", summary: "Setiap irisan sama besar membantu siswa menghitung pembilang dari total penyebut." },
    ],
  },
  "scales.glb": {
    title: "Timbangan Neraca (Pengukuran Berat)",
    topic: "Bilangan & Pengukuran",
    mapel: "Matematika",
    kelasList: [2, 3, 4, 5],
    description:
      "Model 3D timbangan neraca dua lengan untuk membandingkan massa benda lebih berat, lebih ringan, dan sama berat.",
    funFact:
      "Jika kedua sisi timbangan berada pada tinggi yang sejajar, artinya kedua benda memiliki berat yang sama.",
    parts: [
      { key: "piring", label: "Piringan Timbang", role: "Tempat Benda", summary: "Dua wadah kanan dan kiri untuk meletakkan benda yang dibandingkan massanya." },
      { key: "lengan", label: "Lengan Neraca", role: "Penyeimbang", summary: "Batang melintang yang miring ke sisi lebih berat dan mendatar saat seimbang." },
      { key: "poros", label: "Tiang Poros", role: "Titik Tumpu", summary: "Penyangga tengah agar kedua lengan dapat bergerak naik turun dengan bebas." },
    ],
  },
  "bangun_ruang_balok.glb": {
    title: "Bangun Ruang Balok 3D",
    topic: "Bangun Ruang",
    mapel: "Matematika",
    kelasList: [4, 5, 6],
    description:
      "Model 3D bangun ruang balok untuk mengamati 6 sisi persegi panjang, 12 rusuk, 8 titik sudut, serta konsep volume (p × l × t).",
    funFact:
      "Berbeda dari kubus yang semua sisinya sama panjang, balok memiliki tiga pasangan sisi berhadapan yang sama besar.",
    parts: [
      { key: "sisi", label: "Sisi Balok (6)", role: "Permukaan Bidang", summary: "Enam bidang datar berbentuk persegi panjang yang berpasangan sama besar." },
      { key: "rusuk", label: "Rusuk (12)", role: "Panjang, Lebar, Tinggi", summary: "Dua belas garis pertemuan antarsisi yang membentuk ukuran panjang, lebar, dan tinggi." },
      { key: "sudut", label: "Titik Sudut (8)", role: "Pojok Pertemuan", summary: "Delapan titik siku tempat tiga rusuk bertemu membentuk sudut 90 derajat." },
    ],
  },
  "limas_alas_segiempat.glb": {
    title: "Bangun Ruang Limas Segiempat 3D",
    topic: "Bangun Ruang",
    mapel: "Matematika",
    kelasList: [5, 6],
    description:
      "Model 3D limas alas segiempat dengan 5 sisi (1 alas + 4 sisi tegak segitiga), 8 rusuk, dan 5 titik sudut termasuk titik puncak.",
    funFact:
      "Bentuk piramida kuno di Mesir merupakan contoh nyata bangunan raksasa berbentuk limas segiempat.",
    parts: [
      { key: "alas", label: "Alas Segiempat", role: "Dasar Bangun", summary: "Bidang bawah berbentuk persegi atau persegi panjang sebagai penopang limas." },
      { key: "tegak", label: "Sisi Tegak (4)", role: "Segitiga Samping", summary: "Empat bidang segitiga yang menyatu ke atas menuju satu titik puncak." },
      { key: "puncak", label: "Titik Puncak", role: "Ujung Atas", summary: "Satu titik pertemuan paling atas dari seluruh sisi tegak limas." },
    ],
  },
  "monumen_nasional__monas.glb": {
    title: "Monumen Nasional (Monas)",
    topic: "Kebangsaan & Budaya",
    mapel: "Pendidikan Pancasila",
    kelasList: [3, 4, 5, 6],
    description:
      "Model 3D Monumen Nasional di Jakarta sebagai simbol perjuangan kemerdekaan Indonesia dan kebanggaan persatuan bangsa.",
    funFact:
      "Tinggi total Monas adalah 132 meter dengan lidah api berlapis emas di puncaknya.",
    parts: [
      { key: "api", label: "Lidah Api Emas", role: "Simbol Semangat", summary: "Melambangkan semangat perjuangan rakyat Indonesia yang tak pernah padam." },
      { key: "tugu", label: "Tugu / Obelisk", role: "Pelataran Puncak", summary: "Menara menjulang setinggi 117,7 meter yang melambangkan lingga (keberanian)." },
      { key: "cawan", label: "Cawan Monas", role: "Museum Sejarah", summary: "Bangunan bawah berbentuk cawan yang menyimpan diorama sejarah perjuangan bangsa." },
    ],
  },
  "rumah_gadang_sumatra_barat_indonesia.glb": {
    title: "Rumah Gadang (Sumatera Barat)",
    topic: "Kebangsaan & Budaya",
    mapel: "Pendidikan Pancasila",
    kelasList: [3, 4, 5, 6],
    description:
      "Model 3D rumah adat Minangkabau dengan atap gonjong melengkung untuk mengenali keberagaman budaya Nusantara dan Bhinneka Tunggal Ika.",
    funFact:
      "Bentuk atap gonjong Rumah Gadang yang runcing ke atas menyerupai tanduk kerbau dan tahan terhadap hujan lebat.",
    parts: [
      { key: "gonjong", label: "Atap Gonjong", role: "Ciri Khas", summary: "Atap melengkung runcing menyerupai tanduk kerbau agar air hujan cepat mengalir turun." },
      { key: "dinding", label: "Dinding Ukiran", role: "Seni Budaya", summary: "Dinding kayu berukir motif alam khas Minangkabau yang sarat makna kebaikan." },
      { key: "panggung", label: "Tiang Panggung", role: "Tahan Gempa", summary: "Konstruksi rumah panggung dengan tiang bertumpu pada batu datar agar lentur saat gempa." },
    ],
  },
  "holy_kaaba_-_mecca_-_low_poly.glb": {
    title: "Ka'bah di Masjidil Haram",
    topic: "Ibadah & Sejarah Islam",
    mapel: "PAI",
    kelasList: [1, 2, 3, 4, 5, 6],
    description:
      "Model 3D bangunan Ka'bah di Makkah sebagai arah kiblat umat Islam saat salat dan pusat pelaksanaan ibadah haji dan umrah.",
    funFact:
      "Ka'bah berbentuk kubus dan diselimuti kain penutup berwarna hitam bersulam emas yang disebut kiswah.",
    parts: [
      { key: "kiswah", label: "Kiswah", role: "Kain Penutup", summary: "Kain hitam berhias kaligrafi emas yang menutupi seluruh dinding Ka'bah." },
      { key: "dinding", label: "Dinding Kubus", role: "Arah Kiblat", summary: "Struktur batu berbentuk kubus tempat umat Islam di seluruh dunia menghadap saat salat." },
      { key: "pintu", label: "Pintu Ka'bah", role: "Sisi Timur", summary: "Pintu berlapis emas pada sisi timur bangunan yang dibuka pada waktu tertentu." },
    ],
  },
  "mosque.glb": {
    title: "Arsitektur Masjid",
    topic: "Ibadah & Sejarah Islam",
    mapel: "PAI",
    kelasList: [1, 2, 3, 4, 5, 6],
    description:
      "Model 3D bangunan masjid lengkap dengan kubah dan menara untuk mengenalkan fungsi masjid sebagai tempat ibadah dan kegiatan umat.",
    funFact:
      "Menara masjid sejak dahulu digunakan agar suara azan dapat terdengar jelas ke wilayah sekitar.",
    parts: [
      { key: "kubah", label: "Kubah", role: "Atap Utama", summary: "Atap melengkung yang membantu ruang salat terasa sejuk dan gema suara jelas." },
      { key: "menara", label: "Menara Azan", role: "Penanda Waktu", summary: "Bangunan tinggi tempat pengeras suara azan dipasang untuk memanggil jemaah." },
      { key: "ruang", label: "Ruang Salat", role: "Tempat Ibadah", summary: "Aula utama yang menghadap kiblat tempat pelaksanaan salat berjemaah." },
    ],
  },
  "muslim_prayer_islam_salah.glb": {
    title: "Gerakan Salat (Peraga Ibadah)",
    topic: "Ibadah & Sejarah Islam",
    mapel: "PAI",
    kelasList: [1, 2, 3, 4, 5, 6],
    description:
      "Model 3D peraga posisi gerakan salat untuk membantu siswa memahami tata cara beribadah dengan tertib dan benar.",
    funFact:
      "Salat lima waktu dilaksanakan secara teratur setiap hari mulai dari Subuh, Zuhur, Asar, Magrib, hingga Isya.",
    parts: [
      { key: "postur", label: "Postur Gerakan", role: "Rukun Salat", summary: "Memperagakan posisi tubuh yang tertib dan tenang agar ibadah dilaksanakan dengan tumakninah." },
      { key: "arah", label: "Arah Kiblat", role: "Fokus Ibadah", summary: "Menghadap kiblat dengan khusyuk sebagai bentuk ketaatan dalam beribadah." },
    ],
  },
  "anatomi_mata_eye_anatomy.glb": {
    title: "Anatomi Mata (Indra Penglihatan)",
    topic: "Tubuh Manusia",
    mapel: "IPAS",
    kelasList: [4, 5, 6],
    description:
      "Model 3D bola mata manusia untuk mengamati kornea, iris, pupil, lensa mata, serta retina tempat bayangan benda ditangkap.",
    funFact:
      "Otot mata termasuk otot paling aktif di tubuh manusia karena berkedip dan fokus ribuan kali setiap hari.",
    parts: [
      { key: "cornea", label: "Kornea", role: "Pelindung Depan", summary: "Lapisan bening terluar tempat cahaya pertama kali masuk ke bola mata." },
      { key: "iris", label: "Iris & Pupil", role: "Pengatur Cahaya", summary: "Iris mengatur besar-kecilnya pupil sesuai terang dan gelapnya cahaya di sekitar." },
      { key: "lens", label: "Lensa Mata", role: "Pemfokus Bayangan", summary: "Bagian lentur yang memfokuskan cahaya tepat ke retina agar benda tampak jelas." },
      { key: "retina", label: "Retina", role: "Penerima Gambar", summary: "Lapisan belakang mata yang menangkap bayangan lalu mengirim sinyal ke otak." },
    ],
  },
  "watermill.glb": {
    title: "Kincir Air Tradisional (PLTA Mini)",
    topic: "Energi, Listrik & Magnet",
    mapel: "IPAS",
    kelasList: [4, 5, 6],
    description:
      "Model 3D kincir air untuk mempelajari perubahan energi gerak aliran air menjadi energi mekanik dan energi listrik yang ramah lingkungan.",
    funFact:
      "Indonesia memiliki banyak sungai deras sehingga potensi pembangkit listrik tenaga air (PLTA) sangat besar.",
    parts: [
      { key: "roda", label: "Roda & Sudu Air", role: "Penangkap Aliran", summary: "Papan dayung di sekeliling roda yang terdorong aliran air sehingga kincir terus berputar." },
      { key: "poros", label: "Poros Penggerak", role: "Penerus Putaran", summary: "Batang tengah yang menyalurkan energi gerak dari kincir ke mesin atau generator." },
      { key: "saluran", label: "Saluran Air", role: "Pengarah Arus", summary: "Talang yang mengalirkan air ke sudu kincir agar putaran stabil dan efisien." },
    ],
  },
};
