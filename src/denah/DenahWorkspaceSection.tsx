import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BarChart3,
  BookOpen,
  BookOpenCheck,
  Building2,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Compass,
  Copy,
  Eye,
  EyeOff,
  Home,
  Layers,
  Map as MapIcon,
  Moon,
  Move,
  Pause,
  Play,
  RotateCw,
  Shirt,
  SlidersHorizontal,
  Sun,
  Sunrise,
  Sunset,
  Tag,
  Trash2,
  Trees,
  Truck,
  UserCheck,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { IdentityImages, SchoolIdentity as AppSchoolIdentity } from "../types";
import { safeImageDataUrl } from "../utils/sanitize";
import { CampusPaletteModal } from "./components/CampusPaletteModal";
import { ComplianceDashboardModal } from "./components/ComplianceDashboardModal";
import { FloorPlanEditorModal } from "./components/FloorPlanEditorModal";
import { KecamatanDiorama3D } from "./components/KecamatanDiorama3D";
import { RosterBellModal } from "./components/RosterBellModal";
import { SchoolIdentityModal } from "./components/SchoolIdentityModal";
import {
  SchoolOffice3D,
  SchoolOffice3DHandle,
  SimulationCommand,
  TourStateInfo,
} from "./components/SchoolOffice3D";
import { TaskArchiveModal } from "./components/TaskArchiveModal";
import { TeacherReviewModal } from "./components/TeacherReviewModal";
import { UniformSettingsModal } from "./components/UniformSettingsModal";
import { DEFAULT_WEEKLY_ROSTER } from "./data/defaultRoster";
import {
  DEFAULT_CAMPUS_ITEMS,
  DEFAULT_SCHOOL_IDENTITY,
  DEFAULT_SCHOOL_INSTANCES,
  DEFAULT_TEACHERS,
  INITIAL_TASKS,
} from "./data/defaultSchool";
import {
  CameraMode,
  CampusCatalogEntry,
  CampusItem,
  SchoolDay,
  SchoolIdentity as DenahSchoolIdentity,
  SchoolInstance,
  TeacherProfile,
  TeacherTask,
  TimeOfDayMode,
  UniformPjokOverride,
  UniformTeacherOverride,
  WeeklyRosterEntry,
} from "./types/school";
import { unlockSchoolBellAudio } from "./utils/schoolBell";

interface DenahWorkspaceSectionProps {
  identity: AppSchoolIdentity;
  images: IdentityImages;
  onBack: () => void;
  onOpenSoal?: () => void;
  onNotify?: (msg: string) => void;
}

const STORAGE_KEY = "lentera_denah_state_v1";

interface PersistedDenahState {
  campusItems?: CampusItem[];
  teachers?: TeacherProfile[];
  schools?: SchoolInstance[];
  tasks?: TeacherTask[];
  weeklyRoster?: WeeklyRosterEntry[];
  activeDay?: SchoolDay;
  bellEnabled?: boolean;
  uniformTeacher?: UniformTeacherOverride;
  uniformPjok?: UniformPjokOverride;
  showTeachersAfterHours?: boolean;
  denahIdentity?: DenahSchoolIdentity;
}

function loadDenahState(): PersistedDenahState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as PersistedDenahState;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function timeModeToHour(mode: TimeOfDayMode): number {
  switch (mode) {
    case "pagi":
      return 7.5;
    case "siang":
      return 12.2;
    case "sore":
      return 16.8;
    case "malam":
      return 20.5;
    default:
      return 9.2;
  }
}

export const DenahWorkspaceSection: React.FC<DenahWorkspaceSectionProps> = ({
  identity,
  images,
  onBack,
  onOpenSoal,
  onNotify,
}) => {
  const initialState = useMemo(() => loadDenahState(), []);

  const [viewMode, setViewMode] = useState<"sekolah" | "kecamatan">("sekolah");
  const [campusItems, setCampusItems] = useState<CampusItem[]>(() =>
    Array.isArray(initialState.campusItems) && initialState.campusItems.length > 0
      ? initialState.campusItems
      : DEFAULT_CAMPUS_ITEMS
  );
  const [teachers, setTeachers] = useState<TeacherProfile[]>(() =>
    Array.isArray(initialState.teachers) && initialState.teachers.length > 0
      ? initialState.teachers
      : DEFAULT_TEACHERS
  );
  const [schools, setSchools] = useState<SchoolInstance[]>(() =>
    Array.isArray(initialState.schools) && initialState.schools.length > 0
      ? initialState.schools
      : DEFAULT_SCHOOL_INSTANCES
  );
  const [tasks, setTasks] = useState<TeacherTask[]>(() =>
    Array.isArray(initialState.tasks) && initialState.tasks.length > 0
      ? initialState.tasks
      : INITIAL_TASKS
  );
  const [weeklyRoster, setWeeklyRoster] = useState<WeeklyRosterEntry[]>(() =>
    Array.isArray(initialState.weeklyRoster) && initialState.weeklyRoster.length > 0
      ? initialState.weeklyRoster
      : DEFAULT_WEEKLY_ROSTER
  );
  const [activeDay, setActiveDay] = useState<SchoolDay>(
    initialState.activeDay || "Senin"
  );
  const [bellEnabled, setBellEnabled] = useState<boolean>(
    initialState.bellEnabled ?? true
  );
  const [uniformTeacher, setUniformTeacher] = useState<UniformTeacherOverride>(
    initialState.uniformTeacher || "auto"
  );
  const [uniformPjok, setUniformPjok] = useState<UniformPjokOverride>(
    initialState.uniformPjok || "pjok"
  );
  const [showTeachersAfterHours, setShowTeachersAfterHours] = useState<boolean>(
    initialState.showTeachersAfterHours ?? true
  );
  const [denahIdentity, setDenahIdentity] = useState<DenahSchoolIdentity>(() => ({
    ...DEFAULT_SCHOOL_IDENTITY,
    ...(initialState.denahIdentity || {}),
    namaSekolah:
      initialState.denahIdentity?.namaSekolah ||
      identity.sekolah.trim() ||
      DEFAULT_SCHOOL_IDENTITY.namaSekolah,
    npsn:
      initialState.denahIdentity?.npsn ||
      identity.npsn.trim() ||
      DEFAULT_SCHOOL_IDENTITY.npsn,
    alamat:
      initialState.denahIdentity?.alamat ||
      identity.alamat.trim() ||
      DEFAULT_SCHOOL_IDENTITY.alamat,
    kepalaSekolah:
      initialState.denahIdentity?.kepalaSekolah ||
      identity.kepsek.trim() ||
      DEFAULT_SCHOOL_IDENTITY.kepalaSekolah,
    nipKepalaSekolah:
      initialState.denahIdentity?.nipKepalaSekolah ||
      identity.nip_kepsek.trim() ||
      DEFAULT_SCHOOL_IDENTITY.nipKepalaSekolah,
    logoDinasUrl:
      initialState.denahIdentity?.logoDinasUrl ||
      safeImageDataUrl(images.logo_kiri) ||
      undefined,
    logoSekolahUrl:
      initialState.denahIdentity?.logoSekolahUrl ||
      safeImageDataUrl(images.logo_kanan) ||
      undefined,
  }));

  const [activeSchoolId, setActiveSchoolId] = useState<string>(
    () => schools[0]?.id || "school-1"
  );
  const [selectedTeacherId, setSelectedTeacherId] = useState<string | null>(null);
  const [selectedCampusItemId, setSelectedCampusItemId] = useState<string | null>(null);
  const [layoutMode, setLayoutMode] = useState(false);
  const [manualRoofOverride, setManualRoofOverride] = useState<
    "auto" | "solid" | "transparent"
  >("auto");
  const [autoCutaway, setAutoCutaway] = useState(false);
  const [hideLabels, setHideLabels] = useState(false);
  const [paused, setPaused] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(true);
  const [timeMode, setTimeMode] = useState<TimeOfDayMode>("pagi");
  const [simCommand, setSimCommand] = useState<SimulationCommand>("routine");
  const [cameraMode, setCameraMode] = useState<CameraMode>("free");

  // Modals
  const [editorOpen, setEditorOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [uniformOpen, setUniformOpen] = useState(false);
  const [rosterOpen, setRosterOpen] = useState(false);
  const [kopOpen, setKopOpen] = useState(false);
  const [rekapOpen, setRekapOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewTeacherId, setReviewTeacherId] = useState<string | null>(null);
  const [archiveOpen, setArchiveOpen] = useState(false);

  const [tourState, setTourState] = useState<TourStateInfo>({
    active: false,
    label: "",
    index: 0,
    total: 0,
  });

  const officeRef = useRef<SchoolOffice3DHandle | null>(null);

  const realSchoolName =
    denahIdentity.namaSekolah.trim() ||
    identity.sekolah.trim() ||
    "SD NEGERI NUSANTARA 01";
  const clockHour = useMemo(() => timeModeToHour(timeMode), [timeMode]);
  const isSchoolWorkHours = clockHour >= 6.5 && clockHour < 15.5;
  const transparentRoofs =
    manualRoofOverride === "auto"
      ? autoCutaway
      : manualRoofOverride === "transparent";

  const selectedCampusItem = useMemo(
    () =>
      selectedCampusItemId
        ? campusItems.find((item) => item.id === selectedCampusItemId) || null
        : null,
    [campusItems, selectedCampusItemId]
  );

  const [widthDraft, setWidthDraft] = useState("");
  const [depthDraft, setDepthDraft] = useState("");

  useEffect(() => {
    if (!selectedCampusItem) {
      setWidthDraft("");
      setDepthDraft("");
      return;
    }
    setWidthDraft(Number(selectedCampusItem.width.toFixed(2)).toString());
    setDepthDraft(Number(selectedCampusItem.depth.toFixed(2)).toString());
  }, [selectedCampusItem?.id, selectedCampusItem?.width, selectedCampusItem?.depth]);

  const applyDimensionValue = (field: "width" | "depth", raw: string, commit: boolean) => {
    if (!selectedCampusItem) return;
    const minVal = field === "width" ? 0.6 : 0.4;
    const maxVal = field === "width" ? 22 : 18;
    const normalized = raw.replace(",", ".");
    if (field === "width") setWidthDraft(raw);
    else setDepthDraft(raw);

    const parsed = parseFloat(normalized);
    if (!Number.isFinite(parsed)) {
      if (commit) {
        const fallback = field === "width" ? selectedCampusItem.width : selectedCampusItem.depth;
        if (field === "width") setWidthDraft(Number(fallback.toFixed(2)).toString());
        else setDepthDraft(Number(fallback.toFixed(2)).toString());
      }
      return;
    }

    const clamped = Math.round(Math.max(minVal, Math.min(maxVal, parsed)) * 100) / 100;
    if (commit || (parsed >= minVal && parsed <= maxVal)) {
      setCampusItems((prev) =>
        prev.map((c) => (c.id === selectedCampusItem.id ? { ...c, [field]: clamped } : c))
      );
      if (commit) {
        if (field === "width") setWidthDraft(clamped.toString());
        else setDepthDraft(clamped.toString());
      }
    }
  };

  const nudgeSelectedCampusItem = (dx: number, dz: number) => {
    if (!selectedCampusItemId) return;
    setCampusItems((prev) =>
      prev.map((c) => {
        if (c.id !== selectedCampusItemId) return c;
        const nextX = Math.round(Math.max(-30, Math.min(28, c.x + dx)) * 100) / 100;
        const nextZ = Math.round(Math.max(-20, Math.min(20, c.z + dz)) * 100) / 100;
        return { ...c, x: nextX, z: nextZ };
      })
    );
  };

  useEffect(() => {
    if (!layoutMode || !selectedCampusItemId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select" || target?.isContentEditable) {
        return;
      }
      const step = e.shiftKey ? 0.02 : 0.1;
      let dx = 0;
      let dz = 0;
      if (e.key === "ArrowLeft") dx = -step;
      else if (e.key === "ArrowRight") dx = step;
      else if (e.key === "ArrowUp") dz = -step;
      else if (e.key === "ArrowDown") dz = step;
      else return;

      e.preventDefault();
      setCampusItems((prev) =>
        prev.map((c) => {
          if (c.id !== selectedCampusItemId) return c;
          const nextX = Math.round(Math.max(-30, Math.min(28, c.x + dx)) * 100) / 100;
          const nextZ = Math.round(Math.max(-20, Math.min(20, c.z + dz)) * 100) / 100;
          return { ...c, x: nextX, z: nextZ };
        })
      );
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [layoutMode, selectedCampusItemId]);

  // Sync primary school name & NPSN from LENTERA-GURU identity automatically
  const syncedSchools = useMemo(() => {
    return schools.map((s, idx) =>
      idx === 0
        ? {
            ...s,
            namaSekolah: realSchoolName,
            npsn: denahIdentity.npsn || identity.npsn.trim() || s.npsn,
            alamat: denahIdentity.alamat || identity.alamat.trim() || s.alamat,
          }
        : s
    );
  }, [
    schools,
    realSchoolName,
    denahIdentity.npsn,
    denahIdentity.alamat,
    identity.npsn,
    identity.alamat,
  ]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          campusItems,
          teachers,
          schools,
          tasks,
          weeklyRoster,
          activeDay,
          bellEnabled,
          uniformTeacher,
          uniformPjok,
          showTeachersAfterHours,
          denahIdentity,
        })
      );
    } catch {
      // Ignore quota errors on restricted devices
    }
  }, [
    campusItems,
    teachers,
    schools,
    tasks,
    weeklyRoster,
    activeDay,
    bellEnabled,
    uniformTeacher,
    uniformPjok,
    showTeachersAfterHours,
    denahIdentity,
  ]);

  const handleMoveCampusItem = (itemId: string, x: number, z: number) => {
    setCampusItems((prev) =>
      prev.map((item) => (item.id === itemId ? { ...item, x, z } : item))
    );
  };

  const handleAddCampusItem = (entry: CampusCatalogEntry, customLabel?: string) => {
    const newItem: CampusItem = {
      id: `item-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      kind: entry.kind,
      label: customLabel?.trim() || entry.label,
      x: 0,
      z: 6,
      rotation: 0,
      width: entry.defaultWidth,
      depth: entry.defaultDepth,
      showLabel: entry.showLabel,
    };
    setCampusItems((prev) => [...prev, newItem]);
    setSelectedCampusItemId(newItem.id);
    setPaletteOpen(false);
    setLayoutMode(true);
    onNotify?.(
      `"${newItem.label}" ditambahkan ke denah. Seret atau atur panjang & lebarnya di bilah Mode Tata Letak.`
    );
  };

  const handleDuplicateSelectedItem = () => {
    if (!selectedCampusItem) return;
    const clone: CampusItem = {
      ...selectedCampusItem,
      id: `item-${Date.now()}`,
      label: `${selectedCampusItem.label} (Salinan)`,
      x: Math.min(26, selectedCampusItem.x + 3.5),
      z: Math.min(18, selectedCampusItem.z + 3.5),
    };
    setCampusItems((prev) => [...prev, clone]);
    setSelectedCampusItemId(clone.id);
    onNotify?.(`"${selectedCampusItem.label}" diduplikasi.`);
  };

  const handleDeleteSelectedItem = () => {
    if (!selectedCampusItem) return;
    const deletedName = selectedCampusItem.label;
    setCampusItems((prev) => prev.filter((c) => c.id !== selectedCampusItem.id));
    setSelectedCampusItemId(null);
    onNotify?.(`"${deletedName}" dihapus dari denah.`);
  };

  const handleResetDefaults = () => {
    setCampusItems(DEFAULT_CAMPUS_ITEMS);
    setTeachers(DEFAULT_TEACHERS);
    setSchools(DEFAULT_SCHOOL_INSTANCES);
    setTasks(INITIAL_TASKS);
    setWeeklyRoster(DEFAULT_WEEKLY_ROSTER);
    setSelectedCampusItemId(null);
    setSelectedTeacherId(null);
    onNotify?.("Denah sekolah dikembalikan ke tata letak awal.");
  };

  const handleAssignSchoolSlot = (schoolId: string, slotId: string) => {
    setSchools((prev) =>
      prev.map((s) => (s.id === schoolId ? { ...s, districtSlotId: slotId } : s))
    );
  };

  const handleSwapSchoolSlots = (
    schoolAId: string,
    slotAId: string,
    schoolBId: string,
    slotBId: string
  ) => {
    setSchools((prev) =>
      prev.map((s) => {
        if (s.id === schoolAId) return { ...s, districtSlotId: slotBId };
        if (s.id === schoolBId) return { ...s, districtSlotId: slotAId };
        return s;
      })
    );
  };

  const handleAddSchoolToBlock = (newSchool: SchoolInstance) => {
    setSchools((prev) => [...prev, newSchool]);
    onNotify?.(`Sekolah "${newSchool.namaSekolah}" ditambahkan ke blok kecamatan.`);
  };

  const handleFocusTeacher3D = (teacherId: string) => {
    const teacher = teachers.find((t) => t.id === teacherId);
    setSelectedTeacherId(teacherId);
    setRekapOpen(false);
    setReviewOpen(false);
    setAutoCutaway(true);
    setManualRoofOverride("auto");
    if (teacher?.buildingId) {
      officeRef.current?.focusBuilding(teacher.buildingId);
    } else {
      officeRef.current?.focusTeachersRoom();
    }
  };

  const handleApproveTask = (taskId: string, note?: string) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? {
              ...t,
              status: "done",
              reviewNote: note ?? t.reviewNote,
              updatedAt: new Date().toISOString(),
            }
          : t
      )
    );
    onNotify?.("Tugas guru ditandai selesai.");
  };

  const handleSaveReviewNote = (taskId: string, note: string) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? { ...t, reviewNote: note, updatedAt: new Date().toISOString() }
          : t
      )
    );
    onNotify?.("Catatan review disimpan.");
  };

  const handleRequestRevision = (taskId: string, note: string) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? {
              ...t,
              status: "error",
              reviewNote: note,
              updatedAt: new Date().toISOString(),
            }
          : t
      )
    );
    onNotify?.("Permintaan revisi dikirim.");
  };

  const handleDeleteTask = (taskId: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
    onNotify?.("Tugas dihapus dari arsip denah.");
  };

  const handleOpenSoalWorkspace = () => {
    if (onOpenSoal) {
      onOpenSoal();
    } else {
      onNotify?.("Buka menu Bank Soal & CBT di dashboard utama LENTERA-GURU.");
    }
  };

  const safeLogoKiri =
    safeImageDataUrl(denahIdentity.logoDinasUrl) ||
    safeImageDataUrl(images.logo_kiri);
  const safeLogoKanan =
    safeImageDataUrl(denahIdentity.logoSekolahUrl) ||
    safeImageDataUrl(images.logo_kanan);

  const timeButtons: Array<{
    id: TimeOfDayMode;
    label: string;
    icon: React.ReactNode;
    activeCls: string;
  }> = [
    {
      id: "pagi",
      label: "Pagi",
      icon: <Sunrise className="w-3.5 h-3.5" />,
      activeCls: "border-[#f59e0b]/45 bg-[#fef3c7] text-[#92400e]",
    },
    {
      id: "siang",
      label: "Siang",
      icon: <Sun className="w-3.5 h-3.5" />,
      activeCls: "border-[#385747] bg-[#385747] text-white",
    },
    {
      id: "sore",
      label: "Sore",
      icon: <Sunset className="w-3.5 h-3.5" />,
      activeCls: "border-[#f97316]/45 bg-[#ffedd5] text-[#9a3412]",
    },
    {
      id: "malam",
      label: "Malam",
      icon: <Moon className="w-3.5 h-3.5" />,
      activeCls: "border-[#1e293b] bg-[#1e293b] text-white",
    },
  ];

  const currentPeriod =
    timeMode === "pagi" ||
    timeMode === "siang" ||
    timeMode === "sore" ||
    timeMode === "malam"
      ? timeMode
      : clockHour >= 5 && clockHour < 11
        ? "pagi"
        : clockHour >= 11 && clockHour < 15.5
          ? "siang"
          : clockHour >= 15.5 && clockHour < 18.5
            ? "sore"
            : "malam";

  return (
    <div className="fixed inset-0 z-40 h-screen w-screen flex flex-col bg-[#081122] text-slate-100 overflow-hidden">
      {/* Compact Top Bar */}
      <header className="shrink-0 h-14 px-3 sm:px-5 bg-[#0a1428]/92 backdrop-blur-xl border-b border-white/10 flex items-center justify-between gap-2 z-20">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="h-9 px-3 rounded-full bg-white/10 border border-white/15 hover:bg-white/20 text-xs font-semibold text-white inline-flex items-center gap-1.5 transition shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Kembali</span>
          </button>
          <div className="min-w-0 hidden md:block">
            <h1 className="font-lentera font-bold text-sm text-white truncate leading-tight">
              {realSchoolName}
            </h1>
            <p className="text-[10.5px] text-sky-200/80 truncate">
              Denah Sekolah 3D &amp; Diorama Kecamatan
            </p>
          </div>
        </div>

        {/* View Switcher */}
        <div className="flex items-center gap-1 p-1 rounded-full bg-[#111e38] border border-white/10 shrink-0">
          <button
            type="button"
            onClick={() => setViewMode("sekolah")}
            className={`h-7 px-3 rounded-full text-[11.5px] font-bold inline-flex items-center gap-1.5 transition ${
              viewMode === "sekolah"
                ? "bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-sm"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <Home className="w-3.5 h-3.5" />
            <span>Denah Sekolah</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("kecamatan")}
            className={`h-7 px-3 rounded-full text-[11.5px] font-bold inline-flex items-center gap-1.5 transition ${
              viewMode === "kecamatan"
                ? "bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-sm"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <MapIcon className="w-3.5 h-3.5" />
            <span>Kecamatan 3D</span>
          </button>
        </div>

        <div className="hidden sm:flex items-center gap-2 shrink-0 text-[11px] text-sky-200/85 font-semibold px-2">
          {viewMode === "sekolah"
            ? layoutMode
              ? "Klik gedung untuk ubah ukuran & rotasi"
              : "Klik gedung atau guru untuk berinteraksi"
            : "Klik gedung sekolah untuk masuk 3D"}
        </div>
      </header>

      {/* Main 3D Canvas Area */}
      <div className="relative flex-1 min-h-0 w-full overflow-hidden">
        {viewMode === "sekolah" ? (
          <>
            <SchoolOffice3D
              ref={officeRef}
              schoolName={realSchoolName}
              campusItems={campusItems}
              teachers={teachers}
              tasks={tasks}
              selectedTeacherId={selectedTeacherId}
              selectedCampusItemId={selectedCampusItemId}
              layoutMode={layoutMode}
              transparentRoofs={transparentRoofs}
              hideLabels={hideLabels}
              clockHour={clockHour}
              activeDay={activeDay}
              weeklyRoster={weeklyRoster}
              cameraMode={cameraMode}
              paused={paused}
              simCommand={simCommand}
              studentCount={24}
              studentsVisible={isSchoolWorkHours}
              teachersVisible={isSchoolWorkHours || showTeachersAfterHours}
              uniformTeacher={uniformTeacher}
              uniformPjok={uniformPjok}
              logoDinasUrl={safeLogoKiri}
              logoSekolahUrl={safeLogoKanan}
              onSelectTeacher={setSelectedTeacherId}
              onSelectCampusItem={setSelectedCampusItemId}
              onMoveCampusItem={handleMoveCampusItem}
              onOpenTask={() => setArchiveOpen(true)}
              onOpenTeacherTaskModal={(teacherId) => {
                setReviewTeacherId(teacherId);
                setReviewOpen(true);
              }}
              onExitFollow={() => setCameraMode("free")}
              onTourStateChange={setTourState}
            />

            {/* Mode Tata Letak Top Action Bar (Rename, Panjang, Lebar, Putar 90°, Duplikat, Hapus, Selesai) */}
            {layoutMode && (
              <div className="no-print fixed left-1/2 top-[68px] z-30 -translate-x-1/2 flex flex-wrap items-center justify-center gap-2 rounded-xl border border-[#e8634a] bg-[#fffcf5]/98 px-3 sm:px-4 py-2 shadow-xl max-w-[95vw] text-[#1e2230]">
                <span className="text-xs font-bold text-[#e8634a] whitespace-nowrap">
                  Mode Tata Letak:
                </span>
                {selectedCampusItem ? (
                  <>
                    <input
                      type="text"
                      value={selectedCampusItem.label}
                      onChange={(e) =>
                        setCampusItems((prev) =>
                          prev.map((c) =>
                            c.id === selectedCampusItem.id
                              ? { ...c, label: e.target.value }
                              : c
                          )
                        )
                      }
                      aria-label="Ubah nama objek kampus"
                      className="w-36 rounded-md border border-[#cfc8b8] bg-white px-2 py-1 text-xs font-semibold text-[#1e2230] focus:outline-none focus:border-[#385747]"
                    />
                    <label className="inline-flex items-center gap-1.5 rounded-md border border-[#cfc8b8] bg-white px-2 py-1 text-[11px] font-medium text-[#1e2230]">
                      <span>Panjang</span>
                      <input
                        type="range"
                        min={0.6}
                        max={22}
                        step={0.1}
                        value={selectedCampusItem.width}
                        onChange={(e) => {
                          const nextW = Math.round(Number(e.target.value) * 100) / 100;
                          setCampusItems((prev) =>
                            prev.map((c) =>
                              c.id === selectedCampusItem.id
                                ? { ...c, width: nextW }
                                : c
                            )
                          );
                        }}
                        className="w-16 sm:w-20 accent-[#385747]"
                      />
                      <span className="inline-flex items-center rounded border border-[#dfd8ca] bg-[#faf7f0] px-1">
                        <input
                          type="number"
                          min={0.6}
                          max={22}
                          step={0.1}
                          value={widthDraft}
                          onChange={(e) => applyDimensionValue("width", e.target.value, false)}
                          onBlur={(e) => applyDimensionValue("width", e.target.value, true)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              applyDimensionValue("width", (e.target as HTMLInputElement).value, true);
                              (e.target as HTMLInputElement).blur();
                            }
                          }}
                          aria-label="Ketik panjang bangunan dalam meter"
                          className="w-12 bg-transparent py-0.5 text-right font-mono text-[11px] font-semibold text-[#1e2230] focus:outline-none"
                        />
                        <span className="font-mono text-[10px] text-[#5c554b] pl-0.5">m</span>
                      </span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 rounded-md border border-[#cfc8b8] bg-white px-2 py-1 text-[11px] font-medium text-[#1e2230]">
                      <span>Lebar</span>
                      <input
                        type="range"
                        min={0.4}
                        max={18}
                        step={0.1}
                        value={selectedCampusItem.depth}
                        onChange={(e) => {
                          const nextD = Math.round(Number(e.target.value) * 100) / 100;
                          setCampusItems((prev) =>
                            prev.map((c) =>
                              c.id === selectedCampusItem.id
                                ? { ...c, depth: nextD }
                                : c
                            )
                          );
                        }}
                        className="w-16 sm:w-20 accent-[#385747]"
                      />
                      <span className="inline-flex items-center rounded border border-[#dfd8ca] bg-[#faf7f0] px-1">
                        <input
                          type="number"
                          min={0.4}
                          max={18}
                          step={0.1}
                          value={depthDraft}
                          onChange={(e) => applyDimensionValue("depth", e.target.value, false)}
                          onBlur={(e) => applyDimensionValue("depth", e.target.value, true)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              applyDimensionValue("depth", (e.target as HTMLInputElement).value, true);
                              (e.target as HTMLInputElement).blur();
                            }
                          }}
                          aria-label="Ketik lebar bangunan dalam meter"
                          className="w-12 bg-transparent py-0.5 text-right font-mono text-[11px] font-semibold text-[#1e2230] focus:outline-none"
                        />
                        <span className="font-mono text-[10px] text-[#5c554b] pl-0.5">m</span>
                      </span>
                    </label>
                    <div
                      className="inline-flex items-center gap-0.5 rounded-md border border-[#cfc8b8] bg-white px-1 py-0.5"
                      title="Geser halus 0.1m (panah keyboard, tahan Shift = 0.02m)"
                      aria-label="Geser halus posisi bangunan"
                    >
                      <button
                        type="button"
                        onClick={() => nudgeSelectedCampusItem(-0.1, 0)}
                        aria-label="Geser kiri sedikit"
                        className="rounded p-1 text-[#1e2230] hover:bg-[#f3efe6]"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => nudgeSelectedCampusItem(0, -0.1)}
                        aria-label="Geser atas sedikit"
                        className="rounded p-1 text-[#1e2230] hover:bg-[#f3efe6]"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => nudgeSelectedCampusItem(0, 0.1)}
                        aria-label="Geser bawah sedikit"
                        className="rounded p-1 text-[#1e2230] hover:bg-[#f3efe6]"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => nudgeSelectedCampusItem(0.1, 0)}
                        aria-label="Geser kanan sedikit"
                        className="rounded p-1 text-[#1e2230] hover:bg-[#f3efe6]"
                      >
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setCampusItems((prev) =>
                          prev.map((c) =>
                            c.id === selectedCampusItem.id
                              ? { ...c, rotation: (c.rotation + 90) % 360 }
                              : c
                          )
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-md border border-[#cfc8b8] bg-white px-2.5 py-1 text-xs font-medium text-[#1e2230] hover:bg-[#f3efe6] whitespace-nowrap"
                    >
                      <RotateCw className="h-3.5 w-3.5" />
                      Putar 90°
                    </button>
                    <button
                      type="button"
                      onClick={handleDuplicateSelectedItem}
                      className="inline-flex items-center gap-1 rounded-md border border-[#cfc8b8] bg-white px-2.5 py-1 text-xs font-medium text-[#1e2230] hover:bg-[#f3efe6] whitespace-nowrap"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Duplikat
                    </button>
                    <button
                      type="button"
                      onClick={handleDeleteSelectedItem}
                      className="inline-flex items-center gap-1 rounded-md border border-[#ebd0ca] bg-[#fdeee9] px-2.5 py-1 text-xs font-medium text-[#8b3a2b] hover:bg-[#f9dcd3] whitespace-nowrap"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Hapus
                    </button>
                  </>
                ) : (
                  <span className="text-xs text-[#5c554b]">
                    Klik &amp; seret objek di layar 3D untuk memindahkan atau mengubah panjang &amp; lebarnya.
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setLayoutMode(false);
                    setSelectedCampusItemId(null);
                  }}
                  className="ml-1 rounded-md bg-[#1f2433] px-3 py-1 text-xs font-semibold text-white hover:bg-[#2c3346] whitespace-nowrap"
                >
                  Selesai
                </button>
              </div>
            )}

            {/* Collapsible Bottom Control Dock (matching mpuskantor layout) */}
            <div className="pointer-events-none fixed bottom-3 inset-x-0 z-20 flex flex-col items-center px-3">
              <button
                type="button"
                onClick={() => setControlsOpen((v) => !v)}
                className="pointer-events-auto mb-1 inline-flex items-center gap-1 rounded-lg border border-[#cfc8b8] bg-[#fffcf5]/95 px-3 py-1 text-[11px] font-semibold text-[#1e2230] shadow hover:bg-white transition"
              >
                {controlsOpen ? (
                  <>
                    <ChevronDown className="w-3.5 h-3.5" />
                    Sembunyikan Kontrol
                  </>
                ) : (
                  <>
                    <ChevronUp className="w-3.5 h-3.5" />
                    Tampilkan Kontrol
                  </>
                )}
              </button>

              {controlsOpen && (
                <div className="pointer-events-auto max-w-[96vw] flex flex-col items-center gap-1.5 rounded-2xl border border-[#dfd8ca] bg-[#fffcf5]/96 backdrop-blur-md px-3 py-2.5 shadow-2xl text-[#1e2230]">
                  {/* Row 1: Mode Geser + Bangunan / Taman */}
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setLayoutMode((v) => !v)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition ${
                        layoutMode
                          ? "border-[#e8634a] bg-[#e8634a] text-white"
                          : "border-[#cfc8b8] bg-white text-[#1e2230] hover:bg-[#f3efe6]"
                      }`}
                    >
                      <Move className="h-3.5 w-3.5" />
                      {layoutMode ? "Mode Geser Aktif" : "Geser / Ubah Denah"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaletteOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#385747] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2c4438] whitespace-nowrap transition"
                    >
                      <Trees className="h-3.5 w-3.5" />
                      + Bangunan / Taman
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setLayoutMode(false);
                        officeRef.current?.summonMbg();
                        onNotify?.("Mobil MBG sedang menuju gerbang sekolah!");
                      }}
                      title="Panggil & arahkan kamera ke Mobil MBG (Makan Bergizi Gratis)"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#059669] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#047857] whitespace-nowrap transition"
                    >
                      <Truck className="h-3.5 w-3.5" />
                      Mobil MBG
                    </button>
                  </div>

                  {/* Row 2: Simulation Controls */}
                  <div className="flex flex-wrap items-center justify-center gap-1">
                    <button
                      type="button"
                      onClick={() => setPaused((p) => !p)}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap ${
                        paused
                          ? "border-[#1f2433] bg-[#1f2433] text-white"
                          : "border-[#cfc8b8] bg-white text-[#1e2230] hover:bg-[#f3efe6]"
                      }`}
                    >
                      {paused ? (
                        <Play className="h-3.5 w-3.5" />
                      ) : (
                        <Pause className="h-3.5 w-3.5" />
                      )}
                      {paused ? "Lanjut" : "Jeda"}
                    </button>
                    {(
                      [
                        { id: "routine", label: "Rutinitas", cutaway: true },
                        { id: "meeting", label: "Upacara", cutaway: false },
                        { id: "break", label: "Istirahat", cutaway: false },
                        { id: "work", label: "Kerja", cutaway: true },
                      ] as const
                    ).map((cmd) => (
                      <button
                        key={cmd.id}
                        type="button"
                        onClick={() => {
                          setSimCommand(cmd.id);
                          setManualRoofOverride("auto");
                          setAutoCutaway(cmd.cutaway);
                          setLayoutMode(false);
                        }}
                        className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap ${
                          simCommand === cmd.id
                            ? "border-[#385747] bg-[#e8f3ec] text-[#224733]"
                            : "border-[#cfc8b8] bg-white text-[#1e2230] hover:bg-[#f3efe6]"
                        }`}
                      >
                        {cmd.label}
                      </button>
                    ))}
                  </div>

                  {/* Row 3: Sky / Time Presets + Guru Lembur */}
                  <div
                    className="flex flex-wrap items-center justify-center gap-1"
                    role="group"
                    aria-label="Preset Suasana Langit"
                  >
                    {timeButtons.map((preset) => {
                      const isSelected = currentPeriod === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => setTimeMode(preset.id)}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                            isSelected
                              ? preset.activeCls
                              : "border-[#cfc8b8] bg-white text-[#1e2230] hover:bg-[#f3efe6]"
                          }`}
                        >
                          {preset.icon}
                          {preset.label}
                        </button>
                      );
                    })}
                    {!isSchoolWorkHours && (
                      <button
                        type="button"
                        onClick={() => {
                          const nextVal = !showTeachersAfterHours;
                          setShowTeachersAfterHours(nextVal);
                          if (!nextVal && cameraMode !== "free") {
                            setCameraMode("free");
                          }
                        }}
                        title="Atur apakah guru tetap muncul saat melewati jam kerja"
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                          showTeachersAfterHours
                            ? "border-[#385747] bg-[#e8f3ec] text-[#224733]"
                            : "border-[#8b3a2b] bg-[#fdeee9] text-[#8b3a2b]"
                        }`}
                      >
                        {showTeachersAfterHours ? (
                          <>
                            <UserCheck className="h-3.5 w-3.5" />
                            Guru Lembur
                          </>
                        ) : (
                          <>
                            <EyeOff className="h-3.5 w-3.5" />
                            Kampus Kosong
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  {/* Row 4: Roof, Labels, Ruang Guru, Tur 3D, Roster, Soal */}
                  <div className="flex flex-wrap items-center justify-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setManualRoofOverride((prev) => {
                          if (prev === "auto")
                            return transparentRoofs ? "solid" : "transparent";
                          return prev === "transparent" ? "solid" : "transparent";
                        });
                      }}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap ${
                        transparentRoofs
                          ? "border-[#2f4a6b] bg-[#eef4fa] text-[#1e354f]"
                          : "border-[#cfc8b8] bg-white text-[#1e2230] hover:bg-[#f3efe6]"
                      }`}
                    >
                      {transparentRoofs ? (
                        <Eye className="h-3.5 w-3.5" />
                      ) : (
                        <EyeOff className="h-3.5 w-3.5" />
                      )}
                      {transparentRoofs ? "Atap Transparan" : "Atap Penuh"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setHideLabels((v) => !v)}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap ${
                        hideLabels
                          ? "border-[#385747] bg-[#e8f3ec] text-[#224733]"
                          : "border-[#cfc8b8] bg-white text-[#1e2230] hover:bg-[#f3efe6]"
                      }`}
                    >
                      <Tag className="h-3.5 w-3.5" />
                      {hideLabels ? "Tampilkan Label" : "Sembunyikan Label"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAutoCutaway(true);
                        setManualRoofOverride("auto");
                        officeRef.current?.focusTeachersRoom();
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#cfc8b8] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1e2230] hover:bg-[#f3efe6] whitespace-nowrap"
                    >
                      <Building2 className="h-3.5 w-3.5" />
                      Ruang Guru
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setLayoutMode(false);
                        setAutoCutaway(false);
                        setManualRoofOverride("auto");
                        if (tourState.active) {
                          officeRef.current?.stopCampusTour();
                        } else {
                          officeRef.current?.startCampusTour();
                        }
                      }}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap ${
                        tourState.active
                          ? "border-[#385747] bg-[#385747] text-white"
                          : "border-[#cfc8b8] bg-white text-[#1e2230] hover:bg-[#f3efe6]"
                      }`}
                    >
                      <Compass className="h-3.5 w-3.5" />
                      {tourState.active ? "Stop Tur" : "Tur 3D"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void unlockSchoolBellAudio();
                        setRosterOpen(true);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#cfc8b8] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1e2230] hover:bg-[#f3efe6] whitespace-nowrap"
                    >
                      <CalendarDays className="h-3.5 w-3.5" />
                      Roster
                    </button>
                    <button
                      type="button"
                      onClick={handleOpenSoalWorkspace}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#cfc8b8] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1e2230] hover:bg-[#f3efe6] whitespace-nowrap"
                    >
                      <BookOpenCheck className="h-3.5 w-3.5" />
                      Soal
                    </button>
                  </div>

                  {/* Row 5: Rekap, Camera Controls, Denah, Pakaian, Kop, Review, Tugas */}
                  <div className="flex flex-wrap items-center justify-center gap-1">
                    <button
                      type="button"
                      onClick={() => setRekapOpen(true)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#cfc8b8] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1e2230] hover:bg-[#f3efe6] whitespace-nowrap"
                    >
                      <BarChart3 className="h-3.5 w-3.5" />
                      Rekap
                    </button>
                    <button
                      type="button"
                      onClick={() => officeRef.current?.zoomIn()}
                      aria-label="Perbesar kamera"
                      className="rounded-lg border border-[#cfc8b8] bg-white p-1.5 text-[#1e2230] hover:bg-[#f3efe6]"
                    >
                      <ZoomIn className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => officeRef.current?.zoomOut()}
                      aria-label="Perkecil kamera"
                      className="rounded-lg border border-[#cfc8b8] bg-white p-1.5 text-[#1e2230] hover:bg-[#f3efe6]"
                    >
                      <ZoomOut className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => officeRef.current?.rotateStep()}
                      aria-label="Putar kamera"
                      className="rounded-lg border border-[#cfc8b8] bg-white p-1.5 text-[#1e2230] hover:bg-[#f3efe6]"
                    >
                      <RotateCw className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAutoCutaway(false);
                        setManualRoofOverride("auto");
                        setSelectedTeacherId(null);
                        officeRef.current?.resetView();
                      }}
                      className="rounded-lg border border-[#cfc8b8] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1e2230] hover:bg-[#f3efe6] whitespace-nowrap"
                    >
                      Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditorOpen(true)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#cfc8b8] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1e2230] hover:bg-[#f3efe6] whitespace-nowrap"
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" />
                      Denah
                    </button>
                    <button
                      type="button"
                      onClick={() => setUniformOpen(true)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#cfc8b8] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1e2230] hover:bg-[#f3efe6] whitespace-nowrap"
                    >
                      <Shirt className="h-3.5 w-3.5" />
                      Pakaian
                    </button>
                    <button
                      type="button"
                      onClick={() => setKopOpen(true)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#cfc8b8] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1e2230] hover:bg-[#f3efe6] whitespace-nowrap"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      Kop
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setReviewTeacherId(selectedTeacherId);
                        setReviewOpen(true);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#385747] bg-[#e8f3ec] px-2.5 py-1.5 text-xs font-semibold text-[#224733] hover:bg-[#d8ebdf] whitespace-nowrap"
                    >
                      <ClipboardCheck className="h-3.5 w-3.5" />
                      Review
                    </button>
                    <button
                      type="button"
                      onClick={() => setArchiveOpen(true)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#cfc8b8] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1e2230] hover:bg-[#f3efe6] whitespace-nowrap"
                    >
                      <Layers className="h-3.5 w-3.5" />
                      Tugas
                    </button>
                  </div>
                </div>
              )}
            </div>
          </>
        ) : (
          <KecamatanDiorama3D
            schools={syncedSchools}
            activeSchoolId={activeSchoolId}
            campusItems={campusItems}
            teachers={teachers}
            canEditMap
            clockHour={clockHour}
            timeMode={timeMode}
            onChangeTimeMode={setTimeMode}
            onSelectSchool={(id) => setActiveSchoolId(id)}
            onEnterSchool3D={(id) => {
              setActiveSchoolId(id);
              setViewMode("sekolah");
            }}
            onSwitchToGoogleMaps={() => {
              onNotify?.(
                "Tampilan satelit Google Maps bersifat opsional. Gunakan mode Diorama 3D Kecamatan & Denah Sekolah 3D langsung tanpa kunci API."
              );
            }}
            onAssignSchoolSlot={handleAssignSchoolSlot}
            onSwapSchoolSlots={handleSwapSchoolSlots}
            onAddSchoolToBlock={handleAddSchoolToBlock}
          />
        )}
      </div>

      {/* Modals */}
      <FloorPlanEditorModal
        open={editorOpen}
        campusItems={campusItems}
        teachers={teachers}
        onClose={() => setEditorOpen(false)}
        onUpdateCampusItems={setCampusItems}
        onUpdateTeachers={setTeachers}
        onResetDefaults={handleResetDefaults}
      />

      <CampusPaletteModal
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onAddItem={handleAddCampusItem}
      />

      <UniformSettingsModal
        open={uniformOpen}
        uniformTeacher={uniformTeacher}
        uniformPjok={uniformPjok}
        onChange={(next) => {
          if (next.uniformTeacher !== undefined)
            setUniformTeacher(next.uniformTeacher);
          if (next.uniformPjok !== undefined) setUniformPjok(next.uniformPjok);
        }}
        onClose={() => setUniformOpen(false)}
      />

      <RosterBellModal
        open={rosterOpen}
        school={denahIdentity}
        teachers={teachers}
        campusItems={campusItems}
        roster={weeklyRoster}
        activeDay={activeDay}
        bellEnabled={bellEnabled}
        canEdit
        workStart={syncedSchools[0]?.workStart || "06:30"}
        workEnd={syncedSchools[0]?.workEnd || "16:00"}
        onChangeActiveDay={setActiveDay}
        onToggleBell={setBellEnabled}
        onUpdateRoster={setWeeklyRoster}
        onClose={() => setRosterOpen(false)}
      />

      <SchoolIdentityModal
        open={kopOpen}
        school={denahIdentity}
        onChange={setDenahIdentity}
        onClose={() => setKopOpen(false)}
      />

      <ComplianceDashboardModal
        open={rekapOpen}
        school={denahIdentity}
        teachers={teachers}
        tasks={tasks}
        onCreateTaskForTeacher={(teacherId) => {
          setRekapOpen(false);
          setReviewTeacherId(teacherId);
          setReviewOpen(true);
        }}
        onOpenReviewTeacher={(teacherId) => {
          setRekapOpen(false);
          setReviewTeacherId(teacherId);
          setReviewOpen(true);
        }}
        onOpenDocument={() => {
          setRekapOpen(false);
          setArchiveOpen(true);
        }}
        onFocusTeacher3D={handleFocusTeacher3D}
        onClose={() => setRekapOpen(false)}
      />

      <TeacherReviewModal
        open={reviewOpen}
        school={denahIdentity}
        teachers={teachers}
        campusItems={campusItems}
        tasks={tasks}
        reviewerName={denahIdentity.kepalaSekolah || "Kepala Sekolah"}
        canReview
        initialTeacherId={reviewTeacherId}
        onClose={() => setReviewOpen(false)}
        onApproveDone={handleApproveTask}
        onSaveReviewNote={handleSaveReviewNote}
        onRequestRevision={handleRequestRevision}
        onOpenDocument={() => {
          setReviewOpen(false);
          setArchiveOpen(true);
        }}
        onCreateTaskForTeacher={() => {
          setReviewOpen(false);
          setArchiveOpen(true);
        }}
        onFocusTeacher3D={handleFocusTeacher3D}
      />

      <TaskArchiveModal
        open={archiveOpen}
        tasks={tasks}
        teachers={teachers}
        school={denahIdentity}
        canCreateTask={false}
        canManageTask={() => true}
        onClose={() => setArchiveOpen(false)}
        onCreateNew={() => {
          setArchiveOpen(false);
          onBack();
        }}
        onStartTask={() => {
          onNotify?.("Gunakan menu Generator Perangkat Ajar di dashboard utama untuk menyusun dokumen AI.");
        }}
        onViewDocument={() => {
          onNotify?.("Gunakan tombol PDF A4 atau Word untuk membuka isi dokumen tugas.");
        }}
        onDeleteTask={handleDeleteTask}
      />
    </div>
  );
};
