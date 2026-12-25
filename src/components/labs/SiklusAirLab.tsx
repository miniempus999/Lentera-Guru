import React, { useState } from "react";
import { CloudRain, Droplets, Sun, Trees } from "lucide-react";

type StageId = "evaporasi" | "kondensasi" | "presipitasi" | "infiltrasi";

const STAGES: Array<{
  id: StageId;
  step: number;
  title: string;
  subtitle: string;
  description: string;
  example: string;
  color: string;
}> = [
  {
    id: "evaporasi",
    step: 1,
    title: "Evaporasi (Penguapan)",
    subtitle: "Air laut/sungai menguap ke udara",
    description:
      "Sinar Matahari memanaskan air di laut, danau, dan sungai. Air berubah wujud menjadi uap air yang ringan lalu naik ke langit.",
    example: "Contoh di rumah: air jemuran yang basah lama-lama menjadi kering saat dijemur.",
    color: "#f59e0b",
  },
  {
    id: "kondensasi",
    step: 2,
    title: "Kondensasi (Pengembunan)",
    subtitle: "Uap air berubah menjadi awan",
    description:
      "Di langit yang tinggi dan dingin, uap air berkumpul dan berubah menjadi titik-titik air sangat kecil yang membentuk awan putih atau mendung.",
    example: "Contoh di rumah: titik air di bagian luar gelas yang berisi air es.",
    color: "#0ea5e9",
  },
  {
    id: "presipitasi",
    step: 3,
    title: "Presipitasi (Turun Hujan)",
    subtitle: "Titik air di awan jatuh ke bumi",
    description:
      "Saat awan sudah penuh titik air dan terasa berat, air turun kembali ke permukaan bumi sebagai hujan.",
    example: "Hujan sangat bermanfaat menyiram tanaman dan mengisi kembali sungai serta sumur.",
    color: "#2563eb",
  },
  {
    id: "infiltrasi",
    step: 4,
    title: "Infiltrasi (Penyerapan & Aliran)",
    subtitle: "Air meresap ke tanah & kembali ke laut",
    description:
      "Air hujan meresap ke dalam tanah menjadi air tanah dan sebagian mengalir lewat sungai kembali menuju laut. Siklus pun berulang terus!",
    example: "Menanam pohon membantu akar menyerap air hujan agar tidak terjadi banjir.",
    color: "#10b981",
  },
];

export const SiklusAirLab: React.FC = () => {
  const [active, setActive] = useState<StageId>("evaporasi");
  const info = STAGES.find((s) => s.id === active) || STAGES[0];

  return (
    <div className="rounded-3xl bg-gradient-to-b from-[#e0f2fe] via-[#f0f9ff] to-[#ecfdf5] border border-sky-200 overflow-hidden p-4 sm:p-6 space-y-4 text-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#0284c7]">
            Simulasi Interaktif IPAS
          </div>
          <h3 className="font-lentera font-extrabold text-lg text-slate-900">
            Siklus Air — Klik Setiap Tahap
          </h3>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {STAGES.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setActive(st.id)}
              className={`h-8 px-3 rounded-full text-xs font-bold transition ${
                active === st.id
                  ? "bg-[#0284c7] text-white shadow-sm"
                  : "bg-white border border-sky-200 text-slate-700 hover:bg-sky-50"
              }`}
            >
              {st.step}. {st.title.split(" ")[0]}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Diagram */}
      <div className="relative bg-white/80 border border-sky-200 rounded-2xl overflow-hidden">
        <svg viewBox="0 0 800 320" className="w-full h-auto block">
          <defs>
            <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#bae6fd" />
              <stop offset="100%" stopColor="#f0f9ff" />
            </linearGradient>
            <linearGradient id="seaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0ea5e9" />
              <stop offset="100%" stopColor="#0369a1" />
            </linearGradient>
          </defs>

          <rect x="0" y="0" width="800" height="320" fill="url(#skyGrad)" />

          {/* Sun */}
          <g onClick={() => setActive("evaporasi")} className="cursor-pointer">
            <circle
              cx="110"
              cy="76"
              r={active === "evaporasi" ? 46 : 38}
              fill="#fde047"
              opacity="0.45"
            />
            <circle cx="110" cy="76" r="30" fill="#facc15" stroke="#f59e0b" strokeWidth="3" />
          </g>

          {/* Mountain & Land */}
          <polygon points="390,235 545,95 660,175 800,145 800,320 390,320" fill="#65a30d" />
          <polygon points="505,132 545,95 588,125 560,142 532,128" fill="#cbd5e1" />
          <rect x="350" y="232" width="450" height="88" fill="#78350f" opacity="0.2" />

          {/* Sea */}
          <path d="M0,232 Q95,218 190,232 T395,232 L395,320 L0,320 Z" fill="url(#seaGrad)" />

          {/* River flowing back to sea */}
          <path
            d="M555,198 Q505,220 465,224 T380,242"
            fill="none"
            stroke="#38bdf8"
            strokeWidth={active === "infiltrasi" ? 16 : 11}
            strokeLinecap="round"
          />

          {/* Trees */}
          <g onClick={() => setActive("infiltrasi")} className="cursor-pointer">
            <rect x="652" y="176" width="8" height="24" fill="#713f12" />
            <circle cx="656" cy="166" r="18" fill="#15803d" />
            <rect x="710" y="166" width="9" height="28" fill="#713f12" />
            <circle cx="714" cy="154" r="22" fill="#16a34a" />
          </g>

          {/* Evaporation Arrows */}
          <g
            onClick={() => setActive("evaporasi")}
            className="cursor-pointer"
            opacity={active === "evaporasi" ? 1 : 0.65}
          >
            {[135, 195, 255].map((x) => (
              <path
                key={x}
                d={`M${x},218 Q${x - 10},185 ${x + 8},158 T${x},118`}
                fill="none"
                stroke="#f59e0b"
                strokeWidth={active === "evaporasi" ? 5 : 3}
                strokeDasharray="8 6"
                strokeLinecap="round"
              />
            ))}
            <rect x="112" y="180" width="160" height="28" rx="14" fill="#ffffff" stroke="#f59e0b" strokeWidth="2" />
            <text x="192" y="199" textAnchor="middle" fontSize="13" fontWeight="700" fill="#b45309">
              1. Evaporasi ↑
            </text>
          </g>

          {/* Cloud (Kondensasi) */}
          <g
            onClick={() => setActive("kondensasi")}
            className="cursor-pointer"
          >
            <g transform="translate(300, 48)">
              <circle cx="38" cy="40" r="28" fill={active === "kondensasi" ? "#bae6fd" : "#ffffff"} stroke="#0ea5e9" strokeWidth={active === "kondensasi" ? 4 : 2} />
              <circle cx="72" cy="28" r="34" fill={active === "kondensasi" ? "#bae6fd" : "#ffffff"} stroke="#0ea5e9" strokeWidth={active === "kondensasi" ? 4 : 2} />
              <circle cx="110" cy="40" r="26" fill={active === "kondensasi" ? "#bae6fd" : "#ffffff"} stroke="#0ea5e9" strokeWidth={active === "kondensasi" ? 4 : 2} />
              <rect x="34" y="34" width="76" height="32" fill={active === "kondensasi" ? "#bae6fd" : "#ffffff"} />
              <text x="72" y="50" textAnchor="middle" fontSize="13" fontWeight="700" fill="#0369a1">
                2. Kondensasi
              </text>
            </g>
          </g>

          {/* Rain Cloud (Presipitasi) */}
          <g onClick={() => setActive("presipitasi")} className="cursor-pointer">
            <g transform="translate(515, 32)">
              <circle cx="36" cy="36" r="26" fill={active === "presipitasi" ? "#93c5fd" : "#cbd5e1"} stroke="#2563eb" strokeWidth={active === "presipitasi" ? 4 : 2} />
              <circle cx="68" cy="24" r="31" fill={active === "presipitasi" ? "#93c5fd" : "#cbd5e1"} stroke="#2563eb" strokeWidth={active === "presipitasi" ? 4 : 2} />
              <circle cx="102" cy="36" r="24" fill={active === "presipitasi" ? "#93c5fd" : "#cbd5e1"} stroke="#2563eb" strokeWidth={active === "presipitasi" ? 4 : 2} />
              <text x="68" y="42" textAnchor="middle" fontSize="12" fontWeight="700" fill="#1e3a8a">
                3. Presipitasi ↓
              </text>
            </g>
            {[545, 570, 595, 620].map((x, idx) => (
              <line
                key={x}
                x1={x}
                y1={92 + (idx % 2) * 8}
                x2={x - 6}
                y2={132 + (idx % 2) * 14}
                stroke="#2563eb"
                strokeWidth={active === "presipitasi" ? 4.5 : 3}
                strokeLinecap="round"
                opacity={active === "presipitasi" ? 1 : 0.7}
              />
            ))}
          </g>

          {/* Infiltration Badge */}
          <g onClick={() => setActive("infiltrasi")} className="cursor-pointer">
            <rect x="440" y="254" width="184" height="30" rx="15" fill="#ffffff" stroke="#10b981" strokeWidth="2.5" />
            <text x="532" y="274" textAnchor="middle" fontSize="13" fontWeight="700" fill="#047857">
              ← 4. Infiltrasi &amp; Sungai
            </text>
          </g>
        </svg>
      </div>

      {/* Stage Explanation Card */}
      <div className="bg-white border-2 rounded-2xl p-4 sm:p-5 flex items-start gap-3.5 shadow-sm" style={{ borderColor: info.color }}>
        <div
          className="w-11 h-11 rounded-xl text-white grid place-items-center shrink-0"
          style={{ backgroundColor: info.color }}
        >
          {info.id === "evaporasi" ? (
            <Sun className="w-6 h-6" />
          ) : info.id === "kondensasi" ? (
            <Droplets className="w-6 h-6" />
          ) : info.id === "presipitasi" ? (
            <CloudRain className="w-6 h-6" />
          ) : (
            <Trees className="w-6 h-6" />
          )}
        </div>
        <div className="space-y-1">
          <div className="font-lentera font-extrabold text-base text-slate-900">
            Tahap {info.step}: {info.title}
          </div>
          <p className="text-sm text-slate-700 leading-relaxed">{info.description}</p>
          <p className="text-xs font-semibold text-slate-500 pt-0.5">{info.example}</p>
        </div>
      </div>
    </div>
  );
};
