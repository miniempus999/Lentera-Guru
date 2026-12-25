import React, { useCallback, useEffect, useState } from "react";
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  Layers,
  Link2,
  Loader2,
  MonitorPlay,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import {
  CbtExamPacket,
  CbtSettings,
  SchoolIdentity,
  SoalPackage,
  ToastMessage,
} from "../types";
import {
  activateCbtPacket,
  deleteCbtPacket,
  getCbtSettings,
  getStudentPortalUrl,
  listCbtPackets,
  rotateCbtToken,
  saveCbtPacket,
  saveCbtSettings,
  syncCbtPacketSnapshot,
} from "../utils/cbt";
import { copyTextSafe } from "../utils/sanitize";

interface SoalExamConfigSectionProps {
  identity: SchoolIdentity;
  soalArchive: SoalPackage[];
  currentSoalPkg: SoalPackage | null;
  getAuthToken: () => Promise<string | null>;
  onSettingsChange: (next: CbtSettings) => void;
  onLaunchCbtPacket: (packet: CbtExamPacket) => void;
  onNotify: (text: string, type?: ToastMessage["type"]) => void;
}

const inputCls =
  "w-full h-11 px-3.5 rounded-xl bg-panel-alt border border-line text-sm text-ink placeholder:text-muted/60 focus:outline-none focus:border-sky-brand focus:ring-2 focus:ring-sky-brand/20 transition";
const labelCls = "block text-xs font-semibold text-muted mb-1.5";

const EXTRA_CATEGORIES = ["Soal Karakter", "Soal Lingkungan Belajar"];

export const SoalExamConfigSection: React.FC<SoalExamConfigSectionProps> = ({
  identity,
  soalArchive,
  currentSoalPkg,
  getAuthToken,
  onSettingsChange,
  onLaunchCbtPacket,
  onNotify,
}) => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [rotating, setRotating] = useState(false);
  const [showPin, setShowPin] = useState(false);
  const [copiedToken, setCopiedToken] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [syncingPacketId, setSyncingPacketId] = useState<number | null>(null);
  const [countdownText, setCountdownText] = useState("--m --s");

  const [settings, setSettings] = useState<CbtSettings | null>(null);
  const [packets, setPackets] = useState<CbtExamPacket[]>([]);

  // Packet form state
  const [packetTitle, setPacketTitle] = useState("");
  const [packetDuration, setPacketDuration] = useState(60);
  const [selectedPkgIds, setSelectedPkgIds] = useState<number[]>([]);
  const [selectedExtras, setSelectedExtras] = useState<string[]>([]);
  const [savingPacket, setSavingPacket] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const studentPortalUrl = getStudentPortalUrl();

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const token = await getAuthToken();
      if (!token) {
        onNotify("Sesi login berakhir. Silakan masuk kembali.", "error");
        return;
      }
      const [s, p] = await Promise.all([getCbtSettings(token), listCbtPackets(token)]);
      setSettings(s);
      setPackets(p);
      onSettingsChange(s);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Gagal memuat pengaturan CBT.", "error");
    } finally {
      setLoading(false);
    }
  }, [getAuthToken, onNotify, onSettingsChange]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  // Live countdown to token auto-rotation
  useEffect(() => {
    if (!settings) return;
    const tick = () => {
      const diffSec = Math.max(0, Math.floor((settings.tokenExpiresAt - Date.now()) / 1000));
      const m = Math.floor(diffSec / 60);
      const s = diffSec % 60;
      setCountdownText(`${m}m ${String(s).padStart(2, "0")}s`);
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [settings?.tokenExpiresAt]);

  const availableSoalPackages: SoalPackage[] = (() => {
    const map = new Map<number, SoalPackage>();
    if (currentSoalPkg) map.set(currentSoalPkg.id, currentSoalPkg);
    for (const item of soalArchive) map.set(item.id, item);
    return Array.from(map.values());
  })();

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    try {
      const token = await getAuthToken();
      if (!token) {
        onNotify("Sesi login berakhir. Silakan masuk kembali.", "error");
        return;
      }
      const res = await saveCbtSettings(token, {
        examTitle: settings.examTitle,
        supervisorPin: settings.supervisorPin,
        autoRotateMinutes: settings.autoRotateMinutes,
        showScoreAfterSubmit: settings.showScoreAfterSubmit,
        showReviewAfterSubmit: settings.showReviewAfterSubmit,
        shuffleQuestions: settings.shuffleQuestions,
        shuffleOptions: settings.shuffleOptions,
        antiCheatEnabled: settings.antiCheatEnabled,
      });
      setSettings(res.settings);
      onSettingsChange(res.settings);
      onNotify(res.message, "success");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Gagal menyimpan pengaturan.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleRotateToken = async () => {
    setRotating(true);
    try {
      const token = await getAuthToken();
      if (!token) {
        onNotify("Sesi login berakhir. Silakan masuk kembali.", "error");
        return;
      }
      const next = await rotateCbtToken(token);
      setSettings(next);
      onSettingsChange(next);
      onNotify(`Token ujian baru: ${next.token}`, "success");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Gagal membuat token baru.", "error");
    } finally {
      setRotating(false);
    }
  };

  const handleCopyToken = async () => {
    if (!settings?.token) return;
    const ok = await copyTextSafe(settings.token);
    if (ok) {
      setCopiedToken(true);
      window.setTimeout(() => setCopiedToken(false), 1800);
      onNotify(`Token "${settings.token}" disalin.`, "success");
    }
  };

  const handleCopyStudentLink = async () => {
    const ok = await copyTextSafe(studentPortalUrl);
    if (ok) {
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
      onNotify("Link halaman ujian siswa berhasil disalin.", "success");
    }
  };

  const buildSnapshotForIds = (ids: number[]) => {
    const matched = ids
      .map((id) => availableSoalPackages.find((p) => p.id === id))
      .filter((p): p is SoalPackage => Boolean(p));
    const mergedQuestions = matched.flatMap((p) => p.questions).map((q, idx) => ({
      ...q,
      no: idx + 1,
    }));
    const base = matched[0];
    return {
      matchedCount: matched.length,
      questions: mergedQuestions,
      schoolName: identity.sekolah.trim() || "LENTERA GURU",
      mapel:
        matched.length > 1
          ? matched.map((m) => m.params.mapel).join(" + ")
          : base?.params.mapel || "",
      kelas: base?.params.kelas,
      fase: base?.params.fase,
      examType: base?.params.examType,
    };
  };

  const togglePkgId = (id: number) => {
    setSelectedPkgIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleExtra = (label: string) => {
    setSelectedExtras((prev) =>
      prev.includes(label) ? prev.filter((x) => x !== label) : [...prev, label]
    );
  };

  const handleCreatePacket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (packetTitle.trim().length < 2) {
      onNotify("Isi nama paket ujian terlebih dahulu.", "error");
      return;
    }
    const labelsFromSoal = availableSoalPackages
      .filter((p) => selectedPkgIds.includes(p.id))
      .map((p) => p.params.mapel);
    const allLabels = Array.from(new Set([...labelsFromSoal, ...selectedExtras]));
    if (selectedPkgIds.length === 0 && allLabels.length === 0) {
      onNotify("Pilih minimal 1 paket soal dari arsip atau kategori.", "error");
      return;
    }

    setSavingPacket(true);
    try {
      const token = await getAuthToken();
      if (!token) {
        onNotify("Sesi login berakhir. Silakan masuk kembali.", "error");
        return;
      }
      const snap = buildSnapshotForIds(selectedPkgIds);
      const res = await saveCbtPacket(token, {
        title: packetTitle.trim(),
        durationMinutes: packetDuration,
        packageIds: selectedPkgIds,
        packageLabels: allLabels,
        questions: snap.questions,
        schoolName: snap.schoolName,
        mapel: snap.mapel || packetTitle.trim(),
        kelas: snap.kelas,
        fase: snap.fase,
        examType: snap.examType,
      });
      setPackets((prev) => [res.packet, ...prev]);
      setPacketTitle("");
      setSelectedPkgIds([]);
      setSelectedExtras([]);
      onNotify(res.message, "success");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Gagal menyimpan paket ujian.", "error");
    } finally {
      setSavingPacket(false);
    }
  };

  const handleSyncPacket = async (pkt: CbtExamPacket) => {
    const snap = buildSnapshotForIds(pkt.packageIds);
    if (snap.questions.length === 0) {
      onNotify(
        "Naskah soal sumber tidak ditemukan di perangkat ini. Pastikan paket soal masih ada di Arsip Soal.",
        "error"
      );
      return;
    }
    setSyncingPacketId(pkt.id);
    try {
      const token = await getAuthToken();
      if (!token) {
        onNotify("Sesi login berakhir. Silakan masuk kembali.", "error");
        return;
      }
      const res = await syncCbtPacketSnapshot(token, pkt.id, {
        questions: snap.questions,
        schoolName: snap.schoolName,
        mapel: snap.mapel || pkt.title,
        kelas: snap.kelas,
        fase: snap.fase,
        examType: snap.examType,
      });
      setPackets((prev) => prev.map((p) => (p.id === pkt.id ? res.packet : p)));
      onNotify(res.message, "success");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Gagal menyinkronkan soal.", "error");
    } finally {
      setSyncingPacketId(null);
    }
  };

  const handleActivate = async (id: number) => {
    try {
      const token = await getAuthToken();
      if (!token) {
        onNotify("Sesi login berakhir. Silakan masuk kembali.", "error");
        return;
      }
      const res = await activateCbtPacket(token, id);
      setPackets(res.packets);
      onNotify(res.message, "success");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Gagal mengaktifkan paket.", "error");
    }
  };

  const handleDeletePacket = async (id: number) => {
    try {
      const token = await getAuthToken();
      if (!token) {
        onNotify("Sesi login berakhir. Silakan masuk kembali.", "error");
        return;
      }
      const msg = await deleteCbtPacket(token, id);
      setPackets((prev) => prev.filter((p) => p.id !== id));
      setConfirmDeleteId(null);
      onNotify(msg, "info");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Gagal menghapus paket.", "error");
    }
  };

  if (loading || !settings) {
    return (
      <div className="py-20 grid place-items-center text-muted text-sm gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-sky-brand" />
        <span>Memuat pengaturan paket ujian &amp; proteksi CBT...</span>
      </div>
    );
  }

  const ruleItems: Array<{
    key:
      | "showScoreAfterSubmit"
      | "showReviewAfterSubmit"
      | "shuffleQuestions"
      | "shuffleOptions"
      | "antiCheatEnabled";
    label: string;
    desc: string;
  }> = [
    {
      key: "showScoreAfterSubmit",
      label: "Tampilkan Nilai Langsung Setelah Siswa Selesai Ujian",
      desc: "Jika dimatikan, siswa hanya melihat keterangan bahwa ujian telah dikirim.",
    },
    {
      key: "showReviewAfterSubmit",
      label: "Izinkan Siswa Melihat Review & Pembahasan Jawaban",
      desc: "Matikan saat ujian resmi agar kunci jawaban tetap rahasia.",
    },
    {
      key: "shuffleQuestions",
      label: "Acak Urutan Nomor Soal per Peserta",
      desc: "Membantu mengurangi peluang menyontek antar siswa yang duduk berdekatan.",
    },
    {
      key: "shuffleOptions",
      label: "Acak Urutan Pilihan Jawaban (A-B-C-D)",
      desc: "Opsi pilihan ganda diacak otomatis dengan kunci tetap akurat.",
    },
    {
      key: "antiCheatEnabled",
      label: "Proteksi Layar Anti-Curang (Fullscreen & Peringatan Pindah Tab)",
      desc: "Jika peserta berpindah tab/aplikasi, layar terkunci dan meminta PIN pengawas.",
    },
  ];

  return (
    <div className="space-y-6 animate-rise max-w-[1060px]">
      <div>
        <p className="text-xs font-bold tracking-[0.16em] uppercase text-sky-brand">
          Bank Soal &amp; CBT
        </p>
        <h1 className="font-lentera font-extrabold text-2xl sm:text-3xl text-white mt-1">
          Paket Ujian, Token &amp; Proteksi CBT
        </h1>
        <p className="text-sm text-muted mt-1 max-w-2xl">
          Identitas sekolah dan mesin AI otomatis mengikuti Dashboard utama. Di sini Anda cukup
          mengatur token rilis, PIN pengawas, proteksi anti-curang, dan mengaktifkan paket ujian.
        </p>
      </div>

      {/* Shareable Student Portal Link Box */}
      <div className="rounded-3xl bg-gradient-to-r from-[#071f38] via-[#0c2e4f] to-[#0a233d] border border-sky-brand/40 p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-sky-brand">
            <Link2 className="w-4 h-4 shrink-0" />
            <span>Link Portal Ujian Siswa — LENTERA-GURU</span>
          </div>
          <p className="text-xs text-sky-100/80 leading-relaxed max-w-xl">
            Bagikan tautan ini ke HP/laptop siswa. Siswa login memakai{" "}
            <strong className="text-white">Username + Password + Token Ujian Aktif</strong> untuk
            mengerjakan paket yang sedang aktif tanpa melihat kunci jawaban atau PIN pengawas.
          </p>
          <div className="mt-2 inline-flex max-w-full items-center gap-2 px-3 py-2 rounded-xl bg-black/35 border border-white/15 font-mono text-xs text-lime-brand truncate">
            <span className="truncate">{studentPortalUrl}</span>
          </div>
          <p className="text-[11px] text-sky-200/70 leading-relaxed max-w-xl">
            Awalan <span className="font-mono">ais-dev-…</span> /{" "}
            <span className="font-mono">ais-pre-…</span> adalah domain pratinjau otomatis dari
            server agar tautan langsung bisa dibuka siswa. Saat nanti dipublikasikan ke domain
            sendiri (misalnya <strong className="text-sky-100">LENTERA-GURU</strong>), tautan ini
            otomatis mengikuti domain tersebut.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleCopyStudentLink()}
          className="h-11 px-5 rounded-full bg-sky-brand text-obsidian font-extrabold text-xs inline-flex items-center justify-center gap-2 hover:brightness-105 transition shrink-0 whitespace-nowrap"
        >
          {copiedLink ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          <span>{copiedLink ? "Link Disalin" : "Salin Link Siswa"}</span>
        </button>
      </div>

      {/* Section 1: Pengaturan Ujian, Token & Anti-Curang */}
      <form
        onSubmit={(e) => void handleSaveSettings(e)}
        className="bg-panel border border-line rounded-3xl p-5 sm:p-7 space-y-5"
      >
        <div className="flex items-center gap-2.5 pb-4 border-b border-line">
          <ShieldCheck className="w-5 h-5 text-sky-brand" />
          <h2 className="font-lentera font-bold text-lg text-white">
            Pengaturan Ujian &amp; Proteksi Anti-Curang
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="md:col-span-2">
            <label htmlFor="cbt-title" className={labelCls}>
              Nama / Judul Ujian
            </label>
            <input
              id="cbt-title"
              type="text"
              value={settings.examTitle}
              onChange={(e) => setSettings({ ...settings, examTitle: e.target.value })}
              placeholder="Contoh: TES KEMAMPUAN AKADEMIK (TKA) & ANBK 2026"
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="cbt-pin" className={labelCls}>
              PIN Buka Blokir Pengawas
            </label>
            <div className="relative">
              <input
                id="cbt-pin"
                type={showPin ? "text" : "password"}
                inputMode="numeric"
                value={settings.supervisorPin}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    supervisorPin: e.target.value.replace(/\D/g, "").slice(0, 8),
                  })
                }
                className={`${inputCls} font-mono tracking-widest pr-10 border-danger/35`}
              />
              <button
                type="button"
                onClick={() => setShowPin((p) => !p)}
                aria-label={showPin ? "Sembunyikan PIN" : "Lihat PIN"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink"
              >
                {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="cbt-rotate" className={labelCls}>
              Reset Token Otomatis (menit)
            </label>
            <input
              id="cbt-rotate"
              type="number"
              min={5}
              max={180}
              value={settings.autoRotateMinutes}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  autoRotateMinutes: Math.max(5, Math.min(180, Number(e.target.value) || 15)),
                })
              }
              className={`${inputCls} font-mono tabular-nums`}
            />
          </div>
        </div>

        <div className="text-xs text-muted">
          Satuan Pendidikan (otomatis dari Dashboard):{" "}
          <strong className="text-ink">{identity.sekolah.trim() || "Belum diisi"}</strong>
        </div>

        {/* Token Rilis Ujian Aktif Banner */}
        <div className="rounded-2xl bg-[#07182b] border border-sky-brand/35 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-[11px] font-bold tracking-[0.14em] uppercase text-lime-brand">
              Token Rilis Ujian Aktif
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono font-extrabold text-3xl sm:text-4xl tracking-[0.16em] text-lime-brand tabular-nums">
                {settings.token}
              </span>
              <button
                type="button"
                onClick={() => void handleCopyToken()}
                className="h-8 px-3 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white inline-flex items-center gap-1.5 transition"
              >
                {copiedToken ? (
                  <Check className="w-3.5 h-3.5 text-lime-brand" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedToken ? "Disalin" : "Salin"}</span>
              </button>
              <span className="text-xs text-sky-200/80 font-mono tabular-nums">
                Reset otomatis dalam {countdownText}
              </span>
            </div>
          </div>

          <button
            type="button"
            disabled={rotating}
            onClick={() => void handleRotateToken()}
            className="h-10 px-4 rounded-xl bg-lime-brand text-obsidian font-extrabold text-xs inline-flex items-center justify-center gap-2 hover:brightness-105 disabled:opacity-60 transition whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${rotating ? "animate-spin" : ""}`} />
            <span>Generate Token Baru</span>
          </button>
        </div>

        {/* 5 Toggle Rules */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {ruleItems.map((item) => {
            const checked = settings[item.key];
            return (
              <label
                key={item.key}
                className={`p-3.5 rounded-2xl border flex items-start justify-between gap-3 cursor-pointer transition ${
                  checked
                    ? "bg-sky-brand/8 border-sky-brand/45"
                    : "bg-panel-alt border-line hover:border-line-bright"
                }`}
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="text-xs sm:text-sm font-bold text-white">{item.label}</div>
                  <div className="text-[11px] text-muted leading-relaxed">{item.desc}</div>
                </div>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) =>
                    setSettings({ ...settings, [item.key]: e.target.checked })
                  }
                  className="mt-1 w-4 h-4 accent-[#5cc2f2] shrink-0"
                />
              </label>
            );
          })}
        </div>

        <button
          type="submit"
          disabled={saving}
          className="h-11 px-6 rounded-full bg-sky-brand text-obsidian font-bold text-sm inline-flex items-center gap-2 hover:brightness-105 disabled:opacity-60 transition"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          <span>Simpan Pengaturan CBT</span>
        </button>
      </form>

      {/* Section 2: Buat & Aktifkan Paket Ujian */}
      <section className="bg-panel border border-line rounded-3xl p-5 sm:p-7 space-y-5">
        <div className="flex items-center gap-2.5 pb-4 border-b border-line">
          <Layers className="w-5 h-5 text-lime-brand" />
          <h2 className="font-lentera font-bold text-lg text-white">
            Buat Paket Ujian Terpadu
          </h2>
        </div>

        <form onSubmit={(e) => void handleCreatePacket(e)} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-3">
              <label htmlFor="pkt-title" className={labelCls}>
                Nama Paket Ujian
              </label>
              <input
                id="pkt-title"
                type="text"
                value={packetTitle}
                onChange={(e) => setPacketTitle(e.target.value)}
                placeholder="Contoh: Simulasi TKA Utama Semester Genap 2026"
                className={inputCls}
                required
              />
            </div>
            <div>
              <label htmlFor="pkt-dur" className={labelCls}>
                Durasi (Menit)
              </label>
              <input
                id="pkt-dur"
                type="number"
                min={10}
                max={240}
                value={packetDuration}
                onChange={(e) =>
                  setPacketDuration(Math.max(10, Math.min(240, Number(e.target.value) || 60)))
                }
                className={`${inputCls} font-mono tabular-nums`}
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-muted">
              Pilih Rangkaian Soal dari Arsip Bank Soal &amp; Kategori Tambahan:
            </div>
            {availableSoalPackages.length === 0 ? (
              <p className="text-xs text-muted italic">
                Belum ada soal tersimpan di Arsip. Anda tetap bisa memilih kategori di bawah atau
                buat soal terlebih dahulu di menu Buat Paket Soal.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {availableSoalPackages.map((pkg) => {
                  const active = selectedPkgIds.includes(pkg.id);
                  return (
                    <button
                      key={pkg.id}
                      type="button"
                      onClick={() => togglePkgId(pkg.id)}
                      className={`px-3.5 py-2 rounded-xl border text-xs font-semibold transition inline-flex items-center gap-1.5 ${
                        active
                          ? "bg-sky-brand/15 border-sky-brand text-white"
                          : "bg-panel-alt border-line text-muted hover:text-ink"
                      }`}
                    >
                      <Check className={`w-3.5 h-3.5 ${active ? "text-sky-brand" : "opacity-30"}`} />
                      <span>
                        {pkg.params.mapel} (Kls {pkg.params.kelas} · {pkg.questions.length} soal)
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-1">
              {EXTRA_CATEGORIES.map((cat) => {
                const active = selectedExtras.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleExtra(cat)}
                    className={`px-3.5 py-2 rounded-xl border text-xs font-semibold transition inline-flex items-center gap-1.5 ${
                      active
                        ? "bg-lime-brand/15 border-lime-brand text-lime-brand"
                        : "bg-panel-alt border-line text-muted hover:text-ink"
                    }`}
                  >
                    <Check className={`w-3.5 h-3.5 ${active ? "text-lime-brand" : "opacity-30"}`} />
                    <span>{cat}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={savingPacket}
            className="h-10 px-5 rounded-full bg-lime-brand text-obsidian font-bold text-xs inline-flex items-center gap-1.5 hover:brightness-105 disabled:opacity-60 transition"
          >
            {savingPacket ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            <span>Simpan Paket Ujian</span>
          </button>
        </form>

        <div className="pt-4 border-t border-line space-y-3">
          <h3 className="text-xs font-bold tracking-[0.12em] uppercase text-muted">
            Daftar Paket Ujian Tersedia ({packets.length})
          </h3>
          {packets.length === 0 ? (
            <div className="py-8 text-center border border-dashed border-line rounded-2xl text-xs text-muted">
              Belum ada paket ujian. Isi formulir di atas untuk merangkai ujian aktif kelas Anda.
            </div>
          ) : (
            <div className="space-y-3">
              {packets.map((pkt) => (
                <div
                  key={pkt.id}
                  className={`rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    pkt.isActive
                      ? "bg-lime-brand/8 border-lime-brand/50"
                      : "bg-panel-alt border-line"
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="font-lentera font-bold text-base text-white">
                        {pkt.title}
                      </h4>
                      {pkt.isActive && (
                        <span className="text-[11px] font-bold text-lime-brand">
                          • PAKET AKTIF
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted">
                      Durasi: <strong className="text-ink">{pkt.durationMinutes} Menit</strong> ·
                      Rangkaian:{" "}
                      <span className="text-ink">
                        {pkt.packageLabels.join(", ") || `${pkt.packageIds.length} paket soal`}
                      </span>
                    </p>
                    <div className="text-[11px] pt-0.5">
                      {(pkt.questionCount || 0) > 0 ? (
                        <span className="text-lime-brand font-semibold">
                          ✓ {pkt.questionCount} butir soal tersinkron ke server
                          {pkt.syncedAt ? ` (${pkt.syncedAt})` : ""}
                        </span>
                      ) : (
                        <span className="text-amber-300 font-semibold">
                          ! Soal belum tersinkron ke perangkat siswa — tekan Sinkron Ulang
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {pkt.packageIds.length > 0 && (
                      <button
                        type="button"
                        disabled={syncingPacketId === pkt.id}
                        onClick={() => void handleSyncPacket(pkt)}
                        title="Kirim ulang soal terbaru ke server agar dapat dikerjakan siswa"
                        className="h-9 px-3 rounded-full bg-panel border border-sky-brand/45 text-sky-brand font-semibold text-xs inline-flex items-center gap-1.5 hover:bg-sky-brand/10 disabled:opacity-50 transition"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 ${syncingPacketId === pkt.id ? "animate-spin" : ""}`}
                        />
                        <span>Sinkron</span>
                      </button>
                    )}
                    {pkt.packageIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => onLaunchCbtPacket(pkt)}
                        className="h-9 px-3.5 rounded-full bg-amber-brand text-obsidian font-bold text-xs inline-flex items-center gap-1.5 hover:brightness-105 transition"
                      >
                        <MonitorPlay className="w-3.5 h-3.5" />
                        <span>Pratinjau CBT</span>
                      </button>
                    )}
                    {!pkt.isActive && (
                      <button
                        type="button"
                        onClick={() => void handleActivate(pkt.id)}
                        className="h-9 px-4 rounded-full bg-sky-brand text-obsidian font-bold text-xs hover:brightness-105 transition"
                      >
                        Aktifkan Paket Ini
                      </button>
                    )}
                    {confirmDeleteId === pkt.id ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handleDeletePacket(pkt.id)}
                          className="h-9 px-3 rounded-full bg-danger/15 border border-danger/50 text-xs font-semibold text-danger"
                        >
                          Hapus
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="h-9 px-2.5 rounded-full bg-panel border border-line text-xs text-muted"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        aria-label={`Hapus paket ${pkt.title}`}
                        onClick={() => setConfirmDeleteId(pkt.id)}
                        className="h-9 w-9 rounded-full bg-panel border border-line hover:border-danger/60 text-muted hover:text-danger grid place-items-center transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
