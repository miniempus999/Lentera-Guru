import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Box,
  CheckCircle2,
  ClipboardList,
  Clock,
  FolderOpen,
  History,
  Ruler,
  Scale,
  Shield,
  Sparkles,
  Tv,
  Upload,
  Users,
} from 'lucide-react';
import { getTechniquesForSport, isPostureCheckTechnique } from '../lib/volleyballRules';
import { SPORT_BRANCHES, type BrandingConfig } from '../lib/brandingStorage';
import { SPORT_MATERIALS } from '../lib/sportMaterials';
import { countMaterialsPerSport } from '../lib/materialLibraryStorage';
import type { SportId, TechniqueId } from '../types/pjok';
import { AthleticBanner } from './AthleticBanner';
import { MaterialLibraryPanel } from './MaterialLibraryPanel';

interface GuideViewProps {
  branding: BrandingConfig;
  onChangeSport: (sport: SportId) => void;
  onOpenBranding: () => void;
  onOpenField3D?: (sport: SportId) => void;
  onStartTechnique: (id: TechniqueId) => void;
}

type TopicCardId =
  | 'sejarah'
  | 'ukuran'
  | 'peraturan'
  | 'nomor'
  | 'teknik'
  | 'tips'
  | 'pustaka'
  | 'tv';

const SETUP_STEPS = [
  {
    num: '01',
    title: 'Menghadap Depan (TV / PID)',
    desc: 'Posisi default menghadap depan agar siswa bisa melihat layar dan menyambut bola virtual. Jarak berdiri ideal 1,8–3 meter.',
  },
  {
    num: '02',
    title: 'Arah Datang Bola',
    desc: 'Gunakan Bola Virtual untuk latihan timing tanpa bola asli. Saat memakai bola sungguhan, lempar dari samping depan agar layar TV tetap aman.',
  },
  {
    num: '03',
    title: 'Skala Tubuh & Sudut 3D',
    desc: 'Sensor membaca tekukan siku & lutut secara 3D. Gunakan sudut kamera Samping bila ingin menilai ayunan lengan lebih mendetail.',
  },
  {
    num: '04',
    title: 'Cahaya & Latar Bersih',
    desc: 'Hindari cahaya jendela terang tepat di belakang siswa. Minta antrean siswa menunggu di luar bingkai agar kerangka tetap terkunci.',
  },
];

const SPORT_CARDS: Array<{
  id: SportId;
  accent: string;
  barClass: string;
  tag: string;
  highlights: string[];
}> = [
  {
    id: 'bola_voli',
    accent: 'text-sky-700 bg-sky-50 border-sky-200',
    barClass: 'border-t-sky-600',
    tag: 'Permainan Net',
    highlights: ['Passing & Servis', 'Lapangan 18 × 9 m', 'Aturan 3 Sentuhan & Libero'],
  },
  {
    id: 'sepak_bola',
    accent: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    barClass: 'border-t-emerald-600',
    tag: 'Permainan Invasi',
    highlights: ['Passing, Kontrol, Shooting', 'Standar FIFA & Mini SD', 'Offside & Throw-In'],
  },
  {
    id: 'bola_basket',
    accent: 'text-orange-700 bg-orange-50 border-orange-200',
    barClass: 'border-t-orange-500',
    tag: 'Bola Besar Dinamis',
    highlights: ['Dribble, Shooting & Lay-Up', 'Lapangan 28 × 15 m', 'Travelling & 24 Detik'],
  },
  {
    id: 'bulu_tangkis',
    accent: 'text-teal-800 bg-teal-50 border-teal-200',
    barClass: 'border-t-teal-600',
    tag: 'Permainan Raket',
    highlights: ['Servis, Lob, Smash & Dropshot', 'Lapangan 13,4 × 6,1 m', 'Net 1,524 m & Rally 21'],
  },
  {
    id: 'atletik',
    accent: 'text-amber-800 bg-amber-50 border-amber-200',
    barClass: 'border-t-[#FACC15]',
    tag: 'Favorit SD · O2SN',
    highlights: ['Lari F1 (Kids’ Athletics)', 'Start Jongkok & Estafet', 'Lompat Jauh & Tolak Peluru'],
  },
  {
    id: 'senam_lantai',
    accent: 'text-blue-800 bg-blue-50 border-blue-200',
    barClass: 'border-t-blue-600',
    tag: 'Ketangkasan & Matras',
    highlights: ['Guling Depan & Belakang', 'Sikap Lilin & Kayang', 'Pesawat & Meroda'],
  },
];

export function GuideView({
  branding,
  onChangeSport,
  onOpenBranding,
  onOpenField3D,
  onStartTechnique,
}: GuideViewProps) {
  // null = show the 4 big sport boxes ("kotak-kotak per cabor")
  const [openedSport, setOpenedSport] = useState<SportId | null>(null);
  // null = show the topic boxes ("kotak-kotak per materi") inside the selected sport
  const [activeTopic, setActiveTopic] = useState<TopicCardId | null>(null);
  const [fileCounts, setFileCounts] = useState<Record<SportId, number>>({
    bola_voli: 0,
    sepak_bola: 0,
    bola_basket: 0,
    atletik: 0,
    bulu_tangkis: 0,
    senam_lantai: 0,
  });

  const refreshCounts = () => {
    countMaterialsPerSport().then(setFileCounts).catch(() => {});
  };

  useEffect(() => {
    refreshCounts();
  }, []);

  const currentSportId: SportId =
    openedSport ??
    (branding.activeSport === 'sepak_bola'
      ? 'sepak_bola'
      : branding.activeSport === 'bola_basket'
        ? 'bola_basket'
        : branding.activeSport === 'atletik'
          ? 'atletik'
          : branding.activeSport === 'bulu_tangkis'
            ? 'bulu_tangkis'
            : branding.activeSport === 'senam_lantai'
              ? 'senam_lantai'
              : 'bola_voli');

  const material = SPORT_MATERIALS[currentSportId];
  const activeSpecs = getTechniquesForSport(currentSportId);
  const topicOptions = material.positionsOrEvents.map((p) => p.title);

  const openSportHub = (sport: SportId) => {
    onChangeSport(sport);
    setOpenedSport(sport);
    setActiveTopic(null);
  };

  const topicCards: Array<{
    id: TopicCardId;
    title: string;
    subtitle: string;
    badge: string;
    Icon: typeof BookOpen;
    colorClass: string;
  }> = [
    {
      id: 'sejarah',
      title: 'Pengertian & Sejarah',
      subtitle: 'Asal-usul, induk organisasi resmi, tujuan, jumlah pemain, dan sistem penilaian.',
      badge: material.organization.split('·')[0].trim(),
      Icon: History,
      colorClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    },
    {
      id: 'ukuran',
      title: 'Ukuran Lapangan & Alat',
      subtitle: 'Dimensi resmi lapangan, tinggi net/ring/gawang, serta spesifikasi bola/rintangan.',
      badge: `${material.fieldSpecs.length} Spesifikasi`,
      Icon: Ruler,
      colorClass: 'bg-sky-50 text-sky-800 border-sky-200',
    },
    {
      id: 'peraturan',
      title: 'Peraturan & Sanksi',
      subtitle: 'Aturan bermain inti, jenis pelanggaran, kartu/bendera, dan hukuman wasit.',
      badge: `${material.rules.length} Aturan Inti`,
      Icon: Scale,
      colorClass: 'bg-rose-50 text-rose-800 border-rose-200',
    },
    {
      id: 'nomor',
      title: currentSportId === 'atletik' ? 'Nomor Lomba & Lari F1' : 'Posisi & Peran Pemain',
      subtitle:
        currentSportId === 'atletik'
          ? 'Lari F1 Kids’ Athletics, Start Jongkok, Sprint, Estafet, Gawang, Lompat Jauh, Tolak Peluru.'
          : 'Pembagian tugas tiap posisi di lapangan beserta peran strategi tim.',
      badge: `${material.positionsOrEvents.length} Bagian`,
      Icon: Users,
      colorClass: 'bg-amber-50 text-amber-900 border-amber-200',
    },
    {
      id: 'teknik',
      title: 'Rubrik Teknik Dasar',
      subtitle:
        currentSportId === 'bola_voli' || currentSportId === 'sepak_bola'
          ? 'Panduan langkah benar, kesalahan umum, dan tombol langsung ke Cek Postur.'
          : 'Panduan langkah benar dan kesalahan umum untuk tiap teknik dasar.',
      badge: `${activeSpecs.length} Teknik`,
      Icon: ClipboardList,
      colorClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    },
    {
      id: 'tips',
      title: 'Tips Mengajar & Rangkuman',
      subtitle: 'Pemanasan, keselamatan di kelas/lapangan, serta poin kunci bahan kuis siswa.',
      badge: 'Bahan Evaluasi',
      Icon: Sparkles,
      colorClass: 'bg-violet-50 text-violet-800 border-violet-200',
    },
    {
      id: 'pustaka',
      title: 'Upload Berkas, Foto & Video',
      subtitle: 'Tambahkan & simpan PDF, DOC/DOCX, PPT, foto, video, atau catatan tautan sendiri.',
      badge: `${fileCounts[currentSportId]} Berkas`,
      Icon: FolderOpen,
      colorClass: 'bg-[#131A4D] text-[#FACC15] border-[#131A4D]',
    },
    {
      id: 'tv',
      title: 'Panduan TV / PID & Identitas',
      subtitle: 'Tips posisi kamera di TV bantuan pemerintah serta pengaturan logo KKG/sekolah.',
      badge: 'Setup Kelas',
      Icon: Tv,
      colorClass: 'bg-slate-100 text-slate-800 border-slate-300',
    },
  ];

  // ==================== LEVEL 1: 4 SPORT BOXES ====================
  if (!openedSport) {
    return (
      <main className="max-w-7xl mx-auto w-full px-4 md:px-8 py-6 md:py-8 space-y-6">
        <AthleticBanner
          branding={branding}
          title="Pusat Materi Lengkap PJOK"
          description="Pilih kotak cabang olahraga untuk membuka materi lengkap, ukuran lapangan, peraturan, teknik, serta upload berkas PDF/DOC/foto/video."
          onOpenBranding={onOpenBranding}
          actions={
            <button
              type="button"
              onClick={onOpenBranding}
              className="inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-lg bg-[#FACC15] hover:bg-[#FDE047] text-[#0F172A] text-xs font-extrabold cursor-pointer whitespace-nowrap transition-colors"
            >
              <Upload className="w-4 h-4" />
              <span>Logo KKG</span>
            </button>
          }
        />

        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {SPORT_CARDS.map((card) => {
            const mat = SPORT_MATERIALS[card.id];
            const techCount = getTechniquesForSport(card.id).length;
            const uploadedCount = fileCounts[card.id] || 0;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => openSportHub(card.id)}
                className={`group text-left bg-white border border-slate-200 border-t-4 ${card.barClass} rounded-2xl p-6 shadow-sm hover:shadow-md hover:border-[#131A4D]/40 transition-all cursor-pointer flex flex-col justify-between gap-5`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`px-2.5 py-1 rounded-lg border text-[11px] font-extrabold ${card.accent}`}>
                      {card.tag}
                    </span>
                    <span className="text-xs font-bold text-slate-500">
                      8 Kotak Materi · {uploadedCount} Berkas Guru
                    </span>
                  </div>
                  <div>
                    <h2 className="font-display text-2xl font-bold text-[#131A4D] group-hover:text-[#1E2B7A]">
                      {mat.name}
                    </h2>
                    <p className="text-sm text-slate-600 mt-1">{mat.subtitle}</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {card.highlights.map((h) => (
                      <span
                        key={h}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold"
                      >
                        {h}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-100">
                  <span className="text-xs font-semibold text-slate-500">
                    {mat.fieldSpecs.length} Ukuran · {mat.rules.length} Aturan · {techCount} Teknik AI
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-[#131A4D]">
                    <span>Buka Materi</span>
                    <ArrowRight className="w-4 h-4 text-[#FACC15] group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </div>
              </button>
            );
          })}
        </section>
      </main>
    );
  }

  // ==================== LEVEL 2 & 3: TOPIC BOXES + DETAIL VIEW ====================
  return (
    <main className="max-w-7xl mx-auto w-full px-4 md:px-8 py-6 md:py-8 space-y-6">
      <AthleticBanner
        branding={branding}
        title={activeTopic ? `${material.name} · ${topicCards.find((t) => t.id === activeTopic)?.title}` : `Materi ${material.name}`}
        description={material.subtitle}
        onOpenBranding={onOpenBranding}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {onOpenField3D && (
              <button
                type="button"
                onClick={() => onOpenField3D(currentSportId)}
                className="inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-lg bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-extrabold cursor-pointer whitespace-nowrap transition-colors"
              >
                <Box className="w-4 h-4 text-[#FACC15]" />
                <span>Simulasi 3D</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (activeTopic) setActiveTopic(null);
                else setOpenedSport(null);
              }}
              className="inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-lg bg-[#FACC15] hover:bg-[#FDE047] text-[#0F172A] text-xs font-extrabold cursor-pointer whitespace-nowrap transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{activeTopic ? 'Semua Kotak Materi' : 'Semua Cabor'}</span>
            </button>
          </div>
        }
      />

      {/* Quick Breadcrumb & Sport Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-600">
          <button
            type="button"
            onClick={() => {
              setOpenedSport(null);
              setActiveTopic(null);
            }}
            className="hover:text-[#131A4D] underline-offset-2 hover:underline cursor-pointer"
          >
            Semua Cabor
          </button>
          <span>/</span>
          <button
            type="button"
            onClick={() => setActiveTopic(null)}
            className={`${!activeTopic ? 'text-[#131A4D]' : 'hover:text-[#131A4D] hover:underline'} cursor-pointer`}
          >
            {material.name}
          </button>
          {activeTopic && (
            <>
              <span>/</span>
              <span className="text-[#131A4D]">
                {topicCards.find((t) => t.id === activeTopic)?.title}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/80 rounded-xl overflow-x-auto max-w-full">
          {SPORT_CARDS.map((sc) => (
            <button
              key={sc.id}
              type="button"
              onClick={() => openSportHub(sc.id)}
              className={`min-h-[34px] px-3 rounded-lg text-xs font-extrabold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                currentSportId === sc.id
                  ? 'bg-[#131A4D] text-[#FACC15]'
                  : 'text-slate-700 hover:bg-white'
              }`}
            >
              {SPORT_MATERIALS[sc.id].name}
            </button>
          ))}
        </div>
      </div>

      {/* TOPIC CARD GRID ("kotak-kotak per materi") */}
      {!activeTopic && (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {topicCards.map((tc) => (
            <button
              key={tc.id}
              type="button"
              onClick={() => setActiveTopic(tc.id)}
              className="group text-left bg-white border border-slate-200 hover:border-[#131A4D]/50 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all cursor-pointer flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border ${tc.colorClass}`}>
                    <tc.Icon className="w-5 h-5" />
                  </span>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                    {tc.badge}
                  </span>
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-[#131A4D] group-hover:text-[#1E2B7A]">
                    {tc.title}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed mt-1">
                    {tc.subtitle}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#131A4D]">
                <span>Buka Kotak</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#FACC15] group-hover:translate-x-0.5 transition-transform" />
              </span>
            </button>
          ))}
        </section>
      )}

      {/* DETAIL CONTENT FOR SELECTED TOPIC */}
      {activeTopic === 'sejarah' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white border border-slate-200 border-t-4 border-t-[#131A4D] rounded-2xl p-6 space-y-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xl font-bold text-[#131A4D]">
                Pengertian &amp; Sejarah Singkat {material.name}
              </h2>
              <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-100 text-[#131A4D]">
                {material.organization}
              </span>
            </div>
            <p className="text-sm sm:text-base text-slate-700 leading-relaxed">{material.history}</p>
            <div className="pt-3 border-t border-slate-100">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wide">
                Tujuan Permainan / Nomor
              </p>
              <p className="text-sm sm:text-base text-slate-800 leading-relaxed mt-1">{material.objective}</p>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#131A4D] text-white rounded-2xl p-6 border border-[#FACC15]/40 shadow-sm flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FACC15]">
                  <Users className="w-4 h-4" />
                  <span>Jumlah Pemain / Format</span>
                </span>
                <p className="text-sm text-slate-100 mt-1 leading-relaxed">{material.playersSummary}</p>
              </div>
              <div className="border-t border-white/15 pt-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FACC15]">
                  <Clock className="w-4 h-4" />
                  <span>Durasi &amp; Sistem Penilaian</span>
                </span>
                <p className="text-sm text-slate-100 mt-1 leading-relaxed">{material.durationSummary}</p>
              </div>
            </div>
            {onOpenField3D && (
              <button
                type="button"
                onClick={() => onOpenField3D(currentSportId)}
                className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] rounded-xl bg-[#FACC15] hover:bg-[#FDE047] text-[#0F172A] text-sm font-extrabold cursor-pointer transition-colors"
              >
                <Box className="w-4 h-4" />
                <span>Lihat Lapangan {material.name} 3D</span>
              </button>
            )}
          </div>
        </section>
      )}

      {activeTopic === 'ukuran' && (
        <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Ruler className="w-5 h-5 text-[#131A4D]" />
              <h2 className="font-display text-xl font-bold text-[#131A4D]">
                Ukuran Lapangan &amp; Peralatan {material.name}
              </h2>
            </div>
            {onOpenField3D && (
              <button
                type="button"
                onClick={() => onOpenField3D(currentSportId)}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-xl bg-[#131A4D] text-[#FACC15] text-xs font-extrabold cursor-pointer"
              >
                <Box className="w-4 h-4" />
                <span>Buka Visual 3D</span>
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {material.fieldSpecs.map((spec) => (
              <div
                key={spec.label}
                className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex flex-col gap-1"
              >
                <span className="text-xs font-bold text-slate-500">{spec.label}</span>
                <span className="text-base font-extrabold text-[#131A4D]">{spec.value}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {activeTopic === 'peraturan' && (
        <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-sm">
          <div className="flex items-center gap-2">
            <Scale className="w-5 h-5 text-[#131A4D]" />
            <h2 className="font-display text-xl font-bold text-[#131A4D]">
              Peraturan Utama &amp; Sanksi {material.name}
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {material.rules.map((r) => (
              <div
                key={r.title}
                className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1.5"
              >
                <h3 className="text-base font-extrabold text-[#131A4D]">{r.title}</h3>
                <p className="text-sm text-slate-700 leading-relaxed">{r.rule}</p>
                {r.penalty && (
                  <p className="text-xs font-bold text-rose-700 pt-1">
                    Sanksi: {r.penalty}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {activeTopic === 'nomor' && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-[#131A4D]" />
            <h2 className="font-display text-xl font-bold text-[#131A4D]">
              {currentSportId === 'atletik'
                ? 'Nomor Lomba & Variasi Utama Atletik'
                : `Posisi Pemain & Peran Strategi ${material.name}`}
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {material.positionsOrEvents.map((p) => (
              <div
                key={p.code}
                className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2.5 shadow-sm"
              >
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-9 min-w-[40px] px-2 items-center justify-center rounded-lg bg-[#131A4D] text-[#FACC15] text-xs font-extrabold">
                    {p.code}
                  </span>
                  <h3 className="font-display text-lg font-bold text-slate-900">{p.title}</h3>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed">{p.description}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {activeTopic === 'teknik' && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {activeSpecs.map((spec, idx) => (
            <article
              key={spec.id}
              className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between shadow-sm"
            >
              <div className="px-6 py-4 bg-[#131A4D] text-white">
                <span className="text-xs font-semibold text-[#FACC15]">
                  {String(idx + 1).padStart(2, '0')} · {spec.cameraAngle}
                </span>
                <h3 className="font-display text-xl font-bold text-white truncate">
                  {spec.title}
                </h3>
              </div>

              <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                <div className="space-y-4">
                  <p className="text-sm text-slate-700 leading-relaxed">{spec.summary}</p>
                  <div className="space-y-2 border-t border-slate-100 pt-3.5">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Langkah Benar</span>
                    </span>
                    <ul className="space-y-1.5 text-sm text-slate-700 list-disc pl-5">
                      {spec.idealSteps.map((s) => (
                        <li key={s}>{s}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="space-y-2 border-t border-slate-100 pt-3.5">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-700">
                      <AlertTriangle className="w-4 h-4" />
                      <span>Kesalahan Umum</span>
                    </span>
                    <ul className="space-y-1.5 text-sm text-slate-700 list-disc pl-5">
                      {spec.commonMistakes.map((m) => (
                        <li key={m}>{m}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {isPostureCheckTechnique(spec.id) && (
                  <button
                    type="button"
                    onClick={() => onStartTechnique(spec.id)}
                    className="w-full inline-flex items-center justify-center gap-2 min-h-[46px] rounded-xl bg-[#131A4D] hover:bg-[#1E2B7A] text-white text-sm font-bold transition-colors cursor-pointer mt-2"
                  >
                    <span>Latihan {spec.shortTitle}</span>
                    <ArrowRight className="w-4 h-4 text-[#FACC15]" />
                  </button>
                )}
              </div>
            </article>
          ))}
        </section>
      )}

      {activeTopic === 'tips' && (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-emerald-50/80 border border-emerald-200 rounded-2xl p-6 space-y-3">
            <div className="flex items-center gap-2 text-emerald-800">
              <CheckCircle2 className="w-5 h-5" />
              <h2 className="font-display text-lg font-bold">
                Tips Mengajar &amp; Keselamatan PJOK
              </h2>
            </div>
            <ul className="space-y-2 text-sm text-emerald-950 list-disc pl-5 leading-relaxed">
              {material.safetyAndTeachingTips.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
          </div>

          <div className="bg-amber-50/90 border border-amber-200 rounded-2xl p-6 space-y-3">
            <div className="flex items-center gap-2 text-amber-900">
              <Sparkles className="w-5 h-5" />
              <h2 className="font-display text-lg font-bold">
                Rangkuman Kunci (Bahan Evaluasi &amp; Kuis)
              </h2>
            </div>
            <ul className="space-y-2 text-sm text-amber-950 list-disc pl-5 leading-relaxed">
              {material.keyTakeaways.map((k) => (
                <li key={k}>{k}</li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {activeTopic === 'pustaka' && (
        <MaterialLibraryPanel
          sportId={currentSportId}
          sportName={material.name}
          topicOptions={topicOptions}
          onCountChange={refreshCounts}
        />
      )}

      {activeTopic === 'tv' && (
        <div className="space-y-6">
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-4 bg-white border border-slate-200 border-t-4 border-t-[#131A4D] rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-sm">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-slate-50 border border-slate-200 p-1.5 flex items-center justify-center shrink-0 overflow-hidden">
                  {branding.logoUrl ? (
                    <img
                      src={branding.logoUrl}
                      alt={`Logo ${branding.orgName}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <Shield className="w-8 h-8 text-[#131A4D]" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-500">Identitas Aktif</p>
                  <h2 className="font-display text-lg font-bold text-[#131A4D] truncate">
                    {branding.orgName}
                  </h2>
                  <p className="text-xs text-slate-600 line-clamp-2 mt-0.5">{branding.tagline}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenBranding}
                className="w-full inline-flex items-center justify-center gap-2 min-h-[42px] rounded-xl bg-[#131A4D] hover:bg-[#1E2B7A] text-white text-sm font-bold transition-colors cursor-pointer"
              >
                <Upload className="w-4 h-4 text-[#FACC15]" />
                <span>Ganti Logo / Nama Sekolah</span>
              </button>
            </div>

            <div className="lg:col-span-8 bg-white border border-slate-200 border-t-4 border-t-[#FACC15] rounded-2xl p-5 space-y-3 shadow-sm">
              <h2 className="font-display text-lg font-bold text-[#131A4D]">
                Peta Cabang Olahraga PJOK
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {SPORT_BRANCHES.map((branch) => {
                  const isSelected = branch.id === currentSportId;
                  const isActiveClickable =
                    branch.available &&
                    (branch.id === 'bola_voli' ||
                      branch.id === 'sepak_bola' ||
                      branch.id === 'bola_basket' ||
                      branch.id === 'atletik' ||
                      branch.id === 'bulu_tangkis' ||
                      branch.id === 'senam_lantai');
                  return (
                    <button
                      key={branch.id}
                      type="button"
                      disabled={!isActiveClickable}
                      onClick={() => isActiveClickable && openSportHub(branch.id as SportId)}
                      className={`text-left rounded-xl p-3.5 border space-y-1.5 transition-colors ${
                        isSelected
                          ? 'bg-[#131A4D] border-[#FACC15] text-white cursor-pointer'
                          : isActiveClickable
                            ? 'bg-emerald-50/70 border-emerald-300 text-slate-900 hover:bg-emerald-100/70 cursor-pointer'
                            : 'bg-slate-50 border-slate-200 text-slate-800 cursor-default'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-sm font-bold">{branch.label}</span>
                        {branch.available ? (
                          <CheckCircle2 className={`w-3.5 h-3.5 ${isSelected ? 'text-[#FACC15]' : 'text-emerald-700'}`} />
                        ) : (
                          <Clock className="w-3 h-3 text-slate-500" />
                        )}
                      </div>
                      <p className={`text-xs leading-relaxed ${isSelected ? 'text-slate-200' : 'text-slate-600'}`}>
                        {branch.summary}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {SETUP_STEPS.map((step) => (
              <div key={step.num} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2 shadow-sm">
                <span className="inline-block font-mono text-2xl font-bold text-[#131A4D] tabular-nums">
                  {step.num}
                </span>
                <h3 className="font-display text-base font-bold text-slate-900">{step.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </section>
        </div>
      )}

      {/* Always-accessible Upload Strip when viewing topic overview */}
      {!activeTopic && (
        <div className="rounded-2xl bg-[#131A4D] text-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-[#FACC15]/40">
          <div className="space-y-1">
            <h3 className="font-display text-lg font-bold text-[#FACC15]">
              Punya Modul PDF, Word, Foto, atau Video Sendiri?
            </h3>
            <p className="text-xs sm:text-sm text-slate-200">
              Tambahkan materi {material.name} milik Anda sendiri — foto &amp; video bisa langsung diputar di layar TV kelas!
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveTopic('pustaka')}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] text-[#0F172A] text-sm font-extrabold cursor-pointer whitespace-nowrap shrink-0"
          >
            <Upload className="w-4 h-4" />
            <span>Buka Pustaka &amp; Upload</span>
          </button>
        </div>
      )}
    </main>
  );
}
