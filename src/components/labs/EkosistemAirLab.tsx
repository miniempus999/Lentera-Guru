import React, { useState } from "react";
import { AlertTriangle, Droplets, Leaf, RotateCcw, Sun } from "lucide-react";

type FilterMode = "semua" | "biotik" | "abiotik";
type WaterPartId =
  | "matahari"
  | "air"
  | "batu"
  | "teratai"
  | "katak"
  | "capung"
  | "ikan"
  | "tumbuhan_air"
  | "udang_sungai";

interface WaterComponent {
  id: WaterPartId;
  name: string;
  category: "biotik" | "abiotik";
  role: string;
  description: string;
  pollutedEffect: string;
  color: string;
}

const WATER_COMPONENTS: WaterComponent[] = [
  {
    id: "matahari",
    name: "Cahaya Matahari",
    category: "abiotik",
    role: "Sumber Energi",
    description:
      "Menyinari permukaan air dan menembus ke dalam kolam/sungai agar tumbuhan air dapat melakukan fotosintesis dan menjaga suhu air hangat.",
    pollutedEffect: "Sampah dan lumpur tebal menghalangi cahaya masuk ke dasar air.",
    color: "#f59e0b",
  },
  {
    id: "air",
    name: "Air & Oksigen Terlarut",
    category: "abiotik",
    role: "Habitat Utama",
    description:
      "Tempat hidup seluruh makhluk air. Di dalam air terdapat oksigen terlarut yang dihirup ikan dan hewan air melalui insang.",
    pollutedEffect: "Limbah membuat air keruh, berbau, dan kadar oksigen menurun drastis.",
    color: "#0284c7",
  },
  {
    id: "batu",
    name: "Batu, Pasir & Lumpur",
    category: "abiotik",
    role: "Dasar Perairan",
    description:
      "Menjadi tempat menempel akar tumbuhan air, tempat berlindung udang atau ikan kecil, serta menjaga kejernihan alami.",
    pollutedEffect: "Tertutup endapan plastik dan lumpur limbah rumah tangga.",
    color: "#64748b",
  },
  {
    id: "teratai",
    name: "Bunga Teratai",
    category: "biotik",
    role: "Produsen",
    description:
      "Tumbuhan air berdaun lebar yang mengapung di permukaan. Daunnya lebar agar mudah menyerap sinar Matahari dan membantu mengapung.",
    pollutedEffect: "Pertumbuhan terhambat dan daun menguning terkena limbah sabun/minyak.",
    color: "#db2777",
  },
  {
    id: "tumbuhan_air",
    name: "Tumbuhan Air (Hydrilla/Ganggang)",
    category: "biotik",
    role: "Produsen Penghasil Oksigen",
    description:
      "Hidup di dalam air, menghasilkan makanan sendiri lewat fotosintesis sekaligus melepaskan gelembung oksigen untuk ikan.",
    pollutedEffect: "Cahaya terhalang sehingga tanaman mati dan tidak menghasilkan oksigen.",
    color: "#15803d",
  },
  {
    id: "ikan",
    name: "Ikan Air Tawar",
    category: "biotik",
    role: "Konsumen",
    description:
      "Berenang menggunakan sirip dan bernapas memakai insang. Memakan tumbuhan air, jentik nyamuk, atau udang kecil.",
    pollutedEffect: "Kesulitan bernapas karena insang tertutup kotoran & kekurangan oksigen.",
    color: "#ea580c",
  },
  {
    id: "udang_sungai",
    name: "Udang / Siput Air",
    category: "biotik",
    role: "Konsumen & Pembersih",
    description:
      "Bergerak di dasar perairan memakan sisa daun dan lumut sehingga membantu menjaga air tetap bersih.",
    pollutedEffect: "Paling cepat terdampak racun limbah di dasar perairan.",
    color: "#dc2626",
  },
  {
    id: "katak",
    name: "Katak",
    category: "biotik",
    role: "Amfibi (Konsumen)",
    description:
      "Dapat hidup di air maupun di darat. Hinggap di daun teratai untuk menangkap serangga seperti capung atau nyamuk.",
    pollutedEffect: "Kulit katak sangat peka terhadap bahan kimia dalam air tercemar.",
    color: "#16a34a",
  },
  {
    id: "capung",
    name: "Capung",
    category: "biotik",
    role: "Konsumen Udara Sekitar Air",
    description:
      "Terbang di atas permukaan air mencari makan dan meletakkan telurnya di air yang bersih (penanda air sehat).",
    pollutedEffect: "Menjauh dari kolam kotor karena tidak cocok untuk bertelur.",
    color: "#0ea5e9",
  },
];

export const EkosistemAirLab: React.FC = () => {
  const [filter, setFilter] = useState<FilterMode>("semua");
  const [selectedId, setSelectedId] = useState<WaterPartId>("ikan");
  const [polluted, setPolluted] = useState(false);

  const selected = WATER_COMPONENTS.find((c) => c.id === selectedId) || WATER_COMPONENTS[5];

  const isDimmed = (cat: "biotik" | "abiotik") =>
    filter !== "semua" && filter !== cat;

  return (
    <div className="space-y-3.5 text-slate-900">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: "semua", label: "Semua Komponen" },
              { id: "biotik", label: "Biotik (Hidup)" },
              { id: "abiotik", label: "Abiotik (Tak Hidup)" },
            ] as Array<{ id: FilterMode; label: string }>
          ).map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`h-8 px-3 rounded-full text-xs font-bold border transition ${
                  active
                    ? f.id === "biotik"
                      ? "bg-emerald-600 border-emerald-600 text-white"
                      : f.id === "abiotik"
                        ? "bg-sky-600 border-sky-600 text-white"
                        : "bg-[#0b1f3a] border-[#0b1f3a] text-white"
                    : "bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setPolluted((v) => !v)}
          className={`h-8 px-3 rounded-full text-xs font-bold inline-flex items-center gap-1.5 border transition ${
            polluted
              ? "bg-emerald-600 border-emerald-600 text-white"
              : "bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100"
          }`}
        >
          {polluted ? (
            <>
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Bersihkan Air</span>
            </>
          ) : (
            <>
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Uji: Jika Air Tercemar</span>
            </>
          )}
        </button>
      </div>

      {/* Animated Interactive Pond/River Cross-Section SVG */}
      <div className="rounded-2xl overflow-hidden border-2 border-slate-200 bg-sky-100 relative shadow-inner">
        <svg viewBox="0 0 640 310" className="w-full h-auto block select-none">
          <defs>
            <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={polluted ? "#94a3b8" : "#7dd3fc"} />
              <stop offset="100%" stopColor={polluted ? "#cbd5e1" : "#e0f2fe"} />
            </linearGradient>
            <linearGradient id="waterGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={polluted ? "#64748b" : "#38bdf8"} stopOpacity="0.88" />
              <stop offset="55%" stopColor={polluted ? "#475569" : "#0284c7"} stopOpacity="0.92" />
              <stop offset="100%" stopColor={polluted ? "#334155" : "#0c4a6e"} />
            </linearGradient>
            <linearGradient id="groundGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#92400e" />
              <stop offset="100%" stopColor="#451a03" />
            </linearGradient>
          </defs>

          {/* Sky */}
          <rect x="0" y="0" width="640" height="122" fill="url(#skyGrad)" />

          {/* Sun + animated light rays (Abiotik) */}
          <g
            onClick={() => setSelectedId("matahari")}
            className="cursor-pointer"
            opacity={isDimmed("abiotik") ? 0.25 : 1}
          >
            <circle cx="562" cy="48" r="28" fill="#fde047" opacity={polluted ? "0.45" : "0.95"}>
              <animate attributeName="r" values="26;30;26" dur="4s" repeatCount="indefinite" />
            </circle>
            <circle cx="562" cy="48" r="20" fill="#facc15" />
            {!polluted && (
              <g opacity="0.22">
                <polygon points="545,70 430,275 495,275" fill="#fef08a" />
                <polygon points="520,66 290,275 365,275" fill="#fef08a" />
              </g>
            )}
          </g>

          {/* Soft moving cloud */}
          <g fill="#ffffff" opacity={polluted ? "0.5" : "0.9"}>
            <ellipse cx="140" cy="44" rx="34" ry="14" />
            <ellipse cx="164" cy="36" rx="22" ry="14" />
            <ellipse cx="118" cy="42" rx="18" ry="10" />
            <animateTransform
              attributeName="transform"
              type="translate"
              values="0,0; 36,0; 0,0"
              dur="14s"
              repeatCount="indefinite"
            />
          </g>

          {/* Dragonfly flying above water (Biotik) */}
          <g
            onClick={() => setSelectedId("capung")}
            className="cursor-pointer"
            opacity={isDimmed("biotik") ? 0.25 : polluted ? 0.3 : 1}
          >
            <g>
              <animateTransform
                attributeName="transform"
                type="translate"
                values="260,62; 390,46; 320,76; 260,62"
                dur={polluted ? "18s" : "7s"}
                repeatCount="indefinite"
              />
              <line x1="-14" y1="0" x2="14" y2="0" stroke="#0369a1" strokeWidth="3.2" strokeLinecap="round" />
              <ellipse cx="2" cy="-5" rx="10" ry="3.5" fill="#e0f2fe" stroke="#0284c7" strokeWidth="1" opacity="0.88" />
              <ellipse cx="2" cy="5" rx="10" ry="3.5" fill="#e0f2fe" stroke="#0284c7" strokeWidth="1" opacity="0.88" />
              <circle cx="14" cy="0" r="3" fill="#0c4a6e" />
            </g>
          </g>

          {/* Left & Right Bank Grass */}
          <path d="M0,96 Q65,92 106,124 L0,124 Z" fill="#16a34a" />
          <path d="M640,98 Q585,94 548,124 L640,124 Z" fill="#15803d" />

          {/* Water body (Abiotik) */}
          <g onClick={() => setSelectedId("air")} className="cursor-pointer" opacity={isDimmed("abiotik") ? 0.45 : 1}>
            <path d="M0,122 Q80,114 160,122 T320,122 T480,122 T640,122 L640,310 L0,310 Z" fill="url(#waterGrad)" />
            {/* Animated surface shimmer */}
            <path
              d="M0,122 Q80,114 160,122 T320,122 T480,122 T640,122"
              fill="none"
              stroke={polluted ? "#94a3b8" : "#e0f2fe"}
              strokeWidth="4"
              strokeLinecap="round"
            >
              <animate attributeName="d" values="M0,122 Q80,114 160,122 T320,122 T480,122 T640,122;M0,122 Q80,130 160,122 T320,122 T480,122 T640,122;M0,122 Q80,114 160,122 T320,122 T480,122 T640,122" dur="4s" repeatCount="indefinite" />
            </path>
          </g>

          {/* Floating trash if polluted */}
          {polluted && (
            <g>
              <rect x="190" y="116" width="26" height="12" rx="4" fill="#ef4444" transform="rotate(-12 190 116)" />
              <rect x="380" y="118" width="24" height="11" rx="3" fill="#cbd5e1" transform="rotate(8 380 118)" />
              <ellipse cx="485" cy="121" rx="18" ry="6" fill="#334155" opacity="0.7" />
              <circle cx="290" cy="175" r="7" fill="#94a3b8" opacity="0.55" />
              <circle cx="430" cy="198" r="9" fill="#94a3b8" opacity="0.45" />
            </g>
          )}

          {/* Rising Oxygen Bubbles */}
          {!polluted && (
            <g fill="#e0f2fe" opacity="0.75">
              {[
                { x: 112, dur: "4.2s" },
                { x: 126, dur: "5.1s" },
                { x: 510, dur: "3.8s" },
                { x: 530, dur: "4.9s" },
              ].map((b, i) => (
                <circle key={i} cx={b.x} cy="250" r={3 + (i % 2)}>
                  <animate attributeName="cy" values="260;132" dur={b.dur} repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0;0.85;0" dur={b.dur} repeatCount="indefinite" />
                </circle>
              ))}
            </g>
          )}

          {/* Bottom sand/soil & rocks (Abiotik) */}
          <g onClick={() => setSelectedId("batu")} className="cursor-pointer" opacity={isDimmed("abiotik") ? 0.25 : 1}>
            <path d="M0,264 Q160,248 320,266 T640,260 L640,310 L0,310 Z" fill="url(#groundGrad)" />
            <ellipse cx="90" cy="272" rx="34" ry="15" fill="#64748b" />
            <ellipse cx="320" cy="278" rx="46" ry="16" fill="#475569" />
            <ellipse cx="470" cy="274" rx="28" ry="12" fill="#64748b" />
            <ellipse cx="220" cy="283" rx="22" ry="10" fill="#94a3b8" />
          </g>

          {/* Swaying Underwater Plants (Biotik) */}
          <g
            onClick={() => setSelectedId("tumbuhan_air")}
            className="cursor-pointer"
            opacity={isDimmed("biotik") ? 0.25 : polluted ? 0.45 : 1}
          >
            {[
              { x: 102, h: 105, c: polluted ? "#78716c" : "#22c55e" },
              { x: 120, h: 86, c: polluted ? "#78716c" : "#16a34a" },
              { x: 505, h: 98, c: polluted ? "#78716c" : "#22c55e" },
              { x: 525, h: 112, c: polluted ? "#78716c" : "#15803d" },
              { x: 545, h: 82, c: polluted ? "#78716c" : "#4ade80" },
            ].map((pl, idx) => (
              <path
                key={idx}
                d={`M${pl.x},268 Q${pl.x - 14},${268 - pl.h / 2} ${pl.x + 8},${268 - pl.h}`}
                fill="none"
                stroke={pl.c}
                strokeWidth="7"
                strokeLinecap="round"
              >
                <animate
                  attributeName="d"
                  values={`M${pl.x},268 Q${pl.x - 14},${268 - pl.h / 2} ${pl.x + 8},${268 - pl.h};M${pl.x},268 Q${pl.x + 14},${268 - pl.h / 2} ${pl.x - 6},${268 - pl.h};M${pl.x},268 Q${pl.x - 14},${268 - pl.h / 2} ${pl.x + 8},${268 - pl.h}`}
                  dur={`${3.5 + idx * 0.4}s`}
                  repeatCount="indefinite"
                />
              </path>
            ))}
          </g>

          {/* Lily Pads & Lotus Flower (Biotik) */}
          <g
            onClick={() => setSelectedId("teratai")}
            className="cursor-pointer"
            opacity={isDimmed("biotik") ? 0.25 : 1}
          >
            <path d="M168,125 L168,266" stroke={polluted ? "#78716c" : "#15803d"} strokeWidth="3.5" opacity="0.7" />
            <ellipse cx="168" cy="123" rx="44" ry="10" fill={polluted ? "#78716c" : "#16a34a"} />
            <ellipse cx="222" cy="126" rx="26" ry="7" fill={polluted ? "#78716c" : "#22c55e"} />
            {/* Lotus flower */}
            <path d="M150,120 Q158,96 168,120 Q178,96 186,120 Z" fill={polluted ? "#a8a29e" : "#ec4899"} />
            <path d="M158,120 Q168,88 178,120 Z" fill={polluted ? "#d6d3d1" : "#f472b6"} />
          </g>

          {/* Frog on Lily Pad (Biotik) */}
          <g
            onClick={() => setSelectedId("katak")}
            className="cursor-pointer"
            opacity={isDimmed("biotik") ? 0.25 : 1}
          >
            <g>
              <animateTransform
                attributeName="transform"
                type="translate"
                values="0,0; 0,-3; 0,0"
                dur="2.8s"
                repeatCount="indefinite"
              />
              <ellipse cx="222" cy="116" rx="13" ry="9" fill="#22c55e" stroke="#14532d" strokeWidth="1.2" />
              <circle cx="217" cy="107" r="4" fill="#22c55e" />
              <circle cx="227" cy="107" r="4" fill="#22c55e" />
              <circle cx="217" cy="107" r="1.6" fill="#0f172a" />
              <circle cx="227" cy="107" r="1.6" fill="#0f172a" />
            </g>
          </g>

          {/* Swimming Fish 1 (Biotik) */}
          <g
            onClick={() => setSelectedId("ikan")}
            className="cursor-pointer"
            opacity={isDimmed("biotik") ? 0.25 : polluted ? 0.55 : 1}
          >
            <g>
              <animateTransform
                attributeName="transform"
                type="translate"
                values="180,185; 420,175; 420,185; 180,185"
                dur={polluted ? "18s" : "9s"}
                repeatCount="indefinite"
              />
              <polygon points="-24,0 -38,-11 -38,11" fill="#ea580c" />
              <ellipse cx="0" cy="0" rx="26" ry="13" fill="#fb923c" stroke="#c2410c" strokeWidth="1.5" />
              <circle cx="14" cy="-3" r="3" fill="#0f172a" />
              <circle cx="15" cy="-4" r="1" fill="#ffffff" />
            </g>
          </g>

          {/* Swimming Fish 2 (Biotik) */}
          <g
            onClick={() => setSelectedId("ikan")}
            className="cursor-pointer"
            opacity={isDimmed("biotik") ? 0.25 : polluted ? 0.45 : 1}
          >
            <g>
              <animateTransform
                attributeName="transform"
                type="translate"
                values="440,222; 220,214; 440,222"
                dur={polluted ? "20s" : "11s"}
                repeatCount="indefinite"
              />
              <polygon points="18,0 29,-8 29,8" fill="#0284c7" />
              <ellipse cx="0" cy="0" rx="19" ry="9.5" fill="#7dd3fc" stroke="#0369a1" strokeWidth="1.2" />
              <circle cx="-10" cy="-2" r="2.3" fill="#0f172a" />
            </g>
          </g>

          {/* Bottom Shrimp/Snail (Biotik) */}
          <g
            onClick={() => setSelectedId("udang_sungai")}
            className="cursor-pointer"
            opacity={isDimmed("biotik") ? 0.25 : polluted ? 0.35 : 1}
          >
            <g>
              <animateTransform
                attributeName="transform"
                type="translate"
                values="280,262; 365,260; 280,262"
                dur="13s"
                repeatCount="indefinite"
              />
              <path d="M-12,2 C-8,-10 10,-10 14,2 Z" fill="#ef4444" stroke="#991b1b" strokeWidth="1.2" />
              <circle cx="9" cy="-3" r="1.5" fill="#0f172a" />
              <line x1="13" y1="-2" x2="21" y2="-8" stroke="#991b1b" strokeWidth="1.3" />
            </g>
          </g>
        </svg>

        <div className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-white/90 text-[#0b1f3a] text-[10px] font-extrabold shadow-sm">
          Klik hewan, tumbuhan, matahari, air, atau batu!
        </div>
      </div>

      {/* Quick Select Pills */}
      <div className="flex flex-wrap gap-1.5">
        {WATER_COMPONENTS.map((comp) => {
          const active = comp.id === selected.id;
          return (
            <button
              key={comp.id}
              type="button"
              onClick={() => setSelectedId(comp.id)}
              style={{
                borderColor: active ? comp.color : undefined,
                backgroundColor: active ? `${comp.color}18` : undefined,
              }}
              className={`h-7 px-2.5 rounded-full text-[11px] font-bold border inline-flex items-center gap-1 transition ${
                active ? "text-slate-900" : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
              }`}
            >
              {comp.category === "biotik" ? (
                <Leaf className="w-3 h-3 text-emerald-600" />
              ) : comp.id === "matahari" ? (
                <Sun className="w-3 h-3 text-amber-500" />
              ) : (
                <Droplets className="w-3 h-3 text-sky-600" />
              )}
              <span>{comp.name}</span>
            </button>
          );
        })}
      </div>

      {/* Selected Component Card */}
      <div
        key={`${selected.id}-${polluted}`}
        style={{
          borderColor: polluted ? "#f59e0b" : selected.color,
          backgroundColor: polluted ? "#fffbeb" : `${selected.color}12`,
        }}
        className="rounded-2xl border-2 p-4 space-y-1 animate-slide-enter"
      >
        <div className="flex flex-wrap items-center gap-2">
          <span
            style={{ backgroundColor: selected.color }}
            className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold text-white uppercase tracking-wide"
          >
            {selected.category === "biotik" ? "Biotik" : "Abiotik"} · {selected.role}
          </span>
          <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
            {selected.name}
          </h3>
        </div>
        <p className="text-xs sm:text-sm text-slate-800 leading-relaxed">
          {polluted ? selected.pollutedEffect : selected.description}
        </p>
      </div>
    </div>
  );
};
