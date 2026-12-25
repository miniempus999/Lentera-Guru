import React, { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";

interface WuduStep {
  step: number;
  title: string;
  status: "Rukun" | "Sunnah";
  times: string;
  desc: string;
}

const WUDU_STEPS: WuduStep[] = [
  { step: 1, title: "Membaca Niat", status: "Rukun", times: "1×", desc: "Berniat wudu di dalam hati karena Allah SWT saat mulai membasuh wajah." },
  { step: 2, title: "Membasuh Telapak Tangan", status: "Sunnah", times: "3×", desc: "Basuh kedua telapak tangan hingga pergelangan sambil membersihkan sela jari." },
  { step: 3, title: "Berkumur-kumur", status: "Sunnah", times: "3×", desc: "Bersihkan rongga mulut menggunakan air bersih lalu buang." },
  { step: 4, title: "Membersihkan Lubang Hidung", status: "Sunnah", times: "3×", desc: "Hirup sedikit air ke hidung lalu keluarkan perlahan agar hidung bersih." },
  { step: 5, title: "Membasuh Seluruh Wajah", status: "Rukun", times: "3×", desc: "Ratakan air dari tempat tumbuh rambut dahi hingga dagu, dan dari telinga ke telinga." },
  { step: 6, title: "Membasuh Tangan sampai Siku", status: "Rukun", times: "3×", desc: "Basuh tangan kanan terlebih dahulu sampai siku, kemudian tangan kiri." },
  { step: 7, title: "Mengusap Sebagian Kepala", status: "Rukun", times: "3×", desc: "Usap bagian kepala atau rambut dengan tangan yang dibasahi air bersih." },
  { step: 8, title: "Mengusap Kedua Telinga", status: "Sunnah", times: "3×", desc: "Usap bagian dalam dan luar telinga kanan serta kiri secara perlahan." },
  { step: 9, title: "Membasuh Kaki sampai Mata Kaki", status: "Rukun", times: "3×", desc: "Dahulukan kaki kanan lalu kaki kiri hingga melewati mata kaki serta sela jari." },
  { step: 10, title: "Tertib & Doa Sesudah Wudu", status: "Rukun", times: "1×", desc: "Seluruh urutan dilakukan berurutan (tertib), lalu ditutup dengan doa sesudah wudu." },
];

export const UrutanWuduLab: React.FC = () => {
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;
    const t = window.setInterval(() => {
      setIdx((prev) => (prev + 1) % WUDU_STEPS.length);
    }, 2800);
    return () => window.clearInterval(t);
  }, [playing]);

  const active = WUDU_STEPS[idx];
  const progressPct = Math.round(((idx + 1) / WUDU_STEPS.length) * 100);

  return (
    <div className="space-y-4 text-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-extrabold text-emerald-900">
          Langkah {active.step} dari {WUDU_STEPS.length} · Hemat air saat praktik!
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="h-8 px-3 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1 transition"
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{playing ? "Jeda" : "Putar Urutan"}</span>
          </button>
          <button
            type="button"
            onClick={() => setIdx((i) => Math.max(0, i - 1))}
            disabled={idx === 0}
            className="h-8 w-8 rounded-full bg-slate-100 border border-slate-200 grid place-items-center disabled:opacity-40"
            aria-label="Langkah sebelumnya"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setIdx((i) => Math.min(WUDU_STEPS.length - 1, i + 1))}
            disabled={idx >= WUDU_STEPS.length - 1}
            className="h-8 w-8 rounded-full bg-slate-100 border border-slate-200 grid place-items-center disabled:opacity-40"
            aria-label="Langkah berikutnya"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Animated Progress Bar */}
      <div className="h-2.5 w-full rounded-full bg-emerald-100 overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-500 rounded-full"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* 10 Step Pills */}
      <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
        {WUDU_STEPS.map((st, i) => {
          const isCurrent = i === idx;
          const isRukun = st.status === "Rukun";
          return (
            <button
              key={st.step}
              type="button"
              onClick={() => {
                setPlaying(false);
                setIdx(i);
              }}
              className={`h-10 rounded-xl border-2 text-xs font-extrabold transition ${
                isCurrent
                  ? "bg-emerald-600 border-emerald-700 text-white scale-105 shadow-md"
                  : isRukun
                    ? "bg-emerald-50 border-emerald-300 text-emerald-900 hover:bg-emerald-100"
                    : "bg-sky-50 border-sky-200 text-sky-900 hover:bg-sky-100"
              }`}
              title={st.title}
            >
              {st.step}
            </button>
          );
        })}
      </div>

      {/* Active Step Card */}
      <div
        key={active.step}
        className="rounded-3xl bg-gradient-to-br from-emerald-50 via-white to-sky-50 border-2 border-emerald-200 p-5 space-y-2 animate-slide-enter"
      >
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold text-white ${
              active.status === "Rukun" ? "bg-emerald-600" : "bg-sky-600"
            }`}
          >
            {active.status}
          </span>
          <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[11px] font-bold">
            Diulang {active.times}
          </span>
        </div>
        <h3 className="text-lg sm:text-xl font-extrabold text-[#0b1f3a]">
          {active.step}. {active.title}
        </h3>
        <p className="text-xs sm:text-sm text-slate-800 leading-relaxed">{active.desc}</p>
      </div>

      <div className="flex flex-wrap gap-3 text-[11px] font-semibold text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-emerald-200 border border-emerald-400" />
          Hijau = Rukun (Wajib)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-sky-100 border border-sky-300" />
          Biru = Sunnah (Menyempurnakan)
        </span>
      </div>
    </div>
  );
};
