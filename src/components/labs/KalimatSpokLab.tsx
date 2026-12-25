import React, { useState } from "react";
import { CheckCircle2, RotateCcw, Sparkles } from "lucide-react";

const WORD_BANK = {
  S: ["Siti", "Budi", "Bu Guru", "Kucing lucu itu", "Adik"],
  P: ["membaca", "menyiram", "menulis", "menendang", "menggambar"],
  O: ["buku cerita", "bunga mawar", "puisi indah", "bola sepak", "pemandangan gunung"],
  K: ["di perpustakaan.", "setiap pagi.", "di halaman sekolah.", "dengan gembira.", "saat istirahat."],
} as const;

type RoleKey = keyof typeof WORD_BANK;

const ROLE_META: Record<
  RoleKey,
  { name: string; desc: string; bg: string; border: string; badge: string }
> = {
  S: {
    name: "Subjek (S)",
    desc: "Pelaku / yang melakukan kegiatan",
    bg: "#eff6ff",
    border: "#93c5fd",
    badge: "#1d4ed8",
  },
  P: {
    name: "Predikat (P)",
    desc: "Kata kerja / kegiatan yang dilakukan",
    bg: "#f0fdf4",
    border: "#86efac",
    badge: "#15803d",
  },
  O: {
    name: "Objek (O)",
    desc: "Benda/sasaran yang dikenai kegiatan",
    bg: "#fffbeb",
    border: "#fcd34d",
    badge: "#b45309",
  },
  K: {
    name: "Keterangan (K)",
    desc: "Tempat, waktu, atau cara kegiatan",
    bg: "#faf5ff",
    border: "#d8b4fe",
    badge: "#7e22ce",
  },
};

export const KalimatSpokLab: React.FC = () => {
  const [selected, setSelected] = useState<Record<RoleKey, number>>({
    S: 0,
    P: 0,
    O: 0,
    K: 0,
  });

  const sentence = `${WORD_BANK.S[selected.S]} ${WORD_BANK.P[selected.P]} ${WORD_BANK.O[selected.O]} ${WORD_BANK.K[selected.K]}`;

  const randomize = () => {
    setSelected({
      S: Math.floor(Math.random() * WORD_BANK.S.length),
      P: Math.floor(Math.random() * WORD_BANK.P.length),
      O: Math.floor(Math.random() * WORD_BANK.O.length),
      K: Math.floor(Math.random() * WORD_BANK.K.length),
    });
  };

  return (
    <div className="space-y-4 text-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-extrabold text-blue-900">
          Klik satu kata di tiap kotak warna untuk merangkai kalimat S–P–O–K!
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={randomize}
            className="h-8 px-3 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-1 transition"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Acak Kalimat</span>
          </button>
          <button
            type="button"
            onClick={() => setSelected({ S: 0, P: 0, O: 0, K: 0 })}
            className="h-8 px-3 rounded-full bg-slate-100 border border-slate-200 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Live Constructed Sentence Banner */}
      <div
        key={sentence}
        className="rounded-3xl bg-white border-2 border-blue-200 p-4 sm:p-5 text-center space-y-2 shadow-sm animate-slide-enter"
      >
        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-[11px] font-extrabold">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>Kalimat Utuh Pola S–P–O–K</span>
        </div>
        <p className="text-lg sm:text-2xl font-extrabold leading-relaxed flex flex-wrap items-center justify-center gap-2">
          {(["S", "P", "O", "K"] as RoleKey[]).map((key) => (
            <span
              key={key}
              style={{
                backgroundColor: ROLE_META[key].bg,
                borderColor: ROLE_META[key].border,
                color: ROLE_META[key].badge,
              }}
              className="px-3 py-1 rounded-xl border-2"
            >
              {WORD_BANK[key][selected[key]]}
            </span>
          ))}
        </p>
      </div>

      {/* 4 Interactive Word Columns */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {(["S", "P", "O", "K"] as RoleKey[]).map((role) => {
          const meta = ROLE_META[role];
          return (
            <div
              key={role}
              style={{ borderColor: meta.border, backgroundColor: meta.bg }}
              className="rounded-2xl border-2 p-3 space-y-2"
            >
              <div>
                <span
                  style={{ backgroundColor: meta.badge }}
                  className="px-2 py-0.5 rounded-full text-[10px] font-extrabold text-white"
                >
                  {meta.name}
                </span>
                <p className="text-[11px] text-slate-700 mt-1 leading-snug">{meta.desc}</p>
              </div>
              <div className="space-y-1.5">
                {WORD_BANK[role].map((word, idx) => {
                  const active = selected[role] === idx;
                  return (
                    <button
                      key={word}
                      type="button"
                      onClick={() => setSelected((prev) => ({ ...prev, [role]: idx }))}
                      style={{
                        backgroundColor: active ? meta.badge : "#ffffff",
                        borderColor: active ? meta.badge : meta.border,
                      }}
                      className={`w-full px-2.5 py-1.5 rounded-xl border text-xs font-bold text-left transition ${
                        active ? "text-white shadow-sm" : "text-slate-800 hover:opacity-90"
                      }`}
                    >
                      {word}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
