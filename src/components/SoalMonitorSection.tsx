import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  Copy,
  Link2,
  Loader2,
  MonitorCheck,
  RefreshCw,
  Trash2,
  Unlock,
} from "lucide-react";
import { CbtLiveSession, CbtSettings, ToastMessage } from "../types";
import {
  deleteCbtLiveSession,
  getStudentPortalUrl,
  listCbtLive,
  resetCbtLiveSession,
} from "../utils/cbt";
import { copyTextSafe } from "../utils/sanitize";

interface SoalMonitorSectionProps {
  cbtSettings: CbtSettings | null;
  getAuthToken: () => Promise<string | null>;
  onNotify: (text: string, type?: ToastMessage["type"]) => void;
}

export const SoalMonitorSection: React.FC<SoalMonitorSectionProps> = ({
  cbtSettings,
  getAuthToken,
  onNotify,
}) => {
  const [sessions, setSessions] = useState<CbtLiveSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [copiedLink, setCopiedLink] = useState(false);
  const studentPortalUrl = getStudentPortalUrl();

  const handleCopyStudentLink = async () => {
    const ok = await copyTextSafe(studentPortalUrl);
    if (ok) {
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
      onNotify("Link halaman ujian siswa disalin.", "success");
    }
  };

  const loadSessions = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const token = await getAuthToken();
        if (!token) return;
        const list = await listCbtLive(token);
        setSessions(list);
      } catch (err) {
        if (!silent) {
          onNotify(err instanceof Error ? err.message : "Gagal memuat pantauan ujian.", "error");
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [getAuthToken, onNotify]
  );

  useEffect(() => {
    void loadSessions(false);
  }, [loadSessions]);

  useEffect(() => {
    if (!autoRefresh) return;
    const id = window.setInterval(() => void loadSessions(true), 15000);
    return () => window.clearInterval(id);
  }, [autoRefresh, loadSessions]);

  const counts = useMemo(() => {
    return {
      total: sessions.length,
      working: sessions.filter((s) => s.status === "mengerjakan").length,
      locked: sessions.filter((s) => s.status === "terkunci").length,
      done: sessions.filter((s) => s.status === "selesai").length,
    };
  }, [sessions]);

  const handleReset = async (id: string) => {
    try {
      const token = await getAuthToken();
      if (!token) return;
      const msg = await resetCbtLiveSession(token, id);
      onNotify(msg, "success");
      await loadSessions(true);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Gagal membuka kunci peserta.", "error");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const token = await getAuthToken();
      if (!token) return;
      const msg = await deleteCbtLiveSession(token, id);
      onNotify(msg, "info");
      setSessions((prev) => prev.filter((s) => s.id !== id));
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Gagal menghapus sesi.", "error");
    }
  };

  return (
    <div className="space-y-6 animate-rise max-w-[1060px]">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[0.16em] uppercase text-sky-brand">
            Bank Soal &amp; CBT
          </p>
          <h1 className="font-lentera font-extrabold text-2xl sm:text-3xl text-white mt-1">
            Pantau Ujian (Live)
          </h1>
          <p className="text-sm text-muted mt-1 max-w-xl">
            Pantau progres pengerjaan siswa, peringatan pindah tab, dan buka kunci layar peserta
            jika diperlukan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {cbtSettings?.token && (
            <div className="h-10 px-4 rounded-full bg-[#07182b] border border-sky-brand/40 text-xs inline-flex items-center gap-2">
              <span className="text-muted">Token Aktif:</span>
              <span className="font-mono font-extrabold text-lime-brand tracking-widest">
                {cbtSettings.token}
              </span>
            </div>
          )}
          <label className="h-10 px-3.5 rounded-full bg-panel border border-line text-xs text-ink inline-flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="accent-[#5cc2f2]"
            />
            <span>Refresh otomatis</span>
          </label>
          <button
            type="button"
            onClick={() => void loadSessions(false)}
            className="h-10 px-4 rounded-full bg-sky-brand text-obsidian font-bold text-xs inline-flex items-center gap-1.5 hover:brightness-105 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Segarkan</span>
          </button>
        </div>
      </div>

      {/* Quick Share Student Exam Link */}
      <div className="rounded-2xl bg-[#071f38] border border-sky-brand/35 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0 text-xs">
          <Link2 className="w-4 h-4 text-sky-brand shrink-0" />
          <span className="text-sky-100 shrink-0 font-semibold">Link LENTERA-GURU Siswa:</span>
          <span className="font-mono text-lime-brand truncate">{studentPortalUrl}</span>
        </div>
        <button
          type="button"
          onClick={() => void handleCopyStudentLink()}
          className="h-8 px-3.5 rounded-full bg-sky-brand text-obsidian text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:brightness-105 transition shrink-0"
        >
          {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copiedLink ? "Disalin" : "Salin Link"}</span>
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-panel border border-line rounded-2xl p-4">
          <div className="text-xs text-muted">Total Peserta</div>
          <div className="font-lentera font-extrabold text-2xl text-white tabular-nums mt-1">
            {counts.total}
          </div>
        </div>
        <div className="bg-panel border border-line rounded-2xl p-4">
          <div className="text-xs text-muted">Sedang Mengerjakan</div>
          <div className="font-lentera font-extrabold text-2xl text-sky-brand tabular-nums mt-1">
            {counts.working}
          </div>
        </div>
        <div className="bg-panel border border-line rounded-2xl p-4">
          <div className="text-xs text-muted">Terkunci (Pindah Tab)</div>
          <div className="font-lentera font-extrabold text-2xl text-danger tabular-nums mt-1">
            {counts.locked}
          </div>
        </div>
        <div className="bg-panel border border-line rounded-2xl p-4">
          <div className="text-xs text-muted">Sudah Selesai</div>
          <div className="font-lentera font-extrabold text-2xl text-lime-brand tabular-nums mt-1">
            {counts.done}
          </div>
        </div>
      </div>

      <section className="bg-panel border border-line rounded-3xl p-5 sm:p-7 space-y-4">
        <div className="flex items-center gap-2">
          <MonitorCheck className="w-5 h-5 text-sky-brand" />
          <h2 className="font-lentera font-bold text-lg text-white">Status Peserta Ujian</h2>
        </div>

        {loading ? (
          <div className="py-12 grid place-items-center text-muted text-sm gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-sky-brand" />
            <span>Memuat status peserta...</span>
          </div>
        ) : sessions.length === 0 ? (
          <div className="py-12 text-center border border-dashed border-line rounded-2xl px-4">
            <p className="text-sm font-semibold text-ink">
              Belum ada peserta yang sedang melaksanakan ujian saat ini.
            </p>
            <p className="text-xs text-muted mt-1">
              Saat siswa masuk dan mengerjakan ujian melalui akun CBT, progres dan status pindah tab
              mereka akan tampil otomatis di sini.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse min-w-[700px]">
              <thead>
                <tr className="border-b border-line text-left text-xs text-muted">
                  <th className="py-3 pr-3 font-semibold">Peserta</th>
                  <th className="py-3 px-3 font-semibold">Kelas</th>
                  <th className="py-3 px-3 font-semibold">Paket</th>
                  <th className="py-3 px-3 font-semibold">Progres</th>
                  <th className="py-3 px-3 font-semibold">Pindah Tab</th>
                  <th className="py-3 px-3 font-semibold">Status</th>
                  <th className="py-3 pl-3 font-semibold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70">
                {sessions.map((s) => (
                  <tr key={s.id} className="hover:bg-panel-alt/50">
                    <td className="py-3 pr-3">
                      <div className="font-semibold text-white">{s.studentName}</div>
                      <div className="text-xs text-muted font-mono tabular-nums">
                        {s.studentNisn || s.studentUsername}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-xs text-ink whitespace-nowrap">
                      Kelas {s.kelas}
                      {s.rombel ? `-${s.rombel}` : ""}
                    </td>
                    <td className="py-3 px-3 text-xs text-muted truncate max-w-[200px]">
                      {s.packetTitle}
                    </td>
                    <td className="py-3 px-3 font-mono tabular-nums text-xs text-ink">
                      {s.answeredCount}/{s.totalQuestions}
                    </td>
                    <td className="py-3 px-3 font-mono tabular-nums text-xs">
                      <span className={s.tabSwitchCount > 0 ? "text-danger font-bold" : "text-muted"}>
                        {s.tabSwitchCount}×
                      </span>
                    </td>
                    <td className="py-3 px-3 text-xs font-semibold whitespace-nowrap">
                      {s.status === "terkunci" ? (
                        <span className="text-danger">Terkunci</span>
                      ) : s.status === "selesai" ? (
                        <span className="text-lime-brand">Selesai</span>
                      ) : (
                        <span className="text-sky-brand">Mengerjakan</span>
                      )}
                    </td>
                    <td className="py-3 pl-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {s.status === "terkunci" && (
                          <button
                            type="button"
                            onClick={() => void handleReset(s.id)}
                            className="h-8 px-3 rounded-lg bg-lime-brand text-obsidian text-xs font-bold inline-flex items-center gap-1"
                          >
                            <Unlock className="w-3.5 h-3.5" />
                            <span>Buka Kunci</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleDelete(s.id)}
                          aria-label={`Hapus sesi ${s.studentName}`}
                          className="h-8 w-8 rounded-lg bg-panel-alt border border-line hover:border-danger/60 text-muted hover:text-danger grid place-items-center"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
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
