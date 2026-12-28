import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Compass,
  Eye,
  EyeOff,
  Home,
  LayoutGrid,
  Map as MapIcon,
  Moon,
  Move,
  Plus,
  RotateCw,
  Sun,
  Sunrise,
  Sunset,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { IdentityImages, SchoolIdentity } from "../types";
import { safeImageDataUrl } from "../utils/sanitize";
import { CampusPaletteModal } from "./components/CampusPaletteModal";
import { FloorPlanEditorModal } from "./components/FloorPlanEditorModal";
import { KecamatanDiorama3D } from "./components/KecamatanDiorama3D";
import {
  SchoolOffice3D,
  SchoolOffice3DHandle,
  SimulationCommand,
  TourStateInfo,
} from "./components/SchoolOffice3D";
import { DEFAULT_WEEKLY_ROSTER } from "./data/defaultRoster";
import {
  DEFAULT_CAMPUS_ITEMS,
  DEFAULT_SCHOOL_INSTANCES,
  DEFAULT_TEACHERS,
  INITIAL_TASKS,
} from "./data/defaultSchool";
import {
  CameraMode,
  CampusCatalogEntry,
  CampusItem,
  SchoolInstance,
  TeacherProfile,
  TimeOfDayMode,
} from "./types/school";

interface DenahWorkspaceSectionProps {
  identity: SchoolIdentity;
  images: IdentityImages;
  onBack: () => void;
  onNotify?: (msg: string) => void;
}

const STORAGE_KEY = "lentera_denah_state_v1";

interface PersistedDenahState {
  campusItems?: CampusItem[];
  teachers?: TeacherProfile[];
  schools?: SchoolInstance[];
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
  const [schools, setSchools] = useState<SchoolInstance[]>(() => {
    const base =
      Array.isArray(initialState.schools) && initialState.schools.length > 0
        ? initialState.schools
        : DEFAULT_SCHOOL_INSTANCES;
    return base;
  });

  const [activeSchoolId, setActiveSchoolId] = useState<string>(
    () => schools[0]?.id || "school-1"
  );
  const [selectedTeacherId, setSelectedTeacherId] = useState<string | null>(null);
  const [selectedCampusItemId, setSelectedCampusItemId] = useState<string | null>(null);
  const [layoutMode, setLayoutMode] = useState(false);
  const [transparentRoofs, setTransparentRoofs] = useState(false);
  const [hideLabels, setHideLabels] = useState(false);
  const [timeMode, setTimeMode] = useState<TimeOfDayMode>("pagi");
  const [simCommand, setSimCommand] = useState<SimulationCommand>("routine");
  const [cameraMode, setCameraMode] = useState<CameraMode>("free");
  const [editorOpen, setEditorOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [tourState, setTourState] = useState<TourStateInfo>({
    active: false,
    label: "",
    index: 0,
    total: 0,
  });

  const officeRef = useRef<SchoolOffice3DHandle | null>(null);

  const realSchoolName = identity.sekolah.trim() || "SD NEGERI NUSANTARA 01";
  const clockHour = useMemo(() => timeModeToHour(timeMode), [timeMode]);

  // Sync primary school name & NPSN from LENTERA-GURU identity automatically
  const syncedSchools = useMemo(() => {
    return schools.map((s, idx) =>
      idx === 0
        ? {
            ...s,
            namaSekolah: identity.sekolah.trim() || s.namaSekolah,
            npsn: identity.npsn.trim() || s.npsn,
            alamat: identity.alamat.trim() || s.alamat,
          }
        : s
    );
  }, [schools, identity.sekolah, identity.npsn, identity.alamat]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ campusItems, teachers, schools })
      );
    } catch {
      // Ignore quota errors on restricted devices
    }
  }, [campusItems, teachers, schools]);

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
    onNotify?.(`"${newItem.label}" ditambahkan ke denah. Aktifkan geser untuk mengatur posisi.`);
  };

  const handleResetDefaults = () => {
    setCampusItems(DEFAULT_CAMPUS_ITEMS);
    setTeachers(DEFAULT_TEACHERS);
    setSchools(DEFAULT_SCHOOL_INSTANCES);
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

  const safeLogoKiri = safeImageDataUrl(images.logo_kiri);
  const safeLogoKanan = safeImageDataUrl(images.logo_kanan);

  const timeButtons: Array<{ id: TimeOfDayMode; label: string; icon: React.ReactNode }> = [
    { id: "pagi", label: "Pagi", icon: <Sunrise className="w-3.5 h-3.5" /> },
    { id: "siang", label: "Siang", icon: <Sun className="w-3.5 h-3.5" /> },
    { id: "sore", label: "Sore", icon: <Sunset className="w-3.5 h-3.5" /> },
    { id: "malam", label: "Malam", icon: <Moon className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="fixed inset-0 z-40 h-screen w-screen flex flex-col bg-[#081122] text-slate-100 overflow-hidden">
      {/* Unified Modern Dark Top Bar */}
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

        {/* Compact Time Switcher */}
        <div className="hidden lg:flex items-center gap-1 p-1 rounded-full bg-[#111e38] border border-white/10 shrink-0">
          {timeButtons.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTimeMode(t.id)}
              title={`Suasana ${t.label}`}
              className={`h-7 px-2.5 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 transition ${
                timeMode === t.id
                  ? "bg-amber-400 text-slate-950"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        {/* Right Quick Actions (School Mode) */}
        {viewMode === "sekolah" ? (
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="h-8 px-2.5 sm:px-3 rounded-full bg-emerald-500/20 border border-emerald-400/40 hover:bg-emerald-500/30 text-emerald-200 text-[11px] font-bold inline-flex items-center gap-1 transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Tambah Gedung</span>
            </button>
            <button
              type="button"
              onClick={() => setEditorOpen(true)}
              className="h-8 px-2.5 sm:px-3 rounded-full bg-white/10 border border-white/15 hover:bg-white/20 text-white text-[11px] font-semibold inline-flex items-center gap-1 transition"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Editor 2D</span>
            </button>
          </div>
        ) : (
          <div className="hidden sm:flex items-center text-[11px] text-emerald-200 font-semibold shrink-0 px-2">
            Klik gedung sekolah untuk masuk 3D
          </div>
        )}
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
              tasks={INITIAL_TASKS}
              selectedTeacherId={selectedTeacherId}
              selectedCampusItemId={selectedCampusItemId}
              layoutMode={layoutMode}
              transparentRoofs={transparentRoofs}
              hideLabels={hideLabels}
              clockHour={clockHour}
              activeDay="Senin"
              weeklyRoster={DEFAULT_WEEKLY_ROSTER}
              cameraMode={cameraMode}
              paused={false}
              simCommand={simCommand}
              studentCount={24}
              studentsVisible
              teachersVisible
              uniformTeacher="auto"
              uniformPjok="pjok"
              logoDinasUrl={safeLogoKiri}
              logoSekolahUrl={safeLogoKanan}
              onSelectTeacher={setSelectedTeacherId}
              onSelectCampusItem={setSelectedCampusItemId}
              onMoveCampusItem={handleMoveCampusItem}
              onOpenTask={() => undefined}
              onOpenTeacherTaskModal={() => undefined}
              onExitFollow={() => setCameraMode("free")}
              onTourStateChange={setTourState}
            />

            {/* Floating Bottom Toolbar for Denah Sekolah 3D */}
            <div className="pointer-events-none fixed bottom-4 inset-x-0 z-20 flex justify-center px-3">
              <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 px-3 py-2 rounded-2xl bg-[#0a1428]/88 backdrop-blur-xl border border-white/15 shadow-2xl">
                <button
                  type="button"
                  onClick={() => setLayoutMode((v) => !v)}
                  className={`h-8 px-3 rounded-xl text-[11px] font-bold inline-flex items-center gap-1.5 transition ${
                    layoutMode
                      ? "bg-amber-400 text-slate-950"
                      : "bg-white/10 text-white hover:bg-white/20"
                  }`}
                >
                  <Move className="w-3.5 h-3.5" />
                  <span>{layoutMode ? "Selesai Geser" : "Geser Gedung"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTransparentRoofs((v) => !v)}
                  className={`h-8 px-3 rounded-xl text-[11px] font-semibold inline-flex items-center gap-1.5 transition ${
                    transparentRoofs
                      ? "bg-sky-500 text-white"
                      : "bg-white/10 text-slate-200 hover:bg-white/20"
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Atap</span>
                </button>
                <button
                  type="button"
                  onClick={() => setHideLabels((v) => !v)}
                  className="h-8 px-3 rounded-xl bg-white/10 text-slate-200 hover:bg-white/20 text-[11px] font-semibold inline-flex items-center gap-1.5 transition"
                >
                  {hideLabels ? (
                    <EyeOff className="w-3.5 h-3.5" />
                  ) : (
                    <Eye className="w-3.5 h-3.5" />
                  )}
                  <span>Label</span>
                </button>
                <select
                  aria-label="Aktivitas simulasi sekolah"
                  value={simCommand}
                  onChange={(e) => setSimCommand(e.target.value as SimulationCommand)}
                  className="h-8 px-2.5 rounded-xl bg-[#132140] border border-white/15 text-[11px] font-semibold text-white focus:outline-none"
                >
                  <option value="routine">Rutinitas</option>
                  <option value="work">Belajar / Kerja</option>
                  <option value="meeting">Rapat Guru</option>
                  <option value="break">Istirahat</option>
                </select>
                <button
                  type="button"
                  onClick={() =>
                    tourState.active
                      ? officeRef.current?.stopCampusTour()
                      : officeRef.current?.startCampusTour()
                  }
                  className={`h-8 px-3 rounded-xl text-[11px] font-bold inline-flex items-center gap-1.5 transition ${
                    tourState.active
                      ? "bg-rose-500 text-white"
                      : "bg-indigo-500/30 border border-indigo-400/40 text-indigo-100 hover:bg-indigo-500/45"
                  }`}
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>{tourState.active ? "Stop Tur" : "Tur Kampus"}</span>
                </button>
                <div className="hidden sm:flex items-center gap-1 pl-1 border-l border-white/15">
                  <button
                    type="button"
                    onClick={() => officeRef.current?.zoomIn()}
                    className="h-8 w-8 rounded-xl bg-white/10 hover:bg-white/20 grid place-items-center text-white"
                    title="Perbesar"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => officeRef.current?.zoomOut()}
                    className="h-8 w-8 rounded-xl bg-white/10 hover:bg-white/20 grid place-items-center text-white"
                    title="Perkecil"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => officeRef.current?.rotateStep()}
                    className="h-8 w-8 rounded-xl bg-white/10 hover:bg-white/20 grid place-items-center text-white"
                    title="Putar 45°"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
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

      {/* 2D Floor Plan Editor Modal */}
      <FloorPlanEditorModal
        open={editorOpen}
        campusItems={campusItems}
        teachers={teachers}
        onClose={() => setEditorOpen(false)}
        onUpdateCampusItems={setCampusItems}
        onUpdateTeachers={setTeachers}
        onResetDefaults={handleResetDefaults}
      />

      {/* Building & Facility Catalog Modal */}
      <CampusPaletteModal
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onAddItem={handleAddCampusItem}
      />
    </div>
  );
};
