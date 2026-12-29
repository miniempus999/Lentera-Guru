import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Award, CheckCircle2, HelpCircle, RotateCcw, X, XCircle } from 'lucide-react';
import { sportAudio } from '../lib/sportAudioEngine';
import type { SportQuickPack } from '../lib/sportQuickData';

interface QuickQuizModalProps {
  open: boolean;
  onClose: () => void;
  pack: SportQuickPack;
}

/**
 * Interactive classroom closing quiz (4 MCQs per sport) with instant explanation.
 * Rendered via portal above TopBar/HUD with Esc & backdrop close.
 */
export function QuickQuizModal({ open, onClose, pack }: QuickQuizModalProps) {
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (open) {
      setIdx(0);
      setPicked(null);
      setScore(0);
      setDone(false);
    }
  }, [open, pack.sport]);

  if (!open || typeof document === 'undefined') return null;

  const q = pack.quiz[idx];
  const total = pack.quiz.length;
  const finalPct = Math.round((score / total) * 100);
  const grade =
    finalPct >= 90 ? 'Sangat Baik' : finalPct >= 75 ? 'Baik' : finalPct >= 50 ? 'Cukup' : 'Ayo Ulangi';

  const handlePick = (optIdx: number) => {
    if (picked !== null) return;
    setPicked(optIdx);
    if (optIdx === q.answerIdx) {
      setScore((s) => s + 1);
      sportAudio.playSfx('chime');
    } else {
      sportAudio.playSfx('hit_soft');
    }
  };

  const handleNext = () => {
    if (idx + 1 >= total) {
      setDone(true);
    } else {
      setIdx((i) => i + 1);
      setPicked(null);
    }
  };

  const handleRestart = () => {
    setIdx(0);
    setPicked(null);
    setScore(0);
    setDone(false);
  };

  const portalTarget = (document.fullscreenElement as HTMLElement | null) || document.body;

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/85 p-3 sm:p-5 pointer-events-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={`Kuis Cepat ${pack.title}`}
    >
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-950 text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-800 px-4 py-3">
          <div className="flex items-center gap-2 min-w-0">
            <HelpCircle className="h-5 w-5 text-sky-400 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-extrabold text-white truncate">
                Kuis Cepat — {pack.title}
              </h2>
              <p className="text-[11px] text-slate-400">
                Evaluasi singkat penutup pembelajaran di kelas
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex shrink-0 items-center gap-1 rounded-xl bg-rose-600 px-2.5 py-1.5 text-xs font-extrabold text-white hover:bg-rose-500 cursor-pointer"
          >
            <X className="h-4 w-4" />
            <span>Tutup</span>
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {done ? (
            <div className="flex flex-col items-center justify-center gap-3 py-6 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-amber-400/20 border border-amber-400/60">
                <Award className="h-9 w-9 text-amber-300" />
              </div>
              <div className="text-3xl font-black text-white tabular-nums">{finalPct} / 100</div>
              <div className="rounded-full bg-emerald-500/20 border border-emerald-400/50 px-3 py-1 text-xs font-extrabold text-emerald-300">
                Benar {score} dari {total} soal · {grade}
              </div>
              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleRestart}
                  className="flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-300 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Ulangi Kuis
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl bg-slate-800 px-4 py-2 text-xs font-bold text-slate-100 hover:bg-slate-700 cursor-pointer"
                >
                  Kembali ke 3D
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Progress */}
              <div className="flex items-center justify-between text-xs">
                <span className="font-extrabold text-amber-300">
                  Soal {idx + 1} dari {total}
                </span>
                <span className="font-bold text-slate-400 tabular-nums">Skor sementara: {score}</span>
              </div>

              <p className="text-base sm:text-lg font-extrabold leading-snug text-white">{q.q}</p>

              <div className="grid grid-cols-1 gap-2">
                {q.options.map((opt, oi) => {
                  const isCorrect = oi === q.answerIdx;
                  const isPicked = picked === oi;
                  let cls = 'border-slate-700 bg-slate-900 text-slate-100 hover:bg-slate-800';
                  if (picked !== null) {
                    if (isCorrect) {
                      cls = 'border-emerald-400 bg-emerald-950/70 text-emerald-100';
                    } else if (isPicked) {
                      cls = 'border-rose-400 bg-rose-950/70 text-rose-100';
                    } else {
                      cls = 'border-slate-800 bg-slate-900/60 text-slate-400';
                    }
                  }
                  return (
                    <button
                      key={oi}
                      type="button"
                      onClick={() => handlePick(oi)}
                      disabled={picked !== null}
                      className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left text-sm font-semibold transition cursor-pointer disabled:cursor-default ${cls}`}
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-xs font-black text-amber-300">
                        {String.fromCharCode(65 + oi)}
                      </span>
                      <span className="flex-1">{opt}</span>
                      {picked !== null && isCorrect && (
                        <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                      )}
                      {picked !== null && isPicked && !isCorrect && (
                        <XCircle className="h-4 w-4 text-rose-400 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {picked !== null && (
                <div className="space-y-3 rounded-xl border border-sky-500/40 bg-sky-950/40 p-3.5">
                  <div className="text-xs sm:text-sm leading-relaxed text-slate-100">
                    <span className="font-extrabold text-sky-300">Pembahasan: </span>
                    {q.explain}
                  </div>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="w-full rounded-xl bg-amber-400 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-300 cursor-pointer"
                  >
                    {idx + 1 >= total ? 'Lihat Skor Akhir' : 'Soal Berikutnya →'}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>,
    portalTarget,
  );
}
