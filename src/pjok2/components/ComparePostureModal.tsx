import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, CheckCircle2, Lightbulb, Play, Scale, ShieldCheck, X, XCircle } from 'lucide-react';
import type { SportTeachingPack } from '../lib/sportComparisonData';

interface ComparePostureModalProps {
  open: boolean;
  onClose: () => void;
  pack: SportTeachingPack;
  onDemoViolation?: (violationId: string) => void;
}

/**
 * Classroom-friendly side-by-side comparison of Correct Posture (✓) vs Common Mistakes (✗).
 * Rendered via portal above all stacking contexts with Escape & backdrop close.
 */
export function ComparePostureModal({
  open,
  onClose,
  pack,
  onDemoViolation,
}: ComparePostureModalProps) {
  const [selectedIdx, setSelectedIdx] = useState(0);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const item = pack.comparisons[selectedIdx] ?? pack.comparisons[0];
  if (!item) return null;

  const portalTarget = (document.fullscreenElement as HTMLElement | null) || document.body;

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/82 p-3 sm:p-5 pointer-events-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={`Perbandingan Benar vs Salah ${pack.title}`}
    >
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-950 text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-800 px-4 py-3">
          <div className="flex items-center gap-2 min-w-0">
            <Scale className="h-5 w-5 text-amber-400 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-extrabold text-white truncate">
                Perbandingan Benar vs Salah — {pack.title}
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                Tampilkan di layar kelas agar siswa mudah mengenali kesalahan umum
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex shrink-0 items-center gap-1 rounded-xl bg-rose-600 px-2.5 py-1.5 text-xs font-extrabold text-white hover:bg-rose-500 cursor-pointer"
            aria-label="Tutup perbandingan"
          >
            <X className="h-4 w-4" />
            <span>Tutup</span>
          </button>
        </div>

        {/* Technique Switcher */}
        <div className="flex shrink-0 items-center gap-1.5 overflow-x-auto border-b border-slate-800 bg-slate-900/70 px-4 py-2">
          {pack.comparisons.map((c, idx) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                idx === selectedIdx
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
              }`}
            >
              {c.technique}
            </button>
          ))}
        </div>

        {/* Side-by-Side Body */}
        <div className="min-h-0 flex-1 overflow-y-auto p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Correct Column */}
            <div className="rounded-2xl border border-emerald-500/45 bg-emerald-950/35 p-3.5 space-y-2.5">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
                <div>
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">
                    Gerakan Benar
                  </div>
                  <div className="text-sm font-extrabold text-white">{item.correctTitle}</div>
                </div>
              </div>
              <ul className="space-y-1.5 text-[13px] leading-snug text-slate-100">
                {item.correctPoints.map((pt, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-0.5 text-emerald-400 font-black">✓</span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Wrong Column */}
            <div className="rounded-2xl border border-rose-500/45 bg-rose-950/35 p-3.5 space-y-2.5">
              <div className="flex items-center gap-2">
                <XCircle className="h-5 w-5 text-rose-400 shrink-0" />
                <div>
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-rose-300">
                    Kesalahan Umum
                  </div>
                  <div className="text-sm font-extrabold text-white">{item.wrongTitle}</div>
                </div>
              </div>
              <ul className="space-y-1.5 text-[13px] leading-snug text-slate-100">
                {item.wrongPoints.map((pt, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-0.5 text-rose-400 font-black">✗</span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Fix Tip & Safety Note */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="flex items-start gap-2 rounded-xl border border-sky-500/35 bg-sky-950/35 px-3 py-2.5">
              <Lightbulb className="h-4 w-4 text-sky-300 mt-0.5 shrink-0" />
              <div className="text-xs leading-relaxed text-slate-100">
                <span className="font-extrabold text-sky-300">Cara Memperbaiki: </span>
                {item.fixTip}
              </div>
            </div>
            <div className="flex items-start gap-2 rounded-xl border border-amber-500/35 bg-amber-950/30 px-3 py-2.5">
              <ShieldCheck className="h-4 w-4 text-amber-300 mt-0.5 shrink-0" />
              <div className="text-xs leading-relaxed text-slate-100">
                <span className="font-extrabold text-amber-300">Keselamatan: </span>
                {item.safetyNote}
              </div>
            </div>
          </div>

          {item.violationId && onDemoViolation && (
            <button
              type="button"
              onClick={() => {
                onDemoViolation(item.violationId!);
                onClose();
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-rose-600 py-2.5 text-xs font-extrabold text-white hover:bg-rose-500 cursor-pointer"
            >
              <AlertTriangle className="h-4 w-4" />
              <Play className="h-3.5 w-3.5 fill-current" />
              Peragakan Kesalahan / Pelanggaran Ini di 3D
            </button>
          )}
        </div>
      </div>
    </div>,
    portalTarget,
  );
}
