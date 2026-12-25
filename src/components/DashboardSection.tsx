import React from "react";
import {
  BookOpenCheck,
  ClipboardList,
  Gamepad2,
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
  status: string;
  active: boolean;
  icon: React.ReactNode;
  iconBoxCls: string;
  borderHoverCls: string;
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
  const firstName = (user.displayName || user.username || "Bapak/Ibu Guru")
    .trim()
    .split(/\s+/)[0];
  const doneDocsCount = Object.values(docs).filter((d) => d.status === "done").length;
  const kopComplete = Boolean(identity.sekolah.trim() && identity.guru.trim());
  const safeLogoKiri = safeImageDataUrl(images.logo_kiri);
  const safeLogoKanan = safeImageDataUrl(images.logo_kanan);

  const termLabel = [identity.semester && `Semester ${identity.semester}`, identity.tahun]
    .filter(Boolean)
    .join(" ");

  const tiles: AppTile[] = [
    {
      id: "generator",
      title: "Perangkat Ajar",
      subtitle:
        doneDocsCount > 0 || draftCount > 0
          ? `${doneDocsCount} selesai · ${draftCount} draft tersimpan`
          : "14 dokumen Kurikulum Merdeka siap cetak",
      status: "Aktif",
      active: true,
      icon: <BookOpenCheck className="w-7 h-7" />,
      iconBoxCls: "bg-lime-brand text-obsidian shadow-[0_8px_24px_rgba(182,242,58,0.22)]",
      borderHoverCls: "hover:border-lime-brand",
      statusCls: "text-lime-brand font-semibold",
    },
    {
      id: "soal",
      title: "Bank Soal",
      subtitle:
        soalCount > 0
          ? `${soalCount} paket tersimpan · Harian, STS, SAS, TKA & CBT`
          : "Harian, STS, SAS, TKA & Simulasi CBT · Kelas 1–6",
      status: "Aktif",
      active: true,
      icon: <ClipboardList className="w-7 h-7" />,
      iconBoxCls: "bg-sky-brand text-obsidian shadow-[0_8px_24px_rgba(92,194,242,0.24)]",
      borderHoverCls: "hover:border-sky-brand",
      statusCls: "text-sky-brand font-semibold",
    },
    {
      id: "materi",
      title: "Materi Interaktif",
      subtitle:
        materiCount > 0
          ? `${materiCount} materi tersimpan · Slide, Avatar Guru & Lab 3D`
          : "Slide ajar, Avatar Guru bersuara & Lab 3D/Interaktif",
      status: "Aktif",
      active: true,
      icon: <Presentation className="w-7 h-7" />,
      iconBoxCls: "bg-amber-brand text-obsidian shadow-[0_8px_24px_rgba(245,158,11,0.24)]",
      borderHoverCls: "hover:border-amber-brand",
      statusCls: "text-amber-brand font-semibold",
    },
    {
      id: "game",
      title: "Game Interaktif",
      subtitle: "Kuis cepat, cocok kartu & roda pertanyaan",
      status: "Segera Hadir",
      active: false,
      icon: <Gamepad2 className="w-7 h-7" />,
      iconBoxCls: "bg-lime-brand/12 text-lime-brand border border-lime-brand/25",
      borderHoverCls: "hover:border-lime-brand/55",
      statusCls: "text-muted",
    },
    {
      id: "refleksi",
      title: "Refleksi Mapel",
      subtitle: "Jurnal manual Wali Kelas, PAI, PJOK & Mulok",
      status: "Segera Hadir",
      active: false,
      icon: <NotebookPen className="w-7 h-7" />,
      iconBoxCls: "bg-amber-300/15 text-amber-300 border border-amber-300/30",
      borderHoverCls: "hover:border-amber-300/60",
      statusCls: "text-muted",
    },
  ];

  return (
    <div className="space-y-8 animate-rise max-w-[1160px] mx-auto">
      {/* Compact Greeting + School Identity Strip */}
      <section
        aria-label="Identitas Sekolah"
        className="bg-panel border border-line rounded-3xl p-5 sm:p-7 space-y-5"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-line">
          <div className="flex items-center gap-4 min-w-0">
            <div className="flex items-center gap-2 shrink-0">
              {safeLogoKiri && (
                <img
                  src={safeLogoKiri}
                  alt="Logo Pemda"
                  className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl object-contain bg-white p-1 border border-line"
                />
              )}
              {safeLogoKanan ? (
                <img
                  src={safeLogoKanan}
                  alt="Logo Sekolah"
                  className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl object-contain bg-white p-1 border border-line"
                />
              ) : !safeLogoKiri ? (
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-panel-alt border border-line grid place-items-center text-amber-300 shrink-0">
                  <School className="w-6 h-6" />
                </div>
              ) : null}
            </div>

            <div className="min-w-0">
              <p className="text-xs text-muted">
                Selamat datang,{" "}
                <strong className="text-amber-300 font-semibold">{firstName}</strong>
              </p>
              <h1 className="font-lentera font-extrabold text-xl sm:text-2xl text-white tracking-tight truncate mt-0.5">
                {identity.sekolah.trim() || "Nama Sekolah Belum Diisi"}
              </h1>
              {(identity.pemda.trim() || identity.dinas.trim()) && (
                <p className="text-xs text-muted truncate mt-0.5">
                  {[identity.pemda.trim(), identity.dinas.trim()].filter(Boolean).join(" · ")}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate("identitas")}
            className="h-10 px-4 rounded-full bg-panel-alt border border-line hover:border-amber-400/60 text-xs font-semibold text-ink inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0 self-start md:self-auto"
          >
            <School className="w-3.5 h-3.5 text-amber-300" />
            <span>{kopComplete ? "Ubah Identitas" : "Lengkapi Identitas"}</span>
          </button>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-4 text-sm">
          <div>
            <dt className="text-xs text-muted">NPSN &amp; Alamat</dt>
            <dd className="text-ink font-medium mt-0.5 leading-snug">
              <span className="font-mono tabular-nums">
                {identity.npsn.trim() ? `NPSN ${identity.npsn.trim()}` : "NPSN belum diisi"}
              </span>
              {identity.alamat.trim() && (
                <span className="block text-xs text-muted font-normal mt-0.5">
                  {identity.alamat.trim()}
                </span>
              )}
            </dd>
          </div>

          <div>
            <dt className="text-xs text-muted">Kepala Sekolah</dt>
            <dd className="text-ink font-medium mt-0.5 leading-snug">
              {identity.kepsek.trim() || "Belum diisi"}
              <span className="block text-xs text-muted font-mono tabular-nums font-normal mt-0.5">
                NIP. {identity.nip_kepsek.trim() || "-"}
              </span>
            </dd>
          </div>

          <div>
            <dt className="text-xs text-muted">Guru / Penyusun</dt>
            <dd className="text-ink font-medium mt-0.5 leading-snug">
              {identity.guru.trim() || user.displayName || "Belum diisi"}
              <span className="block text-xs text-muted font-mono tabular-nums font-normal mt-0.5">
                NIP. {identity.nip_guru.trim() || "-"}
              </span>
            </dd>
          </div>

          <div>
            <dt className="text-xs text-muted">Tahun Ajaran &amp; Kota</dt>
            <dd className="text-ink font-medium mt-0.5 leading-snug">
              {termLabel || "Belum diisi"}
              {(identity.kota.trim() || identity.tanggal.trim()) && (
                <span className="block text-xs text-muted font-normal mt-0.5">
                  {[identity.kota.trim(), identity.tanggal.trim()].filter(Boolean).join(", ")}
                </span>
              )}
            </dd>
          </div>
        </dl>
      </section>

      {/* App Launcher Grid (Kotak-kotak Aplikasi) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
          <h2 className="font-lentera font-bold text-lg sm:text-xl text-white">
            Pilih Aplikasi
          </h2>
          <p className="text-xs text-muted">
            Klik salah satu kotak untuk membuka ruang kerjanya
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {tiles.map((tile) => (
            <button
              key={tile.id}
              type="button"
              onClick={() => onNavigate(tile.id)}
              className={`group text-left bg-panel border rounded-3xl p-5 sm:p-6 flex flex-col justify-between min-h-[192px] sm:min-h-[208px] transition duration-200 hover:-translate-y-0.5 ${
                tile.id === "generator"
                  ? "border-lime-brand/50"
                  : tile.id === "soal"
                    ? "border-sky-brand/50"
                    : tile.id === "materi"
                      ? "border-amber-brand/50"
                      : "border-line"
              } ${tile.borderHoverCls}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div
                  className={`w-14 h-14 rounded-2xl grid place-items-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${tile.iconBoxCls}`}
                >
                  {tile.icon}
                </div>
              </div>

              <div className="mt-5 space-y-1.5">
                <div className={`text-[11px] ${tile.statusCls}`}>{tile.status}</div>
                <h3 className="font-lentera font-bold text-base sm:text-lg text-white leading-snug group-hover:text-amber-200 transition-colors">
                  {tile.title}
                </h3>
                <p className="text-xs text-muted leading-relaxed line-clamp-2">
                  {tile.subtitle}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
