import type { StudentScoreRecord } from '../types/pjok';
import { exportTable, type TableExportFormat } from '../../utils/tableExport';

const STORAGE_KEY = 'volitrack_pjok_scores_v1';

export function computeGrade(score: number): string {
  if (score >= 90) return 'A';
  if (score >= 80) return 'B';
  if (score >= 70) return 'C';
  return 'D';
}

export function computeKktp(score: number): { label: string; badgeClass: string } {
  if (score >= 90) {
    return {
      label: 'Mahir',
      badgeClass: 'bg-emerald-100 text-emerald-800 border border-emerald-200',
    };
  }
  if (score >= 80) {
    return {
      label: 'Sangat Baik',
      badgeClass: 'bg-sky-100 text-sky-800 border border-sky-200',
    };
  }
  if (score >= 70) {
    return {
      label: 'Baik',
      badgeClass: 'bg-indigo-100 text-indigo-800 border border-indigo-200',
    };
  }
  if (score >= 60) {
    return {
      label: 'Cukup',
      badgeClass: 'bg-amber-100 text-amber-800 border border-amber-200',
    };
  }
  return {
    label: 'Perlu Bimbingan',
    badgeClass: 'bg-rose-100 text-rose-800 border border-rose-200',
  };
}

export function loadScoreRecords(): StudentScoreRecord[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveScoreRecords(records: StudentScoreRecord[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    // ignore storage quota errors
  }
}

export function exportPjokRecords(
  records: StudentScoreRecord[],
  format: TableExportFormat
) {
  if (records.length === 0) return;

  const avg = Math.round(
    records.reduce((acc, r) => acc + r.averageScore, 0) / records.length
  );
  const best = Math.max(...records.map((r) => r.bestScore));
  const dateStamp = new Date().toISOString().slice(0, 10);

  exportTable(format, {
    fileName: `Rekap_Nilai_PJOK_${dateStamp}`,
    title: 'Rekapitulasi Nilai Praktik PJOK',
    subtitle: `Total ${records.length} penilaian · Rata-rata ${avg} · Skor tertinggi ${best} · Diunduh ${new Date().toLocaleString('id-ID')}`,
    sheetName: 'Rekap PJOK',
    orientation: 'landscape',
    summaryItems: [
      { label: 'Total Penilaian', value: `${records.length}` },
      { label: 'Rata-rata Kelas', value: String(avg) },
      { label: 'Skor Tertinggi', value: String(best) },
    ],
    headers: [
      'No',
      'Waktu',
      'Nama Siswa',
      'Kelas',
      'Teknik',
      'Nilai Akhir',
      'Praktik',
      'Kuis',
      'Terbaik',
      'Predikat',
      'KKTP',
      'Rep Ideal',
      'Durasi (dtk)',
      'Catatan',
    ],
    colWidths: [5, 18, 22, 10, 22, 10, 9, 8, 9, 10, 16, 9, 11, 24],
    colAlign: [
      'center',
      'left',
      'left',
      'center',
      'left',
      'center',
      'center',
      'center',
      'center',
      'center',
      'center',
      'center',
      'center',
      'left',
    ],
    rows: records.map((r, idx) => [
      idx + 1,
      new Date(r.createdAt).toLocaleString('id-ID'),
      r.studentName,
      r.className,
      r.techniqueTitle,
      r.averageScore,
      r.practiceScore ?? r.averageScore,
      r.quizScore !== undefined ? r.quizScore : '-',
      r.bestScore,
      r.grade,
      computeKktp(r.averageScore).label,
      r.validReps,
      r.holdSeconds.toFixed(1),
      r.notes,
    ]),
  });
}
