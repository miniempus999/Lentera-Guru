import React, { useEffect, useMemo, useState } from "react";
import {
  Archive,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  FolderArchive,
  HardDrive,
  Loader2,
  NotebookPen,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import heroRefleksiImg from "../assets/images/hero_refleksi_clean_1798428631481.jpg";
import type { IdentityImages, SchoolIdentity, StampPosition } from "../types";
import {
  SUGGESTED_CUSTOM_MAPELS,
  addCustomMapel,
  getAllMapelNames,
  subscribeCustomMapels,
} from "../utils/customMapel";
import { DriveAuthError, DriveNotReadyError, saveDocumentWithAutoDrive } from "../utils/schoolDrive";
import {
  type PaperOrientation,
  type PaperSize,
  buildCustomWordDocumentHtml,
  downloadWordFile,
} from "../utils/export";
import {
  KELAS_OPTIONS,
  KETERCAPAIAN_OPTIONS,
  METODE_CHIPS,
  REFLEKSI_ROLES,
  REFLEKSI_STARTER_TEMPLATES,
  type RefleksiEntry,
  type RefleksiKetercapaian,
  type RefleksiPrintPayload,
  type RefleksiRole,
  type RefleksiSuasana,
  type RefleksiTemplatePreset,
  SUASANA_OPTIONS,
  buildRefleksiAiPrompt,
  buildRefleksiRekapBodyHtml,
  buildRefleksiSingleBodyHtml,
  createEmptyRefleksi,
  downloadRefleksiExcel,
  formatKelasLabel,
  formatTanggalIndo,
  getKetercapaianMeta,
  getSuasanaLabel,
  loadRefleksiEntries,
  saveRefleksiEntries,
} from "../utils/refleksi";
import { safeImageDataUrl, sanitizeDocHtml, sanitizeFileName } from "../utils/sanitize";
import { downloadStructuredZip, ZipEntryItem } from "../utils/zipExport";

export type RefleksiSubView = "tulis" | "arsip";

interface RefleksiWorkspaceSectionProps {
  subView: RefleksiSubView;
  identity: SchoolIdentity;
  images: IdentityImages;
  stampPos: StampPosition;
  accessToken: string | null;
  getAuthToken: () => Promise<string | null>;
  onChangeSubView: (view: RefleksiSubView) => void;
  onPrintPayload: (payload: RefleksiPrintPayload) => void;
  onGoDrive: () => void;
  onNotify: (msg: string, type?: "info" | "success" | "error") => void;
}

export const RefleksiWorkspaceSection: React.FC<RefleksiWorkspaceSectionProps> = ({
  subView,
  identity,
  images,
  stampPos,
  accessToken,
  getAuthToken,
  onChangeSubView,
  onPrintPayload,
  onGoDrive,
  onNotify,
}) => {
  const [entries, setEntries] = useState<RefleksiEntry[]>(() => loadRefleksiEntries());
  const [draft, setDraft] = useState<RefleksiEntry>(() => createEmptyRefleksi(identity));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [driveSaving, setDriveSaving] = useState(false);

  // Shared custom mapel state
  const [mapelVersion, setMapelVersion] = useState(0);
  const [addingMapel, setAddingMapel] = useState(false);
  const [newMapelName, setNewMapelName] = useState("");

  // Archive filters
  const [searchQuery, setSearchQuery] = useState("");
  const [filterMapel, setFilterMapel] = useState("Semua");
  const [filterKelas, setFilterKelas] = useState("Semua");
  const [filterCapaian, setFilterCapaian] = useState<"Semua" | RefleksiKetercapaian>("Semua");
  const [rekapPaperSize, setRekapPaperSize] = useState<PaperSize>("a4");

  useEffect(() => {
    return subscribeCustomMapels(() => setMapelVersion((v) => v + 1));
  }, []);

  const mapelOptions = useMemo(() => {
    const extras = [draft.mapel, ...entries.map((e) => e.mapel)].filter(Boolean);
    return getAllMapelNames(extras);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapelVersion, draft.mapel, entries]);

  const persistEntries = (next: RefleksiEntry[]) => {
    setEntries(next);
    saveRefleksiEntries(next);
  };

  const updateDraft = <K extends keyof RefleksiEntry>(key: K, value: RefleksiEntry[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const handleToggleMetode = (chip: string) => {
    setDraft((prev) => {
      const exists = prev.metode.includes(chip);
      return {
        ...prev,
        metode: exists ? prev.metode.filter((m) => m !== chip) : [...prev.metode, chip],
      };
    });
  };

  const handleApplyTemplate = (tpl: RefleksiTemplatePreset) => {
    if (tpl.mapel && !mapelOptions.some((m) => m.toLowerCase() === tpl.mapel.toLowerCase())) {
      addCustomMapel(tpl.mapel);
      setMapelVersion((v) => v + 1);
    }
    setDraft((prev) => ({
      ...prev,
      role: tpl.role,
      mapel: tpl.mapel,
      kelas: tpl.kelas,
      materi: tpl.materi,
      metode: [...tpl.metode],
      ketercapaian: tpl.ketercapaian,
      persenPaham: tpl.persenPaham,
      suasana: tpl.suasana,
      halBaik: tpl.halBaik,
      kendala: tpl.kendala,
      tindakLanjut: tpl.tindakLanjut,
      catatanSiswa: tpl.catatanSiswa,
    }));
    onNotify(`Contoh "${tpl.label}" dimuat. Silakan sesuaikan dengan kelas Anda.`, "info");
  };

  const handleAddMapel = (rawName?: string) => {
    const res = addCustomMapel(rawName ?? newMapelName);
    if (!res.ok || !res.name) {
      onNotify(res.error || "Nama mata pelajaran tidak valid.", "error");
      return;
    }
    setMapelVersion((v) => v + 1);
    updateDraft("mapel", res.name);
    setNewMapelName("");
    setAddingMapel(false);
    onNotify(`Mapel "${res.name}" ditambahkan dan dipilih.`, "success");
  };

  const handleResetDraft = () => {
    setEditingId(null);
    setDraft(createEmptyRefleksi(identity, { mapel: draft.mapel, kelas: draft.kelas, role: draft.role }));
    onNotify("Formulir dikosongkan untuk jurnal baru.", "info");
  };

  const handleSaveEntry = () => {
    if (!draft.materi.trim()) {
      onNotify("Isi terlebih dahulu Materi / Topik yang diajarkan.", "error");
      return;
    }
    if (!draft.halBaik.trim() && !draft.kendala.trim() && !draft.tindakLanjut.trim()) {
      onNotify("Isi minimal satu poin refleksi (Hal Baik, Kendala, atau Tindak Lanjut).", "error");
      return;
    }
    const nowLabel = new Date().toLocaleString("id-ID");
    const targetId = editingId || draft.id;
    const saved: RefleksiEntry = {
      ...draft,
      id: targetId,
      materi: draft.materi.trim(),
      halBaik: draft.halBaik.trim(),
      kendala: draft.kendala.trim(),
      tindakLanjut: draft.tindakLanjut.trim(),
      catatanSiswa: draft.catatanSiswa.trim(),
      updatedAt: nowLabel,
    };
    const exists = entries.some((e) => e.id === targetId);
    const next = exists
      ? entries.map((e) => (e.id === targetId ? saved : e))
      : [saved, ...entries];
    persistEntries(next);
    setEditingId(saved.id);
    setDraft(saved);
    onNotify(
      exists
        ? `Jurnal refleksi "${saved.materi}" diperbarui.`
        : `Jurnal refleksi "${saved.materi}" disimpan ke riwayat.`,
      "success"
    );
  };

  const handlePolishWithAi = async () => {
    if (!draft.materi.trim()) {
      onNotify("Isi Materi / Topik terlebih dahulu sebelum merapikan dengan AI.", "info");
      return;
    }
    setAiLoading(true);
    try {
      const authToken = await getAuthToken();
      if (!authToken) {
        onNotify("Sesi login berakhir. Silakan masuk kembali.", "error");
        return;
      }
      const { system, prompt } = buildRefleksiAiPrompt(draft, identity);
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ system, prompt }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        text?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Gagal merapikan refleksi dengan AI.");
      }
      const cleaned = String(data.text || "")
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/i, "")
        .trim();
      const parsed = JSON.parse(cleaned) as Partial<{
        halBaik: string;
        kendala: string;
        tindakLanjut: string;
        catatanSiswa: string;
      }>;
      setDraft((prev) => ({
        ...prev,
        halBaik: typeof parsed.halBaik === "string" && parsed.halBaik.trim() ? parsed.halBaik.trim() : prev.halBaik,
        kendala: typeof parsed.kendala === "string" && parsed.kendala.trim() ? parsed.kendala.trim() : prev.kendala,
        tindakLanjut:
          typeof parsed.tindakLanjut === "string" && parsed.tindakLanjut.trim()
            ? parsed.tindakLanjut.trim()
            : prev.tindakLanjut,
        catatanSiswa:
          typeof parsed.catatanSiswa === "string" ? parsed.catatanSiswa.trim() : prev.catatanSiswa,
      }));
      onNotify("Kalimat refleksi berhasil dirapikan. Silakan periksa kembali sebelum menyimpan.", "success");
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : "Gagal merapikan refleksi.",
        "error"
      );
    } finally {
      setAiLoading(false);
    }
  };

  const buildSingleWord = async (entry: RefleksiEntry) => {
    const title = `Jurnal Refleksi ${entry.mapel} - ${formatKelasLabel(entry)}`;
    const subtitle = `Semester ${entry.semester} · TA ${entry.tahunAjaran} · Pertemuan ke-${entry.pertemuanKe || "-"}`;
    const bodyHtml = buildRefleksiSingleBodyHtml(entry);
    return buildCustomWordDocumentHtml(
      title,
      subtitle,
      [],
      bodyHtml,
      identity,
      images,
      stampPos,
      {
        paperSize: entry.paperSize,
        orientation: entry.orientation,
        signatureMode: "kepsek_guru",
        leaderLabel: "Kepala Sekolah",
      }
    );
  };

  const handleExportSingleWord = async (entry: RefleksiEntry) => {
    try {
      const html = await buildSingleWord(entry);
      const fname = `Refleksi_${entry.mapel}_${entry.kelas}_${entry.tanggal}`;
      downloadWordFile(html, fname);
      onNotify("Lembar refleksi Word (.doc) berhasil diunduh.", "success");
    } catch {
      onNotify("Gagal mengekspor dokumen Word.", "error");
    }
  };

  const handlePrintSingle = (entry: RefleksiEntry) => {
    onPrintPayload({
      mode: "single",
      title: `JURNAL REFLEKSI PEMBELAJARAN`,
      subtitle: `${entry.mapel} · ${formatKelasLabel(entry)} · Semester ${entry.semester} TA ${entry.tahunAjaran}`,
      bodyHtml: buildRefleksiSingleBodyHtml(entry),
      paperSize: entry.paperSize,
      orientation: entry.orientation,
      roleLabel: entry.role,
    });
  };

  const handleSaveSingleDrive = async (entry: RefleksiEntry) => {
    setDriveSaving(true);
    try {
      const html = await buildSingleWord(entry);
      const fname = sanitizeFileName(`Refleksi_${entry.mapel}_${entry.kelas}_${entry.tanggal}`);
      const folders = ["Jurnal Refleksi", entry.kelas ? `Kelas ${entry.kelas}` : "Umum"];
      const saved = await saveDocumentWithAutoDrive({
        getAuthToken,
        personalAccessToken: accessToken || "",
        title: fname,
        htmlContent: html,
        folders,
      });
      onNotify(
        saved.source === "school"
          ? `Jurnal refleksi tersimpan ke Google Drive Sekolah (${saved.folderPath}).`
          : `Jurnal refleksi tersimpan ke Google Drive pribadi (${saved.folderPath}).`,
        "success"
      );
    } catch (err) {
      if (err instanceof DriveNotReadyError) {
        onNotify(err.message, "info");
        onGoDrive();
        return;
      }
      if (err instanceof DriveAuthError) {
        onNotify("Sesi Google Drive berakhir. Hubungkan kembali di Drive & Pengaturan.", "info");
        return;
      }
      onNotify(err instanceof Error ? err.message : "Gagal menyimpan ke Drive.", "error");
    } finally {
      setDriveSaving(false);
    }
  };

  const handleEditEntry = (entry: RefleksiEntry) => {
    setDraft({ ...entry });
    setEditingId(entry.id);
    onChangeSubView("tulis");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDuplicateEntry = (entry: RefleksiEntry) => {
    const nextNum = String(Math.max(1, (parseInt(entry.pertemuanKe, 10) || 1) + 1));
    const copy = createEmptyRefleksi(identity, {
      ...entry,
      id: `ref-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      pertemuanKe: nextNum,
      tanggal: createEmptyRefleksi(identity).tanggal,
      materi: "",
      halBaik: "",
      kendala: "",
      tindakLanjut: "",
      catatanSiswa: "",
    });
    setDraft(copy);
    setEditingId(null);
    onChangeSubView("tulis");
    window.scrollTo({ top: 0, behavior: "smooth" });
    onNotify(`Salinan pertemuan ke-${nextNum} siap diisi.`, "info");
  };

  const handleDeleteEntry = (id: string) => {
    const next = entries.filter((e) => e.id !== id);
    persistEntries(next);
    if (editingId === id) setEditingId(null);
    onNotify("Jurnal refleksi dihapus dari riwayat.", "info");
  };

  // Filtered archive
  const archiveMapelList = useMemo(() => {
    return Array.from(new Set(entries.map((e) => e.mapel))).sort();
  }, [entries]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries.filter((e) => {
      if (filterMapel !== "Semua" && e.mapel !== filterMapel) return false;
      if (filterKelas !== "Semua" && e.kelas !== filterKelas) return false;
      if (filterCapaian !== "Semua" && e.ketercapaian !== filterCapaian) return false;
      if (!q) return true;
      return (
        e.materi.toLowerCase().includes(q) ||
        e.mapel.toLowerCase().includes(q) ||
        e.halBaik.toLowerCase().includes(q) ||
        e.kendala.toLowerCase().includes(q) ||
        e.tindakLanjut.toLowerCase().includes(q)
      );
    });
  }, [entries, filterMapel, filterKelas, filterCapaian, searchQuery]);

  const archiveStats = useMemo(() => {
    const total = filteredEntries.length;
    const avgPct = total
      ? Math.round(filteredEntries.reduce((acc, e) => acc + e.persenPaham, 0) / total)
      : 0;
    const needFollowUp = filteredEntries.filter(
      (e) => e.ketercapaian === "perlu_penguatan" || e.ketercapaian === "belum_tercapai"
    ).length;
    const mapelCount = new Set(filteredEntries.map((e) => e.mapel)).size;
    return { total, avgPct, needFollowUp, mapelCount };
  }, [filteredEntries]);

  const filterSummaryText = useMemo(() => {
    const parts = [
      filterMapel === "Semua" ? "Semua Mapel" : filterMapel,
      filterKelas === "Semua" ? "Semua Kelas" : filterKelas,
      filterCapaian === "Semua" ? "Semua Capaian" : getKetercapaianMeta(filterCapaian).label,
    ];
    return parts.join(" · ");
  }, [filterMapel, filterKelas, filterCapaian]);

  const handlePrintRekap = () => {
    if (filteredEntries.length === 0) {
      onNotify("Belum ada catatan refleksi untuk dicetak.", "info");
      return;
    }
    const semesterLabel = identity.semester || "Ganjil";
    const taLabel = identity.tahun || "2026/2027";
    onPrintPayload({
      mode: "rekap",
      title: "REKAP JURNAL REFLEKSI PEMBELAJARAN",
      subtitle: `Semester ${semesterLabel} · Tahun Ajaran ${taLabel}`,
      bodyHtml: buildRefleksiRekapBodyHtml(filteredEntries, filterSummaryText),
      paperSize: rekapPaperSize,
      orientation: "landscape",
      roleLabel: "Guru / Wali Kelas",
    });
  };

  const handleExportRekapWord = async () => {
    if (filteredEntries.length === 0) {
      onNotify("Belum ada catatan refleksi untuk diunduh.", "info");
      return;
    }
    try {
      const semesterLabel = identity.semester || "Ganjil";
      const taLabel = identity.tahun || "2026/2027";
      const html = await buildCustomWordDocumentHtml(
        "REKAP JURNAL REFLEKSI PEMBELAJARAN",
        `Semester ${semesterLabel} · Tahun Ajaran ${taLabel}`,
        [],
        buildRefleksiRekapBodyHtml(filteredEntries, filterSummaryText),
        identity,
        images,
        stampPos,
        {
          paperSize: rekapPaperSize,
          orientation: "landscape",
          signatureMode: "kepsek_guru",
          leaderLabel: "Kepala Sekolah",
        }
      );
      downloadWordFile(html, `Rekap_Refleksi_${semesterLabel}_${taLabel}`);
      onNotify("Rekap refleksi Word (.doc) berhasil diunduh.", "success");
    } catch {
      onNotify("Gagal mengekspor rekap Word.", "error");
    }
  };

  const handleExportRekapExcel = () => {
    if (filteredEntries.length === 0) {
      onNotify("Belum ada catatan refleksi untuk diunduh.", "info");
      return;
    }
    downloadRefleksiExcel(
      filteredEntries,
      identity.sekolah,
      identity.semester || "Ganjil",
      identity.tahun || "2026/2027"
    );
    onNotify("Rekap refleksi Excel (.xlsx) berhasil diunduh.", "success");
  };

  const handleExportRekapZip = async () => {
    if (filteredEntries.length === 0) {
      onNotify("Belum ada catatan refleksi untuk diunduh sebagai ZIP.", "info");
      return;
    }
    try {
      const semesterLabel = identity.semester || "Ganjil";
      const taLabel = identity.tahun || "2026/2027";
      const entries: ZipEntryItem[] = [];
      for (const entry of filteredEntries) {
        const html = await buildSingleWord(entry);
        const folderKelas = entry.kelas ? `Kelas ${entry.kelas}` : "Umum";
        entries.push({
          folders: ["Jurnal Refleksi", folderKelas],
          fileName: `${sanitizeFileName(`Refleksi_${entry.tanggal}_${entry.mapel}`)}.doc`,
          content: html,
        });
      }
      const rekapHtml = await buildCustomWordDocumentHtml(
        "REKAP JURNAL REFLEKSI PEMBELAJARAN",
        `Semester ${semesterLabel} · Tahun Ajaran ${taLabel}`,
        [],
        buildRefleksiRekapBodyHtml(filteredEntries, filterSummaryText),
        identity,
        images,
        stampPos,
        {
          paperSize: rekapPaperSize,
          orientation: "landscape",
          signatureMode: "kepsek_guru",
          leaderLabel: "Kepala Sekolah",
        }
      );
      entries.push({
        folders: ["Jurnal Refleksi", "Rekap Semester"],
        fileName: `${sanitizeFileName(`Rekap_Refleksi_${semesterLabel}_${taLabel}`)}.doc`,
        content: rekapHtml,
      });
      const count = await downloadStructuredZip(
        `Jurnal_Refleksi_${semesterLabel}_${taLabel}`,
        entries
      );
      onNotify(`Paket ZIP (${count} file dalam folder Jurnal Refleksi) berhasil diunduh.`, "success");
    } catch {
      onNotify("Gagal membuat paket ZIP refleksi.", "error");
    }
  };

  const safeLogoKiri = safeImageDataUrl(images.logo_kiri);
  const safeLogoKanan = safeImageDataUrl(images.logo_kanan);
  const livePreviewHtml = useMemo(() => sanitizeDocHtml(buildRefleksiSingleBodyHtml(draft)), [draft]);

  return (
    <div className="space-y-6 animate-rise max-w-[1380px]">
      {/* Atmospheric Editorial Header */}
      <header className="relative overflow-hidden rounded-3xl border border-white/[0.09] bg-[#0b1322] min-h-[152px] flex items-end">
        <img
          src={heroRefleksiImg}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-[68%_55%] pointer-events-none select-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#070f1d] via-[#091224]/88 via-50% to-[#070f1d]/25"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#070f1d]/85 via-transparent to-[#070f1d]/20"
        />

        <div className="relative z-10 w-full p-6 sm:p-7 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-amber-200/90 font-medium">
              <NotebookPen className="w-3.5 h-3.5" />
              <span>Jurnal Autentik Guru SD</span>
              <span aria-hidden="true" className="text-white/30">·</span>
              <span className="text-slate-300">Wali Kelas · PAI · PJOK · Mulok</span>
            </div>
            <h1 className="font-lentera font-extrabold text-2xl sm:text-[28px] text-white tracking-tight leading-tight">
              {subView === "tulis" ? "Jurnal Refleksi Pembelajaran" : "Riwayat & Rekap Refleksi"}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300/90 max-w-xl leading-relaxed">
              {subView === "tulis"
                ? "Catat pelaksanaan nyata di kelas, rapikan bahasa dengan AI jika perlu, lalu cetak atau simpan ke Google Drive dengan KOP sekolah."
                : "Pantau seluruh catatan refleksi per mapel dan kelas, lalu unduh rekap semester siap cetak dalam format Excel, Word, atau PDF Landscape."}
            </p>
          </div>

          <div className="inline-flex items-center p-1 rounded-xl bg-[#07101f]/80 border border-white/15 backdrop-blur-sm shrink-0 self-start sm:self-end">
            <button
              type="button"
              onClick={() => onChangeSubView("tulis")}
              className={`h-9 px-3.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition whitespace-nowrap ${
                subView === "tulis"
                  ? "bg-amber-400 text-slate-950"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <NotebookPen className="w-3.5 h-3.5" />
              <span>Tulis Jurnal</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeSubView("arsip")}
              className={`h-9 px-3.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition whitespace-nowrap tabular-nums ${
                subView === "arsip"
                  ? "bg-amber-400 text-slate-950"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <Archive className="w-3.5 h-3.5" />
              <span>Riwayat ({entries.length})</span>
            </button>
          </div>
        </div>
      </header>

      {/* ==================== TAB 1: TULIS & LIVE PREVIEW ==================== */}
      {subView === "tulis" && (
        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_500px] 2xl:grid-cols-[minmax(0,1fr)_540px] gap-6 items-start">
          {/* LEFT: Structured Reflection Form */}
          <section className="min-w-0 bg-panel border border-line rounded-2xl p-5 sm:p-6 space-y-5">
            {/* Starter Presets for teachers unsure what to write */}
            <div className="space-y-2 pb-4 border-b border-line/70">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-300 inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  <span>Bingung mulai mengisi? Muat contoh siap ubah:</span>
                </span>
                {editingId && (
                  <button
                    type="button"
                    onClick={handleResetDraft}
                    className="text-xs font-semibold text-amber-300 hover:text-amber-200 inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Buat Jurnal Baru</span>
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {REFLEKSI_STARTER_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handleApplyTemplate(tpl)}
                    className="h-8 px-3 rounded-lg bg-panel-alt border border-line hover:border-amber-400/55 text-xs font-medium text-ink hover:text-white transition whitespace-nowrap"
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Identity & Class Metadata */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <label className="space-y-1.5 sm:col-span-2 lg:col-span-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-muted">Mata Pelajaran</span>
                  <button
                    type="button"
                    onClick={() => setAddingMapel((v) => !v)}
                    className="text-[11px] font-semibold text-amber-300 hover:text-amber-200 inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Tambah Mapel</span>
                  </button>
                </div>
                <select
                  value={draft.mapel}
                  onChange={(e) => updateDraft("mapel", e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-panel-alt border border-line text-sm text-ink focus:outline-none focus:border-amber-400"
                >
                  {mapelOptions.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1.5">
                <span className="text-xs font-semibold text-muted block">Peran Pengisi</span>
                <select
                  value={draft.role}
                  onChange={(e) => updateDraft("role", e.target.value as RefleksiRole)}
                  className="w-full h-10 px-3 rounded-xl bg-panel-alt border border-line text-sm text-ink focus:outline-none focus:border-amber-400"
                >
                  {REFLEKSI_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {addingMapel && (
              <div className="bg-panel-alt/80 border border-amber-400/30 rounded-xl p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-amber-200">
                    Tambah Mata Pelajaran / Muatan Lokal Baru
                  </span>
                  <button
                    type="button"
                    onClick={() => setAddingMapel(false)}
                    className="text-muted hover:text-white"
                    aria-label="Tutup"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={newMapelName}
                    onChange={(e) => setNewMapelName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddMapel();
                      }
                    }}
                    placeholder="Contoh: Bahasa Jawa, BTQ, Koding SD..."
                    className="flex-1 h-9 px-3 rounded-lg bg-obsidian border border-line text-xs text-ink focus:outline-none focus:border-amber-400"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddMapel()}
                    className="h-9 px-4 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs whitespace-nowrap shrink-0"
                  >
                    Simpan Mapel
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {SUGGESTED_CUSTOM_MAPELS.slice(0, 6).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => handleAddMapel(s)}
                      className="h-7 px-2.5 rounded-md bg-obsidian/70 border border-line hover:border-amber-400/45 text-[11px] text-slate-300 hover:text-white"
                    >
                      + {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <label className="space-y-1.5">
                <span className="text-xs font-semibold text-muted block">Kelas</span>
                <select
                  value={draft.kelas}
                  onChange={(e) => updateDraft("kelas", e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-panel-alt border border-line text-sm text-ink focus:outline-none focus:border-amber-400"
                >
                  {KELAS_OPTIONS.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1.5">
                <span className="text-xs font-semibold text-muted block">Rombel (Opsional)</span>
                <input
                  type="text"
                  value={draft.rombel}
                  onChange={(e) => updateDraft("rombel", e.target.value.slice(0, 12))}
                  placeholder="Mis. A / B"
                  className="w-full h-10 px-3 rounded-xl bg-panel-alt border border-line text-sm text-ink focus:outline-none focus:border-amber-400"
                />
              </label>

              <label className="space-y-1.5">
                <span className="text-xs font-semibold text-muted block">Pertemuan Ke-</span>
                <input
                  type="text"
                  value={draft.pertemuanKe}
                  onChange={(e) => updateDraft("pertemuanKe", e.target.value.slice(0, 8))}
                  placeholder="1"
                  className="w-full h-10 px-3 rounded-xl bg-panel-alt border border-line text-sm text-ink tabular-nums focus:outline-none focus:border-amber-400"
                />
              </label>

              <label className="space-y-1.5">
                <span className="text-xs font-semibold text-muted block">Tanggal</span>
                <input
                  type="date"
                  value={draft.tanggal}
                  onChange={(e) => updateDraft("tanggal", e.target.value)}
                  className="w-full h-10 px-2.5 rounded-xl bg-panel-alt border border-line text-sm text-ink tabular-nums focus:outline-none focus:border-amber-400"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-[1fr_140px_140px] gap-3">
              <label className="space-y-1.5">
                <span className="text-xs font-semibold text-muted block">
                  Materi / Topik yang Diajarkan <span className="text-amber-300">*</span>
                </span>
                <input
                  type="text"
                  value={draft.materi}
                  onChange={(e) => updateDraft("materi", e.target.value)}
                  placeholder="Tulis materi nyata yang dilaksanakan di kelas hari ini..."
                  className="w-full h-10 px-3 rounded-xl bg-panel-alt border border-line text-sm text-ink focus:outline-none focus:border-amber-400"
                />
              </label>

              <label className="space-y-1.5">
                <span className="text-xs font-semibold text-muted block">Semester</span>
                <select
                  value={draft.semester}
                  onChange={(e) =>
                    updateDraft("semester", e.target.value as "Ganjil" | "Genap")
                  }
                  className="w-full h-10 px-3 rounded-xl bg-panel-alt border border-line text-sm text-ink focus:outline-none focus:border-amber-400"
                >
                  <option value="Ganjil">Ganjil</option>
                  <option value="Genap">Genap</option>
                </select>
              </label>

              <label className="space-y-1.5">
                <span className="text-xs font-semibold text-muted block">Tahun Ajaran</span>
                <input
                  type="text"
                  value={draft.tahunAjaran}
                  onChange={(e) => updateDraft("tahunAjaran", e.target.value)}
                  placeholder="2026/2027"
                  className="w-full h-10 px-3 rounded-xl bg-panel-alt border border-line text-sm text-ink tabular-nums focus:outline-none focus:border-amber-400"
                />
              </label>
            </div>

            {/* Metode / Media */}
            <div className="space-y-2">
              <span className="text-xs font-semibold text-muted block">
                Metode &amp; Media yang Digunakan
              </span>
              <div className="flex flex-wrap gap-1.5">
                {METODE_CHIPS.map((chip) => {
                  const active = draft.metode.includes(chip);
                  return (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => handleToggleMetode(chip)}
                      className={`h-8 px-2.5 rounded-lg border text-xs font-medium transition whitespace-nowrap ${
                        active
                          ? "bg-amber-400/18 border-amber-400/60 text-amber-200"
                          : "bg-panel-alt/60 border-line text-slate-300 hover:text-white hover:border-line"
                      }`}
                    >
                      {chip}
                    </button>
                  );
                })}
              </div>
              <input
                type="text"
                value={draft.metodeLainnya}
                onChange={(e) => updateDraft("metodeLainnya", e.target.value)}
                placeholder="Media/metode tambahan (opsional), mis. bola plastik, daun segar..."
                className="w-full h-9 px-3 rounded-xl bg-panel-alt/60 border border-line text-xs text-ink focus:outline-none focus:border-amber-400"
              />
            </div>

            {/* Ketercapaian & Suasana */}
            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-4 pt-1">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-muted">
                    Ketercapaian Tujuan Belajar
                  </span>
                  <span className="text-xs font-bold text-amber-300 tabular-nums">
                    ~{draft.persenPaham}% siswa paham
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {KETERCAPAIAN_OPTIONS.map((opt) => {
                    const active = draft.ketercapaian === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setDraft((prev) => ({
                            ...prev,
                            ketercapaian: opt.id,
                            persenPaham: opt.defaultPct,
                          }));
                        }}
                        className={`h-9 px-2 rounded-lg border text-[11px] font-bold transition whitespace-nowrap ${
                          active
                            ? opt.badgeCls
                            : "bg-panel-alt/60 border-line text-muted hover:text-ink"
                        }`}
                      >
                        {opt.shortLabel}
                      </button>
                    );
                  })}
                </div>
                <input
                  type="range"
                  min={10}
                  max={100}
                  step={5}
                  value={draft.persenPaham}
                  onChange={(e) => updateDraft("persenPaham", Number(e.target.value))}
                  className="w-full accent-amber-400"
                />
              </div>

              <label className="space-y-2">
                <span className="text-xs font-semibold text-muted block">Suasana Kelas</span>
                <select
                  value={draft.suasana}
                  onChange={(e) => updateDraft("suasana", e.target.value as RefleksiSuasana)}
                  className="w-full h-10 px-3 rounded-xl bg-panel-alt border border-line text-sm text-ink focus:outline-none focus:border-amber-400"
                >
                  {SUASANA_OPTIONS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-muted leading-snug">
                  Dipakai sebagai gambaran iklim belajar saat supervisi &amp; evaluasi semester.
                </p>
              </label>
            </div>

            {/* 4 Core Reflection Narrative Fields */}
            <div className="space-y-4 pt-3 border-t border-line/70">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-lentera font-bold text-sm text-white">
                  Isi Catatan Refleksi
                </h2>
                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={() => void handlePolishWithAi()}
                  className="h-8 px-3 rounded-lg bg-sky-500/15 border border-sky-400/40 hover:bg-sky-500/25 text-sky-200 font-bold text-xs inline-flex items-center gap-1.5 disabled:opacity-60 transition whitespace-nowrap"
                >
                  {aiLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Wand2 className="w-3.5 h-3.5" />
                  )}
                  <span>{aiLoading ? "Merapikan..." : "Rapikan dengan AI"}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1.5">
                  <span className="text-xs font-semibold text-emerald-300 block">
                    1. Hal Baik / Kekuatan Hari Ini
                  </span>
                  <textarea
                    rows={3}
                    value={draft.halBaik}
                    onChange={(e) => updateDraft("halBaik", e.target.value)}
                    placeholder="Bagian mana yang paling lancar? Respons siswa saat metode dipakai?"
                    className="w-full p-3 rounded-xl bg-panel-alt border border-line text-xs leading-relaxed text-ink focus:outline-none focus:border-emerald-400/70 resize-y"
                  />
                </label>

                <label className="space-y-1.5">
                  <span className="text-xs font-semibold text-amber-300 block">
                    2. Kendala / Tantangan Siswa
                  </span>
                  <textarea
                    rows={3}
                    value={draft.kendala}
                    onChange={(e) => updateDraft("kendala", e.target.value)}
                    placeholder="Kesulitan materi, alat kurang, waktu habis, atau siswa kurang fokus?"
                    className="w-full p-3 rounded-xl bg-panel-alt border border-line text-xs leading-relaxed text-ink focus:outline-none focus:border-amber-400/70 resize-y"
                  />
                </label>

                <label className="space-y-1.5">
                  <span className="text-xs font-semibold text-sky-300 block">
                    3. Rencana Tindak Lanjut
                  </span>
                  <textarea
                    rows={3}
                    value={draft.tindakLanjut}
                    onChange={(e) => updateDraft("tindakLanjut", e.target.value)}
                    placeholder="Langkah perbaikan pertemuan berikutnya (remedial, pengayaan, media baru)?"
                    className="w-full p-3 rounded-xl bg-panel-alt border border-line text-xs leading-relaxed text-ink focus:outline-none focus:border-sky-400/70 resize-y"
                  />
                </label>

                <label className="space-y-1.5">
                  <span className="text-xs font-semibold text-slate-300 block">
                    4. Catatan Khusus / Refleksi Siswa (Opsional)
                  </span>
                  <textarea
                    rows={3}
                    value={draft.catatanSiswa}
                    onChange={(e) => updateDraft("catatanSiswa", e.target.value)}
                    placeholder="Umpan balik 3-2-1 siswa, atau siswa tertentu yang perlu pendampingan."
                    className="w-full p-3 rounded-xl bg-panel-alt border border-line text-xs leading-relaxed text-ink focus:outline-none focus:border-white/35 resize-y"
                  />
                </label>
              </div>
            </div>

            {/* Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-line/70">
              <button
                type="button"
                onClick={handleResetDraft}
                className="h-10 px-4 rounded-xl bg-panel-alt border border-line hover:border-white/30 text-xs font-semibold text-muted hover:text-ink inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Kosongkan</span>
              </button>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleSaveEntry}
                  className="h-10 px-5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs sm:text-sm inline-flex items-center gap-2 transition whitespace-nowrap"
                >
                  <Save className="w-4 h-4" />
                  <span>{editingId ? "Simpan Perubahan" : "Simpan Jurnal"}</span>
                </button>
              </div>
            </div>
          </section>

          {/* RIGHT: Live Printable A4 / F4 Paper Preview (Sticky on Desktop) */}
          <aside className="min-w-0 space-y-3 xl:sticky xl:top-20">
            <div className="bg-panel border border-line rounded-2xl p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white truncate">
                    Pratinjau Lembar Cetak
                  </div>
                  <div className="text-[11px] text-muted tabular-nums">
                    {draft.paperSize.toUpperCase()}{" "}
                    {draft.orientation === "landscape" ? "Landscape" : "Portrait"} · Otomatis
                    mengikuti isian
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <div className="inline-flex items-center p-0.5 rounded-lg bg-obsidian border border-line">
                    {(["a4", "f4"] as PaperSize[]).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => updateDraft("paperSize", sz)}
                        className={`h-7 px-2 rounded-md text-[10px] font-bold uppercase ${
                          draft.paperSize === sz
                            ? "bg-panel-alt text-white border border-amber-400/40"
                            : "text-muted hover:text-ink border border-transparent"
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                  <div className="inline-flex items-center p-0.5 rounded-lg bg-obsidian border border-line">
                    {(
                      [
                        { id: "portrait", label: "Tegak" },
                        { id: "landscape", label: "Datar" },
                      ] as Array<{ id: PaperOrientation; label: string }>
                    ).map((or) => (
                      <button
                        key={or.id}
                        type="button"
                        onClick={() => updateDraft("orientation", or.id)}
                        className={`h-7 px-2 rounded-md text-[10px] font-bold ${
                          draft.orientation === or.id
                            ? "bg-panel-alt text-white border border-amber-400/40"
                            : "text-muted hover:text-ink border border-transparent"
                        }`}
                      >
                        {or.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleExportSingleWord(draft)}
                  className="h-8 px-3 rounded-lg bg-panel-alt border border-line hover:border-sky-brand/60 text-xs font-semibold text-sky-brand inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Word (.doc)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handlePrintSingle(draft)}
                  className="h-8 px-3 rounded-lg bg-panel-alt border border-line hover:border-white/40 text-xs font-semibold text-ink inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Cetak PDF</span>
                </button>
                <button
                  type="button"
                  disabled={driveSaving}
                  onClick={() => void handleSaveSingleDrive(draft)}
                  className="h-8 px-3 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-xs inline-flex items-center gap-1.5 disabled:opacity-60 whitespace-nowrap"
                >
                  {driveSaving ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <HardDrive className="w-3.5 h-3.5" />
                  )}
                  <span>Simpan Drive</span>
                </button>
              </div>
            </div>

            {/* Compact Live Paper Preview */}
            <div className="rounded-2xl border border-line bg-[#111827] p-3 overflow-x-auto max-h-[680px] overflow-y-auto">
              <div className="bg-white text-[#111] rounded-lg shadow-lg p-5 font-serif text-[10.5px] leading-snug min-w-[390px]">
                {/* KOP */}
                <div className="flex items-center justify-between gap-2 pb-2 border-b-[3px] border-double border-black">
                  <div className="w-10 h-10 shrink-0 flex items-center justify-center">
                    {safeLogoKiri && (
                      <img src={safeLogoKiri} alt="" className="max-w-full max-h-full object-contain" />
                    )}
                  </div>
                  <div className="text-center flex-1 leading-tight">
                    <div className="text-[9px] font-bold uppercase">
                      {identity.pemda || "PEMERINTAH KABUPATEN/KOTA"}
                    </div>
                    <div className="text-[9px] font-bold uppercase">
                      {identity.dinas || "DINAS PENDIDIKAN"}
                    </div>
                    <div className="text-[11px] font-bold uppercase">
                      {identity.sekolah || "NAMA SEKOLAH"}
                    </div>
                    {(identity.npsn || identity.alamat) && (
                      <div className="text-[8px] text-neutral-700">
                        {[identity.npsn && `NPSN: ${identity.npsn}`, identity.alamat]
                          .filter(Boolean)
                          .join(" · ")}
                      </div>
                    )}
                  </div>
                  <div className="w-10 h-10 shrink-0 flex items-center justify-center">
                    {safeLogoKanan && (
                      <img src={safeLogoKanan} alt="" className="max-w-full max-h-full object-contain" />
                    )}
                  </div>
                </div>

                <div className="text-center my-2.5">
                  <div className="font-bold text-[11px] uppercase tracking-wide">
                    Jurnal Refleksi Pembelajaran
                  </div>
                  <div className="text-[9px] text-neutral-700">
                    {draft.mapel} · {formatKelasLabel(draft)} · Sem. {draft.semester} TA{" "}
                    {draft.tahunAjaran}
                  </div>
                </div>

                <div
                  className="refleksi-preview-body [&_h3]:text-[9.5px] [&_h3]:font-bold [&_h3]:uppercase [&_h3]:mt-2.5 [&_h3]:mb-1 [&_table]:w-full [&_table]:border-collapse [&_table]:mb-2 [&_th]:border [&_th]:border-black/70 [&_th]:bg-neutral-100 [&_th]:px-1.5 [&_th]:py-1 [&_th]:text-left [&_th]:text-[9px] [&_td]:border [&_td]:border-black/70 [&_td]:px-1.5 [&_td]:py-1 [&_td]:align-top [&_td]:text-[9px] [&_.info-table_td]:border-0 [&_.info-table_td]:px-1 [&_.info-table_td]:py-0.5"
                  dangerouslySetInnerHTML={{ __html: livePreviewHtml }}
                />

                {/* Dual Signatures Preview */}
                <div className="grid grid-cols-2 gap-4 mt-4 pt-2 text-center text-[9px]">
                  <div>
                    <div>Mengetahui,</div>
                    <div>Kepala Sekolah</div>
                    <div className="h-10 flex items-center justify-center text-[8px] text-neutral-400">
                      {safeImageDataUrl(images.ttd_kepsek) ? (
                        <img
                          src={safeImageDataUrl(images.ttd_kepsek)}
                          alt=""
                          className="h-9 object-contain"
                        />
                      ) : (
                        "(TTD & Stempel)"
                      )}
                    </div>
                    <div className="font-bold underline">
                      {identity.kepsek || "Nama Kepala Sekolah"}
                    </div>
                    <div>NIP. {identity.nip_kepsek || "-"}</div>
                  </div>
                  <div>
                    <div>
                      {[identity.kota, formatTanggalIndo(draft.tanggal)]
                        .filter(Boolean)
                        .join(", ")}
                    </div>
                    <div>{draft.role}</div>
                    <div className="h-10 flex items-center justify-center text-[8px] text-neutral-400">
                      {safeImageDataUrl(images.ttd_guru) ? (
                        <img
                          src={safeImageDataUrl(images.ttd_guru)}
                          alt=""
                          className="h-9 object-contain"
                        />
                      ) : (
                        "(TTD Guru)"
                      )}
                    </div>
                    <div className="font-bold underline">{identity.guru || "Nama Guru"}</div>
                    <div>NIP. {identity.nip_guru || "-"}</div>
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* ==================== TAB 2: RIWAYAT & REKAP SEMESTER ==================== */}
      {subView === "arsip" && (
        <div className="space-y-5">
          {/* Summary Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="bg-panel border border-line rounded-2xl p-4">
              <div className="text-xs text-muted">Total Jurnal</div>
              <div className="font-lentera font-extrabold text-2xl text-white tabular-nums mt-1">
                {archiveStats.total}
              </div>
            </div>
            <div className="bg-panel border border-line rounded-2xl p-4">
              <div className="text-xs text-muted">Rata-rata Paham</div>
              <div className="font-lentera font-extrabold text-2xl text-emerald-300 tabular-nums mt-1">
                {archiveStats.avgPct}%
              </div>
            </div>
            <div className="bg-panel border border-line rounded-2xl p-4">
              <div className="text-xs text-muted">Perlu Tindak Lanjut</div>
              <div className="font-lentera font-extrabold text-2xl text-amber-300 tabular-nums mt-1">
                {archiveStats.needFollowUp}
              </div>
            </div>
            <div className="bg-panel border border-line rounded-2xl p-4">
              <div className="text-xs text-muted">Mapel Tercatat</div>
              <div className="font-lentera font-extrabold text-2xl text-sky-300 tabular-nums mt-1">
                {archiveStats.mapelCount}
              </div>
            </div>
          </div>

          {/* Filters & Rekap Export Bar */}
          <div className="bg-panel border border-line rounded-2xl p-4 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_180px_140px_170px] gap-2.5">
              <div className="relative">
                <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari materi, kendala, atau tindak lanjut..."
                  className="w-full h-9 pl-9 pr-3 rounded-xl bg-panel-alt border border-line text-xs text-ink focus:outline-none focus:border-amber-400"
                />
              </div>

              <select
                value={filterMapel}
                onChange={(e) => setFilterMapel(e.target.value)}
                className="h-9 px-3 rounded-xl bg-panel-alt border border-line text-xs text-ink focus:outline-none focus:border-amber-400"
              >
                <option value="Semua">Semua Mapel</option>
                {archiveMapelList.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>

              <select
                value={filterKelas}
                onChange={(e) => setFilterKelas(e.target.value)}
                className="h-9 px-3 rounded-xl bg-panel-alt border border-line text-xs text-ink focus:outline-none focus:border-amber-400"
              >
                <option value="Semua">Semua Kelas</option>
                {KELAS_OPTIONS.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>

              <select
                value={filterCapaian}
                onChange={(e) =>
                  setFilterCapaian(e.target.value as "Semua" | RefleksiKetercapaian)
                }
                className="h-9 px-3 rounded-xl bg-panel-alt border border-line text-xs text-ink focus:outline-none focus:border-amber-400"
              >
                <option value="Semua">Semua Capaian</option>
                {KETERCAPAIAN_OPTIONS.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-line/70">
              <div className="text-xs text-muted">
                Ekspor rekap semester ({filteredEntries.length} catatan · Landscape):
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center p-0.5 rounded-lg bg-obsidian border border-line">
                  {(["a4", "f4"] as PaperSize[]).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setRekapPaperSize(sz)}
                      className={`h-7 px-2 rounded-md text-[10px] font-bold uppercase ${
                        rekapPaperSize === sz
                          ? "bg-panel-alt text-white border border-amber-400/40"
                          : "text-muted hover:text-ink border border-transparent"
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleExportRekapExcel}
                  className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Excel (.xlsx)</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleExportRekapWord()}
                  className="h-8 px-3 rounded-lg bg-panel-alt border border-line hover:border-sky-brand/60 text-sky-brand font-semibold text-xs inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Word (.doc)</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleExportRekapZip()}
                  title="Unduh semua jurnal refleksi + rekap dalam 1 file ZIP berfolder per kelas"
                  className="h-8 px-3 rounded-lg bg-panel-alt border border-amber-brand/45 hover:bg-amber-brand/15 text-amber-brand font-semibold text-xs inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <FolderArchive className="w-3.5 h-3.5" />
                  <span>ZIP Folder</span>
                </button>
                <button
                  type="button"
                  onClick={handlePrintRekap}
                  className="h-8 px-3 rounded-lg bg-panel-alt border border-line hover:border-white/40 text-ink font-semibold text-xs inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Cetak Rekap</span>
                </button>
              </div>
            </div>
          </div>

          {/* Entry List */}
          {filteredEntries.length === 0 ? (
            <div className="bg-panel border border-dashed border-line rounded-2xl p-10 text-center space-y-2.5">
              <NotebookPen className="w-8 h-8 text-amber-300 mx-auto" />
              <p className="text-sm font-bold text-white">
                {entries.length === 0
                  ? "Belum ada jurnal refleksi tersimpan"
                  : "Tidak ada jurnal yang cocok dengan filter"}
              </p>
              <p className="text-xs text-muted max-w-md mx-auto">
                {entries.length === 0
                  ? "Mulai catat refleksi pembelajaran harian Anda di tab Tulis Jurnal. Tersedia contoh cepat untuk Wali Kelas, PAI, PJOK, dan Mulok."
                  : "Ubah kata kunci pencarian atau reset filter untuk melihat catatan lainnya."}
              </p>
              <button
                type="button"
                onClick={() => onChangeSubView("tulis")}
                className="h-9 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs mt-1 inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tulis Jurnal Pertama</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredEntries.map((entry) => {
                const ket = getKetercapaianMeta(entry.ketercapaian);
                return (
                  <article
                    key={entry.id}
                    className="bg-panel border border-line rounded-2xl p-5 flex flex-col justify-between gap-4 surface-card"
                  >
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs text-muted tabular-nums">
                          {formatTanggalIndo(entry.tanggal)} <span aria-hidden="true">·</span>{" "}
                          {entry.mapel} <span aria-hidden="true">·</span> {formatKelasLabel(entry)}{" "}
                          <span aria-hidden="true">·</span> P-{entry.pertemuanKe || "-"}
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-md border text-[11px] font-bold tabular-nums whitespace-nowrap ${ket.badgeCls}`}
                        >
                          {ket.shortLabel} · {entry.persenPaham}%
                        </span>
                      </div>

                      <h3 className="font-lentera font-bold text-base text-white leading-snug">
                        {entry.materi}
                      </h3>

                      <div className="text-[11px] text-slate-400">
                        {entry.role} · {getSuasanaLabel(entry.suasana)}
                      </div>

                      <div className="grid grid-cols-1 gap-1.5 text-xs text-slate-300 pt-1">
                        {entry.halBaik && (
                          <p className="line-clamp-2">
                            <span className="font-semibold text-emerald-300">Baik:</span>{" "}
                            {entry.halBaik}
                          </p>
                        )}
                        {entry.kendala && (
                          <p className="line-clamp-2">
                            <span className="font-semibold text-amber-300">Kendala:</span>{" "}
                            {entry.kendala}
                          </p>
                        )}
                        {entry.tindakLanjut && (
                          <p className="line-clamp-2">
                            <span className="font-semibold text-sky-300">Tindak lanjut:</span>{" "}
                            {entry.tindakLanjut}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-line/70">
                      <button
                        type="button"
                        onClick={() => handleEditEntry(entry)}
                        className="h-8 px-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Buka / Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDuplicateEntry(entry)}
                        title="Buat pertemuan berikutnya dari template ini"
                        className="h-8 px-2.5 rounded-lg bg-panel-alt border border-line text-ink hover:border-white/30 font-semibold text-xs inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Duplikat</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleExportSingleWord(entry)}
                        className="h-8 px-2.5 rounded-lg bg-panel-alt border border-line text-sky-brand font-semibold text-xs inline-flex items-center gap-1 whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Word</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePrintSingle(entry)}
                        className="h-8 px-2.5 rounded-lg bg-panel-alt border border-line text-ink font-semibold text-xs inline-flex items-center gap-1 whitespace-nowrap"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Cetak</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteEntry(entry.id)}
                        className="h-8 px-2.5 rounded-lg bg-panel-alt border border-line text-danger font-semibold text-xs inline-flex items-center gap-1 ml-auto whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Hapus</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
