import { useMemo, useState } from 'react';
import { Award, Download, Printer, Search, Trash2, Trophy } from 'lucide-react';
import type { SportId, StudentScoreRecord, TechniqueId } from '../types/pjok';
import { computeKktp, exportPjokRecords } from '../lib/scoreStorage';
import { getTechniquesForSport } from '../lib/volleyballRules';
import { getSportBranchLabel, type BrandingConfig } from '../lib/brandingStorage';

interface ScoresViewProps {
  records: StudentScoreRecord[];
  branding: BrandingConfig;
  onChangeSport: (sport: SportId) => void;
  onOpenBranding: () => void;
  onDeleteRecord: (id: string) => void;
  onClearAll: () => void;
}

const SPORT_FILTERS: Array<{ id: 'all' | SportId; label: string }> = [
  { id: 'all', label: 'Semua Cabang' },
  { id: 'bola_voli', label: 'Voli' },
  { id: 'sepak_bola', label: 'Sepak Bola' },
  { id: 'bola_basket', label: 'Basket' },
  { id: 'atletik', label: 'Atletik' },
  { id: 'bulu_tangkis', label: 'Bulu Tangkis' },
  { id: 'senam_lantai', label: 'Senam' },
];

function getDarkKktpBadgeClass(score: number): string {
  if (score >= 90) return 'bg-emerald-400/15 text-emerald-300 border border-emerald-400/35';
  if (score >= 80) return 'bg-sky-400/15 text-sky-300 border border-sky-400/35';
  if (score >= 70) return 'bg-indigo-400/15 text-indigo-300 border border-indigo-400/35';
  if (score >= 60) return 'bg-amber-400/15 text-amber-300 border border-amber-400/35';
  return 'bg-rose-400/15 text-rose-300 border border-rose-400/35';
}

export function ScoresView({
  records,
  branding,
  onChangeSport,
  onDeleteRecord,
  onClearAll,
}: ScoresViewProps) {
  const [sportFilter, setSportFilter] = useState<'all' | SportId>('all');
  const [query, setQuery] = useState('');
  const [filterTech, setFilterTech] = useState<'all' | TechniqueId>('all');
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const volleyTechs = useMemo(() => getTechniquesForSport('bola_voli'), []);
  const soccerTechs = useMemo(() => getTechniquesForSport('sepak_bola'), []);
  const basketTechs = useMemo(() => getTechniquesForSport('bola_basket'), []);
  const atletikTechs = useMemo(() => getTechniquesForSport('atletik'), []);
  const badmintonTechs = useMemo(() => getTechniquesForSport('bulu_tangkis'), []);
  const senamTechs = useMemo(() => getTechniquesForSport('senam_lantai'), []);

  const sportTechs = useMemo(() => {
    if (sportFilter === 'bola_voli') return volleyTechs;
    if (sportFilter === 'sepak_bola') return soccerTechs;
    if (sportFilter === 'bola_basket') return basketTechs;
    if (sportFilter === 'atletik') return atletikTechs;
    if (sportFilter === 'bulu_tangkis') return badmintonTechs;
    if (sportFilter === 'senam_lantai') return senamTechs;
    return [
      ...volleyTechs,
      ...soccerTechs,
      ...basketTechs,
      ...atletikTechs,
      ...badmintonTechs,
      ...senamTechs,
    ];
  }, [sportFilter, volleyTechs, soccerTechs, basketTechs, atletikTechs, badmintonTechs, senamTechs]);

  const sportTechIds = useMemo(() => new Set(sportTechs.map((t) => t.id)), [sportTechs]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return records.filter((r) => {
      const matchSport = sportFilter === 'all' || sportTechIds.has(r.techniqueId);
      const matchTech =
        filterTech === 'all' || !sportTechIds.has(filterTech) || r.techniqueId === filterTech;
      const matchQuery =
        !q ||
        r.studentName.toLowerCase().includes(q) ||
        r.className.toLowerCase().includes(q) ||
        r.techniqueTitle.toLowerCase().includes(q);
      return matchSport && matchTech && matchQuery;
    });
  }, [records, query, filterTech, sportFilter, sportTechIds]);

  const stats = useMemo(() => {
    if (filtered.length === 0) return { count: 0, avg: 0, best: 0, reps: 0, topName: '' };
    const avg = Math.round(
      filtered.reduce((s, r) => s + r.averageScore, 0) / filtered.length,
    );
    const topRecord = filtered.reduce((bestRec, r) =>
      r.bestScore > bestRec.bestScore ? r : bestRec,
    );
    const reps = filtered.reduce((s, r) => s + r.validReps, 0);
    return {
      count: filtered.length,
      avg,
      best: topRecord.bestScore,
      reps,
      topName: topRecord.studentName,
    };
  }, [filtered]);

  const sportLabel =
    sportFilter === 'all' ? 'Semua Cabang' : getSportBranchLabel(sportFilter);

  return (
    <div className="space-y-5 print:p-0 print:max-w-none print:space-y-4">
      {/* Print-Only Official LKPD / Recap Header */}
      <div className="hidden print:block border-b-2 border-slate-900 pb-3 mb-2">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
              {branding.orgName || 'KKG PJOK Kec. Sukomoro'}
            </p>
            <h1 className="text-xl font-extrabold text-slate-950">
              LKPD &amp; Rekap Nilai Cek Postur PJOK — {sportLabel}
            </h1>
            <p className="text-xs text-slate-600 mt-0.5">
              Dicetak pada:{' '}
              {new Date().toLocaleDateString('id-ID', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </p>
          </div>
          <div className="text-right text-xs text-slate-700">
            <div className="font-bold text-slate-900">KKG PJOK Kec. Sukomoro</div>
            <div>Jumlah Siswa: {stats.count}</div>
            <div>Rata-rata Kelas: {stats.count > 0 ? stats.avg : '-'}</div>
          </div>
        </div>
        <div className="mt-2.5 pt-2 border-t border-slate-300 text-[10.5px] text-slate-700">
          <span className="font-bold text-slate-900">Rubrik KKTP (Kurikulum Merdeka): </span>
          90–100 Mahir · 80–89 Sangat Baik · 70–79 Baik · 60–69 Cukup · &lt;60 Perlu Bimbingan
        </div>
      </div>

      {/* Unified Dark Summary & Actions Panel */}
      <section className="bg-panel border border-line rounded-2xl p-6 space-y-5 print:hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-line/70">
          <div className="space-y-1 min-w-0">
            <h2 className="font-lentera font-bold text-lg text-white">
              Rekap Cek Postur — {sportLabel}
            </h2>
            <p className="text-xs text-muted leading-relaxed">
              Papan skor penilaian siswa dari kamera AI dengan Rubrik KKTP Kurikulum Merdeka, siap diunduh CSV atau dicetak sebagai LKPD/PDF.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {records.length > 0 && !confirmClearAll && (
              <button
                type="button"
                onClick={() => setConfirmClearAll(true)}
                className="h-9 px-3.5 rounded-xl bg-panel-alt border border-line hover:border-danger/60 text-xs font-semibold text-danger inline-flex items-center gap-1.5 transition whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Hapus Semua</span>
              </button>
            )}
            {confirmClearAll && (
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClearAll(false);
                  }}
                  className="h-9 px-3.5 rounded-xl bg-danger text-obsidian text-xs font-bold whitespace-nowrap"
                >
                  Ya, Hapus Semua
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(false)}
                  className="h-9 px-3 rounded-xl bg-panel-alt border border-line text-xs font-semibold text-muted hover:text-ink whitespace-nowrap"
                >
                  Batal
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="h-9 px-4 rounded-xl bg-panel-alt border border-line hover:border-emerald-400/60 text-xs font-semibold text-ink hover:text-emerald-200 inline-flex items-center gap-1.5 transition whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak LKPD / PDF</span>
            </button>
            <button
              type="button"
              disabled={filtered.length === 0}
              onClick={() => exportPjokRecords(filtered, 'xls')}
              className="h-9 px-3.5 rounded-xl bg-emerald-500/15 border border-emerald-400/50 hover:bg-emerald-500/25 disabled:opacity-45 text-emerald-300 text-xs font-bold inline-flex items-center gap-1.5 transition whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>XLS</span>
            </button>
            <button
              type="button"
              disabled={filtered.length === 0}
              onClick={() => exportPjokRecords(filtered, 'pdf')}
              className="h-9 px-3.5 rounded-xl bg-rose-500/15 border border-rose-400/50 hover:bg-rose-500/25 disabled:opacity-45 text-rose-200 text-xs font-bold inline-flex items-center gap-1.5 transition whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>PDF</span>
            </button>
            <button
              type="button"
              disabled={filtered.length === 0}
              onClick={() => exportPjokRecords(filtered, 'word')}
              className="h-9 px-3.5 rounded-xl bg-sky-brand/15 border border-sky-brand/50 hover:bg-sky-brand/25 disabled:opacity-45 text-sky-brand text-xs font-bold inline-flex items-center gap-1.5 transition whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Word</span>
            </button>
          </div>
        </div>

        {/* Summary KPI Metrics Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="rounded-xl bg-panel-alt/70 border border-line/80 p-4">
            <span className="block text-[11px] font-medium text-muted">Total Penilaian</span>
            <span className="block font-mono text-2xl sm:text-3xl font-bold tabular-nums text-white mt-1">
              {stats.count}
            </span>
          </div>
          <div className="rounded-xl bg-panel-alt/70 border border-line/80 p-4">
            <span className="block text-[11px] font-medium text-muted">Rata-rata Kelas</span>
            <span className="block font-mono text-2xl sm:text-3xl font-bold tabular-nums text-white mt-1">
              {stats.count > 0 ? stats.avg : '--'}
            </span>
          </div>
          <div className="rounded-xl bg-panel-alt/70 border border-line/80 p-4">
            <span className="block text-[11px] font-medium text-muted">Skor Tertinggi</span>
            <div className="flex items-baseline gap-2 mt-1 min-w-0">
              <span className="font-mono text-2xl sm:text-3xl font-bold tabular-nums text-amber-300 shrink-0">
                {stats.count > 0 ? stats.best : '--'}
              </span>
              {stats.topName && (
                <span className="text-xs font-medium text-muted truncate">
                  {stats.topName}
                </span>
              )}
            </div>
          </div>
          <div className="rounded-xl bg-panel-alt/70 border border-line/80 p-4">
            <span className="block text-[11px] font-medium text-muted">Repetisi Ideal</span>
            <span className="block font-mono text-2xl sm:text-3xl font-bold tabular-nums text-emerald-300 mt-1">
              {stats.reps}
            </span>
          </div>
        </div>
      </section>

      {/* Filter Toolbar */}
      <div className="space-y-3 print:hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama siswa, kelas, atau teknik..."
              className="w-full h-10 pl-10 pr-4 rounded-xl bg-panel border border-line text-xs text-ink placeholder:text-muted/60 focus:outline-none focus:border-emerald-400 transition"
            />
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-panel border border-line rounded-xl overflow-x-auto no-scrollbar max-w-full">
            {SPORT_FILTERS.map((sf) => (
              <button
                key={sf.id}
                type="button"
                onClick={() => {
                  setSportFilter(sf.id);
                  if (sf.id !== 'all') onChangeSport(sf.id);
                  setFilterTech('all');
                }}
                className={`h-8 px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition ${
                  sportFilter === sf.id
                    ? 'bg-emerald-400 text-obsidian'
                    : 'text-muted hover:text-ink'
                }`}
              >
                {sf.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 max-w-full">
          <button
            type="button"
            onClick={() => setFilterTech('all')}
            className={`h-8 px-3 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 transition ${
              filterTech === 'all'
                ? 'bg-emerald-400/15 border-emerald-400/50 text-emerald-200'
                : 'bg-panel border-line text-muted hover:text-ink'
            }`}
          >
            Semua Teknik
          </button>
          {sportTechs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilterTech(t.id)}
              className={`h-8 px-3 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 transition ${
                filterTech === t.id
                  ? 'bg-emerald-400/15 border-emerald-400/50 text-emerald-200'
                  : 'bg-panel border-line text-muted hover:text-ink'
              }`}
            >
              {t.shortTitle}
            </button>
          ))}
        </div>
      </div>

      {/* Unified Dark Scoreboard Table */}
      <div className="bg-panel border border-line rounded-2xl overflow-hidden print:bg-white print:border-slate-300 print:rounded-none">
        {filtered.length === 0 ? (
          <div className="py-14 px-6 text-center space-y-2.5">
            <Trophy className="w-8 h-8 text-emerald-300 mx-auto" />
            <p className="text-sm font-bold text-white print:text-slate-900">
              {records.length === 0
                ? 'Belum ada nilai cek postur yang disimpan'
                : 'Tidak ada data yang cocok'}
            </p>
            <p className="text-xs text-muted max-w-md mx-auto leading-relaxed print:text-slate-600">
              {records.length === 0
                ? 'Buka menu Cek Postur AI, selesaikan sesi latihan atau tes 5 bola, lalu tekan tombol Simpan Skor.'
                : 'Ubah kata kunci pencarian atau pilih cabang/teknik lainnya.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-panel-alt text-muted text-[11px] font-bold uppercase tracking-wider border-b border-line print:bg-slate-100 print:text-slate-900 print:border-slate-300">
                  <th className="py-3 px-4">#</th>
                  <th className="py-3 px-4">Siswa</th>
                  <th className="py-3 px-4">Kelas</th>
                  <th className="py-3 px-4">Teknik</th>
                  <th className="py-3 px-4 text-right">Nilai Akhir</th>
                  <th className="py-3 px-4 text-right">Praktik</th>
                  <th className="py-3 px-4 text-right">Kuis</th>
                  <th className="py-3 px-4 text-center">Predikat</th>
                  <th className="py-3 px-4 text-center">KKTP</th>
                  <th className="py-3 px-4 text-right">Repetisi</th>
                  <th className="py-3 px-4">Catatan</th>
                  <th className="py-3 px-4 text-right print:hidden">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60 text-xs sm:text-sm print:divide-slate-200">
                {filtered.map((r, idx) => {
                  const isTop = stats.count > 0 && r.bestScore === stats.best && r.bestScore >= 85;
                  const kktp = computeKktp(r.averageScore);
                  return (
                    <tr
                      key={r.id}
                      className="hover:bg-panel-alt/50 transition-colors print:hover:bg-transparent"
                    >
                      <td className="py-3 px-4 font-mono text-xs text-muted tabular-nums print:text-slate-600">
                        {String(idx + 1).padStart(2, '0')}
                      </td>
                      <td className="py-3 px-4">
                        <span className="flex items-center gap-1.5 font-semibold text-white print:text-slate-900">
                          {isTop && <Award className="w-4 h-4 text-amber-400 shrink-0" />}
                          <span>{r.studentName}</span>
                        </span>
                        <span className="block text-[11px] text-muted print:text-slate-500">
                          {new Date(r.createdAt).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-ink/90 print:text-slate-700">{r.className}</td>
                      <td className="py-3 px-4 text-ink/90 whitespace-nowrap print:text-slate-700">
                        {r.techniqueTitle}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-base font-bold tabular-nums text-emerald-300 print:text-slate-900">
                        {r.averageScore}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-muted print:text-slate-700">
                        {r.practiceScore ?? r.averageScore}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-sky-300 print:text-emerald-700">
                        {r.quizScore !== undefined ? r.quizScore : '-'}
                      </td>
                      <td className="py-3 px-4 text-center font-lentera font-bold text-white print:text-slate-900">
                        {r.grade}
                      </td>
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-md text-[11px] font-bold print:border-slate-300 print:text-slate-900 print:bg-slate-100 ${getDarkKktpBadgeClass(
                            r.averageScore,
                          )}`}
                        >
                          {kktp.label}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-ink/90 print:text-slate-700">
                        {r.validReps}
                      </td>
                      <td className="py-3 px-4 text-muted max-w-[220px] truncate print:text-slate-600">
                        {r.notes || '-'}
                      </td>
                      <td className="py-3 px-4 text-right print:hidden">
                        <button
                          type="button"
                          onClick={() => onDeleteRecord(r.id)}
                          aria-label={`Hapus nilai ${r.studentName}`}
                          className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-muted hover:text-danger hover:bg-danger/10 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Print-Only Teacher & Principal Signature Block */}
      <div className="hidden print:grid grid-cols-2 gap-12 pt-10 text-sm text-slate-900 break-inside-avoid">
        <div className="text-center space-y-16">
          <div>
            <p>Mengetahui,</p>
            <p className="font-bold">Kepala Sekolah</p>
          </div>
          <div>
            <p className="font-bold underline underline-offset-4">_____________________________</p>
            <p className="text-xs text-slate-600 mt-1">NIP. ________________________</p>
          </div>
        </div>
        <div className="text-center space-y-16">
          <div>
            <p>
              Sukomoro,{' '}
              {new Date().toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </p>
            <p className="font-bold">Guru PJOK</p>
          </div>
          <div>
            <p className="font-bold underline underline-offset-4">_____________________________</p>
            <p className="text-xs text-slate-600 mt-1">NIP. ________________________</p>
          </div>
        </div>
      </div>
    </div>
  );
}
