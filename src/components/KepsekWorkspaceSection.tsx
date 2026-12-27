import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Archive,
  Award,
  Building2,
  CalendarRange,
  ClipboardCheck,
  Compass,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  HardDrive,
  Loader2,
  Mail,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Save,
  Scale,
  Search,
  Trash2,
  Users,
  Wallet,
  Wand2,
} from "lucide-react";
import {
  DocLength,
  IdentityImages,
  SchoolIdentity,
  StaffProfileRecord,
  StampPosition,
} from "../types";
import {
  buildCustomWordDocumentHtml,
  downloadWordFile,
} from "../utils/export";
import { DriveAuthError, uploadDocumentToDrive } from "../utils/googleDrive";
import {
  buildKepsekDocPrompt,
  downloadKepsekXlsx,
  KEPSEK_DOC_CATEGORIES,
  KEPSEK_DOC_TEMPLATES,
  KEPSEK_EXCEL_TEMPLATES,
  KepsekDocCategory,
  KepsekDocTemplate,
  KepsekExcelStore,
  KepsekExcelTemplate,
  KepsekSavedDoc,
  KepsekUnitMode,
  loadKepsekDocs,
  loadKepsekExcelStore,
  saveKepsekDocs,
  saveKepsekExcelStore,
} from "../utils/kepsek";
import {
  copyTextSafe,
  safeImageDataUrl,
  sanitizeDocHtml,
  sanitizeFileName,
} from "../utils/sanitize";
import {
  fetchSchoolStaffDirectory,
  mapStaffToDatabaseGtkRows,
  mapStaffToPembagianJpRows,
} from "../utils/staffSync";

export type KepsekSubView = "dokumen" | "excel" | "arsip";

interface KepsekWorkspaceSectionProps {
  subView: KepsekSubView;
  identity: SchoolIdentity;
  images: IdentityImages;
  stampPos: StampPosition;
  accessToken: string;
  getAuthToken: () => Promise<string | null>;
  onChangeSubView: (view: KepsekSubView) => void;
  onPrintDoc: (doc: KepsekSavedDoc) => void;
  onPrintExcel: (tpl: KepsekExcelTemplate, rows: string[][]) => void;
  onGoDrive: () => void;
  onGoIdentity?: () => void;
  onNotify: (text: string, type?: "success" | "error" | "info") => void;
}

const EXCEL_CATEGORIES = [
  "Semua",
  "GTK & Piket",
  "Program & Supervisi",
  "Surat & Aset",
  "Keuangan & Siswa",
] as const;

interface CategoryTheme {
  text: string;
  iconBg: string;
  cardActive: string;
  cardHover: string;
  underline: string;
  topBar: string;
  icon: React.ReactNode;
}

const DOC_CATEGORY_THEMES: Record<KepsekDocCategory, CategoryTheme> = {
  Perencanaan: {
    text: "text-emerald-300",
    iconBg: "bg-emerald-500/15 text-emerald-300 border-emerald-400/25",
    cardActive: "bg-emerald-500/10 border-emerald-400/60 shadow-[inset_0_1px_0_rgba(52,211,153,0.18)]",
    cardHover: "hover:border-emerald-400/40 hover:bg-panel-alt/55",
    underline: "border-emerald-400 text-emerald-300",
    topBar: "from-emerald-400/60 via-emerald-400/20 to-transparent",
    icon: <Compass className="w-4 h-4" />,
  },
  "Kurikulum & Kinerja": {
    text: "text-sky-300",
    iconBg: "bg-sky-500/15 text-sky-300 border-sky-400/25",
    cardActive: "bg-sky-500/10 border-sky-400/60 shadow-[inset_0_1px_0_rgba(56,189,248,0.18)]",
    cardHover: "hover:border-sky-400/40 hover:bg-panel-alt/55",
    underline: "border-sky-400 text-sky-300",
    topBar: "from-sky-400/60 via-sky-400/20 to-transparent",
    icon: <Award className="w-4 h-4" />,
  },
  "SK & Regulasi": {
    text: "text-amber-300",
    iconBg: "bg-amber-500/15 text-amber-300 border-amber-400/25",
    cardActive: "bg-amber-500/10 border-amber-400/60 shadow-[inset_0_1px_0_rgba(245,158,11,0.18)]",
    cardHover: "hover:border-amber-400/40 hover:bg-panel-alt/55",
    underline: "border-amber-400 text-amber-300",
    topBar: "from-amber-400/60 via-amber-400/20 to-transparent",
    icon: <Scale className="w-4 h-4" />,
  },
  "Persuratan & Kegiatan": {
    text: "text-violet-300",
    iconBg: "bg-violet-500/15 text-violet-300 border-violet-400/25",
    cardActive: "bg-violet-500/10 border-violet-400/60 shadow-[inset_0_1px_0_rgba(167,139,250,0.18)]",
    cardHover: "hover:border-violet-400/40 hover:bg-panel-alt/55",
    underline: "border-violet-400 text-violet-300",
    topBar: "from-violet-400/60 via-violet-400/20 to-transparent",
    icon: <Mail className="w-4 h-4" />,
  },
};

const EXCEL_CATEGORY_THEMES: Record<string, CategoryTheme> = {
  "GTK & Piket": {
    text: "text-sky-300",
    iconBg: "bg-sky-500/15 text-sky-300 border-sky-400/25",
    cardActive: "bg-sky-500/10 border-sky-400/60 shadow-[inset_0_1px_0_rgba(56,189,248,0.18)]",
    cardHover: "hover:border-sky-400/40 hover:bg-panel-alt/55",
    underline: "border-sky-400 text-sky-300",
    topBar: "from-sky-400/60 via-sky-400/20 to-transparent",
    icon: <Users className="w-4 h-4" />,
  },
  "Program & Supervisi": {
    text: "text-emerald-300",
    iconBg: "bg-emerald-500/15 text-emerald-300 border-emerald-400/25",
    cardActive: "bg-emerald-500/10 border-emerald-400/60 shadow-[inset_0_1px_0_rgba(52,211,153,0.18)]",
    cardHover: "hover:border-emerald-400/40 hover:bg-panel-alt/55",
    underline: "border-emerald-400 text-emerald-300",
    topBar: "from-emerald-400/60 via-emerald-400/20 to-transparent",
    icon: <ClipboardCheck className="w-4 h-4" />,
  },
  "Surat & Aset": {
    text: "text-amber-300",
    iconBg: "bg-amber-500/15 text-amber-300 border-amber-400/25",
    cardActive: "bg-amber-500/10 border-amber-400/60 shadow-[inset_0_1px_0_rgba(245,158,11,0.18)]",
    cardHover: "hover:border-amber-400/40 hover:bg-panel-alt/55",
    underline: "border-amber-400 text-amber-300",
    topBar: "from-amber-400/60 via-amber-400/20 to-transparent",
    icon: <FolderKanban className="w-4 h-4" />,
  },
  "Keuangan & Siswa": {
    text: "text-violet-300",
    iconBg: "bg-violet-500/15 text-violet-300 border-violet-400/25",
    cardActive: "bg-violet-500/10 border-violet-400/60 shadow-[inset_0_1px_0_rgba(167,139,250,0.18)]",
    cardHover: "hover:border-violet-400/40 hover:bg-panel-alt/55",
    underline: "border-violet-400 text-violet-300",
    topBar: "from-violet-400/60 via-violet-400/20 to-transparent",
    icon: <Wallet className="w-4 h-4" />,
  },
};

const DEFAULT_THEME: CategoryTheme = {
  text: "text-amber-300",
  iconBg: "bg-amber-500/15 text-amber-300 border-amber-400/25",
  cardActive: "bg-amber-500/10 border-amber-400/60",
  cardHover: "hover:border-amber-400/40 hover:bg-panel-alt/55",
  underline: "border-amber-400 text-amber-300",
  topBar: "from-amber-400/60 via-amber-400/20 to-transparent",
  icon: <CalendarRange className="w-4 h-4" />,
};

export const KepsekWorkspaceSection: React.FC<KepsekWorkspaceSectionProps> = ({
  subView,
  identity,
  images,
  stampPos,
  accessToken,
  getAuthToken,
  onChangeSubView,
  onPrintDoc,
  onPrintExcel,
  onGoDrive,
  onGoIdentity,
  onNotify,
}) => {
  // === Document Template Generator State ===
  const [unitMode, setUnitMode] = useState<KepsekUnitMode>("sekolah");
  const [docCategory, setDocCategory] = useState<"Semua" | KepsekDocCategory>("Semua");
  const [docSearch, setDocSearch] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState<KepsekDocTemplate>(
    KEPSEK_DOC_TEMPLATES[0]
  );
  const [tahunAjaran, setTahunAjaran] = useState(identity.tahun || "2026/2027");
  const [nomorSurat, setNomorSurat] = useState("");
  const [fokusJudul, setFokusJudul] = useState("");
  const [catatan, setCatatan] = useState("");
  const [docLength, setDocLength] = useState<DocLength>("sedang");
  const [generating, setGenerating] = useState(false);
  const [driveSaving, setDriveSaving] = useState(false);
  const [savedDocs, setSavedDocs] = useState<KepsekSavedDoc[]>(() => loadKepsekDocs());
  const [activeDoc, setActiveDoc] = useState<KepsekSavedDoc | null>(null);
  const editorRef = useRef<HTMLDivElement | null>(null);

  // Synced school GTK directory (for Database Guru & Tendik, Pembagian JP, SK Pembagian Tugas)
  const [staffDirectory, setStaffDirectory] = useState<StaffProfileRecord[]>([]);
  const [loadingStaffDir, setLoadingStaffDir] = useState(false);

  const loadStaffDirectory = async (showToast = false) => {
    setLoadingStaffDir(true);
    try {
      const token = await getAuthToken();
      if (!token) return;
      const res = await fetchSchoolStaffDirectory(token);
      setStaffDirectory(res.profiles);
      if (showToast) {
        onNotify(
          res.profiles.length > 0
            ? `Berhasil memuat ${res.profiles.length} data GTK dari akun sekolah.`
            : "Belum ada akun guru/tendik yang menyimpan biodata Lapis 2 di sekolah ini.",
          res.profiles.length > 0 ? "success" : "info"
        );
      }
    } catch {
      if (showToast) onNotify("Gagal memuat daftar GTK sekolah.", "error");
    } finally {
      setLoadingStaffDir(false);
    }
  };

  useEffect(() => {
    void loadStaffDirectory(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredDocTemplates = useMemo(() => {
    const q = docSearch.trim().toLowerCase();
    return KEPSEK_DOC_TEMPLATES.filter((t) => {
      if (docCategory !== "Semua" && t.category !== docCategory) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.code.toLowerCase().includes(q) ||
        t.summary.toLowerCase().includes(q)
      );
    });
  }, [docCategory, docSearch]);

  const handleSelectTemplate = (tpl: KepsekDocTemplate) => {
    setSelectedTemplate(tpl);
    if (tpl.unitHint === "madrasah") setUnitMode("madrasah");
    if (tpl.unitHint === "sekolah") setUnitMode("sekolah");
    if (!fokusJudul.trim()) setFokusJudul("");
  };

  const persistDocs = (next: KepsekSavedDoc[]) => {
    setSavedDocs(next);
    saveKepsekDocs(next);
  };

  const handleGenerateDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    try {
      const authToken = await getAuthToken();
      if (!authToken) {
        onNotify("Sesi login berakhir. Silakan masuk kembali.", "error");
        return;
      }
      const { system, prompt } = buildKepsekDocPrompt({
        template: selectedTemplate,
        identity,
        unitMode,
        tahunAjaran: tahunAjaran.trim() || identity.tahun || "2026/2027",
        nomorSurat: nomorSurat.trim(),
        fokusJudul: fokusJudul.trim() || selectedTemplate.title,
        catatan: catatan.trim(),
        length: docLength,
        staffRoster: staffDirectory,
      });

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
        model?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Gagal menyusun dokumen administrasi.");
      }
      const rawHtml = String(data.text || "")
        .replace(/^```(?:html)?\s*/i, "")
        .replace(/\s*```$/i, "")
        .trim();
      const cleanHtml = sanitizeDocHtml(rawHtml);
      if (!cleanHtml) {
        throw new Error("Hasil AI kosong. Silakan coba klik ulang.");
      }

      const created: KepsekSavedDoc = {
        id: Date.now(),
        templateId: selectedTemplate.id,
        code: selectedTemplate.code,
        title: fokusJudul.trim() || selectedTemplate.title,
        nomorSurat: nomorSurat.trim(),
        tahunAjaran: tahunAjaran.trim() || identity.tahun || "2026/2027",
        unitMode,
        html: cleanHtml,
        createdAt: new Date().toLocaleString("id-ID"),
        model: data.model || "Gemini",
      };
      setActiveDoc(created);
      persistDocs([created, ...savedDocs].slice(0, 40));
      onNotify(`Dokumen "${created.title}" selesai dibuat dan tersimpan ke arsip.`, "success");
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : "Gagal membuat dokumen.",
        "error"
      );
    } finally {
      setGenerating(false);
    }
  };

  const getActiveEditedHtml = (): string => {
    if (!activeDoc) return "";
    const fromDom = editorRef.current?.innerHTML;
    return sanitizeDocHtml(fromDom !== undefined ? fromDom : activeDoc.html);
  };

  const handleSaveEditedDoc = () => {
    if (!activeDoc) return;
    const clean = getActiveEditedHtml();
    const updated: KepsekSavedDoc = { ...activeDoc, html: clean };
    setActiveDoc(updated);
    const exists = savedDocs.some((d) => d.id === updated.id);
    persistDocs(
      exists
        ? savedDocs.map((d) => (d.id === updated.id ? updated : d))
        : [updated, ...savedDocs]
    );
    onNotify("Perubahan dokumen tersimpan ke arsip.", "success");
  };

  const buildKepsekWordHtml = async (doc: KepsekSavedDoc) => {
    const clean = doc.id === activeDoc?.id ? getActiveEditedHtml() : doc.html;
    const subtitle = `${doc.unitMode === "madrasah" ? "Dokumen Madrasah" : "Dokumen Sekolah"} · TA ${doc.tahunAjaran}${doc.nomorSurat ? ` · No. ${doc.nomorSurat}` : ""}`;
    const infoRows: Array<[string, string]> = [
      ["Satuan Pendidikan", identity.sekolah || "-"],
      ["NPSN / NSM", identity.npsn || "-"],
      ["Tahun Ajaran", doc.tahunAjaran],
      ...(doc.nomorSurat ? [["Nomor Dokumen", doc.nomorSurat] as [string, string]] : []),
      ["Penyusun", identity.kepsek || identity.guru || "-"],
    ];
    return buildCustomWordDocumentHtml(
      doc.title,
      subtitle,
      infoRows,
      clean,
      identity,
      images,
      stampPos
    );
  };

  const handleExportWord = async (doc: KepsekSavedDoc) => {
    try {
      const html = await buildKepsekWordHtml(doc);
      downloadWordFile(html, doc.title);
      onNotify("File Word (.doc) berhasil diunduh.", "success");
    } catch {
      onNotify("Gagal mengekspor dokumen Word.", "error");
    }
  };

  const handleSaveDrive = async (doc: KepsekSavedDoc) => {
    if (!accessToken) {
      onNotify("Hubungkan Google Drive terlebih dahulu untuk menyimpan dokumen.", "info");
      onGoDrive();
      return;
    }
    setDriveSaving(true);
    try {
      const html = await buildKepsekWordHtml(doc);
      await uploadDocumentToDrive(accessToken, sanitizeFileName(doc.title), html);
      onNotify("Dokumen berhasil disimpan ke Google Drive pribadi Anda.", "success");
    } catch (err) {
      if (err instanceof DriveAuthError) {
        onNotify("Sesi Google Drive berakhir. Hubungkan kembali di Drive & Pengaturan.", "info");
        return;
      }
      onNotify(err instanceof Error ? err.message : "Gagal menyimpan ke Drive.", "error");
    } finally {
      setDriveSaving(false);
    }
  };

  const handleDeleteSavedDoc = (id: number) => {
    const next = savedDocs.filter((d) => d.id !== id);
    persistDocs(next);
    if (activeDoc?.id === id) setActiveDoc(null);
    onNotify("Dokumen dihapus dari arsip.", "info");
  };

  // === 18 Excel Siap Pakai State ===
  const [excelCategory, setExcelCategory] = useState<string>("Semua");
  const [excelSearch, setExcelSearch] = useState("");
  const [excelStore, setExcelStore] = useState<KepsekExcelStore>(() => loadKepsekExcelStore());
  const [selectedExcelId, setSelectedExcelId] = useState<string>(KEPSEK_EXCEL_TEMPLATES[0].id);

  const filteredExcel = useMemo(() => {
    const q = excelSearch.trim().toLowerCase();
    return KEPSEK_EXCEL_TEMPLATES.filter((t) => {
      if (excelCategory !== "Semua" && t.category !== excelCategory) return false;
      if (!q) return true;
      return t.title.toLowerCase().includes(q) || t.summary.toLowerCase().includes(q);
    });
  }, [excelCategory, excelSearch]);

  const activeExcel = useMemo(
    () =>
      KEPSEK_EXCEL_TEMPLATES.find((t) => t.id === selectedExcelId) ||
      KEPSEK_EXCEL_TEMPLATES[0],
    [selectedExcelId]
  );

  const activeExcelRows = useMemo(() => {
    const stored = excelStore[activeExcel.id]?.rows;
    if (Array.isArray(stored) && stored.length > 0) return stored;
    return activeExcel.sampleRows.map((r) => [...r]);
  }, [excelStore, activeExcel]);

  const updateExcelRows = (templateId: string, nextRows: string[][]) => {
    const nextStore: KepsekExcelStore = {
      ...excelStore,
      [templateId]: {
        rows: nextRows,
        updatedAt: new Date().toLocaleString("id-ID"),
      },
    };
    setExcelStore(nextStore);
    saveKepsekExcelStore(nextStore);
  };

  const handleCellChange = (rowIdx: number, colIdx: number, value: string) => {
    const next = activeExcelRows.map((row, r) =>
      r === rowIdx ? row.map((cell, c) => (c === colIdx ? value : cell)) : row
    );
    updateExcelRows(activeExcel.id, next);
  };

  const handleAddExcelRow = () => {
    const emptyRow = activeExcel.columns.map((_, idx) =>
      idx === 0 ? String(activeExcelRows.length + 1) : ""
    );
    updateExcelRows(activeExcel.id, [...activeExcelRows, emptyRow]);
  };

  const handleDeleteExcelRow = (rowIdx: number) => {
    const next = activeExcelRows.filter((_, r) => r !== rowIdx);
    updateExcelRows(activeExcel.id, next);
  };

  const handleResetExcelSample = () => {
    updateExcelRows(
      activeExcel.id,
      activeExcel.sampleRows.map((r) => [...r])
    );
    onNotify(`Tabel "${activeExcel.title}" dikembalikan ke contoh awal.`, "info");
  };

  const isStaffSyncExcel =
    activeExcel.id === "database_gtk" || activeExcel.id === "pembagian_jp";

  const handlePullStaffIntoExcel = async () => {
    let roster = staffDirectory;
    setLoadingStaffDir(true);
    try {
      const token = await getAuthToken();
      if (token) {
        const res = await fetchSchoolStaffDirectory(token);
        roster = res.profiles;
        setStaffDirectory(roster);
      }
    } catch {
      // Fallback to already-loaded directory
    } finally {
      setLoadingStaffDir(false);
    }

    if (roster.length === 0) {
      onNotify(
        "Belum ada akun guru/tendik yang mengisi biodata Lapis 2 di menu Identitas Sekolah & GTK.",
        "info"
      );
      return;
    }

    const mapped =
      activeExcel.id === "database_gtk"
        ? mapStaffToDatabaseGtkRows(roster)
        : mapStaffToPembagianJpRows(roster);
    updateExcelRows(activeExcel.id, mapped);
    onNotify(
      `Berhasil menarik ${roster.length} data GTK dari akun sekolah ke "${activeExcel.title}".`,
      "success"
    );
  };

  const handleDownloadXlsx = () => {
    try {
      downloadKepsekXlsx(
        activeExcel,
        activeExcelRows,
        identity.sekolah,
        identity.kepsek || identity.guru
      );
      onNotify(`File Excel "${activeExcel.title}.xlsx" berhasil diunduh.`, "success");
    } catch {
      onNotify("Gagal membuat file Excel.", "error");
    }
  };

  const handleCopyExcelTsv = async () => {
    const header = activeExcel.columns.join("\t");
    const body = activeExcelRows.map((r) => r.join("\t")).join("\n");
    const ok = await copyTextSafe(`${header}\n${body}`);
    onNotify(
      ok
        ? "Data tabel disalin (siap ditempel ke Excel / Google Sheets)."
        : "Gagal menyalin data tabel.",
      ok ? "success" : "error"
    );
  };

  const safeLogoKiri = safeImageDataUrl(images.logo_kiri);
  const safeLogoKanan = safeImageDataUrl(images.logo_kanan);

  const selectedTheme = DOC_CATEGORY_THEMES[selectedTemplate.category] || DEFAULT_THEME;

  return (
    <div className="space-y-6 animate-rise max-w-[1280px] mx-auto">
      {/* Clean Header (no duplicate top-right tabs since sidebar owns navigation) */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-line">
        <div className="space-y-1.5 min-w-0">
          <div className="text-xs font-medium text-muted">
            Administrasi Pimpinan <span aria-hidden="true">·</span> Sekolah &amp; Madrasah{" "}
            <span aria-hidden="true">·</span> {KEPSEK_DOC_TEMPLATES.length} Dokumen Word &amp;{" "}
            {KEPSEK_EXCEL_TEMPLATES.length} Excel
          </div>
          <h1 className="font-lentera font-bold text-2xl sm:text-3xl text-white tracking-tight text-balance">
            {subView === "dokumen"
              ? "Ruang Kepala Sekolah"
              : subView === "excel"
                ? "18 Excel Siap Pakai"
                : "Arsip Dokumen Kepsek"}
          </h1>
          <p className="text-sm text-muted max-w-2xl leading-relaxed">
            {subView === "dokumen"
              ? "Pilih template di sebelah kiri, sesuaikan rincian dokumen, lalu biarkan AI menyusunnya lengkap dengan KOP sekolah Anda."
              : subView === "excel"
                ? "Sunting langsung tabel rekap sekolah atau unduh menjadi file Excel (.xlsx) asli untuk pelaporan dan supervisi."
                : "Buka kembali, sunting, cetak PDF, atau ekspor ke Word semua dokumen administrasi yang pernah Anda buat."}
          </p>
        </div>

        {subView === "dokumen" && (
          <div className="relative w-full md:w-72 shrink-0">
            <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={docSearch}
              onChange={(e) => setDocSearch(e.target.value)}
              placeholder="Cari RKT, SK, SOP, notulen..."
              className="w-full h-10 pl-10 pr-3.5 rounded-xl bg-panel border border-line text-sm text-ink placeholder:text-muted/65 focus:outline-none focus:border-amber-brand transition"
            />
          </div>
        )}

        {subView === "excel" && (
          <div className="relative w-full md:w-72 shrink-0">
            <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={excelSearch}
              onChange={(e) => setExcelSearch(e.target.value)}
              placeholder="Cari rekap Excel..."
              className="w-full h-10 pl-10 pr-3.5 rounded-xl bg-panel border border-line text-sm text-ink placeholder:text-muted/65 focus:outline-none focus:border-emerald-400 transition"
            />
          </div>
        )}

        {subView === "arsip" && (
          <div className="text-xs font-medium text-muted shrink-0 tabular-nums">
            {savedDocs.length} dokumen tersimpan
          </div>
        )}
      </header>

      {/* ==================== TAB 1: TEMPLATE DOKUMEN AI ==================== */}
      {subView === "dokumen" && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_400px] gap-6 items-start">
            {/* Left: Template Catalog */}
            <section className="space-y-4 min-w-0">
              {/* Calm underline category tabs (no pill overload) */}
              <div className="flex items-center gap-5 border-b border-line overflow-x-auto">
                {(["Semua", ...KEPSEK_DOC_CATEGORIES] as const).map((cat) => {
                  const active = docCategory === cat;
                  const activeCls =
                    cat === "Semua"
                      ? "border-primary-brand text-ink"
                      : DOC_CATEGORY_THEMES[cat].underline;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setDocCategory(cat)}
                      className={`pb-2.5 -mb-px border-b-2 text-xs font-semibold whitespace-nowrap shrink-0 transition ${
                        active
                          ? activeCls
                          : "border-transparent text-muted hover:text-ink"
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>

              {filteredDocTemplates.length === 0 ? (
                <div className="bg-panel border border-dashed border-line rounded-2xl p-8 text-center text-sm text-muted">
                  Tidak ada template yang cocok dengan pencarian &ldquo;{docSearch}&rdquo;.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {filteredDocTemplates.map((tpl) => {
                    const selected = selectedTemplate.id === tpl.id;
                    const theme = DOC_CATEGORY_THEMES[tpl.category] || DEFAULT_THEME;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => handleSelectTemplate(tpl)}
                        className={`group text-left p-4 rounded-2xl border surface-card transition flex flex-col gap-3 min-w-0 ${
                          selected
                            ? theme.cardActive
                            : `bg-panel border-line ${theme.cardHover}`
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`w-9 h-9 rounded-xl border grid place-items-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${theme.iconBg}`}
                          >
                            {theme.icon}
                          </span>
                          <div className="min-w-0">
                            <div className={`text-[11px] font-mono tabular-nums font-semibold ${theme.text}`}>
                              {tpl.code} <span aria-hidden="true" className="text-muted/60">·</span>{" "}
                              <span className="font-sans font-medium text-muted">{tpl.category}</span>
                            </div>
                          </div>
                        </div>

                        <div className="space-y-1 min-w-0">
                          <div className="font-lentera font-bold text-sm text-white leading-snug">
                            {tpl.title}
                          </div>
                          <p className="text-xs text-muted leading-relaxed line-clamp-2">
                            {tpl.summary}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Right: Composer Form (generous width, never squeezed) */}
            <form
              onSubmit={(e) => void handleGenerateDoc(e)}
              className="w-full min-w-0 bg-panel border border-line rounded-2xl overflow-hidden surface-elevated xl:sticky xl:top-6"
            >
              <div className={`h-1 bg-gradient-to-r ${selectedTheme.topBar}`} />
              <div className="p-5 sm:p-6 space-y-5">
                <div className="flex items-start gap-3 pb-4 border-b border-line/70">
                  <span
                    className={`w-10 h-10 rounded-xl border grid place-items-center shrink-0 mt-0.5 ${selectedTheme.iconBg}`}
                  >
                    {selectedTheme.icon}
                  </span>
                  <div className="min-w-0 space-y-0.5">
                    <div className={`text-[11px] font-semibold font-mono ${selectedTheme.text}`}>
                      {selectedTemplate.code} <span className="font-sans font-medium text-muted">· {selectedTemplate.category}</span>
                    </div>
                    <h2 className="font-lentera font-bold text-base text-white leading-snug">
                      {selectedTemplate.title}
                    </h2>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="text-xs font-semibold text-muted block">
                    Bentuk Satuan Pendidikan
                  </span>
                  <div className="grid grid-cols-2 gap-1.5 p-1 bg-obsidian/70 border border-line rounded-xl">
                    <button
                      type="button"
                      onClick={() => setUnitMode("sekolah")}
                      className={`h-9 px-2 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition ${
                        unitMode === "sekolah"
                          ? "bg-panel-alt border border-blue-400/35 text-ink shadow-sm"
                          : "border border-transparent text-muted hover:text-ink"
                      }`}
                    >
                      <Building2 className="w-3.5 h-3.5 shrink-0" />
                      <span>Sekolah</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setUnitMode("madrasah")}
                      className={`h-9 px-2 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition ${
                        unitMode === "madrasah"
                          ? "bg-panel-alt border border-blue-400/35 text-ink shadow-sm"
                          : "border border-transparent text-muted hover:text-ink"
                      }`}
                    >
                      <Building2 className="w-3.5 h-3.5 shrink-0" />
                      <span>Madrasah</span>
                    </button>
                  </div>
                  <p className="text-[11px] text-muted/85">
                    {unitMode === "sekolah"
                      ? "Format SD / SMP / SMA (Kemendikdasmen)"
                      : "Format MI / MTs / MA (Kemenag)"}
                  </p>
                </div>

                <label className="space-y-1.5 text-xs block">
                  <span className="text-muted font-semibold block">
                    Judul / Perihal Spesifik <span className="font-normal text-muted/75">(opsional)</span>
                  </span>
                  <input
                    type="text"
                    value={fokusJudul}
                    onChange={(e) => setFokusJudul(e.target.value)}
                    placeholder={selectedTemplate.title}
                    className="w-full h-10 px-3.5 rounded-xl bg-obsidian/70 border border-line text-sm text-ink placeholder:text-muted/60 focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 transition"
                  />
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <label className="space-y-1.5 text-xs block min-w-0">
                    <span className="text-muted font-semibold block whitespace-nowrap">
                      Tahun Ajaran
                    </span>
                    <input
                      type="text"
                      value={tahunAjaran}
                      onChange={(e) => setTahunAjaran(e.target.value)}
                      placeholder="2026/2027"
                      className="w-full h-10 px-3 rounded-xl bg-obsidian/70 border border-line font-mono tabular-nums text-sm text-ink focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 transition"
                    />
                  </label>
                  <label className="space-y-1.5 text-xs block min-w-0">
                    <span className="text-muted font-semibold block whitespace-nowrap">
                      Nomor Dokumen
                    </span>
                    <input
                      type="text"
                      value={nomorSurat}
                      onChange={(e) => setNomorSurat(e.target.value)}
                      placeholder="421.2/001/2026"
                      className="w-full h-10 px-3 rounded-xl bg-obsidian/70 border border-line font-mono text-sm text-ink placeholder:text-muted/60 focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 transition"
                    />
                  </label>
                </div>

                <div className="space-y-1.5">
                  <span className="text-xs font-semibold text-muted block">Kedalaman Isi</span>
                  <div className="grid grid-cols-3 gap-1 p-1 bg-obsidian/70 border border-line rounded-xl">
                    {(
                      [
                        { id: "singkat", label: "Ringkas" },
                        { id: "sedang", label: "Standar" },
                        { id: "lengkap", label: "Lengkap" },
                      ] as Array<{ id: DocLength; label: string }>
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setDocLength(opt.id)}
                        className={`h-8 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                          docLength === opt.id
                            ? "bg-panel-alt border border-blue-400/35 text-ink shadow-sm"
                            : "border border-transparent text-muted hover:text-ink"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="space-y-1.5 text-xs block">
                  <span className="text-muted font-semibold block">
                    Catatan / Fokus Khusus <span className="font-normal text-muted/75">(opsional)</span>
                  </span>
                  <textarea
                    rows={3}
                    value={catatan}
                    onChange={(e) => setCatatan(e.target.value)}
                    placeholder="Contoh: Fokus literasi, 6 rombel, 10 guru, dana BOS tahap 1..."
                    className="w-full p-3 rounded-xl bg-obsidian/70 border border-line text-sm text-ink placeholder:text-muted/60 focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 transition resize-y"
                  />
                </label>

                {(selectedTemplate.id === "sk_tugas" ||
                  selectedTemplate.id === "proker" ||
                  selectedTemplate.id === "notulen" ||
                  selectedTemplate.id === "spmb" ||
                  selectedTemplate.id === "pmbm" ||
                  selectedTemplate.id === "pkks" ||
                  selectedTemplate.id === "pkkm") && (
                  <div className="px-3.5 py-2.5 rounded-xl bg-sky-500/8 border border-sky-400/25 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 text-ink min-w-0">
                      <Users className="w-4 h-4 text-sky-300 shrink-0" />
                      <span>
                        {staffDirectory.length > 0 ? (
                          <>
                            Tersinkron <strong className="text-white">{staffDirectory.length} GTK</strong>{" "}
                            dari akun sekolah.
                          </>
                        ) : (
                          <>
                            Belum ada biodata GTK tersinkron (<strong className="text-white">Lapis 2</strong>).
                          </>
                        )}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <button
                        type="button"
                        disabled={loadingStaffDir}
                        onClick={() => void loadStaffDirectory(true)}
                        className="text-sky-300 font-semibold hover:underline inline-flex items-center gap-1 disabled:opacity-60 whitespace-nowrap"
                      >
                        <RefreshCw className={`w-3 h-3 ${loadingStaffDir ? "animate-spin" : ""}`} />
                        Segarkan
                      </button>
                      {onGoIdentity && (
                        <button
                          type="button"
                          onClick={onGoIdentity}
                          className="text-amber-300 font-semibold hover:underline whitespace-nowrap"
                        >
                          Buka Identitas
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Single clear primary CTA */}
                <button
                  type="submit"
                  disabled={generating}
                  className="w-full h-11 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-sm inline-flex items-center justify-center gap-2 active:scale-[0.99] disabled:opacity-60 transition shadow-md shadow-blue-600/20"
                >
                  {generating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Menyusun Dokumen...</span>
                    </>
                  ) : (
                    <>
                      <Wand2 className="w-4 h-4" />
                      <span>Susun Dokumen dengan AI</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Live A4 Preview & Editor */}
          {activeDoc && (
            <section className="space-y-4 pt-2">
              <div className="bg-panel border border-line rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs text-muted">
                    Pratinjau &amp; Editor Langsung <span aria-hidden="true">·</span>{" "}
                    {activeDoc.code} <span aria-hidden="true">·</span> Klik teks kertas untuk mengedit
                  </div>
                  <div className="font-lentera font-bold text-base text-white truncate">
                    {activeDoc.title}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSaveEditedDoc}
                    className="h-9 px-3 rounded-lg bg-panel-alt border border-line hover:border-lime-brand/60 text-xs font-semibold text-lime-brand inline-flex items-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Simpan Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleExportWord(activeDoc)}
                    className="h-9 px-3 rounded-lg bg-panel-alt border border-line hover:border-sky-brand/60 text-xs font-semibold text-sky-brand inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Word (.doc)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const clean = getActiveEditedHtml();
                      onPrintDoc({ ...activeDoc, html: clean });
                    }}
                    className="h-9 px-3 rounded-lg bg-panel-alt border border-line hover:border-ink/40 text-xs font-semibold text-ink inline-flex items-center gap-1.5"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Cetak PDF</span>
                  </button>
                  <button
                    type="button"
                    disabled={driveSaving}
                    onClick={() => void handleSaveDrive(activeDoc)}
                    className="h-9 px-3 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-xs inline-flex items-center gap-1.5 disabled:opacity-60 transition"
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

              <div className="paper-sheet mx-auto p-6 sm:p-10 rounded-xl overflow-x-auto">
                <div className="paper-kop">
                  <div>
                    {safeLogoKiri ? <img src={safeLogoKiri} alt="Logo Pemda" /> : null}
                  </div>
                  <div>
                    <p className="l1">{identity.pemda || "PEMERINTAH KABUPATEN/KOTA"}</p>
                    <p className="l1">{identity.dinas || "DINAS PENDIDIKAN"}</p>
                    <p className="l2">{identity.sekolah || "NAMA SEKOLAH / MADRASAH"}</p>
                    {(identity.npsn || identity.alamat) && (
                      <p className="l3">
                        {[identity.npsn && `NPSN: ${identity.npsn}`, identity.alamat]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    )}
                  </div>
                  <div>
                    {safeLogoKanan ? <img src={safeLogoKanan} alt="Logo Sekolah" /> : null}
                  </div>
                </div>

                <div className="paper-doc-title">
                  <h2>{activeDoc.title.toUpperCase()}</h2>
                  <p>
                    Tahun Ajaran {activeDoc.tahunAjaran}
                    {activeDoc.nomorSurat ? ` · Nomor: ${activeDoc.nomorSurat}` : ""}
                  </p>
                </div>

                <div
                  key={activeDoc.id}
                  ref={editorRef}
                  contentEditable
                  suppressContentEditableWarning
                  className="doc-body mt-4"
                  dangerouslySetInnerHTML={{ __html: sanitizeDocHtml(activeDoc.html) }}
                />

                <div className="paper-sign">
                  <div />
                  <div>
                    <p>
                      {[identity.kota, identity.tanggal].filter(Boolean).join(", ") ||
                        "Kota, tanggal"}
                    </p>
                    <p>
                      {activeDoc.unitMode === "madrasah"
                        ? "Kepala Madrasah"
                        : "Kepala Sekolah"}
                    </p>
                    <div className="sign-area">
                      {safeImageDataUrl(images.stempel) && (
                        <img
                          src={safeImageDataUrl(images.stempel)}
                          alt="Stempel Sekolah"
                          className="stamp-img"
                          style={{
                            left: `calc(8% + ${stampPos.sx}px)`,
                            top: `${stampPos.sy}px`,
                            height: `${stampPos.ss}px`,
                          }}
                        />
                      )}
                      {safeImageDataUrl(images.ttd_kepsek) && (
                        <img
                          src={safeImageDataUrl(images.ttd_kepsek)}
                          alt="TTD Kepala Sekolah"
                          className="ttd-img"
                          style={{
                            transform: `translate(${stampPos.tx}px, ${stampPos.ty}px)`,
                          }}
                        />
                      )}
                    </div>
                    <b>{identity.kepsek || identity.guru || "Nama Kepala Sekolah"}</b>
                    <p>NIP. {identity.nip_kepsek || identity.nip_guru || "-"}</p>
                  </div>
                </div>
              </div>
            </section>
          )}
        </div>
      )}

      {/* ==================== TAB 2: 18 EXCEL SIAP PAKAI ==================== */}
      {subView === "excel" && (
        <div className="space-y-6">
          <div className="flex items-center gap-5 border-b border-line overflow-x-auto">
            {EXCEL_CATEGORIES.map((cat) => {
              const active = excelCategory === cat;
              const activeCls =
                cat === "Semua"
                  ? "border-emerald-400 text-white"
                  : (EXCEL_CATEGORY_THEMES[cat] || DEFAULT_THEME).underline;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setExcelCategory(cat)}
                  className={`pb-2.5 -mb-px border-b-2 text-xs font-semibold whitespace-nowrap shrink-0 transition ${
                    active ? activeCls : "border-transparent text-muted hover:text-ink"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredExcel.map((tpl) => {
              const selected = activeExcel.id === tpl.id;
              const rowCount = excelStore[tpl.id]?.rows?.length ?? tpl.sampleRows.length;
              const theme = EXCEL_CATEGORY_THEMES[tpl.category] || DEFAULT_THEME;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => setSelectedExcelId(tpl.id)}
                  className={`group text-left p-4 rounded-2xl border surface-card transition flex flex-col gap-2.5 ${
                    selected
                      ? theme.cardActive
                      : `bg-panel border-line ${theme.cardHover}`
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`w-8 h-8 rounded-lg border grid place-items-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${theme.iconBg}`}
                    >
                      {theme.icon}
                    </span>
                    <span className="text-[11px] text-muted tabular-nums whitespace-nowrap">
                      {rowCount} baris
                    </span>
                  </div>
                  <div className="space-y-0.5 min-w-0">
                    <div className={`text-[11px] font-medium ${theme.text}`}>{tpl.category}</div>
                    <div className="font-lentera font-bold text-sm text-white leading-snug">
                      {tpl.title}
                    </div>
                    <p className="text-xs text-muted line-clamp-1">{tpl.summary}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Editable Excel Sheet */}
          <section className="bg-panel border border-line rounded-2xl p-5 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-line/70">
              <div className="space-y-0.5 min-w-0">
                <div className="text-xs text-muted tabular-nums">
                  {activeExcel.category} <span aria-hidden="true">·</span>{" "}
                  {activeExcelRows.length} baris <span aria-hidden="true">·</span> Tersimpan otomatis di perangkat
                </div>
                <h2 className="font-lentera font-bold text-lg text-white truncate">
                  {activeExcel.title}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {isStaffSyncExcel && (
                  <button
                    type="button"
                    disabled={loadingStaffDir}
                    onClick={() => void handlePullStaffIntoExcel()}
                    className="h-9 px-3 rounded-lg bg-sky-brand/15 border border-sky-brand/50 hover:bg-sky-brand/25 text-xs font-bold text-sky-brand inline-flex items-center gap-1.5 disabled:opacity-60 whitespace-nowrap"
                  >
                    {loadingStaffDir ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Users className="w-3.5 h-3.5" />
                    )}
                    <span>Tarik Akun Sekolah ({staffDirectory.length})</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleAddExcelRow}
                  className="h-9 px-3 rounded-lg bg-panel-alt border border-line hover:border-emerald-400/60 text-xs font-semibold text-emerald-300 inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Baris</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopyExcelTsv()}
                  className="h-9 px-3 rounded-lg bg-panel-alt border border-line hover:border-sky-brand/60 text-xs font-semibold text-sky-brand inline-flex items-center gap-1.5"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Salin Sheets</span>
                </button>
                <button
                  type="button"
                  onClick={() => onPrintExcel(activeExcel, activeExcelRows)}
                  className="h-9 px-3 rounded-lg bg-panel-alt border border-line hover:border-ink/40 text-xs font-semibold text-ink inline-flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Cetak</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetExcelSample}
                  className="h-9 px-3 rounded-lg bg-panel-alt border border-line hover:border-ink/40 text-xs font-semibold text-muted hover:text-ink inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Contoh</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadXlsx}
                  className="h-9 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs inline-flex items-center gap-1.5 transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh .xlsx</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto -mx-2 px-2">
              <table className="w-full text-xs border-collapse min-w-[780px]">
                <thead>
                  <tr className="border-b border-line text-left text-muted">
                    {activeExcel.columns.map((col, idx) => (
                      <th key={idx} className="py-2.5 px-2 font-semibold whitespace-nowrap">
                        {col}
                      </th>
                    ))}
                    <th className="py-2.5 px-2 w-10 text-center">Hapus</th>
                  </tr>
                </thead>
                <tbody>
                  {activeExcelRows.map((row, rIdx) => (
                    <tr key={rIdx} className="border-b border-line/60 hover:bg-panel-alt/40">
                      {activeExcel.columns.map((_, cIdx) => (
                        <td key={cIdx} className="py-1.5 px-1">
                          <input
                            type="text"
                            value={row[cIdx] ?? ""}
                            onChange={(e) => handleCellChange(rIdx, cIdx, e.target.value)}
                            className={`w-full h-8 px-2 rounded-lg bg-panel-alt border border-line/70 text-xs text-ink focus:outline-none focus:border-emerald-400 ${
                              cIdx === 0 ? "w-12 text-center font-mono tabular-nums" : "min-w-[110px]"
                            }`}
                          />
                        </td>
                      ))}
                      <td className="py-1.5 px-1 text-center">
                        <button
                          type="button"
                          onClick={() => handleDeleteExcelRow(rIdx)}
                          title="Hapus baris"
                          className="w-7 h-7 rounded-lg inline-grid place-items-center text-muted hover:text-danger hover:bg-danger/10"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* ==================== TAB 3: ARSIP DOKUMEN ==================== */}
      {subView === "arsip" && (
        <section className="space-y-4">
          {savedDocs.length === 0 ? (
            <div className="bg-panel border border-dashed border-line rounded-2xl p-10 text-center space-y-2">
              <Archive className="w-8 h-8 text-amber-300 mx-auto" />
              <p className="text-sm font-bold text-white">Belum ada dokumen tersimpan</p>
              <p className="text-xs text-muted max-w-md mx-auto">
                Susun dokumen pertama Anda di tab <strong>Dokumen AI</strong> agar otomatis masuk ke arsip ini.
              </p>
              <button
                type="button"
                onClick={() => onChangeSubView("dokumen")}
                className="h-9 px-4 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-xs mt-2 transition"
              >
                Buka Template Dokumen
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {savedDocs.map((doc) => (
                <article
                  key={doc.id}
                  className="bg-panel border border-line rounded-2xl p-5 flex flex-col justify-between gap-4 surface-card"
                >
                  <div className="space-y-1.5">
                    <div className="text-xs text-muted tabular-nums">
                      {doc.code} <span aria-hidden="true">·</span> TA {doc.tahunAjaran}{" "}
                      <span aria-hidden="true">·</span> {doc.createdAt}
                    </div>
                    <h2 className="font-lentera font-bold text-base text-ink leading-snug">
                      {doc.title}
                    </h2>
                    {doc.nomorSurat && (
                      <div className="text-xs font-mono text-amber-300">No. {doc.nomorSurat}</div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-line/70">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveDoc(doc);
                        onChangeSubView("dokumen");
                      }}
                      className="h-9 px-3 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-xs inline-flex items-center gap-1.5 transition"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Buka &amp; Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleExportWord(doc)}
                      className="h-9 px-3 rounded-lg bg-panel-alt border border-line text-sky-brand font-semibold text-xs inline-flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Word</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onPrintDoc(doc)}
                      className="h-9 px-3 rounded-lg bg-panel-alt border border-line text-ink font-semibold text-xs inline-flex items-center gap-1.5"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Cetak</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSavedDoc(doc.id)}
                      className="h-9 px-3 rounded-lg bg-panel-alt border border-line text-danger font-semibold text-xs inline-flex items-center gap-1.5 ml-auto"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
