export type SenamDrillId =
  | 'guling_depan'
  | 'guling_belakang'
  | 'sikap_lilin'
  | 'kayang'
  | 'pesawat'
  | 'meroda';

export type SenamRoleCode = 'PSN' | 'PND' | 'JRI';

export type SenamViolationId = 'leher_salah' | 'keluar_matras' | 'kurang_tahan';

export interface SenamDrillMeta {
  id: SenamDrillId;
  label: string;
  description: string;
  cue: string;
}

export interface SenamRuleItem {
  category: string;
  title: string;
  rule: string;
  penalty: string;
}

export const SENAM_SPECS = [
  { label: 'Lantai Senam (FIG)', value: '12 m × 12 m (batas garis putih)' },
  { label: 'Matras Latihan Utama', value: '3,6 × 1,5 m · Tebal 9 cm' },
  { label: 'Matras Standar SD', value: '2 m × 1 m · Tebal 5–10 cm' },
  { label: 'Zona Keamanan', value: 'Minimal 1,5 m di sekeliling matras' },
  { label: 'Sikap Tahan Keseimbangan', value: 'Minimal 2–3 detik stabil' },
  { label: 'Pakaian Latihan', value: 'Lentur, tanpa aksesoris tajam' },
];

export const SENAM_RULES: SenamRuleItem[] = [
  {
    category: 'Keselamatan',
    title: 'Dagu Menempel Dada (Guling)',
    rule: 'Saat guling depan maupun belakang, dagu wajib dirapatkan ke dada agar tumpuan jatuh di tengkuk/bahu bagian atas — bukan ubun-ubun kepala.',
    penalty: 'Bertumpu pada puncak kepala berisiko cedera leher.',
  },
  {
    category: 'Area',
    title: 'Tetap di Atas Matras',
    rule: 'Rangkaian gerakan harus dimulai dan diakhiri dengan kedua kaki rapat di dalam batas matras atau lantai 12 × 12 m.',
    penalty: 'Keluar garis batas dikenai pengurangan nilai (0,10–0,30 poin).',
  },
  {
    category: 'Keseimbangan',
    title: 'Tahan Posisi Statis 2–3 Detik',
    rule: 'Pada sikap lilin, kayang, dan sikap pesawat terbang, pesenam wajib menahan posisi stabil tanpa goyang selama 2–3 detik.',
    penalty: 'Terjatuh atau kurang tahan mengurangi nilai pelaksanaan.',
  },
  {
    category: 'Sikap Akhir',
    title: 'Hormat & Mendarat Stabil',
    rule: 'Setiap gerakan ditutup dengan sikap berdiri tegak, lutut mengeper, dan lengan terangkat rapi (salute).',
    penalty: 'Kehilangan keseimbangan saat mendarat dikurangi nilainya oleh juri.',
  },
];

export const SENAM_ROLES = [
  {
    code: 'PSN' as SenamRoleCode,
    name: 'Pesenam',
    shortName: 'Pesenam',
    color: '#0284C7',
    description: 'Melakukan rangkaian gerak senam lantai dengan kelenturan, kekuatan, keseimbangan, dan kerapian sikap akhir.',
  },
  {
    code: 'PND' as SenamRoleCode,
    name: 'Pendamping (Spotter)',
    shortName: 'Guru/Pnd',
    color: '#10B981',
    description: 'Guru atau rekan pendamping di samping matras untuk membantu tumpuan leher/pinggul agar aman dari cedera.',
  },
  {
    code: 'JRI' as SenamRoleCode,
    name: 'Juri Penilai',
    shortName: 'Juri',
    color: '#F59E0B',
    description: 'Menilai kelurusan tubuh, kestabilan sikap tahan, keutuhan gerak, dan batas matras.',
  },
];

export const SENAM_DRILLS: SenamDrillMeta[] = [
  {
    id: 'guling_depan',
    label: 'Guling Depan',
    description: 'Berguling ke depan membulat seperti bola bertumpu di tengkuk, lalu bangkit jongkok-berdiri rapi.',
    cue: 'Tempelkan dagu ke dada, dorong lembut dari kaki, dan peluk lutut saat berguling!',
  },
  {
    id: 'guling_belakang',
    label: 'Guling Belakang',
    description: 'Dari sikap jongkok membelakangi matras, gulingkan punggung ke belakang dengan tangan siap mendorong.',
    cue: 'Telapak tangan menghadap ke atas di samping telinga untuk mendorong badan bangkit!',
  },
  {
    id: 'sikap_lilin',
    label: 'Sikap Lilin',
    description: 'Tidur telentang lalu angkat pinggul dan kedua kaki lurus vertikal ditopang tangan di pinggang.',
    cue: 'Kunci otot perut dan luruskan ujung kaki ke atas selama 2–3 detik stabil!',
  },
  {
    id: 'kayang',
    label: 'Kayang',
    description: 'Lenturkan punggung membentuk busur jembatan dengan kedua telapak tangan dan kaki menapak kuat.',
    cue: 'Dorong bahu dan panggul naik merata, jangan menahan napas!',
  },
  {
    id: 'pesawat',
    label: 'Sikap Pesawat',
    description: 'Keseimbangan satu kaki dengan badan condong sejajar lantai dan kaki belakang lurus ke belakang.',
    cue: 'Rentangkan kedua lengan lebar seperti sayap dan fokuskan pandangan ke satu titik!',
  },
  {
    id: 'meroda',
    label: 'Meroda (Cartwheel)',
    description: 'Putaran menyamping bertumpu tangan–tangan–kaki–kaki membentuk garis lurus di atas matras.',
    cue: 'Jaga badan tetap menyamping dan luruskan kedua kaki seperti jari-jari roda!',
  },
];

export const SENAM_VIOLATIONS = [
  {
    id: 'leher_salah' as SenamViolationId,
    label: 'Tumpuan Kepala',
    rule: 'Dagu tidak menempel dada sehingga ubun-ubun kepala menghantam matras saat berguling.',
    consequence: 'Berisiko cedera leher — hentikan gerak dan perbaiki posisi dagu!',
  },
  {
    id: 'keluar_matras' as SenamViolationId,
    label: 'Keluar Matras',
    rule: 'Arah gulingan miring sehingga keluar dari area aman matras biru.',
    consequence: 'Pengurangan nilai batas area oleh juri.',
  },
  {
    id: 'kurang_tahan' as SenamViolationId,
    label: 'Kurang Stabil',
    rule: 'Sikap keseimbangan (pesawat/lilin) goyang dan jatuh sebelum 2 detik.',
    consequence: 'Nilai keseimbangan tidak maksimal.',
  },
];
