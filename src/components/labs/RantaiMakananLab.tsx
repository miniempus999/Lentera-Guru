import React, { useEffect, useState } from "react";
import { AlertTriangle, ChevronRight, Pause, Play, RotateCcw, Sun } from "lucide-react";

type EcosystemId = "sawah" | "laut";
type ImpactState = "normal" | "up" | "down" | "removed";

interface FoodNode {
  id: string;
  name: string;
  role: string;
  color: string;
  bg: string;
  border: string;
  description: string;
  exampleFact: string;
  svgKind:
    | "padi"
    | "tikus"
    | "ular"
    | "elang"
    | "jamur"
    | "plankton"
    | "udang"
    | "ikan"
    | "hiu"
    | "bakteri";
}

interface EcosystemDef {
  id: EcosystemId;
  label: string;
  nodes: FoodNode[];
  scenarioLabel: string;
  scenarioDesc: string;
  impacts: Record<string, ImpactState>;
  scenarioNote: string;
}

const ECOSYSTEMS: EcosystemDef[] = [
  {
    id: "sawah",
    label: "Ekosistem Sawah",
    nodes: [
      {
        id: "padi",
        name: "Padi",
        role: "Produsen",
        color: "#15803d",
        bg: "#f0fdf4",
        border: "#86efac",
        description:
          "Tumbuhan hijau yang membuat makanannya sendiri melalui fotosintesis dengan bantuan cahaya Matahari, air, dan udara.",
        exampleFact: "Produsen selalu berada di urutan pertama rantai makanan.",
        svgKind: "padi",
      },
      {
        id: "tikus",
        name: "Tikus",
        role: "Konsumen I",
        color: "#b45309",
        bg: "#fffbeb",
        border: "#fcd34d",
        description:
          "Hewan pemakan tumbuhan (herbivora) yang memakan bulir padi untuk mendapatkan energi.",
        exampleFact: "Energi berpindah dari padi ke tubuh tikus saat dimakan.",
        svgKind: "tikus",
      },
      {
        id: "ular",
        name: "Ular Sawah",
        role: "Konsumen II",
        color: "#0f766e",
        bg: "#f0fdfa",
        border: "#5eead4",
        description:
          "Hewan pemakan daging (karnivora) yang memangsa tikus di sawah sehingga jumlah tikus tetap terkendali.",
        exampleFact: "Ular membantu petani menjaga keseimbangan sawah.",
        svgKind: "ular",
      },
      {
        id: "elang",
        name: "Elang",
        role: "Konsumen III (Puncak)",
        color: "#1d4ed8",
        bg: "#eff6ff",
        border: "#93c5fd",
        description:
          "Predator puncak yang memangsa ular dan tidak memiliki pemangsa alami lainnya di rantai ini.",
        exampleFact: "Elang memiliki penglihatan tajam untuk berburu dari udara.",
        svgKind: "elang",
      },
      {
        id: "jamur",
        name: "Jamur & Bakteri",
        role: "Pengurai",
        color: "#7e22ce",
        bg: "#faf5ff",
        border: "#d8b4fe",
        description:
          "Menguraikan sisa makhluk hidup yang mati menjadi zat hara yang menyuburkan tanah bagi padi kembali.",
        exampleFact: "Pengurai membuat siklus materi di alam tetap berputar.",
        svgKind: "jamur",
      },
    ],
    scenarioLabel: "Uji: Jika Ular Punah",
    scenarioDesc: "Lihat dampak pada ekosistem sawah jika populasi ular hilang!",
    impacts: {
      padi: "down",
      tikus: "up",
      ular: "removed",
      elang: "down",
      jamur: "normal",
    },
    scenarioNote:
      "Jika ular punah, jumlah tikus akan melonjak tajam karena tidak ada yang memangsa. Akibatnya tanaman padi habis dimakan tikus (gagal panen), dan elang kekurangan makanan sehingga jumlahnya ikut menurun.",
  },
  {
    id: "laut",
    label: "Ekosistem Laut",
    nodes: [
      {
        id: "plankton",
        name: "Fitoplankton",
        role: "Produsen",
        color: "#047857",
        bg: "#ecfdf5",
        border: "#6ee7b7",
        description:
          "Organisme tumbuhan mikroskopis di permukaan laut yang melakukan fotosintesis dengan sinar Matahari.",
        exampleFact: "Menghasilkan sebagian besar oksigen bagi bumi.",
        svgKind: "plankton",
      },
      {
        id: "udang",
        name: "Udang Kecil",
        role: "Konsumen I",
        color: "#c2410c",
        bg: "#fff7ed",
        border: "#fdba74",
        description:
          "Hewan kecil (zooplankton/krustasea) yang memakan fitoplankton di air laut.",
        exampleFact: "Menjadi sumber makanan penting bagi ikan-ikan kecil.",
        svgKind: "udang",
      },
      {
        id: "ikan",
        name: "Ikan Kecil",
        role: "Konsumen II",
        color: "#0369a1",
        bg: "#f0f9ff",
        border: "#7dd3fc",
        description:
          "Memangsa udang kecil dan bergerak berkelompok untuk berlindung dari pemangsa besar.",
        exampleFact: "Contoh: ikan teri, sarden, dan kembung.",
        svgKind: "ikan",
      },
      {
        id: "hiu",
        name: "Ikan Hiu",
        role: "Konsumen III (Puncak)",
        color: "#1e3a8a",
        bg: "#eff6ff",
        border: "#93c5fd",
        description:
          "Predator puncak di ekosistem laut yang menjaga jumlah ikan agar tetap seimbang.",
        exampleFact: "Rangka hiu tersusun dari tulang rawan yang lentur.",
        svgKind: "hiu",
      },
      {
        id: "bakteri",
        name: "Bakteri Laut",
        role: "Pengurai",
        color: "#7e22ce",
        bg: "#faf5ff",
        border: "#d8b4fe",
        description:
          "Menguraikan bangkai hewan laut di dasar samudra menjadi mineral yang diserap kembali oleh fitoplankton.",
        exampleFact: "Menjaga air laut tetap bersih dan kaya nutrisi.",
        svgKind: "bakteri",
      },
    ],
    scenarioLabel: "Uji: Jika Ikan Kecil Berkurang",
    scenarioDesc: "Lihat dampak jika ikan kecil ditangkap berlebihan!",
    impacts: {
      plankton: "down",
      udang: "up",
      ikan: "removed",
      hiu: "down",
      bakteri: "normal",
    },
    scenarioNote:
      "Jika ikan kecil berkurang drastis, populasi udang kecil meningkat lalu memakan habis fitoplankton. Di sisi lain, ikan hiu kehilangan sumber makanan sehingga populasinya menurun.",
  },
];

function NodeIcon({ kind }: { kind: FoodNode["svgKind"] }) {
  switch (kind) {
    case "padi":
      return (
        <svg viewBox="0 0 64 64" className="w-12 h-12">
          <path d="M32 56 V20" stroke="#15803d" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M32 42 Q18 36 16 24" fill="none" stroke="#16a34a" strokeWidth="3" strokeLinecap="round" />
          <path d="M32 38 Q46 32 48 20" fill="none" stroke="#16a34a" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="26" cy="20" rx="4.5" ry="7" fill="#eab308" transform="rotate(-25 26 20)" />
          <ellipse cx="38" cy="20" rx="4.5" ry="7" fill="#facc15" transform="rotate(25 38 20)" />
          <ellipse cx="32" cy="14" rx="4.5" ry="7" fill="#eab308" />
        </svg>
      );
    case "tikus":
      return (
        <svg viewBox="0 0 64 64" className="w-12 h-12">
          <path d="M12 46 Q6 36 16 32" fill="none" stroke="#b45309" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="32" cy="39" rx="16" ry="11" fill="#a8a29e" />
          <circle cx="44" cy="33" r="8" fill="#a8a29e" />
          <circle cx="38" cy="24" r="5" fill="#d6d3d1" />
          <circle cx="47" cy="25" r="4.5" fill="#d6d3d1" />
          <circle cx="46" cy="32" r="1.8" fill="#0f172a" />
          <circle cx="52" cy="35" r="2" fill="#f43f5e" />
        </svg>
      );
    case "ular":
      return (
        <svg viewBox="0 0 64 64" className="w-12 h-12">
          <path
            d="M12 46 C24 46, 20 28, 34 28 C46 28, 42 40, 50 22"
            fill="none"
            stroke="#0d9488"
            strokeWidth="8"
            strokeLinecap="round"
          />
          <circle cx="50" cy="21" r="6" fill="#0f766e" />
          <circle cx="52" cy="20" r="1.6" fill="#fef08a" />
          <path d="M55 23 L60 22 M55 23 L59 26" stroke="#ef4444" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case "elang":
      return (
        <svg viewBox="0 0 64 64" className="w-12 h-12">
          <path d="M8 28 Q22 14 32 28 Q42 14 56 28 Q44 34 32 38 Q20 34 8 28 Z" fill="#1e3a8a" />
          <circle cx="32" cy="28" r="7.5" fill="#f8fafc" />
          <polygon points="32,29 38,32 32,34" fill="#f59e0b" />
          <circle cx="34" cy="27" r="1.6" fill="#0f172a" />
        </svg>
      );
    case "jamur":
      return (
        <svg viewBox="0 0 64 64" className="w-12 h-12">
          <rect x="26" y="32" width="12" height="20" rx="5" fill="#f5f3ff" stroke="#7e22ce" strokeWidth="2.5" />
          <path d="M12 34 C12 16, 52 16, 52 34 Z" fill="#9333ea" />
          <circle cx="24" cy="26" r="3" fill="#ffffff" />
          <circle cx="36" cy="23" r="3.5" fill="#ffffff" />
          <circle cx="42" cy="29" r="2.2" fill="#ffffff" />
        </svg>
      );
    case "plankton":
      return (
        <svg viewBox="0 0 64 64" className="w-12 h-12">
          <circle cx="22" cy="28" r="8" fill="#10b981" />
          <circle cx="42" cy="24" r="6" fill="#34d399" />
          <circle cx="35" cy="40" r="9" fill="#059669" />
          <circle cx="20" cy="42" r="4" fill="#6ee7b7" />
        </svg>
      );
    case "udang":
      return (
        <svg viewBox="0 0 64 64" className="w-12 h-12">
          <path d="M18 42 C18 22, 46 20, 48 34 C42 36, 30 34, 24 44 Z" fill="#f97316" />
          <path d="M48 30 L56 24 M48 34 L57 34" stroke="#ea580c" strokeWidth="2" strokeLinecap="round" />
          <circle cx="43" cy="29" r="2" fill="#0f172a" />
        </svg>
      );
    case "ikan":
      return (
        <svg viewBox="0 0 64 64" className="w-12 h-12">
          <polygon points="10,32 22,22 22,42" fill="#0284c7" />
          <ellipse cx="36" cy="32" rx="16" ry="10" fill="#38bdf8" />
          <circle cx="44" cy="30" r="2.2" fill="#0f172a" />
        </svg>
      );
    case "hiu":
      return (
        <svg viewBox="0 0 64 64" className="w-12 h-12">
          <polygon points="28,12 36,24 22,24" fill="#1e3a8a" />
          <polygon points="8,32 18,22 18,42" fill="#1d4ed8" />
          <path d="M16 32 Q34 18 56 32 Q36 44 16 32 Z" fill="#2563eb" />
          <circle cx="46" cy="30" r="2" fill="#0f172a" />
        </svg>
      );
    case "bakteri":
      return (
        <svg viewBox="0 0 64 64" className="w-12 h-12">
          <rect x="18" y="24" width="28" height="16" rx="8" fill="#a855f7" />
          <circle cx="26" cy="32" r="3" fill="#e9d5ff" />
          <circle cx="38" cy="32" r="2.5" fill="#e9d5ff" />
          <path d="M18 32 Q10 26 12 18" fill="none" stroke="#9333ea" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
  }
}

export const RantaiMakananLab: React.FC = () => {
  const [ecoId, setEcoId] = useState<EcosystemId>("sawah");
  const [activeIdx, setActiveIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [simulateScenario, setSimulateScenario] = useState(false);

  const eco = ECOSYSTEMS.find((e) => e.id === ecoId) || ECOSYSTEMS[0];
  const activeNode = eco.nodes[activeIdx] || eco.nodes[0];

  useEffect(() => {
    if (!isPlaying || simulateScenario) return;
    const id = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % eco.nodes.length);
    }, 2400);
    return () => window.clearInterval(id);
  }, [isPlaying, simulateScenario, eco.nodes.length]);

  const handleSwitchEco = (next: EcosystemId) => {
    setEcoId(next);
    setActiveIdx(0);
    setSimulateScenario(false);
  };

  return (
    <div className="space-y-4 text-slate-900">
      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {ECOSYSTEMS.map((e) => {
            const active = e.id === eco.id;
            return (
              <button
                key={e.id}
                type="button"
                onClick={() => handleSwitchEco(e.id)}
                className={`h-8 px-3.5 rounded-full text-xs font-bold border transition ${
                  active
                    ? "bg-[#0b1f3a] border-[#0b1f3a] text-white"
                    : "bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {e.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setSimulateScenario(false);
              setIsPlaying((p) => !p);
            }}
            className="h-8 px-3 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1 transition"
          >
            {isPlaying && !simulateScenario ? (
              <>
                <Pause className="w-3.5 h-3.5" />
                <span>Jeda Alur</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                <span>Putar Alur</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setSimulateScenario((v) => !v)}
            className={`h-8 px-3 rounded-full text-xs font-bold inline-flex items-center gap-1 border transition ${
              simulateScenario
                ? "bg-rose-600 border-rose-600 text-white"
                : "bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100"
            }`}
          >
            {simulateScenario ? (
              <>
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Normalisasi</span>
              </>
            ) : (
              <>
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>{eco.scenarioLabel}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Sun Energy Source Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-amber-50 via-yellow-50 to-emerald-50 border border-amber-200 px-3.5 py-2 flex items-center gap-2.5 text-xs text-amber-950">
        <Sun className="w-5 h-5 text-amber-500 shrink-0 animate-spin" style={{ animationDuration: "14s" }} />
        <span>
          <strong>Sumber Energi Utama:</strong> Sinar Matahari membantu{" "}
          <strong>{eco.nodes[0].name}</strong> (Produsen) membuat makanan, lalu energi mengalir ke kanan.
        </span>
      </div>

      {/* Animated Food Chain Flow */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 sm:gap-2 relative items-stretch">
        {eco.nodes.map((node, idx) => {
          const isCurrent = !simulateScenario && idx === activeIdx;
          const impact: ImpactState = simulateScenario ? eco.impacts[node.id] || "normal" : "normal";

          return (
            <div key={node.id} className="relative flex flex-col">
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setSimulateScenario(false);
                  setActiveIdx(idx);
                }}
                style={{
                  backgroundColor: impact === "removed" ? "#f1f5f9" : node.bg,
                  borderColor:
                    impact === "removed"
                      ? "#94a3b8"
                      : impact === "up"
                        ? "#dc2626"
                        : impact === "down"
                          ? "#d97706"
                          : isCurrent
                            ? node.color
                            : node.border,
                }}
                className={`flex-1 rounded-2xl border-2 p-2.5 flex flex-col items-center text-center gap-1.5 transition-all duration-300 relative ${
                  isCurrent ? "scale-[1.04] shadow-lg animate-flow-active z-10" : "hover:scale-[1.02]"
                } ${impact === "removed" ? "opacity-55 grayscale" : ""}`}
              >
                {impact !== "normal" && (
                  <span
                    className={`absolute -top-2.5 right-2 px-2 py-0.5 rounded-full text-[10px] font-extrabold text-white shadow ${
                      impact === "up"
                        ? "bg-rose-600"
                        : impact === "down"
                          ? "bg-amber-600"
                          : "bg-slate-600"
                    }`}
                  >
                    {impact === "up" ? "Melonjak!" : impact === "down" ? "Menurun!" : "Punah"}
                  </span>
                )}

                <span
                  style={{ backgroundColor: node.color }}
                  className="px-2 py-0.5 rounded-full text-[9px] font-extrabold text-white uppercase tracking-wide"
                >
                  {node.role}
                </span>

                <div className={isCurrent ? "animate-avatar-bob" : ""}>
                  <NodeIcon kind={node.svgKind} />
                </div>

                <span className="text-xs font-extrabold text-slate-900 leading-tight">
                  {node.name}
                </span>
              </button>

              {idx < eco.nodes.length - 1 && (
                <div
                  aria-hidden="true"
                  className="hidden sm:flex items-center justify-center absolute -right-2.5 top-1/2 -translate-y-1/2 z-20 pointer-events-none"
                >
                  <span className="w-5 h-5 rounded-full bg-white border border-emerald-400 shadow-sm grid place-items-center text-emerald-600">
                    <ChevronRight className="w-3.5 h-3.5 animate-pulse" />
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Animated Energy Recycle Loop */}
      <svg viewBox="0 0 600 32" className="w-full h-7 block overflow-visible" aria-hidden="true">
        <path
          d="M540,4 C540,26 60,26 60,4"
          fill="none"
          stroke="#9333ea"
          strokeWidth="2.5"
          className="animate-flow-dash"
        />
        <polygon points="56,9 60,1 65,9" fill="#9333ea" />
        <rect x="205" y="13" width="190" height="17" rx="8.5" fill="#faf5ff" stroke="#d8b4fe" />
        <text x="300" y="24.5" textAnchor="middle" fontSize="10" fontWeight="700" fill="#6b21a8">
          Zat hara kembali menyuburkan Produsen
        </text>
      </svg>

      {/* Active Node Explanation OR Scenario Alert */}
      {simulateScenario ? (
        <div className="rounded-2xl bg-rose-50 border-2 border-rose-300 p-4 space-y-1.5 animate-slide-enter">
          <div className="flex items-center gap-2 text-xs font-extrabold text-rose-800 uppercase tracking-wide">
            <AlertTriangle className="w-4 h-4" />
            <span>Dampak Gangguan Keseimbangan Ekosistem</span>
          </div>
          <p className="text-xs sm:text-sm text-rose-950 leading-relaxed font-medium">
            {eco.scenarioNote}
          </p>
        </div>
      ) : (
        <div
          key={`${eco.id}-${activeNode.id}`}
          style={{ borderColor: activeNode.border, backgroundColor: activeNode.bg }}
          className="rounded-2xl border-2 p-4 space-y-1 animate-slide-enter"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span
              style={{ backgroundColor: activeNode.color }}
              className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold text-white"
            >
              {activeNode.role}
            </span>
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
              {activeNode.name}
            </h3>
          </div>
          <p className="text-xs sm:text-sm text-slate-800 leading-relaxed">
            {activeNode.description}
          </p>
          <p className="text-[11px] font-semibold text-slate-600">
            Catatan seru: {activeNode.exampleFact}
          </p>
        </div>
      )}
    </div>
  );
};
