import React, { useEffect, useRef, useState } from "react";
import {
  Activity,
  CheckCircle2,
  HeartPulse,
  ShieldCheck,
  Volume2,
  VolumeX,
  XCircle,
} from "lucide-react";

type TabId = "kebugaran" | "kalkulator" | "kesehatan" | "kuis";

const FITNESS_PILLARS = [
  {
    id: "kekuatan",
    title: "Kekuatan Otot",
    color: "#ea580c",
    example: "Push-up dinding, squat ringan, tarik tambang beregu.",
    tip: "Gerakkan tubuh perlahan dengan napas teratur.",
  },
  {
    id: "kelenturan",
    title: "Kelenturan (Fleksibilitas)",
    color: "#7c3aed",
    example: "Peregangan bahu, mencium lutut, senam ringan.",
    tip: "Tahan peregangan 8–10 hitungan tanpa memantul.",
  },
  {
    id: "keseimbangan",
    title: "Keseimbangan",
    color: "#0284c7",
    example: "Sikap pesawat terbang, berdiri 1 kaki, berjalan di garis lurus.",
    tip: "Fokuskan pandangan pada satu titik di depan.",
  },
  {
    id: "kelincahan",
    title: "Kelincahan (Agility)",
    color: "#059669",
    example: "Lari zig-zag melewati kerucut (cone), shuttle run pendek.",
    tip: "Tekuk lutut ringan saat berbelok cepat.",
  },
  {
    id: "daya_tahan",
    title: "Daya Tahan Jantung",
    color: "#e11d48",
    example: "Joging santai 5–10 menit, lompat tali ceria, senam irama.",
    tip: "Minum air putih sebelum dan sesudah beraktivitas.",
  },
];

const HEALTH_TOPICS = [
  {
    id: "kebersihan",
    jenjang: "Kelas I–III",
    title: "Kebersihan Diri & Lingkungan",
    points: [
      "Cuci tangan pakai sabun di air mengalir sebelum makan & setelah bermain.",
      "Mandi teratur 2× sehari, gosok gigi pagi & malam, serta potong kuku rapi.",
      "Buang sampah pada tempatnya agar lingkungan sekolah bebas jentik nyamuk.",
    ],
    narration:
      "Menjaga kebersihan diri dan lingkungan melindungi kita dari kuman penyakit. Biasakan cuci tangan pakai sabun, mandi dua kali sehari, gosok gigi, dan selalu buang sampah pada tempatnya.",
  },
  {
    id: "gizi",
    jenjang: "Kelas I–VI",
    title: "Makanan Bergizi (Isi Piringku)",
    points: [
      "Makanan pokok: nasi, jagung, ubi, atau roti sebagai sumber tenaga.",
      "Lauk pauk: ikan, telur, tempe, tahu untuk pertumbuhan tubuh.",
      "Sayur & buah berwarna-warni serta air putih 6–8 gelas setiap hari.",
    ],
    narration:
      "Isi Piringku mengingatkan kita untuk makan makanan seimbang: makanan pokok sumber tenaga, lauk pauk sumber protein, serta sayur dan buah yang kaya vitamin. Jangan lupa minum air putih setiap hari.",
  },
  {
    id: "penyakit",
    jenjang: "Kelas IV–VI",
    title: "Pencegahan Penyakit Menular & Tidak Menular",
    points: [
      "Menular (flu, DBD, diare): hindari kontak dekat saat sakit, jaga kebersihan air & 3M Plus.",
      "Tidak menular (obesitas, kurang bugar): aktif bergerak 60 menit sehari dan kurangi minuman manis.",
      "Istirahat cukup 8–10 jam per malam agar daya tahan tubuh kuat.",
    ],
    narration:
      "Penyakit menular seperti flu dan demam berdarah dicegah dengan hidup bersih dan menjaga lingkungan. Penyakit tidak menular dicegah dengan rajin berolahraga, mengurangi gula berlebih, dan tidur cukup.",
  },
  {
    id: "cedera",
    jenjang: "Kelas IV–VI",
    title: "Penanganan Cedera Ringan (RICE)",
    points: [
      "R — Rest (Istirahat): hentikan aktivitas dan duduk tenang.",
      "I — Ice (Es): kompres bagian memar/terkilir dengan es dibungkus kain ±10–15 menit.",
      "C — Compression & E — Elevation: balut lembut & tinggikan bagian kaki yang bengkak, lalu lapor guru/UKS.",
    ],
    narration:
      "Jika terjadi memar atau terkilir ringan saat berolahraga, ingat prinsip RICE: istirahatkan bagian yang sakit, kompres es terbungkus kain, balut lembut, tinggikan, dan segera lapor kepada guru atau UKS.",
  },
  {
    id: "reproduksi",
    jenjang: "Kelas IV–VI",
    title: "Kebersihan Alat Reproduksi (Usia SD)",
    points: [
      "Ganti pakaian dalam yang bersih dan kering minimal 2× sehari.",
      "Basuh dengan air bersih dari arah depan ke belakang setelah buang air, lalu keringkan.",
      "Pahami batas tubuh pribadi: tidak boleh disentuh sembarangan dan segera lapor orang tua/guru jika merasa tidak nyaman.",
    ],
    narration:
      "Menjaga kebersihan area pribadi sangat penting untuk kesehatan. Ganti pakaian dalam bersih setiap hari, basuh dengan air bersih, keringkan, dan segera laporkan kepada orang tua atau guru bila ada yang membuat tidak nyaman.",
  },
  {
    id: "napza",
    jenjang: "Kelas IV–VI",
    title: "Bahaya Rokok & NAPZA",
    points: [
      "Rokok mengandung nikotin & asap beracun yang merusak paru-paru dan jantung.",
      "NAPZA (Narkoba, Psikotropika, Zat Adiktif) merusak otak, masa depan, serta dilarang hukum.",
      "Berani berkata TIDAK jika diajak mencoba, dan isi waktu dengan olahraga serta hobi positif.",
    ],
    narration:
      "Rokok dan NAPZA sangat berbahaya bagi paru-paru, jantung, dan otak anak yang sedang tumbuh. Selalu berani berkata tidak, pilih teman yang baik, dan salurkan semangat ke dalam olahraga yang menyehatkan.",
  },
];

const HEALTH_QUIZ = [
  {
    q: "Langkah pertama (huruf R) dalam prinsip penanganan cedera ringan RICE adalah...",
    options: ["Run (Berlari terus)", "Rest (Mengistirahatkan bagian yang cedera)", "Roll (Berguling)", "Read (Membaca)"],
    answer: 1,
    explain: "Tepat! R adalah Rest — segera hentikan aktivitas dan istirahatkan bagian tubuh yang cedera.",
  },
  {
    q: "Mengapa kita perlu rajin bergerak dan mengurangi minuman terlalu manis?",
    options: [
      "Mencegah penyakit tidak menular & menjaga kebugaran jantung",
      "Supaya cepat lelah di kelas",
      "Agar tidak perlu makan sayur",
      "Supaya bisa begadang",
    ],
    answer: 0,
    explain: "Benar! Aktif bergerak dan makan gizi seimbang membantu tubuh bugar dan kuat.",
  },
  {
    q: "Sikap terbaik jika ada orang mengajak mencoba rokok atau zat berbahaya adalah...",
    options: [
      "Mencoba sedikit karena penasaran",
      "Ikut-ikutan biar dianggap keren",
      "Berani berkata TIDAK dan melapor kepada guru/orang tua",
      "Menyimpan diam-diam di tas",
    ],
    answer: 2,
    explain: "Hebat! Berani menolak melindungi kesehatan dan masa depanmu.",
  },
];

export const KebugaranKesehatanPjokLab: React.FC = () => {
  const [tab, setTab] = useState<TabId>("kebugaran");
  const [healthId, setHealthId] = useState<string>("kebersihan");
  const [speaking, setSpeaking] = useState(false);

  // Personal fitness pulse calculator
  const [pulseRest, setPulseRest] = useState(82);
  const [pulseAfter, setPulseAfter] = useState(124);
  const [activeMin, setActiveMin] = useState(30);

  // Quiz
  const [quizIdx, setQuizIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);

  const timerRef = useRef<number | null>(null);
  const tokenRef = useRef(0);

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

  useEffect(() => stopSpeech, [tab, healthId]);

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

  const activeHealth = HEALTH_TOPICS.find((h) => h.id === healthId) || HEALTH_TOPICS[0];
  const pulseDiff = Math.max(0, pulseAfter - pulseRest);
  const fitnessFeedback =
    activeMin >= 45 && pulseAfter <= 165
      ? "Sangat Bugar! Aktivitas fisik harianmu mendekati anjuran anak SD (60 menit/hari)."
      : activeMin >= 25
        ? "Cukup Baik! Tambah 10–15 menit permainan aktif agar daya tahan jantung makin kuat."
        : "Yuk Mulai Bergerak! Awali dengan jalan santai atau senam ceria bersama teman.";

  const qItem = HEALTH_QUIZ[quizIdx];

  return (
    <div className="space-y-4 text-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex flex-wrap rounded-full bg-slate-100 border border-slate-200 p-1 gap-0.5">
          {(
            [
              { id: "kebugaran", label: "Kebugaran" },
              { id: "kalkulator", label: "Ukur Denyut Nadi" },
              { id: "kesehatan", label: "Kesehatan & NAPZA" },
              { id: "kuis", label: "Kuis" },
            ] as Array<{ id: TabId; label: string }>
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`h-8 px-3.5 rounded-full text-xs font-extrabold transition ${
                tab === t.id ? "bg-[#0b1f3a] text-white" : "text-slate-700 hover:text-slate-900"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === "kesehatan" && (
          <button
            type="button"
            onClick={() => speakCalm(activeHealth.narration)}
            className={`h-8 px-3 rounded-full border text-xs font-bold inline-flex items-center gap-1.5 ${
              speaking ? "bg-amber-400 border-amber-500 text-slate-900" : "bg-sky-50 border-sky-300 text-sky-900"
            }`}
          >
            {speaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            <span>{speaking ? "Hentikan" : "Narasi"}</span>
          </button>
        )}
      </div>

      {tab === "kebugaran" && (
        <div className="space-y-3">
          <p className="text-xs sm:text-sm text-slate-700">
            Lima komponen utama kebugaran jasmani SD agar tubuh kuat, lentur, seimbang, dan tidak mudah lelah:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {FITNESS_PILLARS.map((f) => (
              <div
                key={f.id}
                style={{ borderTopColor: f.color }}
                className="rounded-2xl bg-slate-50 border border-slate-200 border-t-4 p-4 space-y-1.5"
              >
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 shrink-0" style={{ color: f.color }} />
                  <h3 className="font-lentera font-bold text-sm text-[#0b1f3a]">{f.title}</h3>
                </div>
                <p className="text-xs text-slate-800 font-medium leading-relaxed">
                  <strong>Contoh:</strong> {f.example}
                </p>
                <p className="text-[11px] text-slate-600">💡 {f.tip}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "kalkulator" && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center rounded-3xl bg-rose-50/60 border-2 border-rose-200 p-5">
          <div className="md:col-span-6 space-y-4">
            <div className="flex items-center gap-2 text-rose-700 font-extrabold text-sm">
              <HeartPulse className="w-5 h-5" />
              <span>Pengukuran Kebugaran &amp; Denyut Nadi Pribadi</span>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">
              Hitung denyut di pergelangan tangan selama 15 detik lalu kalikan 4. Bandingkan saat istirahat dan setelah beraktivitas!
            </p>
            <div className="space-y-3">
              <label className="block space-y-1">
                <div className="flex justify-between text-xs font-bold">
                  <span>Denyut Nadi Istirahat</span>
                  <span className="font-mono text-sky-700">{pulseRest} / menit</span>
                </div>
                <input
                  type="range"
                  min={60}
                  max={115}
                  value={pulseRest}
                  onChange={(e) => setPulseRest(Number(e.target.value))}
                  className="w-full accent-sky-600"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-xs font-bold">
                  <span>Denyut Setelah Olahraga</span>
                  <span className="font-mono text-rose-700">{pulseAfter} / menit</span>
                </div>
                <input
                  type="range"
                  min={80}
                  max={185}
                  value={pulseAfter}
                  onChange={(e) => setPulseAfter(Number(e.target.value))}
                  className="w-full accent-rose-600"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-xs font-bold">
                  <span>Durasi Aktif Hari Ini</span>
                  <span className="font-mono text-emerald-700">{activeMin} menit</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={90}
                  value={activeMin}
                  onChange={(e) => setActiveMin(Number(e.target.value))}
                  className="w-full accent-emerald-600"
                />
              </label>
            </div>
          </div>

          <div className="md:col-span-6 rounded-2xl bg-white border border-rose-200 p-5 space-y-3 text-center">
            <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
              Kenaikan Detak Jantung
            </div>
            <div className="font-lentera font-black text-4xl text-rose-600">
              +{pulseDiff} bpm
            </div>
            <div className="h-4 w-full rounded-full bg-slate-100 overflow-hidden flex">
              <div
                style={{ width: `${Math.min(100, (pulseRest / 185) * 100)}%` }}
                className="bg-sky-500 h-full transition-all"
              />
              <div
                style={{ width: `${Math.min(100, (pulseDiff / 185) * 100)}%` }}
                className="bg-rose-500 h-full transition-all"
              />
            </div>
            <p className="text-xs font-semibold text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-xl p-3 leading-relaxed">
              {fitnessFeedback}
            </p>
          </div>
        </div>
      )}

      {tab === "kesehatan" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-5 flex flex-wrap lg:flex-col gap-1.5">
            {HEALTH_TOPICS.map((h) => {
              const active = h.id === activeHealth.id;
              return (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => setHealthId(h.id)}
                  className={`rounded-2xl px-3.5 py-2.5 text-left border transition w-full ${
                    active
                      ? "bg-[#0b5ed7] border-[#0b5ed7] text-white shadow-sm"
                      : "bg-slate-50 border-slate-200 text-slate-800 hover:bg-sky-50"
                  }`}
                >
                  <div className={`text-[10px] font-bold ${active ? "text-sky-100" : "text-slate-500"}`}>
                    {h.jenjang}
                  </div>
                  <div className="text-xs sm:text-sm font-extrabold">{h.title}</div>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-7 rounded-3xl bg-sky-50 border-2 border-sky-200 p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-white border border-sky-300 text-[10px] font-extrabold text-sky-900">
                {activeHealth.jenjang}
              </span>
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
            </div>
            <h3 className="font-lentera font-extrabold text-xl text-[#0b1f3a]">
              {activeHealth.title}
            </h3>
            <ul className="space-y-2">
              {activeHealth.points.map((pt, i) => (
                <li
                  key={i}
                  className="rounded-xl bg-white border border-sky-200 px-3.5 py-2.5 text-xs sm:text-sm text-slate-800 font-medium leading-relaxed"
                >
                  <strong className="text-[#0b5ed7] mr-1">{i + 1}.</strong>
                  {pt}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {tab === "kuis" && (
        <div className="rounded-3xl bg-slate-50 border-2 border-indigo-200 p-5 sm:p-6 space-y-4 max-w-2xl mx-auto">
          {done ? (
            <div className="text-center space-y-3 py-4">
              <div className="text-xs font-extrabold uppercase text-emerald-700">Kuis Selesai!</div>
              <div className="font-lentera font-extrabold text-3xl text-[#0b1f3a]">
                Skor {score} / {HEALTH_QUIZ.length}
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
                <span>Soal {quizIdx + 1} / {HEALTH_QUIZ.length}</span>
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
                      if (quizIdx + 1 >= HEALTH_QUIZ.length) setDone(true);
                      else {
                        setQuizIdx((i) => i + 1);
                        setPicked(null);
                      }
                    }}
                    className="h-8 px-4 rounded-full bg-[#0b1f3a] text-white text-xs font-bold"
                  >
                    {quizIdx + 1 >= HEALTH_QUIZ.length ? "Lihat Skor" : "Berikutnya"}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};
