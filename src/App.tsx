import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity,
  Archive,
  ArrowLeft,
  BarChart3,
  BookOpen,
  Box,
  Building2,
  Camera,
  ClipboardList,
  Edit3,
  FileSpreadsheet,
  FileText,
  HardDrive,
  KeyRound,
  Layers,
  LogOut,
  Menu,
  MonitorCheck,
  MonitorPlay,
  NotebookPen,
  Presentation,
  School,
  Settings,
  ShieldCheck,
  Timer,
  Users,
  Wand2,
  X,
} from "lucide-react";
import {
  DEFAULT_IDENTITY,
  DEFAULT_SELECTED_DOCS,
  DEFAULT_STAMP_POS,
  DOC_DEFINITIONS,
  LEARNING_MODELS,
  MAPEL_LIST,
  SD_MAPEL_LIST,
  SOAL_EXAM_TYPES,
  STORAGE_KEYS,
  faseOf,
  sdFaseOf,
} from "./constants";
import { ApiKeyTutorialModal } from "./components/ApiKeyTutorialModal";
import { AppTutorialModal } from "./components/AppTutorialModal";
import { DashboardSection } from "./components/DashboardSection";
import { DocumentPaper } from "./components/DocumentPaper";
import { DraftsSection } from "./components/DraftsSection";
import { DriveSettingsSection } from "./components/DriveSettingsSection";
import { GeneratorSection } from "./components/GeneratorSection";
import { IdentitySection } from "./components/IdentitySection";
import { LenteraBrand } from "./components/LenteraBrand";
import { LoginScreen } from "./components/LoginScreen";
import { MateriEditorSection } from "./components/MateriEditorSection";
import { MateriLabGallerySection } from "./components/MateriLabGallerySection";
import { MateriPresenter } from "./components/MateriPresenter";
import { MateriStudioSection } from "./components/MateriStudioSection";
import { RefleksiSubView, RefleksiWorkspaceSection } from "./components/RefleksiWorkspaceSection";
import { RefleksiPrintPayload } from "./utils/refleksi";
import { ResultsSection } from "./components/ResultsSection";
import { SoalArchiveSection } from "./components/SoalArchiveSection";
import { SoalCbtPlayer } from "./components/SoalCbtPlayer";
import { SoalExamConfigSection } from "./components/SoalExamConfigSection";
import { SoalGeneratorSection } from "./components/SoalGeneratorSection";
import { SoalMonitorSection } from "./components/SoalMonitorSection";
import { SoalDocTab, SoalResultsSection } from "./components/SoalResultsSection";
import { SoalRekapSection } from "./components/SoalRekapSection";
import { SoalStudentsSection } from "./components/SoalStudentsSection";
import { KepsekSubView, KepsekWorkspaceSection } from "./components/KepsekWorkspaceSection";
import { PjokNilaiTab, PjokWorkspaceSection } from "./components/PjokWorkspaceSection";
import { PjokLapanganFullScreen } from "./components/PjokLapanganFullScreen";
import {
  clearLegacyPjokIntroFlag,
  PjokIntroOverlay,
} from "./components/PjokIntroOverlay";
import type { SportId } from "./pjok2/types/pjok";
import { StudentPortal } from "./components/StudentPortal";
import { SuperAdminSection } from "./components/SuperAdminSection";
import { KotaGame3DView } from "./game/KotaGame3DView";
import { DenahWorkspaceSection } from "./denah/DenahWorkspaceSection";
import { fetchMyStaffProfile, fetchSchoolSharedIdentity } from "./utils/staffSync";
import {
  AppSection,
  CbtExamPacket,
  CbtSettings,
  DocLength,
  DraftRecord,
  EngineMode,
  GeneratedDoc,
  GeneratorParams,
  GoogleUserProfile,
  IdentityImages,
  ImageSlotKey,
  JadwalRow,
  Jenjang,
  MateriLabId,
  MateriPackage,
  MateriParams,
  MateriSlide,
  SchoolIdentity,
  ServerAiSettings,
  SoalAttemptRecord,
  SoalExamType,
  SoalPackage,
  SoalParams,
  SoalQuestion,
  StampPosition,
  StudentRecord,
  ToastMessage,
} from "./types";
import {
  buildCustomWordDocumentHtml,
  buildExportDocumentHtml,
  buildJadwalHtml,
  buildSystemPrompt,
  downloadWordFile,
} from "./utils/export";
import { loadGlobalEngineMode } from "./utils/allowedUsers";
import {
  checkUserAccess,
  clearCachedAccessToken,
  getFirebaseIdToken,
  initGoogleAuth,
  signInWithGoogleDrive,
  signOutGoogle,
} from "./utils/googleAuth";
import { DriveAuthError, DriveNotReadyError, saveDocumentWithAutoDrive } from "./utils/schoolDrive";
import { downloadStructuredZip, ZipEntryItem } from "./utils/zipExport";
import {
  loginWithUsernamePassword,
  logoutLocalSession,
  restoreLocalSession,
} from "./utils/localAuth";
import {
  isFirebaseLoginFallbackCode,
  signInWithUsernameFirebase,
} from "./utils/firebaseStaff";
import {
  copyTextSafe,
  safeImageDataUrl,
  sanitizeDocHtml,
  sanitizeFileName,
} from "./utils/sanitize";
import {
  buildKisiKisiHtml,
  buildKunciPenskoranHtml,
  buildNaskahSoalHtml,
  buildSoalPrompts,
  getExamMeta,
  getSoalDocTitle,
  getTotalSoalCount,
  parseSoalJsonResponse,
} from "./utils/soal";
import { getCbtSettings } from "./utils/cbt";
import { saveSoalResult } from "./utils/soalResults";
import { parseImportedSoalFile } from "./utils/soalTransfer";
import {
  buildAnimatedSvgPrompt,
  buildMateriPrompts,
  createSampleStandalonePackage,
  parseMateriJsonResponse,
} from "./utils/materi";
import { sanitizeAnimatedSvg } from "./utils/svgSanitize";
import {
  computePjokScore,
  getPjokPredikat,
  PJOK_MAPEL_LABEL,
  PjokRubricSheet,
  PjokSubView,
  PjokTopicItem,
} from "./utils/pjok";
import {
  getKepsekDefaultOrientation,
  KepsekExcelTemplate,
  KepsekPrintLayout,
  KepsekSavedDoc,
} from "./utils/kepsek";

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function safeLoadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const LAST_SECTION_KEY = "lentera_last_section_v1";
const LAST_PJOK_SPORT_KEY = "lentera_last_pjok_sport_v1";

const PERSISTABLE_SECTIONS = new Set<AppSection>([
  "dashboard",
  "identitas",
  "generator",
  "hasil",
  "draft",
  "drive",
  "admin",
  "soal",
  "soal_hasil",
  "soal_siswa",
  "soal_ujian",
  "soal_pantau",
  "soal_rekap",
  "soal_arsip",
  "materi",
  "materi_edit",
  "materi_lab",
  "game",
  "denah",
  "pjok",
  "pjok_lapangan",
  "pjok_lab",
  "pjok_slide",
  "pjok_postur",
  "pjok_timer",
  "pjok_nilai",
  "kepsek",
  "kepsek_excel",
  "kepsek_arsip",
  "refleksi",
  "refleksi_arsip",
]);

function normalizeSectionForStorage(sec: AppSection): AppSection {
  if (sec === "materi_present") return "materi";
  if (sec === "soal_cbt") return "soal_ujian";
  return PERSISTABLE_SECTIONS.has(sec) ? sec : "dashboard";
}

function loadSavedSection(): AppSection {
  try {
    const raw = localStorage.getItem(LAST_SECTION_KEY) as AppSection | null;
    if (raw && PERSISTABLE_SECTIONS.has(raw)) {
      return raw;
    }
  } catch {
    // Ignore storage errors
  }
  return "dashboard";
}

function saveLastSection(sec: AppSection): void {
  try {
    localStorage.setItem(LAST_SECTION_KEY, normalizeSectionForStorage(sec));
  } catch {
    // Ignore storage errors
  }
}

const VALID_PJOK_SPORTS = new Set<SportId>([
  "bola_voli",
  "sepak_bola",
  "bola_basket",
  "bulu_tangkis",
  "atletik",
  "senam_lantai",
]);

function loadSavedPjokSport(): SportId {
  try {
    const raw = localStorage.getItem(LAST_PJOK_SPORT_KEY) as SportId | null;
    if (raw && VALID_PJOK_SPORTS.has(raw)) return raw;
  } catch {
    // Ignore storage errors
  }
  return "bola_voli";
}

function isPjokSection(sec: AppSection): boolean {
  return (
    sec === "pjok" ||
    sec === "pjok_lapangan" ||
    sec === "pjok_lab" ||
    sec === "pjok_slide" ||
    sec === "pjok_postur" ||
    sec === "pjok_timer" ||
    sec === "pjok_nilai"
  );
}

export default function App() {
  // Auth state (Google Drive token & local session token strictly kept in JS/React memory)
  const [authChecking, setAuthChecking] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [signingInLocal, setSigningInLocal] = useState(false);
  const [authNotice, setAuthNotice] = useState("");
  const [googleUser, setGoogleUser] = useState<GoogleUserProfile | null>(null);
  const [accessToken, setAccessToken] = useState<string>("");
  const [localToken, setLocalToken] = useState<string>("");
  const [studentPortalOpen, setStudentPortalOpen] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    const params = new URLSearchParams(window.location.search);
    return (
      params.get("siswa") === "1" ||
      params.get("mode") === "siswa" ||
      window.location.pathname.replace(/\/+$/, "") === "/siswa"
    );
  });
  const [gameJoinOpen, setGameJoinOpen] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    const params = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    return Boolean(params.get("room") || hashParams.get("room"));
  });
  const authProviderRef = useRef<"google" | "local" | null>(null);

  useEffect(() => {
    authProviderRef.current = googleUser?.provider || null;
  }, [googleUser]);

  // Server AI configuration (no API keys exposed)
  const [aiSettings, setAiSettings] = useState<ServerAiSettings>({
    engineMode: "auto",
    geminiReady: false,
    groqReady: false,
  });

  // Navigation & mobile drawer (persisted across page refresh)
  const [section, setSection] = useState<AppSection>(() => loadSavedSection());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [pjokLapanganSport, setPjokLapanganSport] = useState<SportId>(() => loadSavedPjokSport());
  const [pjokLapanganReturn, setPjokLapanganReturn] = useState<AppSection>("pjok");
  const [pjokSlideEditorOpen, setPjokSlideEditorOpen] = useState(false);
  const [pjokNilaiTab, setPjokNilaiTab] = useState<PjokNilaiTab>("rubrik");
  const [pjokSoalResultOpen, setPjokSoalResultOpen] = useState(false);
  const [pjokIntroSeen, setPjokIntroSeen] = useState<boolean>(false);
  const [apiKeyTutorialOpen, setApiKeyTutorialOpen] = useState<boolean>(false);
  const [appTutorialOpen, setAppTutorialOpen] = useState<boolean>(false);
  const prevSectionRef = useRef<AppSection>(section);

  const handlePjokIntroDone = useCallback(() => {
    clearLegacyPjokIntroFlag();
    setPjokIntroSeen(true);
  }, []);

  // Replay intro whenever entering Khusus PJOK from another workspace (not when switching sub-views inside PJOK)
  useEffect(() => {
    const prev = prevSectionRef.current;
    prevSectionRef.current = section;
    if (isPjokSection(section) && !isPjokSection(prev)) {
      setPjokIntroSeen(false);
    }
  }, [section]);

  // Identity, images, stamp tuner
  const [identity, setIdentity] = useState<SchoolIdentity>(DEFAULT_IDENTITY);
  const [images, setImages] = useState<IdentityImages>({});
  const [stampPos, setStampPos] = useState<StampPosition>(DEFAULT_STAMP_POS);

  // Generator form state
  const [jenjang, setJenjang] = useState<Jenjang>("SD");
  const [kelas, setKelas] = useState<number>(4);
  const [mapelSelect, setMapelSelect] = useState<string>(MAPEL_LIST[7]); // Matematika default
  const [mapelLain, setMapelLain] = useState("");
  const [elemen, setElemen] = useState("");
  const [materi, setMateri] = useState("");
  const [subTema, setSubTema] = useState("");
  const [waktu, setWaktu] = useState("2 x 35 menit");
  const [pertemuan, setPertemuan] = useState("2");
  const [model, setModel] = useState(LEARNING_MODELS[0]);
  const [catatan, setCatatan] = useState("");
  const [aiModel, setAiModel] = useState("");
  const [length, setLength] = useState<DocLength>("sedang");
  const [selectedDocs, setSelectedDocs] = useState<Set<string>>(
    () => new Set(DEFAULT_SELECTED_DOCS)
  );
  const [jadwalRows, setJadwalRows] = useState<JadwalRow[]>([
    { hari: "Senin", jam: "07.30 - 08.40", kelas: "IV-A", mapel: "" },
    { hari: "Rabu", jam: "09.00 - 10.10", kelas: "IV-B", mapel: "" },
  ]);

  // Generated documents & progress
  const [docs, setDocs] = useState<Record<string, GeneratedDoc>>({});
  const [currentDocId, setCurrentDocId] = useState<string>("cp");
  const [lastParams, setLastParams] = useState<GeneratorParams | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [progressText, setProgressText] = useState(
    "Siap. Pilih dokumen lalu tekan Generate dengan AI."
  );
  const [progressPercent, setProgressPercent] = useState(0);
  const abortRef = useRef<AbortController | null>(null);

  // Export & Drive state
  const [driveSaving, setDriveSaving] = useState<"none" | "single" | "all">("none");
  const [driveLinks, setDriveLinks] = useState<{ fileUrl: string; folderUrl: string } | null>(null);
  const [printDocIds, setPrintDocIds] = useState<string[]>([]);
  const [landscapeMap, setLandscapeMap] = useState<Record<string, boolean>>({});

  // Drafts & UI feedback
  const [drafts, setDrafts] = useState<DraftRecord[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [editSavedIndicator, setEditSavedIndicator] = useState(false);
  const editTimerRef = useRef<number | null>(null);

  // Bank Soal state
  const [soalMapelSelect, setSoalMapelSelect] = useState<string>(SD_MAPEL_LIST[2]); // Matematika
  const [soalMapelLain, setSoalMapelLain] = useState("");
  const [soalParams, setSoalParams] = useState<SoalParams>(() => {
    const sts = SOAL_EXAM_TYPES[1];
    return {
      kelas: 4,
      fase: sdFaseOf(4),
      mapel: SD_MAPEL_LIST[2],
      materi: "",
      examType: sts.id,
      difficulty: "campuran",
      durationMinutes: sts.defaultDuration,
      countPg: sts.defaults.pg,
      countPgKompleks: sts.defaults.pgKompleks,
      countBenarSalah: sts.defaults.bs,
      countIsian: sts.defaults.isian,
      countUraian: sts.defaults.uraian,
      catatan: "",
      aiModel: "",
    };
  });
  const [currentSoalPkg, setCurrentSoalPkg] = useState<SoalPackage | null>(null);
  const [soalArchive, setSoalArchive] = useState<SoalPackage[]>([]);
  const [isGeneratingSoal, setIsGeneratingSoal] = useState(false);
  const [soalDriveSaving, setSoalDriveSaving] = useState(false);
  const [soalDriveLinks, setSoalDriveLinks] = useState<{
    fileUrl: string;
    folderUrl: string;
  } | null>(null);
  const [soalPrintTab, setSoalPrintTab] = useState<SoalDocTab | null>(null);
  const [cbtSettings, setCbtSettings] = useState<CbtSettings | null>(null);
  const [cbtPreviewPkg, setCbtPreviewPkg] = useState<SoalPackage | null>(null);
  const [cardPrintStudents, setCardPrintStudents] = useState<StudentRecord[]>([]);
  const [pjokPrintSheet, setPjokPrintSheet] = useState<PjokRubricSheet | null>(null);
  const [kepsekPrintDoc, setKepsekPrintDoc] = useState<KepsekSavedDoc | null>(null);
  const [kepsekPrintExcel, setKepsekPrintExcel] = useState<{
    template: KepsekExcelTemplate;
    rows: string[][];
    paperSize: "a4" | "f4";
    orientation: "portrait" | "landscape";
  } | null>(null);
  const [refleksiPrintPayload, setRefleksiPrintPayload] = useState<RefleksiPrintPayload | null>(null);
  const presentReturnSectionRef = useRef<AppSection | null>(null);

  // Materi Interaktif state
  const [materiMapelSelect, setMateriMapelSelect] = useState<string>(SD_MAPEL_LIST[3]); // IPAS default
  const [materiMapelLain, setMateriMapelLain] = useState("");
  const [materiParams, setMateriParams] = useState<MateriParams>(() => ({
    kelas: 5,
    fase: sdFaseOf(5),
    mapel: SD_MAPEL_LIST[3],
    topik: "",
    slideCount: 7,
    detailMode: "lengkap",
    avatarStyle: "bu_guru",
    catatan: "",
    aiModel: "",
  }));
  const [materiArchive, setMateriArchive] = useState<MateriPackage[]>([]);
  const [currentMateriPkg, setCurrentMateriPkg] = useState<MateriPackage | null>(null);
  const [presentMateriPkg, setPresentMateriPkg] = useState<MateriPackage | null>(null);
  const [selectedLabGallery, setSelectedLabGallery] = useState<Exclude<MateriLabId, "none">>("tata_surya");
  const [isGeneratingMateri, setIsGeneratingMateri] = useState(false);

  const imagesRef = useRef<IdentityImages>({});
  const stampPosRef = useRef<StampPosition>(DEFAULT_STAMP_POS);

  useEffect(() => {
    imagesRef.current = images;
  }, [images]);

  useEffect(() => {
    stampPosRef.current = stampPos;
  }, [stampPos]);

  const notify = useCallback((text: string, type: ToastMessage["type"] = "success") => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-3), { id, text, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  // Safe localStorage persistence with clear quota error warning
  const persistIdentity = useCallback(
    (nextId: SchoolIdentity, nextImgs: IdentityImages, nextPos: StampPosition, silent = true) => {
      try {
        localStorage.setItem(
          STORAGE_KEYS.identity,
          JSON.stringify({ identity: nextId, images: nextImgs, stampPos: nextPos })
        );
        if (!silent) notify("Identitas sekolah berhasil disimpan.", "success");
      } catch {
        notify(
          "Penyimpanan browser penuh. Perkecil ukuran gambar logo atau hapus draft lama.",
          "error"
        );
      }
    },
    [notify]
  );

  const persistCurrentDocs = useCallback(
    (
      nextDocs: Record<string, GeneratedDoc>,
      nextCurrent: string,
      nextParams: GeneratorParams | null
    ) => {
      try {
        localStorage.setItem(
          STORAGE_KEYS.current,
          JSON.stringify({ docs: nextDocs, current: nextCurrent, lastParams: nextParams })
        );
      } catch {
        notify(
          "Penyimpanan sementara penuh. Pertimbangkan menyimpan atau menghapus draft lama.",
          "error"
        );
      }
    },
    [notify]
  );

  const applyGoogleSession = useCallback(
    (
      user: { uid: string; email: string | null; displayName: string | null; photoURL: string | null },
      tokenValue: string,
      role: GoogleUserProfile["role"],
      resolvedName: string,
      schoolId?: string,
      schoolName?: string,
      resolvedProvider: "google" | "local" = "google",
      resolvedUsername?: string
    ) => {
      const profile: GoogleUserProfile = {
        uid: user.uid,
        email: resolvedProvider === "local" ? "" : (user.email || "").trim().toLowerCase(),
        username: resolvedUsername,
        displayName: resolvedName || user.displayName || "",
        photoURL: resolvedProvider === "local" ? "" : user.photoURL || "",
        role,
        schoolId: schoolId || "",
        schoolName: schoolName || "",
        provider: resolvedProvider,
      };
      setLocalToken("");
      setGoogleUser(profile);
      setAccessToken(resolvedProvider === "local" ? "" : tokenValue);
      setAuthNotice("");
      setIdentity((prev) => {
        if (!prev.guru && profile.displayName) {
          const updated = { ...prev, guru: profile.displayName };
          persistIdentity(updated, imagesRef.current, stampPosRef.current, true);
          return updated;
        }
        return prev;
      });
      if (resolvedProvider === "google") {
        void loadGlobalEngineMode().then((mode) => {
          if (mode) {
            setAiSettings((prev) => ({ ...prev, engineMode: mode }));
          }
        });
      }
    },
    [persistIdentity]
  );

  const verifyAndApplyUser = useCallback(
    async (
      user: Parameters<typeof checkUserAccess>[0],
      freshToken: string
    ): Promise<boolean> => {
      try {
        const access = await checkUserAccess(user);
        if (!access.allowed) {
          await signOutGoogle().catch(() => {});
          setGoogleUser(null);
          setAccessToken("");
          const msg =
            access.reason ||
            "Email Google Anda belum terdaftar. Hubungi SuperAdmin sekolah untuk mendapatkan akses.";
          setAuthNotice(msg);
          notify(msg, "error");
          return false;
        }
        applyGoogleSession(
          user,
          freshToken,
          access.role,
          access.displayName,
          access.schoolId,
          access.schoolName,
          access.provider || "google",
          access.username
        );
        return true;
      } catch {
        await signOutGoogle().catch(() => {});
        setGoogleUser(null);
        setAccessToken("");
        const msg = "Gagal memeriksa izin akses akun Anda. Silakan coba masuk kembali.";
        setAuthNotice(msg);
        notify(msg, "error");
        return false;
      }
    },
    [applyGoogleSession, notify]
  );

  const handleAuthExpired = useCallback(
    (message = "Sesi login Anda berakhir. Silakan masuk kembali.") => {
      abortRef.current?.abort();
      clearCachedAccessToken();
      setAccessToken("");
      setLocalToken("");
      setGoogleUser(null);
      setAuthNotice(message);
      setMobileMenuOpen(false);
      notify(message, "info");
    },
    [notify]
  );

  const getAuthToken = useCallback(async (): Promise<string | null> => {
    if (localToken && localToken.startsWith("pa_loc_")) {
      return localToken;
    }
    return await getFirebaseIdToken();
  }, [localToken]);

  // Initial load: local identity/drafts/jadwal + server AI config + Firebase Auth listener
  useEffect(() => {
    const savedIdentity = safeLoadJson<{
      identity?: Partial<SchoolIdentity>;
      images?: IdentityImages;
      stampPos?: Partial<StampPosition>;
    }>(STORAGE_KEYS.identity, {});

    if (savedIdentity.identity) {
      setIdentity({ ...DEFAULT_IDENTITY, ...savedIdentity.identity });
    }
    if (savedIdentity.images) {
      setImages(savedIdentity.images);
    }
    if (savedIdentity.stampPos) {
      setStampPos({ ...DEFAULT_STAMP_POS, ...savedIdentity.stampPos });
    }

    const savedJadwal = safeLoadJson<JadwalRow[] | null>(STORAGE_KEYS.jadwal, null);
    if (Array.isArray(savedJadwal) && savedJadwal.length > 0) {
      setJadwalRows(savedJadwal);
    }

    const savedDrafts = safeLoadJson<DraftRecord[]>(STORAGE_KEYS.drafts, []);
    if (Array.isArray(savedDrafts)) {
      setDrafts(savedDrafts);
    }

    const savedSoalArchive = safeLoadJson<SoalPackage[]>(STORAGE_KEYS.soalArchive, []);
    if (Array.isArray(savedSoalArchive)) {
      setSoalArchive(savedSoalArchive);
    }

    const savedSoalCurrent = safeLoadJson<SoalPackage | null>(STORAGE_KEYS.soalCurrent, null);
    if (savedSoalCurrent && Array.isArray(savedSoalCurrent.questions)) {
      setCurrentSoalPkg(savedSoalCurrent);
    }

    const savedMateriArchive = safeLoadJson<MateriPackage[]>(STORAGE_KEYS.materiArchive, []);
    if (Array.isArray(savedMateriArchive)) {
      setMateriArchive(savedMateriArchive);
    }

    const savedMateriCurrent = safeLoadJson<MateriPackage | null>(STORAGE_KEYS.materiCurrent, null);
    if (savedMateriCurrent && Array.isArray(savedMateriCurrent.slides)) {
      setCurrentMateriPkg(savedMateriCurrent);
    }

    const savedCurrent = safeLoadJson<{
      docs?: Record<string, GeneratedDoc>;
      current?: string;
      lastParams?: GeneratorParams | null;
    } | null>(STORAGE_KEYS.current, null);

    if (savedCurrent?.docs && Object.keys(savedCurrent.docs).length > 0) {
      const cleanedDocs: Record<string, GeneratedDoc> = {};
      for (const [k, v] of Object.entries(savedCurrent.docs)) {
        cleanedDocs[k] = {
          ...v,
          status: v.status === "run" || v.status === "wait" ? (v.html ? "done" : "err") : v.status,
          html: v.html ? sanitizeDocHtml(v.html) : "",
        };
      }
      setDocs(cleanedDocs);
      const firstKey = Object.keys(cleanedDocs)[0];
      setCurrentDocId(
        savedCurrent.current && cleanedDocs[savedCurrent.current] ? savedCurrent.current : firstKey
      );
      setLastParams(savedCurrent.lastParams || null);
    }

    fetch("/api/config")
      .then((res) => res.json())
      .then((data) => {
        if (data?.ok) {
          setAiSettings({
            engineMode: (data.engineMode as EngineMode) || "auto",
            geminiReady: Boolean(data.aiConfigured?.gemini),
            groqReady: Boolean(data.aiConfigured?.groq),
          });
        }
      })
      .catch(() => {
        notify("Gagal memuat status server AI.", "error");
      });

    let cancelled = false;
    let localRestoreDone = false;
    let firebaseAuthDone = false;
    let localRestored = false;

    const finishAuthCheckIfReady = () => {
      if (cancelled) return;
      if (localRestoreDone && (firebaseAuthDone || localRestored)) {
        setAuthChecking(false);
      }
    };

    void restoreLocalSession().then((restored) => {
      if (cancelled) return;
      localRestoreDone = true;
      if (restored) {
        localRestored = true;
        authProviderRef.current = "local";
        setAccessToken("");
        setLocalToken(restored.token);
        setGoogleUser(restored.user);
      }
      finishAuthCheckIfReady();
    });

    const unsubscribe = initGoogleAuth(
      (user, freshToken) => {
        if (cancelled) return;
        firebaseAuthDone = true;
        if (authProviderRef.current === "local" || localRestored) {
          if (freshToken) setAccessToken(freshToken);
          finishAuthCheckIfReady();
          return;
        }
        void verifyAndApplyUser(user, freshToken).finally(() => {
          finishAuthCheckIfReady();
        });
      },
      () => {
        if (cancelled) return;
        firebaseAuthDone = true;
        if (authProviderRef.current !== "local" && !localRestored) {
          setGoogleUser(null);
          setAccessToken("");
        }
        finishAuthCheckIfReady();
      }
    );

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [verifyAndApplyUser, notify]);

  // Persist active section & PJOK court sport across page refreshes
  useEffect(() => {
    saveLastSection(section);
  }, [section]);

  useEffect(() => {
    try {
      localStorage.setItem(LAST_PJOK_SPORT_KEY, pjokLapanganSport);
    } catch {
      // Ignore storage errors
    }
  }, [pjokLapanganSport]);

  // Redirect away from admin section if restored user does not have admin privileges
  useEffect(() => {
    if (
      googleUser &&
      section === "admin" &&
      googleUser.role !== "superadmin" &&
      googleUser.role !== "admin_sekolah"
    ) {
      setSection("dashboard");
    }
  }, [googleUser, section]);

  // Load CBT settings on demand when entering Bank Soal workspace
  useEffect(() => {
    const active = Boolean(googleUser);
    const inSoal =
      section === "soal" ||
      section === "soal_hasil" ||
      section === "soal_ujian" ||
      section === "soal_pantau" ||
      section === "soal_cbt" ||
      section === "soal_siswa" ||
      section === "soal_rekap" ||
      section === "soal_arsip";
    if (!active || !inSoal || cbtSettings) return;
    let cancelled = false;
    void (async () => {
      try {
        const token = await getAuthToken();
        if (!token || cancelled) return;
        const loaded = await getCbtSettings(token);
        if (!cancelled) setCbtSettings(loaded);
      } catch {
        // Silent; SoalExamConfigSection surfaces errors explicitly when opened
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [googleUser, localToken, accessToken, section, cbtSettings, getAuthToken]);

  // Live online/offline presence heartbeat (30s interval while tab is open, even when idle)
  const latestAuthTokenRef = useRef<string>("");
  useEffect(() => {
    if (!googleUser) {
      latestAuthTokenRef.current = "";
      return;
    }

    let cancelled = false;
    let inFlight = false;

    const sendHeartbeat = async () => {
      if (cancelled || inFlight) return;
      inFlight = true;
      try {
        const token = await getAuthToken();
        if (!token || cancelled) return;
        latestAuthTokenRef.current = token;
        await fetch("/api/presence/heartbeat", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: "{}",
        });
      } catch {
        // Silent retry on next interval
      } finally {
        inFlight = false;
      }
    };

    const sendOfflineBeacon = () => {
      const token = latestAuthTokenRef.current;
      if (!token) return;
      try {
        void fetch("/api/presence/offline", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: "{}",
          keepalive: true,
        });
      } catch {
        // Ignore unload errors
      }
    };

    void sendHeartbeat();
    const timer = window.setInterval(() => {
      void sendHeartbeat();
    }, 30_000);

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void sendHeartbeat();
      }
    };

    window.addEventListener("pagehide", sendOfflineBeacon);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.removeEventListener("pagehide", sendOfflineBeacon);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [googleUser, localToken, getAuthToken]);

  // One-time silent sync of Layer 1 school identity & Layer 2 teacher profile on login (fills blank fields only)
  const identitySyncedUidRef = useRef<string>("");
  useEffect(() => {
    if (!googleUser || identitySyncedUidRef.current === googleUser.uid) return;
    identitySyncedUidRef.current = googleUser.uid;
    let cancelled = false;
    void (async () => {
      try {
        const token = await getAuthToken();
        if (!token || cancelled) return;
        const [sharedRes, myRes] = await Promise.all([
          fetchSchoolSharedIdentity(token).catch(() => null),
          fetchMyStaffProfile(token).catch(() => null),
        ]);
        if (cancelled) return;
        setIdentity((prev) => {
          const patch: Partial<SchoolIdentity> = {};
          const sp = sharedRes?.profile;
          if (sp) {
            if (!prev.pemda.trim() && sp.pemda) patch.pemda = sp.pemda;
            if (!prev.dinas.trim() && sp.dinas) patch.dinas = sp.dinas;
            if (!prev.sekolah.trim() && sp.sekolah) patch.sekolah = sp.sekolah;
            if (!prev.npsn.trim() && sp.npsn) patch.npsn = sp.npsn;
            if (!prev.alamat.trim() && sp.alamat) patch.alamat = sp.alamat;
            if (!prev.kepsek.trim() && sp.kepsek) patch.kepsek = sp.kepsek;
            if (!prev.nip_kepsek.trim() && sp.nip_kepsek) patch.nip_kepsek = sp.nip_kepsek;
            if (!prev.tahun.trim() && sp.tahun) patch.tahun = sp.tahun;
            if (!prev.kota.trim() && sp.kota) patch.kota = sp.kota;
            if (!prev.tanggal.trim() && sp.tanggal) patch.tanggal = sp.tanggal;
          }
          if (myRes) {
            if (!prev.guru.trim() && myRes.nama) patch.guru = myRes.nama;
            if (!prev.nip_guru.trim() && myRes.nip) patch.nip_guru = myRes.nip;
          }
          return Object.keys(patch).length > 0 ? { ...prev, ...patch } : prev;
        });
      } catch {
        // Silent; user can always sync manually inside Identitas Sekolah & GTK
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [googleUser, getAuthToken]);

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    setAuthNotice("");
    try {
      const { user, accessToken: freshToken } = await signInWithGoogleDrive();
      const allowed = await verifyAndApplyUser(user, freshToken);
      if (allowed) {
        setSection("dashboard");
        notify(
          `Terhubung ke Google Drive (${user.displayName || user.email || "Akun Google"}).`,
          "success"
        );
      }
    } catch (err) {
      const rawMessage = err instanceof Error ? err.message : "";
      const message = rawMessage.includes("popup-closed-by-user")
        ? "Jendela masuk Google ditutup sebelum selesai. Silakan coba lagi."
        : rawMessage.includes("popup-blocked")
          ? "Browser memblokir jendela masuk Google. Izinkan pop-up lalu coba kembali."
          : rawMessage || "Gagal masuk dengan akun Google.";
      setAuthNotice(message);
      notify(message, "error");
    } finally {
      setSigningIn(false);
    }
  };

  const handleLocalSignIn = async (username: string, password: string) => {
    setSigningInLocal(true);
    setAuthNotice("");
    try {
      let resolvedUser: GoogleUserProfile | null = null;
      let resolvedToken = "";
      try {
        const fbRes = await signInWithUsernameFirebase(username, password);
        resolvedUser = fbRes.user;
        resolvedToken = "";
      } catch (fbErr) {
        if (!isFirebaseLoginFallbackCode(fbErr)) {
          throw fbErr;
        }
        const legacyRes = await loginWithUsernamePassword(username, password);
        resolvedUser = legacyRes.user;
        resolvedToken = legacyRes.token;
      }

      setAccessToken("");
      setLocalToken(resolvedToken);
      setGoogleUser(resolvedUser);
      setIdentity((prev) => {
        if (!prev.guru && resolvedUser.displayName) {
          const updated = { ...prev, guru: resolvedUser.displayName };
          persistIdentity(updated, imagesRef.current, stampPosRef.current, true);
          return updated;
        }
        return prev;
      });
      setSection("dashboard");
      notify(`Selamat datang, ${resolvedUser.displayName}!`, "success");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Gagal masuk dengan username.";
      setAuthNotice(message);
      notify(message, "error");
    } finally {
      setSigningInLocal(false);
    }
  };

  const handleConnectDriveOptional = async () => {
    try {
      if (googleUser?.provider === "google") {
        await handleGoogleSignIn();
        return;
      }
      const { accessToken: freshToken } = await signInWithGoogleDrive();
      setAccessToken(freshToken);
      notify("Google Drive berhasil dihubungkan untuk sesi ini.", "success");
    } catch (err) {
      const raw = err instanceof Error ? err.message : "";
      const message = raw.includes("popup-closed-by-user")
        ? "Jendela penghubung Google Drive ditutup sebelum selesai."
        : raw.includes("popup-blocked")
          ? "Browser memblokir pop-up Google. Izinkan pop-up lalu coba lagi."
          : raw || "Gagal menghubungkan Google Drive.";
      notify(message, "error");
    }
  };

  const handleSignOut = async () => {
    abortRef.current?.abort();
    try {
      const token = latestAuthTokenRef.current || (await getAuthToken());
      if (token) {
        await fetch("/api/presence/offline", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: "{}",
          keepalive: true,
          signal: AbortSignal.timeout(2500),
        });
      }
    } catch {
      // Never block sign-out if presence update fails
    }
    latestAuthTokenRef.current = "";
    await logoutLocalSession(localToken);
    await signOutGoogle().catch(() => {});
    setAccessToken("");
    setLocalToken("");
    setGoogleUser(null);
    setDriveLinks(null);
    setMobileMenuOpen(false);
    setAuthNotice("");
    setPjokIntroSeen(false);
    clearLegacyPjokIntroFlag();
    saveLastSection("dashboard");
    notify("Anda telah keluar dari aplikasi.", "info");
  };

  const handleChangeIdentity = (patch: Partial<SchoolIdentity>) => {
    setIdentity((prev) => {
      const next = { ...prev, ...patch };
      persistIdentity(next, images, stampPos, true);
      return next;
    });
  };

  const handleUpdateImage = (key: ImageSlotKey, dataUrl: string | undefined) => {
    setImages((prev) => {
      const next = { ...prev };
      if (dataUrl) {
        next[key] = dataUrl;
      } else {
        delete next[key];
      }
      persistIdentity(identity, next, stampPos, true);
      return next;
    });
  };

  const handleChangeStampPos = (next: StampPosition) => {
    setStampPos(next);
    persistIdentity(identity, images, next, true);
  };

  const buildCurrentParams = (): GeneratorParams => {
    const mapel = mapelSelect === "Lainnya" ? mapelLain.trim() : mapelSelect;
    return {
      jenjang,
      kelas,
      fase: faseOf(kelas),
      mapel,
      elemen: elemen.trim(),
      materi: materi.trim(),
      subTema: subTema.trim(),
      waktu: waktu.trim() || "2 x 35 menit",
      pertemuan,
      model,
      catatan: catatan.trim(),
      length,
      aiModel,
    };
  };

  const generateSingleDoc = async (
    id: string,
    p: GeneratorParams,
    controller: AbortController
  ): Promise<boolean> => {
    const def = DOC_DEFINITIONS.find((d) => d.id === id);
    if (!def) return false;

    if (def.nonAi && id === "jadwal") {
      const html = sanitizeDocHtml(buildJadwalHtml(jadwalRows, p, identity));
      setDocs((prev) => {
        const next: Record<string, GeneratedDoc> = {
          ...prev,
          [id]: { status: "done", html, params: p, model: "Tabel Cepat" },
        };
        persistCurrentDocs(next, id, p);
        return next;
      });
      return true;
    }

    setDocs((prev) => ({
      ...prev,
      [id]: { status: "run", html: "", params: p },
    }));

    try {
      const authToken = await getAuthToken();
      if (!authToken) {
        handleAuthExpired("Sesi login berakhir. Silakan masuk kembali untuk melanjutkan.");
        return false;
      }

      const res = await fetch("/api/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          model: p.aiModel || "",
          prompt: `Buat dokumen: ${def.name}.\nKetentuan: ${def.guide}`,
          system: buildSystemPrompt(p, identity),
        }),
        signal: controller.signal,
      });

      if (res.status === 401) {
        handleAuthExpired("Sesi Google berakhir. Silakan masuk kembali untuk melanjutkan.");
        return false;
      }

      const data = await res.json();
      if (res.status === 403) {
        await signOutGoogle().catch(() => {});
        handleAuthExpired(
          data?.error ||
            "Akses akun Anda telah dinonaktifkan atau belum terdaftar oleh SuperAdmin."
        );
        return false;
      }
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Gagal menghasilkan dokumen.");
      }

      const cleanHtml = sanitizeDocHtml(String(data.text || ""));
      setDocs((prev) => {
        const next: Record<string, GeneratedDoc> = {
          ...prev,
          [id]: {
            status: "done",
            html: cleanHtml,
            params: p,
            model: data.model || "Gemini",
          },
        };
        persistCurrentDocs(next, id, p);
        return next;
      });
      return true;
    } catch (err) {
      const isAbort = err instanceof DOMException && err.name === "AbortError";
      const message = isAbort
        ? "Proses dihentikan oleh pengguna."
        : err instanceof Error
          ? err.message
          : "Gagal membuat dokumen.";

      setDocs((prev) => {
        const next: Record<string, GeneratedDoc> = {
          ...prev,
          [id]: { status: "err", html: "", params: p, error: message },
        };
        persistCurrentDocs(next, id, p);
        return next;
      });

      if (!isAbort) {
        notify(`${def.shortName}: ${message}`, "error");
      }
      return false;
    }
  };

  const handleGenerateAll = async () => {
    const p = buildCurrentParams();
    if (!p.mapel) {
      notify("Isi nama mata pelajaran terlebih dahulu.", "error");
      return;
    }
    if (!p.materi) {
      notify("Isi topik atau materi pembelajaran terlebih dahulu.", "error");
      return;
    }
    if (selectedDocs.size === 0) {
      notify("Pilih minimal satu dokumen perangkat ajar.", "error");
      return;
    }

    const ids = DOC_DEFINITIONS.map((d) => d.id).filter((id) => selectedDocs.has(id));
    const initialDocs: Record<string, GeneratedDoc> = {};
    for (const id of ids) {
      initialDocs[id] = { status: "wait", html: "", params: p };
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setIsRunning(true);
    setLastParams(p);
    setDocs(initialDocs);
    setCurrentDocId(ids[0]);
    setProgressPercent(0);
    setSection("hasil");
    setDriveLinks(null);

    let completed = 0;
    let aiCount = 0;
    let aborted = false;

    for (const id of ids) {
      if (controller.signal.aborted) {
        aborted = true;
        break;
      }
      const def = DOC_DEFINITIONS.find((d) => d.id === id);
      if (!def) continue;

      if (!def.nonAi && aiCount > 0) {
        setProgressText(`Jeda singkat mencegah antrean... (${completed}/${ids.length})`);
        await sleep(1200);
        if (controller.signal.aborted) {
          aborted = true;
          break;
        }
      }

      setCurrentDocId(id);
      setProgressText(`Menulis ${def.name}... (${completed + 1}/${ids.length})`);
      await generateSingleDoc(id, p, controller);
      if (controller.signal.aborted) {
        aborted = true;
        break;
      }
      if (!def.nonAi) aiCount++;
      completed++;
      setProgressPercent((completed / ids.length) * 100);
    }

    setIsRunning(false);
    if (aborted) {
      setProgressText(`Dihentikan pada ${completed}/${ids.length} dokumen.`);
    } else {
      setProgressText(`Selesai ${completed}/${ids.length} dokumen.`);
      notify("Semua dokumen selesai diproses. Silakan periksa dan simpan.", "success");
    }
  };

  const handleStop = () => {
    abortRef.current?.abort();
  };

  const handleRegenCurrent = async () => {
    if (isRunning || !currentDocId || !docs[currentDocId]) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setIsRunning(true);
    const base = docs[currentDocId].params || buildCurrentParams();
    const ok = await generateSingleDoc(
      currentDocId,
      { ...base, aiModel: aiModel || base.aiModel },
      controller
    );
    setIsRunning(false);
    if (ok) notify("Dokumen berhasil diperbarui.", "success");
  };

  const handleEditDocHtml = (docId: string, cleanHtml: string) => {
    setDocs((prev) => {
      if (!prev[docId]) return prev;
      const next: Record<string, GeneratedDoc> = {
        ...prev,
        [docId]: { ...prev[docId], html: cleanHtml },
      };
      persistCurrentDocs(next, currentDocId, lastParams);
      return next;
    });
    setEditSavedIndicator(true);
    if (editTimerRef.current) window.clearTimeout(editTimerRef.current);
    editTimerRef.current = window.setTimeout(() => setEditSavedIndicator(false), 2400);
  };

  const handleSaveDraft = () => {
    const docIds = Object.keys(docs);
    if (docIds.length === 0) {
      notify("Belum ada dokumen untuk disimpan sebagai draft.", "error");
      return;
    }
    const p = lastParams || buildCurrentParams();
    const draft: DraftRecord = {
      id: Date.now(),
      title: `${p.mapel} · Kelas ${p.kelas} · ${p.materi || "-"}`,
      date: new Date().toLocaleString("id-ID"),
      docs,
      lastParams: p,
      formSnapshot: {
        jenjang,
        kelas,
        mapelSelect,
        mapelLain,
        elemen,
        materi,
        subTema,
        waktu,
        pertemuan,
        model,
        catatan,
        aiModel,
        length,
      },
    };
    const nextDrafts = [draft, ...drafts].slice(0, 30);
    try {
      localStorage.setItem(STORAGE_KEYS.drafts, JSON.stringify(nextDrafts));
      setDrafts(nextDrafts);
      notify("Draft berhasil disimpan.", "success");
    } catch {
      notify("Penyimpanan browser penuh. Hapus beberapa draft lama terlebih dahulu.", "error");
    }
  };

  const handleOpenDraft = (draft: DraftRecord) => {
    const sanitizedDocs: Record<string, GeneratedDoc> = {};
    for (const [k, v] of Object.entries(draft.docs || {})) {
      sanitizedDocs[k] = {
        ...v,
        html: v.html ? sanitizeDocHtml(v.html) : "",
      };
    }
    setDocs(sanitizedDocs);
    setLastParams(draft.lastParams);
    const firstKey = Object.keys(sanitizedDocs)[0] || "cp";
    setCurrentDocId(firstKey);
    if (draft.formSnapshot) {
      setJenjang(draft.formSnapshot.jenjang);
      setKelas(draft.formSnapshot.kelas);
      setMapelSelect(draft.formSnapshot.mapelSelect);
      setMapelLain(draft.formSnapshot.mapelLain);
      setElemen(draft.formSnapshot.elemen);
      setMateri(draft.formSnapshot.materi);
      setSubTema(draft.formSnapshot.subTema || "");
      setWaktu(draft.formSnapshot.waktu);
      setPertemuan(draft.formSnapshot.pertemuan);
      setModel(draft.formSnapshot.model);
      setCatatan(draft.formSnapshot.catatan);
      setAiModel(draft.formSnapshot.aiModel);
      setLength(draft.formSnapshot.length);
    }
    setSection("hasil");
    notify("Draft berhasil dibuka.", "success");
  };

  const handleDeleteDraft = (id: number) => {
    const next = drafts.filter((d) => d.id !== id);
    setDrafts(next);
    try {
      localStorage.setItem(STORAGE_KEYS.drafts, JSON.stringify(next));
      notify("Draft dihapus.", "info");
    } catch {
      // Ignore write failure on delete
    }
  };

  const handleExportWord = async (all: boolean) => {
    const ids = (all ? DOC_DEFINITIONS.map((d) => d.id) : [currentDocId]).filter(
      (id) => Boolean(docs[id]?.html)
    );
    if (!ids.length) {
      notify("Belum ada dokumen yang selesai untuk diekspor.", "error");
      return;
    }
    try {
      const html = await buildExportDocumentHtml(
        ids,
        docs,
        identity,
        images,
        stampPos,
        landscapeMap
      );
      const p = docs[ids[0]].params;
      const defName = DOC_DEFINITIONS.find((d) => d.id === ids[0])?.name || "Dokumen";
      const title = `${all ? "Perangkat Ajar" : defName} - ${p.mapel} Kelas ${p.kelas}`;
      downloadWordFile(html, title);
      notify("File Word (.doc) berhasil diunduh.", "success");
    } catch {
      notify("Gagal membuat file Word.", "error");
    }
  };

  const handleExportZip = async () => {
    const ids = DOC_DEFINITIONS.map((d) => d.id).filter((id) => Boolean(docs[id]?.html));
    if (!ids.length) {
      notify("Belum ada dokumen yang selesai untuk diunduh sebagai ZIP.", "error");
      return;
    }
    try {
      const p = docs[ids[0]].params;
      const folderKelas = p.kelas ? `Kelas ${p.kelas}` : "Umum";
      const entries: ZipEntryItem[] = [];
      for (const id of ids) {
        const def = DOC_DEFINITIONS.find((d) => d.id === id);
        const docName = def?.name || id;
        const html = await buildExportDocumentHtml(
          [id],
          docs,
          identity,
          images,
          stampPos,
          landscapeMap
        );
        entries.push({
          folders: ["Modul Ajar", folderKelas],
          fileName: `${sanitizeFileName(`${docName}_${p.mapel}_${folderKelas}`)}.doc`,
          content: html,
        });
      }
      const zipName = `Perangkat_Ajar_${p.mapel}_${folderKelas}`;
      const count = await downloadStructuredZip(zipName, entries);
      notify(`Paket ZIP (${count} file dalam folder Modul Ajar/${folderKelas}) berhasil diunduh.`, "success");
    } catch {
      notify("Gagal membuat paket ZIP.", "error");
    }
  };

  const handleExportSoalZip = async () => {
    if (!currentSoalPkg) return;
    try {
      const examMeta = getExamMeta(currentSoalPkg.params.examType);
      const folderKelas = currentSoalPkg.params.kelas ? `Kelas ${currentSoalPkg.params.kelas}` : "Umum";
      const subtitle = `${examMeta.label} · Kelas ${currentSoalPkg.params.kelas} (Fase ${currentSoalPkg.params.fase}) · Waktu ${currentSoalPkg.params.durationMinutes} menit`;
      const tabs: SoalDocTab[] = ["naskah", "kisi", "kunci"];
      const entries: ZipEntryItem[] = [];
      for (const tab of tabs) {
        const title = getSoalDocTitle(currentSoalPkg, tab);
        const bodyHtml = getSoalHtmlByTab(currentSoalPkg, tab);
        const html = await buildCustomWordDocumentHtml(
          title,
          subtitle,
          buildSoalInfoRows(currentSoalPkg),
          bodyHtml,
          identity,
          images,
          stampPos
        );
        entries.push({
          folders: ["Bank Soal", folderKelas],
          fileName: `${sanitizeFileName(title)}.doc`,
          content: html,
        });
      }
      const zipName = `Paket_Soal_${currentSoalPkg.params.mapel}_${folderKelas}`;
      const count = await downloadStructuredZip(zipName, entries);
      notify(`Paket ZIP Soal (${count} file dalam folder Bank Soal/${folderKelas}) berhasil diunduh.`, "success");
    } catch {
      notify("Gagal membuat paket ZIP Soal.", "error");
    }
  };

  const isDocLandscape = useCallback(
    (id: string) => (id in landscapeMap ? landscapeMap[id] : id === "promes"),
    [landscapeMap]
  );

  const handlePrintDocs = (all: boolean) => {
    const ids = (all ? DOC_DEFINITIONS.map((d) => d.id) : [currentDocId]).filter(
      (id) => Boolean(docs[id]?.html)
    );
    if (!ids.length) {
      notify("Belum ada dokumen yang selesai untuk dicetak.", "error");
      return;
    }

    const existingStyle = document.getElementById("dynamic-print-page");
    if (existingStyle) existingStyle.remove();

    const singleLandscape = ids.length === 1 && isDocLandscape(ids[0]);
    if (singleLandscape) {
      const styleEl = document.createElement("style");
      styleEl.id = "dynamic-print-page";
      styleEl.textContent = "@media print { @page { size: A4 landscape; margin: 1cm; } }";
      document.head.appendChild(styleEl);
    }

    const cleanup = () => {
      const el = document.getElementById("dynamic-print-page");
      if (el) el.remove();
      window.removeEventListener("afterprint", cleanup);
    };
    window.addEventListener("afterprint", cleanup);

    setPrintDocIds(ids);
    window.setTimeout(() => {
      window.print();
      window.setTimeout(cleanup, 2000);
    }, 200);
  };

  const handleSaveDrive = async (all: boolean) => {
    const ids = (all ? DOC_DEFINITIONS.map((d) => d.id) : [currentDocId]).filter(
      (id) => Boolean(docs[id]?.html)
    );
    if (!ids.length) {
      notify("Belum ada dokumen yang selesai untuk disimpan ke Drive.", "error");
      return;
    }

    setDriveSaving(all ? "all" : "single");
    try {
      const htmlContent = await buildExportDocumentHtml(
        ids,
        docs,
        identity,
        images,
        stampPos,
        landscapeMap
      );
      const p = docs[ids[0]].params;
      const defName = DOC_DEFINITIONS.find((d) => d.id === ids[0])?.name || "Dokumen";
      const title = sanitizeFileName(
        `${all ? "Perangkat_Ajar_Lengkap" : defName}_${p.mapel}_Kelas_${p.kelas}`
      );
      const folders = ["Modul Ajar", p.kelas ? `Kelas ${p.kelas}` : "Umum"];

      const saved = await saveDocumentWithAutoDrive({
        getAuthToken,
        personalAccessToken: accessToken,
        title,
        htmlContent,
        folders,
      });
      setDriveLinks({
        fileUrl: saved.fileUrl,
        folderUrl: saved.folderUrl,
      });
      notify(
        saved.source === "school"
          ? `Berhasil disimpan ke Google Drive Sekolah (${saved.folderPath}).`
          : `Berhasil disimpan ke Google Drive pribadi (${saved.folderPath}).`,
        "success"
      );
    } catch (err) {
      if (err instanceof DriveNotReadyError) {
        notify(err.message, "info");
        setSection("drive");
        return;
      }
      if (err instanceof DriveAuthError) {
        if (googleUser?.provider === "local") {
          clearCachedAccessToken();
          setAccessToken("");
          notify("Koneksi Google Drive berakhir. Silakan hubungkan kembali.", "info");
          return;
        }
        handleAuthExpired(err.message);
        return;
      }
      notify(err instanceof Error ? err.message : "Gagal menyimpan ke Google Drive.", "error");
    } finally {
      setDriveSaving("none");
    }
  };

  const handleCopyCurrentText = async () => {
    const el = document.querySelector(".paper-sheet .doc-body") as HTMLElement | null;
    if (!el) return;
    const ok = await copyTextSafe(el.innerText);
    notify(
      ok ? "Teks dokumen disalin ke clipboard." : "Gagal menyalin teks.",
      ok ? "success" : "error"
    );
  };

  const handleCopyDriveLink = async () => {
    if (!driveLinks?.fileUrl) return;
    const ok = await copyTextSafe(driveLinks.fileUrl);
    notify(
      ok ? "Link Google Drive disalin ke clipboard." : "Gagal menyalin link.",
      ok ? "success" : "error"
    );
  };

  const handleUpdateJadwal = (rows: JadwalRow[]) => {
    setJadwalRows(rows);
    try {
      localStorage.setItem(STORAGE_KEYS.jadwal, JSON.stringify(rows));
    } catch {
      // Ignore quota errors on small schedule rows
    }
  };

  // --- Bank Soal Handlers ---
  const persistSoalCurrent = useCallback(
    (pkg: SoalPackage | null) => {
      try {
        if (pkg) {
          localStorage.setItem(STORAGE_KEYS.soalCurrent, JSON.stringify(pkg));
        } else {
          localStorage.removeItem(STORAGE_KEYS.soalCurrent);
        }
      } catch {
        notify("Penyimpanan browser penuh. Hapus beberapa arsip soal lama.", "error");
      }
    },
    [notify]
  );

  const persistSoalArchive = useCallback(
    (items: SoalPackage[]) => {
      try {
        localStorage.setItem(STORAGE_KEYS.soalArchive, JSON.stringify(items));
      } catch {
        notify("Penyimpanan browser penuh. Hapus beberapa arsip soal lama.", "error");
      }
    },
    [notify]
  );

  // --- Materi Interaktif Handlers ---
  const persistMateriCurrent = useCallback(
    (pkg: MateriPackage | null) => {
      try {
        if (pkg) {
          localStorage.setItem(STORAGE_KEYS.materiCurrent, JSON.stringify(pkg));
        } else {
          localStorage.removeItem(STORAGE_KEYS.materiCurrent);
        }
      } catch {
        notify("Penyimpanan browser penuh. Kurangi ukuran foto di slide atau hapus arsip lama.", "error");
      }
    },
    [notify]
  );

  const persistMateriArchive = useCallback(
    (items: MateriPackage[]) => {
      try {
        localStorage.setItem(STORAGE_KEYS.materiArchive, JSON.stringify(items));
      } catch {
        notify("Penyimpanan browser penuh. Hapus beberapa materi lama.", "error");
      }
    },
    [notify]
  );

  const handleSaveMateriToArchive = useCallback(
    (pkg: MateriPackage) => {
      setCurrentMateriPkg(pkg);
      persistMateriCurrent(pkg);
      setMateriArchive((prev) => {
        const idx = prev.findIndex((x) => x.id === pkg.id);
        const next =
          idx >= 0 ? prev.map((x, i) => (i === idx ? pkg : x)) : [pkg, ...prev];
        persistMateriArchive(next);
        return next;
      });
      notify("Materi interaktif tersimpan ke arsip.", "success");
    },
    [notify, persistMateriArchive, persistMateriCurrent]
  );

  const handleDeleteMateri = useCallback(
    (id: number) => {
      setMateriArchive((prev) => {
        const next = prev.filter((x) => x.id !== id);
        persistMateriArchive(next);
        return next;
      });
      if (currentMateriPkg?.id === id) {
        setCurrentMateriPkg(null);
        persistMateriCurrent(null);
      }
      notify("Materi dihapus dari arsip.", "info");
    },
    [currentMateriPkg, notify, persistMateriArchive, persistMateriCurrent]
  );

  const handleGenerateMateri = async (opts?: { stayInPjok?: boolean }) => {
    const stayInPjok = Boolean(opts?.stayInPjok);
    const resolvedMapel = stayInPjok
      ? PJOK_MAPEL_LABEL
      : materiMapelSelect === "Muatan Lokal / Lainnya"
        ? materiMapelLain.trim() || "Muatan Lokal"
        : materiMapelSelect;
    const resolvedTopik = materiParams.topik.trim();
    if (resolvedTopik.length < 3) {
      notify("Tuliskan topik atau materi pelajaran terlebih dahulu.", "error");
      return;
    }

    const paramsToUse: MateriParams = {
      ...materiParams,
      fase: sdFaseOf(materiParams.kelas),
      mapel: resolvedMapel,
      topik: resolvedTopik,
      catatan: materiParams.catatan.trim(),
    };

    setIsGeneratingMateri(true);
    try {
      const authToken = await getAuthToken();
      if (!authToken) {
        handleAuthExpired("Sesi login berakhir. Silakan masuk kembali untuk melanjutkan.");
        return;
      }

      const { system, prompt } = buildMateriPrompts(paramsToUse);
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          model: paramsToUse.aiModel || "",
          system,
          prompt,
        }),
      });

      if (res.status === 401) {
        handleAuthExpired("Sesi login berakhir. Silakan masuk kembali untuk melanjutkan.");
        return;
      }

      const data = await res.json();
      if (res.status === 403) {
        await signOutGoogle().catch(() => {});
        handleAuthExpired(
          data?.error ||
            "Akses akun Anda telah dinonaktifkan atau belum terdaftar oleh SuperAdmin."
        );
        return;
      }
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Gagal menyusun slide materi interaktif.");
      }

      const newPkg = parseMateriJsonResponse(
        String(data.text || ""),
        paramsToUse,
        data.model || "Gemini"
      );

      setMateriParams(paramsToUse);
      handleSaveMateriToArchive(newPkg);
      if (stayInPjok) {
        setPjokSlideEditorOpen(true);
        setSection("pjok_slide");
      } else {
        setSection("materi_edit");
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
      notify(`Berhasil membuat ${newPkg.slides.length} slide interaktif.`, "success");
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Gagal membuat materi interaktif.",
        "error"
      );
    } finally {
      setIsGeneratingMateri(false);
    }
  };

  const handleGenerateSlideSvg = async (
    slide: MateriSlide,
    params: MateriParams
  ): Promise<string> => {
    const authToken = await getAuthToken();
    if (!authToken) {
      handleAuthExpired("Sesi login berakhir. Silakan masuk kembali untuk melanjutkan.");
      throw new Error("Sesi login berakhir.");
    }
    const { system, prompt } = buildAnimatedSvgPrompt(slide, params);
    const res = await fetch("/api/generate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        model: params.aiModel || "",
        system,
        prompt,
      }),
    });
    if (res.status === 401) {
      handleAuthExpired("Sesi login berakhir. Silakan masuk kembali untuk melanjutkan.");
      throw new Error("Sesi login berakhir.");
    }
    const data = await res.json();
    if (!res.ok || !data.ok) {
      throw new Error(data.error || "Gagal membuat ilustrasi animasi AI.");
    }
    const clean = sanitizeAnimatedSvg(String(data.text || ""));
    if (!clean) {
      throw new Error("Hasil ilustrasi SVG dari AI belum rapi. Silakan coba klik ulang.");
    }
    return clean;
  };

  const handlePresentStandaloneLab = (
    labId: Exclude<MateriLabId, "none">,
    returnTo: AppSection = "materi_lab"
  ) => {
    const samplePkg = createSampleStandalonePackage(labId, materiParams.avatarStyle);
    presentReturnSectionRef.current = returnTo;
    setPresentMateriPkg(samplePkg);
    setSection("materi_present");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSelectSoalExamType = (type: SoalExamType) => {
    const meta = getExamMeta(type);
    setSoalParams((prev) => ({
      ...prev,
      examType: type,
      durationMinutes: meta.defaultDuration,
      countPg: meta.defaults.pg,
      countPgKompleks: meta.defaults.pgKompleks,
      countBenarSalah: meta.defaults.bs,
      countIsian: meta.defaults.isian,
      countUraian: meta.defaults.uraian,
    }));
  };

  const getSoalHtmlByTab = (pkg: SoalPackage, tab: SoalDocTab): string => {
    const override = pkg.htmlOverrides?.[tab];
    if (override) return sanitizeDocHtml(override);
    if (tab === "kisi") return buildKisiKisiHtml(pkg);
    if (tab === "kunci") return buildKunciPenskoranHtml(pkg);
    return buildNaskahSoalHtml(pkg);
  };

  const handleGenerateSoal = async (opts?: { stayInPjok?: boolean }) => {
    const stayInPjok = Boolean(opts?.stayInPjok);
    const resolvedMapel = stayInPjok
      ? PJOK_MAPEL_LABEL
      : soalMapelSelect === "Muatan Lokal / Lainnya"
        ? soalMapelLain.trim()
        : soalMapelSelect;
    const resolvedMateri = soalParams.materi.trim();
    const total = getTotalSoalCount(soalParams);

    if (!resolvedMapel) {
      notify("Pilih atau isi nama mata pelajaran terlebih dahulu.", "error");
      return;
    }
    if (!resolvedMateri) {
      notify("Isi materi atau topik soal terlebih dahulu.", "error");
      return;
    }
    if (total < 1 || total > 40) {
      notify("Total jumlah soal harus antara 1 sampai 40 butir.", "error");
      return;
    }

    const paramsToUse: SoalParams = {
      ...soalParams,
      fase: sdFaseOf(soalParams.kelas),
      mapel: resolvedMapel,
      materi: resolvedMateri,
      catatan: soalParams.catatan.trim(),
      aiModel: stayInPjok ? "" : soalParams.aiModel,
    };

    setIsGeneratingSoal(true);
    setSoalDriveLinks(null);
    try {
      const authToken = await getAuthToken();
      if (!authToken) {
        handleAuthExpired("Sesi login berakhir. Silakan masuk kembali untuk melanjutkan.");
        return;
      }

      const { system, prompt } = buildSoalPrompts(paramsToUse, identity);
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          model: paramsToUse.aiModel || "",
          system,
          prompt,
        }),
      });

      if (res.status === 401) {
        handleAuthExpired("Sesi login berakhir. Silakan masuk kembali untuk melanjutkan.");
        return;
      }

      const data = await res.json();
      if (res.status === 403) {
        await signOutGoogle().catch(() => {});
        handleAuthExpired(
          data?.error ||
            "Akses akun Anda telah dinonaktifkan atau belum terdaftar oleh SuperAdmin."
        );
        return;
      }
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Gagal menyusun paket soal.");
      }

      const questions = parseSoalJsonResponse(String(data.text || ""), paramsToUse);
      const examMeta = getExamMeta(paramsToUse.examType);
      const newPkg: SoalPackage = {
        id: Date.now(),
        title: `${examMeta.shortLabel} ${resolvedMapel} Kelas ${paramsToUse.kelas} — ${resolvedMateri}`,
        createdAt: new Date().toLocaleString("id-ID"),
        params: paramsToUse,
        questions,
        htmlOverrides: {},
        model: data.model || "Gemini",
      };

      setSoalParams(paramsToUse);
      setCurrentSoalPkg(newPkg);
      persistSoalCurrent(newPkg);
      if (stayInPjok) {
        setSoalArchive((prev) => {
          const next = [newPkg, ...prev.filter((item) => item.id !== newPkg.id)].slice(0, 30);
          persistSoalArchive(next);
          return next;
        });
        setPjokNilaiTab("bank_soal");
        setPjokSoalResultOpen(true);
        setSection("pjok_nilai");
      } else {
        setSection("soal_hasil");
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
      notify(
        `Berhasil membuat ${questions.length} soal (${examMeta.shortLabel}) beserta kisi-kisi, kunci & simulasi CBT!`,
        "success"
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal menyusun paket soal.", "error");
    } finally {
      setIsGeneratingSoal(false);
    }
  };

  const handleEditSoalOverride = (tab: SoalDocTab, cleanHtml: string) => {
    setCurrentSoalPkg((prev) => {
      if (!prev) return prev;
      const updated: SoalPackage = {
        ...prev,
        htmlOverrides: {
          ...prev.htmlOverrides,
          [tab]: cleanHtml,
        },
      };
      persistSoalCurrent(updated);
      return updated;
    });
  };

  const handleUpdateSoalQuestions = (nextQuestions: SoalQuestion[]) => {
    if (!currentSoalPkg) return;
    const updated: SoalPackage = {
      ...currentSoalPkg,
      questions: nextQuestions,
      htmlOverrides: {},
    };
    setCurrentSoalPkg(updated);
    persistSoalCurrent(updated);

    setSoalArchive((prev) => {
      const exists = prev.some((item) => item.id === updated.id);
      if (!exists) return prev;
      const next = prev.map((item) => (item.id === updated.id ? updated : item));
      persistSoalArchive(next);
      return next;
    });

    notify(`Daftar butir soal diperbarui (${nextQuestions.length} butir).`, "success");
  };

  const handleSaveSoalArchive = () => {
    if (!currentSoalPkg) {
      notify("Belum ada paket soal untuk disimpan ke arsip.", "error");
      return;
    }
    const filtered = soalArchive.filter((item) => item.id !== currentSoalPkg.id);
    const next = [currentSoalPkg, ...filtered].slice(0, 30);
    setSoalArchive(next);
    persistSoalArchive(next);
    notify("Paket soal berhasil disimpan ke Arsip Bank Soal.", "success");
  };

  const handleDeleteSoalArchive = (id: number) => {
    const next = soalArchive.filter((item) => item.id !== id);
    setSoalArchive(next);
    persistSoalArchive(next);
    notify("Paket soal dihapus dari arsip.", "info");
  };

  const buildSoalInfoRows = (pkg: SoalPackage): Array<[string, string]> => [
    ["Satuan Pendidikan", identity.sekolah],
    ["Mata Pelajaran", pkg.params.mapel],
    ["Kelas / Fase", `${pkg.params.kelas} / ${pkg.params.fase}`],
    ["Materi / Topik", pkg.params.materi],
    ["Semester / Tahun Ajaran", [identity.semester, identity.tahun].filter(Boolean).join(" / ")],
    ["Alokasi Waktu", `${pkg.params.durationMinutes} menit`],
    ["Penyusun", identity.guru],
  ];

  const handleExportSoalWord = async (tab: SoalDocTab) => {
    if (!currentSoalPkg) return;
    try {
      const title = getSoalDocTitle(currentSoalPkg, tab);
      const examMeta = getExamMeta(currentSoalPkg.params.examType);
      const subtitle = `${examMeta.label} · Kelas ${currentSoalPkg.params.kelas} (Fase ${currentSoalPkg.params.fase}) · Waktu ${currentSoalPkg.params.durationMinutes} menit`;
      const bodyHtml = getSoalHtmlByTab(currentSoalPkg, tab);
      const html = await buildCustomWordDocumentHtml(
        title,
        subtitle,
        buildSoalInfoRows(currentSoalPkg),
        bodyHtml,
        identity,
        images,
        stampPos
      );
      downloadWordFile(html, title);
      notify("File Word (.doc) soal berhasil diunduh.", "success");
    } catch {
      notify("Gagal membuat file Word soal.", "error");
    }
  };

  const handleSaveSoalDrive = async (tab: SoalDocTab) => {
    if (!currentSoalPkg) return;
    setSoalDriveSaving(true);
    try {
      const title = getSoalDocTitle(currentSoalPkg, tab);
      const examMeta = getExamMeta(currentSoalPkg.params.examType);
      const subtitle = `${examMeta.label} · Kelas ${currentSoalPkg.params.kelas} (Fase ${currentSoalPkg.params.fase}) · Waktu ${currentSoalPkg.params.durationMinutes} menit`;
      const bodyHtml = getSoalHtmlByTab(currentSoalPkg, tab);
      const htmlContent = await buildCustomWordDocumentHtml(
        title,
        subtitle,
        buildSoalInfoRows(currentSoalPkg),
        bodyHtml,
        identity,
        images,
        stampPos
      );
      const folders = [
        "Bank Soal",
        currentSoalPkg.params.kelas ? `Kelas ${currentSoalPkg.params.kelas}` : "Umum",
      ];
      const saved = await saveDocumentWithAutoDrive({
        getAuthToken,
        personalAccessToken: accessToken,
        title: sanitizeFileName(title),
        htmlContent,
        folders,
      });
      setSoalDriveLinks({ fileUrl: saved.fileUrl, folderUrl: saved.folderUrl });
      notify(
        saved.source === "school"
          ? `Dokumen soal tersimpan ke Google Drive Sekolah (${saved.folderPath}).`
          : `Dokumen soal tersimpan ke Google Drive pribadi (${saved.folderPath}).`,
        "success"
      );
    } catch (err) {
      if (err instanceof DriveNotReadyError) {
        notify(err.message, "info");
        setSection("drive");
        return;
      }
      if (err instanceof DriveAuthError) {
        if (googleUser?.provider === "local") {
          clearCachedAccessToken();
          setAccessToken("");
          notify("Koneksi Google Drive berakhir. Silakan hubungkan kembali.", "info");
          return;
        }
        handleAuthExpired(err.message);
        return;
      }
      notify(err instanceof Error ? err.message : "Gagal menyimpan soal ke Google Drive.", "error");
    } finally {
      setSoalDriveSaving(false);
    }
  };

  const handlePrintSoal = (tab: SoalDocTab) => {
    if (!currentSoalPkg) return;
    const existingStyle = document.getElementById("dynamic-print-page");
    if (existingStyle) existingStyle.remove();

    const cleanup = () => {
      setSoalPrintTab(null);
      window.removeEventListener("afterprint", cleanup);
    };
    window.addEventListener("afterprint", cleanup);

    setPrintDocIds([]);
    setCardPrintStudents([]);
    setSoalPrintTab(tab);
    window.setTimeout(() => {
      window.print();
      window.setTimeout(cleanup, 2000);
    }, 200);
  };

  const handlePrintStudentCards = (students: StudentRecord[]) => {
    if (students.length === 0) {
      notify("Belum ada data siswa yang bisa dicetak kartunya.", "info");
      return;
    }
    const existingStyle = document.getElementById("dynamic-print-page");
    if (existingStyle) existingStyle.remove();

    const cleanup = () => {
      setCardPrintStudents([]);
      window.removeEventListener("afterprint", cleanup);
    };
    window.addEventListener("afterprint", cleanup);

    setPrintDocIds([]);
    setSoalPrintTab(null);
    setPjokPrintSheet(null);
    setCardPrintStudents(students);
    window.setTimeout(() => {
      window.print();
      window.setTimeout(cleanup, 2000);
    }, 200);
  };

  const handlePrintPjokSheet = (sheet: PjokRubricSheet) => {
    if (sheet.rows.length === 0) {
      notify("Tambahkan minimal satu nama siswa sebelum mencetak lembar penilaian.", "info");
      return;
    }
    const existingStyle = document.getElementById("dynamic-print-page");
    if (existingStyle) existingStyle.remove();

    const cleanup = () => {
      setPjokPrintSheet(null);
      window.removeEventListener("afterprint", cleanup);
    };
    window.addEventListener("afterprint", cleanup);

    setPrintDocIds([]);
    setSoalPrintTab(null);
    setCardPrintStudents([]);
    setKepsekPrintDoc(null);
    setKepsekPrintExcel(null);
    setPjokPrintSheet(sheet);
    window.setTimeout(() => {
      window.print();
      window.setTimeout(cleanup, 2000);
    }, 200);
  };

  const applyDynamicPrintPageRule = (
    paperSize: "a4" | "f4",
    orientation: "portrait" | "landscape"
  ) => {
    const existingStyle = document.getElementById("dynamic-print-page");
    if (existingStyle) existingStyle.remove();
    const sizeCss =
      paperSize === "f4"
        ? orientation === "landscape"
          ? "330mm 215mm"
          : "215mm 330mm"
        : orientation === "landscape"
          ? "297mm 210mm"
          : "210mm 297mm";
    const marginCss = orientation === "landscape" ? "1cm" : "1.5cm";
    const styleEl = document.createElement("style");
    styleEl.id = "dynamic-print-page";
    styleEl.textContent = `@media print { @page { size: ${sizeCss}; margin: ${marginCss}; } }`;
    document.head.appendChild(styleEl);
  };

  const handlePrintKepsekDoc = (doc: KepsekSavedDoc) => {
    const paperSize = doc.paperSize === "f4" ? "f4" : "a4";
    const orientation =
      doc.orientation || getKepsekDefaultOrientation(doc.templateId);
    applyDynamicPrintPageRule(paperSize, orientation);
    const cleanup = () => {
      const el = document.getElementById("dynamic-print-page");
      if (el) el.remove();
      setKepsekPrintDoc(null);
      window.removeEventListener("afterprint", cleanup);
    };
    window.addEventListener("afterprint", cleanup);
    setPrintDocIds([]);
    setSoalPrintTab(null);
    setCardPrintStudents([]);
    setPjokPrintSheet(null);
    setKepsekPrintExcel(null);
    setRefleksiPrintPayload(null);
    setKepsekPrintDoc({ ...doc, paperSize, orientation });
    window.setTimeout(() => {
      window.print();
      window.setTimeout(cleanup, 2000);
    }, 200);
  };

  const handlePrintKepsekExcel = (
    template: KepsekExcelTemplate,
    rows: string[][],
    layout?: KepsekPrintLayout
  ) => {
    const paperSize = layout?.paperSize === "f4" ? "f4" : "a4";
    const orientation = layout?.orientation === "portrait" ? "portrait" : "landscape";
    applyDynamicPrintPageRule(paperSize, orientation);
    const cleanup = () => {
      const el = document.getElementById("dynamic-print-page");
      if (el) el.remove();
      setKepsekPrintExcel(null);
      window.removeEventListener("afterprint", cleanup);
    };
    window.addEventListener("afterprint", cleanup);
    setPrintDocIds([]);
    setSoalPrintTab(null);
    setCardPrintStudents([]);
    setPjokPrintSheet(null);
    setKepsekPrintDoc(null);
    setRefleksiPrintPayload(null);
    setKepsekPrintExcel({ template, rows, paperSize, orientation });
    window.setTimeout(() => {
      window.print();
      window.setTimeout(cleanup, 2000);
    }, 200);
  };

  const handlePrintRefleksi = (payload: RefleksiPrintPayload) => {
    const paperSize = payload.paperSize === "f4" ? "f4" : "a4";
    const orientation = payload.orientation === "landscape" ? "landscape" : "portrait";
    applyDynamicPrintPageRule(paperSize, orientation);
    const cleanup = () => {
      const el = document.getElementById("dynamic-print-page");
      if (el) el.remove();
      setRefleksiPrintPayload(null);
      window.removeEventListener("afterprint", cleanup);
    };
    window.addEventListener("afterprint", cleanup);
    setPrintDocIds([]);
    setSoalPrintTab(null);
    setCardPrintStudents([]);
    setPjokPrintSheet(null);
    setKepsekPrintDoc(null);
    setKepsekPrintExcel(null);
    setRefleksiPrintPayload({ ...payload, paperSize, orientation });
    window.setTimeout(() => {
      window.print();
      window.setTimeout(cleanup, 2000);
    }, 200);
  };

  const goSection = (next: AppSection) => {
    if (next === "soal_cbt" && section !== "soal_ujian") {
      setCbtPreviewPkg(null);
    }
    if (next === "materi_present" && !presentMateriPkg && !currentMateriPkg) {
      if (materiArchive.length > 0) {
        setCurrentMateriPkg(materiArchive[0]);
        setPresentMateriPkg(materiArchive[0]);
      } else {
        notify("Buat materi atau pilih salah satu Lab Interaktif terlebih dahulu untuk presentasi.", "info");
        setSection("materi");
        setMobileMenuOpen(false);
        return;
      }
    }
    setSection(next);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (gameJoinOpen) {
    return (
      <>
        <KotaGame3DView
          onBack={() => {
            setGameJoinOpen(false);
            if (typeof window !== "undefined") {
              window.history.replaceState({}, "", window.location.origin + "/");
            }
          }}
        />
        <ToastStack toasts={toasts} />
      </>
    );
  }

  if (studentPortalOpen) {
    return (
      <>
        <StudentPortal
          onBackToTeacherLogin={() => {
            setStudentPortalOpen(false);
            if (typeof window !== "undefined") {
              const cleanUrl = window.location.origin + "/";
              window.history.replaceState({}, "", cleanUrl);
            }
          }}
        />
        <ToastStack toasts={toasts} />
      </>
    );
  }

  if (authChecking) {
    return (
      <div className="min-h-screen bg-[#060d1e] flex flex-col items-center justify-center gap-3.5 text-muted">
        <img
          src="/assets/lentera-logo-boot.webp"
          alt="Lentera Guru"
          width={88}
          height={88}
          className="w-[88px] h-[88px] object-contain rounded-[18px] animate-pulse drop-shadow-[0_0_20px_rgba(251,191,36,0.45)]"
        />
        <div className="text-[15px] font-extrabold tracking-[0.04em] text-white">
          LENTERA GURU
        </div>
        <div className="text-xs text-slate-400">Memuat aplikasi...</div>
      </div>
    );
  }

  const hasActiveSession = Boolean(googleUser);

  if (!hasActiveSession || !googleUser) {
    return (
      <>
        <LoginScreen
          notice={authNotice}
          signingIn={signingIn}
          signingInLocal={signingInLocal}
          onGoogleSignIn={() => void handleGoogleSignIn()}
          onLocalSignIn={(u, p) => void handleLocalSignIn(u, p)}
          onOpenStudentPortal={() => {
            setStudentPortalOpen(true);
            if (typeof window !== "undefined") {
              window.history.replaceState({}, "", "/?siswa=1");
            }
          }}
        />
        <ToastStack toasts={toasts} />
      </>
    );
  }

  const handleSaveCbtResult = async (
    payload: Omit<SoalAttemptRecord, "id" | "submittedAt" | "createdBy">
  ): Promise<boolean> => {
    try {
      const authToken = await getAuthToken();
      if (!authToken) {
        handleAuthExpired("Sesi login berakhir. Silakan masuk kembali.");
        return false;
      }
      const saved = await saveSoalResult(authToken, payload);
      notify(saved.message, "success");
      return true;
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal menyimpan nilai ke rekap.", "error");
      return false;
    }
  };

  const handleImportSoalPackage = (imported: SoalPackage, fileName: string) => {
    setCurrentSoalPkg(imported);
    persistSoalCurrent(imported);
    const nextArchive = [imported, ...soalArchive].slice(0, 30);
    setSoalArchive(nextArchive);
    persistSoalArchive(nextArchive);
    setSoalDriveLinks(null);
    goSection("soal_hasil");
    notify(
      `Berhasil mengimport ${imported.questions.length} butir soal dari "${fileName}"!`,
      "success"
    );
  };

  const handleImportSoalFile = (fileName: string, content: string) => {
    try {
      if (content.startsWith('{"__error":')) {
        const parsed = JSON.parse(content) as { __error?: string };
        throw new Error(parsed.__error || "Gagal membaca file Excel.");
      }
      const imported = parseImportedSoalFile(fileName, content, soalParams);
      handleImportSoalPackage(imported, fileName);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal mengimport file soal.", "error");
    }
  };

  const handleLaunchCbtPacket = (packet: CbtExamPacket) => {
    const pool = new Map<number, SoalPackage>();
    if (currentSoalPkg) pool.set(currentSoalPkg.id, currentSoalPkg);
    for (const item of soalArchive) {
      if (!pool.has(item.id)) pool.set(item.id, item);
    }

    const matched: SoalPackage[] = [];
    for (const id of packet.packageIds) {
      const found = pool.get(id);
      if (found) matched.push(found);
    }

    if (matched.length === 0) {
      notify(
        "Paket ujian ini belum memiliki naskah soal tersimpan dari Arsip Soal. Buat atau pilih paket soal terlebih dahulu.",
        "error"
      );
      return;
    }

    const mergedQuestions = matched.flatMap((p) => p.questions).map((q, idx) => ({
      ...q,
      no: idx + 1,
    }));
    const basePkg = matched[0];
    const combined: SoalPackage = {
      id: Number(`9${packet.id}`),
      title: packet.title,
      createdAt: packet.createdAt,
      params: {
        ...basePkg.params,
        mapel:
          matched.length > 1
            ? packet.title
            : basePkg.params.mapel,
        durationMinutes: packet.durationMinutes || basePkg.params.durationMinutes,
      },
      questions: mergedQuestions,
    };

    setCbtPreviewPkg(combined);
    setSection("soal_cbt");
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Full-screen authentic CBT TKA/ANBK simulation mode (no sidebar/header chrome)
  if (section === "soal_cbt") {
    const activeCbtPkg = cbtPreviewPkg || currentSoalPkg;
    return (
      <>
        <SoalCbtPlayer
          pkg={activeCbtPkg}
          identity={identity}
          cbtSettings={cbtSettings}
          onExit={() => {
            const wasPacket = Boolean(cbtPreviewPkg);
            setCbtPreviewPkg(null);
            goSection(wasPacket ? "soal_ujian" : currentSoalPkg ? "soal_hasil" : "soal");
          }}
          onGoToGenerator={() => {
            setCbtPreviewPkg(null);
            goSection("soal");
          }}
          onSaveResult={handleSaveCbtResult}
        />
        <ToastStack toasts={toasts} />
      </>
    );
  }

  // Full-screen projector presenter mode for Materi Ajar Interaktif
  if (section === "materi_present") {
    const activeMateri = presentMateriPkg || currentMateriPkg;
    if (activeMateri) {
      return (
        <>
          <MateriPresenter
            pkg={activeMateri}
            getAuthToken={getAuthToken}
            onExit={() => {
              const customReturn = presentReturnSectionRef.current;
              presentReturnSectionRef.current = null;
              const wasStandalone = Boolean(presentMateriPkg && presentMateriPkg !== currentMateriPkg);
              setPresentMateriPkg(null);
              goSection(
                customReturn ||
                  (wasStandalone ? "materi_lab" : currentMateriPkg ? "materi_edit" : "materi")
              );
            }}
          />
          <ToastStack toasts={toasts} />
        </>
      );
    }
  }

  // Full-screen interactive 3D classroom game (Kota Belajar 3D)
  if (section === "game") {
    return (
      <>
        <KotaGame3DView
          onBack={() => goSection("dashboard")}
          getAuthToken={getAuthToken}
        />
        <ToastStack toasts={toasts} />
      </>
    );
  }

  // Full-screen interactive Denah Sekolah 3D & Diorama Kecamatan 3D
  if (section === "denah") {
    return (
      <>
        <DenahWorkspaceSection
          identity={identity}
          images={images}
          onBack={() => goSection("dashboard")}
          onOpenSoal={() => goSection("soal")}
          onNotify={(msg) => notify(msg, "info")}
        />
        <ToastStack toasts={toasts} />
      </>
    );
  }

  // Full-screen interactive Lapangan 3D Olahraga (PJOK)
  if (section === "pjok_lapangan") {
    return (
      <>
        <PjokLapanganFullScreen
          initialSport={pjokLapanganSport}
          schoolName={identity.sekolah}
          getAuthToken={getAuthToken}
          onBack={() => goSection(pjokLapanganReturn === "pjok_lapangan" ? "pjok" : pjokLapanganReturn)}
          onNotify={notify}
        />
        {!pjokIntroSeen && <PjokIntroOverlay onDone={handlePjokIntroDone} />}
        <ToastStack toasts={toasts} />
      </>
    );
  }

  const isRefleksiWorkspace =
    section === "refleksi" || section === "refleksi_arsip";

  const isPerangkatWorkspace =
    section === "generator" || section === "hasil" || section === "draft";

  const isSoalWorkspace =
    section === "soal" ||
    section === "soal_hasil" ||
    section === "soal_ujian" ||
    section === "soal_pantau" ||
    section === "soal_siswa" ||
    section === "soal_rekap" ||
    section === "soal_arsip";

  const isMateriWorkspace =
    section === "materi" ||
    section === "materi_edit" ||
    section === "materi_lab";

  const isPjokWorkspace =
    section === "pjok" ||
    section === "pjok_lab" ||
    section === "pjok_slide" ||
    section === "pjok_postur" ||
    section === "pjok_timer" ||
    section === "pjok_nilai";

  const isKepsekWorkspace =
    section === "kepsek" ||
    section === "kepsek_excel" ||
    section === "kepsek_arsip";

  const canAccessKepsek =
    googleUser.role === "superadmin" ||
    googleUser.role === "admin_sekolah" ||
    googleUser.role === "kepsek";

  // Clean full-width App Launcher on Dashboard (no sidebar clutter)
  if (section === "dashboard") {
    return (
      <div className="min-h-screen bg-obsidian app-bg-glow text-ink flex flex-col">
        <header className="no-print sticky top-0 z-30 h-16 px-5 sm:px-8 bg-[#0c1322]/85 backdrop-blur-xl border-b border-line/80">
          <div className="max-w-[1160px] mx-auto h-full flex items-center justify-between gap-4">
            <LenteraBrand size="sm" subtitle="Portal Guru SD" />

            <div className="flex items-center gap-2 shrink-0">
              <div className="hidden md:block text-right leading-tight mr-1">
                <div className="text-xs font-bold text-ink truncate max-w-[180px]">
                  {googleUser.displayName || "Pengguna"}
                </div>
                <div className="text-[11px] text-muted truncate max-w-[200px]">
                  {googleUser.role === "superadmin"
                    ? "SuperAdmin"
                    : googleUser.role === "admin_sekolah"
                      ? `Admin Sekolah${googleUser.schoolName ? ` · ${googleUser.schoolName}` : ""}`
                      : googleUser.role === "kepsek"
                        ? `Kepala Sekolah${googleUser.schoolName ? ` · ${googleUser.schoolName}` : ""}`
                        : `Guru${googleUser.schoolName ? ` · ${googleUser.schoolName}` : ""}`}{" "}
                  · {googleUser.provider === "local" ? `@${googleUser.username}` : googleUser.email}
                </div>
              </div>
              {(googleUser.role === "superadmin" || googleUser.role === "admin_sekolah") && (
                <>
                  <button
                    type="button"
                    onClick={() => goSection("admin")}
                    title={googleUser.role === "superadmin" ? "SuperAdmin" : "Admin Sekolah"}
                    aria-label={googleUser.role === "superadmin" ? "SuperAdmin" : "Admin Sekolah"}
                    className="w-9 h-9 rounded-xl bg-panel-alt border border-amber-500/35 hover:border-amber-500/60 text-amber-300 hover:bg-amber-500/10 grid place-items-center transition shrink-0"
                  >
                    <ShieldCheck className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setApiKeyTutorialOpen(true)}
                    title="Tutorial Pasang API Key (Admin & SuperAdmin)"
                    aria-label="Tutorial Pasang API Key"
                    className="w-9 h-9 rounded-xl bg-panel-alt border border-emerald-500/35 hover:border-emerald-400/70 text-emerald-300 hover:bg-emerald-500/10 grid place-items-center transition shrink-0"
                  >
                    <KeyRound className="w-4 h-4" />
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setAppTutorialOpen(true)}
                title="Panduan & Tutorial Aplikasi"
                aria-label="Panduan & Tutorial Aplikasi"
                className="h-9 px-3 rounded-xl bg-panel-alt border border-lime-brand/40 hover:border-lime-brand text-lime-brand hover:bg-lime-brand/10 text-xs font-bold inline-flex items-center gap-1.5 transition shrink-0 whitespace-nowrap"
              >
                <BookOpen className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">Tutorial</span>
              </button>
              <button
                type="button"
                onClick={() => goSection("drive")}
                title="Drive & Pengaturan"
                aria-label="Drive & Pengaturan"
                className={`w-9 h-9 rounded-xl bg-panel-alt border border-line hover:border-sky-brand/60 grid place-items-center transition shrink-0 ${
                  accessToken ? "text-sky-brand" : "text-muted hover:text-ink"
                }`}
              >
                <Settings className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="h-9 px-3.5 rounded-xl bg-panel-alt border border-line hover:border-danger/60 text-xs font-semibold text-ink hover:text-danger inline-flex items-center gap-1.5 transition whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Keluar</span>
              </button>
            </div>
          </div>
        </header>

        <main className="no-print flex-1 p-5 sm:p-8 lg:px-10 lg:py-10 pb-20">
          <DashboardSection
            user={googleUser}
            identity={identity}
            images={images}
            docs={docs}
            draftCount={drafts.length}
            soalCount={soalArchive.length}
            materiCount={materiArchive.length}
            onNavigate={goSection}
          />
        </main>

        {(googleUser.role === "superadmin" || googleUser.role === "admin_sekolah") && (
          <ApiKeyTutorialModal
            open={apiKeyTutorialOpen}
            onClose={() => setApiKeyTutorialOpen(false)}
            role={googleUser.role}
            schoolId={googleUser.schoolId}
            schoolName={googleUser.schoolName}
            onNotify={notify}
          />
        )}

        <AppTutorialModal
          open={appTutorialOpen}
          userRole={googleUser.role}
          getAuthToken={getAuthToken}
          onClose={() => setAppTutorialOpen(false)}
          onNavigate={(target) => goSection(target as AppSection)}
          onNotify={notify}
        />

        <ToastStack toasts={toasts} />
      </div>
    );
  }

  // Focused workspace sidebar when inside a specific app (Perangkat Ajar / Bank Soal)
  const sidebarItems: Array<{ id: AppSection; label: string; icon: React.ReactNode }> =
    isPerangkatWorkspace
      ? [
          { id: "generator", label: "Generator", icon: <Wand2 className="w-4 h-4 shrink-0" /> },
          { id: "hasil", label: "Hasil Dokumen", icon: <FileText className="w-4 h-4 shrink-0" /> },
          { id: "draft", label: "Draft Tersimpan", icon: <Archive className="w-4 h-4 shrink-0" /> },
          { id: "identitas", label: "Identitas & KOP", icon: <School className="w-4 h-4 shrink-0" /> },
          {
            id: "drive",
            label: "Drive & Pengaturan",
            icon: <HardDrive className="w-4 h-4 shrink-0" />,
          },
        ]
      : isSoalWorkspace
        ? [
            {
              id: "soal",
              label: "Buat Paket Soal",
              icon: <ClipboardList className="w-4 h-4 shrink-0" />,
            },
            {
              id: "soal_hasil",
              label: "Hasil & Cetak",
              icon: <FileText className="w-4 h-4 shrink-0" />,
            },
            {
              id: "soal_ujian",
              label: "Paket Ujian & CBT",
              icon: <Layers className="w-4 h-4 shrink-0" />,
            },
            {
              id: "soal_pantau",
              label: "Pantau Ujian",
              icon: <MonitorCheck className="w-4 h-4 shrink-0" />,
            },
            {
              id: "soal_cbt",
              label: "Simulasi CBT",
              icon: <MonitorPlay className="w-4 h-4 shrink-0" />,
            },
            {
              id: "soal_siswa",
              label: "Akun Siswa",
              icon: <Users className="w-4 h-4 shrink-0" />,
            },
            {
              id: "soal_rekap",
              label: "Rekap Nilai",
              icon: <BarChart3 className="w-4 h-4 shrink-0" />,
            },
            {
              id: "soal_arsip",
              label: "Arsip Soal",
              icon: <Archive className="w-4 h-4 shrink-0" />,
            },
          ]
        : isMateriWorkspace
          ? [
              {
                id: "materi",
                label: "Buat & Arsip Materi",
                icon: <Presentation className="w-4 h-4 shrink-0" />,
              },
              {
                id: "materi_edit",
                label: "Edit Slide",
                icon: <Edit3 className="w-4 h-4 shrink-0" />,
              },
              {
                id: "materi_lab",
                label: "Lab 3D & Interaktif",
                icon: <Box className="w-4 h-4 shrink-0" />,
              },
              {
                id: "materi_present",
                label: "Mode Presentasi",
                icon: <MonitorPlay className="w-4 h-4 shrink-0" />,
              },
            ]
        : isPjokWorkspace
          ? [
              {
                id: "pjok",
                label: "Materi PJOK",
                icon: <Activity className="w-4 h-4 shrink-0" />,
              },
              {
                id: "pjok_lapangan",
                label: "Lapangan 3D",
                icon: <Presentation className="w-4 h-4 shrink-0" />,
              },
              {
                id: "pjok_lab",
                label: "Lab 3D & Video",
                icon: <Box className="w-4 h-4 shrink-0" />,
              },
              {
                id: "pjok_slide",
                label: "Slide PJOK",
                icon: <MonitorPlay className="w-4 h-4 shrink-0" />,
              },
              {
                id: "pjok_postur",
                label: "Cek Postur AI",
                icon: <Camera className="w-4 h-4 shrink-0" />,
              },
              {
                id: "pjok_timer",
                label: "Timer & Pemanasan",
                icon: <Timer className="w-4 h-4 shrink-0" />,
              },
              {
                id: "pjok_nilai",
                label: "Nilai & Bank Soal",
                icon: <ClipboardList className="w-4 h-4 shrink-0" />,
              },
            ]
        : isKepsekWorkspace && canAccessKepsek
          ? [
              {
                id: "kepsek",
                label: "Dokumen AI (21)",
                icon: <Building2 className="w-4 h-4 shrink-0" />,
              },
              {
                id: "kepsek_excel",
                label: "18 Excel Siap Pakai",
                icon: <FileSpreadsheet className="w-4 h-4 shrink-0" />,
              },
              {
                id: "kepsek_arsip",
                label: "Arsip Dokumen",
                icon: <Archive className="w-4 h-4 shrink-0" />,
              },
            ]
        : isRefleksiWorkspace
          ? [
              {
                id: "refleksi",
                label: "Jurnal Refleksi",
                icon: <NotebookPen className="w-4 h-4 shrink-0" />,
              },
              {
                id: "refleksi_arsip",
                label: "Riwayat & Rekap",
                icon: <Archive className="w-4 h-4 shrink-0" />,
              },
            ]
        : [
            { id: "identitas", label: "Identitas & KOP", icon: <School className="w-4 h-4 shrink-0" /> },
            {
              id: "drive",
              label: "Drive & Pengaturan",
              icon: <HardDrive className="w-4 h-4 shrink-0" />,
            },
            ...(googleUser.role === "superadmin" || googleUser.role === "admin_sekolah"
              ? [
                  {
                    id: "admin" as AppSection,
                    label: googleUser.role === "superadmin" ? "SuperAdmin" : "Admin Sekolah",
                    icon: <ShieldCheck className="w-4 h-4 shrink-0" />,
                  },
                ]
              : []),
          ];

  const workspaceTitle = isPerangkatWorkspace
    ? "Perangkat Ajar"
    : isSoalWorkspace
      ? "Bank Soal"
      : isMateriWorkspace
        ? "Materi Interaktif"
        : isPjokWorkspace
          ? "Khusus PJOK"
          : isKepsekWorkspace
            ? "Kepala Sekolah"
            : isRefleksiWorkspace
              ? "Refleksi Mapel"
              : section === "identitas"
                ? "Identitas & KOP"
                : section === "drive"
                  ? "Drive & Pengaturan"
                  : section === "admin"
                    ? googleUser.role === "superadmin"
                      ? "SuperAdmin"
                      : "Admin Sekolah"
                    : "LENTERA GURU";

  return (
    <div className="min-h-screen bg-obsidian app-bg-glow text-ink">
      {/* Mobile Top Bar */}
      <header className="no-print lg:hidden sticky top-0 z-30 h-14 px-4 bg-[#0c1322]/90 backdrop-blur-xl border-b border-line/80 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Buka menu"
            className="w-9 h-9 rounded-lg bg-panel-alt border border-line grid place-items-center text-ink shrink-0"
          >
            <Menu className="w-4 h-4" />
          </button>
          <span className="font-lentera font-bold text-sm text-ink truncate">
            {workspaceTitle}
          </span>
        </div>
        <button
          type="button"
          onClick={() => goSection("dashboard")}
          className="text-xs font-semibold text-sky-300 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Dashboard</span>
        </button>
      </header>

      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="no-print lg:hidden fixed inset-0 z-40 bg-black/60 backdrop-blur-[2px]"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[264px_1fr] min-h-screen">
        {/* Sidebar */}
        <aside
          className={`no-print fixed lg:sticky top-0 left-0 z-50 h-screen w-[264px] bg-[#0c1322]/94 backdrop-blur-xl border-r border-line/80 p-5 flex flex-col overflow-y-auto transition-transform duration-200 ${
            mobileMenuOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
          }`}
        >
          <div className="flex items-center justify-between mb-5 px-0.5">
            <button
              type="button"
              onClick={() => goSection("dashboard")}
              className="text-left min-w-0"
            >
              <LenteraBrand size="md" subtitle="Portal Guru SD" />
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Tutup menu"
              className="lg:hidden w-8 h-8 rounded-lg grid place-items-center text-muted hover:text-ink shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => goSection("dashboard")}
            className="w-full h-10 px-3 mb-5 rounded-xl bg-panel/80 border border-line hover:border-blue-400/50 text-xs font-semibold text-ink flex items-center gap-2 transition whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0 text-sky-300" />
            <span>Semua Aplikasi</span>
          </button>

          <div className="px-3 pb-1.5 text-[11px] font-semibold tracking-wider uppercase text-muted/75">
            {workspaceTitle}
          </div>

          <nav className="space-y-1">
            {sidebarItems.map((item) => {
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => goSection(item.id)}
                  className={`w-full h-10 px-3 rounded-xl text-sm font-semibold flex items-center gap-3 border transition whitespace-nowrap ${
                    active
                      ? isSoalWorkspace
                        ? "bg-sky-500/15 border-sky-400/35 text-sky-200 shadow-[inset_0_1px_0_rgba(56,189,248,0.18)]"
                        : isMateriWorkspace || isKepsekWorkspace
                          ? "bg-blue-500/15 border-blue-400/35 text-blue-200 shadow-[inset_0_1px_0_rgba(96,165,250,0.2)]"
                          : isPjokWorkspace
                            ? "bg-emerald-500/15 border-emerald-400/35 text-emerald-200 shadow-[inset_0_1px_0_rgba(52,211,153,0.18)]"
                            : isRefleksiWorkspace
                              ? "bg-amber-400/15 border-amber-400/35 text-amber-200 shadow-[inset_0_1px_0_rgba(251,191,36,0.2)]"
                              : "bg-lime-400/14 border-lime-400/35 text-lime-200 shadow-[inset_0_1px_0_rgba(163,230,53,0.18)]"
                      : "border-transparent text-muted hover:bg-panel-alt/70 hover:text-ink"
                  }`}
                >
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="mt-4 w-full h-10 px-3 rounded-xl text-sm font-semibold flex items-center gap-3 text-danger hover:bg-danger/10 transition whitespace-nowrap"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Keluar</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              setAppTutorialOpen(true);
            }}
            className="w-full h-10 px-3 mt-1 rounded-xl text-sm font-semibold flex items-center gap-3 border border-lime-brand/30 bg-lime-brand/5 text-lime-brand hover:bg-lime-brand/15 transition whitespace-nowrap"
          >
            <BookOpen className="w-4 h-4 shrink-0" />
            <span>Panduan &amp; Tutorial</span>
          </button>

          <div className="mt-auto pt-4 border-t border-line/80 px-1.5 space-y-0.5">
            <div className="text-xs font-bold text-ink truncate">
              {googleUser.displayName || "Pengguna"}
            </div>
            <div className="text-xs text-muted truncate">
              {googleUser.role === "superadmin"
                ? "SuperAdmin"
                : googleUser.role === "admin_sekolah"
                  ? "Admin Sekolah"
                  : googleUser.role === "kepsek"
                    ? "Kepala Sekolah"
                    : "Guru"}{" "}
              · {googleUser.provider === "local" ? `@${googleUser.username}` : googleUser.email}
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="no-print min-w-0 p-5 sm:p-8 lg:px-10 lg:py-9 pb-20">
          {isRefleksiWorkspace && (
            <RefleksiWorkspaceSection
              subView={section === "refleksi_arsip" ? "arsip" : "tulis"}
              identity={identity}
              images={images}
              stampPos={stampPos}
              accessToken={accessToken}
              getAuthToken={getAuthToken}
              onChangeSubView={(view: RefleksiSubView) => {
                goSection(view === "arsip" ? "refleksi_arsip" : "refleksi");
              }}
              onPrintPayload={handlePrintRefleksi}
              onGoDrive={() => goSection("drive")}
              onNotify={notify}
            />
          )}

          {isKepsekWorkspace && canAccessKepsek && (
            <KepsekWorkspaceSection
              subView={
                section === "kepsek_excel"
                  ? "excel"
                  : section === "kepsek_arsip"
                    ? "arsip"
                    : "dokumen"
              }
              identity={identity}
              images={images}
              stampPos={stampPos}
              accessToken={accessToken}
              getAuthToken={getAuthToken}
              onChangeSubView={(view: KepsekSubView) => {
                goSection(
                  view === "excel"
                    ? "kepsek_excel"
                    : view === "arsip"
                      ? "kepsek_arsip"
                      : "kepsek"
                );
              }}
              onPrintDoc={handlePrintKepsekDoc}
              onPrintExcel={handlePrintKepsekExcel}
              onGoDrive={() => goSection("drive")}
              onGoIdentity={() => goSection("identitas")}
              onNotify={notify}
            />
          )}

          {isKepsekWorkspace && !canAccessKepsek && (
            <div className="bg-panel border border-line rounded-2xl p-8 max-w-lg mx-auto text-center space-y-3">
              <Building2 className="w-8 h-8 text-amber-300 mx-auto" />
              <p className="text-sm font-bold text-white">Akses Khusus Kepala Sekolah</p>
              <p className="text-xs text-muted">
                Ruang ini hanya tersedia untuk peran Kepala Sekolah, Admin Sekolah, dan SuperAdmin.
              </p>
              <button
                type="button"
                onClick={() => goSection("dashboard")}
                className="h-9 px-4 rounded-xl bg-amber-brand text-obsidian font-bold text-xs"
              >
                Kembali ke Dashboard
              </button>
            </div>
          )}

          {isPjokWorkspace && (
            <PjokWorkspaceSection
              subView={
                section === "pjok_lab"
                  ? "lab"
                  : section === "pjok_slide"
                    ? "slide"
                    : section === "pjok_postur"
                      ? "postur"
                      : section === "pjok_timer"
                        ? "timer"
                        : section === "pjok_nilai"
                          ? "nilai"
                          : "materi"
              }
              schoolName={identity.sekolah}
              teacherName={identity.guru || googleUser.displayName}
              userRole={googleUser.role}
              getAuthToken={getAuthToken}
              onChangeSubView={(view: PjokSubView) => {
                if (view === "slide") {
                  setMateriParams((prev) => ({
                    ...prev,
                    mapel: PJOK_MAPEL_LABEL,
                    avatarStyle: "guru_pjok",
                  }));
                }
                goSection(
                  view === "lab"
                    ? "pjok_lab"
                    : view === "slide"
                      ? "pjok_slide"
                      : view === "postur"
                        ? "pjok_postur"
                        : view === "timer"
                          ? "pjok_timer"
                          : view === "nilai"
                            ? "pjok_nilai"
                            : "pjok"
                );
              }}
              onOpenLapangan3D={(sport?: SportId) => {
                setPjokLapanganReturn(section);
                if (sport) setPjokLapanganSport(sport);
                goSection("pjok_lapangan");
              }}
              onOpenGenerator={(topic: PjokTopicItem) => {
                setJenjang("SD");
                setKelas(topic.kelas);
                setMapelSelect(PJOK_MAPEL_LABEL);
                setMapelLain("");
                setElemen(topic.elemen);
                setMateri(topic.title);
                setWaktu("3 x 35 menit");
                goSection("generator");
                notify(`Form Perangkat Ajar diisi otomatis: ${topic.title}`, "info");
              }}
              onOpenSoal={(topic: PjokTopicItem) => {
                setSoalMapelSelect(PJOK_MAPEL_LABEL);
                setSoalMapelLain("");
                setSoalParams((prev) => ({
                  ...prev,
                  kelas: topic.kelas,
                  fase: sdFaseOf(topic.kelas),
                  mapel: PJOK_MAPEL_LABEL,
                  materi: topic.title,
                  aiModel: "",
                }));
                setPjokNilaiTab("bank_soal");
                setPjokSoalResultOpen(false);
                goSection("pjok_nilai");
                notify(`Bank Soal PJOK siap disusun: ${topic.title}`, "info");
              }}
              onOpenMateri={(topic: PjokTopicItem) => {
                setMateriMapelSelect(PJOK_MAPEL_LABEL);
                setMateriMapelLain("");
                setMateriParams((prev) => ({
                  ...prev,
                  kelas: topic.kelas,
                  fase: sdFaseOf(topic.kelas),
                  mapel: PJOK_MAPEL_LABEL,
                  topik: topic.title,
                  avatarStyle: "guru_pjok",
                }));
                setPjokSlideEditorOpen(false);
                goSection("pjok_slide");
                notify(`Slide PJOK siap disusun: ${topic.title}`, "info");
              }}
              onPresentLab={(labId) => handlePresentStandaloneLab(labId, "pjok_lab")}
              onPrintSheet={handlePrintPjokSheet}
              onNotify={notify}
              slideParams={materiParams}
              onChangeSlideParams={(patch) =>
                setMateriParams((prev) => ({ ...prev, ...patch }))
              }
              isGeneratingSlide={isGeneratingMateri}
              onGenerateSlide={() => void handleGenerateMateri({ stayInPjok: true })}
              slideArchive={materiArchive}
              activeSlidePkg={currentMateriPkg}
              slideEditorOpen={pjokSlideEditorOpen}
              onSetSlideEditorOpen={setPjokSlideEditorOpen}
              onChangeActiveSlidePkg={(pkg) => {
                setCurrentMateriPkg(pkg);
                persistMateriCurrent(pkg);
              }}
              onSaveSlideArchive={handleSaveMateriToArchive}
              onPresentSlidePackage={(pkg) => {
                handleSaveMateriToArchive(pkg);
                setCurrentMateriPkg(pkg);
                setPresentMateriPkg(pkg);
                persistMateriCurrent(pkg);
                presentReturnSectionRef.current = "pjok_slide";
                goSection("materi_present");
              }}
              onDeleteSlidePackage={handleDeleteMateri}
              onGenerateSlideSvg={handleGenerateSlideSvg}
              nilaiTab={pjokNilaiTab}
              onChangeNilaiTab={setPjokNilaiTab}
              soalParams={soalParams}
              identity={identity}
              images={images}
              stampPos={stampPos}
              isGeneratingSoal={isGeneratingSoal}
              soalArchive={soalArchive}
              activeSoalPkg={currentSoalPkg}
              soalResultOpen={pjokSoalResultOpen}
              soalDriveSaving={soalDriveSaving}
              soalDriveLinks={soalDriveLinks}
              onChangeSoalParams={(patch) =>
                setSoalParams((prev) => ({
                  ...prev,
                  ...patch,
                  mapel: PJOK_MAPEL_LABEL,
                  aiModel: "",
                  fase: patch.kelas !== undefined ? sdFaseOf(patch.kelas) : prev.fase,
                }))
              }
              onSelectSoalExamType={handleSelectSoalExamType}
              onGenerateSoal={() => void handleGenerateSoal({ stayInPjok: true })}
              onSetSoalResultOpen={setPjokSoalResultOpen}
              onOpenSoalArchivePkg={(pkg) => {
                setCurrentSoalPkg(pkg);
                persistSoalCurrent(pkg);
                setPjokSoalResultOpen(true);
              }}
              onLaunchCbtPkg={(pkg) => {
                const target = pkg || currentSoalPkg;
                if (!target) return;
                setCbtPreviewPkg(null);
                setCurrentSoalPkg(target);
                persistSoalCurrent(target);
                goSection("soal_cbt");
              }}
              onDeleteSoalArchivePkg={handleDeleteSoalArchive}
              onEditSoalOverride={handleEditSoalOverride}
              onUpdateSoalQuestions={handleUpdateSoalQuestions}
              onSaveSoalArchive={handleSaveSoalArchive}
              onExportSoalWord={(tab) => void handleExportSoalWord(tab)}
              onPrintSoal={handlePrintSoal}
              onSaveSoalDrive={(tab) => void handleSaveSoalDrive(tab)}
            />
          )}

          {section === "materi" && (
            <MateriStudioSection
              params={materiParams}
              mapelSelect={materiMapelSelect}
              mapelLain={materiMapelLain}
              onChangeMapelSelect={setMateriMapelSelect}
              onChangeMapelLain={setMateriMapelLain}
              onChangeParams={(patch) =>
                setMateriParams((prev) => ({ ...prev, ...patch }))
              }
              isGenerating={isGeneratingMateri}
              onGenerate={() => void handleGenerateMateri()}
              archive={materiArchive}
              currentPkgId={currentMateriPkg?.id ?? null}
              onOpenLabGallery={(labId) => {
                if (labId) setSelectedLabGallery(labId);
                goSection("materi_lab");
              }}
              onPresentStandaloneLab={handlePresentStandaloneLab}
              onEditPackage={(pkg) => {
                setCurrentMateriPkg(pkg);
                persistMateriCurrent(pkg);
                goSection("materi_edit");
              }}
              onPresentPackage={(pkg) => {
                setCurrentMateriPkg(pkg);
                setPresentMateriPkg(pkg);
                persistMateriCurrent(pkg);
                goSection("materi_present");
              }}
              onDeletePackage={handleDeleteMateri}
            />
          )}

          {section === "materi_edit" && (
            currentMateriPkg ? (
              <MateriEditorSection
                pkg={currentMateriPkg}
                onChange={(updated) => {
                  setCurrentMateriPkg(updated);
                  persistMateriCurrent(updated);
                }}
                onSaveArchive={handleSaveMateriToArchive}
                onStartPresent={(updated) => {
                  handleSaveMateriToArchive(updated);
                  setPresentMateriPkg(updated);
                  goSection("materi_present");
                }}
                onGenerateAnimatedSvg={handleGenerateSlideSvg}
                onNotify={notify}
              />
            ) : (
              <div className="bg-panel border border-dashed border-line rounded-3xl p-8 text-center space-y-3 max-w-lg mx-auto">
                <Presentation className="w-8 h-8 text-amber-brand mx-auto" />
                <p className="text-sm font-bold text-white">Belum ada materi yang dibuka</p>
                <p className="text-xs text-muted">
                  Buat materi baru dengan AI atau pilih salah satu materi dari arsip untuk mulai mengedit slide.
                </p>
                <button
                  type="button"
                  onClick={() => goSection("materi")}
                  className="h-10 px-5 rounded-full bg-amber-brand text-obsidian font-bold text-xs transition hover:brightness-105"
                >
                  Buka Studio Materi
                </button>
              </div>
            )
          )}

          {section === "materi_lab" && (
            <MateriLabGallerySection
              selectedLab={selectedLabGallery}
              onSelectLab={setSelectedLabGallery}
              onPresentLab={handlePresentStandaloneLab}
              userRole={googleUser.role}
              getAuthToken={getAuthToken}
              onNotify={notify}
            />
          )}

          {section === "identitas" && (
            <IdentitySection
              user={googleUser}
              identity={identity}
              images={images}
              getAuthToken={getAuthToken}
              onChangeIdentity={handleChangeIdentity}
              onSaveIdentity={() => persistIdentity(identity, images, stampPos, false)}
              onUpdateImage={handleUpdateImage}
              onNotify={notify}
            />
          )}

          {section === "generator" && (
            <GeneratorSection
              jenjang={jenjang}
              kelas={kelas}
              mapelSelect={mapelSelect}
              mapelLain={mapelLain}
              elemen={elemen}
              materi={materi}
              subTema={subTema}
              waktu={waktu}
              pertemuan={pertemuan}
              model={model}
              catatan={catatan}
              aiModel={aiModel}
              length={length}
              selectedDocs={selectedDocs}
              jadwalRows={jadwalRows}
              isRunning={isRunning}
              progressText={progressText}
              progressPercent={progressPercent}
              groqReady={aiSettings.groqReady}
              onChangeField={(field, value) => {
                if (field === "jenjang") setJenjang(value as Jenjang);
                if (field === "kelas") setKelas(Number(value));
                if (field === "mapelSelect") setMapelSelect(String(value));
                if (field === "mapelLain") setMapelLain(String(value));
                if (field === "elemen") setElemen(String(value));
                if (field === "materi") setMateri(String(value));
                if (field === "subTema") setSubTema(String(value));
                if (field === "waktu") setWaktu(String(value));
                if (field === "pertemuan") setPertemuan(String(value));
                if (field === "model") setModel(String(value));
                if (field === "catatan") setCatatan(String(value));
                if (field === "aiModel") setAiModel(String(value));
              }}
              onToggleDoc={(id) => {
                setSelectedDocs((prev) => {
                  const next = new Set(prev);
                  if (next.has(id)) next.delete(id);
                  else next.add(id);
                  return next;
                });
              }}
              onSelectAllDocs={(all) => {
                setSelectedDocs(all ? new Set(DOC_DEFINITIONS.map((d) => d.id)) : new Set());
              }}
              onChangeLength={setLength}
              onAddJadwalRow={() => {
                const defaultMapel = mapelSelect === "Lainnya" ? mapelLain.trim() : mapelSelect;
                handleUpdateJadwal([
                  ...jadwalRows,
                  {
                    hari: "Kamis",
                    jam: "07.30 - 08.40",
                    kelas: `Kelas ${kelas}`,
                    mapel: defaultMapel,
                  },
                ]);
              }}
              onUpdateJadwalRow={(index, patch) => {
                const next = jadwalRows.map((row, idx) =>
                  idx === index ? { ...row, ...patch } : row
                );
                handleUpdateJadwal(next);
              }}
              onRemoveJadwalRow={(index) => {
                if (jadwalRows.length <= 1) {
                  notify("Minimal 1 baris jadwal pelajaran.", "error");
                  return;
                }
                handleUpdateJadwal(jadwalRows.filter((_, idx) => idx !== index));
              }}
              onGenerate={() => void handleGenerateAll()}
              onStop={handleStop}
            />
          )}

          {section === "hasil" && (
            <ResultsSection
              docs={docs}
              currentDocId={currentDocId}
              identity={identity}
              images={images}
              stampPos={stampPos}
              landscapeMap={landscapeMap}
              isRunning={isRunning}
              driveSaving={driveSaving}
              driveLinks={driveLinks}
              editSavedIndicator={editSavedIndicator}
              onSelectDoc={setCurrentDocId}
              onToggleOrientation={(docId) => {
                setLandscapeMap((prev) => {
                  const current = docId in prev ? prev[docId] : docId === "promes";
                  return { ...prev, [docId]: !current };
                });
              }}
              onEditHtml={handleEditDocHtml}
              onRegenCurrent={() => void handleRegenCurrent()}
              onSaveDraft={handleSaveDraft}
              onSaveDrive={(all) => void handleSaveDrive(all)}
              onExportWord={(all) => void handleExportWord(all)}
              onExportZip={() => void handleExportZip()}
              onPrintDocs={handlePrintDocs}
              onCopyCurrentText={() => void handleCopyCurrentText()}
              onCopyDriveLink={() => void handleCopyDriveLink()}
              onChangeStampPos={handleChangeStampPos}
              onGoToGenerator={() => goSection("generator")}
            />
          )}

          {section === "draft" && (
            <DraftsSection
              drafts={drafts}
              onOpenDraft={handleOpenDraft}
              onDeleteDraft={handleDeleteDraft}
              onGoToGenerator={() => goSection("generator")}
            />
          )}

          {section === "soal" && (
            <SoalGeneratorSection
              params={soalParams}
              mapelSelect={soalMapelSelect}
              mapelLain={soalMapelLain}
              groqReady={aiSettings.groqReady}
              isGenerating={isGeneratingSoal}
              onChangeMapelSelect={(value) => {
                setSoalMapelSelect(value);
                setSoalParams((prev) => ({
                  ...prev,
                  mapel: value === "Muatan Lokal / Lainnya" ? soalMapelLain.trim() : value,
                }));
              }}
              onChangeMapelLain={(value) => {
                setSoalMapelLain(value);
                if (soalMapelSelect === "Muatan Lokal / Lainnya") {
                  setSoalParams((prev) => ({ ...prev, mapel: value.trim() }));
                }
              }}
              onChangeParams={(patch) =>
                setSoalParams((prev) => ({
                  ...prev,
                  ...patch,
                  fase: patch.kelas !== undefined ? sdFaseOf(patch.kelas) : prev.fase,
                }))
              }
              onSelectExamType={handleSelectSoalExamType}
              onGenerate={() => void handleGenerateSoal()}
              onImportFile={handleImportSoalFile}
              onImportPackage={handleImportSoalPackage}
            />
          )}

          {section === "soal_hasil" && (
            <SoalResultsSection
              pkg={currentSoalPkg}
              identity={identity}
              images={images}
              stampPos={stampPos}
              driveSaving={soalDriveSaving}
              driveLinks={soalDriveLinks}
              onEditOverride={handleEditSoalOverride}
              onUpdateQuestions={handleUpdateSoalQuestions}
              onSaveArchive={handleSaveSoalArchive}
              onLaunchCbt={() => {
                setCbtPreviewPkg(null);
                goSection("soal_cbt");
              }}
              onExportWord={(tab) => void handleExportSoalWord(tab)}
              onExportZip={() => void handleExportSoalZip()}
              onPrint={handlePrintSoal}
              onSaveDrive={(tab) => void handleSaveSoalDrive(tab)}
              onGoToGenerator={() => goSection("soal")}
            />
          )}

          {section === "soal_ujian" && (
            <SoalExamConfigSection
              identity={identity}
              soalArchive={soalArchive}
              currentSoalPkg={currentSoalPkg}
              getAuthToken={getAuthToken}
              onSettingsChange={setCbtSettings}
              onLaunchCbtPacket={handleLaunchCbtPacket}
              onNotify={notify}
            />
          )}

          {section === "soal_pantau" && (
            <SoalMonitorSection
              cbtSettings={cbtSettings}
              getAuthToken={getAuthToken}
              onNotify={notify}
            />
          )}

          {section === "soal_siswa" && (
            <SoalStudentsSection
              defaultKelas={soalParams.kelas}
              getAuthToken={getAuthToken}
              onPrintCards={handlePrintStudentCards}
              onNotify={notify}
            />
          )}

          {section === "soal_rekap" && (
            <SoalRekapSection getAuthToken={getAuthToken} onNotify={notify} />
          )}

          {section === "soal_arsip" && (
            <SoalArchiveSection
              items={soalArchive}
              onOpenResults={(pkg) => {
                setCurrentSoalPkg(pkg);
                persistSoalCurrent(pkg);
                setSoalDriveLinks(null);
                goSection("soal_hasil");
              }}
              onLaunchCbt={(pkg) => {
                setCbtPreviewPkg(null);
                setCurrentSoalPkg(pkg);
                persistSoalCurrent(pkg);
                goSection("soal_cbt");
              }}
              onDelete={handleDeleteSoalArchive}
              onGoToGenerator={() => goSection("soal")}
            />
          )}

          {section === "drive" && (
            <DriveSettingsSection
              user={googleUser}
              accessToken={accessToken}
              aiSettings={aiSettings}
              getAuthToken={getAuthToken}
              onAiSettingsUpdated={setAiSettings}
              onAuthExpired={(msg) => {
                if (googleUser.provider === "local") {
                  clearCachedAccessToken();
                  setAccessToken("");
                  notify(msg || "Koneksi Google Drive berakhir. Hubungkan kembali.", "info");
                } else {
                  handleAuthExpired(msg);
                }
              }}
              onConnectDrive={() => void handleConnectDriveOptional()}
              onSignOut={() => void handleSignOut()}
              onNotify={notify}
            />
          )}

          {section === "admin" &&
            (googleUser.role === "superadmin" || googleUser.role === "admin_sekolah") && (
              <SuperAdminSection
                currentEmail={googleUser.email}
                currentUsername={googleUser.username}
                currentRole={googleUser.role}
                currentSchoolId={googleUser.schoolId}
                currentSchoolName={googleUser.schoolName}
                authProvider={googleUser.provider}
                getAuthToken={getAuthToken}
                onNotify={notify}
              />
            )}
        </main>
      </div>

      {/* Dedicated Print Container (Hidden on screen, visible only when printing PDF) */}
      <div className="hidden print-only-container">
        {refleksiPrintPayload ? (
          <div
            className={
              refleksiPrintPayload.paperSize === "f4"
                ? refleksiPrintPayload.orientation === "landscape"
                  ? "print-f4-landscape"
                  : "print-f4-portrait"
                : refleksiPrintPayload.orientation === "landscape"
                  ? "print-landscape"
                  : "print-portrait"
            }
          >
            <div
              className={`paper-sheet mx-auto p-6 ${
                refleksiPrintPayload.paperSize === "f4" ? "paper-f4" : ""
              } ${refleksiPrintPayload.orientation === "landscape" ? "paper-landscape" : ""}`}
            >
              <div className="paper-kop">
                <div>
                  {safeImageDataUrl(images.logo_kiri) && (
                    <img src={safeImageDataUrl(images.logo_kiri)} alt="Logo Pemda" />
                  )}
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
                  {safeImageDataUrl(images.logo_kanan) && (
                    <img src={safeImageDataUrl(images.logo_kanan)} alt="Logo Sekolah" />
                  )}
                </div>
              </div>
              <div className="paper-doc-title">
                <h2>{refleksiPrintPayload.title}</h2>
                <p>{refleksiPrintPayload.subtitle}</p>
              </div>
              <div
                className="doc-body mt-4"
                dangerouslySetInnerHTML={{
                  __html: sanitizeDocHtml(refleksiPrintPayload.bodyHtml),
                }}
              />
              <div className="paper-sign">
                <div>
                  <p>Mengetahui,</p>
                  <p>Kepala Sekolah</p>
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
                        style={{ transform: `translate(${stampPos.tx}px, ${stampPos.ty}px)` }}
                      />
                    )}
                  </div>
                  <b>{identity.kepsek || "Nama Kepala Sekolah"}</b>
                  <p>NIP. {identity.nip_kepsek || "-"}</p>
                </div>
                <div>
                  <p>
                    {[identity.kota, identity.tanggal].filter(Boolean).join(", ") || "Kota, tanggal"}
                  </p>
                  <p>{refleksiPrintPayload.roleLabel}</p>
                  <div className="sign-area">
                    {safeImageDataUrl(images.ttd_guru) && (
                      <img
                        src={safeImageDataUrl(images.ttd_guru)}
                        alt="TTD Guru"
                        className="ttd-img"
                      />
                    )}
                  </div>
                  <b>{identity.guru || "Nama Guru"}</b>
                  <p>NIP. {identity.nip_guru || "-"}</p>
                </div>
              </div>
            </div>
          </div>
        ) : kepsekPrintDoc ? (
          <div
            className={
              kepsekPrintDoc.paperSize === "f4"
                ? kepsekPrintDoc.orientation === "landscape"
                  ? "print-f4-landscape"
                  : "print-f4-portrait"
                : kepsekPrintDoc.orientation === "landscape"
                  ? "print-landscape"
                  : "print-portrait"
            }
          >
            <div
              className={`paper-sheet mx-auto p-6 ${
                kepsekPrintDoc.paperSize === "f4" ? "paper-f4" : ""
              } ${kepsekPrintDoc.orientation === "landscape" ? "paper-landscape" : ""}`}
            >
              <div className="paper-kop">
                <div>
                  {safeImageDataUrl(images.logo_kiri) && (
                    <img src={safeImageDataUrl(images.logo_kiri)} alt="Logo Pemda" />
                  )}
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
                  {safeImageDataUrl(images.logo_kanan) && (
                    <img src={safeImageDataUrl(images.logo_kanan)} alt="Logo Sekolah" />
                  )}
                </div>
              </div>
              <div className="paper-doc-title">
                <h2>{kepsekPrintDoc.title.toUpperCase()}</h2>
                <p>
                  Tahun Ajaran {kepsekPrintDoc.tahunAjaran}
                  {kepsekPrintDoc.nomorSurat ? ` · Nomor: ${kepsekPrintDoc.nomorSurat}` : ""}
                </p>
              </div>
              <div
                className="doc-body mt-4"
                dangerouslySetInnerHTML={{ __html: sanitizeDocHtml(kepsekPrintDoc.html) }}
              />
              <div className="paper-sign">
                <div />
                <div>
                  <p>
                    {[identity.kota, identity.tanggal].filter(Boolean).join(", ") || "Kota, tanggal"}
                  </p>
                  <p>
                    {kepsekPrintDoc.unitMode === "madrasah" ? "Kepala Madrasah" : "Kepala Sekolah"}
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
                        style={{ transform: `translate(${stampPos.tx}px, ${stampPos.ty}px)` }}
                      />
                    )}
                  </div>
                  <b>{identity.kepsek || identity.guru || "Nama Kepala Sekolah"}</b>
                  <p>NIP. {identity.nip_kepsek || identity.nip_guru || "-"}</p>
                </div>
              </div>
            </div>
          </div>
        ) : kepsekPrintExcel ? (
          <div
            className={
              kepsekPrintExcel.paperSize === "f4"
                ? kepsekPrintExcel.orientation === "landscape"
                  ? "print-f4-landscape"
                  : "print-f4-portrait"
                : kepsekPrintExcel.orientation === "landscape"
                  ? "print-landscape"
                  : "print-portrait"
            }
          >
            <div
              className={`paper-sheet mx-auto p-6 ${
                kepsekPrintExcel.paperSize === "f4" ? "paper-f4" : ""
              } ${kepsekPrintExcel.orientation === "landscape" ? "paper-landscape" : ""}`}
            >
              <div className="paper-kop">
                <div>
                  {safeImageDataUrl(images.logo_kiri) && (
                    <img src={safeImageDataUrl(images.logo_kiri)} alt="Logo Pemda" />
                  )}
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
                  {safeImageDataUrl(images.logo_kanan) && (
                    <img src={safeImageDataUrl(images.logo_kanan)} alt="Logo Sekolah" />
                  )}
                </div>
              </div>
              <div className="paper-doc-title">
                <h2>{kepsekPrintExcel.template.title.toUpperCase()}</h2>
                <p>
                  {identity.sekolah || "SATUAN PENDIDIKAN"} ·{" "}
                  {new Date().toLocaleDateString("id-ID")}
                </p>
              </div>
              <table className="w-full border-collapse text-[8.5pt] mt-4">
                <thead>
                  <tr>
                    {kepsekPrintExcel.template.columns.map((col, idx) => (
                      <th key={idx} className="border border-slate-800 p-1.5 text-left">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {kepsekPrintExcel.rows.map((row, rIdx) => (
                    <tr key={rIdx}>
                      {kepsekPrintExcel.template.columns.map((_, cIdx) => (
                        <td key={cIdx} className="border border-slate-800 p-1.5">
                          {row[cIdx] || ""}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="paper-sign">
                <div />
                <div>
                  <p>
                    {[identity.kota, identity.tanggal].filter(Boolean).join(", ") || "Kota, tanggal"}
                  </p>
                  <p>Kepala Sekolah</p>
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
                        style={{ transform: `translate(${stampPos.tx}px, ${stampPos.ty}px)` }}
                      />
                    )}
                  </div>
                  <b>{identity.kepsek || identity.guru || "Nama Kepala Sekolah"}</b>
                  <p>NIP. {identity.nip_kepsek || identity.nip_guru || "-"}</p>
                </div>
              </div>
            </div>
          </div>
        ) : pjokPrintSheet ? (
          <div className="print-portrait">
            <div className="paper-sheet mx-auto p-6">
              <div className="paper-kop">
                <div>
                  {safeImageDataUrl(images.logo_kiri) && (
                    <img src={safeImageDataUrl(images.logo_kiri)} alt="Logo Pemda" />
                  )}
                </div>
                <div>
                  <p className="l1">{identity.pemda || "PEMERINTAH KABUPATEN/KOTA"}</p>
                  <p className="l1">{identity.dinas || "DINAS PENDIDIKAN"}</p>
                  <p className="l2">{identity.sekolah || "NAMA SEKOLAH"}</p>
                  {(identity.npsn || identity.alamat) && (
                    <p className="l3">
                      {[identity.npsn && `NPSN: ${identity.npsn}`, identity.alamat]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  )}
                </div>
                <div>
                  {safeImageDataUrl(images.logo_kanan) && (
                    <img src={safeImageDataUrl(images.logo_kanan)} alt="Logo Sekolah" />
                  )}
                </div>
              </div>

              <div className="paper-doc-title">
                <h2>LEMBAR PENILAIAN PRAKTIK PJOK</h2>
                <p>
                  {pjokPrintSheet.aktivitas} · Kelas {pjokPrintSheet.kelas} · {pjokPrintSheet.tanggal}
                </p>
              </div>

              <table className="w-full border-collapse text-[10.5pt] mt-4">
                <thead>
                  <tr>
                    <th className="border border-slate-800 p-1.5 w-10">No</th>
                    <th className="border border-slate-800 p-1.5 text-left">Nama Siswa</th>
                    <th className="border border-slate-800 p-1.5 w-20">Sikap Awal</th>
                    <th className="border border-slate-800 p-1.5 w-24">Pelaksanaan</th>
                    <th className="border border-slate-800 p-1.5 w-20">Sikap Akhir</th>
                    <th className="border border-slate-800 p-1.5 w-20">Sportivitas</th>
                    <th className="border border-slate-800 p-1.5 w-16">Nilai</th>
                    <th className="border border-slate-800 p-1.5 w-28">Predikat</th>
                  </tr>
                </thead>
                <tbody>
                  {pjokPrintSheet.rows.map((row, i) => {
                    const score = computePjokScore(row);
                    const pred = getPjokPredikat(score).label;
                    return (
                      <tr key={row.id}>
                        <td className="border border-slate-800 p-1.5 text-center">{i + 1}</td>
                        <td className="border border-slate-800 p-1.5">{row.nama}</td>
                        <td className="border border-slate-800 p-1.5 text-center">{row.sikapAwal}</td>
                        <td className="border border-slate-800 p-1.5 text-center">{row.pelaksanaan}</td>
                        <td className="border border-slate-800 p-1.5 text-center">{row.sikapAkhir}</td>
                        <td className="border border-slate-800 p-1.5 text-center">{row.sportivitas}</td>
                        <td className="border border-slate-800 p-1.5 text-center font-bold">{score}</td>
                        <td className="border border-slate-800 p-1.5 text-center">{pred}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <p className="text-[9.5pt] mt-2">
                Keterangan skala: 1 = Perlu Bimbingan, 2 = Cukup, 3 = Baik, 4 = Sangat Baik. Nilai = (Jumlah skor / 16) × 100.
              </p>

              <div className="paper-sign">
                <div>
                  <p>Mengetahui,</p>
                  <p>Kepala Sekolah</p>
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
                        style={{ transform: `translate(${stampPos.tx}px, ${stampPos.ty}px)` }}
                      />
                    )}
                  </div>
                  <b>{identity.kepsek || "Nama Kepala Sekolah"}</b>
                  <p>NIP. {identity.nip_kepsek || "-"}</p>
                </div>
                <div>
                  <p>
                    {[identity.kota, identity.tanggal].filter(Boolean).join(", ") || "Kota, tanggal"}
                  </p>
                  <p>Guru PJOK</p>
                  <div className="sign-area">
                    {safeImageDataUrl(images.ttd_guru) && (
                      <img
                        src={safeImageDataUrl(images.ttd_guru)}
                        alt="TTD Guru"
                        className="ttd-img"
                      />
                    )}
                  </div>
                  <b>{identity.guru || "Nama Guru"}</b>
                  <p>NIP. {identity.nip_guru || "-"}</p>
                </div>
              </div>
            </div>
          </div>
        ) : cardPrintStudents.length > 0 ? (
          <div className="print-portrait p-4 bg-white text-slate-900">
            <div className="grid grid-cols-2 gap-4">
              {cardPrintStudents.map((stu) => {
                const logoLeft = safeImageDataUrl(images.logo_kiri);
                const logoRight = safeImageDataUrl(images.logo_kanan);
                return (
                  <div
                    key={stu.username}
                    className="border-2 border-slate-800 rounded-lg p-3.5 text-[11px] leading-snug break-inside-avoid bg-white"
                  >
                    <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-slate-800">
                      <div className="w-9 h-9 shrink-0 grid place-items-center">
                        {logoLeft ? (
                          <img src={logoLeft} alt="Logo" className="max-w-full max-h-full object-contain" />
                        ) : null}
                      </div>
                      <div className="text-center min-w-0 flex-1">
                        <div className="font-bold uppercase tracking-wide text-[10px] text-slate-900 truncate">
                          {identity.sekolah || "LENTERA GURU"}
                        </div>
                        <div className="font-extrabold uppercase text-[11px] text-[#0b4f9f]">
                          Kartu Peserta Ujian CBT
                        </div>
                        <div className="text-[9px] text-slate-600 truncate">
                          {cbtSettings?.examTitle || "Asesmen & Simulasi TKA SD"}
                        </div>
                      </div>
                      <div className="w-9 h-9 shrink-0 grid place-items-center">
                        {logoRight ? (
                          <img src={logoRight} alt="Logo Sekolah" className="max-w-full max-h-full object-contain" />
                        ) : null}
                      </div>
                    </div>

                    <table className="w-full text-[11px]">
                      <tbody>
                        <tr>
                          <td className="py-0.5 text-slate-600 w-[78px]">Nama</td>
                          <td className="py-0.5 font-bold text-slate-900">: {stu.nama}</td>
                        </tr>
                        <tr>
                          <td className="py-0.5 text-slate-600">NISN</td>
                          <td className="py-0.5 font-mono text-slate-900">: {stu.nisn || "-"}</td>
                        </tr>
                        <tr>
                          <td className="py-0.5 text-slate-600">Kelas / L-P</td>
                          <td className="py-0.5 text-slate-900">
                            : {stu.kelas}
                            {stu.rombel ? `-${stu.rombel}` : ""} ·{" "}
                            {stu.jk === "L" ? "Laki-laki" : stu.jk === "P" ? "Perempuan" : "-"}
                          </td>
                        </tr>
                        <tr>
                          <td className="py-0.5 text-slate-600">Username</td>
                          <td className="py-0.5 font-mono font-bold text-[#0b4f9f]">
                            : {stu.username}
                          </td>
                        </tr>
                        <tr>
                          <td className="pt-1.5 text-slate-600">Password</td>
                          <td className="pt-1.5 text-slate-700">
                            : <span className="inline-block border-b border-dashed border-slate-500 w-32">&nbsp;</span>
                          </td>
                        </tr>
                      </tbody>
                    </table>

                    <div className="mt-2 pt-1.5 border-t border-slate-200 flex items-center justify-between text-[9px] text-slate-500">
                      <span>Simpan kartu ini dengan baik</span>
                      <span>Tulis password oleh wali kelas</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : soalPrintTab && currentSoalPkg ? (
          <div className="print-portrait">
            <div className="paper-sheet mx-auto p-6">
              <div className="paper-kop">
                <div>
                  {safeImageDataUrl(images.logo_kiri) && (
                    <img src={safeImageDataUrl(images.logo_kiri)} alt="Logo Pemda" />
                  )}
                </div>
                <div>
                  <p className="l1">{identity.pemda || "PEMERINTAH KABUPATEN/KOTA"}</p>
                  <p className="l1">{identity.dinas || "DINAS PENDIDIKAN"}</p>
                  <p className="l2">{identity.sekolah || "NAMA SEKOLAH"}</p>
                  {(identity.npsn || identity.alamat) && (
                    <p className="l3">
                      {[identity.npsn && `NPSN: ${identity.npsn}`, identity.alamat]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  )}
                </div>
                <div>
                  {safeImageDataUrl(images.logo_kanan) && (
                    <img src={safeImageDataUrl(images.logo_kanan)} alt="Logo Sekolah" />
                  )}
                </div>
              </div>

              <div className="paper-doc-title">
                <h2>{getSoalDocTitle(currentSoalPkg, soalPrintTab)}</h2>
                <p>
                  {getExamMeta(currentSoalPkg.params.examType).label} · Kelas{" "}
                  {currentSoalPkg.params.kelas} (Fase {currentSoalPkg.params.fase}) · Waktu{" "}
                  {currentSoalPkg.params.durationMinutes} menit
                </p>
              </div>

              <table className="info-table">
                <tbody>
                  <tr>
                    <td>Satuan Pendidikan</td>
                    <td>: {identity.sekolah || "-"}</td>
                  </tr>
                  <tr>
                    <td>Mata Pelajaran</td>
                    <td>: {currentSoalPkg.params.mapel}</td>
                  </tr>
                  <tr>
                    <td>Materi / Topik</td>
                    <td>: {currentSoalPkg.params.materi}</td>
                  </tr>
                  <tr>
                    <td>Semester / TA</td>
                    <td>
                      : {identity.semester} / {identity.tahun}
                    </td>
                  </tr>
                  {soalPrintTab === "naskah" && (
                    <tr>
                      <td>Nama / No. Absen</td>
                      <td>: ............................................................</td>
                    </tr>
                  )}
                </tbody>
              </table>

              <div
                className="doc-body mt-3"
                dangerouslySetInnerHTML={{
                  __html: getSoalHtmlByTab(currentSoalPkg, soalPrintTab),
                }}
              />

              <div className="paper-sign">
                <div>
                  <p>Mengetahui,</p>
                  <p>
                    Kepala Sekolah
                    {identity.sekolah.trim() ? (
                      <>
                        <br />
                        {identity.sekolah.trim()}
                      </>
                    ) : null}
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
                        style={{ transform: `translate(${stampPos.tx}px, ${stampPos.ty}px)` }}
                      />
                    )}
                  </div>
                  <b>{identity.kepsek || "Nama Kepala Sekolah"}</b>
                  <p>NIP. {identity.nip_kepsek || "-"}</p>
                </div>

                <div>
                  <p>
                    {[identity.kota, identity.tanggal].filter(Boolean).join(", ") ||
                      "Kota, tanggal"}
                  </p>
                  <p>Guru Penyusun</p>
                  <div className="sign-area">
                    {safeImageDataUrl(images.ttd_guru) && (
                      <img
                        src={safeImageDataUrl(images.ttd_guru)}
                        alt="TTD Guru"
                        className="ttd-img"
                      />
                    )}
                  </div>
                  <b>{identity.guru || "Nama Guru"}</b>
                  <p>NIP. {identity.nip_guru || "-"}</p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          printDocIds.map((id, idx) => {
            const rec = docs[id];
            if (!rec) return null;
            const isLandscape = isDocLandscape(id);
            return (
              <div
                key={id}
                className={`${idx > 0 ? "print-page-break" : ""} ${
                  isLandscape ? "print-landscape" : "print-portrait"
                }`}
              >
                <DocumentPaper
                  docId={id}
                  docRecord={rec}
                  identity={identity}
                  images={images}
                  stampPos={stampPos}
                  isLandscape={isLandscape}
                  editable={false}
                />
              </div>
            );
          })
        )}
      </div>

      {isPjokSection(section) && !pjokIntroSeen && (
        <PjokIntroOverlay onDone={handlePjokIntroDone} />
      )}

      {(googleUser?.role === "superadmin" || googleUser?.role === "admin_sekolah") && (
        <ApiKeyTutorialModal
          open={apiKeyTutorialOpen}
          onClose={() => setApiKeyTutorialOpen(false)}
          role={googleUser.role}
          schoolId={googleUser.schoolId}
          schoolName={googleUser.schoolName}
          onNotify={notify}
        />
      )}

      {googleUser && (
        <AppTutorialModal
          open={appTutorialOpen}
          userRole={googleUser.role}
          getAuthToken={getAuthToken}
          onClose={() => setAppTutorialOpen(false)}
          onNavigate={(target) => goSection(target as AppSection)}
          onNotify={notify}
        />
      )}

      <ToastStack toasts={toasts} />
    </div>
  );
}

const ToastStack: React.FC<{ toasts: ToastMessage[] }> = ({ toasts }) => {
  if (toasts.length === 0) return null;
  return (
    <div
      aria-live="polite"
      className="no-print fixed top-4 left-1/2 -translate-x-1/2 z-[200] flex flex-col gap-2 items-center pointer-events-none max-w-[92vw]"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto px-4 py-2.5 rounded-xl bg-panel border text-xs sm:text-sm font-semibold text-white shadow-[0_12px_32px_rgba(0,0,0,0.55)] animate-rise ${
            t.type === "error"
              ? "border-danger/70 text-[#ffd2d2]"
              : t.type === "info"
                ? "border-sky-brand/70"
                : "border-lime-brand/70"
          }`}
        >
          {t.text}
        </div>
      ))}
    </div>
  );
};
