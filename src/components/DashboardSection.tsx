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

interface AppTile {
  id: AppSection;
  title: string;
  subtitle: string;
  meta: string;
  cta: string;
  status: string;
  active: boolean;
  icon: React.ReactNode;
  watermark: React.ReactNode;
  surfaceCls: string;
  iconBoxCls: string;
  borderHoverCls: string;
  accentTextCls: string;
  statusCls: string;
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

  const learningTiles: AppTile[] = [
    {
      id: "generator",
      title: "Perangkat Ajar",
      subtitle: "RPP, Modul Ajar, ATP, Prota, Promes & 14 dokumen siap cetak.",
      meta: "14 Dokumen Word",
      cta: "Buka",
      status: "Aktif",
      active: true,
      icon: <BookOpenCheck className="w-6 h-6" />,
      watermark: <BookOpenCheck className="w-24 h-24" />,
      surfaceCls: "bg-gradient-to-br from-lime-500/[0.11] via-[#121c30] to-[#0e1626]",
      iconBoxCls:
        "bg-gradient-to-br from-lime-300 to-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/25",
      borderHoverCls: "hover:border-lime-400/55 hover:shadow-lime-950/40",
      accentTextCls: "text-lime-300",
      statusCls: "text-lime-300 font-semibold",
    },
    {
      id: "soal",
      title: "Bank Soal",
      subtitle: "Harian, STS, SAS, TKA & Simulasi CBT lengkap untuk Kelas 1–6.",
      meta: "AI & CBT Anti-Curang",
      cta: "Buka",
      status: "Aktif",
      active: true,
      icon: <ClipboardList className="w-6 h-6" />,
      watermark: <ClipboardList className="w-24 h-24" />,
      surfaceCls: "bg-gradient-to-br from-sky-500/[0.13] via-[#121c30] to-[#0e1626]",
      iconBoxCls:
        "bg-gradient-to-br from-sky-400 to-blue-600 text-white shadow-lg shadow-sky-500/30",
      borderHoverCls: "hover:border-sky-400/60 hover:shadow-sky-950/40",
      accentTextCls: "text-sky-300",
      statusCls: "text-sky-300 font-semibold",
    },
    {
      id: "materi",
      title: "Materi Interaktif",
      subtitle: "Slide ajar, Avatar Guru bersuara & Lab 3D untuk proyektor kelas.",
      meta: "Slide & Lab 3D",
      cta: "Buka",
      status: "Aktif",
      active: true,
      icon: <Presentation className="w-6 h-6" />,
      watermark: <Presentation className="w-24 h-24" />,
      surfaceCls: "bg-gradient-to-br from-amber-500/[0.13] via-[#121c30] to-[#0e1626]",
      iconBoxCls:
        "bg-gradient-to-br from-amber-300 to-orange-500 text-slate-950 shadow-lg shadow-amber-500/25",
      borderHoverCls: "hover:border-amber-400/60 hover:shadow-amber-950/40",
      accentTextCls: "text-amber-300",
      statusCls: "text-amber-300 font-semibold",
    },
    {
      id: "game",
      title: "Game Interaktif",
      subtitle: "Kota Belajar 3D, kuis koin, papan guru & balap kuis antar siswa.",
      meta: "Multiplayer 3D",
      cta: "Mainkan",
      status: "Aktif",
      active: true,
      icon: <Gamepad2 className="w-6 h-6" />,
      watermark: <Gamepad2 className="w-24 h-24" />,
      surfaceCls: "bg-gradient-to-br from-violet-500/[0.14] via-[#121c30] to-[#0e1626]",
      iconBoxCls:
        "bg-gradient-to-br from-violet-400 to-indigo-600 text-white shadow-lg shadow-violet-500/30",
      borderHoverCls: "hover:border-violet-400/60 hover:shadow-violet-950/40",
      accentTextCls: "text-violet-300",
      statusCls: "text-violet-300 font-semibold",
    },
  ];

  const specialTiles: AppTile[] = [
    {
      id: "pjok",
      title: "Khusus PJOK",
      subtitle: "Materi SD, 4 lab gerak 3D, timer lapangan & rubrik nilai praktik.",
      meta: "4 Lab Gerak 3D",
      cta: "Buka",
      status: "Aktif",
      active: true,
      icon: <Activity className="w-6 h-6" />,
      watermark: <Activity className="w-24 h-24" />,
      surfaceCls: "bg-gradient-to-br from-emerald-500/[0.13] via-[#121c30] to-[#0e1626]",
      iconBoxCls:
        "bg-gradient-to-br from-emerald-300 to-teal-600 text-slate-950 shadow-lg shadow-emerald-500/25",
      borderHoverCls: "hover:border-emerald-400/60 hover:shadow-emerald-950/40",
      accentTextCls: "text-emerald-300",
      statusCls: "text-emerald-300 font-semibold",
    },
    ...(canAccessKepsek
      ? [
          {
            id: "kepsek" as AppSection,
            title: "Kepala Sekolah",
            subtitle: "RKT, RKJM, RKJP, EDS/EDM, SK, SOP & 18 rekap Excel siap pakai.",
            meta: "21 AI · 18 Excel",
            cta: "Buka",
            status: "Aktif",
            active: true,
            icon: <Building2 className="w-6 h-6" />,
            watermark: <Building2 className="w-24 h-24" />,
            surfaceCls:
              "bg-gradient-to-br from-amber-500/[0.15] via-[#131d32] to-[#0e1626]",
            iconBoxCls:
              "bg-gradient-to-br from-amber-300 via-amber-500 to-orange-600 text-slate-950 shadow-lg shadow-amber-500/25",
            borderHoverCls: "hover:border-amber-400/60 hover:shadow-amber-950/40",
            accentTextCls: "text-amber-300",
            statusCls: "text-amber-300 font-semibold",
          },
        ]
      : []),
    {
      id: "denah",
      title: "Denah & Kecamatan",
      subtitle: "Denah Sekolah 3D interaktif, editor tata letak & Diorama Kecamatan.",
      meta: "3D & Editor Denah",
      cta: "Buka",
      status: "Aktif",
      active: true,
      icon: <MapPin className="w-6 h-6" />,
      watermark: <MapPin className="w-24 h-24" />,
      surfaceCls:
        "bg-gradient-to-br from-cyan-500/[0.14] via-[#121c30] to-[#0e1626]",
      iconBoxCls:
        "bg-gradient-to-br from-cyan-300 via-sky-500 to-teal-600 text-slate-950 shadow-lg shadow-cyan-500/25",
      borderHoverCls: "hover:border-cyan-400/60 hover:shadow-cyan-950/40",
      accentTextCls: "text-cyan-300",
      statusCls: "text-cyan-300 font-semibold",
    },
    {
      id: "refleksi",
      title: "Refleksi Mapel",
      subtitle: "Jurnal manual Wali Kelas, PAI, PJOK & Muatan Lokal semesteran.",
      meta: "Dalam Pengembangan",
      cta: "Pratinjau",
      status: "Segera Hadir",
      active: false,
      icon: <NotebookPen className="w-6 h-6" />,
      watermark: <NotebookPen className="w-24 h-24" />,
      surfaceCls: "bg-[#0f1728]/75 border-dashed",
      iconBoxCls: "bg-panel-alt border border-line text-muted",
      borderHoverCls: "hover:border-line hover:bg-panel/80",
      accentTextCls: "text-muted",
      statusCls: "text-muted/85 font-medium",
    },
  ];

  const renderTile = (tile: AppTile) => (
    <button
      key={tile.id}
      type="button"
      onClick={() => onNavigate(tile.id)}
      className={`group relative overflow-hidden text-left border border-line rounded-2xl p-5 flex flex-col min-h-[212px] surface-card transition duration-200 hover:-translate-y-1 hover:shadow-[0_18px_36px_rgba(2,6,23,0.5)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400/60 ${tile.surfaceCls} ${tile.borderHoverCls}`}
    >
      {/* Subtle decorative watermark icon */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -right-4 -bottom-4 -rotate-12 opacity-[0.045] transition duration-300 group-hover:opacity-[0.08] group-hover:scale-105 ${
          tile.active ? tile.accentTextCls : "text-slate-300"
        }`}
      >
        {tile.watermark}
      </div>

      {/* Top row: glowing icon square + quiet status */}
      <div className="relative z-10 flex items-start justify-between gap-3">
        <div
          className={`w-12 h-12 rounded-2xl grid place-items-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${tile.iconBoxCls}`}
        >
          {tile.icon}
        </div>
        <span className={`text-[11px] whitespace-nowrap pt-1 ${tile.statusCls}`}>
          {tile.status}
        </span>
      </div>

      {/* Title & description (consistent horizontal baseline across rows) */}
      <div className="relative z-10 mt-5 space-y-1.5">
        <h3 className="font-lentera font-bold text-[17px] text-white leading-snug tracking-tight">
          {tile.title}
        </h3>
        <p className="text-[12.5px] text-muted leading-relaxed line-clamp-2 min-h-[40px]">
          {tile.subtitle}
        </p>
      </div>

      {/* Footer action bar aligned at bottom */}
      <div className="relative z-10 mt-auto pt-4 border-t border-white/[0.06] flex items-center justify-between gap-2 text-xs">
        <span className="text-muted/90 font-medium truncate">{tile.meta}</span>
        <span
          className={`inline-flex items-center gap-1 font-semibold whitespace-nowrap shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 ${tile.accentTextCls}`}
        >
          <span>{tile.cta}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </span>
      </div>
    </button>
  );

  return (
    <div className="space-y-9 animate-rise max-w-[1180px] mx-auto">
      {/* Rich Editorial Welcome Hero with seamlessly blended Batik PGRI illustration & Live Metrics */}
      <section
        aria-label="Identitas Sekolah"
        className="relative overflow-hidden bg-gradient-to-br from-[#16233e] via-[#101a2f] to-[#0e1626] surface-elevated border border-line rounded-3xl"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-blue-400/70 to-transparent"
        />

        {/* Upper split zone */}
        <div className="relative grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px]">
          {/* Left: Greeting + School Identity + Primary Action */}
          <div className="relative z-10 p-6 sm:p-8 flex flex-col justify-center gap-5">
            <div className="flex items-start gap-4 min-w-0">
              {(safeLogoKiri || safeLogoKanan) ? (
                <div className="flex items-center gap-2 shrink-0 pt-0.5">
                  {safeLogoKiri && (
                    <img
                      src={safeLogoKiri}
                      alt="Logo Pemda"
                      className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl object-contain bg-white p-1.5 border border-white/20 shadow-md"
                    />
                  )}
                  {safeLogoKanan && (
                    <img
                      src={safeLogoKanan}
                      alt="Logo Sekolah"
                      className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl object-contain bg-white p-1.5 border border-white/20 shadow-md"
                    />
                  )}
                </div>
              ) : (
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-blue-500/25 to-sky-400/15 border border-sky-400/35 grid place-items-center text-sky-300 shadow-lg shadow-blue-950/50 shrink-0 mt-0.5">
                  <School className="w-6 h-6 sm:w-7 sm:h-7" />
                </div>
              )}

              <div className="min-w-0 space-y-1.5">
                <p className="text-xs text-muted font-medium">
                  Selamat datang,{" "}
                  <strong className="text-sky-300 font-semibold">{firstName}</strong>{" "}
                  <span aria-hidden="true" className="text-muted/60">·</span>{" "}
                  <span>{roleLabel}</span>
                </p>

                <h1 className="font-lentera font-extrabold text-2xl sm:text-[28px] text-white tracking-tight leading-tight text-balance">
                  {schoolName || "Lengkapi Profil Sekolah Anda"}
                </h1>

                <p className="text-xs sm:text-sm text-muted max-w-xl leading-relaxed">
                  {schoolName
                    ? [
                        identity.pemda.trim(),
                        identity.dinas.trim(),
                        identity.npsn.trim() && `NPSN ${identity.npsn.trim()}`,
                      ]
                        .filter(Boolean)
                        .join(" · ") || "Identitas sekolah siap dipakai di semua dokumen & laporan."
                    : "Atur nama sekolah, NPSN, KOP, dan tanda tangan sekali saja agar otomatis terpasang di semua dokumen Word, soal, dan rekap Excel."}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate("identitas")}
                className="h-10 px-5 rounded-xl bg-gradient-to-r from-[#2563eb] to-[#0ea5e9] hover:brightness-110 active:scale-[0.99] text-white font-semibold text-xs sm:text-sm inline-flex items-center gap-2 transition shadow-lg shadow-blue-600/25 whitespace-nowrap shrink-0"
              >
                <School className="w-4 h-4" />
                <span>{kopComplete ? "Ubah Identitas & KOP" : "Lengkapi Identitas Sekolah"}</span>
              </button>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                <span>
                  Kepsek:{" "}
                  <strong className="text-ink font-semibold">
                    {identity.kepsek.trim() || "Belum diatur"}
                  </strong>
                </span>
                <span aria-hidden="true" className="text-line hidden sm:inline">
                  |
                </span>
                <span>
                  Guru:{" "}
                  <strong className="text-ink font-semibold">
                    {identity.guru.trim() || user.displayName || "Belum diatur"}
                  </strong>
                </span>
              </div>
            </div>
          </div>

          {/* Right: Blended Batik PGRI illustration giving unmistakable teacher-portal identity */}
          {!heroImgFailed && (
            <div className="relative hidden lg:block min-h-[210px] overflow-hidden">
              <img
                src="/assets/aistudio/guru-pgri_545f3def.jpg"
                alt="Ilustrasi guru Indonesia berseragam Korpri, PNS, dan batik PGRI"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="w-full h-full object-cover object-[center_20%] block opacity-85"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#101a2f] via-[#101a2f]/45 to-transparent"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0e1626]/80 via-transparent to-[#0e1626]/30"
              />
            </div>
          )}
        </div>

        {/* Integrated compact stats & active term strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-line/70 border-t border-line/75 bg-[#0c1424]/65">
          <button
            type="button"
            onClick={() => onNavigate("generator")}
            className="px-5 py-3.5 text-left hover:bg-white/[0.03] transition flex items-center gap-3 min-w-0"
          >
            <span className="w-8 h-8 rounded-lg bg-lime-400/15 text-lime-300 grid place-items-center shrink-0">
              <BookOpenCheck className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="text-[11px] text-muted truncate">Perangkat Ajar</div>
              <div className="text-sm font-bold text-white tabular-nums truncate">
                {doneDocsCount} selesai{" "}
                <span className="text-xs font-normal text-muted">· {draftCount} draft</span>
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate("soal")}
            className="px-5 py-3.5 text-left hover:bg-white/[0.03] transition flex items-center gap-3 min-w-0"
          >
            <span className="w-8 h-8 rounded-lg bg-sky-400/15 text-sky-300 grid place-items-center shrink-0">
              <ClipboardList className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="text-[11px] text-muted truncate">Bank Soal &amp; CBT</div>
              <div className="text-sm font-bold text-white tabular-nums truncate">
                {soalCount} paket{" "}
                <span className="text-xs font-normal text-muted">tersimpan</span>
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate("materi")}
            className="px-5 py-3.5 text-left hover:bg-white/[0.03] transition flex items-center gap-3 min-w-0"
          >
            <span className="w-8 h-8 rounded-lg bg-amber-400/15 text-amber-300 grid place-items-center shrink-0">
              <Presentation className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="text-[11px] text-muted truncate">Materi Interaktif</div>
              <div className="text-sm font-bold text-white tabular-nums truncate">
                {materiCount} materi{" "}
                <span className="text-xs font-normal text-muted">tersimpan</span>
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate("identitas")}
            className="px-5 py-3.5 text-left hover:bg-white/[0.03] transition flex items-center gap-3 min-w-0"
          >
            <span className="w-8 h-8 rounded-lg bg-violet-400/15 text-violet-300 grid place-items-center shrink-0">
              <CalendarDays className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="text-[11px] text-muted truncate">Tahun Ajaran</div>
              <div className="text-sm font-bold text-white tabular-nums truncate">
                {termLabel || "Belum diatur"}
              </div>
            </div>
          </button>
        </div>
      </section>

      {/* Group 1: Pembelajaran & Kelas (4 balanced rich gradient cards) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 px-0.5">
          <h2 className="font-lentera font-bold text-lg text-white tracking-tight">
            Pembelajaran &amp; Kelas
          </h2>
          <p className="text-xs text-muted">
            Perangkat ajar, evaluasi CBT, materi presentasi &amp; game kelas
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {learningTiles.map(renderTile)}
        </div>
      </section>

      {/* Group 2: Mapel Khusus & Manajemen (3 balanced columns for leadership, 2 for guru) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 px-0.5">
          <h2 className="font-lentera font-bold text-lg text-white tracking-tight">
            Mapel Khusus &amp; Manajemen
          </h2>
          <p className="text-xs text-muted">
            {canAccessKepsek
              ? "Ruang PJOK, administrasi Kepala Sekolah & refleksi mapel"
              : "Ruang khusus mata pelajaran & jurnal refleksi guru"}
          </p>
        </div>

        <div
          className={`grid grid-cols-1 sm:grid-cols-2 gap-4 ${
            canAccessKepsek ? "lg:grid-cols-3" : "lg:grid-cols-2"
          }`}
        >
          {specialTiles.map(renderTile)}
        </div>
      </section>
    </div>
  );
};
