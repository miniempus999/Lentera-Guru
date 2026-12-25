import React from "react";
import {
  ArrowLeft,
  ArrowRight,
  Gamepad2,
  NotebookPen,
} from "lucide-react";

export type UpcomingModuleId = "game" | "refleksi";

interface ModulePreviewSectionProps {
  moduleId: UpcomingModuleId;
  onBackDashboard: () => void;
  onGoGenerator: () => void;
}

const MODULE_INFO: Record<
  UpcomingModuleId,
  {
    index: string;
    title: string;
    tagline: string;
    summary: string;
    scope: string;
    icon: React.ReactNode;
    accentClass: string;
    highlights: string[];
  }
> = {
  game: {
    index: "04",
    title: "Game Interaktif",
    tagline: "Belajar Sambil Bermain di Semua Mapel",
    summary:
      "Kumpulan permainan edukatif yang isinya otomatis terisi dari topik pelajaran atau bank soal guru — cocok untuk ice breaking, penguatan materi, dan kerja kelompok di kelas.",
    scope: "Semua Mapel · Wali Kelas, PAI & PJOK",
    icon: <Gamepad2 className="w-6 h-6" />,
    accentClass: "text-lime-brand",
    highlights: [
      "Beberapa template game siap pakai: Kuis Cepat, Cocok Pasangan, Susun Kata/Angka, dan Roda Pertanyaan.",
      "Satu klik ubah mapel & kelas — tidak perlu membuat game satu per satu secara manual.",
      "Cocok dimainkan bersama di depan kelas menggunakan layar sentuh, laptop, atau proyektor.",
      "Terhubung langsung dengan topik dari perangkat ajar dan bank soal.",
    ],
  },
  refleksi: {
    index: "05",
    title: "Refleksi per Mapel",
    tagline: "Jurnal Autentik untuk Wali Kelas, PAI & PJOK",
    summary:
      "Dirancang agar guru tetap menuliskan materi sesuai pelaksanaan nyata di kelas, sementara LENTERA GURU membantu merapikannya menjadi lembar refleksi dan tindak lanjut siap cetak.",
    scope: "Wali Kelas · Guru PAI · Guru PJOK · Mulok",
    icon: <NotebookPen className="w-6 h-6" />,
    accentClass: "text-amber-300",
    highlights: [
      "Daftar mapel bawaan SD lengkap (termasuk PAI, PJOK, B. Inggris) plus tambah mapel Mulok sendiri.",
      "Kolom materi/topik diisi manual oleh wali kelas atau guru mapel agar sesuai kondisi kelas masing-masing.",
      "Input cepat poin ketercapaian, kendala siswa, suasana belajar, dan rencana tindak lanjut.",
      "Dirapikan menjadi jurnal refleksi siap cetak dengan KOP sekolah dan arsip Drive pribadi.",
    ],
  },
};

export const ModulePreviewSection: React.FC<ModulePreviewSectionProps> = ({
  moduleId,
  onBackDashboard,
  onGoGenerator,
}) => {
  const info = MODULE_INFO[moduleId];

  return (
    <div className="space-y-6 animate-rise max-w-[920px]">
      <button
        type="button"
        onClick={onBackDashboard}
        className="inline-flex items-center gap-2 text-xs font-semibold text-muted hover:text-ink transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Kembali ke Dashboard</span>
      </button>

      <section className="bg-panel border border-line rounded-3xl p-6 sm:p-9 space-y-6">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
            <span className={`font-mono tabular-nums font-semibold ${info.accentClass}`}>
              {info.index}
            </span>
            <span aria-hidden="true">·</span>
            <span>Segera Hadir</span>
            <span aria-hidden="true">·</span>
            <span>{info.scope}</span>
          </div>

          <div className="flex items-center gap-3">
            <span className={info.accentClass}>{info.icon}</span>
            <h1 className="font-lentera font-extrabold text-2xl sm:text-3xl text-white tracking-tight">
              {info.title}
            </h1>
          </div>

          <p className="text-sm font-semibold text-ink">{info.tagline}</p>
          <p className="text-sm text-muted leading-relaxed max-w-2xl">{info.summary}</p>
        </div>

        <div className="pt-5 border-t border-line space-y-3">
          <h2 className="text-xs font-bold tracking-[0.12em] uppercase text-muted">
            Rencana Fitur Utama
          </h2>
          <ul className="space-y-2.5 text-sm text-[#cbd5e1] leading-relaxed">
            {info.highlights.map((item) => (
              <li key={item} className="flex items-start gap-3">
                <span className={`mt-2 w-1.5 h-1.5 rounded-full bg-current shrink-0 ${info.accentClass}`} aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="pt-5 border-t border-line flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onBackDashboard}
            className="h-10 px-5 rounded-full bg-panel-alt border border-line hover:border-amber-400/60 text-xs font-semibold text-ink transition whitespace-nowrap"
          >
            Kembali ke Dashboard
          </button>
          <button
            type="button"
            onClick={onGoGenerator}
            className="h-10 px-5 rounded-full bg-lime-brand text-obsidian font-bold text-xs inline-flex items-center gap-1.5 hover:brightness-105 transition whitespace-nowrap"
          >
            <span>Gunakan Perangkat Ajar</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>
    </div>
  );
};
