import React, { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  ShieldCheck,
  Volume2,
  VolumeX,
  XCircle,
} from "lucide-react";

type CategoryId = "bola_besar" | "bola_kecil" | "atletik" | "senam" | "air";
type JenjangFilter = "all" | "1-3" | "4-6";

interface SportTopic {
  id: string;
  category: CategoryId;
  name: string;
  jenjang: "1-3" | "4-6" | "1-6";
  summary: string;
  skills: string[];
  steps: string[];
  safety: string;
  accent: string;
  visualType: "soccer" | "volley" | "basket" | "kasti" | "badminton" | "track" | "gym" | "swim";
  narration: string;
}

const CATEGORIES: Array<{ id: CategoryId; label: string }> = [
  { id: "bola_besar", label: "Bola Besar (Invasi & Net)" },
  { id: "bola_kecil", label: "Bola Kecil & Raket" },
  { id: "atletik", label: "Atletik Dasar" },
  { id: "senam", label: "Senam & Irama" },
  { id: "air", label: "Aktivitas Air" },
];

const TOPICS: SportTopic[] = [
  {
    id: "sepak_bola",
    category: "bola_besar",
    name: "Sepak Bola (Invasi)",
    jenjang: "4-6",
    summary: "Permainan beregu invasi untuk memasukkan bola ke gawang lawan dengan kaki, bekerja sama secara sportif.",
    skills: ["Menendang kaki bagian dalam", "Menghentikan bola (kontrol)", "Menggiring bola pelan"],
    steps: ["Posisikan kaki tumpu di samping bola", "Ayun kaki tendang dengan pergelangan dikunci", "Kontrol arah bola tetap dekat dengan kaki saat menggiring"],
    safety: "Hindari menjegal kaki teman dan gunakan sepatu olahraga yang sesuai.",
    accent: "#16a34a",
    visualType: "soccer",
    narration: "Sepak bola adalah permainan bola besar beregu. Fokus latihan SD adalah menendang dengan kaki bagian dalam, menghentikan bola dengan lembut, dan menggiring bola sambil bekerja sama.",
  },
  {
    id: "bola_voli",
    category: "bola_besar",
    name: "Bola Voli (Net)",
    jenjang: "4-6",
    summary: "Permainan net dua regu yang melatih kerja sama memantulkan bola melewati net tanpa menjatuhkannya di lapangan sendiri.",
    skills: ["Passing bawah dua lengan", "Passing atas lembut", "Servis bawah sederhana"],
    steps: ["Buka kaki selebar bahu, tekuk lutut", "Rapatkan kedua lengan lurus di depan badan", "Dorong bola ke atas dengan ayunan bahu, bukan menekuk siku"],
    safety: "Gunakan bola voli mini/busa untuk pemula agar tangan tidak perih.",
    accent: "#0284c7",
    visualType: "volley",
    narration: "Bola voli adalah permainan net yang seru. Untuk siswa SD, teknik utama yang dilatih adalah passing bawah dengan kedua lengan lurus dan servis bawah melewati net.",
  },
  {
    id: "bola_basket",
    category: "bola_besar",
    name: "Bola Basket (Invasi)",
    jenjang: "4-6",
    summary: "Permainan beregu memasukkan bola ke ring lawan melalui operan, pantulan (dribble), dan tembakan.",
    skills: ["Dribble (memantulkan bola)", "Chest pass (operan dada)", "Menembak dekat ring"],
    steps: ["Pantulkan bola dengan ujung jari, bukan menepuk telapak tangan", "Pegang bola setinggi dada lalu dorong ke arah teman", "Tatap sasaran ring sebelum melempar parabola"],
    safety: "Jangan merebut bola dengan mendorong atau menarik baju teman.",
    accent: "#ea580c",
    visualType: "basket",
    narration: "Pada bola basket, kita belajar memantulkan bola atau dribble dengan jari yang lentur, mengoper setinggi dada kepada teman, serta menjaga sportivitas di lapangan.",
  },
  {
    id: "kasti_rounders",
    category: "bola_kecil",
    name: "Kasti & Rounders",
    jenjang: "1-6",
    summary: "Permainan bola kecil beregu yang melatih koordinasi melempar, menangkap, memukul, serta berlari menuju tiang hinggap.",
    skills: ["Lempar melambung & mendatar", "Menangkap dengan dua tangan", "Memukul bola dan lari ke pos"],
    steps: ["Pemukul mengarahkan pandangan ke bola yang dilempar", "Setelah memukul, segera berlari menuju tiang hinggap", "Penjaga bekerja sama mengoper bola dengan cepat & aman"],
    safety: "Jangan melempar pemukul setelah memukul bola; letakkan di tempat aman.",
    accent: "#d97706",
    visualType: "kasti",
    narration: "Kasti dan rounders melatih kecepatan lari, ketepatan lempar tangkap, serta kerja sama tim. Ingat, setelah memukul bola selalu letakkan pemukul di tempat yang aman sebelum berlari.",
  },
  {
    id: "bulu_tangkis",
    category: "bola_kecil",
    name: "Bulu Tangkis & Tenis Meja",
    jenjang: "4-6",
    summary: "Permainan raket yang mengasah kelincahan langkah kaki, pegangan raket, dan fokus mata pada arah kok/bola.",
    skills: ["Pegangan forehand santai", "Servis pendek & melambung", "Langkah kaki lincah (footwork)"],
    steps: ["Pegang raket santai seperti berjabat tangan", "Arahkan pandangan lurus ke kok yang datang", "Kembali ke tengah lapangan setelah memukul"],
    safety: "Jaga jarak aman ayunan raket agar tidak mengenai teman di samping.",
    accent: "#0d9488",
    visualType: "badminton",
    narration: "Bulu tangkis dan tenis meja termasuk permainan raket. Pegang raket dengan nyaman seperti berjabat tangan, fokuskan mata pada kok, dan jaga jarak ayunan aman.",
  },
  {
    id: "atletik_dasar",
    category: "atletik",
    name: "Atletik Dasar",
    jenjang: "1-6",
    summary: "Induk olahraga: jalan cepat, lari sprint/estafet, lompat/loncat, dan pengenalan lempar turbo/roket busa.",
    skills: ["Start berdiri / jongkok sederhana", "Lari estafet oper tongkat", "Lompat jauh & lempar turbo"],
    steps: ["Dengarkan aba-aba Bersedia — Siap — Ya dengan tenang", "Ayun lengan lurus depan–belakang saat lari", "Tolak kuat satu kaki saat lompat dan mendarat dua kaki"],
    safety: "Gunakan area lompat berpasir/matras dan lempar sesuai aba-aba guru.",
    accent: "#2563eb",
    visualType: "track",
    narration: "Atletik terdiri dari gerak jalan, lari, lompat, dan lempar. Kelas awal bermain lari dan lompat sederhana, sedangkan kelas atas belajar lari estafet dan pengenalan lempar turbo.",
  },
  {
    id: "senam_lantai",
    category: "senam",
    name: "Senam Lantai & Berirama",
    jenjang: "1-6",
    summary: "Latihan keseimbangan (sikap pesawat terbang), guling depan/belakang, meroda (kelas atas), serta gerak berirama.",
    skills: ["Keseimbangan 1 kaki / pesawat terbang (Kls I–III)", "Guling depan & belakang bertahap", "Gerak berirama sesuai ketukan musik"],
    steps: ["Lakukan pemanasan leher, bahu, dan pinggang dulu", "Guling depan: dagu ditempelkan ke dada, gulingkan tengkuk (bukan ubun-ubun)", "Ikuti irama hitungan 1–8 dengan ceria dan serempak"],
    safety: "Wajib memakai matras empuk dan berada di bawah pengawasan guru.",
    accent: "#7c3aed",
    visualType: "gym",
    narration: "Senam lantai melatih kelenturan dan keberanian. Sebelum berguling depan di matras, selalu tempelkan dagu ke dada agar leher terlindungi. Senam berirama dilakukan mengikuti hitungan musik satu sampai delapan.",
  },
  {
    id: "aktivitas_air",
    category: "air",
    name: "Aktivitas Air & Keselamatan",
    jenjang: "1-6",
    summary: "Pengenalan air, teknik bernapas di kolam dangkal, meluncur dengan papan, dan aturan keselamatan diri di air.",
    skills: ["Masuk kolam dangkal secara bertahap", "Latihan buang napas di air (meniup gelembung)", "Aturan keselamatan: jangan berlari di tepi kolam"],
    steps: ["Basahi badan di pinggir kolam sebelum masuk", "Tiup gelembung perlahan lewat mulut saat wajah menyentuh air", "Gunakan pelampung bila belum mahir berenang"],
    safety: "Dilarang bercanda mendorong teman dan selalu diawasi orang dewasa.",
    accent: "#0891b2",
    visualType: "swim",
    narration: "Di kolam renang, keselamatan adalah nomor satu. Dilarang berlari di tepi kolam yang licin, selalu diawasi guru atau orang dewasa, dan mulai dari pengenalan air dangkal dengan meniup gelembung.",
  },
];

const SPORTS_QUIZ = [
  {
    q: "Permainan Kasti dan Rounders termasuk ke dalam kelompok permainan apa?",
    options: ["Bola Besar", "Bola Kecil / Lapangan", "Senam Lantai", "Aktivitas Air"],
    answer: 1,
    explain: "Betul! Kasti dan Rounders memakai bola kecil dan melatih lempar, tangkap, pukul, serta lari pos.",
  },
  {
    q: "Saat melakukan guling depan di matras, bagian kepala mana yang ditempelkan agar leher aman?",
    options: ["Ubun-ubun", "Dagu menempel ke dada", "Kepala miring ke samping", "Mendongak ke atas"],
    answer: 1,
    explain: "Tepat! Menempelkan dagu ke dada membuat punggung membulat dan melindungi leher.",
  },
  {
    q: "Apa aturan keselamatan paling penting saat berada di tepi kolam renang?",
    options: ["Berlari cepat keliling kolam", "Tidak berlari di lantai licin & selalu diawasi guru", "Mendorong teman ke air", "Langsung melompat ke kolam dalam"],
    answer: 1,
    explain: "Benar! Lantai kolam sangat licin sehingga harus berjalan hati-hati di bawah pengawasan guru.",
  },
];

const AnimatedSportVisual: React.FC<{ type: SportTopic["visualType"]; accent: string }> = ({
  type,
  accent,
}) => {
  return (
    <svg
      viewBox="0 0 420 210"
      className="w-full h-auto rounded-2xl border-2 border-slate-200 bg-gradient-to-br from-sky-50 via-white to-emerald-50"
      role="img"
      aria-label={`Animasi peraga ${type}`}
    >
      {(type === "soccer" || type === "kasti") && (
        <>
          <rect x="20" y="25" width="380" height="160" rx="18" fill="#4ade80" opacity="0.35" stroke="#16a34a" strokeWidth="3" />
          <line x1="210" y1="25" x2="210" y2="185" stroke="#ffffff" strokeWidth="3" />
          <circle cx="210" cy="105" r="28" fill="none" stroke="#ffffff" strokeWidth="3" />
          <circle r="11" fill={type === "soccer" ? "#0f172a" : "#f59e0b"} stroke="#ffffff" strokeWidth="2.5">
            <animateMotion dur="2.6s" repeatCount="indefinite" path="M 65 130 Q 200 35 350 110 Q 210 170 65 130" />
          </circle>
          <text x="210" y="198" textAnchor="middle" fontSize="11" fontWeight="700" fill="#14532d">
            {type === "soccer" ? "Alur operan & menggiring bola ke gawang" : "Arah pukulan bola & lari menuju tiang hinggap"}
          </text>
        </>
      )}

      {(type === "volley" || type === "badminton") && (
        <>
          <rect x="24" y="142" width="372" height="12" rx="6" fill="#22c55e" opacity="0.5" />
          <line x1="210" y1="68" x2="210" y2="152" stroke="#334155" strokeWidth="5" />
          <line x1="205" y1="84" x2="215" y2="84" stroke="#f8fafc" strokeWidth="2" />
          <circle cx="90" cy="128" r="14" fill="#3b82f6" />
          <circle cx="330" cy="128" r="14" fill="#ef4444" />
          <circle r="10" fill={type === "volley" ? "#facc15" : "#ffffff"} stroke="#0f172a" strokeWidth="2">
            <animateMotion dur="2.2s" repeatCount="indefinite" path="M 90 112 Q 210 16 330 112 Q 210 26 90 112" />
          </circle>
          <text x="210" y="185" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">
            {type === "volley" ? "Passing melambung melewati net tanpa jatuh" : "Lintasan kok bolak-balik di atas net"}
          </text>
        </>
      )}

      {type === "basket" && (
        <>
          <rect x="330" y="42" width="12" height="58" rx="3" fill="#64748b" />
          <rect x="300" y="72" width="30" height="6" rx="3" fill="#ea580c" />
          <circle cx="85" cy="145" r="16" fill="#1d4ed8" />
          <circle r="11" fill="#f97316" stroke="#7c2d12" strokeWidth="2">
            <animateMotion dur="2.4s" repeatCount="indefinite" path="M 95 120 Q 215 15 315 72 Q 315 135 280 155" />
          </circle>
          <line x1="40" y1="162" x2="380" y2="162" stroke="#94a3b8" strokeWidth="3" />
          <text x="210" y="188" textAnchor="middle" fontSize="11" fontWeight="700" fill="#7c2d12">
            Lintasan tembakan parabola menuju ring basket
          </text>
        </>
      )}

      {type === "track" && (
        <>
          <rect x="24" y="62" width="372" height="86" rx="43" fill="#fb923c" opacity="0.45" stroke="#c2410c" strokeWidth="3" />
          <rect x="52" y="84" width="316" height="42" rx="21" fill="#86efac" />
          <circle r="9" fill="#0284c7">
            <animateMotion dur="2.8s" repeatCount="indefinite" path="M 62 72 L 358 72 A 33 33 0 0 1 358 138 L 62 138 A 33 33 0 0 1 62 72 Z" />
          </circle>
          <text x="210" y="109" textAnchor="middle" fontSize="12" fontWeight="800" fill="#14532d">
            Lintasan Lari &amp; Estafet
          </text>
          <text x="210" y="184" textAnchor="middle" fontSize="11" fontWeight="700" fill="#7c2d12">
            Bersedia · Siap · Ya — jaga lajur &amp; oper tongkat rapi
          </text>
        </>
      )}

      {type === "gym" && (
        <>
          <rect x="45" y="138" width="330" height="22" rx="8" fill="#6366f1" />
          <g>
            <animateTransform attributeName="transform" type="rotate" from="0 210 112" to="360 210 112" dur="3.4s" repeatCount="indefinite" />
            <circle cx="210" cy="112" r="24" fill="none" stroke={accent} strokeWidth="6" strokeDasharray="10 6" />
            <circle cx="210" cy="88" r="9" fill="#f59e0b" />
          </g>
          <text x="210" y="186" textAnchor="middle" fontSize="11" fontWeight="700" fill="#312e81">
            Matras empuk · Dagu ke dada saat guling depan
          </text>
        </>
      )}

      {type === "swim" && (
        <>
          <rect x="24" y="68" width="372" height="96" rx="16" fill="#06b6d4" opacity="0.45" />
          <path d="M24 88 Q 70 74 116 88 T 208 88 T 300 88 T 396 88" fill="none" stroke="#0284c7" strokeWidth="4">
            <animate attributeName="d" dur="2.6s" repeatCount="indefinite" values="M24 88 Q 70 74 116 88 T 208 88 T 300 88 T 396 88;M24 82 Q 70 96 116 82 T 208 82 T 300 82 T 396 82;M24 88 Q 70 74 116 88 T 208 88 T 300 88 T 396 88" />
          </path>
          {[140, 210, 280].map((bx, i) => (
            <circle key={bx} cx={bx} cy="130" r="6" fill="#ffffff" opacity="0.85">
              <animate attributeName="cy" values="142;88" dur={`${1.8 + i * 0.35}s`} repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.9;0.1" dur={`${1.8 + i * 0.35}s`} repeatCount="indefinite" />
            </circle>
          ))}
          <text x="210" y="188" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0e7490">
            Pengenalan air dangkal · Tiup gelembung napas &amp; awasi keselamatan
          </text>
        </>
      )}
    </svg>
  );
};

export const PermainanOlahragaPjokLab: React.FC = () => {
  const [jenjang, setJenjang] = useState<JenjangFilter>("all");
  const [cat, setCat] = useState<CategoryId>("bola_besar");
  const [selectedId, setSelectedId] = useState<string>("sepak_bola");
  const [showQuiz, setShowQuiz] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  const [quizIdx, setQuizIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);

  const timerRef = useRef<number | null>(null);
  const tokenRef = useRef(0);

  const visibleTopics = TOPICS.filter(
    (t) =>
      t.category === cat &&
      (jenjang === "all" || t.jenjang === "1-6" || t.jenjang === jenjang)
  );
  const active =
    visibleTopics.find((t) => t.id === selectedId) || visibleTopics[0] || TOPICS[0];

  const stopSpeech = () => {
    tokenRef.current += 1;
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  };

  useEffect(() => stopSpeech, [selectedId, cat, showQuiz]);

  const speakCalm = (text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (speaking) {
      stopSpeech();
      return;
    }
    stopSpeech();
    const token = tokenRef.current;
    const parts = text.split(/(?<=[.!?])\s+/).filter(Boolean);
    const next = () => {
      if (tokenRef.current !== token) return;
      const s = parts.shift();
      if (!s) {
        setSpeaking(false);
        return;
      }
      const utt = new SpeechSynthesisUtterance(s);
      utt.lang = "id-ID";
      utt.rate = 0.86;
      utt.pitch = 1.02;
      utt.onend = () => {
        if (tokenRef.current !== token) return;
        if (parts.length === 0) setSpeaking(false);
        else timerRef.current = window.setTimeout(next, 450);
      };
      utt.onerror = () => setSpeaking(false);
      window.speechSynthesis.speak(utt);
    };
    setSpeaking(true);
    next();
  };

  const qItem = SPORTS_QUIZ[quizIdx];

  return (
    <div className="space-y-4 text-slate-900">
      {/* Top Controls: Jenjang + Mode + Voice */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold text-slate-500 mr-1">Jenjang:</span>
          {(
            [
              { id: "all", label: "Semua SD" },
              { id: "1-3", label: "Kelas I–III" },
              { id: "4-6", label: "Kelas IV–VI" },
            ] as Array<{ id: JenjangFilter; label: string }>
          ).map((j) => (
            <button
              key={j.id}
              type="button"
              onClick={() => setJenjang(j.id)}
              className={`h-8 px-3 rounded-full text-xs font-bold border transition ${
                jenjang === j.id
                  ? "bg-[#0b1f3a] border-[#0b1f3a] text-white"
                  : "bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {j.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => speakCalm(active.narration)}
            className={`h-8 px-3 rounded-full text-xs font-bold border inline-flex items-center gap-1.5 transition ${
              speaking
                ? "bg-amber-400 border-amber-500 text-slate-900"
                : "bg-sky-50 border-sky-300 text-sky-900 hover:bg-sky-100"
            }`}
          >
            {speaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            <span>{speaking ? "Hentikan" : "Narasi"}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowQuiz((v) => !v)}
            className={`h-8 px-3.5 rounded-full text-xs font-bold transition ${
              showQuiz ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-800 hover:bg-slate-200"
            }`}
          >
            {showQuiz ? "Kembali ke Materi" : "Kuis Singkat"}
          </button>
        </div>
      </div>

      {showQuiz ? (
        <div className="rounded-3xl bg-slate-50 border-2 border-indigo-200 p-5 sm:p-6 space-y-4 max-w-2xl mx-auto">
          {done ? (
            <div className="text-center space-y-3 py-4">
              <div className="text-xs font-extrabold uppercase text-emerald-700">Kuis Selesai!</div>
              <div className="font-lentera font-extrabold text-3xl text-[#0b1f3a]">
                Skor {score} / {SPORTS_QUIZ.length}
              </div>
              <button
                type="button"
                onClick={() => {
                  setQuizIdx(0);
                  setPicked(null);
                  setScore(0);
                  setDone(false);
                }}
                className="h-9 px-5 rounded-full bg-indigo-600 text-white text-xs font-bold"
              >
                Ulangi Kuis
              </button>
            </div>
          ) : (
            <>
              <div className="flex justify-between text-xs font-bold text-slate-500">
                <span>Soal {quizIdx + 1} / {SPORTS_QUIZ.length}</span>
                <span className="text-emerald-700">Skor: {score}</span>
              </div>
              <h3 className="font-lentera font-extrabold text-base sm:text-lg text-[#0b1f3a]">
                {qItem.q}
              </h3>
              <div className="grid grid-cols-1 gap-2">
                {qItem.options.map((opt, idx) => {
                  const isRight = idx === qItem.answer;
                  const isPicked = picked === idx;
                  let cls = "bg-white border-slate-200 hover:border-indigo-400";
                  if (picked !== null) {
                    if (isRight) cls = "bg-emerald-100 border-emerald-500 font-bold text-emerald-950";
                    else if (isPicked) cls = "bg-rose-100 border-rose-500 text-rose-950";
                    else cls = "bg-white border-slate-200 text-slate-400";
                  }
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={picked !== null}
                      onClick={() => {
                        setPicked(idx);
                        if (idx === qItem.answer) setScore((s) => s + 1);
                      }}
                      className={`rounded-2xl border-2 px-4 py-2.5 text-left text-xs sm:text-sm flex items-center gap-3 ${cls}`}
                    >
                      <span className="flex-1">{opt}</span>
                      {picked !== null && isRight && <CheckCircle2 className="w-5 h-5 text-emerald-600" />}
                      {picked !== null && isPicked && !isRight && <XCircle className="w-5 h-5 text-rose-600" />}
                    </button>
                  );
                })}
              </div>
              {picked !== null && (
                <div className="space-y-2">
                  <p className="rounded-xl bg-white border border-indigo-200 p-3 text-xs text-slate-800">{qItem.explain}</p>
                  <button
                    type="button"
                    onClick={() => {
                      if (quizIdx + 1 >= SPORTS_QUIZ.length) setDone(true);
                      else {
                        setQuizIdx((i) => i + 1);
                        setPicked(null);
                      }
                    }}
                    className="h-8 px-4 rounded-full bg-[#0b1f3a] text-white text-xs font-bold"
                  >
                    {quizIdx + 1 >= SPORTS_QUIZ.length ? "Lihat Skor" : "Berikutnya"}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      ) : (
        <>
          {/* Category Pills */}
          <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-3">
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setCat(c.id);
                  const first = TOPICS.find((t) => t.category === c.id);
                  if (first) setSelectedId(first.id);
                }}
                className={`h-8 px-3.5 rounded-full text-xs font-extrabold transition ${
                  cat === c.id
                    ? "bg-[#0b5ed7] text-white shadow-sm"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          {visibleTopics.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center text-xs text-slate-600">
              Cabang pada kategori ini lebih difokuskan untuk <strong>Kelas IV–VI</strong>. Pilih{" "}
              <strong>Kelas IV–VI</strong> atau <strong>Semua SD</strong> di atas untuk membukanya.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              {/* Left visual animation + topic switcher */}
              <div className="lg:col-span-6 space-y-3">
                {visibleTopics.length > 1 && (
                  <div className="flex flex-wrap gap-1.5">
                    {visibleTopics.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setSelectedId(t.id)}
                        style={{ backgroundColor: active.id === t.id ? t.accent : undefined }}
                        className={`h-8 px-3 rounded-full text-xs font-bold border transition ${
                          active.id === t.id
                            ? "text-white border-transparent shadow-sm"
                            : "bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200"
                        }`}
                      >
                        {t.name}
                      </button>
                    ))}
                  </div>
                )}
                <AnimatedSportVisual type={active.visualType} accent={active.accent} />
              </div>

              {/* Right details */}
              <div className="lg:col-span-6 space-y-3">
                <div className="space-y-1">
                  <span
                    style={{ backgroundColor: active.accent }}
                    className="inline-block px-2.5 py-0.5 rounded-full text-white text-[10px] font-extrabold uppercase tracking-wide"
                  >
                    Jenjang Kelas {active.jenjang === "1-6" ? "I–VI" : active.jenjang}
                  </span>
                  <h3 className="font-lentera font-extrabold text-xl text-[#0b1f3a]">
                    {active.name}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                    {active.summary}
                  </p>
                </div>

                <div className="rounded-2xl bg-sky-50 border border-sky-200 p-3.5 space-y-1.5">
                  <div className="text-[11px] font-extrabold uppercase tracking-wide text-sky-800">
                    Keterampilan Utama
                  </div>
                  <ul className="space-y-1 text-xs text-slate-800 font-medium">
                    {active.skills.map((sk, i) => (
                      <li key={i}>• {sk}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 space-y-1.5">
                  <div className="text-[11px] font-extrabold uppercase tracking-wide text-slate-700">
                    Langkah Latihan Bertahap
                  </div>
                  <ol className="space-y-1 text-xs text-slate-800">
                    {active.steps.map((st, i) => (
                      <li key={i}>
                        <strong className="text-[#0b5ed7]">{i + 1}.</strong> {st}
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="flex items-start gap-2 rounded-2xl bg-emerald-50 border border-emerald-200 p-3 text-xs font-semibold text-emerald-900">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{active.safety}</span>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
