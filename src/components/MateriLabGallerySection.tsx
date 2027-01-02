import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  BookOpenText,
  Box,
  Calculator,
  ChevronRight,
  Dumbbell,
  Edit3,
  ExternalLink,
  FlaskConical,
  FolderUp,
  Globe,
  Languages,
  MoonStar,
  Palette,
  Play,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { sdFaseOf } from "../constants";
import { MateriLabId, UserRole } from "../types";
import {
  addCustomMapel,
  getAllMapelNames,
  loadCustomMapels,
  removeCustomMapel,
  subscribeCustomMapels,
  SUGGESTED_CUSTOM_MAPELS,
} from "../utils/customMapel";
import { CustomModelRecord, formatBytes } from "../utils/customModels";
import { CURATED_LABS } from "../utils/materi";
import { PHET_SIM_CATALOG } from "../utils/phetCatalog";
import { CustomGlbUploadPanel } from "./CustomGlbUploadPanel";
import { LabResourcesPanel } from "./LabResourcesPanel";
import { Pjok2Host } from "./Pjok2Host";
import { GlbModelViewer } from "./labs/GlbModelViewer";
import { BangunRuang3DLab } from "./labs/BangunRuang3DLab";
import { EkosistemAirLab } from "./labs/EkosistemAirLab";
import { GerakDasarPjokLab } from "./labs/GerakDasarPjokLab";
import { KalimatSpokLab } from "./labs/KalimatSpokLab";
import { KebugaranKesehatanPjokLab } from "./labs/KebugaranKesehatanPjokLab";
import { PancasilaLab } from "./labs/PancasilaLab";
import { PecahanVisualLab } from "./labs/PecahanVisualLab";
import { PencakSilat3DLab } from "./labs/PencakSilat3DLab";
import { PermainanOlahragaPjokLab } from "./labs/PermainanOlahragaPjokLab";
import { RantaiMakananLab } from "./labs/RantaiMakananLab";
import { SiklusAirLab } from "./labs/SiklusAirLab";
import { TataSurya3DLab } from "./labs/TataSurya3DLab";
import { UrutanWuduLab } from "./labs/UrutanWuduLab";

interface MateriLabGallerySectionProps {
  selectedLab: Exclude<MateriLabId, "none">;
  onSelectLab: (labId: Exclude<MateriLabId, "none">) => void;
  onPresentLab: (labId: Exclude<MateriLabId, "none">) => void;
  userRole?: UserRole;
  getAuthToken?: () => Promise<string | null>;
  onNotify?: (msg: string, tone?: "success" | "error" | "info") => void;
}

type SortMode = "kelas" | "3d" | "nama";

type MapelFilter = string;

const TOPIC_ORDER = [
  "Tubuh Manusia",
  "Hewan & Tumbuhan",
  "Bumi & Antariksa",
  "Energi, Listrik & Magnet",
  "Bangun Ruang",
  "Bilangan & Pengukuran",
  "Alat Musik Nusantara",
  "Kebangsaan & Budaya",
  "Ibadah & Sejarah Islam",
];

interface SdMapelMeta {
  id: Exclude<MapelFilter, "Semua">;
  label: string;
  shortLabel: string;
  subtitle: string;
  minKelas: number;
  icon: React.ReactNode;
  iconBoxCls: string;
  borderHoverCls: string;
  accentTextCls: string;
}

const SD_MAPEL_CARDS: SdMapelMeta[] = [
  {
    id: "IPAS",
    label: "IPAS",
    shortLabel: "IPAS",
    subtitle: "Ilmu Pengetahuan Alam & Sosial (Tata Surya, Siklus Air, Rantai Makanan, Ekosistem)",
    minKelas: 1,
    icon: <FlaskConical className="w-6 h-6" />,
    iconBoxCls: "bg-amber-brand text-obsidian shadow-[0_8px_20px_rgba(245,158,11,0.24)]",
    borderHoverCls: "hover:border-amber-brand",
    accentTextCls: "text-amber-300",
  },
  {
    id: "Matematika",
    label: "Matematika",
    shortLabel: "MTK",
    subtitle: "Bangun ruang 3D, pecahan visual, perbandingan, dan simulasi angka",
    minKelas: 1,
    icon: <Calculator className="w-6 h-6" />,
    iconBoxCls: "bg-sky-brand text-obsidian shadow-[0_8px_20px_rgba(92,194,242,0.24)]",
    borderHoverCls: "hover:border-sky-brand",
    accentTextCls: "text-sky-300",
  },
  {
    id: "Bahasa Indonesia",
    label: "Bahasa Indonesia",
    shortLabel: "B. Indo",
    subtitle: "Menyusun kalimat S–P–O–K, membaca pemahaman, dan kosakata SD",
    minKelas: 1,
    icon: <BookOpenText className="w-6 h-6" />,
    iconBoxCls: "bg-emerald-400 text-obsidian shadow-[0_8px_20px_rgba(52,211,153,0.22)]",
    borderHoverCls: "hover:border-emerald-400",
    accentTextCls: "text-emerald-300",
  },
  {
    id: "Pendidikan Pancasila",
    label: "Pendidikan Pancasila",
    shortLabel: "Pancasila",
    subtitle: "Simbol & nilai sila Pancasila serta penerapannya di sekolah dan rumah",
    minKelas: 1,
    icon: <ShieldCheck className="w-6 h-6" />,
    iconBoxCls: "bg-rose-400 text-obsidian shadow-[0_8px_20px_rgba(251,113,133,0.22)]",
    borderHoverCls: "hover:border-rose-400",
    accentTextCls: "text-rose-300",
  },
  {
    id: "PJOK",
    label: "PJOK",
    shortLabel: "PJOK",
    subtitle: "Pola gerak dasar, permainan & olahraga, kebugaran, kesehatan, dan pencak silat",
    minKelas: 1,
    icon: <Dumbbell className="w-6 h-6" />,
    iconBoxCls: "bg-lime-brand text-obsidian shadow-[0_8px_20px_rgba(182,242,58,0.22)]",
    borderHoverCls: "hover:border-lime-brand",
    accentTextCls: "text-lime-brand",
  },
  {
    id: "PAI",
    label: "PAI",
    shortLabel: "PAI",
    subtitle: "Tata cara wudu berurutan, adab harian, dan materi keagamaan SD",
    minKelas: 1,
    icon: <MoonStar className="w-6 h-6" />,
    iconBoxCls: "bg-teal-400 text-obsidian shadow-[0_8px_20px_rgba(45,212,191,0.22)]",
    borderHoverCls: "hover:border-teal-400",
    accentTextCls: "text-teal-300",
  },
  {
    id: "Bahasa Inggris",
    label: "Bahasa Inggris",
    shortLabel: "B. Ing",
    subtitle: "Kosakata dasar, percakapan sederhana, dan pengenalan ungkapan harian",
    minKelas: 1,
    icon: <Languages className="w-6 h-6" />,
    iconBoxCls: "bg-indigo-400/20 text-indigo-300 border border-indigo-400/35",
    borderHoverCls: "hover:border-indigo-400/70",
    accentTextCls: "text-indigo-300",
  },
  {
    id: "Seni Budaya",
    label: "Seni Budaya",
    shortLabel: "Seni",
    subtitle: "Seni rupa, musik, tari, dan teater sesuai fase perkembangan SD",
    minKelas: 1,
    icon: <Palette className="w-6 h-6" />,
    iconBoxCls: "bg-orange-400/20 text-orange-300 border border-orange-400/35",
    borderHoverCls: "hover:border-orange-400/70",
    accentTextCls: "text-orange-300",
  },
];

const KELAS_THEMES: Record<
  number,
  { badgeBg: string; borderCls: string; hoverBorder: string; accent: string; desc: string }
> = {
  1: {
    badgeBg: "bg-sky-brand text-obsidian shadow-[0_8px_20px_rgba(92,194,242,0.24)]",
    borderCls: "border-sky-brand/35",
    hoverBorder: "hover:border-sky-brand",
    accent: "text-sky-300",
    desc: "Mengenal lingkungan sekitar, berhitung awal, membaca, & gerak dasar",
  },
  2: {
    badgeBg: "bg-cyan-400 text-obsidian shadow-[0_8px_20px_rgba(34,211,238,0.22)]",
    borderCls: "border-cyan-400/35",
    hoverBorder: "hover:border-cyan-400",
    accent: "text-cyan-300",
    desc: "Kalimat sederhana, pecahan awal, nilai Pancasila, & variasi gerak",
  },
  3: {
    badgeBg: "bg-emerald-400 text-obsidian shadow-[0_8px_20px_rgba(52,211,153,0.22)]",
    borderCls: "border-emerald-400/35",
    hoverBorder: "hover:border-emerald-400",
    accent: "text-emerald-300",
    desc: "Siklus air, ekosistem kolam, kalimat efektif, & permainan sederhana",
  },
  4: {
    badgeBg: "bg-teal-400 text-obsidian shadow-[0_8px_20px_rgba(45,212,191,0.22)]",
    borderCls: "border-teal-400/35",
    hoverBorder: "hover:border-teal-400",
    accent: "text-teal-300",
    desc: "Rantai makanan, bangun ruang 3D, pencak silat dasar, & pecahan",
  },
  5: {
    badgeBg: "bg-amber-brand text-obsidian shadow-[0_8px_20px_rgba(245,158,11,0.26)]",
    borderCls: "border-amber-brand/55",
    hoverBorder: "hover:border-amber-brand",
    accent: "text-amber-300",
    desc: "Pusat IPAS lengkap: Tata Surya 3D, Siklus Air, Rantai Makanan, & Ekosistem",
  },
  6: {
    badgeBg: "bg-lime-brand text-obsidian shadow-[0_8px_20px_rgba(182,242,58,0.24)]",
    borderCls: "border-lime-brand/50",
    hoverBorder: "hover:border-lime-brand",
    accent: "text-lime-brand",
    desc: "Pusat IPAS lengkap: Tata Surya 3D, Siklus Air, Rantai Makanan, & Ekosistem",
  },
};

export const MateriLabGallerySection: React.FC<MateriLabGallerySectionProps> = ({
  selectedLab,
  onSelectLab,
  onPresentLab,
  userRole,
  getAuthToken,
  onNotify,
}) => {
  const [kelasFilter, setKelasFilter] = useState<number | "all">("all");
  const [mapelFilter, setMapelFilter] = useState<MapelFilter>("Semua");
  const [topicFilter, setTopicFilter] = useState<string>("Semua");
  const [sortBy, setSortBy] = useState<SortMode>("kelas");
  const [query, setQuery] = useState("");
  const [customModels, setCustomModels] = useState<CustomModelRecord[]>([]);
  const [selectedCustomId, setSelectedCustomId] = useState<string | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [editingModel, setEditingModel] = useState<CustomModelRecord | null>(null);
  const [editSaving, setEditSaving] = useState(false);
  const [confirmDeleteModelId, setConfirmDeleteModelId] = useState<string | null>(null);
  const [listCollapsed, setListCollapsed] = useState(false);
  const [customMapels, setCustomMapels] = useState<string[]>(() => loadCustomMapels());
  const [addMapelOpen, setAddMapelOpen] = useState(false);
  const [newMapelName, setNewMapelName] = useState("");
  const stageContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return subscribeCustomMapels(() => {
      setCustomMapels(loadCustomMapels());
    });
  }, []);

  const allMapelNames = useMemo(
    () =>
      getAllMapelNames([
        ...customMapels,
        ...customModels.map((m) => m.mapel),
      ]),
    [customMapels, customModels]
  );

  const mapelFilterOptions = useMemo(
    () => ["Semua", ...allMapelNames],
    [allMapelNames]
  );

  const allMapelCards = useMemo<Array<SdMapelMeta & { isCustom?: boolean }>>(() => {
    const seenIds = new Set(
      SD_MAPEL_CARDS.flatMap((m) => [m.id.toLowerCase(), m.label.toLowerCase()])
    );
    const extras: Array<SdMapelMeta & { isCustom?: boolean }> = [];
    for (const rawName of [...customMapels, ...customModels.map((m) => m.mapel)]) {
      const name = String(rawName || "").trim();
      if (!name || name === "Muatan Lokal / Lainnya") continue;
      const key = name.toLowerCase();
      if (seenIds.has(key)) continue;
      seenIds.add(key);
      extras.push({
        id: name as Exclude<MapelFilter, "Semua">,
        label: name,
        shortLabel: name.length > 10 ? name.slice(0, 9).trim() + "…" : name,
        subtitle: "Mata pelajaran tambahan buatan guru — siap diisi model 3D, slide, & tautan",
        minKelas: 1,
        icon: <BookOpenText className="w-6 h-6" />,
        iconBoxCls: "bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-400/35",
        borderHoverCls: "hover:border-fuchsia-400/70",
        accentTextCls: "text-fuchsia-300",
        isCustom: true,
      });
    }
    return [...SD_MAPEL_CARDS, ...extras];
  }, [customMapels, customModels]);

  const handleAddMapel = (rawInput?: string) => {
    const res = addCustomMapel(rawInput ?? newMapelName);
    if (!res.ok || !res.name) {
      onNotify?.(res.error || "Nama mata pelajaran tidak valid.", "error");
      return;
    }
    setCustomMapels(res.list);
    setNewMapelName("");
    setAddMapelOpen(false);
    setMapelFilter(res.name);
    onNotify?.(
      `Mata pelajaran "${res.name}" ditambahkan dan langsung tersedia di Lab 3D & Materi Interaktif.`,
      "success"
    );
  };

  const handleRemoveCustomMapel = (name: string) => {
    const hasModels = customModels.some(
      (m) => m.mapel.toLowerCase() === name.toLowerCase()
    );
    if (hasModels) {
      onNotify?.(
        `Tidak bisa menghapus "${name}" karena masih ada model 3D di mapel tersebut. Pindahkan modelnya dulu.`,
        "info"
      );
      return;
    }
    const next = removeCustomMapel(name);
    setCustomMapels(next);
    if (mapelFilter.toLowerCase() === name.toLowerCase()) {
      setMapelFilter("Semua");
    }
    onNotify?.(`Mata pelajaran "${name}" dihapus dari daftar.`, "info");
  };

  useEffect(() => {
    let active = true;
    fetch("/api/models")
      .then((r) => r.json())
      .then((data: { ok?: boolean; models?: CustomModelRecord[] }) => {
        if (active && data.ok && Array.isArray(data.models)) {
          setCustomModels(data.models);
        }
      })
      .catch(() => {
        // ignore network errors cleanly
      });
    return () => {
      active = false;
    };
  }, []);

  const qLower = query.trim().toLowerCase();

  // 3 clean browsing views styled like DashboardSection cards while keeping search/filters always live
  const viewMode: "kelas_grid" | "mapel_grid" | "lab_detail" =
    qLower.length > 0 || mapelFilter !== "Semua"
      ? "lab_detail"
      : kelasFilter === "all"
        ? "kelas_grid"
        : "mapel_grid";

  const filteredLabs = useMemo(() => {
    const list = CURATED_LABS.filter((lab) => {
      if (kelasFilter !== "all" && !lab.kelasList.includes(kelasFilter)) return false;
      if (mapelFilter !== "Semua" && lab.mapel !== mapelFilter) return false;
      if (
        qLower &&
        !`${lab.label} ${lab.mapel} ${lab.description} ${lab.keywords.join(" ")}`
          .toLowerCase()
          .includes(qLower)
      ) {
        return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "3d") {
        if (a.badge !== b.badge) return a.badge === "3D" ? -1 : 1;
      }
      if (sortBy === "nama") return a.label.localeCompare(b.label, "id");
      return (a.kelasList[0] || 0) - (b.kelasList[0] || 0) || a.label.localeCompare(b.label, "id");
    });
  }, [kelasFilter, mapelFilter, sortBy, qLower]);

  const filteredPhet = useMemo(() => {
    const list = PHET_SIM_CATALOG.filter((sim) => {
      if (kelasFilter !== "all" && !sim.kelasList.includes(kelasFilter)) return false;
      if (mapelFilter !== "Semua" && sim.mapel !== mapelFilter) return false;
      if (
        qLower &&
        !`${sim.title} ${sim.mapel} ${sim.description} ${sim.keywords.join(" ")}`
          .toLowerCase()
          .includes(qLower)
      ) {
        return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "nama") return a.title.localeCompare(b.title, "id");
      return (a.kelasList[0] || 0) - (b.kelasList[0] || 0) || a.title.localeCompare(b.title, "id");
    });
  }, [kelasFilter, mapelFilter, sortBy, qLower]);

  const topicCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const m of customModels) {
      if (kelasFilter !== "all" && !m.kelasList.includes(kelasFilter)) continue;
      if (mapelFilter !== "Semua" && m.mapel !== mapelFilter) continue;
      if (m.topic) map.set(m.topic, (map.get(m.topic) || 0) + 1);
    }
    return map;
  }, [customModels, kelasFilter, mapelFilter]);

  const availableTopics = useMemo(() => {
    return Array.from(topicCounts.keys()).sort((a, b) => {
      const ia = TOPIC_ORDER.indexOf(a);
      const ib = TOPIC_ORDER.indexOf(b);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.localeCompare(b, "id");
    });
  }, [topicCounts]);

  useEffect(() => {
    if (topicFilter !== "Semua" && !availableTopics.includes(topicFilter)) {
      setTopicFilter("Semua");
    }
  }, [availableTopics, topicFilter]);

  useEffect(() => {
    setListCollapsed(false);
  }, [kelasFilter, mapelFilter, qLower]);

  const filteredCustomModels = useMemo(() => {
    const list = customModels.filter((m) => {
      if (kelasFilter !== "all" && !m.kelasList.includes(kelasFilter)) return false;
      if (mapelFilter !== "Semua" && m.mapel !== mapelFilter) return false;
      if (topicFilter !== "Semua" && availableTopics.includes(topicFilter) && m.topic !== topicFilter) {
        return false;
      }
      if (
        qLower &&
        !`${m.title} ${m.fileName} ${m.mapel} ${m.topic || ""} ${m.description}`
          .toLowerCase()
          .includes(qLower)
      ) {
        return false;
      }
      return true;
    });
    return [...list].sort((a, b) => {
      if (sortBy === "nama") return a.title.localeCompare(b.title, "id");
      const ta = TOPIC_ORDER.indexOf(a.topic || "");
      const tb = TOPIC_ORDER.indexOf(b.topic || "");
      const ra = ta === -1 ? 99 : ta;
      const rb = tb === -1 ? 99 : tb;
      if (ra !== rb) return ra - rb;
      return a.title.localeCompare(b.title, "id");
    });
  }, [customModels, kelasFilter, mapelFilter, topicFilter, availableTopics, sortBy, qLower]);

  const activeCustomModel = useMemo(
    () =>
      selectedCustomId
        ? filteredCustomModels.find((m) => m.id === selectedCustomId) || null
        : null,
    [filteredCustomModels, selectedCustomId]
  );

  const activeMeta = useMemo(
    () =>
      activeCustomModel
        ? null
        : filteredLabs.find((l) => l.id === selectedLab) || filteredLabs[0] || null,
    [activeCustomModel, filteredLabs, selectedLab]
  );

  // Keep parent selectedLab synced with filtered results so changing Mapel never shows a mismatched lab
  useEffect(() => {
    if (viewMode !== "lab_detail") return;
    if (selectedCustomId && !filteredCustomModels.some((m) => m.id === selectedCustomId)) {
      setSelectedCustomId(null);
    }
    if (
      !selectedCustomId &&
      filteredLabs.length === 0 &&
      filteredCustomModels.length > 0
    ) {
      setSelectedCustomId(filteredCustomModels[0].id);
    } else if (
      !selectedCustomId &&
      filteredLabs.length > 0 &&
      !filteredLabs.some((l) => l.id === selectedLab)
    ) {
      onSelectLab(filteredLabs[0].id);
    }
  }, [viewMode, filteredLabs, filteredCustomModels, selectedCustomId, selectedLab, onSelectLab]);

  const countLabsFor = (k: number, m?: MapelFilter) => {
    const builtIn = CURATED_LABS.filter(
      (l) => l.kelasList.includes(k) && (!m || m === "Semua" || l.mapel === m)
    ).length;
    const custom = customModels.filter(
      (cm) => cm.kelasList.includes(k) && (!m || m === "Semua" || cm.mapel === m)
    ).length;
    return builtIn + custom;
  };

  const countPhetFor = (k: number, m?: MapelFilter) =>
    PHET_SIM_CATALOG.filter(
      (s) => s.kelasList.includes(k) && (!m || m === "Semua" || s.mapel === m)
    ).length;

  const handleSaveModelEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingModel || !getAuthToken) return;
    const authToken = await getAuthToken();
    if (!authToken) {
      onNotify?.("Sesi login tidak ditemukan. Silakan masuk ulang.", "error");
      return;
    }
    setEditSaving(true);
    try {
      const res = await fetch(`/api/models/${encodeURIComponent(editingModel.id)}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${authToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: editingModel.title,
          mapel: editingModel.mapel,
          topic: editingModel.topic || "",
          kelasList: editingModel.kelasList,
          description: editingModel.description,
          funFact: editingModel.funFact,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        model?: CustomModelRecord;
      };
      if (!res.ok || !data.ok || !data.model) {
        throw new Error(data.error || "Gagal menyimpan perubahan model.");
      }
      const movedOutOfFilter =
        (mapelFilter !== "Semua" && data.model.mapel !== mapelFilter) ||
        (kelasFilter !== "all" && !data.model.kelasList.includes(kelasFilter));
      setCustomModels((prev) => prev.map((m) => (m.id === data.model!.id ? data.model! : m)));
      setEditingModel(null);
      onNotify?.(
        movedOutOfFilter
          ? `Model dipindah ke ${data.model.mapel} · Kelas ${data.model.kelasList.join(", ")} SD.`
          : "Info & kelas model 3D berhasil diperbarui.",
        "success"
      );
    } catch (err) {
      onNotify?.(err instanceof Error ? err.message : "Gagal menyimpan perubahan.", "error");
    } finally {
      setEditSaving(false);
    }
  };

  const handleDeleteCustomModel = async (modelId: string) => {
    if (!getAuthToken) return;
    const authToken = await getAuthToken();
    if (!authToken) {
      onNotify?.("Sesi login tidak ditemukan. Silakan masuk ulang.", "error");
      return;
    }
    try {
      const res = await fetch(`/api/models/${encodeURIComponent(modelId)}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Gagal menghapus model 3D.");
      }
      setCustomModels((prev) => prev.filter((m) => m.id !== modelId));
      if (selectedCustomId === modelId) setSelectedCustomId(null);
      if (editingModel?.id === modelId) setEditingModel(null);
      setConfirmDeleteModelId(null);
      onNotify?.("Model 3D berhasil dihapus.", "success");
    } catch (err) {
      onNotify?.(err instanceof Error ? err.message : "Gagal menghapus model.", "error");
    }
  };

  const headerTitle =
    viewMode === "kelas_grid"
      ? "Pilih Kelas & Mata Pelajaran SD"
      : viewMode === "mapel_grid"
        ? `Kelas ${kelasFilter} SD · Pilih Mata Pelajaran`
        : activeCustomModel
          ? activeCustomModel.title
          : activeMeta
            ? activeMeta.label
            : mapelFilter !== "Semua"
              ? `${mapelFilter}${kelasFilter !== "all" ? ` · Kelas ${kelasFilter} SD` : ""}`
              : "Hasil Pencarian Materi";

  const headerDesc =
    viewMode === "kelas_grid"
      ? "Mulai dari kotak Kelas 1–6 SD atau langsung klik mata pelajaran di dalamnya. Semua lab IPAS yang sudah jadi tersedia di IPAS Kelas 5–6."
      : viewMode === "mapel_grid"
        ? `Pilih salah satu mata pelajaran di Kelas ${kelasFilter} SD (Fase ${sdFaseOf(kelasFilter as number)}) untuk membuka lab 3D, visual interaktif, dan simulasi PhET.`
        : activeCustomModel
          ? activeCustomModel.description
          : activeMeta
            ? activeMeta.description
            : "Coba ubah filter Kelas, Mapel, atau kata pencarian di bawah untuk menampilkan materi yang sesuai.";

  return (
    <div className="space-y-5 animate-rise max-w-[1360px] mx-auto">
      {/* Header */}
      <div className="bg-panel border border-line rounded-3xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-amber-brand">
            <Box className="w-4 h-4" />
            <span>
              Materi Interaktif &amp; Lab Visual · Tingkat SD
              {customModels.length > 0 ? ` · ${customModels.length} model .glb` : ""}
            </span>
          </div>
          <h1 className="font-lentera font-extrabold text-xl sm:text-2xl text-white tracking-tight">
            {headerTitle}
          </h1>
          <p className="text-xs text-muted max-w-2xl leading-relaxed">
            {headerDesc}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 self-start md:self-auto">
          {getAuthToken && (
            <button
              type="button"
              onClick={() => setUploadOpen((v) => !v)}
              className={`h-10 px-4 rounded-full text-xs font-bold inline-flex items-center gap-2 border transition whitespace-nowrap ${
                uploadOpen
                  ? "bg-sky-brand border-sky-brand text-obsidian"
                  : "bg-panel-alt border-sky-brand/50 text-sky-200 hover:bg-sky-brand/15"
              }`}
            >
              <FolderUp className="w-4 h-4" />
              <span>Upload 3D (.glb)</span>
            </button>
          )}
          {viewMode === "lab_detail" && activeMeta && (
            <button
              type="button"
              onClick={() => onPresentLab(activeMeta.id)}
              className="h-10 px-5 rounded-full bg-amber-brand text-obsidian font-bold text-xs inline-flex items-center gap-2 hover:brightness-105 transition whitespace-nowrap"
            >
              <Play className="w-4 h-4" />
              <span>Presentasikan Layar Penuh</span>
            </button>
          )}
        </div>
      </div>

      {/* Permanent GLB Multi-File Upload & Link Panel */}
      {uploadOpen && getAuthToken && (
        <CustomGlbUploadPanel
          getAuthToken={getAuthToken}
          onClose={() => setUploadOpen(false)}
          onUploaded={(model) => {
            setCustomModels((prev) => [model, ...prev.filter((x) => x.id !== model.id)]);
            onNotify?.(
              `Model "${model.title}" tersimpan di ${model.mapel} Kelas ${model.kelasList.join(", ")}!`,
              "success"
            );
          }}
        />
      )}

      {/* Always-visible Search, Filter & Breadcrumb Toolbar */}
      <section className="bg-panel border border-line rounded-3xl p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {/* Dropdown Filters: Kelas & Mapel */}
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-muted">
              <span>Kelas</span>
              <select
                value={kelasFilter === "all" ? "all" : String(kelasFilter)}
                onChange={(e) =>
                  setKelasFilter(e.target.value === "all" ? "all" : Number(e.target.value))
                }
                aria-label="Filter kelas"
                className="h-9 px-3 rounded-full bg-panel-alt border border-line text-xs font-semibold text-ink focus:outline-none focus:border-amber-brand cursor-pointer"
              >
                <option value="all">Semua Kelas</option>
                {[1, 2, 3, 4, 5, 6].map((k) => (
                  <option key={k} value={String(k)}>
                    Kelas {k} SD
                  </option>
                ))}
              </select>
            </label>

            <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-muted">
              <span>Mapel</span>
              <select
                value={mapelFilter}
                onChange={(e) => setMapelFilter(e.target.value)}
                aria-label="Filter mata pelajaran"
                className="h-9 px-3 rounded-full bg-panel-alt border border-line text-xs font-semibold text-ink focus:outline-none focus:border-amber-brand cursor-pointer"
              >
                {mapelFilterOptions.map((m) => (
                  <option key={m} value={m}>
                    {m === "Semua" ? "Semua Mapel" : m}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={() => setAddMapelOpen((v) => !v)}
              className={`h-9 px-3.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 border transition whitespace-nowrap shrink-0 ${
                addMapelOpen
                  ? "bg-amber-brand/20 border-amber-brand text-amber-200"
                  : "bg-panel-alt border-line hover:border-amber-brand/60 text-amber-200"
              }`}
            >
              {addMapelOpen ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              <span>{addMapelOpen ? "Tutup" : "Tambah Mapel"}</span>
            </button>
          </div>

          {/* Sort + Search */}
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortMode)}
              aria-label="Urutkan lab"
              className="h-9 px-3 rounded-full bg-panel-alt border border-line text-xs font-semibold text-ink focus:outline-none focus:border-amber-brand cursor-pointer"
            >
              <option value="kelas">Urut: Kelas</option>
              <option value="3d">Urut: 3D dulu</option>
              <option value="nama">Urut: Nama A–Z</option>
            </select>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari topik..."
                className="h-9 w-44 sm:w-56 pl-8 pr-3 rounded-full bg-panel-alt border border-line text-xs text-ink placeholder:text-muted focus:outline-none focus:border-amber-brand"
              />
            </div>
          </div>
        </div>

        {addMapelOpen && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAddMapel();
            }}
            className="rounded-2xl bg-panel-alt border border-amber-brand/40 p-4 space-y-3"
          >
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
              <input
                type="text"
                value={newMapelName}
                onChange={(e) => setNewMapelName(e.target.value)}
                placeholder="Ketik nama mapel baru (cth: Bahasa Jawa, TIK, BTQ, Prakarya...)"
                maxLength={60}
                autoFocus
                className="flex-1 h-10 px-3.5 rounded-xl bg-panel border border-line text-xs sm:text-sm text-ink placeholder:text-muted focus:outline-none focus:border-amber-brand"
              />
              <button
                type="submit"
                disabled={newMapelName.trim().length < 2}
                className="h-10 px-5 rounded-xl bg-amber-brand text-obsidian text-xs font-extrabold inline-flex items-center justify-center gap-1.5 hover:brightness-105 disabled:opacity-50 transition whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Simpan Mapel</span>
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="text-muted mr-1">Saran cepat:</span>
              {SUGGESTED_CUSTOM_MAPELS.filter(
                (s) => !allMapelNames.some((n) => n.toLowerCase() === s.toLowerCase())
              )
                .slice(0, 7)
                .map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => handleAddMapel(s)}
                    className="h-7 px-2.5 rounded-lg bg-panel border border-line hover:border-amber-brand/60 text-ink hover:text-amber-200 font-medium transition whitespace-nowrap"
                  >
                    + {s}
                  </button>
                ))}
            </div>
          </form>
        )}

        {/* Clean breadcrumb + back navigation when inside a Kelas / Mapel */}
        {viewMode !== "kelas_grid" && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-line">
            <nav aria-label="Navigasi kelas dan mapel" className="flex flex-wrap items-center gap-1.5 text-xs">
              <button
                type="button"
                onClick={() => {
                  setKelasFilter("all");
                  setMapelFilter("Semua");
                  setQuery("");
                }}
                className="text-muted hover:text-amber-300 font-semibold transition whitespace-nowrap"
              >
                Semua Kelas
              </button>
              {kelasFilter !== "all" && (
                <>
                  <ChevronRight className="w-3.5 h-3.5 text-muted shrink-0" />
                  <button
                    type="button"
                    onClick={() => {
                      setMapelFilter("Semua");
                      setQuery("");
                    }}
                    className={`font-semibold transition whitespace-nowrap ${
                      mapelFilter === "Semua" && !qLower
                        ? "text-white"
                        : "text-muted hover:text-amber-300"
                    }`}
                  >
                    Kelas {kelasFilter} SD
                  </button>
                </>
              )}
              {mapelFilter !== "Semua" && (
                <>
                  <ChevronRight className="w-3.5 h-3.5 text-muted shrink-0" />
                  <span className="text-amber-300 font-bold whitespace-nowrap">
                    {mapelFilter}
                  </span>
                </>
              )}
              {qLower && (
                <>
                  <ChevronRight className="w-3.5 h-3.5 text-muted shrink-0" />
                  <span className="text-white font-semibold">Cari: “{query.trim()}”</span>
                </>
              )}
            </nav>

            <button
              type="button"
              onClick={() => {
                if (qLower) {
                  setQuery("");
                } else if (mapelFilter !== "Semua") {
                  setMapelFilter("Semua");
                } else {
                  setKelasFilter("all");
                }
              }}
              className="h-8 px-3 rounded-full bg-panel-alt border border-line hover:border-amber-brand/60 text-[11px] font-semibold text-ink inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Kembali</span>
            </button>
          </div>
        )}
      </section>

      {/* === LEVEL 1: KOTAK-KOTAK KELAS 1–6 SD === */}
      {viewMode === "kelas_grid" && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
            <h2 className="font-lentera font-bold text-lg text-white">
              Pilih Kelas (SD)
            </h2>
            <p className="text-xs text-muted">
              Klik kotak kelas untuk melihat semua mapel, atau langsung pilih mapel di dalamnya
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((k) => {
              const theme = KELAS_THEMES[k];
              const fase = sdFaseOf(k);
              const labTotal = countLabsFor(k);
              const phetTotal = countPhetFor(k);
              const ipasReady = countLabsFor(k, "IPAS");
              return (
                <article
                  key={k}
                  className={`group bg-panel border rounded-3xl p-5 sm:p-6 flex flex-col justify-between gap-4 transition duration-200 hover:-translate-y-0.5 ${theme.borderCls} ${theme.hoverBorder}`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setKelasFilter(k);
                      setMapelFilter("Semua");
                    }}
                    className="text-left space-y-3 w-full"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div
                        className={`w-12 h-12 rounded-2xl grid place-items-center font-lentera font-extrabold text-xl tabular-nums shrink-0 transition-transform duration-200 group-hover:scale-105 ${theme.badgeBg}`}
                      >
                        {k}
                      </div>
                      <div className="text-right text-[11px] text-muted tabular-nums">
                        <div className={`font-semibold ${theme.accent}`}>Fase {fase}</div>
                        <div>
                          {labTotal} lab · {phetTotal} PhET
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <h3 className="font-lentera font-bold text-lg text-white group-hover:text-amber-200 transition-colors">
                        Kelas {k} SD
                      </h3>
                      <p className="text-xs text-muted leading-relaxed line-clamp-2">
                        {theme.desc}
                      </p>
                    </div>
                  </button>

                  {/* Mapel shortcut grid inside each Kelas card */}
                  <div className="pt-3 border-t border-line space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-muted">
                      <span>Mapel di Kelas {k}</span>
                      {(k === 5 || k === 6) && ipasReady > 0 && (
                        <span className="font-semibold text-amber-300 tabular-nums">
                          IPAS: {ipasReady} siap
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {allMapelCards.map((m) => {
                        const cnt = countLabsFor(k, m.id);
                        const isFeaturedIpas = (k === 5 || k === 6) && m.id === "IPAS";
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => {
                              setKelasFilter(k);
                              setMapelFilter(m.id);
                            }}
                            className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold border transition whitespace-nowrap tabular-nums ${
                              isFeaturedIpas
                                ? "bg-amber-brand/18 border-amber-brand/55 text-amber-200 hover:bg-amber-brand hover:text-obsidian"
                                : cnt > 0
                                  ? "bg-panel-alt border-line text-ink hover:border-amber-brand/60 hover:text-amber-200"
                                  : "bg-panel-alt/40 border-line/60 text-muted hover:border-line hover:text-ink"
                            }`}
                          >
                            {m.shortLabel}
                            {cnt > 0 ? ` (${cnt})` : ""}
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        onClick={() => {
                          setAddMapelOpen(true);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className="h-7 px-2.5 rounded-lg text-[11px] font-semibold border border-dashed border-amber-brand/45 text-amber-200 hover:bg-amber-brand/10 transition whitespace-nowrap"
                      >
                        + Mapel
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Highlighted shortcut row for finished IPAS Kelas 5-6 modules */}
          <div className="bg-panel border border-amber-brand/40 rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-xs font-bold text-amber-300">
                Koleksi Lab IPAS Sudah Siap (Kelas 5–6 SD)
              </div>
              <p className="text-xs text-muted">
                Tata Surya 3D · Siklus Air Interaktif · Rantai Makanan Interaktif · Ekosistem Air Interaktif
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setKelasFilter(5);
                  setMapelFilter("IPAS");
                }}
                className="h-9 px-4 rounded-full bg-amber-brand text-obsidian text-xs font-bold hover:brightness-105 transition whitespace-nowrap"
              >
                Buka IPAS Kelas 5
              </button>
              <button
                type="button"
                onClick={() => {
                  setKelasFilter(6);
                  setMapelFilter("IPAS");
                }}
                className="h-9 px-4 rounded-full bg-panel-alt border border-amber-brand/50 text-amber-200 text-xs font-bold hover:bg-amber-brand/15 transition whitespace-nowrap"
              >
                Buka IPAS Kelas 6
              </button>
            </div>
          </div>
        </section>
      )}

      {/* === LEVEL 2: KOTAK-KOTAK MAPEL SD DI DALAM KELAS === */}
      {viewMode === "mapel_grid" && kelasFilter !== "all" && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
            <h2 className="font-lentera font-bold text-lg text-white">
              Mata Pelajaran Kelas {kelasFilter} SD
            </h2>
            <p className="text-xs text-muted">
              Fase {sdFaseOf(kelasFilter)} · Klik salah satu kotak mata pelajaran
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {allMapelCards.map((m) => {
              const labCount = countLabsFor(kelasFilter, m.id);
              const phetCount = countPhetFor(kelasFilter, m.id);
              const totalCount = labCount + phetCount;
              const isHighlighted =
                (kelasFilter === 5 || kelasFilter === 6) && m.id === "IPAS";
              return (
                <div key={m.id} className="relative group">
                  <button
                    type="button"
                    onClick={() => setMapelFilter(m.id)}
                    className={`w-full text-left bg-panel border rounded-3xl p-5 flex flex-col justify-between min-h-[186px] transition duration-200 hover:-translate-y-0.5 ${
                      isHighlighted
                        ? "border-amber-brand/60"
                        : labCount > 0
                          ? "border-line"
                          : "border-line/70"
                    } ${m.borderHoverCls}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div
                        className={`w-12 h-12 rounded-2xl grid place-items-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${m.iconBoxCls}`}
                      >
                        {m.icon}
                      </div>
                      <span className={`text-[11px] font-semibold tabular-nums ${totalCount > 0 ? m.accentTextCls : "text-muted"}`}>
                        {labCount > 0
                          ? `${labCount} Lab`
                          : phetCount > 0
                            ? `${phetCount} PhET`
                            : m.isCustom
                              ? "Mapel Baru"
                              : "Belum diisi"}
                      </span>
                    </div>

                    <div className="mt-4 space-y-1">
                      <h3 className="font-lentera font-bold text-base text-white leading-snug group-hover:text-amber-200 transition-colors">
                        {m.label}
                      </h3>
                      <p className="text-[11px] text-muted leading-relaxed line-clamp-2">
                        {m.subtitle}
                      </p>
                      <p className="text-[11px] text-muted/90 tabular-nums pt-1">
                        {labCount > 0 || phetCount > 0
                          ? `${labCount} lab interaktif · ${phetCount} simulasi PhET`
                          : "Siap ditambahkan model 3D / slide"}
                      </p>
                    </div>
                  </button>
                  {m.isCustom && customMapels.some((c) => c.toLowerCase() === m.id.toLowerCase()) && (
                    <button
                      type="button"
                      title={`Hapus mapel tambahan "${m.label}"`}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemoveCustomMapel(m.label);
                      }}
                      className="absolute top-3 right-3 h-7 w-7 rounded-full bg-panel-alt border border-line hover:border-rose-400/70 text-muted hover:text-rose-300 grid place-items-center opacity-0 group-hover:opacity-100 focus:opacity-100 transition"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}

            <button
              type="button"
              onClick={() => {
                setAddMapelOpen(true);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="text-left bg-panel/60 border border-dashed border-amber-brand/45 hover:border-amber-brand hover:bg-amber-brand/5 rounded-3xl p-5 flex flex-col items-center justify-center gap-2.5 min-h-[186px] transition text-center"
            >
              <div className="w-12 h-12 rounded-2xl bg-amber-brand/15 border border-amber-brand/35 text-amber-300 grid place-items-center">
                <Plus className="w-6 h-6" />
              </div>
              <div className="space-y-0.5">
                <div className="font-lentera font-bold text-sm text-amber-200">
                  Tambah Mapel Baru
                </div>
                <p className="text-[11px] text-muted max-w-[180px]">
                  Input manual Bahasa Jawa, TIK, BTQ, Prakarya, dan lainnya
                </p>
              </div>
            </button>
          </div>
        </section>
      )}

      {/* === LEVEL 3: DAFTAR LAB + MODEL .GLB + PANGGUNG INTERAKTIF + LINK GURU === */}
      {viewMode === "lab_detail" && (
        <>
          <section className="space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <div className="space-y-0.5">
                <h2 className="font-lentera font-bold text-base sm:text-lg text-white tabular-nums">
                  Lab Interaktif &amp; 3D ({filteredLabs.length + filteredCustomModels.length})
                </h2>
                <p className="text-xs text-muted">
                  Pilih materi untuk langsung membukanya di panggung 3D di bawah
                </p>
              </div>
              {(filteredLabs.length + filteredCustomModels.length > 3) && (
                <button
                  type="button"
                  onClick={() => setListCollapsed((v) => !v)}
                  className="h-9 px-3.5 rounded-full bg-panel border border-line hover:border-sky-brand/60 text-xs font-semibold text-ink transition whitespace-nowrap shrink-0"
                >
                  {listCollapsed ? "Tampilkan Daftar Model" : "Sembunyikan Daftar"}
                </button>
              )}
            </div>

            {availableTopics.length >= 2 && (
              <div className="flex flex-wrap items-center gap-2 px-1">
                <button
                  type="button"
                  onClick={() => setTopicFilter("Semua")}
                  className={`h-8 px-3.5 rounded-full text-xs font-semibold transition border whitespace-nowrap shrink-0 tabular-nums ${
                    topicFilter === "Semua"
                      ? "bg-sky-brand/20 border-sky-brand text-sky-200"
                      : "bg-panel border-line text-muted hover:text-white hover:border-sky-brand/40"
                  }`}
                >
                  Semua Topik ({Array.from(topicCounts.values()).reduce((a, b) => a + b, 0)})
                </button>
                {availableTopics.map((topic) => (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => setTopicFilter(topic)}
                    className={`h-8 px-3.5 rounded-full text-xs font-semibold transition border whitespace-nowrap shrink-0 tabular-nums ${
                      topicFilter === topic
                        ? "bg-sky-brand/20 border-sky-brand text-sky-200"
                        : "bg-panel border-line text-muted hover:text-white hover:border-sky-brand/40"
                    }`}
                  >
                    {topic} ({topicCounts.get(topic) || 0})
                  </button>
                ))}
              </div>
            )}

            {listCollapsed ? null : filteredLabs.length === 0 && filteredCustomModels.length === 0 ? (
              <div className="bg-panel border border-dashed border-line rounded-3xl p-6 text-center space-y-2.5">
                <p className="text-sm font-bold text-white">
                  Belum ada lab bawaan khusus untuk pilihan ini
                  {kelasFilter !== "all" ? ` (Kelas ${kelasFilter} SD` : ""}
                  {mapelFilter !== "Semua" ? ` · ${mapelFilter}` : ""}
                  {kelasFilter !== "all" ? ")" : ""}
                </p>
                <p className="text-xs text-muted max-w-lg mx-auto">
                  Klik <strong>Upload 3D (.glb)</strong> di kanan atas untuk menambahkan model 3D langsung ke kelas ini, atau gunakan <strong>Buat Materi Interaktif</strong> di menu samping.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setKelasFilter("all");
                    setMapelFilter("Semua");
                    setTopicFilter("Semua");
                    setQuery("");
                  }}
                  className="h-8 px-4 rounded-full bg-panel-alt border border-line hover:border-amber-brand/60 text-xs font-semibold text-amber-200 transition whitespace-nowrap"
                >
                  Reset Filter
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 items-stretch">
                {filteredLabs.map((lab) => {
                  const active = !activeCustomModel && activeMeta?.id === lab.id;
                  return (
                    <button
                      key={lab.id}
                      type="button"
                      onClick={() => {
                        setSelectedCustomId(null);
                        onSelectLab(lab.id);
                      }}
                      className={`rounded-3xl p-4 sm:p-5 border text-left transition duration-200 hover:-translate-y-0.5 flex flex-col gap-1.5 ${
                        active
                          ? "bg-amber-brand/15 border-amber-brand"
                          : "bg-panel border-line hover:border-amber-brand/50"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className={active ? "font-bold text-amber-brand" : "font-semibold text-amber-300"}>
                          {lab.badge}
                        </span>
                        <span className="text-muted tabular-nums">
                          {lab.mapel} · {lab.kelasRange}
                        </span>
                      </div>
                      <div className="font-lentera font-bold text-sm sm:text-base text-white">
                        {lab.label}
                      </div>
                      <div className="text-[11px] text-muted line-clamp-2 leading-relaxed">
                        {lab.description}
                      </div>
                    </button>
                  );
                })}

                {filteredCustomModels.map((cm) => {
                  const active = activeCustomModel?.id === cm.id;
                  return (
                    <button
                      key={cm.id}
                      type="button"
                      onClick={() => {
                        setSelectedCustomId(cm.id);
                        setEditingModel(null);
                        setConfirmDeleteModelId(null);
                        setListCollapsed(true);
                        requestAnimationFrame(() =>
                          stageContainerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
                        );
                      }}
                      className={`h-full rounded-3xl p-4 sm:p-5 border text-left transition duration-200 hover:-translate-y-0.5 flex flex-col justify-between gap-2 ${
                        active
                          ? "bg-sky-brand/15 border-sky-brand"
                          : "bg-panel border-sky-brand/30 hover:border-sky-brand/70"
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className={`whitespace-nowrap shrink-0 tabular-nums ${active ? "font-bold text-sky-brand" : "font-semibold text-sky-300"}`}>
                            3D GLB{cm.sizeBytes ? ` · ${formatBytes(cm.sizeBytes)}` : ""}
                          </span>
                          <span className="text-muted tabular-nums truncate max-w-[58%]">
                            {cm.topic || cm.mapel}
                          </span>
                        </div>
                        <div className="font-lentera font-bold text-sm sm:text-base text-white leading-snug">
                          {cm.title}
                        </div>
                        <div className="text-xs text-muted line-clamp-2 leading-relaxed">
                          {cm.description}
                        </div>
                      </div>
                      <div className="pt-2 border-t border-line/60 flex items-center justify-between text-[11px] text-muted tabular-nums">
                        <span className="truncate">{cm.mapel}</span>
                        <span className="shrink-0 font-semibold text-sky-200/90">
                          Kelas {cm.kelasList.join(", ")}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Live Stage: Custom GLB Model */}
          <div ref={stageContainerRef} className="scroll-mt-4" />
          {activeCustomModel && (
            <>
              <div className="bg-panel border border-sky-brand/40 rounded-3xl p-3 sm:p-5 space-y-4 overflow-hidden">
                {getAuthToken && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-line text-xs">
                    <span className="text-muted truncate">
                      File: <span className="text-sky-200 font-mono">{activeCustomModel.fileName}</span>
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setEditingModel(
                            editingModel?.id === activeCustomModel.id
                              ? null
                              : { ...activeCustomModel }
                          )
                        }
                        className="h-8 px-3 rounded-full bg-panel-alt border border-line hover:border-sky-brand/60 text-ink font-semibold inline-flex items-center gap-1 transition whitespace-nowrap shrink-0"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Pindah Kelas &amp; Edit Info</span>
                      </button>
                      {confirmDeleteModelId === activeCustomModel.id ? (
                        <button
                          type="button"
                          onClick={() => void handleDeleteCustomModel(activeCustomModel.id)}
                          className="h-8 px-3 rounded-full bg-rose-500 text-white font-bold transition whitespace-nowrap shrink-0"
                        >
                          Yakin Hapus?
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteModelId(activeCustomModel.id)}
                          className="h-8 px-3 rounded-full bg-panel-alt border border-line hover:border-rose-400/60 text-muted hover:text-rose-300 font-semibold inline-flex items-center gap-1 transition whitespace-nowrap shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {editingModel && editingModel.id === activeCustomModel.id && (
                  <form
                    onSubmit={handleSaveModelEdit}
                    className="rounded-2xl bg-panel-alt border border-line p-4 space-y-3"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <input
                        type="text"
                        value={editingModel.title}
                        onChange={(e) =>
                          setEditingModel({ ...editingModel, title: e.target.value })
                        }
                        placeholder="Judul model 3D"
                        className="h-9 px-3 rounded-xl bg-panel border border-line text-xs text-ink focus:outline-none focus:border-amber-brand"
                      />
                      <select
                        aria-label="Mata pelajaran model"
                        value={editingModel.mapel}
                        onChange={(e) =>
                          setEditingModel({ ...editingModel, mapel: e.target.value })
                        }
                        className="h-9 px-3 rounded-xl bg-panel border border-line text-xs text-ink focus:outline-none focus:border-amber-brand"
                      >
                        {allMapelNames.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={editingModel.topic || ""}
                        onChange={(e) =>
                          setEditingModel({ ...editingModel, topic: e.target.value })
                        }
                        placeholder="Topik (cth: Tubuh Manusia)"
                        className="h-9 px-3 rounded-xl bg-panel border border-line text-xs text-ink focus:outline-none focus:border-amber-brand"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="text-muted mr-1">Kelas:</span>
                      {[1, 2, 3, 4, 5, 6].map((k) => {
                        const checked = editingModel.kelasList.includes(k);
                        return (
                          <button
                            key={k}
                            type="button"
                            onClick={() => {
                              const next = checked
                                ? editingModel.kelasList.length > 1
                                  ? editingModel.kelasList.filter((x) => x !== k)
                                  : editingModel.kelasList
                                : [...editingModel.kelasList, k].sort((a, b) => a - b);
                              setEditingModel({ ...editingModel, kelasList: next });
                            }}
                            className={`h-7 w-7 rounded-lg font-bold border transition ${
                              checked
                                ? "bg-amber-brand text-obsidian border-amber-brand"
                                : "bg-panel border-line text-ink hover:border-amber-brand/50"
                            }`}
                          >
                            {k}
                          </button>
                        );
                      })}
                    </div>
                    <textarea
                      rows={2}
                      value={editingModel.description}
                      onChange={(e) =>
                        setEditingModel({ ...editingModel, description: e.target.value })
                      }
                      placeholder="Penjelasan singkat ramah siswa SD..."
                      className="w-full px-3 py-2 rounded-xl bg-panel border border-line text-xs text-ink focus:outline-none focus:border-amber-brand resize-none"
                    />
                    <input
                      type="text"
                      value={editingModel.funFact || ""}
                      onChange={(e) =>
                        setEditingModel({ ...editingModel, funFact: e.target.value })
                      }
                      placeholder="Fakta unik (Tahukah Kamu?)"
                      className="w-full h-9 px-3 rounded-xl bg-panel border border-line text-xs text-ink focus:outline-none focus:border-amber-brand"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] text-muted">
                        Untuk menambah nomor 1, 2, 3 &amp; penjelasan bagian, gunakan tombol <strong className="text-sky-300">Edit Penomoran &amp; Pindah Kelas</strong> di bawah model 3D.
                      </span>
                      <div className="flex items-center gap-2 ml-auto">
                        <button
                          type="button"
                          onClick={() => setEditingModel(null)}
                          className="h-8 px-3 rounded-full bg-panel border border-line text-xs text-ink"
                        >
                          Batal
                        </button>
                        <button
                          type="submit"
                          disabled={editSaving}
                          className="h-8 px-4 rounded-full bg-emerald-500 text-obsidian font-bold text-xs disabled:opacity-50"
                        >
                          {editSaving ? "Menyimpan..." : "Simpan Info"}
                        </button>
                      </div>
                    </div>
                  </form>
                )}

                <GlbModelViewer
                  model={activeCustomModel}
                  userRole={userRole}
                  getAuthToken={getAuthToken}
                  onModelUpdated={(updated) =>
                    setCustomModels((prev) =>
                      prev.map((m) => (m.id === updated.id ? updated : m))
                    )
                  }
                  onNotify={onNotify}
                />
              </div>

              <LabResourcesPanel
                labId={`custom_${activeCustomModel.id}`}
                labLabel={activeCustomModel.title}
              />
            </>
          )}

          {/* Live Stage: Built-in Interactive Lab */}
          {!activeCustomModel && activeMeta && (
            <>
              <div className="bg-panel border border-line rounded-3xl p-3 sm:p-5 overflow-hidden">
                {activeMeta.id === "tata_surya" && <TataSurya3DLab />}
                {activeMeta.id === "bangun_ruang" && <BangunRuang3DLab />}
                {activeMeta.id === "siklus_air" && (
                  <div className="bg-white rounded-2xl p-4 sm:p-6">
                    <SiklusAirLab />
                  </div>
                )}
                {activeMeta.id === "pecahan_visual" && (
                  <div className="bg-white rounded-2xl p-4 sm:p-6">
                    <PecahanVisualLab />
                  </div>
                )}
                {activeMeta.id === "rantai_makanan" && (
                  <div className="bg-white rounded-2xl p-4 sm:p-6">
                    <RantaiMakananLab />
                  </div>
                )}
                {activeMeta.id === "ekosistem_air" && (
                  <div className="bg-white rounded-2xl p-4 sm:p-6">
                    <EkosistemAirLab />
                  </div>
                )}
                {activeMeta.id === "pancasila_interaktif" && (
                  <div className="bg-white rounded-2xl p-4 sm:p-6">
                    <PancasilaLab />
                  </div>
                )}
                {activeMeta.id === "kalimat_spok" && (
                  <div className="bg-white rounded-2xl p-4 sm:p-6">
                    <KalimatSpokLab />
                  </div>
                )}
                {activeMeta.id === "gerak_dasar" && <GerakDasarPjokLab />}
                {activeMeta.id === "pjok_pencak_silat" && <PencakSilat3DLab />}
                {activeMeta.id === "pjok_voli_3d" && (
                  <Pjok2Host mode="lapangan" initialSport="bola_voli" standaloneSportOnly getAuthToken={getAuthToken} onNotify={onNotify} />
                )}
                {activeMeta.id === "pjok_sepak_bola_3d" && (
                  <Pjok2Host mode="lapangan" initialSport="sepak_bola" standaloneSportOnly getAuthToken={getAuthToken} onNotify={onNotify} />
                )}
                {activeMeta.id === "pjok_basket_3d" && (
                  <Pjok2Host mode="lapangan" initialSport="bola_basket" standaloneSportOnly getAuthToken={getAuthToken} onNotify={onNotify} />
                )}
                {activeMeta.id === "pjok_badminton_3d" && (
                  <Pjok2Host mode="lapangan" initialSport="bulu_tangkis" standaloneSportOnly getAuthToken={getAuthToken} onNotify={onNotify} />
                )}
                {activeMeta.id === "pjok_atletik_3d" && (
                  <Pjok2Host mode="lapangan" initialSport="atletik" standaloneSportOnly getAuthToken={getAuthToken} onNotify={onNotify} />
                )}
                {activeMeta.id === "pjok_senam_3d" && (
                  <Pjok2Host mode="lapangan" initialSport="senam_lantai" standaloneSportOnly getAuthToken={getAuthToken} onNotify={onNotify} />
                )}
                {activeMeta.id === "pjok_permainan" && (
                  <div className="bg-white rounded-2xl p-4 sm:p-6">
                    <PermainanOlahragaPjokLab />
                  </div>
                )}
                {activeMeta.id === "pjok_kebugaran" && (
                  <div className="bg-white rounded-2xl p-4 sm:p-6">
                    <KebugaranKesehatanPjokLab />
                  </div>
                )}
                {activeMeta.id === "urutan_wudu" && (
                  <div className="bg-white rounded-2xl p-4 sm:p-6">
                    <UrutanWuduLab />
                  </div>
                )}
              </div>

              <LabResourcesPanel labId={activeMeta.id} labLabel={activeMeta.label} />
            </>
          )}
        </>
      )}

      {/* Filtered Verified PhET Simulations (always shown when browsing) */}
      <section className="space-y-3 pt-1">
        <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
          <h2 className="font-lentera font-bold text-base text-white inline-flex items-center gap-2">
            <Globe className="w-4 h-4 text-emerald-300" />
            <span className="tabular-nums">
              Simulasi PhET Resmi Bahasa Indonesia ({filteredPhet.length})
            </span>
          </h2>
          <p className="text-xs text-muted">
            Otomatis ikut tersaring sesuai Kelas &amp; Mapel di atas
          </p>
        </div>

        {filteredPhet.length === 0 ? (
          <div className="bg-panel border border-dashed border-line rounded-2xl p-4 text-center text-xs text-muted">
            Tidak ada simulasi PhET tambahan untuk filter ini.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {filteredPhet.map((sim) => (
              <article
                key={sim.id}
                className="bg-panel border border-line hover:border-emerald-400/50 rounded-2xl p-4 flex flex-col justify-between gap-3 transition"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[10px]">
                    <span className="font-bold text-emerald-300">PhET</span>
                    <span className="text-muted tabular-nums">
                      {sim.mapel} · {sim.kelasRange}
                    </span>
                  </div>
                  <h3 className="font-lentera font-bold text-sm text-white leading-snug">
                    {sim.title}
                  </h3>
                  <p className="text-[11px] text-muted leading-relaxed line-clamp-2">
                    {sim.description}
                  </p>
                </div>
                <a
                  href={sim.embedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-8 px-3 rounded-full bg-emerald-500/15 border border-emerald-400/40 hover:bg-emerald-500 hover:text-obsidian text-[11px] font-semibold text-emerald-300 inline-flex items-center justify-center gap-1.5 transition"
                >
                  <span>Buka Simulasi</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
