import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ClipboardCheck, Download, Plus, Trash2, X } from 'lucide-react';
import type { SportQuickPack } from '../lib/sportQuickData';

interface SavedRubricEntry {
  id: string;
  sport: string;
  student: string;
  kelas: string;
  scores: Record<string, number>;
  finalScore: number;
  grade: string;
  savedAt: string;
}

const STORAGE_KEY = 'volitrack_rubric_entries_v1';

function loadEntries(): SavedRubricEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as SavedRubricEntry[]) : [];
  } catch {
    return [];
  }
}

function saveEntries(entries: SavedRubricEntry[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // ignore storage errors
  }
}

function getGrade(score: number): string {
  if (score >= 90) return 'Sangat Baik';
  if (score >= 78) return 'Baik';
  if (score >= 65) return 'Cukup';
  return 'Perlu Bimbingan';
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

interface PracticeRubricModalProps {
  open: boolean;
  onClose: () => void;
  pack: SportQuickPack;
}

/**
 * Classroom practice assessment rubric card for PJOK teachers.
 * Computes 0-100 score + predicate, saves per-sport records in localStorage,
 * and exports a printable HTML recap (zero window.open).
 */
export function PracticeRubricModal({ open, onClose, pack }: PracticeRubricModalProps) {
  const [student, setStudent] = useState('');
  const [kelas, setKelas] = useState('');
  const [scores, setScores] = useState<Record<string, number>>({});
  const [entries, setEntries] = useState<SavedRubricEntry[]>(() => loadEntries());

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
      const defaults: Record<string, number> = {};
      for (const c of pack.rubric) defaults[c.id] = 3;
      setScores(defaults);
    }
  }, [open, pack.sport, pack.rubric]);

  if (!open || typeof document === 'undefined') return null;

  const maxScore = pack.rubric.length * 4;
  const rawTotal = pack.rubric.reduce((sum, c) => sum + (scores[c.id] ?? 3), 0);
  const finalScore = Math.round((rawTotal / maxScore) * 100);
  const grade = getGrade(finalScore);
  const sportEntries = entries.filter((e) => e.sport === pack.sport);

  const handleSave = () => {
    const cleanName = student.trim();
    if (!cleanName) return;
    const entry: SavedRubricEntry = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      sport: pack.sport,
      student: cleanName,
      kelas: kelas.trim() || '-',
      scores: { ...scores },
      finalScore,
      grade,
      savedAt: new Date().toLocaleDateString('id-ID'),
    };
    const next = [entry, ...entries];
    setEntries(next);
    saveEntries(next);
    setStudent('');
  };

  const handleDelete = (id: string) => {
    const next = entries.filter((e) => e.id !== id);
    setEntries(next);
    saveEntries(next);
  };

  const handleExportHtml = () => {
    const rows = sportEntries
      .map(
        (e, i) => `<tr>
          <td>${i + 1}</td>
          <td>${escapeHtml(e.student)}</td>
          <td>${escapeHtml(e.kelas)}</td>
          ${pack.rubric.map((c) => `<td style="text-align:center;">${e.scores[c.id] ?? '-'}</td>`).join('')}
          <td style="text-align:center;font-weight:700;">${e.finalScore}</td>
          <td>${escapeHtml(e.grade)}</td>
          <td>${escapeHtml(e.savedAt)}</td>
        </tr>`,
      )
      .join('');
    const html = `<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><title>Rekap Nilai Praktik ${escapeHtml(pack.title)}</title>
<style>body{font-family:Arial,sans-serif;margin:24px;color:#0f172a}table{width:100%;border-collapse:collapse;font-size:12px;margin-top:12px}th,td{border:1px solid #cbd5e1;padding:7px}th{background:#0f172a;color:#fff}</style></head>
<body><h2>Rekap Penilaian Praktik PJOK — ${escapeHtml(pack.title)}</h2><div>KKG PJOK Kec. Sukomoro</div>
<table><thead><tr><th>No</th><th>Nama Siswa</th><th>Kelas</th>${pack.rubric.map((c) => `<th>${escapeHtml(c.title)}</th>`).join('')}<th>Nilai</th><th>Predikat</th><th>Tanggal</th></tr></thead><tbody>${rows}</tbody></table></body></html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Rubrik_Praktik_${pack.sport}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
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
      aria-label={`Rubrik Penilaian ${pack.title}`}
    >
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-950 text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-800 px-4 py-3">
          <div className="flex items-center gap-2 min-w-0">
            <ClipboardCheck className="h-5 w-5 text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-extrabold text-white truncate">
                Rubrik Penilaian Praktik — {pack.title}
              </h2>
              <p className="text-[11px] text-slate-400">
                Hitung nilai praktik otomatis (skala 1–4 → 0–100) &amp; simpan rekap guru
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

        <div className="min-h-0 flex-1 overflow-y-auto p-4 space-y-4">
          {/* Student Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              value={student}
              onChange={(e) => setStudent(e.target.value)}
              placeholder="Nama siswa..."
              className="sm:col-span-2 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs sm:text-sm text-white placeholder-slate-400 focus:border-amber-400 focus:outline-none"
            />
            <input
              type="text"
              value={kelas}
              onChange={(e) => setKelas(e.target.value)}
              placeholder="Kelas (mis. 5A)"
              className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs sm:text-sm text-white placeholder-slate-400 focus:border-amber-400 focus:outline-none"
            />
          </div>

          {/* Criteria Rows */}
          <div className="space-y-2.5">
            {pack.rubric.map((c) => {
              const cur = scores[c.id] ?? 3;
              return (
                <div key={c.id} className="rounded-xl border border-slate-800 bg-slate-900/75 p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-extrabold text-white">{c.title}</span>
                    <span className="rounded-md bg-amber-400/20 px-2 py-0.5 text-[11px] font-extrabold text-amber-300 tabular-nums">
                      Skor {cur}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {c.levels.map((desc, idx) => {
                      const val = idx + 1;
                      const active = cur === val;
                      return (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setScores((prev) => ({ ...prev, [c.id]: val }))}
                          className={`rounded-lg border p-2 text-left text-[11px] leading-snug transition cursor-pointer ${
                            active
                              ? 'border-emerald-400 bg-emerald-950/70 text-emerald-100 font-bold'
                              : 'border-slate-700 bg-slate-950/70 text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          <div className="font-black text-amber-300 mb-0.5">{val}</div>
                          <div>{desc}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Live Total Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/45 bg-emerald-950/40 px-4 py-3">
            <div>
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">
                Nilai Akhir Otomatis
              </div>
              <div className="text-2xl font-black text-white tabular-nums">
                {finalScore} <span className="text-xs font-bold text-emerald-300">· {grade}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSave}
              disabled={!student.trim()}
              className="flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-emerald-400 disabled:opacity-45 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Simpan Nilai
            </button>
          </div>

          {/* Saved Entries */}
          {sportEntries.length > 0 && (
            <div className="space-y-2 border-t border-slate-800 pt-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-slate-200">
                  Rekap Tersimpan ({sportEntries.length} siswa)
                </span>
                <button
                  type="button"
                  onClick={handleExportHtml}
                  className="flex items-center gap-1 rounded-lg border border-slate-600 bg-slate-800 px-2.5 py-1 text-[11px] font-bold text-sky-300 hover:bg-slate-700 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  Unduh Rekap HTML
                </button>
              </div>
              <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                {sportEntries.map((e) => (
                  <div
                    key={e.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-bold text-white">{e.student}</span>{' '}
                      <span className="text-slate-400">({e.kelas})</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-black text-emerald-300 tabular-nums">{e.finalScore}</span>
                      <span className="text-[10px] text-slate-400 hidden sm:inline">{e.grade}</span>
                      <button
                        type="button"
                        onClick={() => handleDelete(e.id)}
                        className="rounded p-1 text-rose-400 hover:bg-rose-950 cursor-pointer"
                        aria-label={`Hapus nilai ${e.student}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>,
    portalTarget,
  );
}
