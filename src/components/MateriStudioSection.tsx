import React, { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Box,
  CheckCircle2,
  Edit3,
  Film,
  GraduationCap,
  Info,
  Loader2,
  Play,
  Plus,
  Presentation,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  AI_MODEL_OPTIONS,
  sdFaseOf,
} from "../constants";
import {
  MateriLabId,
  MateriPackage,
  MateriParams,
} from "../types";
import {
  addCustomMapel,
  getAllMapelNames,
  loadCustomMapels,
  subscribeCustomMapels,
  SUGGESTED_CUSTOM_MAPELS,
} from "../utils/customMapel";
import {
  CURATED_LABS,
  detectRecommendedLab,
  getCuratedLabMeta,
  isPhysicalMotionTopic,
} from "../utils/materi";
import {
  getTeacherAvatarMeta,
  isPjokMapelText,
  TEACHER_AVATAR_LIST,
} from "../utils/teacherAvatars";
import { TeacherAvatar } from "./TeacherAvatar";

interface MateriStudioSectionProps {
  params: MateriParams;
  mapelSelect: string;
  mapelLain: string;
  onChangeMapelSelect: (val: string) => void;
  onChangeMapelLain: (val: string) => void;
  onChangeParams: (patch: Partial<MateriParams>) => void;
  isGenerating: boolean;
  onGenerate: () => void;
  archive: MateriPackage[];
  currentPkgId?: number | null;
  onOpenLabGallery: (labId?: Exclude<MateriLabId, "none">) => void;
  onPresentStandaloneLab: (labId: Exclude<MateriLabId, "none">) => void;
  onEditPackage: (pkg: MateriPackage) => void;
  onPresentPackage: (pkg: MateriPackage) => void;
  onDeletePackage: (id: number) => void;
}

const SLIDE_COUNTS = [4, 5, 6, 8, 10, 12];

export const MateriStudioSection: React.FC<MateriStudioSectionProps> = ({
  params,
  mapelSelect,
  mapelLain,
  onChangeMapelSelect,
  onChangeMapelLain,
  onChangeParams,
  isGenerating,
  onGenerate,
  archive,
  currentPkgId,
  onOpenLabGallery,
  onPresentStandaloneLab,
  onEditPackage,
  onPresentPackage,
  onDeletePackage,
}) => {
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [showAllLabs, setShowAllLabs] = useState(false);
  const [archiveKelas, setArchiveKelas] = useState<number | "all">("all");
  const [archiveMapel, setArchiveMapel] = useState<string>("all");
  const [archiveQuery, setArchiveQuery] = useState("");
  const [customMapels, setCustomMapels] = useState<string[]>(() => loadCustomMapels());
  const [addMapelOpen, setAddMapelOpen] = useState(false);
  const [newMapelName, setNewMapelName] = useState("");
  const [addMapelError, setAddMapelError] = useState("");

  useEffect(() => {
    return subscribeCustomMapels(() => {
      setCustomMapels(loadCustomMapels());
    });
  }, []);

  const allMapelOptions = useMemo(
    () =>
      getAllMapelNames([
        ...customMapels,
        ...archive.map((p) => p.params.mapel),
        ...(mapelSelect !== "Muatan Lokal / Lainnya" ? [mapelSelect] : []),
      ]),
    [customMapels, archive, mapelSelect]
  );

  const handleAddMapel = (rawInput?: string) => {
    const res = addCustomMapel(rawInput ?? newMapelName);
    if (!res.ok || !res.name) {
      setAddMapelError(res.error || "Nama mata pelajaran tidak valid.");
      return;
    }
    setAddMapelError("");
    setCustomMapels(res.list);
    setNewMapelName("");
    setAddMapelOpen(false);
    onChangeMapelSelect(res.name);
    onChangeParams({ mapel: res.name });
  };

  const effectiveMapel =
    mapelSelect === "Muatan Lokal / Lainnya"
      ? mapelLain.trim() || "Muatan Lokal"
      : mapelSelect;

  const isMapelMatch = (labMapel: string) =>
    effectiveMapel.toLowerCase().includes(labMapel.toLowerCase()) ||
    labMapel.toLowerCase().includes(effectiveMapel.toLowerCase());

  const isPjokSelected = /pjok|jasmani|olahraga/i.test(effectiveMapel);
  const scopedLabs = useMemo(
    () =>
      CURATED_LABS.filter((lab) =>
        isPjokSelected
          ? lab.mapel.toLowerCase() === "pjok"
          : lab.mapel.toLowerCase() !== "pjok"
      ),
    [isPjokSelected]
  );

  const matchingLabs = useMemo(
    () =>
      scopedLabs.filter(
        (lab) => lab.kelasList.includes(params.kelas) && isMapelMatch(lab.mapel)
      ),
    [scopedLabs, params.kelas, effectiveMapel]
  );

  const displayedLabs = useMemo(() => {
    if (!showAllLabs && matchingLabs.length > 0) return matchingLabs;
    return [...scopedLabs].sort((a, b) => {
      const aScore =
        (a.kelasList.includes(params.kelas) ? 2 : 0) + (isMapelMatch(a.mapel) ? 2 : 0);
      const bScore =
        (b.kelasList.includes(params.kelas) ? 2 : 0) + (isMapelMatch(b.mapel) ? 2 : 0);
      return bScore - aScore || (a.kelasList[0] || 0) - (b.kelasList[0] || 0);
    });
  }, [showAllLabs, matchingLabs, scopedLabs, params.kelas, effectiveMapel]);

  const recommendedLabId = useMemo(
    () => detectRecommendedLab(effectiveMapel, params.topik),
    [effectiveMapel, params.topik]
  );
  const recommendedLabMeta = getCuratedLabMeta(recommendedLabId);
  const isMotionTopic = useMemo(
    () => isPhysicalMotionTopic(effectiveMapel, params.topik),
    [effectiveMapel, params.topik]
  );

  const modelGroups = useMemo(() => {
    const groups: Record<string, typeof AI_MODEL_OPTIONS> = {};
    for (const opt of AI_MODEL_OPTIONS) {
      if (!groups[opt.group]) groups[opt.group] = [];
      groups[opt.group].push(opt);
    }
    return Object.entries(groups);
  }, []);

  const archiveMapelOptions = useMemo(() => {
    const set = new Set<string>();
    for (const pkg of archive) {
      if (pkg.params.mapel) set.add(pkg.params.mapel);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, "id"));
  }, [archive]);

  const archiveKelasCounts = useMemo(() => {
    const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
    for (const pkg of archive) {
      const k = Number(pkg.params.kelas) || 0;
      if (counts[k] !== undefined) counts[k] += 1;
    }
    return counts;
  }, [archive]);

  const filteredArchive = useMemo(() => {
    const q = archiveQuery.trim().toLowerCase();
    return archive.filter((pkg) => {
      if (archiveKelas !== "all" && Number(pkg.params.kelas) !== archiveKelas) return false;
      if (archiveMapel !== "all" && pkg.params.mapel !== archiveMapel) return false;
      if (q) {
        const hay = `${pkg.title} ${pkg.params.topik} ${pkg.params.mapel} kelas ${pkg.params.kelas}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [archive, archiveKelas, archiveMapel, archiveQuery]);

  const groupedArchive = useMemo(() => {
    const kelasMap = new Map<number, Map<string, MateriPackage[]>>();
    for (const pkg of filteredArchive) {
      const k = Number(pkg.params.kelas) || 1;
      const m = pkg.params.mapel?.trim() || "Umum";
      if (!kelasMap.has(k)) kelasMap.set(k, new Map());
      const mapelMap = kelasMap.get(k)!;
      if (!mapelMap.has(m)) mapelMap.set(m, []);
      mapelMap.get(m)!.push(pkg);
    }
    return Array.from(kelasMap.entries())
      .sort(([a], [b]) => a - b)
      .map(([kelas, mapelMap]) => {
        const mapelGroups = Array.from(mapelMap.entries())
          .sort(([a], [b]) => a.localeCompare(b, "id"))
          .map(([mapel, items]) => ({ mapel, items }));
        const totalItems = mapelGroups.reduce((sum, g) => sum + g.items.length, 0);
        return { kelas, fase: sdFaseOf(kelas), mapelGroups, totalItems };
      });
  }, [filteredArchive]);

  const hasArchiveFilter =
    archiveKelas !== "all" || archiveMapel !== "all" || archiveQuery.trim() !== "";

  const canGenerate = params.topik.trim().length >= 3 && !isGenerating;

  return (
    <div className="space-y-6 animate-rise max-w-[1120px] mx-auto">
      {/* Art-Led Editorial Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-amber-400/25 bg-gradient-to-br from-[#23190a] via-[#101828] to-[#07101f]">
        <img
          src="/src/assets/images/tile_materi_3d_1798425236679.jpg"
          alt="Model tata surya dan ruang presentasi interaktif"
          className="absolute inset-0 w-full h-full object-cover object-right opacity-55 pointer-events-none select-none"
          onError={(e) => {
            e.currentTarget.style.display = "none";
          }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#07101f] via-[#0c1626]/92 to-[#07101f]/30 pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#07101f]/80 via-transparent to-transparent pointer-events-none"
        />

        <div className="relative z-10 p-6 sm:p-8 lg:p-9 flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div className="space-y-2.5 max-w-2xl">
            <div className="text-xs font-bold tracking-[0.16em] uppercase text-amber-300 inline-flex items-center gap-2">
              <Presentation className="w-3.5 h-3.5" />
              <span>Materi Ajar Interaktif · Kelas 1–6 SD</span>
            </div>
            <h1 className="font-lentera font-extrabold text-2xl sm:text-4xl text-white tracking-tight leading-[1.12]">
              Slide Mengajar, Avatar Guru &amp; <span className="text-amber-300">Lab 3D</span>
            </h1>
            <p className="text-sm text-slate-200/90 leading-relaxed max-w-xl">
              Susun presentasi ramah anak SD lengkap dengan narasi suara Bu/Pak Guru, kuis mini,
              lampiran foto/video YouTube, serta 44 model 3D yang siap ditampilkan di proyektor.
            </p>
            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 pt-1 text-xs text-slate-300">
              <span>Slide Bercerita</span>
              <span className="text-white/25" aria-hidden="true">·</span>
              <span>Avatar Bersuara</span>
              <span className="text-white/25" aria-hidden="true">·</span>
              <span className="text-amber-200 font-semibold tabular-nums">44 Model Lab 3D</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onOpenLabGallery()}
            className="h-11 px-5 rounded-full bg-amber-brand text-obsidian hover:brightness-105 text-xs font-extrabold inline-flex items-center gap-2 transition whitespace-nowrap shrink-0 self-start md:self-auto shadow-[0_8px_22px_rgba(245,158,11,0.28)]"
          >
            <Box className="w-4 h-4" />
            <span>Buka Galeri Lab 3D (44 Model)</span>
          </button>
        </div>
      </section>

      {/* Form Generator */}
      <section className="bg-panel border border-line/90 rounded-3xl p-5 sm:p-7 space-y-6 shadow-[0_12px_32px_rgba(0,0,0,0.18)]">
        <div className="flex items-center gap-3 pb-3 border-b border-line/70">
          <span className="w-7 h-7 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-300 text-xs font-extrabold grid place-items-center tabular-nums">
            01
          </span>
          <div>
            <h2 className="font-lentera font-bold text-base sm:text-lg text-white leading-tight">
              Atur Kelas, Mapel &amp; Jumlah Slide
            </h2>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* Kelas */}
          <div className="md:col-span-4 space-y-2">
            <label className="text-xs font-semibold text-ink block">
              Kelas &amp; Fase (SD)
            </label>
            <div className="grid grid-cols-6 gap-1.5">
              {[1, 2, 3, 4, 5, 6].map((k) => {
                const active = params.kelas === k;
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => onChangeParams({ kelas: k, fase: sdFaseOf(k) })}
                    className={`h-10 rounded-xl text-xs font-bold border transition ${
                      active
                        ? "bg-amber-brand text-obsidian border-amber-brand"
                        : "bg-panel-alt border-line text-ink hover:border-amber-brand/50"
                    }`}
                  >
                    {k}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-muted">
              Fase {params.fase} · Bahasa slide otomatis menyesuaikan usia Kelas {params.kelas} SD.
            </p>
          </div>

          {/* Mapel */}
          <div className="md:col-span-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="materi-mapel" className="text-xs font-semibold text-ink block">
                Mata Pelajaran
              </label>
              <button
                type="button"
                onClick={() => {
                  setAddMapelOpen((v) => !v);
                  setAddMapelError("");
                }}
                className="text-[11px] font-bold text-amber-300 hover:text-amber-200 inline-flex items-center gap-1 transition whitespace-nowrap"
              >
                {addMapelOpen ? <X className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                <span>{addMapelOpen ? "Tutup" : "Tambah Mapel"}</span>
              </button>
            </div>
            <select
              id="materi-mapel"
              value={mapelSelect}
              onChange={(e) => {
                const val = e.target.value;
                onChangeMapelSelect(val);
                if (val !== "Muatan Lokal / Lainnya") {
                  onChangeParams(
                    isPjokMapelText(val)
                      ? { mapel: val, avatarStyle: "guru_pjok" }
                      : { mapel: val }
                  );
                }
              }}
              className="w-full h-10 px-3 rounded-xl bg-panel-alt border border-line text-sm text-ink focus:outline-none focus:border-amber-brand"
            >
              {allMapelOptions.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
              <option value="Muatan Lokal / Lainnya">Muatan Lokal / Lainnya</option>
            </select>
            {addMapelOpen && (
              <div className="rounded-xl bg-panel-alt border border-amber-brand/40 p-2.5 space-y-2">
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={newMapelName}
                    onChange={(e) => {
                      setNewMapelName(e.target.value);
                      if (addMapelError) setAddMapelError("");
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddMapel();
                      }
                    }}
                    placeholder="Nama mapel baru..."
                    maxLength={60}
                    autoFocus
                    className="flex-1 min-w-0 h-8 px-2.5 rounded-lg bg-panel border border-line text-xs text-ink placeholder:text-muted focus:outline-none focus:border-amber-brand"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddMapel()}
                    className="h-8 px-3 rounded-lg bg-amber-brand text-obsidian text-[11px] font-extrabold whitespace-nowrap shrink-0 hover:brightness-105 transition"
                  >
                    Simpan
                  </button>
                </div>
                {addMapelError && (
                  <p className="text-[11px] text-rose-300 font-medium">{addMapelError}</p>
                )}
                <div className="flex flex-wrap gap-1">
                  {SUGGESTED_CUSTOM_MAPELS.filter(
                    (s) => !allMapelOptions.some((n) => n.toLowerCase() === s.toLowerCase())
                  )
                    .slice(0, 5)
                    .map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => handleAddMapel(s)}
                        className="h-6 px-2 rounded-md bg-panel border border-line hover:border-amber-brand/60 text-[10px] text-ink hover:text-amber-200 transition whitespace-nowrap"
                      >
                        + {s}
                      </button>
                    ))}
                </div>
              </div>
            )}
            {mapelSelect === "Muatan Lokal / Lainnya" && (
              <input
                type="text"
                value={mapelLain}
                onChange={(e) => {
                  onChangeMapelLain(e.target.value);
                  onChangeParams({ mapel: e.target.value.trim() || "Muatan Lokal" });
                }}
                placeholder="Tulis nama mapel..."
                className="w-full h-9 px-3 rounded-xl bg-panel-alt border border-line text-xs text-ink placeholder:text-muted focus:outline-none focus:border-amber-brand"
              />
            )}
          </div>

          {/* Jumlah Slide */}
          <div className="md:col-span-4 space-y-2">
            <label className="text-xs font-semibold text-ink block">
              Jumlah Slide Presentasi
            </label>
            <div className="grid grid-cols-6 gap-1.5">
              {SLIDE_COUNTS.map((cnt) => {
                const active = params.slideCount === cnt;
                return (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => onChangeParams({ slideCount: cnt })}
                    className={`h-10 rounded-xl text-xs font-bold border transition ${
                      active
                        ? "bg-sky-brand text-obsidian border-sky-brand"
                        : "bg-panel-alt border-line text-ink hover:border-sky-brand/50"
                    }`}
                  >
                    {cnt}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-muted">
              Alur otomatis: Sampul → Tujuan → Inti → Contoh → Visual → Rangkuman → Kuis.
            </p>
          </div>
        </div>

        {/* Mode Konten: Sederhana vs Lengkap */}
        <div className="space-y-3 pt-4 border-t border-line/70">
          <div className="flex items-center gap-3">
            <span className="w-7 h-7 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-300 text-xs font-extrabold grid place-items-center tabular-nums">
              02
            </span>
            <span className="font-lentera font-bold text-base text-white">
              Pilih Mode Isi &amp; Topik Pelajaran
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(
              [
                {
                  id: "sederhana",
                  title: "Sederhana",
                  badge: "Ringkas & Cepat",
                  desc: "2–3 poin padat per slide, kalimat pendek ramah anak SD, cocok untuk pengenalan cepat atau kelas awal.",
                  suggestedSlides: 5,
                },
                {
                  id: "lengkap",
                  title: "Lengkap",
                  badge: "Mendalam & Detail",
                  desc: "4–5 poin substantif per slide, studi kasus nyata, tebak-tebakan kelas, diagram alur & tips penting.",
                  suggestedSlides: 8,
                },
              ] as const
            ).map((opt) => {
              const active = (params.detailMode || "lengkap") === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    const patch: Partial<MateriParams> = { detailMode: opt.id };
                    if (opt.id === "sederhana" && params.slideCount > 6) {
                      patch.slideCount = opt.suggestedSlides;
                    } else if (opt.id === "lengkap" && params.slideCount < 6) {
                      patch.slideCount = opt.suggestedSlides;
                    }
                    onChangeParams(patch);
                  }}
                  className={`rounded-2xl p-3.5 border text-left transition flex flex-col gap-1 ${
                    active
                      ? opt.id === "sederhana"
                        ? "bg-emerald-500/12 border-emerald-400/70 shadow-[0_0_0_1px_rgba(52,211,153,0.2)]"
                        : "bg-sky-500/12 border-sky-400/70 shadow-[0_0_0_1px_rgba(56,189,248,0.2)]"
                      : "bg-panel-alt border-line hover:border-line-bright"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-white">{opt.title}</span>
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wide ${
                        active
                          ? opt.id === "sederhana"
                            ? "text-emerald-300"
                            : "text-sky-300"
                          : "text-muted"
                      }`}
                    >
                      {opt.badge}
                    </span>
                  </div>
                  <p className="text-[11px] text-muted leading-relaxed">{opt.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Topik */}
        <div className="space-y-2">
          <label htmlFor="materi-topik" className="text-xs font-semibold text-ink block">
            Topik / Materi Pelajaran
          </label>
          <input
            id="materi-topik"
            type="text"
            value={params.topik}
            onChange={(e) => onChangeParams({ topik: e.target.value })}
            placeholder="Contoh: Tata Surya, Bangun Ruang Kubus & Balok, Siklus Air, Pecahan Senilai, atau Gerak Lokomotor"
            className="w-full h-11 px-4 rounded-xl bg-panel-alt border border-line text-sm text-ink placeholder:text-muted focus:outline-none focus:border-amber-brand"
          />

          {/* Smart Recommendation Indicator */}
          {params.topik.trim().length >= 3 && (
            <div
              className={`rounded-2xl p-3.5 border flex items-start gap-3 text-xs leading-relaxed ${
                recommendedLabMeta
                  ? "bg-emerald-500/10 border-emerald-500/35 text-emerald-100"
                  : isMotionTopic
                    ? "bg-sky-500/10 border-sky-500/35 text-sky-100"
                    : "bg-panel-alt border-line text-muted"
              }`}
            >
              {recommendedLabMeta ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              ) : isMotionTopic ? (
                <Film className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
              ) : (
                <Info className="w-4 h-4 text-amber-brand shrink-0 mt-0.5" />
              )}
              <div className="space-y-0.5">
                <p className="font-semibold text-white">
                  {recommendedLabMeta
                    ? `Rekomendasi Visual Akurat: ${recommendedLabMeta.label} (${recommendedLabMeta.badge})`
                    : isMotionTopic
                      ? "Saran Media Akurat: Video Peraga YouTube / Foto Gerakan"
                      : "Saran Media Akurat: Foto / Diagram Slide & Video Pendek"}
                </p>
                <p>
                  {recommendedLabMeta
                    ? `Materi cocok dengan lab bawaan. Lab interaktif ini akan otomatis disematkan pada slide Visual.`
                    : isMotionTopic
                      ? "Untuk materi praktik gerak fisik (seperti gerak lokomotor/PJOK), sistem tidak memaksakan animasi 3D yang tidak cocok. Setelah slide jadi, tempelkan link video peraga YouTube/Shorts atau foto urutan gerakan di Editor Slide."
                      : "Tidak ada lab 3D bawaan khusus untuk topik ini agar tidak menampilkan visual yang keliru. Anda bisa menambahkan foto/diagram atau video YouTube yang sesuai pada tiap slide setelah dibuat."}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Avatar Guru + Catatan + Model AI */}
        <div className="space-y-4 pt-4 border-t border-line/70">
          <div className="flex items-center gap-3">
            <span className="w-7 h-7 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-300 text-xs font-extrabold grid place-items-center tabular-nums">
              03
            </span>
            <span className="font-lentera font-bold text-base text-white">
              Avatar Guru Presenter &amp; Pengaturan AI
            </span>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-6 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-ink block">
                  Pilih Avatar Guru Presenter
                </span>
                <span className="text-[10px] text-muted">
                  Bisa digeser &amp; diubah ukurannya saat presentasi
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {TEACHER_AVATAR_LIST.map((av) => {
                  const active = params.avatarStyle === av.id;
                  return (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => onChangeParams({ avatarStyle: av.id })}
                      className={`rounded-2xl p-2.5 border text-left flex items-center gap-2.5 transition min-w-0 ${
                        active
                          ? av.id === "guru_pjok"
                            ? "bg-emerald-500/15 border-emerald-400"
                            : "bg-amber-brand/15 border-amber-brand"
                          : "bg-panel-alt border-line hover:border-amber-brand/50"
                      }`}
                    >
                      <TeacherAvatar style={av.id} pose={active ? "happy" : "idle"} size="sm" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white leading-tight truncate">
                          {av.label}
                        </div>
                        {av.badge && (
                          <div
                            className={`text-[10px] font-semibold mt-0.5 truncate ${
                              av.id === "guru_pjok" ? "text-emerald-300" : "text-amber-300/90"
                            }`}
                          >
                            {av.badge}
                          </div>
                        )}
                        <div className="text-[10px] text-muted leading-tight mt-0.5 line-clamp-2">
                          {av.desc}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

          <div className="lg:col-span-3 space-y-2">
            <label htmlFor="materi-catatan" className="text-xs font-semibold text-ink block">
              Catatan Tambahan Guru (Opsional)
            </label>
            <textarea
              id="materi-catatan"
              rows={3}
              value={params.catatan}
              onChange={(e) => onChangeParams({ catatan: e.target.value })}
              placeholder="Contoh: Fokus pada contoh di lingkungan rumah, sertakan tebak-tebakan seru..."
              className="w-full px-3 py-2.5 rounded-xl bg-panel-alt border border-line text-xs text-ink placeholder:text-muted focus:outline-none focus:border-amber-brand resize-none"
            />
          </div>

          <div className="lg:col-span-3 space-y-2">
            <label htmlFor="materi-model" className="text-xs font-semibold text-ink block">
              Model AI
            </label>
            <select
              id="materi-model"
              value={params.aiModel}
              onChange={(e) => onChangeParams({ aiModel: e.target.value })}
              className="w-full h-10 px-3 rounded-xl bg-panel-alt border border-line text-xs text-ink focus:outline-none focus:border-amber-brand"
            >
              {modelGroups.map(([group, opts]) => (
                <optgroup key={group} label={group}>
                  {opts.map((opt) => (
                    <option key={opt.value || "auto"} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            <button
              type="button"
              disabled={!canGenerate}
              onClick={onGenerate}
              className="w-full h-11 rounded-full bg-amber-brand text-obsidian font-bold text-xs inline-flex items-center justify-center gap-2 hover:brightness-105 disabled:opacity-50 disabled:cursor-not-allowed transition mt-1 shadow-[0_8px_24px_rgba(245,158,11,0.22)]"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Menyusun Slide...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Buat Materi Interaktif</span>
                </>
              )}
            </button>
            </div>
          </div>
        </div>
      </section>

      {/* Curated Lab Quick Strip (auto-sorted by selected Kelas & Mapel) */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="space-y-0.5">
            <h2 className="font-lentera font-bold text-base sm:text-lg text-white">
              {matchingLabs.length > 0 && !showAllLabs
                ? `Lab 3D & Interaktif Cocok: Kelas ${params.kelas} · ${effectiveMapel}`
                : "Lab 3D & Visual Interaktif Terkurasi"}
            </h2>
            <p className="text-xs text-muted">
              {matchingLabs.length > 0
                ? `${matchingLabs.length} lab cocok dengan pilihan Kelas ${params.kelas} & ${effectiveMapel}.`
                : `Belum ada lab bawaan khusus untuk Kelas ${params.kelas} · ${effectiveMapel} — gunakan Animasi AI di Editor Slide.`}
            </p>
          </div>
          {matchingLabs.length > 0 && (
            <button
              type="button"
              onClick={() => setShowAllLabs((v) => !v)}
              className="h-8 px-3 rounded-full bg-panel border border-line hover:border-amber-brand/60 text-[11px] font-semibold text-ink transition whitespace-nowrap"
            >
              {showAllLabs ? `Hanya Kelas ${params.kelas}` : `Lihat Semua (${scopedLabs.length})`}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {displayedLabs.map((lab) => {
            const matches =
              lab.kelasList.includes(params.kelas) && isMapelMatch(lab.mapel);
            return (
            <div
              key={lab.id}
              className={`bg-panel border rounded-2xl p-4 flex flex-col justify-between gap-3 transition ${
                matches
                  ? "border-emerald-500/45 hover:border-emerald-400"
                  : "border-line hover:border-amber-brand/50"
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-bold text-amber-brand">
                    {lab.badge}
                    {matches ? " · Cocok" : ""}
                  </span>
                  <span className="text-muted">
                    {lab.mapel} · {lab.kelasRange}
                  </span>
                </div>
                <h3 className="font-lentera font-bold text-sm text-white leading-snug">
                  {lab.label}
                </h3>
                <p className="text-[11px] text-muted leading-relaxed line-clamp-3">
                  {lab.description}
                </p>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onOpenLabGallery(lab.id)}
                  className="flex-1 h-8 rounded-full bg-panel-alt border border-line hover:border-amber-brand/60 text-[11px] font-semibold text-ink transition"
                >
                  Coba Lab
                </button>
                <button
                  type="button"
                  onClick={() => onPresentStandaloneLab(lab.id)}
                  className="h-8 px-3 rounded-full bg-amber-brand/15 border border-amber-brand/40 hover:bg-amber-brand hover:text-obsidian text-[11px] font-semibold text-amber-brand inline-flex items-center gap-1 transition"
                  title="Presentasikan layar penuh"
                >
                  <Play className="w-3 h-3" />
                  <span>Tampil</span>
                </button>
              </div>
            </div>
            );
          })}
        </div>
      </section>

      {/* Saved Archive — Grouped by Kelas → Mapel */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
          <div className="space-y-0.5">
            <h2 className="font-lentera font-bold text-base sm:text-lg text-white">
              Arsip Materi Tersimpan{" "}
              <span className="font-mono tabular-nums text-amber-brand">
                ({filteredArchive.length}
                {hasArchiveFilter ? `/${archive.length}` : ""})
              </span>
            </h2>
            <p className="text-xs text-muted">
              Dikelompokkan otomatis per Kelas dan Mata Pelajaran · Tersimpan di perangkat ini
            </p>
          </div>
          {hasArchiveFilter && (
            <button
              type="button"
              onClick={() => {
                setArchiveKelas("all");
                setArchiveMapel("all");
                setArchiveQuery("");
              }}
              className="h-8 px-3 rounded-full bg-panel border border-line hover:border-amber-brand/60 text-[11px] font-semibold text-ink inline-flex items-center gap-1.5 transition"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Filter</span>
            </button>
          )}
        </div>

        {archive.length === 0 ? (
          <div className="bg-panel border border-dashed border-line rounded-3xl p-8 text-center space-y-2">
            <Presentation className="w-8 h-8 text-muted mx-auto" />
            <p className="text-sm font-semibold text-ink">Belum ada materi tersimpan</p>
            <p className="text-xs text-muted max-w-md mx-auto">
              Isi topik pelajaran di atas lalu tekan Buat Materi Interaktif untuk menyusun slide presentasi pertama Anda.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Kelas → Mapel → Search Filter Bar */}
            <div className="bg-panel border border-line rounded-2xl p-3.5 sm:p-4 space-y-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setArchiveKelas("all")}
                  className={`h-8 px-3 rounded-full text-xs font-semibold border transition whitespace-nowrap ${
                    archiveKelas === "all"
                      ? "bg-amber-brand text-obsidian border-amber-brand"
                      : "bg-panel-alt border-line text-ink hover:border-amber-brand/50"
                  }`}
                >
                  Semua Kelas <span className="font-mono tabular-nums opacity-80">({archive.length})</span>
                </button>
                {[1, 2, 3, 4, 5, 6].map((k) => {
                  const active = archiveKelas === k;
                  const count = archiveKelasCounts[k] || 0;
                  return (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setArchiveKelas(k)}
                      className={`h-8 px-3 rounded-full text-xs font-semibold border transition whitespace-nowrap ${
                        active
                          ? "bg-amber-brand text-obsidian border-amber-brand"
                          : count > 0
                            ? "bg-panel-alt border-line text-ink hover:border-amber-brand/50"
                            : "bg-panel-alt/50 border-line/60 text-muted hover:border-line"
                      }`}
                    >
                      Kelas {k}{" "}
                      <span className="font-mono tabular-nums opacity-75">({count})</span>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <div className="sm:col-span-5">
                  <select
                    aria-label="Filter mata pelajaran arsip"
                    value={archiveMapel}
                    onChange={(e) => setArchiveMapel(e.target.value)}
                    className="w-full h-9 px-3 rounded-xl bg-panel-alt border border-line text-xs text-ink focus:outline-none focus:border-amber-brand"
                  >
                    <option value="all">Semua Mata Pelajaran ({archiveMapelOptions.length})</option>
                    {archiveMapelOptions.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-7 relative">
                  <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={archiveQuery}
                    onChange={(e) => setArchiveQuery(e.target.value)}
                    placeholder="Cari judul materi, topik, atau mapel..."
                    className="w-full h-9 pl-9 pr-3 rounded-xl bg-panel-alt border border-line text-xs text-ink placeholder:text-muted focus:outline-none focus:border-amber-brand"
                  />
                </div>
              </div>
            </div>

            {/* Grouped Results */}
            {groupedArchive.length === 0 ? (
              <div className="bg-panel border border-dashed border-line rounded-3xl p-8 text-center space-y-2">
                <Search className="w-7 h-7 text-muted mx-auto" />
                <p className="text-sm font-semibold text-ink">Tidak ada materi yang cocok</p>
                <p className="text-xs text-muted">
                  Coba ubah pilihan kelas, mata pelajaran, atau kata kunci pencarian.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {groupedArchive.map((kelasGroup) => (
                  <div
                    key={kelasGroup.kelas}
                    className="bg-panel border border-line rounded-3xl p-4 sm:p-5 space-y-5"
                  >
                    {/* Kelas Header */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-line">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-2xl bg-amber-brand/15 border border-amber-brand/35 text-amber-brand grid place-items-center shrink-0">
                          <GraduationCap className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="font-lentera font-bold text-base text-white leading-tight">
                            Kelas {kelasGroup.kelas} SD
                          </h3>
                          <p className="text-[11px] text-muted">
                            Fase {kelasGroup.fase} · {kelasGroup.mapelGroups.length} mapel
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-mono tabular-nums text-amber-brand font-semibold">
                        {kelasGroup.totalItems} materi
                      </span>
                    </div>

                    {/* Mapel Sub-groups */}
                    <div className="space-y-5">
                      {kelasGroup.mapelGroups.map((mg) => (
                        <div key={`${kelasGroup.kelas}-${mg.mapel}`} className="space-y-3">
                          <div className="flex items-center justify-between gap-2 px-1">
                            <div className="flex items-center gap-2 min-w-0">
                              <BookOpen className="w-4 h-4 text-sky-brand shrink-0" />
                              <h4 className="font-lentera font-bold text-sm text-sky-100 truncate">
                                {mg.mapel}
                              </h4>
                            </div>
                            <span className="text-[11px] font-mono tabular-nums text-muted shrink-0">
                              {mg.items.length} paket
                            </span>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                            {mg.items.map((pkg) => {
                              const labMeta = getCuratedLabMeta(pkg.recommendedLabId);
                              const isCurrent = currentPkgId === pkg.id;
                              return (
                                <article
                                  key={pkg.id}
                                  className={`bg-panel-alt border rounded-2xl p-4 flex flex-col justify-between gap-3.5 transition ${
                                    isCurrent
                                      ? "border-amber-brand/70"
                                      : "border-line hover:border-line-bright"
                                  }`}
                                >
                                  <div className="space-y-1.5">
                                    <div className="flex items-center justify-between gap-2 text-[11px] text-muted">
                                      <span className="font-mono tabular-nums text-ink font-semibold">
                                        {pkg.slides.length} slide
                                        {pkg.params.detailMode === "sederhana" ? " · Sederhana" : " · Lengkap"}
                                      </span>
                                      <span className="truncate">
                                        {getTeacherAvatarMeta(pkg.params.avatarStyle).label} · {pkg.createdAt}
                                      </span>
                                    </div>
                                    <h5 className="font-lentera font-bold text-sm sm:text-[15px] text-white leading-snug line-clamp-2">
                                      {pkg.title}
                                    </h5>
                                    <p className="text-[11px] text-muted truncate">
                                      Topik: {pkg.params.topik}
                                      {labMeta ? ` · Termasuk ${labMeta.label}` : ""}
                                    </p>
                                  </div>

                                  <div className="flex items-center gap-2 pt-2 border-t border-line/80">
                                    <button
                                      type="button"
                                      onClick={() => onPresentPackage(pkg)}
                                      className="flex-1 h-8 rounded-full bg-amber-brand text-obsidian font-bold text-xs inline-flex items-center justify-center gap-1.5 hover:brightness-105 transition"
                                    >
                                      <Play className="w-3.5 h-3.5" />
                                      <span>Presentasikan</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onEditPackage(pkg)}
                                      className="h-8 px-3 rounded-full bg-panel border border-line hover:border-sky-brand/60 text-xs font-semibold text-ink inline-flex items-center gap-1 transition"
                                    >
                                      <Edit3 className="w-3 h-3" />
                                      <span>Edit</span>
                                    </button>
                                    {confirmDeleteId === pkg.id ? (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          onDeletePackage(pkg.id);
                                          setConfirmDeleteId(null);
                                        }}
                                        className="h-8 px-2.5 rounded-full bg-rose-500 text-white text-xs font-bold transition"
                                      >
                                        Yakin?
                                      </button>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteId(pkg.id)}
                                        className="h-8 w-8 rounded-full bg-panel border border-line hover:border-rose-400/60 text-muted hover:text-rose-300 grid place-items-center transition"
                                        title="Hapus materi"
                                        aria-label="Hapus materi"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </div>
                                </article>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
