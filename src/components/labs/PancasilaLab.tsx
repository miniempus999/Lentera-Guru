import React, { useState } from "react";
import { CheckCircle2, HelpCircle, Star } from "lucide-react";

interface SilaDef {
  no: number;
  title: string;
  symbolName: string;
  bg: string;
  accent: string;
  meaning: string;
  examples: string[];
}

const SILAS: SilaDef[] = [
  {
    no: 1,
    title: "Ketuhanan Yang Maha Esa",
    symbolName: "Bintang Emas",
    bg: "#1e293b",
    accent: "#facc15",
    meaning:
      "Bintang melambangkan cahaya kerohanian dari Tuhan Yang Maha Esa yang menerangi seluruh rakyat Indonesia.",
    examples: [
      "Berdoa sebelum dan sesudah belajar di kelas.",
      "Menghormati teman yang berbeda agama saat beribadah.",
    ],
  },
  {
    no: 2,
    title: "Kemanusiaan yang Adil dan Beradab",
    symbolName: "Rantai Emas",
    bg: "#b91c1c",
    accent: "#facc15",
    meaning:
      "Mata rantai persegi dan lingkaran yang saling mengait melambangkan laki-laki dan perempuan yang bersatu serta saling membantu.",
    examples: [
      "Membantu teman yang terjatuh atau kesulitan belajar.",
      "Berbicara sopan kepada guru, orang tua, dan teman.",
    ],
  },
  {
    no: 3,
    title: "Persatuan Indonesia",
    symbolName: "Pohon Beringin",
    bg: "#15803d",
    accent: "#ffffff",
    meaning:
      "Pohon besar berakar kuat dan rindang melambangkan tempat berteduh serta persatuan berbagai suku dan budaya Indonesia.",
    examples: [
      "Rukun bermain bersama tanpa membedakan suku atau daerah.",
      "Mengikuti upacara bendera dengan tertib dan bangga.",
    ],
  },
  {
    no: 4,
    title: "Kerakyatan yang Dipimpin oleh Hikmat Kebijaksanaan dalam Permusyawaratan/Perwakilan",
    symbolName: "Kepala Banteng",
    bg: "#991b1b",
    accent: "#f8fafc",
    meaning:
      "Banteng merupakan hewan sosial yang suka berkumpul, melambangkan musyawarah untuk mengambil keputusan bersama.",
    examples: [
      "Memilih ketua kelas melalui musyawarah atau voting jujur.",
      "Menghargai pendapat teman saat berdiskusi kelompok.",
    ],
  },
  {
    no: 5,
    title: "Keadilan Sosial bagi Seluruh Rakyat Indonesia",
    symbolName: "Padi dan Kapas",
    bg: "#0f766e",
    accent: "#facc15",
    meaning:
      "Padi (pangan) dan kapas (sandang) melambangkan kebutuhan pokok yang harus dirasakan secara adil oleh seluruh masyarakat.",
    examples: [
      "Melaksanakan piket kelas secara adil sesuai jadwal.",
      "Menabung dan tidak bersikap boros atau pilih-pilih teman.",
    ],
  },
];

function SilaSymbol({ no }: { no: number }) {
  switch (no) {
    case 1:
      return (
        <svg viewBox="0 0 48 48" className="w-8 h-8">
          <polygon
            points="24,5 29.5,17 42.5,18.2 32.5,27 35.5,40 24,33 12.5,40 15.5,27 5.5,18.2 18.5,17"
            fill="#facc15"
            stroke="#ca8a04"
            strokeWidth="1.5"
          />
        </svg>
      );
    case 2:
      return (
        <svg viewBox="0 0 48 48" className="w-8 h-8">
          <rect x="10" y="16" width="14" height="16" rx="4" fill="none" stroke="#facc15" strokeWidth="4" />
          <circle cx="30" cy="24" r="8" fill="none" stroke="#fde047" strokeWidth="4" />
        </svg>
      );
    case 3:
      return (
        <svg viewBox="0 0 48 48" className="w-8 h-8">
          <rect x="20" y="28" width="8" height="14" rx="2" fill="#78350f" />
          <circle cx="24" cy="20" r="12" fill="#22c55e" />
          <circle cx="16" cy="23" r="7" fill="#16a34a" />
          <circle cx="32" cy="23" r="7" fill="#16a34a" />
        </svg>
      );
    case 4:
      return (
        <svg viewBox="0 0 48 48" className="w-8 h-8">
          <path d="M9,14 Q14,6 18,16 M39,14 Q34,6 30,16" fill="none" stroke="#e2e8f0" strokeWidth="4" strokeLinecap="round" />
          <path d="M14,18 L34,18 L30,36 Q24,41 18,36 Z" fill="#0f172a" stroke="#e2e8f0" strokeWidth="1.5" />
          <circle cx="19" cy="25" r="1.8" fill="#ffffff" />
          <circle cx="29" cy="25" r="1.8" fill="#ffffff" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 48 48" className="w-8 h-8">
          <path d="M14,38 Q12,20 20,10" fill="none" stroke="#facc15" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="14" cy="20" rx="3.5" ry="5" fill="#fde047" />
          <ellipse cx="16" cy="28" rx="3.5" ry="5" fill="#eab308" />
          <path d="M34,38 Q36,20 28,10" fill="none" stroke="#22c55e" strokeWidth="3" strokeLinecap="round" />
          <circle cx="34" cy="18" r="5" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.5" />
          <circle cx="31" cy="26" r="5" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.5" />
        </svg>
      );
  }
}

export const PancasilaLab: React.FC = () => {
  const [selectedNo, setSelectedNo] = useState(1);
  const [quizMode, setQuizMode] = useState(false);
  const [quizTarget, setQuizTarget] = useState(3);
  const [quizMsg, setQuizMsg] = useState<string>("");

  const active = SILAS.find((s) => s.no === selectedNo) || SILAS[0];
  const targetSila = SILAS.find((s) => s.no === quizTarget) || SILAS[0];

  const handlePick = (no: number) => {
    setSelectedNo(no);
    if (quizMode) {
      if (no === quizTarget) {
        setQuizMsg(`Benar sekali! ${targetSila.symbolName} adalah lambang Sila ke-${no}.`);
        setQuizTarget((prev) => (prev % 5) + 1);
      } else {
        setQuizMsg(`Belum tepat, itu lambang Sila ke-${no}. Coba cari lambang "${targetSila.symbolName}"!`);
      }
    }
  };

  return (
    <div className="space-y-4 text-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-rose-800">
          <Star className="w-4 h-4 text-amber-500 fill-amber-400" />
          <span>Klik lambang sila pada Perisai Pancasila</span>
        </div>
        <button
          type="button"
          onClick={() => {
            setQuizMode((v) => !v);
            setQuizMsg("");
          }}
          className={`h-8 px-3.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 border transition ${
            quizMode
              ? "bg-indigo-600 border-indigo-600 text-white"
              : "bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200"
          }`}
        >
          <HelpCircle className="w-3.5 h-3.5" />
          <span>{quizMode ? "Tutup Tebak Lambang" : "Kuis Tebak Lambang"}</span>
        </button>
      </div>

      {quizMode && (
        <div className="rounded-2xl bg-indigo-50 border-2 border-indigo-200 p-3.5 text-xs sm:text-sm space-y-1 animate-slide-enter">
          <p className="font-extrabold text-indigo-950">
            Tantangan: Klik lambang untuk <span className="underline">Sila ke-{quizTarget} ({targetSila.symbolName})</span>
          </p>
          {quizMsg && <p className="font-semibold text-indigo-800">{quizMsg}</p>}
        </div>
      )}

      {/* 5 Interactive Shield Tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        {SILAS.map((s) => {
          const isSelected = s.no === active.no;
          return (
            <button
              key={s.no}
              type="button"
              onClick={() => handlePick(s.no)}
              style={{
                backgroundColor: s.bg,
                borderColor: isSelected ? "#facc15" : "transparent",
              }}
              className={`rounded-2xl p-3 border-4 flex flex-col items-center justify-center text-center gap-1.5 text-white shadow-sm transition-all ${
                isSelected ? "scale-[1.05] shadow-lg animate-flow-active" : "opacity-90 hover:opacity-100 hover:scale-[1.02]"
              }`}
            >
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-200">
                Sila {s.no}
              </span>
              <SilaSymbol no={s.no} />
              <span className="text-[11px] font-bold leading-tight">{s.symbolName}</span>
            </button>
          );
        })}
      </div>

      {/* Selected Sila Detail Card */}
      <div
        key={active.no}
        className="rounded-2xl bg-gradient-to-br from-amber-50 via-white to-rose-50 border-2 border-amber-200 p-4 sm:p-5 space-y-2.5 animate-slide-enter"
      >
        <div className="flex flex-wrap items-center gap-2">
          <span
            style={{ backgroundColor: active.bg }}
            className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold text-white"
          >
            Sila ke-{active.no} · {active.symbolName}
          </span>
        </div>
        <h3 className="text-base sm:text-lg font-extrabold text-[#0b1f3a] leading-snug">
          {active.title}
        </h3>
        <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">{active.meaning}</p>
        <div className="pt-1 space-y-1.5">
          <div className="text-[11px] font-extrabold uppercase tracking-wide text-emerald-800">
            Contoh Penerapan Sehari-hari:
          </div>
          <ul className="space-y-1">
            {active.examples.map((ex, i) => (
              <li key={i} className="text-xs sm:text-sm text-slate-800 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{ex}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};
