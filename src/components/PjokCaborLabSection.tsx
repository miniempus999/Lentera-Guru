import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Box,
  ChevronDown,
  ChevronUp,
  Film,
  Link2,
  Loader2,
  Maximize2,
  MonitorPlay,
  Play,
  Plus,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { MateriLabId, UserRole } from "../types";
import type { SportId } from "../pjok2/types/pjok";
import { formatFileNameToTitle, type CustomModelRecord } from "../utils/customModels";
import {
  deleteLocalMediaBlob,
  detectPjokCaborFromText,
  extractYouTubeId,
  formatMediaBytes,
  getLocalMediaBlob,
  isSafeMediaUrl,
  loadHiddenServerModelNames,
  loadPjokCaborMedia,
  PJOK_CABOR_LIST,
  PjokCaborId,
  PjokCaborMediaItem,
  PjokMediaKind,
  putLocalMediaBlob,
  saveHiddenServerModelNames,
  savePjokCaborMedia,
} from "../utils/pjokMediaStore";
import { LabResourcesPanel } from "./LabResourcesPanel";
import { GerakDasarPjokLab } from "./labs/GerakDasarPjokLab";
import { GlbModelViewer } from "./labs/GlbModelViewer";
import { KebugaranKesehatanPjokLab } from "./labs/KebugaranKesehatanPjokLab";
import { PencakSilat3DLab } from "./labs/PencakSilat3DLab";
import { PermainanOlahragaPjokLab } from "./labs/PermainanOlahragaPjokLab";
import { PjokVideoNarratorPlayer } from "./PjokVideoNarratorPlayer";

type PjokBaseLabKey = "gerak_dasar" | "pjok_permainan" | "pjok_kebugaran" | "pjok_pencak_silat";

const BASE_SIMULATIONS: Array<{
  id: PjokBaseLabKey;
  shortLabel: string;
  title: string;
  desc: string;
}> = [
  {
    id: "gerak_dasar",
    shortLabel: "Gerak Dasar 3D",
    title: "Pola Gerak Dasar 3D",
    desc: "Visualisasi gerak lokomotor, non-lokomotor, dan manipulatif dengan sudut pandang putar 3D.",
  },
  {
    id: "pjok_pencak_silat",
    shortLabel: "Pencak Silat 3D",
    title: "Pencak Silat 3D",
    desc: "Peraga sikap kuda-kuda, pukulan, tangkisan, dan langkah dasar pencak silat dalam tampilan 3D.",
  },
  {
    id: "pjok_permainan",
    shortLabel: "Permainan & Olahraga",
    title: "Permainan & Olahraga",
    desc: "Simulasi formasi, aturan dasar, dan teknik inti sepak bola, bola voli, kasti, serta basket mini.",
  },
  {
    id: "pjok_kebugaran",
    shortLabel: "Kebugaran & Kesehatan",
    title: "Kebugaran & Kesehatan",
    desc: "Latihan daya tahan, kelincahan, pola hidup sehat, denyut nadi, dan pencegahan cedera ringan.",
  },
];

const MAX_LOCAL_VIDEO_BYTES = 120 * 1024 * 1024;
const MAX_GLB_BYTES = 35 * 1024 * 1024;

interface PjokCaborLabSectionProps {
  initialBaseLab?: PjokBaseLabKey | null;
  onOpenLapangan: (sport?: SportId) => void;
  onPresentLab: (labId: Exclude<MateriLabId, "none">) => void;
  userRole?: UserRole;
  getAuthToken?: () => Promise<string | null>;
  onNotify: (text: string, type?: "success" | "error" | "info") => void;
}

export const PjokCaborLabSection: React.FC<PjokCaborLabSectionProps> = ({
  initialBaseLab = null,
  onOpenLapangan,
  onPresentLab,
  userRole,
  getAuthToken,
  onNotify,
}) => {
  const [localItems, setLocalItems] = useState<PjokCaborMediaItem[]>(() => loadPjokCaborMedia());
  const [serverModels, setServerModels] = useState<CustomModelRecord[]>([]);
  const [serverVideos, setServerVideos] = useState<
    Array<{
      id: string;
      cabor: PjokCaborId;
      fileName: string;
      title: string;
      url: string;
      sizeBytes?: number;
      description?: string;
    }>
  >([]);
  const [hiddenServerNames, setHiddenServerNames] = useState<string[]>(() =>
    loadHiddenServerModelNames()
  );
  const [activeCabor, setActiveCabor] = useState<PjokCaborId>("bola_voli");
  const userSelectedCaborRef = useRef(false);
  const [kindFilter, setKindFilter] = useState<"all" | PjokMediaKind>("all");

  // Built-in elementary simulations (collapsed by default unless user opens one)
  const [showSimulations, setShowSimulations] = useState(Boolean(initialBaseLab));
  const [activeBaseLab, setActiveBaseLab] = useState<PjokBaseLabKey>(
    initialBaseLab || "gerak_dasar"
  );

  // Add material modal state
  const [addOpen, setAddOpen] = useState(false);
  const [draftCabor, setDraftCabor] = useState<PjokCaborId>("bola_voli");
  const [draftKind, setDraftKind] = useState<PjokMediaKind>("glb");
  const [draftSourceMode, setDraftSourceMode] = useState<"upload" | "link">("upload");
  const [draftTitle, setDraftTitle] = useState("");
  const [draftDesc, setDraftDesc] = useState("");
  const [draftUrl, setDraftUrl] = useState("");
  const [draftFile, setDraftFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Viewer modal state
  const [viewerItem, setViewerItem] = useState<PjokCaborMediaItem | null>(null);
  const [viewerUrl, setViewerUrl] = useState("");
  const [viewerLoading, setViewerLoading] = useState(false);
  const [viewerError, setViewerError] = useState("");
  const activeObjectUrlRef = useRef<string | null>(null);

  useEffect(() => {
    if (initialBaseLab) {
      setShowSimulations(true);
      setActiveBaseLab(initialBaseLab);
    }
  }, [initialBaseLab]);

  // Auto-discover PJOK .glb models stored permanently in public/models/ via /api/models
  useEffect(() => {
    let cancelled = false;
    fetch("/api/models")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { ok?: boolean; models?: CustomModelRecord[] } | null) => {
        if (cancelled || !data?.ok || !Array.isArray(data.models)) return;
        setServerModels(data.models);
      })
      .catch(() => {
        // Ignore network errors cleanly; local items still work
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Auto-discover PJOK .mp4 videos stored permanently on GitHub (public/video/) via /api/pjok/videos
  useEffect(() => {
    let cancelled = false;
    fetch("/api/pjok/videos")
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            ok?: boolean;
            videos?: Array<{
              id: string;
              cabor: PjokCaborId;
              fileName: string;
              title: string;
              url: string;
              sizeBytes?: number;
              description?: string;
            }>;
          } | null
        ) => {
          if (cancelled || !data?.ok || !Array.isArray(data.videos)) return;
          setServerVideos(data.videos);
        }
      )
      .catch(() => {
        // Ignore network errors cleanly; local items still work
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const items = useMemo<PjokCaborMediaItem[]>(() => {
    const localFileNames = new Set(
      localItems.map((it) => (it.fileName || "").trim().toLowerCase()).filter(Boolean)
    );
    const localUrls = new Set(
      localItems.map((it) => (it.url || "").trim()).filter(Boolean)
    );
    const hiddenSet = new Set(hiddenServerNames.map((n) => n.toLowerCase()));

    const syncedFromServer: PjokCaborMediaItem[] = [];
    for (const mdl of serverModels) {
      const lowerFile = (mdl.fileName || "").trim().toLowerCase();
      if (!lowerFile.endsWith(".glb")) continue;
      if (hiddenSet.has(lowerFile)) continue;
      if (localFileNames.has(lowerFile)) continue;
      if (mdl.url && localUrls.has(mdl.url.trim())) continue;

      const detectedCabor = detectPjokCaborFromText(
        `${mdl.fileName || ""} ${mdl.title || ""} ${mdl.topic || ""}`
      );
      if (!detectedCabor) continue;

      const resolvedTitle =
        !mdl.title || mdl.title === "Model 3D Olahraga & Permainan PJOK"
          ? formatFileNameToTitle(mdl.fileName)
          : mdl.title;

      syncedFromServer.push({
        id: `srv_${mdl.id}`,
        cabor: detectedCabor,
        kind: "glb",
        source: mdl.source === "link" ? "link" : "upload_server",
        title: resolvedTitle,
        description: mdl.description || "",
        fileName: mdl.fileName,
        url: mdl.url,
        sizeBytes: mdl.sizeBytes,
        createdAt: mdl.createdAt || new Date().toISOString(),
        topic: mdl.topic,
        kelasList: mdl.kelasList,
        funFact: mdl.funFact,
        parts: mdl.parts,
        autoSynced: true,
      });
    }

    for (const vid of serverVideos) {
      const lowerFile = (vid.fileName || "").trim().toLowerCase();
      if (!lowerFile.endsWith(".mp4")) continue;
      if (hiddenSet.has(lowerFile)) continue;
      if (localFileNames.has(lowerFile)) continue;
      if (vid.url && localUrls.has(vid.url.trim())) continue;

      syncedFromServer.push({
        id: `srv_${vid.id}`,
        cabor: vid.cabor,
        kind: "mp4",
        source: "link",
        title: vid.title || formatFileNameToTitle(vid.fileName),
        description: vid.description || "",
        fileName: vid.fileName,
        url: vid.url,
        sizeBytes: vid.sizeBytes,
        createdAt: new Date().toISOString(),
        autoSynced: true,
      });
    }

    return [...localItems, ...syncedFromServer];
  }, [localItems, serverModels, serverVideos, hiddenServerNames]);

  // On initial load, if Bola Voli is empty and another cabor has synced models (e.g. Bola Basket), jump to it once
  useEffect(() => {
    if (userSelectedCaborRef.current) return;
    if (items.some((i) => i.cabor === activeCabor)) return;
    const firstWithMedia = PJOK_CABOR_LIST.find((c) => items.some((i) => i.cabor === c.id));
    if (firstWithMedia && firstWithMedia.id !== activeCabor) {
      setActiveCabor(firstWithMedia.id);
    }
  }, [items, activeCabor]);

  // Clean up any active object URL when viewer changes or unmounts
  useEffect(() => {
    const revokePrevious = () => {
      if (activeObjectUrlRef.current) {
        URL.revokeObjectURL(activeObjectUrlRef.current);
        activeObjectUrlRef.current = null;
      }
    };

    if (!viewerItem) {
      revokePrevious();
      setViewerUrl("");
      setViewerError("");
      setViewerLoading(false);
      return;
    }

    let cancelled = false;
    revokePrevious();
    setViewerError("");

    if (viewerItem.source === "upload_local") {
      setViewerLoading(true);
      setViewerUrl("");
      void getLocalMediaBlob(viewerItem.id)
        .then((blob) => {
          if (cancelled) return;
          if (!blob) {
            setViewerError(
              "File lokal tidak ditemukan di perangkat ini. Silakan unggah ulang materi tersebut."
            );
            setViewerLoading(false);
            return;
          }
          const objectUrl = URL.createObjectURL(blob);
          activeObjectUrlRef.current = objectUrl;
          setViewerUrl(objectUrl);
          setViewerLoading(false);
        })
        .catch(() => {
          if (cancelled) return;
          setViewerError("Gagal membaca file lokal dari penyimpanan perangkat.");
          setViewerLoading(false);
        });
    } else {
      setViewerUrl(viewerItem.url);
      setViewerLoading(false);
    }

    return () => {
      cancelled = true;
      revokePrevious();
    };
  }, [viewerItem]);

  useEffect(() => {
    if (!addOpen && !viewerItem) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (viewerItem) setViewerItem(null);
        else if (addOpen && !saving) setAddOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [addOpen, viewerItem, saving]);

  const activeCaborMeta = useMemo(
    () => PJOK_CABOR_LIST.find((c) => c.id === activeCabor) || PJOK_CABOR_LIST[0],
    [activeCabor]
  );

  const countsByCabor = useMemo(() => {
    const map: Record<PjokCaborId, { glb: number; mp4: number }> = {
      bola_voli: { glb: 0, mp4: 0 },
      sepak_bola: { glb: 0, mp4: 0 },
      bola_basket: { glb: 0, mp4: 0 },
      bulu_tangkis: { glb: 0, mp4: 0 },
    };
    for (const item of items) {
      if (map[item.cabor]) {
        map[item.cabor][item.kind] += 1;
      }
    }
    return map;
  }, [items]);

  const filteredItems = useMemo(
    () =>
      items.filter((item) => {
        if (item.cabor !== activeCabor) return false;
        if (kindFilter !== "all" && item.kind !== kindFilter) return false;
        return true;
      }),
    [items, activeCabor, kindFilter]
  );

  const activeSimMeta =
    BASE_SIMULATIONS.find((s) => s.id === activeBaseLab) || BASE_SIMULATIONS[0];

  const openAddModal = (defaultKind?: PjokMediaKind) => {
    setDraftCabor(activeCabor);
    setDraftKind(defaultKind || "glb");
    setDraftSourceMode("upload");
    setDraftTitle("");
    setDraftDesc("");
    setDraftUrl("");
    setDraftFile(null);
    setFormError("");
    setAddOpen(true);
  };

  const handleSaveMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    const title = draftTitle.trim();
    if (!title) {
      setFormError("Isi judul materi terlebih dahulu.");
      return;
    }

    const description = draftDesc.trim();
    const newId = `pjok_media_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    if (draftSourceMode === "link") {
      const cleanUrl = draftUrl.trim();
      if (!isSafeMediaUrl(cleanUrl)) {
        setFormError("Masukkan tautan URL yang valid (diawali https:// atau http://).");
        return;
      }
      const ytId = extractYouTubeId(cleanUrl);
      const record: PjokCaborMediaItem = {
        id: newId,
        cabor: draftCabor,
        kind: draftKind,
        source: "link",
        title,
        description,
        fileName: ytId
          ? `youtube_${ytId}`
          : cleanUrl.split("/").filter(Boolean).pop()?.split("?")[0] ||
            (draftKind === "glb" ? "model.glb" : "video.mp4"),
        url: cleanUrl,
        createdAt: new Date().toISOString(),
      };
      const next = [record, ...localItems];
      setLocalItems(next);
      savePjokCaborMedia(next);
      userSelectedCaborRef.current = true;
      setActiveCabor(draftCabor);
      setAddOpen(false);
      onNotify(`Materi "${title}" ditambahkan.`, "success");
      return;
    }

    if (!draftFile) {
      setFormError(
        draftKind === "glb"
          ? "Pilih file model 3D berformat .glb terlebih dahulu."
          : "Pilih file video (.mp4 / .webm / .mov) terlebih dahulu."
      );
      return;
    }

    setSaving(true);
    try {
      if (draftKind === "glb") {
        if (!/\.glb$/i.test(draftFile.name)) {
          setFormError("Format file model 3D harus .glb.");
          setSaving(false);
          return;
        }
        if (draftFile.size > MAX_GLB_BYTES) {
          setFormError("Ukuran file .glb maksimal 35 MB.");
          setSaving(false);
          return;
        }

        // Try persisting to server /public/models/ first; fall back to IndexedDB if offline/unauthenticated
        let uploadedUrl = "";
        let uploadedFileName = draftFile.name;
        let savedSource: "upload_server" | "upload_local" = "upload_local";

        try {
          const token = await getAuthToken?.();
          const headers: Record<string, string> = {
            "Content-Type": "application/octet-stream",
            "x-model-filename": encodeURIComponent(draftFile.name),
          };
          if (token) {
            headers.Authorization = `Bearer ${token}`;
          }
          const resp = await fetch("/api/models/upload", {
            method: "POST",
            headers,
            body: draftFile,
          });
          if (resp.ok) {
            const data = (await resp.json()) as {
              ok?: boolean;
              model?: { url?: string; fileName?: string };
            };
            if (data.ok && data.model?.url) {
              uploadedUrl = data.model.url;
              uploadedFileName = data.model.fileName || draftFile.name;
              savedSource = "upload_server";
            }
          }
        } catch {
          // Fall back cleanly to local browser storage
        }

        if (savedSource === "upload_local") {
          await putLocalMediaBlob(newId, draftFile);
        }

        const record: PjokCaborMediaItem = {
          id: newId,
          cabor: draftCabor,
          kind: "glb",
          source: savedSource,
          title,
          description,
          fileName: uploadedFileName,
          url: uploadedUrl,
          sizeBytes: draftFile.size,
          createdAt: new Date().toISOString(),
        };
        const next = [record, ...localItems];
        setLocalItems(next);
        savePjokCaborMedia(next);
        userSelectedCaborRef.current = true;
        setActiveCabor(draftCabor);
        setAddOpen(false);
        onNotify(
          savedSource === "upload_server"
            ? `Model 3D "${title}" berhasil diunggah.`
            : `Model 3D "${title}" disimpan di perangkat ini.`,
          "success"
        );
      } else {
        if (!/\.(mp4|webm|mov|m4v)$/i.test(draftFile.name) && !draftFile.type.startsWith("video/")) {
          setFormError("Format file video harus .mp4, .webm, atau .mov.");
          setSaving(false);
          return;
        }
        if (draftFile.size > MAX_LOCAL_VIDEO_BYTES) {
          setFormError(
            "Ukuran video lokal maksimal 120 MB. Untuk file lebih besar, gunakan opsi Tautan URL / YouTube."
          );
          setSaving(false);
          return;
        }
        await putLocalMediaBlob(newId, draftFile);
        const record: PjokCaborMediaItem = {
          id: newId,
          cabor: draftCabor,
          kind: "mp4",
          source: "upload_local",
          title,
          description,
          fileName: draftFile.name,
          url: "",
          sizeBytes: draftFile.size,
          createdAt: new Date().toISOString(),
        };
        const next = [record, ...localItems];
        setLocalItems(next);
        savePjokCaborMedia(next);
        userSelectedCaborRef.current = true;
        setActiveCabor(draftCabor);
        setAddOpen(false);
        onNotify(`Video "${title}" disimpan di perangkat ini.`, "success");
      }
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Gagal menyimpan file materi. Coba lagi."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteItem = async (item: PjokCaborMediaItem) => {
    if (item.autoSynced) {
      const lowerName = item.fileName.toLowerCase();
      const nextHidden = Array.from(new Set([...hiddenServerNames, lowerName]));
      setHiddenServerNames(nextHidden);
      saveHiddenServerModelNames(nextHidden);
      if (viewerItem?.id === item.id) {
        setViewerItem(null);
      }
      onNotify(`"${item.title}" disembunyikan dari Lab PJOK (file tetap aman di server).`, "info");
      return;
    }
    const next = localItems.filter((i) => i.id !== item.id);
    setLocalItems(next);
    savePjokCaborMedia(next);
    if (viewerItem?.id === item.id) {
      setViewerItem(null);
    }
    if (item.source === "upload_local") {
      await deleteLocalMediaBlob(item.id);
    }
    onNotify(`Materi "${item.title}" dihapus.`, "info");
  };

  const viewerModelRecord: CustomModelRecord | null = useMemo(() => {
    if (!viewerItem || viewerItem.kind !== "glb" || !viewerUrl) return null;
    return {
      id: viewerItem.id,
      title: viewerItem.title,
      fileName: viewerItem.fileName,
      url: viewerUrl,
      source: viewerItem.source === "link" ? "link" : "upload",
      mapel: "PJOK",
      topic: viewerItem.topic || activeCaborMeta.label,
      kelasList:
        viewerItem.kelasList && viewerItem.kelasList.length > 0
          ? viewerItem.kelasList
          : [4, 5, 6],
      description: viewerItem.description || `Model 3D ${activeCaborMeta.label}`,
      ...(viewerItem.funFact ? { funFact: viewerItem.funFact } : {}),
      ...(viewerItem.parts && viewerItem.parts.length > 0 ? { parts: viewerItem.parts } : {}),
      sizeBytes: viewerItem.sizeBytes,
      createdAt: viewerItem.createdAt,
    };
  }, [viewerItem, viewerUrl, activeCaborMeta.label]);

  const activeYouTubeId =
    viewerItem?.kind === "mp4" && viewerItem.source === "link"
      ? extractYouTubeId(viewerItem.url)
      : null;

  return (
    <div className="space-y-8">
      {/* 4 Cabor Selector Cards: Bola Voli, Sepak Bola, Bola Basket, Bulu Tangkis */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {PJOK_CABOR_LIST.map((cabor) => {
          const active = activeCabor === cabor.id;
          const cnt = countsByCabor[cabor.id];
          return (
            <button
              key={cabor.id}
              type="button"
              onClick={() => {
                userSelectedCaborRef.current = true;
                setActiveCabor(cabor.id);
              }}
              className={`text-left rounded-2xl border p-5 transition duration-200 flex flex-col justify-between gap-3 ${
                active
                  ? `${cabor.activeBgCls} ${cabor.activeBorderCls} shadow-lg`
                  : "bg-panel/90 border-line/90 hover:border-white/25"
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className={`h-1.5 w-8 rounded-full ${cabor.accentBarCls}`} />
                  <span className="text-[11px] font-mono tabular-nums text-muted">
                    {cnt.glb} 3D · {cnt.mp4} Video
                  </span>
                </div>
                <h2 className="font-lentera font-bold text-lg text-white leading-snug">
                  {cabor.label}
                </h2>
                <p className="text-xs text-muted leading-relaxed">{cabor.tagline}</p>
              </div>
            </button>
          );
        })}
      </section>

      {/* Active Cabor Toolbar */}
      <section className="space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-line/70">
          <div className="space-y-1 min-w-0">
            <h2 className="font-lentera font-bold text-xl text-white tracking-tight">
              Materi 3D &amp; Video · {activeCaborMeta.label}
            </h2>
            <p className="text-xs sm:text-sm text-muted">
              Simpan file model 3D (.glb) dan video praktik (.mp4 atau tautan) langsung per cabang olahraga.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onOpenLapangan(activeCaborMeta.sportId)}
              className="h-10 px-4 rounded-xl bg-panel border border-line hover:border-emerald-400/60 text-xs font-semibold text-white inline-flex items-center gap-2 transition whitespace-nowrap"
            >
              <Maximize2 className="w-3.5 h-3.5 text-emerald-300" />
              <span>Buka Lapangan 3D Full Layar</span>
            </button>
            <button
              type="button"
              onClick={() => openAddModal()}
              className="h-10 px-4 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-obsidian font-bold text-xs inline-flex items-center gap-1.5 transition whitespace-nowrap shadow-md shadow-emerald-500/15"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Materi</span>
            </button>
          </div>
        </div>

        {/* Media Type Filter */}
        <div className="inline-flex items-center gap-1 p-1 bg-panel border border-line rounded-xl">
          {(
            [
              { id: "all", label: "Semua Materi" },
              { id: "glb", label: "Model 3D (.glb)" },
              { id: "mp4", label: "Video (.mp4)" },
            ] as Array<{ id: "all" | PjokMediaKind; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setKindFilter(tab.id)}
              className={`h-8 px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                kindFilter === tab.id
                  ? "bg-emerald-400 text-obsidian"
                  : "text-muted hover:text-ink"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Cards Grid or Clean Empty State */}
        {filteredItems.length === 0 ? (
          <div className="bg-panel/70 border border-dashed border-line rounded-2xl p-10 sm:p-12 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-panel-alt border border-line mx-auto grid place-items-center text-emerald-300">
              {kindFilter === "mp4" ? <Film className="w-6 h-6" /> : <Box className="w-6 h-6" />}
            </div>
            <div className="space-y-1.5 max-w-md mx-auto">
              <h3 className="font-lentera font-bold text-base text-white">
                Belum ada {kindFilter === "glb" ? "model 3D (.glb)" : kindFilter === "mp4" ? "video (.mp4)" : "materi"} untuk {activeCaborMeta.label}
              </h3>
              <p className="text-xs text-muted leading-relaxed">
                Tambahkan file <strong className="text-ink">.glb</strong> atau{" "}
                <strong className="text-ink">.mp4</strong> / tautan video agar siap ditampilkan kapan saja saat mengajar.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => openAddModal("glb")}
                className="h-9 px-4 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-obsidian font-bold text-xs inline-flex items-center gap-1.5 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Model 3D (.glb)</span>
              </button>
              <button
                type="button"
                onClick={() => openAddModal("mp4")}
                className="h-9 px-4 rounded-xl bg-panel-alt border border-line hover:border-sky-400/60 text-sky-300 font-semibold text-xs inline-flex items-center gap-1.5 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Video (.mp4)</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredItems.map((item) => {
              const isYt = item.kind === "mp4" && item.source === "link" && Boolean(extractYouTubeId(item.url));
              const typeLabel =
                item.kind === "glb"
                  ? "Model 3D · GLB"
                  : isYt
                    ? "Video · YouTube"
                    : "Video · MP4";
              const sizeStr = formatMediaBytes(item.sizeBytes);
              const storageLabel =
                item.source === "link"
                  ? "Tautan"
                  : item.source === "upload_server"
                    ? "Tersimpan di server"
                    : "Lokal perangkat";
              return (
                <article
                  key={item.id}
                  className="bg-panel/90 border border-line/90 hover:border-emerald-400/45 rounded-2xl p-5 flex flex-col justify-between gap-4 transition"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wide ${
                          item.kind === "glb" ? "text-emerald-300" : "text-sky-300"
                        }`}
                      >
                        {item.kind === "glb" ? (
                          <Box className="w-3.5 h-3.5" />
                        ) : (
                          <Film className="w-3.5 h-3.5" />
                        )}
                        <span>{typeLabel}</span>
                      </span>
                      <span className="text-[11px] text-muted tabular-nums whitespace-nowrap">
                        {sizeStr || storageLabel}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <h3 className="font-lentera font-bold text-base text-white leading-snug">
                        {item.title}
                      </h3>
                      {item.description ? (
                        <p className="text-xs text-muted leading-relaxed line-clamp-2">
                          {item.description}
                        </p>
                      ) : (
                        <p className="text-xs text-muted/80 truncate">{item.fileName}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-line/60">
                    <button
                      type="button"
                      onClick={() => setViewerItem(item)}
                      className={`h-9 px-4 rounded-xl font-bold text-xs inline-flex items-center gap-1.5 transition ${
                        item.kind === "glb"
                          ? "bg-emerald-400 hover:bg-emerald-300 text-obsidian"
                          : "bg-sky-400 hover:bg-sky-300 text-obsidian"
                      }`}
                    >
                      {item.kind === "glb" ? (
                        <>
                          <Box className="w-3.5 h-3.5" />
                          <span>Buka 3D</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5" />
                          <span>Putar Video</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleDeleteItem(item)}
                      title="Hapus materi"
                      className="h-9 w-9 rounded-xl bg-panel-alt border border-line hover:border-danger/60 text-muted hover:text-danger grid place-items-center transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Secondary Collapsible Section: 4 Built-in Elementary Simulations (Zero Kelas Labels) */}
      <section className="pt-6 border-t border-line/70 space-y-4">
        <button
          type="button"
          onClick={() => setShowSimulations((v) => !v)}
          className="w-full flex items-center justify-between gap-3 text-left group"
        >
          <div className="space-y-0.5">
            <h2 className="font-lentera font-bold text-base text-white group-hover:text-emerald-200 transition">
              Simulasi Bawaan (Gerak Dasar, Silat, Permainan &amp; Kebugaran)
            </h2>
            <p className="text-xs text-muted">
              Peraga interaktif siap pakai yang sudah tersedia di aplikasi.
            </p>
          </div>
          <span className="h-9 px-3.5 rounded-xl bg-panel border border-line text-xs font-semibold text-ink inline-flex items-center gap-1.5 shrink-0">
            <span>{showSimulations ? "Tutup" : "Tampilkan"}</span>
            {showSimulations ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </span>
        </button>

        {showSimulations && (
          <div className="space-y-5 pt-1">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-1 p-1 bg-panel border border-line rounded-xl overflow-x-auto no-scrollbar">
                {BASE_SIMULATIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setActiveBaseLab(opt.id)}
                    className={`h-8 px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition ${
                      activeBaseLab === opt.id
                        ? "bg-emerald-400 text-obsidian"
                        : "text-muted hover:text-ink"
                    }`}
                  >
                    {opt.shortLabel}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => onPresentLab(activeSimMeta.id)}
                className="h-9 px-4 rounded-xl bg-amber-brand text-obsidian font-bold text-xs inline-flex items-center justify-center gap-1.5 hover:brightness-105 transition whitespace-nowrap shrink-0"
              >
                <MonitorPlay className="w-4 h-4" />
                <span>Presentasi Layar Penuh</span>
              </button>
            </div>

            <div className="bg-panel border border-line rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="space-y-1">
                <h3 className="font-lentera font-bold text-lg text-white">
                  {activeSimMeta.title}
                </h3>
                <p className="text-xs text-muted">{activeSimMeta.desc}</p>
              </div>

              {activeBaseLab === "gerak_dasar" && <GerakDasarPjokLab />}
              {activeBaseLab === "pjok_pencak_silat" && <PencakSilat3DLab />}
              {activeBaseLab === "pjok_permainan" && (
                <div className="bg-white rounded-2xl p-4 sm:p-6">
                  <PermainanOlahragaPjokLab />
                </div>
              )}
              {activeBaseLab === "pjok_kebugaran" && (
                <div className="bg-white rounded-2xl p-4 sm:p-6">
                  <KebugaranKesehatanPjokLab />
                </div>
              )}
            </div>

            <LabResourcesPanel labId={activeSimMeta.id} labLabel={activeSimMeta.title} />
          </div>
        )}
      </section>

      {/* ==================== MODAL: TAMBAH MATERI (.GLB / .MP4) ==================== */}
      {addOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm p-4 flex items-center justify-center"
          onClick={() => {
            if (!saving) setAddOpen(false);
          }}
        >
          <div
            className="w-full max-w-lg bg-[#0f172a] border border-line rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-line/80 flex items-center justify-between gap-3">
              <div>
                <h3 className="font-lentera font-bold text-lg text-white">
                  Tambah Materi Lab PJOK
                </h3>
                <p className="text-xs text-muted">
                  Pilih cabang olahraga lalu unggah file .glb / .mp4 atau tempel tautan.
                </p>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => setAddOpen(false)}
                className="w-8 h-8 rounded-lg bg-panel-alt border border-line text-muted hover:text-white grid place-items-center transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSaveMaterial(e)} className="p-6 space-y-4">
              {/* Cabor selection */}
              <div className="space-y-1.5">
                <span className="text-xs font-semibold text-ink block">Cabang Olahraga</span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {PJOK_CABOR_LIST.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setDraftCabor(c.id)}
                      className={`h-9 rounded-xl border text-xs font-semibold transition ${
                        draftCabor === c.id
                          ? "bg-emerald-400 text-obsidian border-emerald-400"
                          : "bg-panel border-line text-muted hover:text-white"
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Media Kind */}
              <div className="space-y-1.5">
                <span className="text-xs font-semibold text-ink block">Jenis File</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDraftKind("glb");
                      setDraftFile(null);
                      setFormError("");
                    }}
                    className={`h-10 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition ${
                      draftKind === "glb"
                        ? "bg-emerald-400/15 text-emerald-300 border-emerald-400/60"
                        : "bg-panel border-line text-muted hover:text-white"
                    }`}
                  >
                    <Box className="w-4 h-4" />
                    <span>Model 3D (.glb)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDraftKind("mp4");
                      setDraftFile(null);
                      setFormError("");
                    }}
                    className={`h-10 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition ${
                      draftKind === "mp4"
                        ? "bg-sky-400/15 text-sky-300 border-sky-400/60"
                        : "bg-panel border-line text-muted hover:text-white"
                    }`}
                  >
                    <Film className="w-4 h-4" />
                    <span>Video (.mp4 / link)</span>
                  </button>
                </div>
              </div>

              {/* Title & Description */}
              <label className="space-y-1.5 block">
                <span className="text-xs font-semibold text-ink block">Judul Materi</span>
                <input
                  type="text"
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  placeholder={
                    draftKind === "glb"
                      ? "Contoh: Gerakan Passing Bawah Voli"
                      : "Contoh: Video Demo Dribble Basket"
                  }
                  className="w-full h-10 px-3.5 rounded-xl bg-panel border border-line text-sm text-white placeholder:text-muted/60 focus:outline-none focus:border-emerald-400"
                />
              </label>

              <label className="space-y-1.5 block">
                <span className="text-xs font-semibold text-ink block">
                  Catatan Singkat <span className="text-muted font-normal">(opsional)</span>
                </span>
                <textarea
                  rows={2}
                  value={draftDesc}
                  onChange={(e) => setDraftDesc(e.target.value)}
                  placeholder="Keterangan teknik atau poin penting untuk siswa..."
                  className="w-full p-3 rounded-xl bg-panel border border-line text-xs text-white placeholder:text-muted/60 focus:outline-none focus:border-emerald-400"
                />
              </label>

              {/* Source Mode */}
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-1 p-1 bg-panel border border-line rounded-xl">
                  <button
                    type="button"
                    onClick={() => {
                      setDraftSourceMode("upload");
                      setFormError("");
                    }}
                    className={`h-8 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition ${
                      draftSourceMode === "upload"
                        ? "bg-white/15 text-white"
                        : "text-muted hover:text-white"
                    }`}
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Unggah File</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDraftSourceMode("link");
                      setFormError("");
                    }}
                    className={`h-8 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition ${
                      draftSourceMode === "link"
                        ? "bg-white/15 text-white"
                        : "text-muted hover:text-white"
                    }`}
                  >
                    <Link2 className="w-3.5 h-3.5" />
                    <span>Tautan URL</span>
                  </button>
                </div>

                {draftSourceMode === "upload" ? (
                  <div className="space-y-1.5">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept={draftKind === "glb" ? ".glb" : ".mp4,.webm,.mov,video/*"}
                      onChange={(e) => {
                        const file = e.target.files?.[0] || null;
                        setDraftFile(file);
                        if (file && !draftTitle.trim()) {
                          setDraftTitle(
                            file.name.replace(/\.(glb|mp4|webm|mov|m4v)$/i, "").replace(/[_-]+/g, " ")
                          );
                        }
                        setFormError("");
                      }}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full p-4 rounded-xl border border-dashed border-line hover:border-emerald-400/60 bg-panel/70 text-center transition space-y-1"
                    >
                      <div className="text-xs font-semibold text-white">
                        {draftFile
                          ? draftFile.name
                          : draftKind === "glb"
                            ? "Klik untuk pilih file .glb (maks 35 MB)"
                            : "Klik untuk pilih file .mp4 / .webm (maks 120 MB)"}
                      </div>
                      <div className="text-[11px] text-muted">
                        {draftFile
                          ? formatMediaBytes(draftFile.size)
                          : draftKind === "glb"
                            ? "File disimpan ke pustaka 3D aplikasi."
                            : "File video disimpan lokal di browser perangkat ini."}
                      </div>
                    </button>
                  </div>
                ) : (
                  <label className="space-y-1 block">
                    <input
                      type="url"
                      value={draftUrl}
                      onChange={(e) => setDraftUrl(e.target.value)}
                      placeholder={
                        draftKind === "glb"
                          ? "https://.../model-teknik.glb"
                          : "https://youtube.com/watch?v=... atau https://.../video.mp4"
                      }
                      className="w-full h-10 px-3.5 rounded-xl bg-panel border border-line text-xs text-white placeholder:text-muted/60 focus:outline-none focus:border-emerald-400"
                    />
                  </label>
                )}
              </div>

              {formError && (
                <div className="px-3.5 py-2.5 rounded-xl bg-danger/10 border border-danger/40 text-xs text-rose-200">
                  {formError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setAddOpen(false)}
                  className="h-10 px-4 rounded-xl text-xs font-semibold text-muted hover:text-white transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-10 px-5 rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:opacity-60 text-obsidian font-bold text-xs inline-flex items-center gap-2 transition"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{saving ? "Menyimpan..." : "Simpan Materi"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL: VIEWER .GLB / .MP4 ==================== */}
      {viewerItem && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm p-3 sm:p-6 flex items-center justify-center"
          onClick={() => setViewerItem(null)}
        >
          <div
            className="w-full max-w-6xl max-h-[92vh] bg-[#0b1326] border border-white/15 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <header className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-emerald-300">
                  {PJOK_CABOR_LIST.find((c) => c.id === viewerItem.cabor)?.label} ·{" "}
                  {viewerItem.kind === "glb" ? "Model 3D (.glb)" : "Video Praktik"}
                </div>
                <h3 className="font-lentera font-bold text-base sm:text-lg text-white truncate">
                  {viewerItem.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setViewerItem(null)}
                className="w-9 h-9 rounded-xl bg-white/[0.08] hover:bg-white/[0.16] text-white grid place-items-center shrink-0 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </header>

            <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5">
              {viewerLoading ? (
                <div className="h-[420px] grid place-items-center text-sm text-muted">
                  <span className="inline-flex items-center gap-2">
                    <Loader2 className="w-5 h-5 animate-spin text-emerald-300" />
                    Memuat file media...
                  </span>
                </div>
              ) : viewerError ? (
                <div className="h-[320px] grid place-items-center text-center px-6">
                  <p className="text-sm text-rose-200 max-w-md">{viewerError}</p>
                </div>
              ) : viewerItem.kind === "glb" && viewerModelRecord ? (
                <GlbModelViewer
                  model={viewerModelRecord}
                  sidePanel
                  userRole={userRole}
                  getAuthToken={getAuthToken}
                  onNotify={onNotify}
                />
              ) : viewerItem.kind === "mp4" && activeYouTubeId ? (
                <div className="aspect-video w-full rounded-xl overflow-hidden bg-black">
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${activeYouTubeId}?rel=0`}
                    title={viewerItem.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="w-full h-full border-0"
                  />
                </div>
              ) : viewerItem.kind === "mp4" && viewerUrl ? (
                <PjokVideoNarratorPlayer
                  videoUrl={viewerUrl}
                  title={viewerItem.title}
                  fileName={viewerItem.fileName}
                  cabor={viewerItem.cabor}
                  caborLabel={
                    PJOK_CABOR_LIST.find((c) => c.id === viewerItem.cabor)?.label || "PJOK"
                  }
                  description={viewerItem.description}
                  userRole={userRole}
                  getAuthToken={getAuthToken}
                  onNotify={onNotify}
                />
              ) : null}

              {viewerItem.kind === "mp4" && activeYouTubeId && viewerItem.description && (
                <p className="mt-4 text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {viewerItem.description}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
