import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  Download,
  Loader2,
  Search,
  Trash2,
} from "lucide-react";
import { SoalAttemptRecord, ToastMessage } from "../types";
import { getExamMeta } from "../utils/soal";
import { deleteSoalResult, listSoalResults } from "../utils/soalResults";
import { exportRekapNilai } from "../utils/soalTransfer";

interface SoalRekapSectionProps {
  getAuthToken: () => Promise<string | null>;
  onNotify: (text: string, type?: ToastMessage["type"]) => void;
}

export const SoalRekapSection: React.FC<SoalRekapSectionProps> = ({
  getAuthToken,
  onNotify,
}) => {
  const [records, setRecords] = useState<SoalAttemptRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterKelas, setFilterKelas] = useState("all");
  const [filterExam, setFilterExam] = useState("all");
  const [confirmId, setConfirmId] = useState<number | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const token = await getAuthToken();
      if (!token) {
        onNotify("Sesi login berakhir. Silakan masuk kembali.", "error");
        return;
      }
      const list = await listSoalResults(token);
      setRecords(list);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Gagal memuat rekap nilai.", "error");
    } finally {
      setLoading(false);
    }
  }, [getAuthToken, onNotify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (filterKelas !== "all" && String(r.kelas) !== filterKelas) return false;
      if (filterExam !== "all" && r.examType !== filterExam) return false;
      if (!q) return true;
      return (
        r.studentName.toLowerCase().includes(q) ||
        r.studentNisn.toLowerCase().includes(q) ||
        r.mapel.toLowerCase().includes(q) ||
        r.packageTitle.toLowerCase().includes(q)
      );
    });
  }, [records, search, filterKelas, filterExam]);

  const stats = useMemo(() => {
    if (filtered.length === 0) return { avg: 0, max: 0, min: 0 };
    const scores = filtered.map((r) => r.score);
    const sum = scores.reduce((a, b) => a + b, 0);
    return {
      avg: Math.round(sum / scores.length),
      max: Math.max(...scores),
      min: Math.min(...scores),
    };
  }, [filtered]);

  const handleDelete = async (id: number) => {
    try {
      const token = await getAuthToken();
      if (!token) {
        onNotify("Sesi login berakhir. Silakan masuk kembali.", "error");
        return;
      }
      const msg = await deleteSoalResult(token, id);
      setRecords((prev) => prev.filter((r) => r.id !== id));
      setConfirmId(null);
      onNotify(msg, "info");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Gagal menghapus catatan nilai.", "error");
    }
  };

  return (
    <div className="space-y-6 animate-rise max-w-[1080px]">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[0.16em] uppercase text-sky-brand">
            Bank Soal SD
          </p>
          <h1 className="font-lentera font-extrabold text-2xl sm:text-3xl text-white mt-1">
            Rekap Nilai CBT
          </h1>
          <p className="text-sm text-muted mt-1 max-w-xl">
            Pantau hasil nilai otomatis siswa dari simulasi CBT dan unduh ke format{" "}
            <strong className="text-ink">Excel (.xls)</strong>,{" "}
            <strong className="text-ink">PDF</strong>, atau{" "}
            <strong className="text-ink">Word (.doc)</strong> yang siap cetak dan rapi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={() => {
              exportRekapNilai(filtered, "xls");
              onNotify("Rekap nilai Excel (.xls) berhasil diunduh.", "success");
            }}
            className="h-10 px-4 rounded-full bg-emerald-500/15 border border-emerald-400/50 hover:bg-emerald-500/25 text-emerald-300 font-bold text-xs inline-flex items-center gap-1.5 disabled:opacity-40 transition whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Unduh XLS</span>
          </button>
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={() => exportRekapNilai(filtered, "pdf")}
            className="h-10 px-4 rounded-full bg-rose-500/15 border border-rose-400/50 hover:bg-rose-500/25 text-rose-200 font-bold text-xs inline-flex items-center gap-1.5 disabled:opacity-40 transition whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Unduh PDF</span>
          </button>
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={() => {
              exportRekapNilai(filtered, "word");
              onNotify("Rekap nilai Word (.doc) berhasil diunduh.", "success");
            }}
            className="h-10 px-4 rounded-full bg-sky-brand/15 border border-sky-brand/50 hover:bg-sky-brand/25 text-sky-brand font-bold text-xs inline-flex items-center gap-1.5 disabled:opacity-40 transition whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Unduh Word</span>
          </button>
        </div>
      </div>

      {/* Ringkasan Statistik */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-panel border border-line rounded-2xl p-4">
          <div className="text-xs text-muted">Jumlah Data Nilai</div>
          <div className="font-lentera font-extrabold text-2xl text-white tabular-nums mt-1">
            {filtered.length}
          </div>
        </div>
        <div className="bg-panel border border-line rounded-2xl p-4">
          <div className="text-xs text-muted">Rata-Rata</div>
          <div className="font-lentera font-extrabold text-2xl text-sky-brand tabular-nums mt-1">
            {filtered.length ? stats.avg : "-"}
          </div>
        </div>
        <div className="bg-panel border border-line rounded-2xl p-4">
          <div className="text-xs text-muted">Nilai Tertinggi</div>
          <div className="font-lentera font-extrabold text-2xl text-lime-brand tabular-nums mt-1">
            {filtered.length ? stats.max : "-"}
          </div>
        </div>
        <div className="bg-panel border border-line rounded-2xl p-4">
          <div className="text-xs text-muted">Nilai Terendah</div>
          <div className="font-lentera font-extrabold text-2xl text-amber-300 tabular-nums mt-1">
            {filtered.length ? stats.min : "-"}
          </div>
        </div>
      </div>

      <section className="bg-panel border border-line rounded-3xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-sky-brand" />
            <h2 className="font-lentera font-bold text-lg text-white">Daftar Nilai Siswa</h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari siswa, NISN, mapel..."
                className="h-10 pl-9 pr-3.5 rounded-xl bg-panel-alt border border-line text-xs text-ink placeholder:text-muted/60 focus:outline-none focus:border-sky-brand w-52"
              />
            </div>

            <select
              value={filterKelas}
              onChange={(e) => setFilterKelas(e.target.value)}
              aria-label="Filter kelas"
              className="h-10 px-3 rounded-xl bg-panel-alt border border-line text-xs text-ink focus:outline-none focus:border-sky-brand"
            >
              <option value="all">Semua Kelas</option>
              {[1, 2, 3, 4, 5, 6].map((k) => (
                <option key={k} value={String(k)}>
                  Kelas {k}
                </option>
              ))}
            </select>

            <select
              value={filterExam}
              onChange={(e) => setFilterExam(e.target.value)}
              aria-label="Filter jenis asesmen"
              className="h-10 px-3 rounded-xl bg-panel-alt border border-line text-xs text-ink focus:outline-none focus:border-sky-brand"
            >
              <option value="all">Semua Ujian</option>
              <option value="harian">Harian</option>
              <option value="sts">STS</option>
              <option value="sas">SAS</option>
              <option value="tka">TKA</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="py-12 grid place-items-center text-muted text-sm gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-sky-brand" />
            <span>Memuat rekap nilai...</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center border border-dashed border-line rounded-2xl px-4">
            <p className="text-sm font-semibold text-ink">
              {records.length === 0
                ? "Belum ada nilai CBT yang tersimpan."
                : "Tidak ada data nilai yang cocok dengan filter."}
            </p>
            <p className="text-xs text-muted mt-1">
              {records.length === 0
                ? "Selesaikan satu Simulasi CBT lalu klik Simpan ke Rekap Nilai agar muncul di sini."
                : "Coba ubah kata kunci pencarian atau pilihan kelas/ujian."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse min-w-[760px]">
              <thead>
                <tr className="border-b border-line text-left text-xs text-muted">
                  <th className="py-3 pr-3 font-semibold">Siswa</th>
                  <th className="py-3 px-3 font-semibold">Kelas</th>
                  <th className="py-3 px-3 font-semibold">Ujian &amp; Mapel</th>
                  <th className="py-3 px-3 font-semibold">Benar</th>
                  <th className="py-3 px-3 font-semibold">Nilai</th>
                  <th className="py-3 px-3 font-semibold">Waktu</th>
                  <th className="py-3 pl-3 font-semibold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70">
                {filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-panel-alt/50 transition-colors">
                    <td className="py-3 pr-3">
                      <div className="font-semibold text-white">{r.studentName}</div>
                      <div className="text-xs text-muted font-mono tabular-nums">
                        {r.studentNisn ? `NISN ${r.studentNisn}` : r.studentUsername || "-"}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-xs text-ink whitespace-nowrap">
                      Kelas {r.kelas}
                      {r.rombel ? `-${r.rombel}` : ""}
                    </td>
                    <td className="py-3 px-3">
                      <div className="text-xs font-semibold text-sky-brand">
                        {getExamMeta(r.examType).shortLabel} · {r.mapel}
                      </div>
                      <div className="text-xs text-muted truncate max-w-[260px]">
                        {r.packageTitle}
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono tabular-nums text-xs text-ink whitespace-nowrap">
                      {r.correctCount}/{r.autoTotal}
                      {r.manualCount > 0 && (
                        <span className="block text-[11px] text-amber-300">
                          +{r.manualCount} uraian
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`font-lentera font-extrabold text-lg tabular-nums ${
                          r.score >= 75
                            ? "text-lime-brand"
                            : r.score >= 60
                              ? "text-amber-300"
                              : "text-danger"
                        }`}
                      >
                        {r.score}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-xs text-muted whitespace-nowrap">
                      {r.submittedAt}
                    </td>
                    <td className="py-3 pl-3 text-right whitespace-nowrap">
                      {confirmId === r.id ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void handleDelete(r.id)}
                            className="h-8 px-2.5 rounded-lg bg-danger/15 border border-danger/50 text-xs font-semibold text-danger"
                          >
                            Hapus
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmId(null)}
                            className="h-8 px-2.5 rounded-lg bg-panel-alt border border-line text-xs text-muted"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmId(r.id)}
                          aria-label={`Hapus nilai ${r.studentName}`}
                          className="h-8 w-8 rounded-lg bg-panel-alt border border-line hover:border-danger/60 text-muted hover:text-danger inline-grid place-items-center transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
