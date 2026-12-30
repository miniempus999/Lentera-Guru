import React, { useState } from "react";
import {
  Activity,
  ArrowRight,
  BookOpenCheck,
  Building2,
  CalendarDays,
  ClipboardList,
  Gamepad2,
  MapPin,
  NotebookPen,
  Presentation,
  School,
} from "lucide-react";
import {
  AppSection,
  GeneratedDoc,
  GoogleUserProfile,
  IdentityImages,
  SchoolIdentity,
} from "../types";
import { safeImageDataUrl } from "../utils/sanitize";
import kepalaSekolahTileImg from "../assets/images/kepala_sekolah_tile_clean_1798567112601.jpg";
import refleksiMapelTileImg from "../assets/images/refleksi_mapel_tile_1798567095682.jpg";

interface DashboardSectionProps {
  user: GoogleUserProfile;
  identity: SchoolIdentity;
  images: IdentityImages;
  docs: Record<string, GeneratedDoc>;
  draftCount: number;
  soalCount: number;
  materiCount?: number;
  onNavigate: (section: AppSection) => void;
}

interface EditorialTile {
  id: AppSection;
  title: string;
  subtitle: string;
  meta: string;
  cta: string;
  image: string;
  imageAlt: string;
  fallbackGradient: string;
  icon: React.ReactNode;
  accentTextCls: string;
  hoverBorderCls: string;
}

interface ManagementTile {
  id: AppSection;
  title: string;
  subtitle: string;
  meta: string;
  cta: string;
  active: boolean;
  icon: React.ReactNode;
  iconCls: string;
  accentTextCls: string;
  hoverBorderCls: string;
  image?: string;
  imageAlt?: string;
  imagePosCls?: string;
  logo?: string;
}

export const DashboardSection: React.FC<DashboardSectionProps> = ({
  user,
  identity,
  images,
  docs,
  draftCount,
  soalCount,
  materiCount = 0,
  onNavigate,
}) => {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [denahImgFailed, setDenahImgFailed] = useState(false);
  const [failedTiles, setFailedTiles] = useState<Record<string, boolean>>({});

  const firstName = (user.displayName || user.username || "Bapak/Ibu Guru")
    .trim()
    .split(/\s+/)[0];
  const doneDocsCount = Object.values(docs).filter((d) => d.status === "done").length;
  const schoolName = identity.sekolah.trim();
  const kopComplete = Boolean(schoolName && identity.guru.trim());
  const safeLogoKiri = safeImageDataUrl(images.logo_kiri);
  const safeLogoKanan = safeImageDataUrl(images.logo_kanan);

  const termLabel = [identity.semester && `Semester ${identity.semester}`, identity.tahun]
    .filter(Boolean)
    .join(" ");

  const roleLabel =
    user.role === "superadmin"
      ? "SuperAdmin"
      : user.role === "admin_sekolah"
        ? "Admin Sekolah"
        : user.role === "kepsek"
          ? "Kepala Sekolah"
          : "Guru";

  const canAccessKepsek =
    user.role === "superadmin" ||
    user.role === "admin_sekolah" ||
    user.role === "kepsek";

  const learningTiles: EditorialTile[] = [
    {
      id: "generator",
      title: "Perangkat Ajar",
      subtitle: "RPP, Modul Ajar, ATP, Prota, Promes & 14 dokumen siap cetak.",
      meta: "14 Dokumen Word",
      cta: "Buka",
      image: "/src/assets/images/tile_perangkat_ajar_1798425236540.jpg",
      imageAlt: "Meja kerja guru dengan dokumen perangkat ajar dan lampu meja hangat",
      fallbackGradient: "from-emerald-900/70 via-[#111c2f] to-[#0b1322]",
      icon: <BookOpenCheck className="w-5 h-5" />,
      accentTextCls: "text-emerald-300",
      hoverBorderCls: "hover:border-emerald-400/50",
    },
    {
      id: "soal",
      title: "Bank Soal & CBT",
      subtitle: "Harian, STS, SAS, TKA & simulasi CBT lengkap untuk Kelas 1–6.",
      meta: "AI & Anti-Curang",
      cta: "Buka",
      image: "/src/assets/images/tile_bank_soal_1798425234373.jpg",
      imageAlt: "Tablet ujian digital dan lembar jawaban di atas meja batu gelap",
      fallbackGradient: "from-sky-900/70 via-[#111c2f] to-[#0b1322]",
      icon: <ClipboardList className="w-5 h-5" />,
      accentTextCls: "text-sky-300",
      hoverBorderCls: "hover:border-sky-400/50",
    },
    {
      id: "materi",
      title: "Materi Interaktif",
      subtitle: "Slide ajar, Avatar Guru bersuara & 44 model Lab 3D kelas.",
      meta: "Slide & Lab 3D",
      cta: "Buka",
      image: "/src/assets/images/tile_materi_3d_1798425236679.jpg",
      imageAlt: "Model tata surya kuningan dan panel presentasi ilmiah di laboratorium",
      fallbackGradient: "from-amber-900/70 via-[#111c2f] to-[#0b1322]",
      icon: <Presentation className="w-5 h-5" />,
      accentTextCls: "text-amber-300",
      hoverBorderCls: "hover:border-amber-400/50",
    },
    {
      id: "game",
      title: "Game Interaktif",
      subtitle: "Kota Belajar 3D, kuis koin & balap kuis antar siswa.",
      meta: "Multiplayer 3D",
      cta: "Mainkan",
      image: "/src/assets/images/tile_game_kota_1798425236873.jpg",
      imageAlt: "Pulau kota belajar 3D dengan perpustakaan bercahaya di senja hari",
      fallbackGradient: "from-indigo-900/70 via-[#111c2f] to-[#0b1322]",
      icon: <Gamepad2 className="w-5 h-5" />,
      accentTextCls: "text-indigo-300",
      hoverBorderCls: "hover:border-indigo-400/50",
    },
  ];

  const managementTiles: ManagementTile[] = [
    {
      id: "pjok",
      title: "Khusus PJOK",
      subtitle: "6 lapangan 3D, cek postur AI, materi SD, timer & rubrik nilai.",
      meta: "6 Lab 3D · Cek Postur AI",
      cta: "Buka",
      active: true,
      image: "/assets/aistudio/tim-guru-pjok-lapangan_770264c9.jpg",
      imageAlt: "Tim guru PJOK SD di lapangan membawa bola basket, sepak bola, dan voli",
      logo: "/assets/aistudio/WhatsApp_Image_2026-01-13_at_21.44.46_f2458d4e.jpeg",
      icon: <Activity className="w-5 h-5" />,
      iconCls: "bg-teal-400/12 text-teal-300 border border-teal-400/25",
      accentTextCls: "text-emerald-300",
      hoverBorderCls: "hover:border-emerald-400/55",
    },
    ...(canAccessKepsek
      ? [
          {
            id: "kepsek" as AppSection,
            title: "Kepala Sekolah",
            subtitle: "RKT, RKJM, RKJP, EDS/EDM, SK, SOP & 18 rekap Excel siap pakai.",
            meta: "21 AI · 18 Excel",
            cta: "Buka",
            active: true,
            image: kepalaSekolahTileImg,
            imageAlt: "Ruang kerja kepala sekolah modern dengan lampu meja kuning hangat di senja hari",
            imagePosCls: "object-[78%_55%]",
            icon: <Building2 className="w-5 h-5" />,
            iconCls: "bg-amber-400/18 text-amber-300 border border-amber-300/35 backdrop-blur-md",
            accentTextCls: "text-amber-300",
            hoverBorderCls: "hover:border-amber-400/55",
          },
        ]
      : []),
    {
      id: "refleksi",
      title: "Refleksi Mapel",
      subtitle: "Jurnal autentik Wali Kelas, PAI, PJOK & Mulok dengan contoh cepat, AI & rekap cetak.",
      meta: "Jurnal · Excel & Word",
      cta: "Buka",
      active: true,
      image: refleksiMapelTileImg,
      imageAlt: "Meja jurnal refleksi guru dengan buku terbuka, pena, dan lampu meja hangat",
      imagePosCls: "object-[78%_55%]",
      icon: <NotebookPen className="w-5 h-5" />,
      iconCls: "bg-amber-400/18 text-amber-300 border border-amber-300/35 backdrop-blur-md",
      accentTextCls: "text-amber-300",
      hoverBorderCls: "hover:border-amber-400/55",
    },
  ];

  return (
    <div className="space-y-8 animate-rise max-w-[1240px] mx-auto">
      {/* Row 1: Unified Bento Hero — Welcome School Identity (Left) + Denah & Kecamatan 3D Spotlight (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Welcome & School Identity */}
        <section
          aria-label="Identitas Sekolah"
          className="lg:col-span-7 relative overflow-hidden rounded-3xl border border-white/[0.09] bg-gradient-to-br from-[#142038] via-[#0f182a] to-[#0b1220] flex flex-col"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-sky-400/60 to-transparent z-20"
          />

          {!heroImgFailed && (
            <>
              <img
                src="/assets/aistudio/guru-pgri_545f3def.jpg"
                alt="Ilustrasi guru Indonesia berseragam Korpri, PNS, dan batik PGRI"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="absolute inset-0 w-full h-full object-cover object-[72%_24%] pointer-events-none select-none"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#070f1d] via-[#0b1526]/88 via-45% to-[#070f1d]/25"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070f1d]/80 via-transparent to-[#070f1d]/25"
              />
            </>
          )}

          <div className="relative z-10 flex-1 flex flex-col justify-center">
            <div className="p-6 sm:p-8 flex flex-col justify-center gap-5 max-w-xl">
              <div className="flex items-start gap-4 min-w-0">
                {safeLogoKiri || safeLogoKanan ? (
                  <div className="flex items-center gap-2 shrink-0 pt-0.5">
                    {safeLogoKiri && (
                      <img
                        src={safeLogoKiri}
                        alt="Logo Pemda"
                        referrerPolicy="no-referrer"
                        className="w-12 h-12 rounded-2xl object-contain bg-white p-1.5 shadow-md"
                      />
                    )}
                    {safeLogoKanan && (
                      <img
                        src={safeLogoKanan}
                        alt="Logo Sekolah"
                        referrerPolicy="no-referrer"
                        className="w-12 h-12 rounded-2xl object-contain bg-white p-1.5 shadow-md"
                      />
                    )}
                  </div>
                ) : (
                  <div className="w-12 h-12 rounded-2xl bg-sky-500/15 border border-sky-400/30 grid place-items-center text-sky-300 shrink-0 mt-0.5">
                    <School className="w-6 h-6" />
                  </div>
                )}

                <div className="min-w-0 space-y-2">
                  <p className="text-xs text-slate-300 font-medium tracking-wide">
                    Selamat datang,{" "}
                    <span className="text-sky-300 font-semibold">{firstName}</span>
                    <span aria-hidden="true" className="mx-1.5 text-slate-500">
                      ·
                    </span>
                    <span className="text-slate-400">{roleLabel}</span>
                  </p>

                  <h1 className="font-lentera font-bold text-2xl sm:text-[30px] text-white tracking-tight leading-[1.15] text-balance">
                    {schoolName || "Lengkapi Profil Sekolah Anda"}
                  </h1>

                  <p className="text-[13px] text-slate-300/85 max-w-md leading-relaxed">
                    {schoolName
                      ? [
                          identity.pemda.trim(),
                          identity.dinas.trim(),
                          identity.npsn.trim() && `NPSN ${identity.npsn.trim()}`,
                        ]
                          .filter(Boolean)
                          .join(" · ") ||
                        "Identitas sekolah siap dipakai di semua dokumen & laporan."
                      : "Atur nama sekolah, NPSN, KOP, dan tanda tangan sekali saja agar otomatis terpasang di semua dokumen Word, soal, dan rekap Excel."}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-3 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate("identitas")}
                  className="h-10 px-5 rounded-xl bg-sky-500 hover:bg-sky-400 active:scale-[0.99] text-slate-950 font-bold text-xs sm:text-sm inline-flex items-center gap-2 transition whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
                >
                  <School className="w-4 h-4" />
                  <span>
                    {kopComplete ? "Ubah Identitas & KOP" : "Lengkapi Identitas Sekolah"}
                  </span>
                </button>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                  <span>
                    Kepsek:{" "}
                    <strong className="text-slate-100 font-semibold">
                      {identity.kepsek.trim() || "Belum diatur"}
                    </strong>
                  </span>
                  <span aria-hidden="true" className="text-slate-600">
                    ·
                  </span>
                  <span>
                    Guru:{" "}
                    <strong className="text-slate-100 font-semibold">
                      {identity.guru.trim() || user.displayName || "Belum diatur"}
                    </strong>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Right: Flagship Denah & Kecamatan 3D Spotlight Card (Above the Fold!) */}
        <button
          type="button"
          onClick={() => onNavigate("denah")}
          className="lg:col-span-5 group relative overflow-hidden rounded-3xl border border-cyan-400/25 hover:border-cyan-300/60 bg-[#0b1424] text-left flex flex-col justify-end min-h-[260px] lg:min-h-full transition duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
        >
          {!denahImgFailed ? (
            <img
              src="/src/assets/images/denah_sekolah_spotlight_1798425236462.jpg"
              alt="Diorama 3D denah sekolah dasar Indonesia lengkap dengan lapangan upacara dan musholla"
              referrerPolicy="no-referrer"
              onError={() => setDenahImgFailed(true)}
              className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.04]"
            />
          ) : (
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-br from-cyan-900/70 via-[#0e1b30] to-[#08101e] grid place-items-center"
            >
              <MapPin className="w-16 h-16 text-cyan-300/30" />
            </div>
          )}

          {/* Measured contrast scrim ensuring >= 4.5:1 legibility */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060d18] via-[#060d18]/65 to-[#060d18]/10"
          />

          <div className="relative z-10 p-6 sm:p-7 flex flex-col gap-3">
            <div className="flex items-center gap-2 text-xs text-cyan-300 font-medium tracking-wide">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span>Kampus Virtual 3D</span>
              <span aria-hidden="true" className="text-cyan-200/50">
                ·
              </span>
              <span className="text-slate-200/85">Sekolah &amp; Kecamatan</span>
            </div>

            <div className="space-y-1.5">
              <h2 className="font-lentera font-bold text-2xl text-white tracking-tight leading-tight text-balance">
                Denah &amp; Kecamatan 3D
              </h2>
              <p className="text-[13px] text-slate-200/85 leading-relaxed max-w-sm">
                Geser gedung, atur ukuran &amp; rotasi, simulasi warga sekolah, lalu
                jelajahi peta diorama kecamatan.
              </p>
            </div>

            <div className="pt-1 flex items-center justify-between gap-3">
              <span className="h-9 px-4 rounded-xl bg-cyan-400 group-hover:bg-cyan-300 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0">
                <span>Buka Denah 3D</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
              </span>
              <span className="text-[11px] text-slate-300/85 whitespace-nowrap">
                Editor 2D &amp; Tur 3D
              </span>
            </div>
          </div>
        </button>
      </div>

      {/* Row 2: Full-width compact live metrics strip (tabular-nums) */}
      <section
        aria-label="Ringkasan Workspace"
        className="rounded-2xl border border-white/[0.08] bg-[#0d1526]/90 overflow-hidden"
      >
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-white/[0.07]">
          <button
            type="button"
            onClick={() => onNavigate("generator")}
            className="px-5 py-4 text-left hover:bg-white/[0.03] transition flex items-center gap-3.5 min-w-0"
          >
            <span className="w-9 h-9 rounded-xl bg-emerald-400/12 text-emerald-300 grid place-items-center shrink-0">
              <BookOpenCheck className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="text-[11.5px] text-slate-400 truncate">Perangkat Ajar</div>
              <div className="text-sm font-bold text-white tabular-nums truncate">
                {doneDocsCount} selesai{" "}
                <span className="text-xs font-normal text-slate-400">
                  · {draftCount} draft
                </span>
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate("soal")}
            className="px-5 py-4 text-left hover:bg-white/[0.03] transition flex items-center gap-3.5 min-w-0"
          >
            <span className="w-9 h-9 rounded-xl bg-sky-400/12 text-sky-300 grid place-items-center shrink-0">
              <ClipboardList className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="text-[11.5px] text-slate-400 truncate">Bank Soal &amp; CBT</div>
              <div className="text-sm font-bold text-white tabular-nums truncate">
                {soalCount} paket{" "}
                <span className="text-xs font-normal text-slate-400">tersimpan</span>
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate("materi")}
            className="px-5 py-4 text-left hover:bg-white/[0.03] transition flex items-center gap-3.5 min-w-0"
          >
            <span className="w-9 h-9 rounded-xl bg-amber-400/12 text-amber-300 grid place-items-center shrink-0">
              <Presentation className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="text-[11.5px] text-slate-400 truncate">Materi Interaktif</div>
              <div className="text-sm font-bold text-white tabular-nums truncate">
                {materiCount} materi{" "}
                <span className="text-xs font-normal text-slate-400">tersimpan</span>
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate("identitas")}
            className="px-5 py-4 text-left hover:bg-white/[0.03] transition flex items-center gap-3.5 min-w-0"
          >
            <span className="w-9 h-9 rounded-xl bg-indigo-400/12 text-indigo-300 grid place-items-center shrink-0">
              <CalendarDays className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="text-[11.5px] text-slate-400 truncate">Tahun Ajaran</div>
              <div className="text-sm font-bold text-white tabular-nums truncate">
                {termLabel || "Belum diatur"}
              </div>
            </div>
          </button>
        </div>
      </section>

      {/* Row 3: Pembelajaran & Kelas — 4 cohesive visual editorial cards */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 px-0.5">
          <h2 className="font-lentera font-bold text-lg text-white tracking-tight">
            Pembelajaran &amp; Kelas
          </h2>
          <p className="text-xs text-slate-400">
            Perangkat ajar, evaluasi CBT, materi presentasi &amp; game kelas
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {learningTiles.map((tile) => {
            const imgFailed = failedTiles[tile.id];
            return (
              <button
                key={tile.id}
                type="button"
                onClick={() => onNavigate(tile.id)}
                className={`group overflow-hidden text-left rounded-2xl border border-white/[0.08] bg-[#101829] flex flex-col transition duration-200 hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/60 ${tile.hoverBorderCls}`}
              >
                {/* Art header */}
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#0c1423]">
                  {!imgFailed ? (
                    <img
                      src={tile.image}
                      alt={tile.imageAlt}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedTiles((prev) => ({ ...prev, [tile.id]: true }))
                      }
                      className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.05]"
                    />
                  ) : (
                    <div
                      aria-hidden="true"
                      className={`w-full h-full bg-gradient-to-br ${tile.fallbackGradient} grid place-items-center ${tile.accentTextCls}`}
                    >
                      {tile.icon}
                    </div>
                  )}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#101829] to-transparent"
                  />
                </div>

                {/* Content body */}
                <div className="flex-1 p-5 pt-3 flex flex-col">
                  <h3 className="font-lentera font-bold text-[16.5px] text-white leading-snug tracking-tight">
                    {tile.title}
                  </h3>
                  <p className="mt-1.5 text-[12.5px] text-slate-400 leading-relaxed line-clamp-2 min-h-[38px]">
                    {tile.subtitle}
                  </p>

                  <div className="mt-auto pt-4 border-t border-white/[0.06] flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-400 truncate">{tile.meta}</span>
                    <span
                      className={`inline-flex items-center gap-1 font-semibold whitespace-nowrap shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 ${tile.accentTextCls}`}
                    >
                      <span>{tile.cta}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Row 4: Mapel Khusus & Manajemen — symmetric balanced row (ZERO orphan card!) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 px-0.5">
          <h2 className="font-lentera font-bold text-lg text-white tracking-tight">
            Mapel Khusus &amp; Manajemen
          </h2>
          <p className="text-xs text-slate-400">
            {canAccessKepsek
              ? "Ruang PJOK, administrasi Kepala Sekolah & jurnal refleksi"
              : "Ruang khusus mata pelajaran & jurnal refleksi guru"}
          </p>
        </div>

        <div
          className={`grid grid-cols-1 sm:grid-cols-2 gap-5 ${
            canAccessKepsek ? "lg:grid-cols-3" : "lg:grid-cols-2"
          }`}
        >
          {managementTiles.map((tile) =>
            tile.image ? (
              <button
                key={tile.id}
                type="button"
                onClick={() => onNavigate(tile.id)}
                className={`group relative overflow-hidden text-left rounded-2xl border border-white/[0.1] bg-[#0b1523] min-h-[158px] p-5 flex flex-col justify-between transition duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 ${tile.hoverBorderCls}`}
              >
                <img
                  src={tile.image}
                  alt={tile.imageAlt || tile.title}
                  referrerPolicy="no-referrer"
                  className={`absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04] ${
                    tile.imagePosCls || "object-[76%_20%]"
                  }`}
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#07111e] via-[#081525]/88 via-50% to-[#07111e]/20" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#07111e]/80 via-transparent to-transparent" />

                {tile.logo ? (
                  <div className="relative z-10 self-start w-12 h-12 rounded-full bg-white p-0.5 shadow-lg overflow-hidden ring-2 ring-white/25 mb-2">
                    <img
                      src={tile.logo}
                      alt="Logo KKG PJOK"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain rounded-full"
                    />
                  </div>
                ) : (
                  <div
                    className={`relative z-10 self-start w-11 h-11 rounded-xl grid place-items-center shadow-lg mb-2 ${tile.iconCls}`}
                  >
                    {tile.icon}
                  </div>
                )}

                <div className="relative z-10 space-y-1.5 max-w-[74%]">
                  <div className="flex items-center gap-2">
                    <h3 className="font-lentera font-bold text-[17px] text-white leading-snug tracking-tight">
                      {tile.title}
                    </h3>
                  </div>
                  <p className="text-[12.5px] text-slate-200/90 leading-relaxed line-clamp-2">
                    {tile.subtitle}
                  </p>
                  <div className="pt-1 flex items-center justify-between gap-3">
                    <span className="text-[11.5px] text-slate-300/85 truncate">
                      {tile.meta}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-bold whitespace-nowrap shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 ${tile.accentTextCls}`}
                    >
                      <span>{tile.cta}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </button>
            ) : (
              <button
                key={tile.id}
                type="button"
                onClick={() => onNavigate(tile.id)}
                className={`group text-left rounded-2xl border p-5 flex items-start gap-4 transition duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/60 ${
                  tile.active
                    ? "border-white/[0.08] bg-[#101829]"
                    : "border-dashed border-white/[0.12] bg-[#0d1422]/75"
                } ${tile.hoverBorderCls}`}
              >
                <div
                  className={`w-11 h-11 rounded-xl grid place-items-center shrink-0 mt-0.5 ${tile.iconCls}`}
                >
                  {tile.icon}
                </div>

                <div className="flex-1 min-w-0 flex flex-col h-full">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-lentera font-bold text-[16px] text-white leading-snug tracking-tight truncate">
                      {tile.title}
                    </h3>
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 ${tile.accentTextCls}`}
                    >
                      <span>{tile.cta}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>

                  <p className="mt-1.5 text-[12.5px] text-slate-400 leading-relaxed line-clamp-2">
                    {tile.subtitle}
                  </p>

                  <span className="mt-3 text-[11.5px] text-slate-500 truncate">
                    {tile.meta}
                  </span>
                </div>
              </button>
            )
          )}
        </div>
      </section>
    </div>
  );
};
